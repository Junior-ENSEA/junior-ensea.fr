// Banc d'essai : charge chaque démo à la demande et n'en fait tourner qu'une à la fois.
const charger = {
  electronique: () => import("./banc-electronique.js"),
  data: () => import("./banc-data.js"),
  signal: () => import("./banc-signal.js"),
  commande: () => import("./banc-commande.js"),
  reseau: () => import("./banc-reseau.js"),
  decision: () => import("./banc-decision.js"),
  systeme: () => import("./banc-systeme.js"),
};

const etats = new Map();

// Une démo tourne si elle est à l'écran et si son onglet est ouvert.
const actualiser = async (el) => {
  const e = etats.get(el);
  const doitTourner = e.visible && !el.closest("[hidden]");
  if (doitTourner && !e.promesse) {
    e.promesse = charger[el.dataset.demo]().then((m) => { e.demo = m.default(el); el.classList.add("est-prete"); });
  }
  if (!e.promesse) return;
  await e.promesse;
  if (e.visible && !el.closest("[hidden]")) e.demo.demarrer();
  else e.demo.arreter();
};

const vigie = new IntersectionObserver((entrees) => {
  for (const x of entrees) { etats.get(x.target).visible = x.isIntersecting; actualiser(x.target); }
}, { rootMargin: "80px" });

document.querySelectorAll(".banc-demo[data-demo]").forEach((el) => { etats.set(el, { visible: false }); vigie.observe(el); });

// Sélecteur : de simples liens d'ancre, promus en onglets.
document.querySelectorAll(".banc-choix").forEach((liste) => {
  const onglets = [...liste.querySelectorAll("a")];
  const panneaux = onglets.map((a) => document.getElementById(a.hash.slice(1)));
  liste.setAttribute("role", "tablist");
  const etroit = matchMedia("(max-width: 64rem)");
  const orienter = () => liste.setAttribute("aria-orientation", etroit.matches ? "horizontal" : "vertical");
  etroit.addEventListener("change", orienter); orienter();

  const ouvrir = (i, focus) => {
    onglets.forEach((a, j) => {
      const actif = i === j;
      a.setAttribute("aria-selected", String(actif));
      a.tabIndex = actif ? 0 : -1;
      panneaux[j].hidden = !actif;
      const demo = panneaux[j].querySelector("[data-demo]");
      if (demo) actualiser(demo);
    });
    if (focus) onglets[i].focus({ preventScroll: true });
    if (etroit.matches) liste.scrollTo({ left: onglets[i].offsetLeft - 20, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  };

  onglets.forEach((a, i) => {
    a.parentElement.setAttribute("role", "presentation");
    a.setAttribute("role", "tab");
    a.id = `onglet-${panneaux[i].id}`;
    a.setAttribute("aria-controls", panneaux[i].id);
    panneaux[i].setAttribute("role", "tabpanel");
    panneaux[i].setAttribute("aria-labelledby", a.id);
    a.addEventListener("click", (e) => { e.preventDefault(); ouvrir(i); });
    a.addEventListener("keydown", (e) => {
      const n = onglets.length;
      const vers = { ArrowDown: i + 1, ArrowRight: i + 1, ArrowUp: i - 1, ArrowLeft: i - 1, Home: 0, End: n - 1 }[e.key];
      if (vers === undefined && e.key !== " ") return;
      e.preventDefault();
      ouvrir(e.key === " " ? i : (vers + n) % n, true);
    });
  });
  ouvrir(Math.max(0, panneaux.findIndex((p) => `#${p.id}` === location.hash)));
});

// Sommaire des pages d'expertise : la prestation en cours de lecture est signalée.
const sommaire = document.querySelector(".exp-sommaire");
if (sommaire) {
  const liens = new Map([...sommaire.querySelectorAll("a")].map((a) => [a.hash.slice(1), a]));
  const lecteur = new IntersectionObserver((entrees) => {
    for (const x of entrees) {
      if (!x.isIntersecting) continue;
      liens.forEach((a, id) => id === x.target.id ? a.setAttribute("aria-current", "true") : a.removeAttribute("aria-current"));
    }
  }, { rootMargin: "-30% 0px -60%" });
  liens.forEach((_, id) => lecteur.observe(document.getElementById(id)));
}
