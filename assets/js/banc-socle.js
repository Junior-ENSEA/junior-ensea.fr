// Outils communs aux démos : couleurs, toile nette, boucle qui sait dormir, réglages.
export const C = {
  jaune: "#FFD21F", encre: "#1A1F5C", encre2: "#252B73", violet: "#5A2F83", bleu: "#1D7FC7", cyan: "#25B7D1",
  clair: "#F4F6FF", doux: "#B9C1EC", trait: "rgba(255,255,255,.16)", fin: "rgba(255,255,255,.08)",
};
const mvt = matchMedia("(prefers-reduced-motion: reduce)");
export const reduit = () => mvt.matches;
export const borner = (x, a, b) => Math.min(b, Math.max(a, x));
export const police = (px = 15, gras = 600) => `${gras} ${px}px "Familjen Grotesk", sans-serif`;
export const nombre = (x, d = 0) => x.toLocaleString("fr-FR", { minimumFractionDigits: d, maximumFractionDigits: d });

// Hasard reproductible, pour que l'exemple de départ soit toujours le même.
export const des = (g) => () => { g |= 0; g = g + 0x6D2B79F5 | 0; let t = Math.imul(g ^ g >>> 15, 1 | g); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

export function toile(canvas, surTaille) {
  const ctx = canvas.getContext("2d");
  const t = { ctx, w: 0, h: 0 };
  const ajuster = () => {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    const d = Math.min(devicePixelRatio || 1, 2);
    canvas.width = Math.round(w * d); canvas.height = Math.round(h * d);
    ctx.setTransform(d, 0, 0, d, 0, 0);
    t.w = w; t.h = h;
    surTaille(t);
  };
  // Premier appel asynchrone : la démo a fini de s'initialiser quand surTaille arrive.
  new ResizeObserver(ajuster).observe(canvas);
  document.fonts?.ready.then(() => t.w && surTaille(t));
  return t;
}

// pas(dt) avance et dessine ; il renvoie false quand plus rien ne bouge, et la boucle s'endort.
// En mouvement réduit, une seule image par changement, avec dt = 0.
export function moteur(pas) {
  let actif = false, id = 0, avant = 0;
  const image = (t) => {
    id = 0;
    if (!actif) return;
    const dt = reduit() ? 0 : Math.min((t - avant) / 1000 || 1 / 60, 1 / 20);
    avant = t;
    if (pas(dt) !== false && !reduit()) id = requestAnimationFrame(image);
  };
  const reveiller = () => { if (actif && !id) { avant = 0; id = requestAnimationFrame(image); } };
  return {
    reveiller,
    demarrer() { if (!actif) { actif = true; reveiller(); } },
    arreter() { actif = false; cancelAnimationFrame(id); id = 0; },
  };
}

// Relie un <input type="range"> à sa valeur affichée.
export function reglage(racine, nom, format, surChangement) {
  const input = racine.querySelector(`[data-reglage="${nom}"]`);
  const sortie = racine.querySelector(`output[for="${input.id}"]`);
  const r = {
    get valeur() { return +input.value; },
    set valeur(v) { input.value = v; peindre(); },
  };
  const peindre = () => {
    const texte = format(+input.value);
    if (sortie) sortie.textContent = texte;
    input.setAttribute("aria-valuetext", texte);
    input.style.setProperty("--plein", `${100 * (input.value - input.min) / (input.max - input.min)}%`);
  };
  input.addEventListener("input", () => { peindre(); surChangement?.(+input.value); });
  peindre();
  return r;
}

// Relevés visibles, et résumé vocal espacé pour les lecteurs d'écran.
export function releves(racine) {
  const cases = new Map([...racine.querySelectorAll("[data-releve]")].map((e) => [e.dataset.releve, e]));
  const voix = racine.querySelector("[aria-live]");
  let minuterie;
  return {
    ecrire(nom, texte) { const e = cases.get(nom); if (e && e.textContent !== texte) e.textContent = texte; },
    dire(texte) { clearTimeout(minuterie); minuterie = setTimeout(() => { if (voix) voix.textContent = texte(); }, 900); },
  };
}

// Poignée HTML posée sur la toile : seule elle capte le geste, le reste de la scène laisse défiler la page.
export function poignee(couche, { nom, classe = "", role }) {
  const b = document.createElement("button");
  b.type = "button";
  b.className = `banc-poignee ${classe}`;
  b.setAttribute("aria-label", nom);
  if (role) b.setAttribute("role", role);
  couche.append(b);
  return b;
}

export function tirer(el, { debut, geste, fin }) {
  el.addEventListener("pointerdown", (e) => {
    if (e.button) return;
    el.setPointerCapture(e.pointerId);
    el.classList.add("est-tiree");
    const x0 = e.clientX, y0 = e.clientY;
    debut?.();
    const bouge = (m) => geste(m.clientX - x0, m.clientY - y0);
    const lache = () => { el.removeEventListener("pointermove", bouge); el.classList.remove("est-tiree"); fin?.(); };
    el.addEventListener("pointermove", bouge);
    el.addEventListener("lostpointercapture", lache, { once: true });
  });
}

export function rond(ctx, x, y, r) { ctx.beginPath(); ctx.arc(x, y, r, 0, 7); }
