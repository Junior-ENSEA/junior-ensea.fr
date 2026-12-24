// Création web : démo « du gribouillis au site », mesures en direct, rayons X, capteur.
const calme = matchMedia("(prefers-reduced-motion: reduce)");
const borne = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const mix = (a, b, k) => a + (b - a) * k;
const doux = (k) => k * k * (3 - 2 * k);
const nombre = (v, d = 0) => v.toLocaleString("fr-FR", { minimumFractionDigits: d, maximumFractionDigits: d });

/* ------------------------------------------------------------------ *
 * Écriture à la main : un alphabet filaire dessiné trait par trait.
 * Ligne de base à 0, hauteur d'x à 1. Traits séparés par « ; ».
 * ------------------------------------------------------------------ */
const LETTRES = {
  a: ".8 .8 .5 1 .12 .75 .05 .35 .28 .02 .6 .2 .8 .7 .82 .95 .8 .4 .9 .04 1.05 .12",
  b: ".15 1.9 .12 1 .12 .1 .15 .5 .45 .98 .8 .7 .75 .2 .4 0 .12 .15",
  c: ".8 .8 .5 1 .12 .7 .1 .3 .4 0 .8 .15",
  d: ".8 .8 .45 1 .1 .65 .1 .2 .4 0 .75 .4 .85 1.9 .82 .8 .85 .05 1 .08",
  e: ".1 .5 .5 .55 .8 .7 .55 1 .2 .85 .08 .4 .35 0 .8 .15",
  f: ".7 1.75 .45 1.9 .3 1.5 .3 .5 .28 -.05;.02 .95 .65 1",
  g: ".8 .8 .45 1 .1 .6 .3 .1 .7 .35 .82 .95 .8 0 .6 -.7 .15 -.6",
  h: ".12 1.9 .1 .9 .1 0;.1 .5 .45 1 .75 .8 .75 .3 .8 0",
  i: ".15 .95 .15 .4 .2 0;.15 1.4 .2 1.46",
  l: ".15 1.9 .12 .9 .15 .1 .35 .02",
  m: ".1 1 .1 0;.1 .6 .35 1 .55 .8 .55 0;.55 .6 .85 1 1.05 .8 1.08 0",
  n: ".1 1 .1 0;.1 .5 .45 1 .75 .8 .75 .3 .82 0",
  o: ".5 1 .15 .8 .08 .35 .4 0 .8 .3 .78 .8 .45 1.02",
  p: ".1 1 .1 0 .08 -.8;.1 .6 .45 1 .8 .7 .7 .15 .35 0 .1 .25",
  q: ".8 .8 .45 1 .1 .6 .3 .05 .7 .3 .82 .95 .8 0 .85 -.8",
  r: ".1 1 .12 0;.12 .55 .35 .95 .65 .95",
  s: ".7 .85 .4 1 .15 .8 .4 .52 .68 .3 .45 0 .08 .12",
  t: ".3 1.6 .28 .5 .35 .05 .65 .05;.02 1 .62 1.03",
  u: ".1 1 .1 .35 .35 0 .7 .3 .78 1 .78 .3 .88 0",
  v: ".05 1 .4 0 .78 1.02",
  O: ".6 1.7 .15 1.4 .05 .6 .5 0 1.1 .4 1.1 1.3 .6 1.72",
  "'": ".1 1.9 .05 1.5", "!": ".12 1.8 .1 .5;.1 .1 .13 .04", "?": ".05 1.5 .4 1.85 .7 1.5 .35 .95 .35 .5;.35 .1 .37 .04",
  1: ".05 1.3 .35 1.7 .35 0", 2: ".08 1.4 .4 1.7 .72 1.35 .4 .6 .05 .02 .8 .05", 3: ".1 1.5 .5 1.7 .7 1.3 .3 .95 .75 .6 .5 .02 .05 .2",
  4: ".6 1.7 .05 .5 .8 .5;.6 .9 .58 0", 8: ".6 1.5 .3 1.7 .1 1.3 .6 .7 .6 .2 .3 0 .05 .3 .55 1 .62 1.45", 9: ".7 1.3 .35 1.7 .08 1.2 .4 .9 .7 1.3 .6 .5 .4 0",
};
const ACCENTS = { é: ["e", ".4 1.3 .68 1.6"], è: ["e", ".25 1.6 .5 1.3"], ë: ["e", ".2 1.4 .23 1.46;.62 1.42 .65 1.48"], à: ["a", ".25 1.6 .5 1.3"] };

const lisser = (p, n) => { // Catmull-Rom
  const s = [];
  for (let i = 0; i < p.length - 1; i++) {
    const a = p[Math.max(0, i - 1)], b = p[i], c = p[i + 1], d = p[Math.min(p.length - 1, i + 2)];
    for (let j = 0; j < n; j++) {
      const t = j / n, t2 = t * t, t3 = t2 * t;
      s.push([0, 1].map((k) => .5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t2 + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t3)));
    }
  }
  s.push(p[p.length - 1]);
  return s;
};
const lireTraits = (s) => s.split(";").map((t) => {
  const v = t.trim().split(/\s+/).map(Number), p = [];
  for (let i = 0; i < v.length; i += 2) p.push([v[i], v[i + 1]]);
  return p;
});
const ecrire = (mot) => { // traits en unités de hauteur d'x, y vers le haut
  const traits = [];
  let x = 0, alea = mot.length * 7;
  for (const c of mot) {
    if (c === " ") { x += .7; continue; }
    const [base, accent] = ACCENTS[c] || [c];
    if (!LETTRES[base]) continue;
    const t = lireTraits(LETTRES[base]).concat(accent ? lireTraits(accent) : []);
    const dy = Math.sin(alea += 2.4) * .07, pente = .12;
    let large = 0;
    t.forEach((p) => {
      traits.push(lisser(p.map(([a, b]) => [x + a + b * pente, b + dy]), p.length > 2 ? 4 : 2));
      p.forEach(([a]) => { large = Math.max(large, a); });
    });
    x += large + .2;
  }
  return { traits, large: x - .2 };
};

