// Démos des prestations et cadran de la page 404. Tout est calculé, rien n'est enregistré.
const nombre = (v, d = 0) => v.toFixed(d).replace(".", ",").replace("-", "−");
const chemin = (pts) => pts.map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`).join("");

// Tirages reproductibles (loi normale par Box-Muller).
let graine = 162;
const alea = () => (graine = (graine * 16807) % 2147483647) / 2147483647;
const essais = Array.from({ length: 60 }, () => ({ v: 67 + 17 * Math.sqrt(-2 * Math.log(alea())) * Math.cos(2 * Math.PI * alea()), y: alea() }));
// Quantile 97,5 % de Student, développement de Cornish-Fisher.
const student = (k) => { const z = 1.959964, z3 = z ** 3, z5 = z ** 5; return z + (z3 + z) / (4 * k) + (5 * z5 + 16 * z3 + 3 * z) / (96 * k * k) + (3 * z ** 7 + 19 * z5 + 17 * z3 - 15 * z) / (384 * k ** 3); };

const demos = {
  essais(L, n) {
    const H = Math.min(440, Math.max(280, L * .56)), m = 24, bas = H - 52, x = (v) => m + (v / 110) * (L - 2 * m), but = 55;
    const e = essais.slice(0, n), moy = e.reduce((s, p) => s + p.v, 0) / n;
    const marge = student(n - 1) * Math.sqrt(e.reduce((s, p) => s + (p.v - moy) ** 2, 0) / (n - 1) / n);
    const a = Math.max(0, moy - marge), b = Math.min(110, moy + marge), tranche = moy - marge > but;
    return [H, `
      <rect class="c" x="${x(a)}" y="58" width="${x(b) - x(a)}" height="${bas - 58}"/>
      <path class="axe" d="M${m} ${bas}H${L - m}"/>
      <path class="seuil" d="M${x(but)} 40V${bas}"/><text x="${x(but)}" y="28" text-anchor="middle">objectif</text>
      ${e.map((p) => `<circle class="j" cx="${x(p.v)}" cy="${78 + p.y * (bas - 98)}" r="7" stroke="#1A1F5C" stroke-width="2"/>`).join("")}
      <text x="${(x(a) + x(b)) / 2}" y="${H - 20}" text-anchor="middle">${nombre(moy)} ± ${nombre(marge)}</text>`,
    tranche ? "Toute la bande dépasse l'objectif : on peut décider." : "La bande chevauche l'objectif : trop tôt pour décider.", `${n} essais`];
  },
  seuils(L, t, etat) {
    if (t >= 28) etat.marche = true; else if (t <= 22) etat.marche = false;
    const large = L > 560, H = large ? Math.min(400, L * .46) : 300, g = 24, d = large ? L - H * .95 : L - 110;
    const x = (v) => g + ((v - 10) / 30) * (d - g), haut = 70, bas = H - 62, y = etat.marche ? haut : bas;
    const r = large ? H * .3 : 34, cx = large ? L - H * .46 : L - 52, cy = large ? H / 2 : H / 2 - 6;
    const pale = (a) => `<path class="${etat.marche ? "c" : ""}" fill="#7C86C9" transform="rotate(${a} ${cx} ${cy})" d="M${cx} ${cy}C${cx - r * .75} ${cy - r * .35} ${cx - r * .6} ${cy - r} ${cx + r * .05} ${cy - r}C${cx + r * .4} ${cy - r * .75} ${cx + r * .1} ${cy - r * .4} ${cx} ${cy}Z"/>`;
    return [H, `
      <path class="axe" d="M${g} ${bas}H${d}M${g} ${haut}H${d}"/>
      <path class="cl" d="M${x(10)} ${bas}H${x(28)}V${haut}M${x(22)} ${bas}V${haut}H${x(40)}"/>
      <text x="${g}" y="${haut - 16}">marche</text><text x="${g}" y="${bas - 14}">arrêt</text>
      <text x="${x(22) + 8}" y="${bas + 28}" text-anchor="end">22 °C</text><text x="${x(28) - 8}" y="${bas + 28}">28 °C</text>
      <path class="jl" stroke-dasharray="4 5" d="M${x(t)} ${haut - 40}V${bas + 8}"/>
      <circle class="j" cx="${x(t)}" cy="${y}" r="12" stroke="#1A1F5C" stroke-width="4"/>
      <g class="helice${etat.marche ? " est-en-marche" : ""}"><circle cx="${cx}" cy="${cy}" r="${r}" fill="none"/>${[0, 120, 240].map(pale).join("")}<circle cx="${cx}" cy="${cy}" r="${r * .14}" fill="#fff"/></g>`,
    `${nombre(t, t % 1 ? 1 : 0)} °C : ventilateur ${etat.marche ? "en marche" : "à l'arrêt"}.`, `${nombre(t, t % 1 ? 1 : 0)} degrés`];
  },
  reponse(L, r) {
    const H = Math.min(440, Math.max(280, L * .6)), m = 24, bas = H - 48, T = 30, z = .1 + (r / 100) * .75;
    // Second ordre soumis à un échelon, pulsation propre 1 rad/s.
    const s = (t, k) => { const w = Math.sqrt(1 - k * k); return 1 - Math.exp(-k * t) * (Math.cos(w * t) + (k / w) * Math.sin(w * t)); };
    const x = (t) => m + (t / T) * (L - 2 * m), y = (v) => bas - (v / 1.85) * (bas - 20);
    const courbe = (k) => chemin(Array.from({ length: 301 }, (_, i) => [x(i * T / 300), y(s(i * T / 300, k))]));
    const mesurer = (k) => { let pic = 0, fin = 0; for (let t = 0; t < 60; t += .02) { const v = s(t, k); pic = Math.max(pic, v); if (Math.abs(v - 1) > .05) fin = t; } return [(pic - 1) * 100, fin]; };
    const [p0, f0] = mesurer(.1), [p1, f1] = mesurer(z);
    return [H, `
      <path class="axe" d="M${m} ${bas}H${L - m}M${m} 20V${bas}"/>
      <path class="seuil" d="M${m} ${y(1)}H${L - m}"/><text x="${L - m}" y="${y(1) + 24}" text-anchor="end">consigne</text>
      <path class="jl" d="${courbe(.1)}"/><path class="cl" d="${courbe(z)}"/>
      <text x="${L - m}" y="${H - 18}" text-anchor="end">${T} s</text>`,
    `Dépassement : ${nombre(p1)} % contre ${nombre(p0)} %. Stable en ${nombre(f1)} s contre ${nombre(f0)} s.`, `${r} %`];
  }
};

document.querySelectorAll(".pg-demo").forEach((demo) => {
  const ecran = demo.querySelector(".pg-demo__ecran"), curseur = demo.querySelector("input"), verdict = demo.querySelector(".pg-demo__verdict");
  const etat = {};
  let helice = 0;
  const rendre = () => {
    const L = Math.round(ecran.clientWidth);
    if (!L) return;
    const [H, corps, phrase, lu] = demos[demo.dataset.demo](L, Number(curseur.value), etat);
    ecran.innerHTML = `<svg viewBox="0 0 ${L} ${H.toFixed(0)}" aria-hidden="true">${corps}</svg>`;
    // Le SVG est réécrit à chaque réglage : on recale la phase pour que l'hélice ne saute pas.
    const h = ecran.querySelector(".helice");
    if (h) { helice ||= performance.now(); h.style.animationDelay = `${-((performance.now() - helice) % 900)}ms`; }
    if (verdict.textContent !== phrase) verdict.textContent = phrase;
    curseur.setAttribute("aria-valuetext", lu);
  };
  curseur.addEventListener("input", rendre);
  new ResizeObserver(rendre).observe(ecran);
});

// 404 : un récepteur radio. Plus on s'approche d'une station, plus le bruit s'efface devant sa porteuse.
const onde = document.querySelector(".pg-perdu__onde");
if (onde) import("./accueil.js").then(({ bruit, surface, animer }) => {
  const curseur = document.querySelector("#freq"), lu = document.querySelector(".pg-perdu output"), statut = document.querySelector(".pg-perdu [role=status]"), etat = document.querySelector("#perdu-titre span");
  const formes = [
    (a) => Math.sin(a),
    (a) => Math.tanh(4 * Math.sin(a)) * .9,
    (a) => (2 / Math.PI) * Math.asin(Math.sin(a)),
    (a) => Math.sin(a * 2) * (.55 + .45 * Math.sin(a * .25))
  ];
  const stations = [...document.querySelectorAll(".pg-perdu__stations li")].map((el, i) => {
    const f = Number(el.dataset.khz);
    el.style.setProperty("--x", (f - 300) / 1300);
    return { el, f, forme: formes[i], nom: el.textContent.trim() };
  });
  let gain = 0, courante = stations[0], captee = null;
  const accorder = () => {
    const f = Number(curseur.value);
    lu.textContent = `${f} kHz`;
    const proche = stations.reduce((a, b) => Math.abs(b.f - f) < Math.abs(a.f - f) ? b : a);
    const prise = Math.abs(proche.f - f) <= 16 ? proche : null;
    if (prise !== captee) {
      captee = prise;
      stations.forEach((s) => s.el.classList.toggle("est-captee", s === prise));
      etat.textContent = prise ? "capté" : "perdu";
      statut.textContent = prise ? `Station captée : ${prise.nom}` : "Aucune station";
    }
    curseur.setAttribute("aria-valuetext", `${f} kilohertz${prise ? `, ${prise.nom}` : ""}`);
    courante = proche;
    relancer();
  };
  const relancer = animer(onde, (ctx, l, h, t, fixe) => {
    const d = Math.abs(courante.f - Number(curseur.value)), cible = d <= 16 ? 1 : .85 * Math.exp(-((d / 46) ** 2));
    gain += (cible - gain) * (fixe ? 1 : .12);
    surface(ctx, { long: l, haut: h, y: (p) => .5 + .34 * gain * courante.forme(p * .02 - t * 1.4) + .34 * (1 - gain) * bruit(p, t * 1.6), net: () => gain ** 3 * 1.02 });
  });
  curseur.addEventListener("input", accorder);
  accorder();
});
