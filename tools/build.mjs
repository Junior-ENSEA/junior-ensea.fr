// Assemble src/pages + src/partials en pages statiques, et écrit sitemap.xml.
// Usage : node tools/build.mjs            Aucune dépendance.
//
// Chaque page commence par un bloc <!--{ JSON }--> :
//   path        URL publique ("/notre-equipe/")
//   title, description
//   theme       thème de l'en-tête : papier (défaut), jaune, blanc
//   css, js     modules propres à la page (["hero"] -> /assets/css/hero.css)
//   nav         libellé court pour le fil d'Ariane des données structurées
//   parents     [["Prestations", "/prestations/"]]
//   service     true pour une page d'expertise
//   sitemap     false pour l'exclure du plan et de l'indexation
// {{> nom}} insère src/partials/nom.html
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, readdirSync, writeFileSync, existsSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const racine = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const origine = "https://juniorensea.fr";
const lire = (p) => readFileSync(join(racine, p), "utf8");
const echapper = (s) => s.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
const inclure = (html) => html.replace(/\{\{>\s*([\w-]+)\s*\}\}/g, (_, n) => inclure(lire(`src/partials/${n}.html`)));
const version = (url) => {
  const f = join(racine, url);
  if (!existsSync(f)) { console.warn(`  absent : ${url}`); return url; }
  return `${url}?v=${createHash("sha1").update(readFileSync(f)).digest("hex").slice(0, 8)}`;
};

const organisation = {
  "@type": "Organization", "@id": `${origine}/#organization`, name: "Junior ENSEA", legalName: "JUNIOR ENSEA (JE)",
  alternateName: "Bureau d'études associatif de l'ENSEA", url: `${origine}/`,
  logo: `${origine}/assets/images/junior-ensea-logo-color-trimmed.png`, email: "contact@juniorensea.fr",
  identifier: { "@type": "PropertyValue", propertyID: "SIREN", value: "422374462" }, vatID: "FR79422374462",
  address: { "@type": "PostalAddress", streetAddress: "6 avenue du Ponceau", postalCode: "95000", addressLocality: "Cergy", addressCountry: "FR" },
  sameAs: ["https://annuaire-entreprises.data.gouv.fr/entreprise/junior-ensea-je-422374462"], areaServed: "France",
  description: "Association étudiante de l'ENSEA dont les élèves-ingénieurs réalisent des sites web, des études, des prototypes et des solutions numériques.",
  knowsAbout: ["Création de sites web", "Développement web et mobile", "Électronique", "Systèmes embarqués", "Traitement du signal", "Data et intelligence artificielle", "Informatique et réseaux", "Instrumentation et énergie"]
};

const donnees = (m) => {
  const url = origine + m.path;
  const graphe = [organisation,
    { "@type": "WebSite", "@id": `${origine}/#website`, name: "Junior ENSEA", url: `${origine}/`, publisher: { "@id": organisation["@id"] }, inLanguage: "fr-FR" },
    { "@type": "WebPage", "@id": `${url}#webpage`, name: m.title, description: m.description, url, isPartOf: { "@id": `${origine}/#website` }, about: { "@id": organisation["@id"] }, inLanguage: "fr-FR" }];
  if (m.path !== "/") {
    const items = [["Accueil", "/"], ...(m.parents || []), [m.nav || m.title, m.path]];
    graphe.push({ "@type": "BreadcrumbList", itemListElement: items.map(([name, p], i) => ({ "@type": "ListItem", position: i + 1, name, item: origine + p })) });
  }
  if (m.service) graphe.push({ "@type": "Service", name: m.nav || m.title, description: m.description, url, provider: { "@id": organisation["@id"] }, areaServed: "France", serviceType: "Étude et conseil technique" });
  return JSON.stringify({ "@context": "https://schema.org", "@graph": graphe }).replace(/</g, "\\u003c");
};

const lister = (d) => readdirSync(join(racine, d), { withFileTypes: true }).flatMap((e) => e.isDirectory() ? lister(`${d}/${e.name}`) : e.name.endsWith(".html") ? [`${d}/${e.name}`] : []);
const pages = [];

for (const fichier of lister("src/pages").sort()) {
  const brut = lire(fichier);
  const tete = brut.match(/^<!--(\{[\s\S]*?\})-->/);
  if (!tete) throw new Error(`En-tête JSON manquant : ${fichier}`);
  const m = { theme: "papier", css: [], js: [], ...JSON.parse(tete[1]) };
  const corps = inclure(brut.slice(tete[0].length)).trim();
  const entete = inclure("{{> entete}}").replace("{{theme}}", m.theme)
    .replace(`<a href="${m.path}"`, `<a href="${m.path}" aria-current="page"`);
  const url = origine + m.path, t = echapper(m.title), d = echapper(m.description);
  const html = `<!doctype html>
<!-- Page générée depuis ${fichier}. Modifier la source puis lancer : node tools/build.mjs -->
<html lang="fr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${t}</title>
<meta name="description" content="${d}">
${m.sitemap === false ? '<meta name="robots" content="noindex">' : `<link rel="canonical" href="${url}">`}
<meta name="theme-color" content="${{ jaune: "#FFD21F", blanc: "#FFFFFF", papier: "#EFF3FA" }[m.theme]}">
<meta property="og:locale" content="fr_FR">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Junior ENSEA">
<meta property="og:title" content="${t}">
<meta property="og:description" content="${d}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${origine}/assets/images/partage.png">
<meta property="og:image:alt" content="Junior ENSEA. Un gribouillis suffit.">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="/assets/images/favicon.svg" type="image/svg+xml">
<link rel="icon" href="/assets/images/favicon.ico" sizes="32x32">
<link rel="preload" href="/assets/fonts/anybody.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="/assets/fonts/familjen-grotesk.woff2" as="font" type="font/woff2" crossorigin>
<script>document.documentElement.classList.add("js")</script>
${["core", ...m.css].map((c) => `<link rel="stylesheet" href="${version(`/assets/css/${c}.css`)}">`).join("\n")}
<script type="application/ld+json">${donnees(m)}</script>
</head>
<body>
<a class="saut" href="#contenu">Aller au contenu</a>
${entete.trim()}
<main id="contenu">
${corps}
</main>
${inclure("{{> pied}}").trim()}
${["core", ...m.js].map((j) => `<script type="module" src="${version(`/assets/js/${j}.js`)}"></script>`).join("\n")}
</body>
</html>
`;
  const sortie = join(racine, m.path.endsWith("/") ? `${m.path}index.html` : m.path);
  mkdirSync(dirname(sortie), { recursive: true });
  writeFileSync(sortie, html);
  pages.push(m);
}

const aujourdhui = new Date().toISOString().slice(0, 10);
writeFileSync(join(racine, "sitemap.xml"), `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${pages.filter((m) => m.sitemap !== false).map((m) => `  <url><loc>${origine}${m.path}</loc><lastmod>${aujourdhui}</lastmod></url>`).join("\n")}
</urlset>
`);
console.log(`${pages.length} pages écrites.`);
