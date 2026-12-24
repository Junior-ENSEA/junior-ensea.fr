// Navigation, en-tête et consentement. Aucun outil tiers n'est chargé avant accord.
const entete = document.querySelector(".entete");
const menu = document.querySelector(".menu");
const nav = document.querySelector(".nav");

if (menu && nav) {
  const basculer = (ouvert) => {
    menu.setAttribute("aria-expanded", String(ouvert));
    menu.textContent = ouvert ? "Fermer" : "Menu";
    nav.classList.toggle("est-ouvert", ouvert);
    document.documentElement.style.overflow = ouvert ? "hidden" : "";
  };
  menu.addEventListener("click", () => basculer(menu.getAttribute("aria-expanded") !== "true"));
  nav.addEventListener("click", (e) => e.target.closest("a") && basculer(false));
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && nav.classList.contains("est-ouvert")) { basculer(false); menu.focus(); }
  });
  matchMedia("(min-width: 60.01rem)").addEventListener("change", () => basculer(false));
}

let dernierY = scrollY;
addEventListener("scroll", () => {
  const y = scrollY;
  if (Math.abs(y - dernierY) < 8) return;
  entete?.classList.toggle("est-cache", y > dernierY && y > 160 && !nav?.classList.contains("est-ouvert"));
  dernierY = y;
}, { passive: true });

// Consentement et mesure d'audience
const MESURE = "G-WDB5N84JFW";
const CLE = "juniorEnsea.cookieConsent.v2";
const SIX_MOIS = 183 * 24 * 60 * 60;
let mesureActive = false;

window.dataLayer = window.dataLayer || [];
window.gtag = window.gtag || function gtag() { window.dataLayer.push(arguments); };
const refusPub = { ad_storage: "denied", ad_user_data: "denied", ad_personalization: "denied" };
gtag("consent", "default", { ...refusPub, analytics_storage: "denied" });
gtag("set", "ads_data_redaction", true);

const effacerCookies = () => {
  const hote = location.hostname.replace(/^www\./, "");
  document.cookie.split(";").map((c) => c.split("=")[0].trim())
    .filter((n) => /^_(?:ga(?:$|_)|gid$|gat|gac_)/.test(n))
    .forEach((n) => ["", `; domain=${hote}`, `; domain=.${hote}`].forEach((d) => {
      document.cookie = `${n}=; Max-Age=0; path=/; SameSite=Lax${d}`;
    }));
};

const appliquer = (accord) => {
  gtag("consent", "update", { ...refusPub, analytics_storage: accord ? "granted" : "denied" });
  if (!accord) return effacerCookies();
  if (mesureActive) return;
  mesureActive = true;
  const s = document.createElement("script");
  s.async = true;
  s.src = `https://www.googletagmanager.com/gtag/js?id=${MESURE}`;
  document.head.append(s);
  gtag("js", new Date());
  gtag("config", MESURE, { allow_google_signals: false, allow_ad_personalization_signals: false, cookie_expires: SIX_MOIS });
};

const lire = () => {
  try {
    const c = JSON.parse(localStorage.getItem(CLE));
    if (!c || !(Date.now() - Date.parse(c.updatedAt) <= SIX_MOIS * 1000)) return null;
    return c;
  } catch { return null; }
};

const bandeau = document.createElement("section");
bandeau.className = "cookies";
bandeau.setAttribute("aria-label", "Gestion des cookies");
bandeau.innerHTML = `
  <h2>Mesure d'audience</h2>
  <p>Avec votre accord, Google Analytics nous indique quelles pages sont lues. Rien n'est chargé avant. <a href="/mentions-legales/#cookies">Détail</a></p>
  <div class="actions">
    <button class="btn btn--ligne" type="button" data-accord="non">Tout refuser</button>
    <button class="btn btn--ligne" type="button" data-accord="oui">Tout accepter</button>
  </div>`;
bandeau.addEventListener("click", (e) => {
  const choix = e.target.closest("[data-accord]")?.dataset.accord;
  if (!choix) return;
  const accord = choix === "oui";
  try {
    localStorage.setItem(CLE, JSON.stringify({ version: 2, necessary: true, analytics: accord, analyticsProvider: "Google Analytics 4", analyticsMeasurementId: MESURE, updatedAt: new Date().toISOString() }));
  } catch {}
  appliquer(accord);
  bandeau.hidden = true;
});
const choixActuel = lire();
appliquer(Boolean(choixActuel?.analytics));
bandeau.hidden = true;
document.body.append(bandeau);
if (!choixActuel) {
  // Sur l'accueil, le bandeau attend la section des mesures pour ne pas masquer l'ouverture.
  const repere = location.pathname === "/" && document.querySelector("#mesures");
  if (!repere) bandeau.hidden = false;
  else {
    const guet = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting && e.boundingClientRect.top > 0) return;
      guet.disconnect();
      if (!lire()) bandeau.hidden = false;
    });
    guet.observe(repere);
  }
}
document.querySelectorAll("[data-cookies]").forEach((b) => b.addEventListener("click", () => {
  bandeau.hidden = false;
  bandeau.querySelector("button").focus();
}));