/* ------------------------------------------------------------------ *
 * La démo : chaque élément du site fini est mesuré dans le DOM, puis
 * dessiné comme un croquis qui se redresse vers cette mesure.
 * ------------------------------------------------------------------ */
const JAUNE = [255, 210, 31], CYAN = [37, 183, 209];

function demo(scene) {
  const ecran = scene.querySelector("[data-web-ecran]"), site = ecran.querySelector(".web-site");
  const toile = ecran.querySelector("canvas"), ctx = toile.getContext("2d");
  const curseur = scene.querySelector("input[type=range]#web-curseur"), piste = scene.querySelector(".web-piste");
  const boutons = [...scene.querySelectorAll("[data-aller]")];
  let L = 0, H = 0, sol = 0, items = [], cotes = [], colonnes = [];
  let t = calme.matches ? 1 : 0, cible = t, manuel = calme.matches, visible = false, boucle = 0, avant = 0, dessin = calme.matches ? 1 : 0, dernier = "";

  const vague = (d, g) => Math.sin(d * .021 + g) * .62 + Math.sin(d * .057 + g * 1.7) * .34 + Math.sin(d * .11 + g * 2.9) * .1;

  const relever = () => {
    const cadre = ecran.getBoundingClientRect();
    if (!cadre.width) return;
    L = cadre.width; H = cadre.height;
    const r = Math.min(devicePixelRatio || 1, 2);
    toile.width = Math.round(L * r); toile.height = Math.round(H * r);
    ctx.setTransform(r, 0, 0, r, 0, 0);
    site.classList.add("est-mesure");
    const place = (el) => { const b = el.getBoundingClientRect(); return { x: b.left - cadre.left, y: b.top - cadre.top, l: b.width, h: b.height }; };
    const encre = (el) => { const p = document.createRange(); p.selectNodeContents(el); return place(p); };
    items = [];
    const petit = L < 560;
    site.querySelectorAll("[data-v]").forEach((el, i) => {
      const it = { el, dv: +el.dataset.v, seuil: 0, traits: [], ajout: Boolean(el.closest(".web-s-heure label, .web-s-bord label, .web-s-peupliers, .web-s-village, .web-s-loin, .web-s-champ")), g: i * 1.37 };
      const gros = "gros" in el.dataset;
      it.gros = gros;
      const b = "mot" in el.dataset ? encre(el) : place(el);
      if (b.l > 1 && b.h > 1 && b.x < L && b.y < H && !(petit && el.matches("legend"))) {
        it.seuil = .02 + .1 * borne((b.x + b.l / 2) / L) + .03 * Math.abs(Math.sin(it.g));
        if ("trace" in el.dataset) { it.decor = el.closest(".web-s-paysage"); tracer(it, el, b); }
        else if ("mot" in el.dataset) mot(it, el.dataset.mot, b, gros, petit);
        else if ("boite" in el.dataset) boite(it, b);
      }
      items.push(it);
    });
    // Annotations griffonnées sur l'illustration : elles disparaissent quand l'équipe a compris.
    const ancre = (s) => place(site.querySelector(s));
    const s = ancre(".web-s-soleil"), c = ancre(".web-s-coque");
    if (!petit) note("soleil !", Math.min(s.x + s.l + 26, L - 110), s.y + s.h * .35, 15, [s.x + s.l + 6, s.y + s.h * .5]);
    if (!petit) note("la rivière", c.x + c.l + L * .05, c.y + c.h + 46, 15, [c.x + c.l * .9, c.y + c.h + 12]);

    // Cotes : dimensions CSS réelles des éléments du site fini.
    const titre = [...site.querySelectorAll("[data-gros]")].map(encre), res = ancre(".web-s-reserver");
    sol = res.y;
    const lt = Math.max(...titre.map((b) => b.l));
    cotes = [
      { a: [titre[0].x, titre[1].y + titre[1].h + 4], b: [titre[0].x + lt, titre[1].y + titre[1].h + 4] },
      { a: [res.x, res.y - 14], b: [res.x + res.l, res.y - 14] },
      ...(petit ? [] : [{ a: [res.x + res.l * .52, 0], b: [res.x + res.l * .52, res.y - 14] }, { a: [0, titre[0].y + titre[0].h * .5], b: [titre[0].x, titre[0].y + titre[0].h * .5] }]),
    ];
    const n = petit ? 4 : 12, m = res.x, g = petit ? 8 : 20, w = (L - 2 * m - g * (n - 1)) / n;
    colonnes = Array.from({ length: n }, (_, k) => [m + k * (w + g), w]);
    site.classList.remove("est-mesure");
    dernier = "";
  };

  const ajouter = (it, final, brouillon) => it.traits.push({ b: final, a: brouillon || final });
  const secouer = (pts, it, amp, dx, dy, rot, ech = 1) => {
    const cx = pts.reduce((s, p) => s + p[0], 0) / pts.length, cy = pts.reduce((s, p) => s + p[1], 0) / pts.length;
    let d = 0;
    return pts.map((p, i) => {
      if (i) d += Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]);
      const x = (p[0] - cx) * ech, y = (p[1] - cy) * ech;
      return [cx + dx + x * Math.cos(rot) - y * Math.sin(rot) + vague(d, it.g) * amp, cy + dy + x * Math.sin(rot) + y * Math.cos(rot) + vague(d, it.g + 9) * amp];
    });
  };

  function tracer(it, el, b) {
    const boite = el.getBBox(), long = el.getTotalLength(), ex = b.l / boite.width, ey = b.h / boite.height;
    const n = Math.round(borne(long * ex / 5, 20, 420)), pts = [];
    for (let i = 0; i <= n; i++) {
      const p = el.getPointAtLength(long * i / n);
      pts.push([b.x + (p.x - boite.x) * ex, b.y + (p.y - boite.y) * ey]);
    }
    const genre = el.dataset.trace, taille = Math.min(b.l, b.h), a = genre === "riviere" ? 9 : borne(taille * .09, 2, 14);
    ajouter(it, pts, secouer(pts, it, a, a * .8, -a * .5, genre === "canot" ? -.09 : .012, genre === "canot" ? 1.25 : 1));
    if (genre === "soleil") {
      const cx = b.x + b.l / 2, cy = b.y + b.h / 2, r = b.l / 2;
      for (let k = 0; k < 11; k++) {
        const an = k / 11 * 6.283 + .2, r2 = r * (1.42 + .16 * Math.sin(k * 5));
        const bord = [cx + Math.cos(an) * r, cy + Math.sin(an) * r];
        ajouter(it, [bord, bord, bord], [1.16, 1.3, r2 / r].map((q, j) => [cx + 4 + Math.cos(an + j * .03) * r * q, cy - 3 + Math.sin(an + j * .03) * r * q]));
      }
    }
  }

  function boite(it, b) {
    const pas = 9, pts = [], x2 = b.x + b.l, y2 = b.y + b.h;
    const cote = (x0, y0, x1, y1) => { const n = Math.max(2, Math.round(Math.hypot(x1 - x0, y1 - y0) / pas)); for (let i = 0; i < n; i++) pts.push([mix(x0, x1, i / n), mix(y0, y1, i / n)]); };
    cote(b.x, b.y, x2, b.y); cote(x2, b.y, x2, y2); cote(x2, y2, b.x, y2); cote(b.x, y2, b.x, b.y);
    pts.push([b.x, b.y], [b.x, b.y]);
    const amp = borne(b.h * .06, 2, 6), k = Math.sin(it.g);
    const brouillon = secouer(pts, it, amp, k * 4, Math.cos(it.g) * 4, k * .008);
    const f = brouillon.length - 1;
    brouillon[f] = [brouillon[f][0] + 5, brouillon[f][1] - 11];
    ajouter(it, pts, brouillon);
  }

  function mot(it, texte, b, gros, petit) {
    const ligne = b.y + b.h * (gros ? .86 : .56);
    if (texte === "~") { // paragraphe griffonné
      const n = Math.max(12, Math.round(b.l / 3)), f = [], a = [];
      for (let i = 0; i <= n; i++) {
        const x = b.x + b.l * i / n, q = i * 1.05;
        f.push([x, ligne]);
        a.push([x + Math.cos(q) * 6, ligne + Math.sin(q) * 7 * (.75 + .45 * Math.sin(i * .17 + it.g)) + vague(x, it.g) * 3]);
      }
      return ajouter(it, f, a);
    }
    const { traits, large } = ecrire(texte);
    it.petitMot = !gros;
    const ech = gros ? Math.min(b.h * .42, b.l * 1.12 / large) : borne(b.l * 1.15 / large, petit ? 8 : 10, petit ? 9 : 13);
    const y0 = b.y + b.h * (gros ? .84 : .72), incl = Math.sin(it.g) * .03 - .015;
    traits.forEach((p) => ajouter(it, p.map(([x]) => [b.x + b.l * borne(x / large), ligne]),
      p.map(([x, y]) => [b.x + x * ech, y0 - y * ech + x * ech * incl])));
  }

  function note(texte, x, y, ech, vers) {
    const it = { el: null, dv: 0, seuil: 0, traits: [], note: true, g: x };
    const { traits, large } = ecrire(texte), v = vers;
    traits.forEach((p) => { const a = p.map(([px, py]) => [x + px * ech, y - py * ech]); ajouter(it, a.map(() => v), a); });
    const d = [[x - 5, y - ech * .3], [mix(x, v[0], .5), mix(y, v[1], .5) + 9], v];
    if (Math.hypot(x - v[0], y - v[1]) > 24) ajouter(it, d.map(() => v), lisser(d, 6));
    items.push(it);
  }

  const peindre = (temps) => {
    ctx.clearRect(0, 0, L, H);
    ctx.lineCap = ctx.lineJoin = "round";
    const trame = doux(borne((t - .16) / .2)) * (1 - doux(borne((t - .56) / .16)));
    if (trame > .01) {
      ctx.fillStyle = `rgb(37 183 209 / ${.09 * trame})`;
      colonnes.forEach(([x, w]) => ctx.fillRect(x, 0, w, H * trame));
    }
    const frame = calme.matches ? 0 : Math.floor(temps / 140) % 5;
    const total = items.length;
    items.forEach((it, i) => {
      const u = doux(borne((t - it.seuil) / .34)), v = it.el ? doux(borne((t - .52 - it.dv) / .14)) : 0;
      if (it.el && it.p !== v) { it.p = v; it.el.style.setProperty("--p", v.toFixed(3)); }
      if (it.gros) { const w = doux(borne((t - .33) / .14)); if (it.w !== w) { it.w = w; it.el.style.setProperty("--u", w.toFixed(3)); } }
      if (!it.traits.length) return;
      let alpha = (1 - doux(borne((v - .45) / .55))) * (it.note ? 1 - u : it.ajout ? u : 1);
      if (alpha < .01) return;
      const part = it.ajout ? u : borne((dessin * (total * .5 + 14) - i * .5) / 14);
      if (part <= 0) return;
      const c = it.ajout ? CYAN : JAUNE.map((k, j) => Math.round(mix(k, CYAN[j], u)));
      ctx.strokeStyle = `rgb(${c.join(" ")} / ${alpha})`;
      ctx.lineWidth = mix(it.gros ? 5 : it.petitMot || L < 560 ? 2 : 2.6, it.gros ? 1.5 : 1.25, it.ajout ? 1 : u);
      const boue = it.ajout ? 0 : (1 - u) * .9;
      ctx.save();
      if (it.decor) { ctx.beginPath(); ctx.rect(0, 0, L, sol); ctx.clip(); } // le paysage passe derrière le formulaire
      ctx.beginPath();
      const nb = it.traits.length;
      it.traits.forEach((s, k) => {
        const local = borne(part * nb - k), fin = Math.ceil((s.b.length - 1) * local);
        for (let j = 0; j <= fin && local > 0; j++) {
          const g = j * .42 + k * 2 + frame * 11 + it.g, x = mix(s.a[j][0], s.b[j][0], it.ajout ? 1 : u) + Math.sin(g) * boue, y = mix(s.a[j][1], s.b[j][1], it.ajout ? 1 : u) + Math.cos(g * 1.3) * boue;
          j ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
        }
      });
      ctx.stroke();
      ctx.restore();
    });
    const vis = doux(borne((t - .36) / .1)) * (1 - doux(borne((t - .56) / .08)));
    if (vis > .01) cotes.forEach((c) => coter(c, vis));
  };

  const coter = ({ a, b }, k) => {
    const h = Math.abs(a[1] - b[1]) < 1, val = Math.round(h ? b[0] - a[0] : b[1] - a[1]);
    const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], q = (p) => [mix(m[0], p[0], k), mix(m[1], p[1], k)], A = q(a), B = q(b);
    ctx.strokeStyle = ctx.fillStyle = `rgb(255 255 255 / ${k})`;
    ctx.lineWidth = 1.25;
    ctx.beginPath(); ctx.moveTo(...A); ctx.lineTo(...B);
    [A, B].forEach(([x, y]) => h ? (ctx.moveTo(x, y - 6), ctx.lineTo(x, y + 6)) : (ctx.moveTo(x - 6, y), ctx.lineTo(x + 6, y)));
    ctx.stroke();
    ctx.font = "14px Sligoil, monospace"; ctx.textBaseline = "middle";
    const txt = `${val} px`, l = ctx.measureText(txt).width + 12, etroit = h && l > b[0] - a[0], X = borne(m[0], l / 2 + 4, L - l / 2 - 4), Y = etroit ? m[1] - 20 : m[1];
    ctx.fillStyle = `rgb(37 43 115 / ${k})`; ctx.fillRect(X - l / 2, Y - 11, l, 22);
    ctx.fillStyle = `rgb(255 255 255 / ${k})`; ctx.textAlign = "center"; ctx.fillText(txt, X, Y + 1);
  };

  const annoncer = () => {
    const v = Math.round(cible * 100), fini = t > .985;
    if (document.activeElement !== curseur || !manuel || +curseur.value !== v) curseur.value = manuel ? v : Math.round(t * 100);
    curseur.setAttribute("aria-valuetext", v < 15 ? "Croquis" : v < 42 ? "Le croquis se redresse" : v < 58 ? "Maquette cotée" : v < 98 ? "Le site se remplit" : "Site fini");
    const pres = t < .1 ? 0 : t > .4 && t < .6 ? 50 : t > .95 ? 100 : -1;
    boutons.forEach((b) => b.setAttribute("aria-pressed", String(+b.dataset.aller === pres)));
    site.inert = !fini;
    site.classList.toggle("est-fini", fini);
  };

  // Le défilement amorce le mouvement ; dès que le visiteur prend la main, il la garde.
  const lireDefilement = () => {
    if (manuel) return;
    const r = scene.getBoundingClientRect();
    let p;
    if (scene.classList.contains("est-epingle")) p = (parseFloat(getComputedStyle(piste).top) - r.top) / (r.height - piste.offsetHeight);
    else p = (innerHeight * .55 - ecran.getBoundingClientRect().top) / (innerHeight * .55 + ecran.offsetHeight * .25);
    cible = p < .06 ? 0 : p < .42 ? .5 * (p - .06) / .36 : p < .52 ? .5 : p < .86 ? .5 + .5 * (p - .52) / .34 : 1;
  };

  const image = (temps) => {
    boucle = 0;
    if (!visible) return;
    const dt = Math.min(.05, (temps - avant) / 1000 || .016);
    avant = temps;
    lireDefilement();
    t += (cible - t) * (calme.matches ? 1 : 1 - Math.exp(-dt * 10));
    if (Math.abs(cible - t) < .0008) t = cible;
    if (dessin < 1) dessin = Math.min(1, Math.max(dessin + dt / 2.2, t * 4));
    const cle = `${t.toFixed(4)}|${dessin < 1 ? temps : 1}|${t < .36 ? Math.floor(temps / 140) : 0}`;
    if (cle !== dernier) { dernier = cle; peindre(temps); annoncer(); }
    boucle = requestAnimationFrame(image);
  };
  const lancer = () => { if (visible && !boucle && !document.hidden) { avant = performance.now(); boucle = requestAnimationFrame(image); } };
  document.addEventListener("visibilitychange", lancer);
  const prendre = (v) => { manuel = true; cible = borne(v); dessin = 1; lancer(); };

  curseur.addEventListener("input", () => prendre(curseur.value / 100));
  boutons.forEach((b) => b.addEventListener("click", () => prendre(b.dataset.aller / 100)));
  site.addEventListener("focusin", () => { if (t > .985) prendre(1); });

  let tir = null;
  ecran.addEventListener("pointerdown", (e) => { if (e.button === 0) tir = { x: e.clientX, y: e.clientY, t: cible, id: e.pointerId, actif: false }; });
  ecran.addEventListener("pointermove", (e) => {
    if (!tir || e.pointerId !== tir.id) return;
    const dx = e.clientX - tir.x;
    if (!tir.actif) {
      if (Math.abs(dx) < 8 || Math.abs(dx) < Math.abs(e.clientY - tir.y)) return;
      tir.actif = true; tir.t = t;
      ecran.setPointerCapture(e.pointerId);
      ecran.classList.add("est-tire");
    }
    prendre(tir.t + dx / (L * .85));
  });
  const lacher = () => {
    if (tir?.actif) { // un glissé ne doit pas valider le bouton sous le doigt
      const stop = (e) => { e.preventDefault(); e.stopPropagation(); };
      ecran.addEventListener("click", stop, { capture: true, once: true });
      setTimeout(() => ecran.removeEventListener("click", stop, { capture: true }), 60);
    }
    tir = null; ecran.classList.remove("est-tire");
  };
  ecran.addEventListener("pointerup", lacher);
  ecran.addEventListener("pointercancel", lacher);
  ecran.addEventListener("dragstart", (e) => e.preventDefault());

  const amenager = () => {
    if (!calme.matches) scene.classList.toggle("est-epingle", piste.offsetHeight + 12 <= innerHeight);
    relever(); peindre(performance.now()); annoncer();
  };
  // Rail : tremblé à gauche, net à droite.
  let d = "M0 20";
  for (let x = 6; x <= 480; x += 6) d += `L${x} ${(20 + vague(x * 1.5, 2) * 17 * (1 - x / 480) ** .8).toFixed(1)}`;
  scene.querySelector(".web-rail-trait").setAttribute("d", d);
  scene.querySelector(".web-rail-ruban").setAttribute("d", "M480 20H1000");

  new ResizeObserver(amenager).observe(ecran);
  document.fonts?.ready.then(amenager);
  new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
    if (!visible && !calme.matches) { manuel = false; }
    lancer();
  }).observe(ecran);
}

