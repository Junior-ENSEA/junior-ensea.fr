// Méthode : un seul signal traverse les cinq étapes. signal(u) + bruit(u) × niveau(u).
const TAILLE = 4096;
let graine = 1984;
const alea = () => { graine = (graine * 16807) % 2147483647; return graine / 2147483647; };
const table = Float32Array.from({ length: TAILLE }, () => alea() * 2 - 1);
const trame = Float32Array.from({ length: TAILLE }, alea);

const valeur = (x) => {
  const i = Math.floor(x), f = x - i, a = table[i & 4095], b = table[(i + 1) & 4095];
  return a + (b - a) * f * f * (3 - 2 * f);
};
const lisse = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// Bruit large bande : trois octaves qui défilent à des vitesses différentes.
export const bruit = (x, t) => (valeur(x * .021 + t * .5) * .5 + valeur(x * .083 - t * 1.1 + 900) * .62 + valeur(x * .27 + t * 3 + 2100) * .5);

// Dessine la surface sous le tracé. y(px) rend une hauteur de 0 à 1, net(px) la part de colonnes « livrable ».
export const surface = (ctx, { long, haut, vertical = false, y, net }) => {
  const pas = 4, n = Math.ceil(long / pas) + 1, brut = new Path2D(), livre = new Path2D(), trait = new Path2D();
  const point = (chemin, geste, p, h) => vertical ? chemin[geste](h, p) : chemin[geste](p, haut - h);
  let h = 0;
  for (let i = 0; i < n; i++) {
    const p = i * pas, avant = h;
    h = Math.min(haut - 3, Math.max(3, y(p) * haut));
    point(trait, i ? "lineTo" : "moveTo", p, h);
    if (!i) continue;
    // Une colonne = un échantillon. Elle déborde d'un demi-pixel pour ne pas laisser de couture.
    const c = trame[(i * 7) & 4095] < net(p) ? livre : brut;
    point(c, "moveTo", p - pas, -1); point(c, "lineTo", p - pas, avant); point(c, "lineTo", p + .5, h); point(c, "lineTo", p + .5, -1);
  }
  const css = getComputedStyle(document.documentElement), c = (v) => css.getPropertyValue(v).trim();
  const g = vertical ? ctx.createLinearGradient(haut, 0, 0, 0) : ctx.createLinearGradient(0, haut * .12, 0, haut);
  g.addColorStop(0, c("--violet")); g.addColorStop(.58, c("--bleu")); g.addColorStop(1, c("--cyan"));
  ctx.fillStyle = c("--jaune"); ctx.fill(brut);
  ctx.fillStyle = g; ctx.fill(livre);
  ctx.strokeStyle = c("--encre"); ctx.lineWidth = vertical ? 2.5 : 3.5; ctx.lineJoin = "round"; ctx.stroke(trait);
};

// Boucle de rendu : active seulement quand le canvas est visible, une seule image si le mouvement est réduit.
export const animer = (canvas, dessiner) => {
  const ctx = canvas.getContext("2d"), calme = matchMedia("(prefers-reduced-motion: reduce)");
  let l = 0, h = 0, visible = false, id = 0;
  const image = (ms) => {
    id = 0;
    if (!l || !h) return;
    ctx.clearRect(0, 0, l, h);
    const encore = dessiner(ctx, l, h, calme.matches ? 0 : ms / 1000, calme.matches);
    if (visible && (!calme.matches || encore)) demander();
  };
  const demander = () => { id ||= requestAnimationFrame(image); };
  new ResizeObserver(() => {
    const r = canvas.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1);
    l = r.width; h = r.height;
    canvas.width = Math.round(l * d); canvas.height = Math.round(h * d);
    ctx.setTransform(d, 0, 0, d, 0, 0);
    demander();
  }).observe(canvas);
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) demander(); }, { rootMargin: "80px" }).observe(canvas);
  return demander;
};

