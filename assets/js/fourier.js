// Tracés, séries de Fourier et rendu « ruban ». Partagé par le hero et le formulaire.
// Un tracé est une liste de points {x, y}. Une série est calculée par transformée de Fourier discrète, sans raccourci.

export const JAUNE = "#FFD21F";
export const JAUNE_VIF = "#FFE066";
export const ENCRE = "#1A1F5C";
const VIOLET = [90, 47, 131], BLEU = [29, 127, 199], CYAN = [37, 183, 209];
const TOUR = Math.PI * 2;

// Les deux tracés de assets/images/mark.svg, dans leur repère d'origine (viewBox 35 3 630 965).
export const LOGO = {
  x: 55, y: 23, l: 590, h: 925,
  corps: "M190 23H455C578 23 645 112 645 272V640C645 830 520 948 345 948C276 948 215 926 170 892C92 830 55 760 55 680C55 608 105 560 172 560C240 560 291 612 291 680C291 745 252 781 190 798C196 812 230 816 262 816C388 816 455 722 455 590V190C318 190 214 132 190 23Z",
  pli: "M170 892C92 830 55 760 55 680C55 608 105 560 172 560C240 560 291 612 291 680C291 745 252 781 190 798C196 812 230 816 262 816C322 816 372 794 408 752C362 832 276 888 170 892Z"
};

/* ---------- Géométrie ---------- */

export function depuisPath(d, n) {
  const p = document.createElementNS("http://www.w3.org/2000/svg", "path");
  p.setAttribute("d", d);
  const L = p.getTotalLength();
  return Array.from({ length: n }, (_, i) => { const q = p.getPointAtLength(L * i / n); return { x: q.x, y: q.y }; });
}

export function longueur(pts) {
  let l = 0;
  for (let i = 1; i < pts.length; i++) l += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y);
  return l;
}

export function cadre(pts) {
  let a = Infinity, b = Infinity, c = -Infinity, d = -Infinity;
  for (const p of pts) { a = Math.min(a, p.x); b = Math.min(b, p.y); c = Math.max(c, p.x); d = Math.max(d, p.y); }
  return { x: a, y: b, l: c - a, h: d - b, diag: Math.hypot(c - a, d - b) };
}

/** n points régulièrement espacés le long du tracé, extrémités comprises. */
export function reechantillonner(pts, n) {
  const pas = longueur(pts) / (n - 1), out = [{ x: pts[0].x, y: pts[0].y }];
  let reste = pas, i = 1, a = pts[0];
  while (out.length < n - 1 && i < pts.length) {
    const b = pts[i], d = Math.hypot(b.x - a.x, b.y - a.y);
    if (d >= reste && d > 0) {
      a = { x: a.x + (b.x - a.x) * reste / d, y: a.y + (b.y - a.y) * reste / d };
      out.push(a); reste = pas;
    } else { reste -= d; a = b; i++; }
  }
  const fin = pts[pts.length - 1];
  while (out.length < n) out.push({ x: fin.x, y: fin.y });
  return out;
}

/** Moyenne glissante (1 2 1) : retire le tremblement de la main, garde les extrémités. */
export function lisser(pts, passes = 2) {
  for (let k = 0; k < passes; k++) {
    pts = pts.map((p, i) => i && i < pts.length - 1
      ? { x: (pts[i - 1].x + 2 * p.x + pts[i + 1].x) / 4, y: (pts[i - 1].y + 2 * p.y + pts[i + 1].y) / 4 } : p);
  }
  return pts;
}

const cote = (a, b, c) => (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x);
function croisements(pts) {
  let n = 0;
  for (let i = 0; i < pts.length - 3; i++) for (let j = i + 2; j < pts.length - 1; j++) {
    const a = pts[i], b = pts[i + 1], c = pts[j], d = pts[j + 1];
    if (cote(a, b, c) * cote(a, b, d) < 0 && cote(c, d, a) * cote(c, d, b) < 0) n++;
  }
  return n;
}

/** Une silhouette fermée se remplit ; un tracé ouvert ou qui se recoupe beaucoup reste un ruban. */
export function estFermee(pts) {
  const a = pts[0], b = pts[pts.length - 1], { diag } = cadre(pts), l = longueur(pts);
  if (Math.hypot(a.x - b.x, a.y - b.y) > Math.min(diag * .2, l * .09)) return false;
  return croisements(reechantillonner(pts, 90)) <= 1;
}