/* Le site fictif, une fois fini : de vraies règles de réservation. */
function siteFictif(site) {
  const lire = (n) => site.querySelector(`[name="${n}"]:checked`), resume = site.querySelector(".web-s-resume"), bouton = site.querySelector(".web-s-bouton");
  const soir = site.querySelector('[name="web-heure"][value="18"]'), noms = { auvers: "Auvers", pontoise: "Pontoise", cergy: "Cergy" };
  const maj = () => {
    const balade = lire("web-balade");
    soir.disabled = balade.value !== "auvers"; // au-delà, on arriverait de nuit
    if (soir.disabled && soir.checked) site.querySelector('[name="web-heure"][value="14"]').checked = true;
    const debut = +lire("web-heure").value * 60, fin = debut + +balade.dataset.duree, n = +lire("web-bord").value;
    const h = (m) => `${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60}` : ""}`;
    resume.textContent = `De L'Isle-Adam à ${noms[balade.value]}, départ ${h(debut)}, arrivée vers ${h(fin)}. ${n > 1 ? `${n} personnes` : "Une personne"}, retour en navette.`;
    bouton.firstElementChild.textContent = "Réserver"; bouton.classList.remove("est-note");
  };
  site.addEventListener("change", maj);
  bouton.addEventListener("click", () => {
    bouton.firstElementChild.textContent = "C'est réservé"; bouton.classList.add("est-note");
    resume.textContent = "Réservation fictive, bien sûr. Le même bouton sur votre site, lui, vous préviendra.";
  });
  maj();
}