const liste = document.querySelector(".meth__etapes");
if (liste) {
  const canvas = liste.querySelector("canvas");
  const etapes = [...liste.querySelectorAll(".meth__etape")];
  const lectures = etapes.map((e) => e.querySelector("[data-sb]"));
  const calme = matchMedia("(prefers-reduced-motion: reduce)");
  let front = 0, vise = 0, choix = null, yChoix = 0, tChoix = 0, bornes = [], long = 1, dernier = -1;

  const vertical = () => canvas.clientHeight > canvas.clientWidth;
  // Bruit résiduel une fois l'étape franchie, de 1 (idée) à 0 (livrable).
  const residu = (u) => Math.pow(1 - lisse(.1, .9, u), 1.7);
  const traite = (u) => 1 - lisse(front - .07, front + .01, u);
  const niveau = (u) => 1 - traite(u) * (1 - residu(u));
  const utile = (p, t) => { const k = vertical() ? .021 : .0165; return Math.sin(p * k - t * .55) * .76 + Math.sin(p * k * 2 - t * 1.1 + .6) * .17; };
  const hauteur = (p, t) => { const n = niveau(p / long); return .5 + .3 * utile(p, t) * (1 - n * .45) + .36 * bruit(p, t) * n; };

  // Rapport signal sur bruit réellement mesuré sur la portion de tracé de chaque étape.
  const mesurer = (t) => bornes.forEach(([a, b], i) => {
    let s = 0, n = 0;
    for (let p = a; p < b; p += 4) { const e = niveau(p / long); s += (.3 * utile(p, t) * (1 - e * .45)) ** 2; n += (.36 * bruit(p, t) * e) ** 2; }
    const db = 10 * Math.log10(s / Math.max(n, 1e-9));
    lectures[i].textContent = `S/B ${db > 40 ? "> 40" : String(Math.round(db) || 0).replace("-", "−")} dB`;
    lectures[i].hidden = false;
  });
  const viser = () => {
    if (calme.matches) { vise = front = 1.1; return; }
    if (choix !== null) { 
      // Le défilement déclenché par la prise de focus ne doit pas annuler le choix.
      if (performance.now() - tChoix < 900) yChoix = scrollY;
      if (Math.abs(scrollY - yChoix) < 90) return;
      choix = null;
    }
    const r = canvas.getBoundingClientRect(), v = innerHeight;
    vise = vertical() ? (v * .62 - r.top) / r.height : (v * .9 - r.top) / (v * .62);
    vise = Math.min(1.1, Math.max(.04, vise));
  };
  const relancer = animer(canvas, (ctx, l, h, t, fixe) => {
    const v = vertical();
    long = v ? h : l;
    const c = canvas.getBoundingClientRect();
    if (!bornes.length || bornes.l !== long) {
      bornes = etapes.map((e) => { const r = e.getBoundingClientRect(); return v ? [r.top - c.top, r.bottom - c.top] : [r.left - c.left, r.right - c.left]; });
      bornes.l = long; dernier = -1;
    }
    viser();
    front += (vise - front) * (fixe ? 1 : .075);
    if (Math.abs(front - dernier) > .004) { dernier = front; mesurer(t); }
    const actif = bornes.findLastIndex(([a]) => a / long <= front - .03);
    etapes.forEach((e, i) => e.classList.toggle("est-active", i === Math.max(0, actif) && front < 1.09));
    surface(ctx, { long, haut: v ? l : h, vertical: v, y: (p) => hauteur(p, t), net: (p) => traite(p / long) * lisse(.16, .76, p / long) });
  });
  etapes.forEach((e, i) => e.querySelector("button").addEventListener("click", () => {
    choix = i; yChoix = scrollY; tChoix = performance.now();
    vise = i === 4 ? 1.1 : bornes[i][1] / long;
    relancer();
  }));
  calme.addEventListener("change", relancer);
}
