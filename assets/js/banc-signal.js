// Filtre passe-bas de Butterworth d'ordre 4 (deux biquads), spectre par FFT, rapport signal/bruit mesuré.
import { C, borner, des, moteur, nombre, poignee, police, reduit, reglage, releves, tirer, toile } from "./banc-socle.js";

const FE = 512, N = 1024, VUE = 620, CHAUFFE = 512, F0 = 5;
const Qs = [.54119610, 1.30656296];

const biquad = (fc, Q) => {
  const w = 2 * Math.PI * fc / FE, a = Math.sin(w) / (2 * Q), c = Math.cos(w), a0 = 1 + a;
  return [(1 - c) / 2 / a0, (1 - c) / a0, (1 - c) / 2 / a0, -2 * c / a0, (1 - a) / a0];
};
const filtrer = (x, fc) => {
  let y = x;
  for (const Q of Qs) {
    const [b0, b1, b2, a1, a2] = biquad(fc, Q), s = new Float64Array(x.length);
    let z1 = 0, z2 = 0;
    for (let i = 0; i < y.length; i++) { const e = y[i], o = b0 * e + z1; z1 = b1 * e - a1 * o + z2; z2 = b2 * e - a2 * o; s[i] = o; }
    y = s;
  }
  return y;
};
const gain = (f, fc) => 1 / Math.sqrt(1 + (Math.tan(Math.PI * f / FE) / Math.tan(Math.PI * fc / FE)) ** 8);

function fft(re, im) {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) { let b = n >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b; if (i < j) { [re[i], re[j]] = [re[j], re[i]]; [im[i], im[j]] = [im[j], im[i]]; } }
  for (let l = 2; l <= n; l <<= 1) {
    const a = -2 * Math.PI / l;
    for (let i = 0; i < n; i += l) for (let k = 0; k < l / 2; k++) {
      const c = Math.cos(a * k), s = Math.sin(a * k), u = i + k, v = u + l / 2;
      const r = re[v] * c - im[v] * s, q = re[v] * s + im[v] * c;
      re[v] = re[u] - r; im[v] = im[u] - q; re[u] += r; im[u] += q;
    }
  }
}
const spectre = (x) => {
  const re = new Float64Array(N), im = new Float64Array(N);
  for (let i = 0; i < N; i++) re[i] = x[CHAUFFE + i] * (.5 - .5 * Math.cos(2 * Math.PI * i / N));
  fft(re, im);
  return Float64Array.from({ length: N / 2 }, (_, i) => (re[i] ** 2 + im[i] ** 2) / (N * N / 16));
};

