# juniorensea.fr

Site statique de Junior ENSEA. Aucune dépendance : HTML, CSS et modules JavaScript natifs, assemblés par un petit script Node, hébergés par GitHub Pages.

## Modifier le site

1. Modifier une source dans `src/`. Les pages à la racine et dans les dossiers publics (`index.html`, `prestations/index.html`…) sont générées : toute retouche directe sera écrasée.
2. Construire : `node tools/build.mjs`. Le script écrit aussi `sitemap.xml`.
3. Prévisualiser : `node local-server.mjs`, puis ouvrir http://127.0.0.1:8090/.
4. Valider dans Git les sources **et** les pages générées.

| Dossier | Contenu |
| --- | --- |
| `src/pages/` | Une source par page |
| `src/partials/` | En-tête, pied de page, formulaire, sections de l'accueil. Insertion avec `{{> nom}}` |
| `assets/css/core.css` | Couleurs, typographie, boutons, thèmes, en-tête, pied de page |
| `assets/css/`, `assets/js/` | Un module par section ou par famille de pages |
| `tools/build.mjs` | Assemblage |

## En-tête d'une page

Chaque fichier de `src/pages/` commence par un commentaire JSON :

```html
<!--{"path":"/ma-page/","title":"Titre | Junior ENSEA","description":"Résumé pour les moteurs de recherche.","theme":"papier","css":["pages"],"js":["pages"],"nav":"Ma page"}-->
```

| Clé | Rôle |
| --- | --- |
| `path` | Adresse publique, barre finale comprise |
| `title`, `description` | Balises de référencement et de partage |
| `theme` | Fond de l'en-tête : `papier` (défaut), `jaune` ou `blanc`. Prendre celui de la première section |
| `css`, `js` | Modules à charger en plus de `core` |
| `nav`, `parents` | Fil d'Ariane des données structurées |
| `service` | `true` pour une page d'expertise |
| `sitemap` | `false` pour exclure la page du plan et de l'indexation |

Une nouvelle page s'ajoute aussi à la main dans `src/pages/plan-du-site.html`.

## Code couleur

Il vient de l'oscilloscope et il porte du sens.

- **Jaune, voie 1** : ce que le visiteur apporte. Son dessin, ses réglages, ses champs.
- **Cyan, bleu, violet, voies 2 à 4** : ce que l'équipe rend. Le dégradé des trois est réservé au résultat final.
- **Encre indigo** pour le texte et les fonds sombres, **papier froid** pour le fond courant.

Les valeurs sont dans `:root`, au début de `assets/css/core.css`.

## Textes

Junior ENSEA est une association étudiante. Ne pas écrire « Junior-Entreprise », marque déposée. Ne publier que des chiffres, clients et partenaires vérifiables. Un changement de présidence se répercute dans `src/pages/notre-equipe.html` et `src/pages/mentions-legales.html`.

## Polices

Elles sont dans `assets/fonts/`, toutes sous licence SIL Open Font License 1.1.

| Police | Usage |
| --- | --- |
| Anybody | Titres |
| Familjen Grotesk | Texte courant |
| Sligoil, Ariel Martín Pérez (Velvetyne) | Valeurs mesurées ou calculées |
