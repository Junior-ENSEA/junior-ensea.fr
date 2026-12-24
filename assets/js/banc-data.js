// Classifieur : un réseau de neurones 2-10-10-1 entraîné en direct (Adam, lot complet).
import { C, borner, des, moteur, nombre, poignee, reduit, releves, rond, toile } from "./banc-socle.js";

const N = 10, MAX = 160;

function reseau(graine) {
  const alea = des(graine), P = 2 * N + N + N * N + N + N + 1;
  const p = new Float64Array(P), dp = new Float64Array(P), m = new Float64Array(P), v = new Float64Array(P);
  const A = 0, B = 2 * N, D = B + N, E = D + N * N, F = E + N, G = F + N;
  for (let i = 0; i < P; i++) p[i] = (alea() * 2 - 1) * (i < B ? 2.2 : i < D ? 1.2 : .75);
  const h1 = new Float64Array(N), h2 = new Float64Array(N), e2 = new Float64Array(N);
  let t = 0;
  const sortie = (x, y) => {
    for (let i = 0; i < N; i++) h1[i] = Math.tanh(p[A + 2 * i] * x + p[A + 2 * i + 1] * y + p[B + i]);
    let s = p[G];
    for (let j = 0; j < N; j++) { let z = p[E + j]; for (let i = 0; i < N; i++) z += p[D + j * N + i] * h1[i]; h2[j] = Math.tanh(z); s += p[F + j] * h2[j]; }
    return s;
  };
  const apprendre = (pts) => {
    dp.fill(0);
    let perte = 0;
    for (const q of pts) {
      const s = sortie(q.x, q.y), pr = 1 / (1 + Math.exp(-s)), d = (pr - q.c) / pts.length;
      perte -= Math.log(Math.max(1e-9, q.c ? pr : 1 - pr)) / pts.length;
      dp[G] += d;
      for (let j = 0; j < N; j++) { dp[F + j] += d * h2[j]; const e = e2[j] = d * p[F + j] * (1 - h2[j] * h2[j]); dp[E + j] += e; for (let i = 0; i < N; i++) dp[D + j * N + i] += e * h1[i]; }
      for (let i = 0; i < N; i++) { let e = 0; for (let j = 0; j < N; j++) e += e2[j] * p[D + j * N + i]; e *= 1 - h1[i] * h1[i]; dp[A + 2 * i] += e * q.x; dp[A + 2 * i + 1] += e * q.y; dp[B + i] += e; }
    }
    t++;
    const c1 = 1 - .9 ** t, c2 = 1 - .999 ** t;
    for (let i = 0; i < P; i++) { const gr = dp[i] + 4e-4 * p[i]; m[i] = .9 * m[i] + .1 * gr; v[i] = .999 * v[i] + .001 * gr * gr; p[i] -= .02 * (m[i] / c1) / (Math.sqrt(v[i] / c2) + 1e-8); }
    return perte;
  };
  return { sortie, apprendre, get pas() { return t; } };
}

const EXEMPLES = [
  { nom: "deux croissants", f: (r, i) => { const c = i % 2, a = r() * Math.PI, b = () => (r() - .5) * .22; return c ? { c, x: .36 + .62 * Math.cos(a) - .05 + b(), y: -.12 - .62 * Math.sin(a) + .3 + b() } : { c, x: -.3 - .62 * Math.cos(a) + b(), y: .12 + .62 * Math.sin(a) - .3 + b() }; } },
  { nom: "une cible", f: (r, i) => { const c = i % 2, a = r() * 6.283, q = c ? r() * .3 : .62 + r() * .22; return { c, x: q * Math.cos(a), y: q * Math.sin(a) }; } },
  { nom: "un damier", f: (r, i) => { const x = (r() - .5) * 1.6, y = (r() - .5) * 1.6, c = x * y > 0 ? 1 : 0; return { c, x: x + Math.sign(x) * .06, y: y + Math.sign(y) * .06 }; } },
];

