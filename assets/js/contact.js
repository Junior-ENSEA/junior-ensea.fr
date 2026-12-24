// Formulaire de contact : sujet prérempli, croquis joint, validation, envoi. Sans JavaScript, le POST classique suffit.
import * as F from "./fourier.js";

const form = document.querySelector("[data-ctc-form]");
if (form) demarrer();

function demarrer() {
  const zone = document.querySelector("[data-ctc-zone]"), cadre = form.querySelector("[data-ctc-dessin]");
  const echec = form.querySelector("[data-ctc-echec]"), aide = form.querySelector("[data-ctc-aide]"), bouton = form.querySelector("[type=submit]");
  const champMessage = form.querySelector(".ctc-message");

  /* ---------- Besoin ---------- */

  const AIDES = {
    web: "Pour qui, pour faire quoi, et un site que vous aimez bien si vous en avez un en tête.",
    logiciel: "Qui va s'en servir, ce que l'outil doit faire, et ce que vous utilisez aujourd'hui.",
    electronique: "Ce que l'objet doit mesurer, commander ou transmettre, et où il va servir.",
    data: "Les données dont vous disposez, et la question à laquelle elles devraient répondre.",
    inconnu: "Racontez la situation de départ et le résultat que vous aimeriez obtenir."
  };
  const sujets = [...form.querySelectorAll("[data-sujet]")];
  const majAide = () => { aide.textContent = AIDES[sujets.find((s) => s.checked)?.dataset.sujet] ?? AIDES.web; };
  const demande = new URLSearchParams(location.search).get("sujet");
  const choisi = sujets.find((s) => s.dataset.sujet === demande);
  if (choisi) choisi.checked = true;
  sujets.forEach((s) => s.addEventListener("change", majAide));
  majAide();

  /* ---------- Croquis ---------- */

  let arreter = null, chaine = null, surPlace = false;   // surPlace : dessiné dans l'ardoise du formulaire
  const brancher = (html, vide) => {
    arreter?.(); arreter = null;
    cadre.className = `ctc-dessin${vide ? " est-vide" : ""}`; cadre.hidden = false; cadre.innerHTML = html;
    vide || surPlace ? champMessage.after(cadre) : form.prepend(cadre);
    surPlace = false;
  };

  function afficherCroquis(d) {
    const lu = d && F.decoder(d);
    chaine = lu ? d : null;
    form.elements.dessin.value = lu ? `${location.origin}/#d=${d}` : "";
    if (!lu) return ardoise();
    brancher(`<canvas role="img" aria-label="Aperçu de votre dessin"></canvas>
      <div class="ctc-dessin__pied"><p><strong>Votre dessin est joint.</strong> Il partira avec votre message.</p><button type="button">Retirer</button></div>`);
    arreter = F.rejouer(cadre.querySelector("canvas"), F.reechantillonner(lu.points, 200), lu.harmoniques, { duree: 1800 });
    cadre.querySelector("button").addEventListener("click", () => { F.memoire.ecrire(null); form.elements.message.focus({ preventScroll: true }); });
  }

  function ardoise() {
    const CONSIGNE = "<strong>Un croquis&nbsp;?</strong> Dessinez ici, d'un trait. C'est facultatif.";
    brancher(`<canvas aria-hidden="true"></canvas><div class="ctc-dessin__pied"><p>${CONSIGNE}</p><button type="button" aria-pressed="false">Dessiner</button></div>`, true);
    const toile = cadre.querySelector("canvas"), texte = cadre.querySelector("p"), mode = cadre.querySelector("button");
    let vue, trait = null, raf = 0;
    const peindre = () => { raf = 0; vue = F.dimensionner(toile); vue.ctx.clearRect(0, 0, vue.l, vue.h); if (trait) F.traitBrut(vue.ctx, trait, .75); };
    const activer = (oui) => { cadre.classList.toggle("est-actif", oui); mode.setAttribute("aria-pressed", String(oui)); mode.textContent = oui ? "Terminé" : "Dessiner"; };
    mode.addEventListener("click", () => activer(!cadre.classList.contains("est-actif")));
    const lire = (e) => { const r = toile.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
    toile.addEventListener("pointerdown", (e) => {
      if (e.button || !e.isPrimary || (e.pointerType !== "mouse" && !cadre.classList.contains("est-actif"))) return;
      e.preventDefault(); toile.setPointerCapture(e.pointerId); trait = [lire(e)];
    });
    toile.addEventListener("pointermove", (e) => {
      if (!trait) return;
      const lot = e.getCoalescedEvents?.() ?? [];
      for (const c of lot.length ? lot : [e]) { const p = lire(c), q = trait[trait.length - 1]; if (Math.hypot(p.x - q.x, p.y - q.y) > 1.5) trait.push(p); }
      raf ||= requestAnimationFrame(peindre);
    });
    const finir = (e) => {
      if (!trait) return;
      const t = trait; trait = null;
      if (e.type === "pointerup" && t.length > 5 && F.longueur(t) > 70) {
        const s = F.analyser(t);
        surPlace = true;
        return F.memoire.ecrire(F.encoder(t, F.harmoniquesUtiles(s, F.cadre(t).diag * (s.fermee ? .003 : .006), 8, 40)));
      }
      if (e.type === "pointerup" && t.length > 1) texte.textContent = "Un peu court. Dessinez plus grand, d'un seul trait.";
      peindre();
    };
    toile.addEventListener("pointerup", finir); toile.addEventListener("pointercancel", finir);
  }

  document.addEventListener("junior:dessin", (e) => afficherCroquis(e.detail));
  afficherCroquis(F.memoire.lire());

  /* ---------- Validation ---------- */

  form.noValidate = true;
  const regles = {
    message: (v) => v ? "" : "Décrivez votre idée en une phrase ou deux, même en vrac.",
    nom: (v) => v ? "" : "Indiquez votre nom, pour que nous sachions à qui répondre.",
    email: (v) => !v ? "Indiquez votre email, c'est là que nous vous répondrons."
      : /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v) ? "" : "Cet email semble incomplet. Il doit ressembler à nom@domaine.fr."
  };
  const champs = [["message", regles.message], ["name", regles.nom], ["email", regles.email]].map(([n, regle]) => ({ el: form.elements.namedItem(n), regle }));

  const verifier = ({ el, regle }) => {
    const texte = regle(el.value.trim()), id = `${el.id}-faute`;
    let p = document.getElementById(id);
    if (texte && !p) { p = document.createElement("p"); p.id = id; p.className = "faute"; el.after(p); }
    if (texte) p.textContent = texte; else p?.remove();
    texte ? el.setAttribute("aria-invalid", "true") : el.removeAttribute("aria-invalid");
    const decrit = [el.name === "message" && "ctc-aide", texte && id].filter(Boolean).join(" ");
    decrit ? el.setAttribute("aria-describedby", decrit) : el.removeAttribute("aria-describedby");
    return !texte;
  };
  for (const c of champs) {
    let touche = false;
    c.el.addEventListener("input", () => { touche = true; if (c.el.hasAttribute("aria-invalid")) verifier(c); });
    c.el.addEventListener("blur", () => { if (touche) verifier(c); });
  }

  /* ---------- Envoi ---------- */

  const secours = () => {
    const v = (n) => form.elements.namedItem(n).value.trim();
    const lignes = [v("message").slice(0, 1200), "", `Besoin : ${v("offer")}`, `Nom : ${v("name")}`, `Email : ${v("email")}`,
      v("company") && `Organisation : ${v("company")}`, v("phone") && `Téléphone : ${v("phone")}`, v("dessin") && `Dessin : ${v("dessin")}`].filter((l, i) => l || i === 1);
    return `mailto:contact@juniorensea.fr?subject=${encodeURIComponent(`Projet : ${v("offer")}`)}&body=${encodeURIComponent(lignes.join("\n"))}`;
  };

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (bouton.disabled) return;
    const fautes = champs.filter((c) => !verifier(c));
    if (fautes.length) { fautes[0].el.focus(); return; }
    echec.replaceChildren();
    const libelle = bouton.textContent;
    bouton.disabled = true; bouton.textContent = "Envoi en cours"; form.setAttribute("aria-busy", "true");
    try {
      const r = await fetch(form.action, { method: "POST", body: new FormData(form), headers: { Accept: "application/json" }, signal: AbortSignal.timeout?.(20000) });
      if (!r.ok) throw new Error(r.status);
      remercier();
    } catch {
      const p = document.createElement("p"), a = document.createElement("a"), fort = document.createElement("strong");
      fort.textContent = "L'envoi n'a pas abouti."; a.href = secours(); a.textContent = "Envoyer ce message par email";
      p.append(fort, " Votre texte est toujours là : réessayez, ou passez par votre messagerie, tout est déjà recopié. ", a);
      echec.append(p);
    } finally {
      bouton.disabled = false; bouton.textContent = libelle; form.removeAttribute("aria-busy");
    }
  });

  function remercier() {
    const email = form.elements.email.value.trim(), lu = chaine && F.decoder(chaine);
    const merci = document.createElement("div");
    merci.className = "ctc-merci";
    merci.innerHTML = `${lu ? '<canvas role="img" aria-label="Votre dessin, reconstruit"></canvas>' : ""}
      <h3 tabindex="-1">C'est bien arrivé.</h3>
      <p>Votre message${lu ? " et votre dessin sont" : " est"} entre les mains de l'équipe. Nous vous répondrons à <strong></strong> avec les premières questions utiles pour cadrer le projet.</p>
      <button class="btn btn--ligne" type="button">Écrire un autre message</button>`;
    merci.querySelector("p strong").textContent = email;
    form.hidden = true; zone.append(merci);
    const stop = lu && F.rejouer(merci.querySelector("canvas"), F.reechantillonner(lu.points, 240), lu.harmoniques, { duree: 3600 });
    const titre = merci.querySelector("h3");
    titre.focus({ preventScroll: true });
    zone.scrollIntoView({ block: "start", behavior: F.calme.matches ? "auto" : "smooth" });
    merci.querySelector("button").addEventListener("click", () => {
      stop?.(); merci.remove(); form.hidden = false; form.elements.message.focus();
    });
    form.elements.message.value = "";
    F.memoire.ecrire(null);
  }
}