/** Recadre un tracé dans une zone, sans le déformer. */
export function ajuster(pts, zone, { agrandir = false } = {}) {
  const c = cadre(pts);
  const e = Math.min(zone.l / Math.max(c.l, 1), zone.h / Math.max(c.h, 1), agrandir ? Infinity : 1);
  const l = c.l * e, h = c.h * e;
  const borne = (v, min, max) => Math.max(min, Math.min(max, v));
  const x = agrandir ? zone.x + (zone.l - l) / 2 : borne(c.x + (c.l - l) / 2, zone.x, zone.x + zone.l - l);
  const y = agrandir ? zone.y + (zone.h - h) / 2 : borne(c.y + (c.h - h) / 2, zone.y, zone.y + zone.h - h);
  return { e, dx: x - c.x * e, dy: y - c.y * e };
}
export const transformer = (pts, t) => pts.map((p) => ({ x: p.x * t.e + t.dx, y: p.y * t.e + t.dy }));

/* ---------- Série de Fourier ---------- */

export class Serie {
  /** points régulièrement espacés. Courbe ouverte : aller-retour, pour que la période se referme sans saut. */
  constructor(points, fermee, Kmax = 96) {
    const M = points.length;
    const cycle = fermee ? points : points.concat(points.slice(1, -1).reverse());
    const S = cycle.length;
    this.fermee = fermee;
    this.S = S;
    this.M = M;                          // points affichés
    this.K = Math.min(Kmax, Math.floor((S - 1) / 2));    // harmonique la plus haute calculée
    this.cos = new Float64Array(S); this.sin = new Float64Array(S);
    for (let i = 0; i < S; i++) { this.cos[i] = Math.cos(TOUR * i / S); this.sin[i] = Math.sin(TOUR * i / S); }
    this.cibleX = Float64Array.from(cycle, (p) => p.x);
    this.cibleY = Float64Array.from(cycle, (p) => p.y);
    this.X = new Float64Array(S); this.Y = new Float64Array(S);
    const { K } = this;
    this.re = new Float64Array(2 * K + 1); this.im = new Float64Array(2 * K + 1);
    for (let k = -K; k <= K; k++) {
      let a = 0, b = 0;
      for (let n = 0; n < S; n++) {
        const j = (((k * n) % S) + S) % S, c = this.cos[j], s = this.sin[j], x = this.cibleX[n], y = this.cibleY[n];
        a += x * c + y * s; b += y * c - x * s;
      }
      this.re[k + K] = a / S; this.im[k + K] = b / S;
    }
    this.ordres = new Map();
  }
  rayon(k) { return Math.hypot(this.re[k + this.K], this.im[k + this.K]); }
  /** Énergie de l'harmonique n (les deux cercles de sens opposés). */
  energie(n) { return Math.hypot(this.rayon(n), this.rayon(-n)); }

  /** Recalcule X, Y avec N harmoniques. N peut être fractionnaire : la dernière entre progressivement. */
  reconstruire(N) {
    const { S, K, cos, sin, re, im, X, Y } = this;
    N = Math.min(N, K);
    X.fill(re[K]); Y.fill(im[K]);
    const haut = Math.ceil(N);
    for (let h = 1; h <= haut; h++) {
      const poids = Math.min(1, N - h + 1);
      const a = re[K + h] * poids, b = im[K + h] * poids, c = re[K - h] * poids, d = im[K - h] * poids;
      for (let n = 0, j = 0; n < S; n++) {
        const co = cos[j], si = sin[j];
        X[n] += (a + c) * co + (d - b) * si;
        Y[n] += (b + d) * co + (a - c) * si;
        j += h; if (j >= S) j -= S;
      }
    }
    return this;
  }
  /** Distance moyenne entre le tracé et sa reconstruction courante. */
  ecart() {
    let e = 0;
    for (let n = 0; n < this.M; n++) e += Math.hypot(this.X[n] - this.cibleX[n], this.Y[n] - this.cibleY[n]);
    return e / this.M;
  }
  /** Chaîne des cercles à l'instant t (0 à 1), du plus grand au plus petit. */
  cercles(t, N) {
    const { K, re, im } = this, haut = Math.min(Math.ceil(N), K);
    let ordre = this.ordres.get(haut);
    if (!ordre) {
      ordre = [];
      for (let h = 1; h <= haut; h++) ordre.push(h, -h);
      ordre.sort((a, b) => this.rayon(b) - this.rayon(a));
      this.ordres.set(haut, ordre);
    }
    let x = re[K], y = im[K];
    const out = [];
    for (const k of ordre) {
      const poids = Math.min(1, N - Math.abs(k) + 1), a = TOUR * k * t, c = Math.cos(a) * poids, s = Math.sin(a) * poids;
      const r = this.rayon(k) * poids, x0 = x, y0 = y;
      x += re[k + K] * c - im[k + K] * s; y += re[k + K] * s + im[k + K] * c;
      out.push({ x: x0, y: y0, r });
    }
    out.push({ x, y, r: 0 });
    return out;
  }
}