export default function monter(racine) {
  const canvas = racine.querySelector("canvas"), couche = racine.querySelector(".banc-poignees");
  const lire = releves(racine), alea = des(12);
  const L = N + CHAUFFE, s = new Float64Array(L), b = new Float64Array(L);
  let n0 = 0, avance = 0, img = 0, retard = 0, Sx = new Float64Array(N / 2), Sy = new Float64Array(N / 2), frais = true;

  const pur = (n) => {
    const t = n / FE, env = .82 + .18 * Math.sin(2 * Math.PI * .37 * t);
    return env * (Math.sin(2 * Math.PI * F0 * t) + .5 * Math.sin(2 * Math.PI * 2 * F0 * t + .8) + .28 * Math.sin(2 * Math.PI * 3 * F0 * t + 2.1));
  };
  const gauss = () => Math.sqrt(-2 * Math.log(1 - alea())) * Math.cos(2 * Math.PI * alea());
  for (let i = 0; i < L; i++) { s[i] = pur(i); b[i] = gauss(); }
  n0 = L;

  const change = () => { frais = true; boucle.reveiller(); };
  const bruit = reglage(racine, "bruit", (v) => nombre(v, 1), change);
  const coupure = reglage(racine, "coupure", (v) => `${nombre(2 ** v)} Hz`, () => { situer(); change(); });
  const fc = () => 2 ** coupure.valeur;

  const g = { x: 0, w: 0, y1: 0, h1: 0, y2: 0, h2: 0 };
  const T = toile(canvas, ({ w, h }) => {
    const m = w < 600 ? 12 : 24;
    Object.assign(g, { x: m, w: w - 2 * m, y1: 0, h1: h * .56, y2: h * .6, h2: h * .4 - 34 });
    situer(); frais = true; peindre(); boucle?.reveiller();
  });
  const xf = (f) => g.x + g.w * Math.log2(f) / 8;

  const levier = poignee(couche, { nom: "Fréquence de coupure", classe: "banc-poignee--coupure", role: "slider" });
  levier.setAttribute("aria-valuemin", 2); levier.setAttribute("aria-valuemax", 181); levier.setAttribute("aria-orientation", "horizontal");
  function situer() {
    if (!levier) return;
    levier.style.left = `${xf(fc())}px`; levier.style.top = `${g.y2 + 4}px`; levier.style.height = `${g.h2 - 4}px`;
    levier.setAttribute("aria-valuenow", Math.round(fc())); levier.setAttribute("aria-valuetext", `${Math.round(fc())} hertz`);
  }
  let v0;
  tirer(levier, { debut() { v0 = coupure.valeur; }, geste(dx) { coupure.valeur = borner(v0 + 8 * dx / g.w, 1, 7.5); situer(); change(); } });
  levier.addEventListener("keydown", (e) => {
    const d = { ArrowLeft: -.1, ArrowDown: -.1, ArrowRight: .1, ArrowUp: .1 }[e.key];
    if (!d) return;
    e.preventDefault(); coupure.valeur = borner(coupure.valeur + d, 1, 7.5); situer(); change();
  });

  function peindre() {
    if (!T?.w) return;
    const { ctx, w, h } = T, sigma = bruit.valeur;
    const x = new Float64Array(L);
    for (let i = 0; i < L; i++) x[i] = s[i] + sigma * b[i];
    const y = filtrer(x, fc());

    if (frais || img++ % 8 === 0) {
      let ps = 0, pb = 0;
      for (let i = CHAUFFE; i < L; i++) { ps += s[i] ** 2; pb += (sigma * b[i]) ** 2; }
      // La sortie est comparée au signal d'origine, au retard du filtre près : bruit restant et déformation comptent.
      let mieux = Infinity;
      const long = Math.min(130, Math.ceil(.6 * FE / fc()) + 4);
      for (let d = 0; d <= long; d++) { let e = 0; for (let i = CHAUFFE; i < L; i += 2) e += (y[i] - s[i - d]) ** 2; if (e < mieux) { mieux = e; retard = d; } }
      const entree = 10 * Math.log10(ps / pb), sortie = 10 * Math.log10(ps / 2 / mieux);
      lire.ecrire("entree", `${nombre(entree, 1)} dB`);
      lire.ecrire("sortie", `${nombre(sortie, 1)} dB`);
      lire.ecrire("gain", `${sortie >= entree ? "+" : ""}${nombre(sortie - entree, 1)} dB`);
      lire.ecrire("retard", `${nombre(1000 * retard / FE)} ms`);
      if (frais) lire.dire(() => `Rapport signal sur bruit : ${nombre(entree, 1)} décibels avant filtrage, ${nombre(sortie, 1)} après.`);
      const a = spectre(x), c = spectre(y), k = frais ? 1 : .35;
      for (let i = 0; i < N / 2; i++) { Sx[i] += k * (a[i] - Sx[i]); Sy[i] += k * (c[i] - Sy[i]); }
      frais = false;
    }

    ctx.clearRect(0, 0, w, h);
    // Graticule
    ctx.strokeStyle = C.fin; ctx.lineWidth = 1; ctx.beginPath();
    for (let i = 0; i <= 8; i++) { const X = Math.round(g.x + g.w * i / 8) + .5; ctx.moveTo(X, 14); ctx.lineTo(X, g.h1); }
    for (let i = 1; i < 6; i++) { const Y = Math.round(14 + (g.h1 - 14) * i / 6) + .5; ctx.moveTo(g.x, Y); ctx.lineTo(g.x + g.w, Y); }
    ctx.stroke();

    const mil = 14 + (g.h1 - 14) / 2, ech = (g.h1 - 14) / 2 / 3.4;
    const trace = (v) => { ctx.beginPath(); for (let i = 0; i < VUE; i++) { const X = g.x + g.w * i / (VUE - 1), Y = mil - ech * borner(v[L - VUE + i], -3.4, 3.4); i ? ctx.lineTo(X, Y) : ctx.moveTo(X, Y); } };
    ctx.lineJoin = "round";
    trace(x); ctx.strokeStyle = C.jaune; ctx.globalAlpha = .8; ctx.lineWidth = w < 600 ? .8 : 1.1; ctx.stroke(); ctx.globalAlpha = 1;
    trace(y); ctx.strokeStyle = C.encre; ctx.lineWidth = 11; ctx.stroke(); ctx.strokeStyle = C.cyan; ctx.lineWidth = 5; ctx.stroke();

    // Spectre, échelle logarithmique de 1 à 256 Hz, de -56 à 0 dB
    const base = g.y2 + g.h2, yd = (p) => base - g.h2 * borner((10 * Math.log10(p + 1e-12) + 56) / 60, 0, 1);
    ctx.strokeStyle = C.trait; ctx.beginPath(); ctx.moveTo(g.x, base + .5); ctx.lineTo(g.x + g.w, base + .5); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(xf(1), base);
    for (let i = 2; i < N / 2; i++) ctx.lineTo(xf(i / 2), yd(Sy[i]));
    ctx.lineTo(xf(256), base); ctx.closePath(); ctx.fillStyle = C.bleu; ctx.fill();
    ctx.beginPath(); for (let i = 2; i < N / 2; i++) ctx.lineTo(xf(i / 2), yd(Sx[i]));
    ctx.strokeStyle = C.jaune; ctx.lineWidth = 1.2; ctx.stroke();
    ctx.beginPath(); for (let i = 0; i <= 120; i++) { const f = 2 ** (8 * i / 120); ctx.lineTo(xf(f), yd(gain(Math.min(f, 255), fc()) ** 2)); }
    ctx.strokeStyle = C.cyan; ctx.lineWidth = 2.5; ctx.stroke();
    ctx.fillStyle = C.doux; ctx.font = police(14, 500); ctx.textBaseline = "alphabetic";
    for (const f of [1, 4, 16, 64, 256]) { ctx.textAlign = f === 1 ? "left" : f === 256 ? "right" : "center"; ctx.fillText(f === 256 ? "256 Hz" : String(f), xf(f), base + 22); }
  }

  const boucle = moteur((dt) => {
    avance += dt * 110;
    const k = Math.floor(avance); avance -= k;
    if (k > 0) { s.copyWithin(0, k); b.copyWithin(0, k); for (let i = L - k; i < L; i++) { s[i] = pur(n0++); b[i] = gauss(); } }
    peindre();
  });
  situer();
  return boucle;
}
