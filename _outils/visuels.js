/* Visuels du site vitrine, photographiés dans la vraie appli (web/dist/index.html du dépôt de l'appli).
   Usage : node visuels.js <dossier du dépôt de l'appli> <dossier de sortie> */
const path = require('path'), fs = require('fs');
const APP = path.resolve(process.argv[2]); const OUT = path.resolve(process.argv[3]); fs.mkdirSync(OUT, { recursive: true });
const { chromium } = require(path.join(APP, 'node_modules', 'playwright'));
const PAGE = 'file://' + path.join(APP, 'web', 'dist', 'index.html');
const police = (fam, pq, w) => `@font-face{font-family:'${fam}';font-weight:${w};src:url(data:font/woff2;base64,${fs.readFileSync(path.join(APP, 'node_modules', '@fontsource', pq, 'files', `${pq}-latin-${w}-normal.woff2`)).toString('base64')}) format('woff2')}`;
const CSS = [['Fredoka','fredoka',500],['Fredoka','fredoka',600],['Nunito','nunito',400],['Nunito','nunito',600],['Nunito','nunito',700],['Nunito','nunito',800]].map(x => police(...x)).join('');
async function ouvrir(b, date, w = 400, h = 800, dpr = 3) {
  const ctx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: dpr, locale: 'fr-FR', timezoneId: 'Europe/Paris' });
  const p = await ctx.newPage(); await p.clock.setFixedTime(new Date(date));
  await p.route(/fonts\.(googleapis|gstatic)\.com/, r => r.abort());
  await p.goto(PAGE); await p.addStyleTag({ content: CSS }); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(400);
  await p.click('[data-a="commencer"]'); await p.waitForTimeout(300);
  await p.evaluate(() => {
    E.reglages.premium = true; E.dernierePub = Date.now();
    const j = (k, min, max) => { const d = new Date(); d.setDate(d.getDate() + k); return { date: d.toISOString().slice(0, 10), min, max, pluie: 0 }; };
    E.lieu = { nom: 'Versailles', region: 'Île-de-France', lat: 48.8, lon: 2.12 };
    E.meteo = { at: Date.now(), t: 19, mini: 11, maxi: 23, ciel: 'ensoleillé', jours: [j(0, 11, 23), j(1, 12, 24), j(2, 13, 25), j(3, 12, 21)] };
    ecrire();
    const st = document.createElement('style'); st.textContent = '.zoom,.tourne,.consigne,.toast{display:none!important}'; document.head.appendChild(st);
  });
  return p;
}
const onglet = async (p, t) => { await p.evaluate((t) => { UI.feuille = null; UI.onglet = t; rendu(); window.scrollTo(0, 0); }, t); await p.waitForTimeout(300); };
const potager = async (p, o) => { await p.evaluate((o) => { if (o.decor) G.decor = o.decor; UI.feuille = null; UI.onglet = 'potager'; UI.zoom = o.zoom || 1; rendu(); window.scrollTo(0, 0); centrerGrille(); document.querySelectorAll('.saison-pill').forEach(e => e.remove()); }, o); await p.waitForTimeout(400); };
(async () => {
  const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--lang=fr-FR'], env: { ...process.env, LANG: 'fr_FR.UTF-8', LANGUAGE: 'fr' } }).catch(() => chromium.launch());
  // 1. Le potager au fil des saisons (plantes d'exemple de chaque saison, date fixée)
  const dates = { printemps: '2026-04-22T09:00:00+02:00', ete: '2026-07-08T09:00:00+02:00', automne: '2026-10-14T09:00:00+02:00', hiver: '2027-01-14T09:00:00+01:00' };
  for (const [s, d] of Object.entries(dates)) {
    const p = await ouvrir(b, d, 520, 900, 3);
    await potager(p, { decor: 'jardin', zoom: 1.15 });
    await p.locator('.jardin').screenshot({ path: path.join(OUT, `saison-${s}.png`) });
    if (s === 'ete') {
      await potager(p, { decor: 'jardin', zoom: 1.0 });
      await p.locator('.jardin').screenshot({ path: path.join(OUT, `hero-jardin.png`) });
    }
    if (s === 'printemps') {
      await potager(p, { decor: 'balcon', zoom: 1.1 });
      await p.locator('.jardin').screenshot({ path: path.join(OUT, `balcon.png`) });
    }
    await p.context().close();
  }
  // 2. Écrans du téléphone (un jour de juin, comme la fiche Play Store)
  const p = await ouvrir(b, '2026-06-18T08:30:00+02:00', 400, 820, 3);
  await potager(p, { decor: 'jardin', zoom: 1.45 }); await p.screenshot({ path: path.join(OUT, 'ecran-potager.png') });
  await onglet(p, 'accueil'); await p.screenshot({ path: path.join(OUT, 'ecran-accueil.png') });
  await onglet(p, 'encyclo'); await p.click('[data-fiche="Tomate"] >> nth=0'); await p.waitForTimeout(400); await p.screenshot({ path: path.join(OUT, 'ecran-fiche.png') });
  await onglet(p, 'programme'); await p.screenshot({ path: path.join(OUT, 'ecran-programme.png') });
  await potager(p, { decor: 'jardin', zoom: 1 }); await p.click('polygon[data-i="2"][data-j="0"]', { force: true }); await p.waitForTimeout(400); await p.screenshot({ path: path.join(OUT, 'ecran-voisins.png') });
  // logo (symboles de l'appli)
  const defs = (await p.content()).match(/<svg width="0" height="0"[\s\S]*?<\/svg>/)[0];
  fs.writeFileSync(path.join(OUT, 'defs.svg.txt'), defs);
  await b.close(); console.log('ok');
})();