/* ------------------------------------------------------------------ *
 * Mesures : lues dans la Performance API, rien n'est écrit d'avance.
 * ------------------------------------------------------------------ */
function mesures(liste) {
  const chrono = document.querySelector("[data-web-chrono]");
  document.querySelector("[data-web-recharger]")?.addEventListener("click", () => location.reload());
  if (!performance.getEntriesByType) return;
  const poids = (o) => o >= 1e6 ? `${nombre(o / 1e6, 1)} Mo` : `${nombre(o / 1e3, o < 1e4 ? 1 : 0)} ko`;
  const accord = () => { try { return Boolean(JSON.parse(localStorage.getItem("juniorEnsea.cookieConsent.v2"))?.analytics); } catch { return false; } };
  const genre = (u) => /\.woff2?$/.test(u) ? "police" : /\.js$/.test(u) ? "script" : /\.css$/.test(u) ? "style" : /\.(svg|png|webp|jpe?g|ico|avif)$/.test(u) ? "image" : "donnée";
  let ouvert = false;

  const lire = () => {
    const nav = performance.getEntriesByType("navigation")[0];
    if (!nav?.responseEnd) return;
    const res = performance.getEntriesByType("resource"), ici = (e) => new URL(e.name).origin === location.origin;
    const miens = [nav, ...res.filter(ici)], tiers = res.filter((e) => !ici(e) && /^https?:/.test(e.name));
    const fcp = performance.getEntriesByName("first-contentful-paint")[0]?.startTime;
    const enCache = miens.filter((e) => !e.transferSize && e.encodedBodySize).length;
    const total = miens.reduce((s, e) => s + (e.transferSize || e.encodedBodySize || 0), 0);
    const lignes = [];
    if (total) lignes.push([poids(total), "Poids de cette page",
      `Sur une connexion à 10 Mbit/s, cela se télécharge en ${nombre(total * 8 / 1e7, 1)} s. ` + (enCache ? `Votre navigateur avait déjà ${enCache} fichier${enCache > 1 ? "s" : ""} en mémoire : nous comptons leur taille compressée, comme pour une première visite.` : "C'est ce qui vient de transiter, polices et images comprises.")]);
    lignes.push([nombre(miens.length), "Fichiers demandés", "Chaque fichier est un aller-retour avec le serveur. Moins il y en a, mieux la page supporte un réseau capricieux."]);
    if (fcp) lignes.push([fcp < 1000 ? `${nombre(fcp)} ms` : `${nombre(fcp / 1000, 1)} s`, "Avant le premier affichage",
      (fcp <= 1800 ? "Google classe « bon » tout ce qui tient sous 1,8 s : nous y sommes, chez vous, maintenant." : fcp <= 3000 ? "Google classe « bon » ce qui tient sous 1,8 s. Nous n'y sommes pas sur votre connexion, et nous vous le disons." : "C'est lent : au-delà de 3 s, Google parle d'un mauvais résultat. Votre réseau ou nous, à voir.") + (enCache ? " Le cache y contribue." : "")]);
    lignes.push([nombre(tiers.length), accord() ? "Requêtes vers des tiers" : "Requêtes vers des tiers, sans votre accord",
      accord() ? "Vous avez accepté la mesure d'audience, ces appels en viennent. Changez d'avis en bas de page, rechargez et comparez." : tiers.length ? "Il devrait y en avoir zéro. Une extension de votre navigateur peut en ajouter, sinon écrivez-nous." : "Aucune régie, aucun traceur, aucune police chargée ailleurs. Google Analytics attend votre accord."]);
    liste.replaceChildren(...lignes.map(([v, titre, texte]) => {
      const d = document.createElement("div");
      d.innerHTML = '<dt></dt><dd class="web-valeur"></dd><dd></dd>';
      d.children[0].textContent = titre; d.children[1].textContent = v; d.children[2].textContent = texte;
      return d;
    }));
    if (!chrono) return;
    const seuil = nav.loadEventStart || Infinity, premiers = miens.filter((e) => e.startTime <= seuil), apres = miens.length - premiers.length;
    const fin = Math.max(...premiers.map((e) => e.responseEnd), fcp || 0) * 1.04, pc = (v) => `${(v / fin * 100).toFixed(2)}%`;
    chrono.hidden = false;
    if (!ouvert) { ouvert = true; chrono.open = Boolean(document.querySelector(".web-page")) && matchMedia("(min-width: 60.01rem)").matches; }
    chrono.querySelector("ol").replaceChildren(...premiers.slice(0, 40).map((e, i) => {
      const li = document.createElement("li"), chemin = new URL(e.name).pathname;
      li.innerHTML = '<span></span><div aria-hidden="true"></div><span class="mesure"></span>';
      li.children[0].append(i ? chemin.split("/").pop() : "cette page", " ");
      const g = document.createElement("b"); g.textContent = i ? genre(chemin) : "HTML"; li.children[0].append(g);
      li.children[1].style.cssText = `--g:${pc(e.startTime)};--l:${pc(e.responseEnd - e.startTime)}`;
      li.children[2].textContent = poids(e.transferSize || e.encodedBodySize || 0);
      return li;
    }));
    chrono.querySelector(".web-chrono-pied").textContent = `Largeur de l'écran : ${nombre(fin)} ms.` + (fcp ? ` Trait jaune, premier affichage : ${nombre(fcp)} ms.` : "") + (apres ? ` Fichiers chargés plus tard, au défilement : ${apres}.` : "");
    chrono.querySelector("ol").style.setProperty("--fcp", fcp ? (fcp / fin).toFixed(4) : -1);
  };
  const apres = () => setTimeout(lire, 60);
  document.readyState === "complete" ? apres() : addEventListener("load", apres);
  lire();
  try { let n; new PerformanceObserver(() => { clearTimeout(n); n = setTimeout(lire, 400); }).observe({ entryTypes: ["resource", "paint"] }); } catch {}
}