export default function monter(racine) {
  const canvas = racine.querySelector("canvas"), scene = racine.querySelector(".banc-scene");
  const couche = racine.querySelector(".banc-poignees");
  const lire = releves(racine);
  let pts = [], net = reseau(7), reste = 0, perte = 0, num = 0, Lx = 1, Ly = 1, gw = 0, gh = 0, champ = null, img = null;
  const vignette = document.createElement("canvas"), vctx = vignette.getContext("2d");

  const T = toile(canvas, ({ w, h }) => {
    const m = Math.min(w, h) / 2;
    Lx = w / 2 / m; Ly = h / 2 / m;
    gw = Math.round(w / 13) + 1; gh = Math.round(h / 13) + 1;
    champ = new Float32Array(gw * gh); vignette.width = gw; vignette.height = gh; img = vctx.createImageData(gw, gh);
    calculer(); dessiner(); boucle?.reveiller();
  });
  const ex = () => Lx < 1.3 ? .88 * Lx : Math.min(1.35, Lx);
  const versX = (x) => T.w / 2 + x * ex() * Math.min(T.w, T.h) / 2, versY = (y) => T.h / 2 - y * Math.min(T.w, T.h) / 2;
  const deX = (X) => (X - T.w / 2) / (ex() * Math.min(T.w, T.h) / 2), deY = (Y) => (T.h / 2 - Y) / (Math.min(T.w, T.h) / 2);

  const exemple = (i) => { const r = des(41 + i); pts = Array.from({ length: 56 }, (_, k) => EXEMPLES[i].f(r, k)); relancer(true); };
  function relancer(neuf) { if (neuf) net = reseau(7 + num); reste = 900; boucle?.reveiller(); }

  function calculer() {
    if (!champ || !T) return;
    for (let j = 0; j < gh; j++) { const y = deY(j / (gh - 1) * T.h); for (let i = 0; i < gw; i++) champ[j * gw + i] = pts.length ? net.sortie(deX(i / (gw - 1) * T.w), y) : 0; }
  }

  const melange = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
  const ENCRE = [26, 31, 92], BLEU = [29, 127, 199], VIOLET = [90, 47, 131];

  function dessiner() {
    if (!T?.w || !champ) return;
    const { ctx, w, h } = T;
    for (let k = 0; k < gw * gh; k++) {
      const p = 1 / (1 + Math.exp(-champ[k])), t = Math.abs(p - .5) * 2;
      const c = melange(ENCRE, p > .5 ? BLEU : VIOLET, t * (p > .5 ? .62 : 1));
      img.data[4 * k] = c[0]; img.data[4 * k + 1] = c[1]; img.data[4 * k + 2] = c[2]; img.data[4 * k + 3] = 255;
    }
    vctx.putImageData(img, 0, 0);
    ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = "high";
    const sx = w / (gw - 1), sy = h / (gh - 1);
    ctx.drawImage(vignette, -sx / 2, -sy / 2, w + sx, h + sy);
    if (pts.length) for (const [niveau, ep, col] of [[-4, 1, "rgba(244,246,255,.13)"], [-2, 1, "rgba(244,246,255,.2)"], [2, 1, "rgba(244,246,255,.2)"], [4, 1, "rgba(244,246,255,.13)"], [0, 4, C.cyan]]) {
      ctx.beginPath(); courbe(ctx, niveau, sx, sy); ctx.strokeStyle = col; ctx.lineWidth = ep; ctx.lineCap = "round"; ctx.stroke();
    }
    let justes = 0;
    for (const q of pts) {
      const ok = net.sortie(q.x, q.y) > 0 === (q.c === 1), X = versX(q.x), Y = versY(q.y);
      justes += ok;
      rond(ctx, X, Y, 7);
      if (q.c) { ctx.fillStyle = C.jaune; ctx.fill(); } else { ctx.fillStyle = C.encre; ctx.fill(); ctx.strokeStyle = C.jaune; ctx.lineWidth = 3; rond(ctx, X, Y, 5.5); ctx.stroke(); }
      if (!ok) { ctx.strokeStyle = C.clair; ctx.lineWidth = 1.5; rond(ctx, X, Y, 12); ctx.stroke(); }
    }
    lire.ecrire("justes", pts.length ? `${justes}/${pts.length}` : "0/0");
    lire.ecrire("precision", pts.length ? `${nombre(100 * justes / pts.length)} %` : "sans objet");
    lire.ecrire("passes", nombre(net.pas));
    lire.dire(() => `${justes} points bien classés sur ${pts.length}, après ${net.pas} passes d'entraînement.`);
  }

  // Ligne de niveau (marching squares) : pour 0, c'est la frontière de décision.
  function courbe(ctx, n, sx, sy) {
    for (let j = 0; j < gh - 1; j++) for (let i = 0; i < gw - 1; i++) {
      const a = champ[j * gw + i] - n, b = champ[j * gw + i + 1] - n, c = champ[(j + 1) * gw + i + 1] - n, d = champ[(j + 1) * gw + i] - n;
      const e = [];
      if (a > 0 !== b > 0) e.push([(i + a / (a - b)) * sx, j * sy]);
      if (b > 0 !== c > 0) e.push([(i + 1) * sx, (j + b / (b - c)) * sy]);
      if (d > 0 !== c > 0) e.push([(i + d / (d - c)) * sx, (j + 1) * sy]);
      if (a > 0 !== d > 0) e.push([i * sx, (j + a / (a - d)) * sy]);
      for (let k = 0; k + 1 < e.length; k += 2) { ctx.moveTo(...e[k]); ctx.lineTo(...e[k + 1]); }
    }
  }

  // --- Gestes -----------------------------------------------------------
  const classe = () => +racine.querySelector("[name=banc-classe]:checked").value;
  const ajouter = (X, Y) => {
    if (pts.length >= MAX) pts.shift();
    pts.push({ x: deX(X), y: deY(Y), c: classe() });
    relancer(false);
  };
  let dernier = null;
  const local = (e) => { const r = canvas.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  canvas.addEventListener("click", (e) => { if (!dernier?.traine) ajouter(...local(e)); dernier = null; });
  canvas.addEventListener("pointerdown", (e) => { if (e.pointerType === "mouse" && !e.button) dernier = { p: local(e), traine: false }; });
  canvas.addEventListener("pointermove", (e) => {
    if (!dernier || !e.buttons || e.pointerType !== "mouse") return;
    const p = local(e);
    if (Math.hypot(p[0] - dernier.p[0], p[1] - dernier.p[1]) > 26) { if (!dernier.traine) ajouter(...dernier.p); dernier = { p, traine: true }; ajouter(...p); }
  });
  const viseur = poignee(couche, { nom: "Viseur : flèches pour le déplacer, Entrée pour poser un point", classe: "banc-poignee--viseur" });
  let vx = .5, vy = .5;
  const viser = () => { viseur.style.left = `${vx * 100}%`; viseur.style.top = `${vy * 100}%`; };
  viser();
  viseur.addEventListener("keydown", (e) => {
    const v = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    if (!v) return;
    e.preventDefault(); vx = borner(vx + v[0] * .04, .03, .97); vy = borner(vy + v[1] * .05, .04, .96); viser();
  });
  viseur.addEventListener("click", () => ajouter(vx * T.w, vy * T.h));
  racine.querySelector('[data-action="exemple"]').addEventListener("click", () => { num = (num + 1) % EXEMPLES.length; exemple(num); });
  racine.querySelector('[data-action="effacer"]').addEventListener("click", () => { pts = []; net = reseau(7); reste = 0; calculer(); dessiner(); });
  racine.addEventListener("change", () => scene.dataset.classe = classe());
  scene.dataset.classe = classe();

  const boucle = moteur(() => {
    const tours = reduit() ? reste : 10;
    if (pts.length) for (let i = 0; i < tours && reste > 0; i++, reste--) perte = net.apprendre(pts);
    calculer(); dessiner();
    return reste > 0 && pts.length > 0;
  });
  exemple(0);
  return boucle;
}
