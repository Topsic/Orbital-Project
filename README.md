# Orbital Project

Site web et univers interactif **Orbital Project** : une vitrine spatiale et cartoon (esprit Looney Tunes / arcade) mêlant narration au scroll, vitrine de projets, exploration 3D et coffre.

---

## Aperçu & navigation

Le site s'organise autour de quatre grands espaces accessibles depuis la barre supérieure :

* **01 - Manifeste** : narration au défilement accompagnée d'une main/gant cartoon 3D interactif qui se referme progressivement au fil du scroll.
* **02 - Vitrine** : présentation des jeux et projets sous forme de cartes résumées stylisées.
* **03 - Univers 3D** : exploration spatiale avec passerelle amirale, embarquement dans un mini-vaisseau cartoon, planètes en orbite, verrouillage caméra (`R`) et déplacements (`ZQSD` + `Espace`).
* **04 - Coffre** : espace dédié aux éléments débloqués / bonus / ressources du projet.

---


## Roadmap

### Court terme (Polissage & stabilité)
* [ ] Finaliser les finitions visuelles des cartes projets et de la barre HUD sur mobile et desktop.
* [ ] Vérifier les transitions entre les sections (`Manifeste`, `Vitrine`, `Univers 3D`, `Coffre`) et les états audio/RGPD.

### Moyen terme (Contenu & interactivité)
* [ ] Enrichir les fiches projets dans `js/data/games.js` (descriptions, médias, liens, mécaniques).
* [ ] Ajouter davantage de détails cartoon et d'interactions sur les planètes et la passerelle amirale.
* [ ] Optimiser les performances et les temps de chargement des scènes.

### Long terme (Évolutions)
* [ ] Ajouter de nouveaux mini-jeux / prototypes ou événements interactifs dans l'Univers 3D.
* [ ] Étendre le contenu du **Coffre** avec des éléments interactifs ou déblocables.

---

## Lancer le projet en local

Comme le projet utilise des modules JavaScript (`type="module"`), lance-le via un serveur local plutôt qu'en ouvrant directement le fichier HTML :

```bash
# Avec VS Code : extension "Live Server" (ex. sur http://localhost:5500)
# Ou avec Python dans le dossier du projet :
python -m http.server 5500