/* ------------------------------------------------------------------ *
 * Rayons X : la page montre sa construction, valeurs lues en direct.
 * ------------------------------------------------------------------ */
function rayonsX(bascule) {
  const racine = document.documentElement, main = document.querySelector("main");
  const CIBLES = "h1, h2, h3, p, a.btn, a.lien, li, summary, dt, dd, label, input, button, pre, table, figure, .wrap > *, section";
  const horsDemo = (el) => el && !el.closest(".web-ecran, .web-rail, .fil");
  let actif = false, courant = null, toile, ctx, lecteur, prevu = 0, couleurs = new Map(), jetons = [], liste = [];
  document.querySelector("[data-web-rx-appel]").hidden = false;

  const lum = (c) => c.slice(0, 3).map((v) => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }).reduce((s, v, i) => s + v * [.2126, .7152, .0722][i], 0);
  const rvb = (s) => (s.match(/[\d.]+/g) || []).map(Number);
  const fondDe = (el) => { for (; el; el = el.parentElement) { const c = rvb(getComputedStyle(el).backgroundColor); if (c.length === 3 || c[3] > .99) return c; } return [255, 255, 255]; };
  const px = (v) => nombre(parseFloat(v), parseFloat(v) % 1 ? 1 : 0);

  // Avant de changer les couleurs, on relève les vraies.
  const relever = () => {
    liste = [...main.querySelectorAll(CIBLES)].filter((e) => horsDemo(e) && e.offsetWidth);
    couleurs = new Map(liste.map((e) => { const a = lum(rvb(getComputedStyle(e).color)), b = lum(fondDe(e)); return [e, (Math.max(a, b) + .05) / (Math.min(a, b) + .05)]; }));
    const sonde = document.createElement("span"); main.append(sonde);
    jetons = ["--t-xs", "--t-s", "--t-m", "--t-l", "--t-xl", "--t-2xl", "--t-3xl"].map((n) => { sonde.style.fontSize = `var(${n})`; return [n, parseFloat(getComputedStyle(sonde).fontSize)]; });
    sonde.remove();
  };
  const grilleDe = (el) => { for (let e = el; e && e !== main; e = e.parentElement) { const s = getComputedStyle(e); if (s.display === "grid" && s.gridTemplateColumns.split(" ").length > 1) return [e, s]; } return null; };

  const lire = (el) => {
    if (!el || el === courant) return;
    courant = el;
    const s = getComputedStyle(el), b = el.getBoundingClientRect(), t = parseFloat(s.fontSize), jeton = jetons.find(([, v]) => Math.abs(v - t) < .2), g = grilleDe(el), k = couleurs.get(el);
    const texte = [...el.childNodes].some((n) => n.nodeType === 3 && n.data.trim());
    const lignes = [["Boîte", `${px(b.width)} × ${px(b.height)} px`]];
    if (texte || /^H/.test(el.tagName)) {
      lignes.push(["Police", `${s.fontFamily.split(",")[0].replace(/"/g, "")}, graisse ${s.fontWeight}${s.fontStretch !== "100%" ? `, largeur ${s.fontStretch}` : ""}`]);
      lignes.push(["Taille", `${px(t)} px${jeton ? ` (${jeton[0]})` : ""}, interligne ${px(s.lineHeight)} px`]);
      if (k) lignes.push(["Contraste", `${nombre(k, 1)} : 1${k >= 7 ? ", niveau AAA" : k >= 4.5 ? ", niveau AA" : ""}`]);
    } else {
      const m = [s.paddingTop, s.paddingRight, s.paddingBottom, s.paddingLeft].map(px).join(" ");
      lignes.push(["Marge interne", `${m} px`], ["Disposition", s.display]);
    }
    if (g) lignes.push(["Grille", `${g[1].gridTemplateColumns.split(" ").length} colonnes, gouttière ${px(g[1].columnGap)} px`]);
    lecteur.querySelector("h2").textContent = el.tagName.toLowerCase() + [...el.classList].map((c) => `.${c}`).join("");
    lecteur.querySelector("dl").replaceChildren(...lignes.flatMap(([a, v]) => { const dt = document.createElement("dt"), dd = document.createElement("dd"); dt.textContent = a; dd.textContent = v; return [dt, dd]; }));
    dessiner();
  };

  const dessiner = () => { if (!prevu) prevu = requestAnimationFrame(tracer); };
  const tracer = () => {
    prevu = 0;
    if (!actif) return;
    const L = innerWidth, H = innerHeight, r = Math.min(devicePixelRatio || 1, 2);
    if (toile.width !== Math.round(L * r) || toile.height !== Math.round(H * r)) { toile.width = Math.round(L * r); toile.height = Math.round(H * r); }
    ctx.setTransform(r, 0, 0, r, 0, 0); ctx.clearRect(0, 0, L, H);
    if (!courant?.isConnected) return;
    const g = grilleDe(courant);
    if (g) {
      const b = g[0].getBoundingClientRect(), gap = parseFloat(g[1].columnGap) || 0;
      let x = b.left + parseFloat(g[1].paddingLeft);
      ctx.fillStyle = "rgb(37 183 209 / .13)";
      g[1].gridTemplateColumns.split(" ").forEach((c) => { const w = parseFloat(c); if (w > 0) ctx.fillRect(x, b.top, w, b.height); x += w + gap; });
    }
    const b = courant.getBoundingClientRect(), s = getComputedStyle(courant), n = (p) => parseFloat(s[p]) || 0;
    ctx.fillStyle = "rgb(29 127 199 / .35)";
    ctx.fillRect(b.left - n("marginLeft"), b.top - n("marginTop"), b.width + n("marginLeft") + n("marginRight"), n("marginTop"));
    ctx.fillRect(b.left, b.bottom, b.width, n("marginBottom"));
    ctx.strokeStyle = "rgb(255 210 31 / .45)"; ctx.lineWidth = 1; ctx.setLineDash([4, 5]);
    ctx.beginPath();
    [b.left, b.right].forEach((x) => { ctx.moveTo(x, 0); ctx.lineTo(x, H); });
    [b.top, b.bottom].forEach((y) => { ctx.moveTo(0, y); ctx.lineTo(L, y); });
    ctx.stroke(); ctx.setLineDash([]);
    ctx.strokeStyle = "#FFD21F"; ctx.lineWidth = 2; ctx.strokeRect(b.left, b.top, b.width, b.height);
    const txt = `${px(b.width)} × ${px(b.height)}`;
    ctx.font = "14px Sligoil, monospace";
    const w = ctx.measureText(txt).width + 14, y = b.top > 90 ? b.top - 26 : Math.min(b.bottom + 4, H - 30), x = borne(b.left, 0, L - w);
    ctx.fillStyle = "#FFD21F"; ctx.fillRect(x, y, w, 24);
    ctx.fillStyle = "#1A1F5C"; ctx.textBaseline = "middle"; ctx.fillText(txt, x + 7, y + 13);
  };

  const trouver = (el) => { for (let e = el; e && e !== main; e = e.parentElement) if (couleurs.has(e)) return e; return null; };
  const survol = (e) => { if (e.pointerType === "mouse") lire(trouver(e.target.closest?.(".web-ecran") ? null : e.target)); };
  const tactile = matchMedia("(hover: none)");
  const defile = () => {
    if (tactile.matches && !defile.fige) lire(trouver(document.elementFromPoint(innerWidth / 2, innerHeight * .36)));
    dessiner();
  };
  const toucher = (e) => { if (e.pointerType !== "mouse" && !e.target.closest("a, button, input, summary")) lire(trouver(e.target)); };
  const foyer = (e) => lire(trouver(e.target));
  const touche = (e) => { if (e.key === "Escape") basculer(false); };
  const avancer = (pas) => {
    const visibles = liste.filter((e) => e.offsetWidth && e.tagName !== "SECTION");
    const i = visibles.indexOf(courant), el = visibles[(i + pas + visibles.length) % visibles.length];
    defile.fige = true; setTimeout(() => { defile.fige = false; }, 900);
    el.scrollIntoView({ block: "center", behavior: calme.matches ? "auto" : "smooth" });
    lire(el);
  };

  const poser = (etat) => {
    actif = etat;
    if (etat) relever();
    racine.classList.toggle("web-rx", etat);
    bascule.setAttribute("aria-checked", String(etat));
    const m = etat ? "addEventListener" : "removeEventListener";
    main[m]("pointermove", survol); main[m]("pointerdown", toucher); main[m]("focusin", foyer);
    window[m]("scroll", defile, { passive: true }); window[m]("resize", dessiner); document[m]("keydown", touche);
    if (etat) {
      toile = document.createElement("canvas"); toile.className = "web-rx-toile"; toile.setAttribute("aria-hidden", "true"); ctx = toile.getContext("2d");
      lecteur = document.createElement("aside"); lecteur.className = "web-rx-lecteur"; lecteur.setAttribute("aria-label", "Lecture aux rayons X");
      lecteur.innerHTML = '<h2 aria-live="polite"></h2><dl></dl><div><button type="button">Précédent</button><button type="button">Suivant</button><button type="button">Quitter</button></div>';
      const [a, b, c] = lecteur.querySelectorAll("button");
      a.onclick = () => avancer(-1); b.onclick = () => avancer(1); c.onclick = () => basculer(false);
      document.body.append(toile, lecteur);
      courant = null; lire(main.querySelector("h1"));
    } else {
      const dedans = lecteur?.contains(document.activeElement);
      toile?.remove(); lecteur?.remove(); courant = null;
      if (dedans) bascule.focus({ preventScroll: true });
    }
  };
  const basculer = (etat) => {
    if (etat === actif) return;
    if (!document.startViewTransition || calme.matches) return poser(etat);
    racine.classList.add("web-rx-passage");
    document.startViewTransition(() => poser(etat)).finished.finally(() => racine.classList.remove("web-rx-passage"));
  };
  bascule.addEventListener("click", () => basculer(!actif));
}