/** Plus petit nombre d'harmoniques sous un écart donné, dans [min, max]. */
export function harmoniquesUtiles(serie, tolerance, min = 6, max = 40) {
  for (let n = min; n < max; n++) if (serie.reconstruire(n).ecart() < tolerance) return n;
  return max;
}

/** Du trait brut à la série : lissage, pas constant, transformée. */
export function analyser(pts, M = 340) {
  const fermee = estFermee(pts);
  if (fermee) {
    const boucle = reechantillonner(pts.concat([pts[0]]), M + 1).slice(0, M);
    return new Serie(boucle, true);
  }
  return new Serie(lisser(reechantillonner(lisser(reechantillonner(pts, M * 2), 3), M), 1), false);
}

/* ---------- Lien de partage ---------- */

const ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";
const VERSION = 1, MAX_POINTS = 64;

/** Douglas-Peucker : garde les coins, retire les points alignés. */
function simplifier(pts, tol) {
  const garde = new Uint8Array(pts.length); garde[0] = garde[pts.length - 1] = 1;
  const pile = [[0, pts.length - 1]];
  while (pile.length) {
    const [i, j] = pile.pop(), a = pts[i], b = pts[j], l = Math.hypot(b.x - a.x, b.y - a.y);
    let pire = 0, m = -1;
    for (let k = i + 1; k < j; k++) {
      const d = l < 1e-6 ? Math.hypot(pts[k].x - a.x, pts[k].y - a.y) : Math.abs(cote(a, b, pts[k])) / l;
      if (d > pire) { pire = d; m = k; }
    }
    if (pire > tol) { garde[m] = 1; pile.push([i, m], [m, j]); }
  }
  return pts.filter((_, k) => garde[k]);
}

/** Tracé -> chaîne base64url de moins de 180 caractères : version, harmoniques, puis x et y sur 8 bits. */
export function encoder(pts, harmoniques = 24) {
  const c = cadre(pts), e = 255 / Math.max(c.l, c.h, 1);
  let tol = Math.max(c.diag * .0015, .2), s = simplifier(pts, tol);
  while (s.length > MAX_POINTS) s = simplifier(pts, tol *= 1.2);
  const o = [VERSION, Math.max(1, Math.min(255, Math.round(harmoniques)))];
  for (const p of s) o.push(Math.round((p.x - c.x) * e), Math.round((p.y - c.y) * e));
  let out = "";
  for (let i = 0; i < o.length; i += 3) {
    const v = (o[i] << 16) | ((o[i + 1] ?? 0) << 8) | (o[i + 2] ?? 0), n = Math.min(4, o.length - i + 1);
    for (let k = 0; k < n; k++) out += ALPHABET[(v >> (18 - 6 * k)) & 63];
  }
  return out;
}

/** Chaîne -> {points (0 à 255), harmoniques}, ou null si elle est invalide. */
export function decoder(chaine) {
  if (typeof chaine !== "string" || !/^[\w-]{10,200}$/.test(chaine)) return null;
  const o = [];
  for (let i = 0; i < chaine.length; i += 4) {
    const bloc = chaine.slice(i, i + 4);
    let v = 0;
    for (let k = 0; k < 4; k++) v = (v << 6) | (k < bloc.length ? ALPHABET.indexOf(bloc[k]) : 0);
    for (let k = 0; k < bloc.length - 1; k++) o.push((v >> (16 - 8 * k)) & 255);
  }
  if (o[0] !== VERSION || !o[1] || o.length % 2) return null;
  const points = [];
  for (let i = 2; i < o.length; i += 2) points.push({ x: o[i], y: o[i + 1] });
  if (points.length < 2 || points.length > MAX_POINTS || longueur(points) < 40) return null;
  return { points, harmoniques: o[1] };
}

