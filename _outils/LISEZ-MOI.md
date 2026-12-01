# Fabrication du site monpotagerenpoche.app

- `node _outils/construire.js ../mon-potager-en-poche` : refait tout le site à partir de l'appli
  (données des plantes et lecture des périodes), et en garde une copie dans `_outils/donnees/`.
- `node _outils/construire.js` (sans rien) : refait le site avec la copie gardée. C'est ce que fait le robot.
- `node _outils/visuels.js ../mon-potager-en-poche /tmp/visuels` : refait les captures de l'appli (puis conversion en WebP dans `img/`).
- Le robot (`.github/workflows/robot.yml`) tourne chaque lundi et le 1er du mois, et peut être lancé à la main
  depuis l'onglet « Actions » du dépôt (« Robot du site » → « Run workflow »).
- `_outils/donnees/etat.json` garde la date de dernière vraie modification de chaque page (pour sitemap.xml).
- Le dossier `_outils` n'est pas publié sur le site (les dossiers qui commencent par « _ » sont ignorés par GitHub Pages).