/* ------------------------------------------------------------------ *
 * Le capteur : la hauteur d'eau décide de ce que le site propose.
 * ------------------------------------------------------------------ */
function capteur(bloc) {
  const NS = "http://www.w3.org/2000/svg", entree = bloc.querySelector("input"), q = (s) => bloc.querySelector(s);
  const eau = q(".web-crue-eau"), eau2 = q(".web-crue-eau2"), bateau = q(".web-crue-bateau"), echelle = q(".web-crue-echelle");
  const Y = (m) => 392 - m * 82, etats = {
    ouvert: ["Départs ouverts", "Le courant est calme. Toutes les balades se réservent en ligne.", "Réserver"],
    prudence: ["Balade courte seulement", "L'eau monte. Le site retire Pontoise et Cergy, il ne propose plus qu'Auvers.", "Réserver Auvers"],
    ferme: ["Départs suspendus", "Le site a fermé la réservation tout seul. Personne n'a eu à y penser.", "Me prévenir"],
  };
  let trait = `M70 ${Y(4.2)}V420`;
  for (let i = 0; i <= 40; i++) trait += `M70 ${Y(i / 10)}h${i % 10 ? i % 5 ? 10 : 18 : 30}`;
  const p = document.createElementNS(NS, "path"); p.setAttribute("d", trait); echelle.append(p);
  for (let m = 0; m <= 4; m++) { const t = document.createElementNS(NS, "text"); t.setAttribute("x", 60); t.setAttribute("text-anchor", "end"); t.setAttribute("y", Y(m) + 5); t.textContent = `${m} m`; echelle.append(t); }
  let large = 700, niveau = entree.value / 100, visible = false, boucle = 0, etat = "";
  const onde = (y, a, k, ph) => { let d = `M-10 440V${y}`; for (let x = -10; x <= large + 12; x += 12) d += `L${x} ${(y + Math.sin(x * k + ph) * a + Math.sin(x * k * 2.3 + ph * 1.6) * a * .4).toFixed(1)}`; return `${d}V440Z`; };
  const peindre = (temps) => {
    const cible = entree.value / 100, s = calme.matches ? 0 : temps / 1000;
    niveau += (cible - niveau) * (calme.matches ? 1 : .09);
    const y = Y(niveau), a = 3 + niveau * 2.2, v = .9 + niveau * .5;
    eau2.setAttribute("d", onde(y - 5, a, .016, -s * v)); eau.setAttribute("d", onde(y + 5, a, .02, s * v + 1));
    const h = (x) => Math.sin(x * .016 - s * v) * a;
    bateau.setAttribute("transform", `translate(${large * .56} ${(y - 6 + h(large * .56)).toFixed(1)}) rotate(${((h(large * .56 + 50) - h(large * .56 - 50)) * .5).toFixed(2)}) scale(1.25)`);
  };
  const maj = () => {
    const m = entree.value / 100, e = m < 2 ? "ouvert" : m < 3 ? "prudence" : "ferme";
    q("[data-lecture]").textContent = `${nombre(m, 2)} m`;
    entree.setAttribute("aria-valuetext", `${nombre(m, 2)} mètres`);
    if (e !== etat) { etat = e; bloc.dataset.etat = e; [q("[data-message]").textContent, q("[data-detail]").textContent, q("[data-bouton]").textContent] = etats[e]; }
    if (calme.matches) peindre(0);
  };
  const image = (t) => { boucle = 0; if (!visible) return; peindre(t); if (!calme.matches) boucle = requestAnimationFrame(image); };
  entree.addEventListener("input", maj);
  // La règle graduée reste entière quelle que soit la forme du cadre.
  new ResizeObserver(([e]) => {
    const { width, height } = e.contentRect;
    if (!width) return;
    large = Math.round(width / height * 420); q("svg").setAttribute("viewBox", `0 0 ${large} 420`); echelle.style.setProperty("--corps", `${(15 * 420 / height).toFixed(1)}px`); peindre(performance.now());
  }).observe(q(".web-crue-scene"));
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible && !boucle) boucle = requestAnimationFrame(image); }).observe(bloc);
  maj(); peindre(0);
}

// Le paysage repris plus bas est copié avant que la démo ne l'anime.
document.querySelectorAll('use[href="#web-paysage"]').forEach((u) => {
  const g = document.getElementById("web-paysage")?.cloneNode(true);
  if (!g) return;
  g.removeAttribute("id"); g.querySelectorAll("[data-v]").forEach((e) => { delete e.dataset.v; delete e.dataset.trace; });
  u.replaceWith(g);
});
document.querySelectorAll("[data-web-scene]").forEach(demo);
document.querySelectorAll(".web-site").forEach(siteFictif);
document.querySelectorAll("[data-web-releves]").forEach(mesures);
document.querySelectorAll("[data-web-rx]").forEach(rayonsX);
document.querySelectorAll("[data-web-crue]").forEach(capteur);