const CLE = "juniorEnsea.dessin";
export const memoire = {
  lire() { try { const d = sessionStorage.getItem(CLE); return decoder(d) ? d : null; } catch { return null; } },
  ecrire(d) {
    try { d ? sessionStorage.setItem(CLE, d) : sessionStorage.removeItem(CLE); } catch { /* stockage refusé : le formulaire reçoit quand même l'événement */ }
    document.dispatchEvent(new CustomEvent("junior:dessin", { detail: d }));
  }
};

/* ---------- Rendu ---------- */

const PALETTE = Array.from({ length: 128 }, (_, i) => {
  const t = i / 127, [a, b, u] = t < .55 ? [VIOLET, BLEU, t / .55] : [BLEU, CYAN, (t - .55) / .45];
  return `rgb(${a.map((v, k) => Math.round(v + (b[k] - v) * u)).join(" ")})`;
});

export function degrade(ctx, y0, y1) {
  const g = ctx.createLinearGradient(0, y0, 0, y1);
  g.addColorStop(0, "#5A2F83"); g.addColorStop(.58, "#1D7FC7"); g.addColorStop(1, "#25B7D1");
  return g;
}

/** Silhouette pleine, à partir des coordonnées reconstruites. */
export function remplir(ctx, X, Y, n, style) {
  ctx.beginPath();
  ctx.moveTo(X[0], Y[0]);
  for (let i = 1; i < n; i++) ctx.lineTo(X[i], Y[i]);
  ctx.closePath();
  ctx.fillStyle = style;
  ctx.fill();
}

/** Ruban calligraphique : plein et délié selon l'angle, couleur le long du trait,
    et une réserve de fond là où il repasse sur lui-même (l'ordre des brins reste lisible). */
export function ruban(ctx, X, Y, n, base, fin = 1, reserve = Math.max(2.5, base * .13)) {
  const dernier = (n - 1) * fin, bout = Math.floor(dernier);
  const px = [], py = [];
  let l = 0;
  for (let i = 0; i <= bout; i++) { px.push(X[i]); py.push(Y[i]); }
  if (bout < n - 1) { const u = dernier - bout; px.push(X[bout] + (X[bout + 1] - X[bout]) * u); py.push(Y[bout] + (Y[bout + 1] - Y[bout]) * u); }
  if (px.length < 2) return;
  for (let i = 1; i < px.length; i++) l += Math.hypot(px[i] - px[i - 1], py[i] - py[i - 1]);
  const pas = Math.max(3, base * .16), brins = [];
  let debut = 0, cumul = 0, avant = null;
  for (let i = 1; i < px.length; i++) {
    cumul += Math.hypot(px[i] - px[i - 1], py[i] - py[i - 1]);
    if (cumul < pas && i < px.length - 1) continue;
    const dx = px[i] - px[debut], dy = py[i] - py[debut];
    const cible = base * (.6 + .4 * Math.abs(Math.sin(Math.atan2(dy, dx) + Math.PI / 4)));
    avant = avant === null ? cible : avant + (cible - avant) * .22;
    brins.push({ a: debut, b: i, e: avant, x: (px[i] + px[debut]) / 2, y: (py[i] + py[debut]) / 2, c: Math.min(127, Math.round(i / (n - 1) * 127)) });
    debut = i; cumul = 0;
  }
  const passer = (s, recul = 0) => {
    const a = Math.max(0, s.a - recul);
    ctx.beginPath(); ctx.moveTo(px[a], py[a]);
    for (let k = a + 1; k <= s.b; k++) ctx.lineTo(px[k], py[k]);
    ctx.stroke();
  };
  const voisins = Math.ceil(base * 2.1 / pas), portee = (base * 1.05 + reserve) ** 2;
  ctx.lineJoin = ctx.lineCap = "round"; ctx.strokeStyle = JAUNE;   // liseré : détache le ruban des lettres
  for (const s of brins) { ctx.lineWidth = s.e + reserve * 2; passer(s); }
  brins.forEach((s, i) => {
    let croise = false;
    for (let j = 0; j < i - voisins && !croise; j++) croise = (brins[j].x - s.x) ** 2 + (brins[j].y - s.y) ** 2 < portee;
    if (croise) {
      ctx.lineCap = "butt"; ctx.strokeStyle = JAUNE; ctx.lineWidth = s.e + reserve * 2; passer(s, 1);
    }
    ctx.lineCap = "round";
    for (let j = croise ? Math.max(0, i - 3) : i; j <= i; j++) { ctx.lineWidth = brins[j].e; ctx.strokeStyle = PALETTE[brins[j].c]; passer(brins[j]); }
  });
}

