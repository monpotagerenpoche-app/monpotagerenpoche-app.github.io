/* Dessins des plantes pour les pages « plantes » du site, tirés de la vraie appli (même dessin que la fiche de l'encyclopédie).
   Usage : node _outils/illustrations.js <dossier du dépôt de l'appli> <dossier de sortie (PNG)>
   puis conversion en WebP dans img/plantes/ (voir LISEZ-MOI.md). */
const path = require('path'), fs = require('fs');
const APP = path.resolve(process.argv[2]); const OUT = path.resolve(process.argv[3]); fs.mkdirSync(OUT, { recursive: true });
const { chromium } = require(path.join(APP, 'node_modules', 'playwright'));
const slug = require('./slug.js');
(async () => {
  const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' }).catch(() => chromium.launch());
  const p = await (await b.newContext({ viewport: { width: 600, height: 500 }, deviceScaleFactor: 2 })).newPage();
  await p.clock.setFixedTime(new Date('2026-07-10T10:00:00+02:00'));  // été : plantes adultes, feuillage et fruits
  await p.goto('file://' + path.join(APP, 'web', 'dist', 'index.html')); await p.waitForTimeout(500);
  const noms = await p.evaluate(() => PLANTES.map(x => x.n));
  for (const n of noms) {
    await p.evaluate((n) => {
      // dessin autonome (avecDefs : les motifs partagés de l'appli sont recopiés dans le dessin)
      let d = document.getElementById('ill'); if (!d) { d = document.createElement('div'); d.id = 'ill'; d.style.cssText = 'position:fixed;left:0;top:0;z-index:99999;display:inline-block;background:transparent'; document.body.appendChild(d); }
      document.documentElement.style.background = 'transparent'; document.body.style.background = 'transparent';
      const r = document.getElementById('racine'); if (r) r.style.visibility = 'hidden';
      d.innerHTML = avecDefs(illustration(PAR_NOM[n], 3, 360, 270));
    }, n);
    const svg = await p.$('#ill');
    await svg.screenshot({ path: path.join(OUT, slug(n) + '.png'), omitBackground: true });
  }
  await b.close();
  console.log(noms.length, 'dessins dans', OUT);
})();
