// Matrice de décision pondérée, avec analyse de sensibilité : à partir de quel poids le premier change-t-il ?
import { nombre, reglage, releves } from "./banc-socle.js";

export default function monter(racine) {
  const lire = releves(racine);
  const lignes = [...racine.querySelectorAll("[data-notes]")].map((el) => ({ el, nom: el.dataset.nom, notes: el.dataset.notes.split(",").map(Number) }));
  const liste = lignes[0].el.parentElement;
  const curseurs = [...racine.querySelectorAll("[data-reglage]")];
  const criteres = curseurs.map((c) => c.dataset.reglage);
  const poids = criteres.map((c) => reglage(racine, c, (v) => nombre(v), () => calculer()));

  for (const l of lignes) {
    const barre = document.createElement("div");
    barre.className = "dec-barre"; barre.setAttribute("aria-hidden", "true");
    l.parts = criteres.map(() => barre.appendChild(document.createElement("i")));
    l.total = document.createElement("p"); l.total.className = "dec-total mesure";
    l.el.append(barre, l.total);
  }
  curseurs.forEach((c, i) => {
    const montrer = (oui) => () => lignes.forEach((l) => l.parts[i].classList.toggle("est-vise", oui));
    const champ = c.closest(".banc-reglage");
    champ.addEventListener("pointerenter", montrer(true)); champ.addEventListener("pointerleave", montrer(false));
    c.addEventListener("focus", montrer(true)); c.addEventListener("blur", montrer(false));
  });

  const note = (l, w) => { const s = w.reduce((a, b) => a + b, 0); return s ? l.notes.reduce((a, n, i) => a + n * w[i], 0) / s : 0; };
  const gagnant = (w) => lignes.reduce((m, l) => note(l, w) > note(m, w) + 1e-9 ? l : m);

  // Le plus petit changement d'un seul poids qui renverse le classement.
  const bascule = (w) => {
    const g = gagnant(w);
    let mieux = null;
    w.forEach((v, i) => { for (const s of [-1, 1]) for (let d = .1; v + s * d >= 0 && v + s * d <= 10.001; d += .1) {
      const x = w.slice(); x[i] = v + s * d;
      if (x.some((q) => q > 0) && gagnant(x) !== g) { if (!mieux || d < mieux.d) mieux = { d, i, v: x[i], l: gagnant(x) }; break; }
    } });
    return mieux;
  };

  function calculer() {
    const w = poids.map((p) => p.valeur), somme = w.reduce((a, b) => a + b, 0);
    if (!somme) { lire.ecrire("verdict", "Donnez de l'importance à au moins un critère."); return; }
    const rang = lignes.slice().sort((a, b) => note(b, w) - note(a, w));
    lignes.forEach((l) => {
      const n = note(l, w);
      l.parts.forEach((p, i) => p.style.width = `${100 * l.notes[i] * w[i] / (5 * somme)}%`);
      l.total.textContent = `${nombre(n, 2)} / 5`;
      l.el.style.setProperty("--rang", rang.indexOf(l));
      l.el.classList.toggle("est-premier", rang[0] === l);
    });
    const ecart = note(rang[0], w) - note(rang[1], w), b = bascule(w);
    lire.ecrire("verdict", ecart < .005 ? "Égalité en tête : il manque un critère pour trancher."
      : b ? `« ${rang[0].nom} » passe en tête. Le classement change si ${racine.querySelector(`[data-reglage="${criteres[b.i]}"]`).dataset.nom} passe de ${nombre(w[b.i])} à ${b.v.toLocaleString("fr-FR", { maximumFractionDigits: 1 })}.`
      : `« ${rang[0].nom} » reste en tête, même en changeant fortement un critère. La décision est solide.`);
    lire.dire(() => `Classement : ${rang.map((l) => `${l.nom}, ${nombre(note(l, w), 2)}`).join(" ; ")}.`);
  }
  racine.classList.add("est-active");
  const mesurerHauteur = () => { let h = 0; lignes.forEach((l) => { h = Math.max(h, l.el.offsetHeight); }); liste.style.setProperty("--pas", `${h}px`); };
  new ResizeObserver(mesurerHauteur).observe(liste);
  calculer(); mesurerHauteur();
  return { demarrer() {}, arreter() {} };
}