/** Trace deux fois : en jaune sur ce qui est déjà peint, en encre ailleurs. Lisible partout. */
export function bicolore(ctx, tracer) {
  ctx.save();
  ctx.strokeStyle = ctx.fillStyle = JAUNE; ctx.globalCompositeOperation = "source-atop"; tracer();
  ctx.strokeStyle = ctx.fillStyle = ENCRE; ctx.globalCompositeOperation = "destination-over"; tracer();
  ctx.restore();
}

/** Les cercles qui tournent, leurs rayons, et la pointe. */
export function mecanique(ctx, chaine, alpha = 1, epaisseur = 1.25) {
  if (alpha <= 0) return;
  bicolore(ctx, () => {
    ctx.lineWidth = epaisseur;
    ctx.globalAlpha = alpha * .5;
    ctx.beginPath();
    for (const c of chaine) if (c.r > 1.2) { ctx.moveTo(c.x + c.r, c.y); ctx.arc(c.x, c.y, c.r, 0, TOUR); }
    ctx.stroke();
    ctx.globalAlpha = alpha;
    ctx.beginPath(); ctx.moveTo(chaine[0].x, chaine[0].y);
    for (const c of chaine) ctx.lineTo(c.x, c.y);
    ctx.stroke();
    ctx.beginPath(); ctx.arc(chaine[0].x, chaine[0].y, 3, 0, TOUR); ctx.fill();
  });
  const p = chaine[chaine.length - 1];
  pointe(ctx, p.x, p.y, alpha);
}

/** La pointe : encre à cœur jaune, la coupe du trait du visiteur. */
export function pointe(ctx, x, y, alpha = 1, r = 8) {
  ctx.save(); ctx.globalAlpha = alpha;
  ctx.fillStyle = ENCRE; ctx.beginPath(); ctx.arc(x, y, r, 0, TOUR); ctx.fill();
  ctx.fillStyle = JAUNE_VIF; ctx.beginPath(); ctx.arc(x, y, r * .42, 0, TOUR); ctx.fill();
  ctx.restore();
}

/** Trait brut du visiteur : encre à cœur jaune. e = facteur d'épaisseur. */
export function traitBrut(ctx, pts, e = 1) {
  if (!pts.length) return;
  ctx.save(); ctx.lineCap = ctx.lineJoin = "round";
  for (const [style, largeur] of [[ENCRE, 15], [JAUNE_VIF, 5]]) {
    ctx.strokeStyle = ctx.fillStyle = style;
    if (pts.length === 1) { ctx.beginPath(); ctx.arc(pts[0].x, pts[0].y, largeur * e / 2, 0, TOUR); ctx.fill(); continue; }
    let mx = pts[0].x, my = pts[0].y;
    for (let i = 1; i < pts.length; i++) {
      const p = pts[i], q = pts[i + 1], x = q ? (p.x + q.x) / 2 : p.x, y = q ? (p.y + q.y) / 2 : p.y;
      ctx.lineWidth = Math.max(.6, largeur * e * (p.e ?? 1));
      ctx.beginPath(); ctx.moveTo(mx, my); ctx.quadraticCurveTo(p.x, p.y, x, y); ctx.stroke();
      mx = x; my = y;
    }
  }
  ctx.restore();
}

export const epaisseurRuban = (serie) => {
  let a = Infinity, b = Infinity, c = -Infinity, d = -Infinity;
  for (let i = 0; i < serie.M; i++) { a = Math.min(a, serie.cibleX[i]); c = Math.max(c, serie.cibleX[i]); b = Math.min(b, serie.cibleY[i]); d = Math.max(d, serie.cibleY[i]); }
  serie.haut = b; serie.bas = d;
  return Math.max(9, Math.min(38, Math.hypot(c - a, d - b) * .062));
};

/** Rendu final d'une série déjà reconstruite : silhouette pleine ou ruban. avance : part du trait déjà parcourue. */
export function rendre(ctx, serie, base, avance = 1, plein = 1) {
  if (serie.fermee && avance >= 1) {
    if (plein < 1) ruban(ctx, ...boucler(serie), base * .5);
    ctx.save(); ctx.globalAlpha *= plein;
    remplir(ctx, serie.X, serie.Y, serie.S, degrade(ctx, serie.haut, serie.bas)); ctx.restore();
  } else if (serie.fermee) ruban(ctx, ...boucler(serie), base * .5, avance);
  else ruban(ctx, serie.X, serie.Y, serie.M, base, avance);
}
const boucler = (s) => [[...s.X, s.X[0]], [...s.Y, s.Y[0]], s.S + 1];

/** Fil du tracé d'origine, au cœur du ruban. */
export function fil(ctx, serie, epaisseur = 2, alpha = 1) {
  bicolore(ctx, () => {
    ctx.globalAlpha = alpha; ctx.lineWidth = epaisseur; ctx.lineJoin = ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(serie.cibleX[0], serie.cibleY[0]);
    for (let i = 1; i < serie.M; i++) ctx.lineTo(serie.cibleX[i], serie.cibleY[i]);
    if (serie.fermee) ctx.closePath();
    ctx.stroke();
  });
}

/* ---------- Canvas ---------- */

export function dimensionner(canvas) {
  const r = Math.min(2, devicePixelRatio || 1), l = canvas.clientWidth, h = canvas.clientHeight;
  if (canvas.width !== Math.round(l * r) || canvas.height !== Math.round(h * r)) { canvas.width = Math.round(l * r); canvas.height = Math.round(h * r); }
  const ctx = canvas.getContext("2d");
  ctx.setTransform(r, 0, 0, r, 0, 0);
  return { ctx, l, h, r };
}

export const calme = matchMedia("(prefers-reduced-motion: reduce)");
export const adoucir = (t) => t < .5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2;

/** Rejoue un tracé dans un petit canvas (aperçu, confirmation). Renvoie une fonction d'arrêt. */
export function rejouer(canvas, points, harmoniques = 24, { duree = 2600, marge = 26 } = {}) {
  let raf = 0, debut = 0, vu = true, serie, base, vue;
  const preparer = () => {
    vue = dimensionner(canvas);
    if (!vue.l || !vue.h) return false;
    const zone = { x: marge, y: marge, l: vue.l - 2 * marge, h: vue.h - 2 * marge };
    serie = analyser(transformer(points, ajuster(points, zone, { agrandir: true })), 220);
    base = epaisseurRuban(serie); serie.reconstruire(harmoniques);
    return true;
  };
  const peindre = (t) => {
    vue.ctx.clearRect(0, 0, vue.l, vue.h);
    const a = Math.min(1, t / .86);
    rendre(vue.ctx, serie, base, adoucir(a), Math.max(0, (t - .86) / .14));
    fil(vue.ctx, serie, 1.5, .9);
    if (t < 1) mecanique(vue.ctx, serie.cercles(adoucir(a) * (serie.fermee ? 1 : (serie.M - 1) / serie.S), harmoniques), Math.min(1, (1 - t) / .14));
  };
  const image = (h) => {
    raf = 0; debut ||= h;
    const t = Math.min(1, (h - debut) / duree);
    peindre(t);
    if (t < 1 && vu) raf = requestAnimationFrame(image);
  };
  const io = new IntersectionObserver(([e]) => { vu = e.isIntersecting; if (vu && !raf && serie && !calme.matches) raf = requestAnimationFrame(image); });
  const ro = new ResizeObserver(() => { if (preparer()) { if (calme.matches) peindre(1); else if (!raf) raf = requestAnimationFrame(image); } });
  io.observe(canvas); ro.observe(canvas);
  return () => { cancelAnimationFrame(raf); io.disconnect(); ro.disconnect(); };
}
