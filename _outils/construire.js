/* Fabrique le site vitrine monpotagerenpoche.app à partir des données de l'appli.
   Usage : node _outils/construire.js <dossier du dépôt de l'appli>
   - Les pages « Que planter en … » et « Bons et mauvais voisins » sont tirées de web/data/plantes.json,
     avec la même lecture des périodes que l'appli (fonction moisDe de web/src/template.html).
   - Les pages confidentialite.html et conditions.html gardent leur texte : seul l'habillage change. */
const fs = require('fs'), path = require('path');
const APP = process.argv[2] ? path.resolve(process.argv[2]) : null;  // sans argument : copie des données gardée dans _outils/donnees (utilisée par le robot)
const SITE = path.resolve(__dirname, '..');
const URL_SITE = 'https://monpotagerenpoche.app';
const PLAY = 'https://play.google.com/store/apps/details?id=fr.monpotagerenpoche.app&hl=fr&referrer=utm_source%3Dsite';
const MAIL = 'monpotagerenpoche.app@gmail.com';
const crypto = require('crypto');
const AUJ = new Date(new Date().toLocaleString('en-US', { timeZone: 'Europe/Paris' }));  // date du jour à Paris
const MAJ = AUJ.getFullYear() + '-' + String(AUJ.getMonth() + 1).padStart(2, '0') + '-' + String(AUJ.getDate()).padStart(2, '0');
const MOIS_AUJ = AUJ.getMonth() + 1;
const ETAT_F = path.join(__dirname, 'donnees', 'etat.json');
let ETAT = {}; try { ETAT = JSON.parse(fs.readFileSync(ETAT_F, 'utf8')); } catch (e) {}
const CHANGEES = [];
/* Coordonnées de l'éditeur pour les mentions légales (laisser vide pour ne pas les afficher) */
const ADRESSE = '26 rue la Beurron, 78790 Arnouville-lès-Mantes';
const TELEPHONE = '06 76 98 27 19';

/* ---------- Données de l'appli ---------- */
const DONNEES = path.join(__dirname, 'donnees'); fs.mkdirSync(DONNEES, { recursive: true });
if (APP) {  // on reprend les données de l'appli et on en garde une copie pour le robot
  const tpl = fs.readFileSync(path.join(APP, 'web', 'src', 'template.html'), 'utf8');
  const extrait = (debut, fin) => { const i = tpl.indexOf(debut); if (i < 0) throw new Error('Introuvable dans l\'appli : ' + debut); return tpl.slice(i, tpl.indexOf(fin, i) + fin.length); };
  const code = ['/* Extraits de web/src/template.html (appli Mon Potager en poche) : lecture des périodes, comme dans l\'appli. */',
    extrait('const JETONS', ']];').replace('const JETONS', 'var JETONS'),
    extrait('function moisDe(txt){', '\n  return s;\n}'),
    extrait('function jourDebut(txt, m){', '\n  return 1;\n}'),
    extrait('const COURANTES = [', '];').replace('const COURANTES', 'var COURANTES')].join('\n');
  fs.writeFileSync(path.join(DONNEES, 'appli-extraits.js'), code + '\n');
  fs.copyFileSync(path.join(APP, 'web', 'data', 'plantes.json'), path.join(DONNEES, 'plantes.json'));
  fs.copyFileSync(path.join(APP, 'web', 'data', 'infos.json'), path.join(DONNEES, 'infos.json'));  // « Bon à savoir » (histoire, bienfaits, idées recettes), vérifiés et sourcés
}
const E = undefined; // lecture « climat moyen » (Centre et Ouest), comme l'appli sans région choisie
eval(fs.readFileSync(path.join(DONNEES, 'appli-extraits.js'), 'utf8'));
const brut = JSON.parse(fs.readFileSync(path.join(DONNEES, 'plantes.json'), 'utf8'));
const PLANTES = brut.rows.map(r => Object.fromEntries(brut.cols.map((c, i) => [c, r[i]])));
const rang = p => { const i = COURANTES.indexOf(p.Nom); return i < 0 ? 999 : i; };
PLANTES.forEach((p, i) => p._ordre = i);
const triCourantes = (a, b) => rang(a) - rang(b) || a._ordre - b._ordre;
const NB = PLANTES.length;
const slug = require('./slug.js');
let INFOS = {}; try { INFOS = JSON.parse(fs.readFileSync(path.join(DONNEES, 'infos.json'), 'utf8')); } catch (e) {}
const PAR_NOM_MIN = new Map(PLANTES.map(p => [p.Nom.toLowerCase(), p]));
const lienPlante = p => `/plantes/${slug(p.Nom)}/`;
// nom de plante avec lien vers sa page (le nom affiché reste tel quel)
const nomLie = (n, cls = '') => { const p = PAR_NOM_MIN.get(String(n).trim().toLowerCase()); return p ? `<a${cls ? ` class="${cls}"` : ''} href="${lienPlante(p)}">${esc(n)}</a>` : esc(n); };
// liste « Basilic, œillet d'Inde, carotte » : chaque nom connu de l'encyclopédie devient un lien
const listeLiee = txt => String(txt).split(/,\s*/).map(x => nomLie(x)).join(', ');
const parCat = c => PLANTES.filter(p => p['Catégorie'] === c).length;
const CATS = [['Légume', 'Légumes'], ['Aromate', 'Aromates'], ['Fleur', 'Fleurs'], ['Petit fruit', 'Petits fruits'], ['Arbre fruitier', 'Arbres fruitiers']];
const MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
const slugMois = m => 'que-planter-en-' + MOIS[m - 1].normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const deMois = m => (/^[aeiou]/.test(MOIS[m - 1]) ? "d'" : 'de ') + MOIS[m - 1];
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const ok = v => v && v !== '—';

/* ---------- Habillage commun ---------- */
const ICO_DL = '<svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v12m0 0l-5-5m5 5l5-5M5 21h14" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const btnPlay = (cls = '', txt = 'Télécharger sur Google Play') => `<a class="btn ${cls}" href="${PLAY}" rel="noopener">${ICO_DL}${txt}</a>`;
const entete = actif => `<header class="entete"><div class="cadre">
<a class="marque" href="/" aria-label="Mon Potager en poche, accueil"><img src="/img/logo.webp" width="42" height="42" alt="">Mon Potager en poche</a>
<nav class="nav" aria-label="Menu principal">
<a href="/#fonctions"${actif === 'fonctions' ? ' class="actif"' : ''}>L'appli</a>
<a href="/#saisons">Les saisons</a>
<a href="/conseils/"${actif === 'conseils' ? ' class="actif"' : ''}>Conseils</a>
<a href="/plantes/"${actif === 'plantes' ? ' class="actif"' : ''}>Plantes</a>
<a href="/#questions">Questions</a>
${btnPlay('petit', 'Télécharger')}
</nav></div></header>`;
const pied = () => `<footer class="pied"><div class="cadre">
<div><a class="marque" href="/"><img src="/img/logo.webp" width="42" height="42" alt="">Mon Potager en poche</a>
<p>Le potager en relief, dans votre poche. Une appli Android pour dessiner son potager, suivre chaque plante et faire les bons gestes au bon moment.</p>
<p>Une question ? <a href="mailto:${MAIL}">${MAIL}</a></p></div>
<div><h3>Conseils</h3><ul>
<li><a data-ce-mois href="/conseils/${slugMois(MOIS_AUJ)}/">Que planter en ${MOIS[MOIS_AUJ - 1]}</a></li>
<li><a href="/conseils/au-potager-cette-semaine/">Au potager cette semaine</a></li>
<li><a href="/conseils/bons-et-mauvais-voisins/">Bons et mauvais voisins</a></li>
<li><a href="/conseils/">Tous les conseils</a></li>
<li><a href="/plantes/">Les ${NB} fiches de plantes</a></li></ul></div>
<div><h3>Informations</h3><ul>
<li><a href="${PLAY}" rel="noopener">L'appli sur Google Play</a></li>
<li><a href="/mentions-legales.html">Mentions légales</a></li>
<li><a href="/confidentialite.html">Politique de confidentialité</a></li>
<li><a href="/conditions.html">Conditions d'utilisation</a></li></ul></div>
<p class="bas">© ${new Date().getFullYear()} Mon Potager en poche · Google Play est une marque de Google LLC. · Ce site n'utilise ni cookie ni outil de mesure d'audience.</p>
</div></footer>`;
const SCRIPT = `<script>
(function(){var h=document.querySelector('.entete');function s(){h.classList.toggle('ombre',scrollY>8)}addEventListener('scroll',s,{passive:true});s();
if('IntersectionObserver' in window){var io=new IntersectionObserver(function(e){e.forEach(function(x){if(x.isIntersecting){x.target.classList.add('vu');io.unobserve(x.target)}})},{rootMargin:'0px 0px -8% 0px'});document.querySelectorAll('.apparait').forEach(function(el){io.observe(el)})}else{document.querySelectorAll('.apparait').forEach(function(el){el.classList.add('vu')})}
var m=new Date().getMonth();document.querySelectorAll('[data-mois]').forEach(function(a){if(+a.getAttribute('data-mois')===m+1)a.classList.add('maintenant')});
var N=['janvier','février','mars','avril','mai','juin','juillet','août','septembre','octobre','novembre','décembre'],S=['janvier','fevrier','mars','avril','mai','juin','juillet','aout','septembre','octobre','novembre','decembre'];document.querySelectorAll('[data-ce-mois]').forEach(function(c){c.href='/conseils/que-planter-en-'+S[m]+'/';c.textContent='Que planter en '+N[m]})
})();
</script>`;
function page({ chemin, titre, description, actif, corps, jsonld = [], image = '/img/partage.png', typeOg = 'website' }) {
  const url = URL_SITE + chemin;
  return `<!doctype html>
<html lang="fr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(titre)}</title>
<meta name="description" content="${esc(description)}">
<link rel="canonical" href="${url}">
<meta name="theme-color" content="#2F6B3A">
<meta property="og:type" content="${typeOg}">
<meta property="og:site_name" content="Mon Potager en poche">
<meta property="og:locale" content="fr_FR">
<meta property="og:title" content="${esc(titre)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${URL_SITE}${image}">
<meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<meta name="google-play-app" content="app-id=fr.monpotagerenpoche.app">
<link rel="icon" href="/img/icone-32.png" sizes="32x32" type="image/png">
<link rel="icon" href="/img/icone-192.png" sizes="192x192" type="image/png">
<link rel="apple-touch-icon" href="/img/icone-180.png">
<link rel="preload" href="/polices/fredoka-600.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="/polices/nunito-400.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/site.css?v=${VCSS}">
${jsonld.map(j => `<script type="application/ld+json">${JSON.stringify(j)}</script>`).join('\n')}
</head>
<body>
<a class="sr" href="#contenu">Aller au contenu</a>
${entete(actif)}
<main id="contenu">
${corps}
</main>
${pied()}
${SCRIPT}
</body>
</html>
`;
}
/* Chaque page garde sa date de dernière modification réelle (pour le plan du site et pour Google) :
   elle ne change que si le contenu de la page change. */
const ecrire = (rel, txt) => {
  const h = crypto.createHash('md5').update(txt).digest('hex');
  const avant = ETAT[rel];
  const lastmod = avant && avant.h === h ? avant.d : MAJ;
  if (!avant || avant.h !== h) CHANGEES.push(rel);
  ETAT[rel] = { h, d: lastmod };
  const f = path.join(SITE, rel); fs.mkdirSync(path.dirname(f), { recursive: true });
  fs.writeFileSync(f, txt.replace(/__MODIF__/g, lastmod).replace(/__MODIF_FR__/g, new Date(lastmod + 'T12:00:00').toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' }).replace(/^1 /, '1er ')));
  PAGES.push(rel);
};
const PAGES = [];
const VCSS = crypto.createHash('md5').update(fs.readFileSync(path.join(SITE, 'site.css'))).digest('hex').slice(0, 8);
const ORGA = { '@type': 'Organization', '@id': URL_SITE + '/#editeur', name: 'Mon Potager en poche', url: URL_SITE + '/', logo: URL_SITE + '/img/icone-512.png', email: MAIL };
const fil = items => ({ '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: items.map(([n, u], i) => ({ '@type': 'ListItem', position: i + 1, name: n, item: URL_SITE + u })) });
const filHtml = items => `<nav class="fil" aria-label="Fil d'Ariane">${items.map(([n, u], i) => i < items.length - 1 ? `<a href="${u}">${esc(n)}</a><span>›</span>` : `<span aria-current="page">${esc(n)}</span>`).join('')}</nav>`;
const encartAppli = (titre, texte) => `<aside class="encart-appli apparait"><img src="/img/logo.webp" width="70" height="70" alt=""><div><b>${titre}</b><span>${texte}</span></div>${btnPlay('blanc', 'Télécharger')}</aside>`;

/* ---------- FAQ (texte réutilisé dans les données structurées) ---------- */
const FAQ = [
  ['Qu\'est-ce que Mon Potager en poche ?', `Mon Potager en poche est une application Android pour organiser son potager. On dessine son potager en relief, case par case, on y place ses légumes, aromates, fleurs et arbres fruitiers, puis l'appli indique chaque matin ce qu'il y a à faire : arroser, récolter, entretenir ou protéger. Son encyclopédie explique ${NB} plantes simplement.`],
  ['L\'appli est-elle gratuite ?', 'Oui. Mon Potager en poche se télécharge gratuitement sur Google Play. La version gratuite affiche des publicités, au plus une toutes les 10 minutes. L\'option Premium, un achat unique sans abonnement, retire toutes les publicités et ajoute des fonctions : plusieurs potagers, potager sur mesure, carnet de récoltes, bilan de fin de saison et mémoire des cases pour la rotation des cultures.'],
  ['Mon Potager en poche existe-t-elle sur iPhone ?', 'Pas pour l\'instant : l\'appli est disponible uniquement sur Android, sur Google Play.'],
  ['Faut-il créer un compte ?', 'Non. L\'appli fonctionne sans compte et sans inscription. Votre potager, vos plantes et vos récoltes restent sur votre téléphone : ils ne sont envoyés sur aucun serveur.'],
  ['Est-ce que ça marche pour un potager sur un balcon ?', 'Oui. Au premier lancement, vous choisissez un potager au jardin ou sur un balcon, et sa taille. Sur un balcon, l\'arrosage suit le rythme de chaque plante ; au jardin, il tient compte de la chaleur et de la pluie annoncée.'],
  ['Les dates sont-elles adaptées à ma région ?', 'Oui. Les dates de semis, de plantation et de récolte s\'adaptent à votre région : Nord et Est, Centre et Ouest, Sud ou Montagne. En choisissant votre commune, vous obtenez aussi la météo locale et des alertes en cas de gelée ou de forte chaleur. L\'appli est disponible en France, en Belgique et en Suisse.'],
  ['L\'appli fonctionne-t-elle sans Internet ?', 'Oui, tout fonctionne sans connexion, sauf la météo.'],
  ['Comment garder mon potager si je change de téléphone ?', 'Une sauvegarde gratuite est prévue dans les réglages : vous la rangez où vous voulez (Google Drive, e-mail…), puis vous la rouvrez sur le nouveau téléphone.'],
];

/* ---------- Accueil ---------- */
function accueil() {
  const fonctions = [
    ['ecran-potager', '🌱', 'Votre potager en relief, case par case', 'Placez vos plantes dans une grille en relief où 1 case représente 50 × 50 cm. Chaque plante grandit sous vos yeux, de la graine à la récolte.', ['Plantez tout un rang d\'un seul glissement de doigt', 'Zoomez avec deux doigts et faites tourner le potager', 'Réservez une case pour une plantation prévue']],
    ['ecran-accueil', '☀️', 'Chaque matin, l\'essentiel', 'L\'accueil vous dit quoi arroser, récolter, entretenir ou protéger aujourd\'hui, sans vous noyer sous les tâches.', ['Un rappel à l\'heure de votre choix', 'Alertes en cas de gelée ou de forte chaleur', 'La météo de votre commune et des jours à venir']],
    ['ecran-fiche', '📖', `${NB} plantes expliquées simplement`, 'Légumes, aromates, fleurs, petits fruits et arbres fruitiers : tout ce qu\'il faut savoir, sans jargon.', ['Calendrier, place à prévoir, arrosage et sol', 'Bons et mauvais voisins, ennemis, bouturage', 'Astuces pour gagner du temps, histoire et idées recettes']],
    ['ecran-programme', '📅', 'Le bon moment pour chaque chose', 'Le programme du mois réunit ce qu\'il faut faire pour vos plantes et ce que vous pourriez semer, planter, récolter ou bouturer.', ['Des dates adaptées à votre région', 'Des semis échelonnés pour récolter sans interruption', 'La lune et le conseil des anciens, à titre d\'information']],
    ['ecran-voisins', '🤝', 'Bons voisins, mauvais voisins', 'L\'appli vous prévient quand deux plantes qui s\'entendent mal sont côte à côte, pour un potager plus sain.', ['Alerte dès que vous placez une plante', 'Conseils de rotation des cultures (Premium)', 'Des plantations prévues qui apparaissent en transparence']],
  ];
  const corps = `
<section class="heros" aria-labelledby="titre-heros"><div class="cadre">
<div>
<span class="etiquette">Appli Android · Gratuite</span>
<h1 id="titre-heros">Mon Potager en poche<span class="sous">Le potager en relief, dans votre poche</span></h1>
<p class="chapeau">Dessinez votre potager case par case, suivez chaque plante de la graine à la récolte, et sachez chaque matin ce qu'il y a à faire. ${NB} légumes, aromates, fleurs et fruitiers expliqués simplement.</p>
${btnPlay('blanc grand')}
<ul class="points"><li>Sans compte</li><li>Balcon ou jardin</li><li>Dates selon votre région</li></ul>
</div>
<div class="scene">
<img class="jardin" src="/img/jardin.webp" width="1100" height="969" alt="Un potager en relief dans l'appli Mon Potager en poche : tomates, courgette, laitues, fraisiers et tournesol, avec la cabane et le jardin autour" fetchpriority="high">
<div class="tel"><img src="/img/ecran-accueil.webp" width="600" height="1230" alt="Écran d'accueil de l'appli : météo du jardin et tâches du jour"></div>
</div>
</div>
<svg class="vague" viewBox="0 0 1440 70" preserveAspectRatio="none" aria-hidden="true"><path d="M0 40c240 30 480 30 720 0s480-30 720 0v30H0z" fill="currentColor"/></svg>
</section>

<div class="cadre"><div class="chiffres">
<div class="chiffre"><b>${NB}</b><span>plantes expliquées</span></div>
<div class="chiffre"><b>4</b><span>régions de climat</span></div>
<div class="chiffre"><b>0</b><span>compte à créer</span></div>
<div class="chiffre"><b>100 %</b><span>sur votre téléphone</span></div>
</div></div>

<section id="fonctions" aria-labelledby="titre-fonctions"><div class="cadre">
<div class="titre-section"><span class="surtitre">L'appli</span><h2 id="titre-fonctions">Tout votre potager, au même endroit</h2><p>Pensée pour les jardiniers débutants comme pour ceux qui ont déjà la main verte.</p></div>
${fonctions.map(([img, ico, t, p, li]) => `<div class="fonction apparait">
<div class="visuel"><div class="tel"><img src="/img/${img}.webp" width="600" height="1230" loading="lazy" alt="Capture de l'appli : ${esc(t.toLowerCase())}"></div></div>
<div><span class="pastille" aria-hidden="true">${ico}</span><h3>${t}</h3><p>${p}</p><ul>${li.map(x => `<li>${x}</li>`).join('')}</ul></div>
</div>`).join('\n')}
</div></section>

<section id="saisons" class="fond-creme" aria-labelledby="titre-saisons"><div class="cadre">
<div class="titre-section"><span class="surtitre">Au fil de l'année</span><h2 id="titre-saisons">Un potager qui vit avec les saisons</h2><p>Le décor change avec les saisons, des fleurs du printemps à la neige de l'hiver, et l'appli vous accompagne toute l'année.</p></div>
<div class="saisons">
${[['printemps', 'Printemps'], ['ete', 'Été'], ['automne', 'Automne'], ['hiver', 'Hiver']].map(([s, n]) => `<figure class="saison apparait"><img src="/img/saison-${s}.webp" width="760" height="742" loading="lazy" alt="Le potager de l'appli en ${n.toLowerCase()}"><figcaption>${n}</figcaption></figure>`).join('\n')}
</div>
<div class="duo">
<figure class="apparait"><img src="/img/jardin.webp" width="1100" height="969" loading="lazy" alt="Grand potager au jardin dans l'appli"><figcaption><b>Au jardin</b><span>Un grand potager avec sa cabane, ses allées et ses arbres. L'arrosage tient compte de la chaleur et de la pluie annoncée.</span></figcaption></figure>
<figure class="apparait"><img src="/img/balcon.webp" width="900" height="843" loading="lazy" alt="Petit potager sur un balcon dans l'appli"><figcaption><b>Sur un balcon</b><span>Un petit potager en ville, avec ses jardinières. L'arrosage suit le rythme de chaque plante.</span></figcaption></figure>
</div>
</div></section>

<section id="offres" aria-labelledby="titre-offres"><div class="cadre">
<div class="titre-section"><span class="surtitre">Gratuite, pour de vrai</span><h2 id="titre-offres">Gratuite, avec un Premium sans abonnement</h2><p>Tout l'essentiel est gratuit. Premium s'achète une seule fois, sur Google Play.</p></div>
<div class="offres">
<div class="offre apparait"><h3>Gratuit</h3><p class="prix">0 € · avec publicités (au plus une toutes les 10 minutes)</p><ul>
<li>Potager en relief, au jardin ou sur un balcon</li><li>Tâches du jour, rappels et alertes météo</li><li>${NB} fiches de plantes</li><li>Programme du mois selon votre région</li><li>Bons et mauvais voisins, plantations prévues</li><li>Sauvegarde gratuite pour changer de téléphone</li></ul></div>
<div class="offre premium apparait"><span class="ruban">ACHAT UNIQUE</span><h3>Premium</h3><p class="prix">Sans abonnement · tout le gratuit, et en plus :</p><ul>
<li>Plus aucune publicité</li><li>Potager sur mesure, jusqu'à 40 × 40 cases, et parcelle de forme libre</li><li>Plusieurs potagers (jardin, balcon, carré de légumes…)</li><li>Carnet de récoltes : poids et estimation de l'argent économisé</li><li>Bilan de fin de saison et idées pour la suivante</li><li>Mémoire des cases et conseils de rotation des cultures</li></ul></div>
</div>
</div></section>

<section class="fond-creme" aria-labelledby="titre-confiance"><div class="cadre">
<div class="titre-section"><span class="surtitre">Simple et respectueuse</span><h2 id="titre-confiance">Votre potager reste chez vous</h2></div>
<div class="confiance">
<div class="carte apparait"><h3>🔒 Sans compte</h3><p>Pas d'inscription, pas de mot de passe. Vous ouvrez l'appli et vous commencez.</p></div>
<div class="carte apparait"><h3>📱 Sur votre téléphone</h3><p>Votre potager, vos plantes et vos récoltes ne partent sur aucun serveur.</p></div>
<div class="carte apparait"><h3>📶 Même sans réseau</h3><p>Tout fonctionne sans connexion, sauf la météo. Idéal au fond du jardin.</p></div>
</div>
</div></section>

<section aria-labelledby="titre-mois"><div class="cadre">
<div class="bandeau-mois apparait">
<div><span class="surtitre">Conseils du jardinier</span><h2 id="titre-mois">Que planter ce mois-ci ?</h2><p class="muted" style="font-size:17px">Pour chaque mois, ce qu'on peut semer, planter et récolter au potager, tiré de l'encyclopédie de l'appli.</p>
<a class="btn" data-ce-mois href="/conseils/${slugMois(MOIS_AUJ)}/">Que planter en ${MOIS[MOIS_AUJ - 1]}</a></div>
<div class="liste-mois"><a href="/conseils/au-potager-cette-semaine/">Cette semaine</a>${MOIS.map((m, i) => `<a href="/conseils/${slugMois(i + 1)}/" data-mois="${i + 1}" data-nom="${m}">${m[0].toUpperCase() + m.slice(1)}</a>`).join('')}<a href="/conseils/bons-et-mauvais-voisins/">Bons et mauvais voisins</a></div>
</div>
</div></section>

<section id="questions" class="fond-creme" aria-labelledby="titre-faq"><div class="cadre">
<div class="titre-section"><span class="surtitre">Questions fréquentes</span><h2 id="titre-faq">Vous vous demandez peut-être…</h2></div>
<div class="faq">${FAQ.map(([q, r], i) => `<details${i === 0 ? ' open' : ''}><summary>${q}</summary><div><p>${r}</p></div></details>`).join('\n')}</div>
</div></section>

<section aria-labelledby="titre-appel"><div class="cadre">
<div class="appel apparait"><img class="icone" src="/img/icone-192.png" width="84" height="84" alt="Icône de l'appli Mon Potager en poche">
<h2 id="titre-appel">Votre potager vous attend</h2><p>Gratuite, sans compte, en français. Installez Mon Potager en poche et dessinez votre premier potager en quelques minutes.</p>${btnPlay('blanc grand')}</div>
</div></section>`;
  const jsonld = [
    { '@context': 'https://schema.org', '@graph': [
      ORGA,
      { '@type': 'WebSite', '@id': URL_SITE + '/#site', name: 'Mon Potager en poche', url: URL_SITE + '/', inLanguage: 'fr-FR', publisher: { '@id': URL_SITE + '/#editeur' } },
      { '@type': 'MobileApplication', '@id': URL_SITE + '/#appli', name: 'Mon Potager en poche', alternateName: 'Mon Potager en poche – potager en relief',
        description: `Application Android pour dessiner son potager en relief case par case, suivre chaque plante de la graine à la récolte et savoir chaque matin quoi arroser, récolter ou entretenir. ${NB} légumes, aromates, fleurs et fruitiers expliqués.`,
        operatingSystem: 'Android', applicationCategory: 'HomeApplication', inLanguage: 'fr', url: URL_SITE + '/', downloadUrl: 'https://play.google.com/store/apps/details?id=fr.monpotagerenpoche.app',
        installUrl: 'https://play.google.com/store/apps/details?id=fr.monpotagerenpoche.app', image: URL_SITE + '/img/icone-512.png',
        screenshot: ['ecran-potager', 'ecran-accueil', 'ecran-fiche', 'ecran-programme'].map(x => `${URL_SITE}/img/${x}.webp`),
        countriesSupported: 'FR, BE, CH', isAccessibleForFree: true, offers: { '@type': 'Offer', price: '0', priceCurrency: 'EUR' }, publisher: { '@id': URL_SITE + '/#editeur' } },
      { '@type': 'FAQPage', mainEntity: FAQ.map(([q, r]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: r } })) },
    ] }];
  ecrire('index.html', page({ chemin: '/', actif: 'fonctions', titre: 'Mon Potager en poche – l\'appli potager en relief (Android)', description: `Mon Potager en poche : l'appli Android gratuite pour dessiner son potager en relief, suivre chaque plante et savoir quoi faire chaque jour. ${NB} plantes expliquées.`, corps, jsonld }));
}

/* ---------- Conseils : que planter en … ---------- */
const RUBRIQUES = [
  ["Semis à l'abri", 'abri', '🏠', 'À semer à l\'abri', 'En godets ou en caissette, au chaud près d\'une fenêtre ou sous serre, pour prendre de l\'avance.', true],
  ['Semis en place', 'place', '🌱', 'À semer en pleine terre', 'Directement au potager ou dans la jardinière, là où la plante va pousser.', true],
  ['Plantation', 'plantation', '🪴', 'À planter', 'Plants, bulbes, griffes ou arbres à mettre en terre ce mois-ci.', true],
  ['Récolte', 'recolte', '🧺', 'À récolter', 'Ce que le potager peut donner ce mois-ci.', false],
];
function carte(p, champ, detail) {
  const infos = [p['Exposition'], p['Difficulté'] === 'Facile' ? 'facile' : p['Difficulté'] === 'Moyen' ? 'difficulté moyenne' : 'délicat'].filter(ok).join(' · ');
  return `<article class="plante"><h3>${nomLie(p.Nom)}</h3><div class="periode">${esc(champ)} : ${esc(p[champ])}</div><p class="infos">${esc(infos)}</p>${detail && ok(p.Astuce) ? `<p class="astuce">💡 ${esc(p.Astuce)}</p>` : ''}</article>`;
}
function mois(m) {
  const nomM = MOIS[m - 1], Nom = nomM[0].toUpperCase() + nomM.slice(1);
  const blocs = RUBRIQUES.map(([champ, id, ico, titre, intro, detail]) => {
    const liste = PLANTES.filter(p => moisDe(p[champ]).has(m)).sort(triCourantes);
    return { champ, id, ico, titre, intro, detail, liste };
  });
  const nbSemPlant = new Set(blocs.slice(0, 3).flatMap(b => b.liste.map(p => p.Nom))).size;
  const nbRec = blocs[3].liste.length;
  const exemples = blocs.slice(0, 3).flatMap(b => b.liste).filter((p, i, a) => a.findIndex(x => x.Nom === p.Nom) === i && p['Catégorie'] === 'Légume').slice(0, 4).map(p => p.Nom.toLowerCase());
  const chap = `En ${nomM}, ${nbSemPlant} plantes de l'encyclopédie Mon Potager en poche peuvent être semées ou plantées${exemples.length ? ` (par exemple ${exemples.join(', ')})` : ''}, et ${nbRec} peuvent être récoltées. Voici la liste complète, des plus courantes aux plus rares.`;
  const blocHtml = b => {
    if (!b.liste.length) return '';
    const groupes = CATS.map(([c, cs]) => [cs, b.liste.filter(p => p['Catégorie'] === c)]).filter(g => g[1].length);
    const contenu = b.id === 'recolte'
      ? groupes.map(([cs, l]) => `<h3 class="cat">${cs} <small class="muted">(${l.length})</small></h3><div class="puces">${l.map(p => `<span>${nomLie(p.Nom)} <small>· ${esc(p[b.champ])}</small></span>`).join('')}</div>`).join('')
      : groupes.map(([cs, l]) => `<h3 class="cat">${cs} <small class="muted">(${l.length})</small></h3><div class="grille">${l.map(p => carte(p, b.champ, b.detail && (p['Catégorie'] === 'Légume' || p['Catégorie'] === 'Aromate'))).join('')}</div>`).join('');
    return `<section class="rubrique" id="${b.id}" aria-labelledby="t-${b.id}"><h2 id="t-${b.id}"><span class="ico" aria-hidden="true">${b.ico}</span>${b.titre} en ${nomM}</h2><p>${b.intro}</p>${contenu}</section>`;
  };
  const prec = ((m + 10) % 12) + 1, suiv = (m % 12) + 1;
  const chemin = `/conseils/${slugMois(m)}/`;
  const ariane = [['Accueil', '/'], ['Conseils', '/conseils/'], [`Que planter en ${nomM}`, chemin]];
  const titre = `Que semer et planter en ${nomM} au potager ?`;
  const corps = `<div class="cadre">
${filHtml(ariane)}
<header class="page-titre"><span class="surtitre">Calendrier du potager</span><h1>Que semer et planter en ${nomM} au potager ?</h1><p class="chapeau">${chap}</p>
<div class="resume">${blocs.filter(b => b.liste.length).map(b => `<a href="#${b.id}">${b.ico} ${b.titre} <b>${b.liste.length}</b></a>`).join('')}</div></header>
<div class="encadre"><b>Selon votre région.</b> Ces périodes valent pour un climat moyen (Centre et Ouest de la France). Au printemps, comptez environ 15 jours de retard dans le Nord et l'Est, près d'un mois en montagne, et environ 15 jours d'avance dans le Sud ; à l'automne, c'est l'inverse. L'appli fait ce calcul pour vous selon la région choisie.</div>
${blocs.map(blocHtml).join('\n')}
${encartAppli('Tout ça, dans votre poche', `L'appli vous rappelle le bon moment pour semer, planter et récolter, selon votre région et ce que vous avez déjà dans votre potager.`)}
<nav class="mois-nav" aria-label="Autres mois"><a class="btn ligne" href="/conseils/${slugMois(prec)}/">← Que planter en ${MOIS[prec - 1]}</a><a class="btn ligne" href="/conseils/${slugMois(suiv)}/">Que planter en ${MOIS[suiv - 1]} →</a></nav>
<p class="muted" style="margin-top:28px">Source : encyclopédie de l'appli Mon Potager en poche (${NB} fiches), page mise à jour le __MODIF_FR__. Dates données à titre indicatif : le climat, le sol, l'exposition et les variétés les font varier.</p>
</div>`;
  ecrire(`conseils/${slugMois(m)}/index.html`, page({ chemin, actif: 'conseils', titre, description: `En ${nomM}, que semer à l'abri, semer en pleine terre, planter et récolter au potager ? La liste complète des légumes, aromates, fleurs et fruitiers ${deMois(m)}.`, corps, typeOg: 'article',
    jsonld: [fil(ariane), { '@context': 'https://schema.org', '@type': 'Article', headline: titre, inLanguage: 'fr-FR', dateModified: '__MODIF__', author: { '@id': URL_SITE + '/#editeur' }, publisher: ORGA, mainEntityOfPage: URL_SITE + chemin, image: URL_SITE + '/img/partage.png' }] }));
  return { m, nomM, nbSemPlant, nbRec };
}

/* ---------- Conseils : bons et mauvais voisins ---------- */
function voisins() {
  const liste = PLANTES.filter(p => ['Légume', 'Aromate'].includes(p['Catégorie']) && (ok(p['Bons voisins']) || ok(p['Mauvais voisins']))).sort(triCourantes);
  const chemin = '/conseils/bons-et-mauvais-voisins/';
  const ariane = [['Accueil', '/'], ['Conseils', '/conseils/'], ['Bons et mauvais voisins', chemin]];
  const ligne = p => `<tr><td>${nomLie(p.Nom)}</td><td class="bon" data-l="Bons voisins">${ok(p['Bons voisins']) ? esc(p['Bons voisins']) : '—'}</td><td class="mauvais" data-l="Mauvais voisins">${ok(p['Mauvais voisins']) ? esc(p['Mauvais voisins']) : '—'}</td></tr>`;
  const table = (cs, l) => `<h2>${cs}</h2><div class="defile"><table class="table-voisins"><thead><tr><th scope="col">Plante</th><th scope="col">Bons voisins</th><th scope="col">Mauvais voisins</th></tr></thead><tbody>${l.map(ligne).join('')}</tbody></table></div>`;
  const corps = `<div class="cadre etroit texte">
${filHtml(ariane)}
<header class="page-titre"><span class="surtitre">Associations de cultures</span><h1>Bons et mauvais voisins au potager</h1>
<p class="chapeau">Certaines plantes s'entraident quand on les cultive côte à côte, d'autres se gênent. Voici les associations de ${liste.length} légumes et aromates, tirées de l'encyclopédie de l'appli Mon Potager en poche.</p></header>
<div class="encadre"><b>Comment lire ce tableau ?</b> Les <span style="color:var(--vert);font-weight:800">bons voisins</span> peuvent être plantés à côté sans souci. Les <span style="color:var(--peche-encre);font-weight:800">mauvais voisins</span> sont à éloigner : laissez au moins une case entre eux.</div>
${table('Légumes', liste.filter(p => p['Catégorie'] === 'Légume'))}
${table('Aromates', liste.filter(p => p['Catégorie'] === 'Aromate'))}
${encartAppli('L\'appli vous prévient toute seule', 'Placez vos plantes dans votre potager en relief : Mon Potager en poche signale les mauvais voisins dès qu\'ils sont côte à côte.')}
<p class="muted" style="margin-top:28px">Source : encyclopédie de l'appli Mon Potager en poche. Conseils donnés à titre indicatif.</p>
</div>`;
  ecrire('conseils/bons-et-mauvais-voisins/index.html', page({ chemin, actif: 'conseils', titre: 'Bons et mauvais voisins au potager : le tableau des associations', description: `Quelles plantes cultiver côte à côte au potager, et lesquelles éloigner ? Le tableau des bons et mauvais voisins de ${liste.length} légumes et aromates.`, corps, typeOg: 'article',
    jsonld: [fil(ariane), { '@context': 'https://schema.org', '@type': 'Article', headline: 'Bons et mauvais voisins au potager', inLanguage: 'fr-FR', dateModified: '__MODIF__', author: { '@id': URL_SITE + '/#editeur' }, publisher: ORGA, mainEntityOfPage: URL_SITE + chemin }] }));
}


/* ---------- Conseils : au potager cette semaine (refaite chaque lundi par le robot) ---------- */
// Comme dans l'appli (climat moyen) : une période « Mi-mai » commence le 15, « Fin mai » le 25, sinon le 1er du mois.
const dansPeriode = (txt, d) => { const ok = moisDe(txt); const m = d.getMonth() + 1; return ok.has(m) && d.getDate() >= jourDebut(txt, m); };
const plusJours = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
const dateFr = (d, an) => d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', ...(an ? { year: 'numeric' } : {}) }).replace(/^1 /, '1er ');
function semaine() {
  const lundi = plusJours(AUJ, -((AUJ.getDay() + 6) % 7)); lundi.setHours(12, 0, 0, 0);
  // Les jours qui restent dans la semaine (tous, quand le robot passe le lundi)
  const auj = new Date(AUJ); auj.setHours(12, 0, 0, 0);
  const jours = [...Array(7)].map((_, i) => plusJours(lundi, i)).filter(j => j.getTime() >= auj.getTime() - 3600e3);
  const avant = plusJours(jours[0], -1), apres = plusJours(lundi, 7);
  const actif = (p, c) => jours.some(j => dansPeriode(p[c], j));
  const nouveau = [], derniere = [];
  const champs = RUBRIQUES.slice(0, 3);
  for (const [c, id, ico, titre] of champs) for (const p of PLANTES) {
    if (!actif(p, c)) continue;
    if (!dansPeriode(p[c], avant)) nouveau.push([p, c, titre]);
    if (!dansPeriode(p[c], apres)) derniere.push([p, c, titre]);
  }
  const tri = (a, b) => triCourantes(a[0], b[0]);
  nouveau.sort(tri); derniere.sort(tri);
  const listes = champs.map(([c, id, ico, titre]) => [ico, titre, PLANTES.filter(p => actif(p, c)).sort(triCourantes)]);
  const recolte = PLANTES.filter(p => actif(p, 'Récolte')).sort(triCourantes);
  const verbe = { "Semis à l'abri": 'à semer à l\'abri', 'Semis en place': 'à semer en pleine terre', 'Plantation': 'à planter' };
  const carteS = ([p, c]) => `<article class="plante"><h3>${nomLie(p.Nom)}</h3><div class="periode">${verbe[c]} : ${esc(p[c])}</div><p class="infos">${esc([p['Catégorie'], p['Exposition']].filter(ok).join(' · '))}</p>${(p['Catégorie'] === 'Légume' || p['Catégorie'] === 'Aromate') && ok(p.Astuce) ? `<p class="astuce">💡 ${esc(p.Astuce)}</p>` : ''}</article>`;
  const debut = dateFr(lundi), fin = dateFr(plusJours(lundi, 6), true);
  const chemin = '/conseils/au-potager-cette-semaine/';
  const ariane = [['Accueil', '/'], ['Conseils', '/conseils/'], ['Au potager cette semaine', chemin]];
  const corps = `<div class="cadre">
${filHtml(ariane)}
<header class="page-titre"><span class="surtitre">Semaine du ${debut} au ${fin}</span><h1>Au potager cette semaine</h1>
<p class="chapeau">Ce qui commence, ce qui se termine et tout ce qu'on peut semer, planter et récolter au potager du ${debut} au ${fin}. Cette page change chaque lundi, d'après l'encyclopédie de l'appli Mon Potager en poche.</p></header>
<div class="encadre"><b>Selon votre région.</b> Dates pour un climat moyen (Centre et Ouest de la France). Au printemps, comptez environ 15 jours de retard dans le Nord et l'Est, près d'un mois en montagne, et environ 15 jours d'avance dans le Sud ; à l'automne, c'est l'inverse.</div>
<section class="rubrique" aria-labelledby="t-nouveau"><h2 id="t-nouveau"><span class="ico" aria-hidden="true">🌱</span>Ça commence cette semaine</h2>
${nouveau.length ? `<div class="grille">${nouveau.map(carteS).join('')}</div>` : '<p>Pas de nouvelle période de semis ou de plantation qui s\'ouvre cette semaine : c\'est le moment de continuer ce qui est en cours.</p>'}</section>
<section class="rubrique" aria-labelledby="t-fin"><h2 id="t-fin"><span class="ico" aria-hidden="true">⏳</span>Dernière semaine pour…</h2>
${derniere.length ? `<div class="grille">${derniere.map(carteS).join('')}</div>` : '<p>Aucune période de semis ou de plantation ne se termine cette semaine.</p>'}</section>
${listes.map(([ico, titre, l]) => l.length ? `<section class="rubrique"><h2><span class="ico" aria-hidden="true">${ico}</span>${titre} cette semaine <small class="muted">(${l.length})</small></h2><div class="puces">${l.map(p => `<span>${esc(p.Nom)}</span>`).join('')}</div></section>` : '').join('\n')}
${recolte.length ? `<section class="rubrique"><h2><span class="ico" aria-hidden="true">🧺</span>À récolter cette semaine <small class="muted">(${recolte.length})</small></h2><div class="puces">${recolte.map(p => `<span>${esc(p.Nom)}</span>`).join('')}</div></section>` : ''}
${encartAppli('Votre semaine, faite pour votre potager', 'L\'appli fait ce tri pour les plantes de votre potager, selon votre région, et vous le rappelle chaque matin.')}
<nav class="mois-nav" aria-label="Plus de conseils"><a class="btn ligne" href="/conseils/${slugMois(MOIS_AUJ)}/">Tout le mois ${deMois(MOIS_AUJ)}</a><a class="btn ligne" href="/conseils/bons-et-mauvais-voisins/">Bons et mauvais voisins</a></nav>
<p class="muted" style="margin-top:28px">Source : encyclopédie de l'appli Mon Potager en poche (${NB} fiches). Dates données à titre indicatif : le climat, le sol, l'exposition et les variétés les font varier.</p>
</div>`;
  ecrire('conseils/au-potager-cette-semaine/index.html', page({ chemin, actif: 'conseils', titre: `Au potager cette semaine (du ${debut} au ${fin})`, description: `Que semer, planter et récolter au potager cette semaine, du ${debut} au ${fin} : ce qui commence, ce qui se termine et la liste complète.`, corps, typeOg: 'article',
    jsonld: [fil(ariane), { '@context': 'https://schema.org', '@type': 'Article', headline: 'Au potager cette semaine', inLanguage: 'fr-FR', dateModified: '__MODIF__', author: { '@id': URL_SITE + '/#editeur' }, publisher: ORGA, mainEntityOfPage: URL_SITE + chemin }] }));
  return { debut, fin, nb: nouveau.length };
}

function conseils(stats, sem) {
  const chemin = '/conseils/';
  const ariane = [['Accueil', '/'], ['Conseils', chemin]];
  const corps = `<div class="cadre">
${filHtml(ariane)}
<header class="page-titre"><span class="surtitre">Conseils du jardinier</span><h1>Conseils pour le potager, mois par mois</h1><p class="chapeau">Que semer, planter et récolter chaque mois, et quelles plantes cultiver côte à côte. Tous ces conseils viennent de l'encyclopédie de l'appli Mon Potager en poche (${NB} plantes).</p></header>
<h2>Cette semaine</h2>
<div class="cartes-conseils"><a href="/conseils/au-potager-cette-semaine/" class="maintenant"><b>Au potager cette semaine</b><span>Du ${sem.debut} au ${sem.fin} : ce qui commence, ce qui se termine</span></a></div>
<h2 style="margin-top:56px">Que planter ce mois-ci ?</h2>
<div class="cartes-conseils">${stats.map(s => `<a href="/conseils/${slugMois(s.m)}/" data-mois="${s.m}" data-nom="${s.nomM}"><b>${s.nomM[0].toUpperCase() + s.nomM.slice(1)}</b><span>${s.nbSemPlant} à semer ou planter · ${s.nbRec} à récolter</span></a>`).join('')}</div>
<h2 style="margin-top:56px">Les fiches de plantes</h2>
<div class="cartes-conseils"><a href="/plantes/"><b>Les ${NB} plantes du potager</b><span>Semis, plantation, récolte, culture et voisins, plante par plante</span></a></div>
<h2 style="margin-top:56px">Les associations</h2>
<div class="cartes-conseils"><a href="/conseils/bons-et-mauvais-voisins/"><b>Bons et mauvais voisins</b><span>Le tableau des associations de légumes et d'aromates</span></a></div>
${encartAppli('Des conseils au bon moment', 'Dans l\'appli, ces conseils s\'adaptent à votre région et aux plantes de votre potager.')}
</div>`;
  ecrire('conseils/index.html', page({ chemin, actif: 'conseils', titre: 'Conseils potager : que planter chaque mois ?', description: 'Le calendrier du potager mois par mois : que semer, planter et récolter, et le tableau des bons et mauvais voisins. Par l\'appli Mon Potager en poche.', corps, jsonld: [fil(ariane)] }));
}

/* ---------- Plantes : une page par fiche de l'encyclopédie, et la liste de toutes les plantes ---------- */
// Tout vient de l'encyclopédie de l'appli (web/data/plantes.json et infos.json) : aucun texte n'est inventé.
const CHAMPS_CAL = [["Semis à l'abri", '🏠'], ['Semis en place', '🌱'], ['Plantation', '🪴'], ['Récolte', '🧺']];
const minus = t => t ? t[0].toLowerCase() + t.slice(1) : t;
const ligneInfo = (label, val) => ok(val) ? `<tr><th scope="row">${label}</th><td>${esc(val)}</td></tr>` : '';
function plante(p) {
  const nom = p.Nom, chemin = lienPlante(p), info = INFOS[nom] || {};
  const cat = p['Catégorie'], catPl = (CATS.find(c => c[0] === cat) || [cat, cat])[1];
  const ariane = [['Accueil', '/'], ['Plantes', '/plantes/'], [nom, chemin]];
  const cal = CHAMPS_CAL.filter(([c]) => ok(p[c]));
  // mois où l'on peut semer ou planter : liens vers les pages « Que planter en … »
  const moisAction = [...new Set(CHAMPS_CAL.slice(0, 3).flatMap(([c]) => [...moisDe(p[c])]))].sort((a, b) => a - b);
  const resumeCal = cal.map(([c]) => `${c === 'Récolte' ? 'récolte' : minus(c)} : ${p[c]}`).join(' ; ');
  const chap = `${nom} (${minus(cat)}, famille des ${p.Famille}) : ${minus(p['Difficulté'])} à cultiver, ${minus(p.Cycle)}, ${minus(p.Exposition)}.${resumeCal ? ` Au potager : ${resumeCal}.` : ''}`;
  const famille = PLANTES.filter(x => x.Famille === p.Famille && x.Nom !== nom).sort(triCourantes).slice(0, 10);
  const memeCat = PLANTES.filter(x => x['Catégorie'] === cat && x.Nom !== nom && x.Famille !== p.Famille).sort(triCourantes).slice(0, 8);
  const bonASavoir = [['Histoire', info.a], ['Bienfaits', info.b], ['Idées recettes', info.r]].filter(x => x[1]);
  const corps = `<div class="cadre etroit">
${filHtml(ariane)}
<header class="page-titre fiche-titre"><div><span class="surtitre">${esc(cat)} · ${esc(p.Famille)}</span><h1>${esc(nom)}</h1>
<p class="chapeau">${esc(chap)}</p>
<div class="resume"><span>Difficulté : <b>${esc(p['Difficulté'])}</b></span><span>${esc(p.Cycle)}</span><span>${esc(p.Exposition)}</span>${ok(p['Hauteur adulte']) ? `<span>Hauteur : <b>${esc(p['Hauteur adulte'])}</b></span>` : ''}</div></div>
<img class="fiche-dessin" src="/img/plantes/${slug(nom)}.webp" width="360" height="270" alt="Dessin : ${esc(nom)} au potager, tel qu'il apparaît dans l'appli Mon Potager en poche"></header>

<section class="rubrique" aria-labelledby="t-cal"><h2 id="t-cal"><span class="ico" aria-hidden="true">📅</span>${esc(nom)} : quand semer, planter et récolter ?</h2>
<div class="defile"><table class="table-fiche"><tbody>${cal.map(([c, ico]) => `<tr><th scope="row">${ico} ${esc(c)}</th><td>${esc(p[c])}</td></tr>`).join('')}${ligneInfo('Délai avant récolte', p['Délai avant récolte'])}${ligneInfo('Germination', p['Germination (température idéale · durée)'])}${ligneInfo('Profondeur de semis', p['Profondeur de semis'])}</tbody></table></div>
<p class="muted">Périodes pour un climat moyen (Centre et Ouest de la France). Au printemps, comptez environ 15 jours de retard dans le Nord et l'Est, près d'un mois en montagne, et environ 15 jours d'avance dans le Sud. L'appli adapte ces dates à votre région.</p>
${moisAction.length ? `<p>À voir aussi : ${moisAction.map(m => `<a href="/conseils/${slugMois(m)}/">que planter en ${MOIS[m - 1]}</a>`).join(' · ')}</p>` : ''}</section>

${ok(p['Pour gagner du temps (intérieur, voile)']) ? `<section class="rubrique" aria-labelledby="t-temps"><h2 id="t-temps"><span class="ico" aria-hidden="true">⏱️</span>Pour gagner du temps</h2><p>${esc(p['Pour gagner du temps (intérieur, voile)'])}</p></section>` : ''}

<section class="rubrique" aria-labelledby="t-culture"><h2 id="t-culture"><span class="ico" aria-hidden="true">🌿</span>Culture et entretien</h2>
<div class="defile"><table class="table-fiche"><tbody>${ligneInfo('Exposition', p.Exposition)}${ligneInfo('Sol idéal', p['Sol idéal'])}${ligneInfo('Arrosage', p.Arrosage)}${ligneInfo('Place à prévoir', p['Place dans la grille'] ? p['Place dans la grille'] + ' (1 case = 50 × 50 cm)' : '')}${ligneInfo('Sensible au gel', p['Sensible au gel'])}${ligneInfo('Entretien', p['Entretien clé'])}${ligneInfo('Bouturage, multiplication', p['Bouturage / multiplication'])}</tbody></table></div></section>

<section class="rubrique" aria-labelledby="t-voisins"><h2 id="t-voisins"><span class="ico" aria-hidden="true">🤝</span>Voisins et ennemis</h2>
<div class="defile"><table class="table-fiche"><tbody>${ok(p['Bons voisins']) ? `<tr><th scope="row">Bons voisins</th><td class="bon">${listeLiee(p['Bons voisins'])}</td></tr>` : ''}${ok(p['Mauvais voisins']) ? `<tr><th scope="row">Mauvais voisins</th><td class="mauvais">${listeLiee(p['Mauvais voisins'])}</td></tr>` : ''}${ligneInfo('Ennemis principaux', p['Ennemis principaux'])}</tbody></table></div>
<p><a href="/conseils/bons-et-mauvais-voisins/">Le tableau de tous les bons et mauvais voisins</a></p></section>

${ok(p.Astuce) ? `<div class="encadre"><b>💡 L'astuce :</b> ${esc(p.Astuce)}</div>` : ''}
${bonASavoir.length ? `<section class="rubrique" aria-labelledby="t-savoir"><h2 id="t-savoir"><span class="ico" aria-hidden="true">📖</span>Bon à savoir</h2>${bonASavoir.map(([t, v]) => `<p><b>${t} :</b> ${esc(v)}</p>`).join('')}</section>` : ''}
${ok(p['Précautions']) ? `<div class="encadre"><b>Précaution :</b> ${esc(p['Précautions'])}</div>` : ''}

${encartAppli(`${esc(nom)} dans votre potager`, `Placez-le dans votre potager en relief : l'appli vous rappelle quand semer, arroser et récolter, selon votre région, et vous prévient si un mauvais voisin est à côté.`)}

${famille.length ? `<section class="rubrique"><h2>Même famille : ${esc(p.Famille)}</h2><div class="puces">${famille.map(x => `<span>${nomLie(x.Nom)}</span>`).join('')}</div></section>` : ''}
${memeCat.length ? `<section class="rubrique"><h2>Autres ${esc(minus(catPl))}</h2><div class="puces">${memeCat.map(x => `<span>${nomLie(x.Nom)}</span>`).join('')}</div><p><a href="/plantes/#${slug(catPl)}">Toutes les ${esc(minus(catPl))}</a></p></section>` : ''}
<p class="muted" style="margin-top:28px">Source : fiche « ${esc(nom)} » de l'encyclopédie de l'appli Mon Potager en poche. Conseils donnés à titre indicatif : le climat, le sol, l'exposition et les variétés les font varier.</p>
</div>`;
  const resumeDesc = cal.map(([c]) => `${c === 'Récolte' ? 'récolte' : minus(c)} ${p[c]}`).join(', ');
  const desc = `${nom} au potager : ${resumeDesc || 'culture'}. Exposition, arrosage, sol, bons et mauvais voisins, ennemis et astuces.`;
  ecrire(`plantes/${slug(nom)}/index.html`, page({ chemin, actif: 'plantes', titre: `${nom} : semis, plantation, récolte et voisins | Mon Potager en poche`, description: desc.length > 158 ? desc.slice(0, 155).replace(/[ ,.;:]+\S*$/, '') + '…' : desc, corps, typeOg: 'article', image: `/img/plantes/${slug(nom)}.webp`,
    jsonld: [fil(ariane), { '@context': 'https://schema.org', '@type': 'Article', headline: `${nom} : semis, plantation, récolte et voisins`, inLanguage: 'fr-FR', dateModified: '__MODIF__', author: { '@id': URL_SITE + '/#editeur' }, publisher: ORGA, mainEntityOfPage: URL_SITE + chemin, image: `${URL_SITE}/img/plantes/${slug(nom)}.webp`, about: { '@type': 'Thing', name: nom } }] }));
}
function plantesIndex() {
  const chemin = '/plantes/';
  const ariane = [['Accueil', '/'], ['Plantes', chemin]];
  const corps = `<div class="cadre">
${filHtml(ariane)}
<header class="page-titre"><span class="surtitre">Encyclopédie</span><h1>Les ${NB} plantes du potager</h1><p class="chapeau">Légumes, aromates, fleurs, petits fruits et arbres fruitiers : pour chacun, quand semer, planter et récolter, comment le cultiver et avec quels voisins. Ce sont les fiches de l'encyclopédie de l'appli Mon Potager en poche.</p>
<div class="resume">${CATS.map(([c, cs]) => `<a href="#${slug(cs)}">${cs} <b>${parCat(c)}</b></a>`).join('')}</div></header>
${CATS.map(([c, cs]) => { const l = PLANTES.filter(p => p['Catégorie'] === c).sort((a, b) => a.Nom.localeCompare(b.Nom, 'fr'));
  return `<section class="rubrique" id="${slug(cs)}" aria-labelledby="t-${slug(cs)}"><h2 id="t-${slug(cs)}">${cs} <small class="muted">(${l.length})</small></h2><div class="vignettes">${l.map(p => `<a href="${lienPlante(p)}"><img src="/img/plantes/${slug(p.Nom)}.webp" width="120" height="90" loading="lazy" alt=""><span>${esc(p.Nom)}</span></a>`).join('')}</div></section>`; }).join('\n')}
${encartAppli('Toutes ces fiches, dans votre poche', `L'encyclopédie complète est dans l'appli, avec des dates adaptées à votre région et des rappels pour les plantes de votre potager.`)}
</div>`;
  ecrire('plantes/index.html', page({ chemin, actif: 'plantes', titre: `Les ${NB} plantes du potager : fiches de culture | Mon Potager en poche`, description: `Fiches de culture de ${NB} légumes, aromates, fleurs, petits fruits et arbres fruitiers : semis, plantation, récolte, arrosage, sol, bons et mauvais voisins.`, corps, jsonld: [fil(ariane)] }));
}

/* ---------- Pages légales ---------- */
function habiller(fichier, titre, description) {
  let t = fs.readFileSync(path.join(SITE, fichier), 'utf8');
  if (t.includes('class="cadre etroit texte"')) t = t.slice(t.indexOf('<div class="cadre etroit texte">'), t.indexOf('</main>')).replace(/^<div class="cadre etroit texte">\n?/, '').replace(/<\/div>\s*$/, '');
  else {
    t = t.slice(t.indexOf('</header>') + 9, t.lastIndexOf('<p class="muted"><a href="index.html">'));
    t = t.replace(/href="index\.html"/g, 'href="/"').replace(/href="(confidentialite|conditions)\.html"/g, 'href="/$1.html"');
  }
  const corps = `<div class="cadre etroit texte">\n${t.trim()}\n</div>`;
  ecrire(fichier, page({ chemin: '/' + fichier, titre, description, corps }));
}
function mentions() {
  const corps = `<div class="cadre etroit texte">
<h1>Mentions légales</h1>
<p class="muted">Dernière mise à jour : __MODIF_FR__</p>
<h2>Éditeur du site</h2>
<p>Le site monpotagerenpoche.app et l'application Mon Potager en poche sont édités par <b>Romain BOUCHER, entrepreneur individuel (EI)</b>, sous le régime de la micro-entreprise, en France.<br>
Immatriculation au registre national des entreprises (RNE) : SIREN 999 739 048 · SIRET 999 739 048 00018<br>
${ADRESSE ? `Adresse : ${esc(ADRESSE)}<br>\n` : ''}${TELEPHONE ? `Téléphone : ${esc(TELEPHONE)}<br>\n` : ''}E-mail : <a href="mailto:${MAIL}">${MAIL}</a></p>
<p>Directeur de la publication : Romain BOUCHER.</p>
<h2>Hébergement</h2>
<p>Ce site est hébergé par GitHub Pages, un service de GitHub, Inc., 88 Colin P. Kelly Jr. Street, San Francisco, CA 94107, États-Unis. Téléphone : +1 877 448 4820. Site : <a href="https://pages.github.com" rel="noopener">pages.github.com</a>.</p>
<h2>Données personnelles et cookies</h2>
<p>Ce site ne dépose aucun cookie, n'affiche aucune publicité et n'utilise aucun outil de mesure d'audience. Les polices de caractères sont hébergées sur le site lui-même. Comme pour toute page web, l'hébergeur reçoit techniquement l'adresse IP des visiteurs pour afficher les pages.</p>
<p>Le traitement des données dans l'application est décrit dans la <a href="/confidentialite.html">politique de confidentialité</a>.</p>
<h2>Propriété intellectuelle</h2>
<p>Les textes, les dessins, les captures d'écran et le logo de Mon Potager en poche appartiennent à son éditeur. Toute reproduction demande son accord. Google Play est une marque de Google LLC.</p>
<h2>Conseils de jardinage</h2>
<p>Les conseils publiés sur ce site (périodes de semis, de plantation et de récolte, associations de plantes) sont donnés à titre indicatif. Ils reposent sur des moyennes établies pour la France et ne remplacent pas l'observation de votre jardin.</p>
</div>`;
  ecrire('mentions-legales.html', page({ chemin: '/mentions-legales.html', titre: 'Mentions légales – Mon Potager en poche', description: 'Mentions légales du site monpotagerenpoche.app : éditeur, hébergeur, données personnelles.', corps }));
}

function page404() {
  const corps = `<div class="cadre etroit texte" style="text-align:center;padding:70px 22px">
<img src="/img/saison-hiver.webp" width="380" height="371" alt="" style="margin:0 auto 24px;border-radius:26px;max-width:340px">
<h1>Cette page n'a pas encore poussé</h1><p class="chapeau" style="margin:0 auto 26px">La page demandée n'existe pas ou a été déplacée.</p>
<p><a class="btn" href="/">Retour à l'accueil</a> &nbsp; <a class="btn ligne" href="/conseils/">Voir les conseils</a></p></div>`;
  fs.writeFileSync(path.join(SITE, '404.html'), page({ chemin: '/404.html', titre: 'Page introuvable – Mon Potager en poche', description: 'Cette page n\'existe pas.', corps }).replace('<link rel="canonical"', '<meta name="robots" content="noindex">\n<link rel="canonical"'));
}

/* ---------- Fabrication ---------- */
accueil();
const stats = []; for (let m = 1; m <= 12; m++) stats.push(mois(m));
voisins(); const sem = semaine(); conseils(stats, sem);
plantesIndex(); for (const p of [...PLANTES].sort(triCourantes)) plante(p);
mentions(); page404();
habiller('confidentialite.html', 'Politique de confidentialité – Mon Potager en poche', 'Comment l\'appli Mon Potager en poche traite vos données : sans compte, votre potager reste sur votre téléphone.');
habiller('conditions.html', 'Conditions d\'utilisation – Mon Potager en poche', 'Conditions d\'utilisation de l\'appli Mon Potager en poche et de son option Premium.');
const prio = r => r === 'index.html' ? '1.0' : r.startsWith('conseils/') ? '0.8' : r.startsWith('plantes/') ? '0.7' : '0.3';
const urlDe = r => URL_SITE + '/' + r.replace(/index\.html$/, '');
fs.writeFileSync(path.join(SITE, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${PAGES.map(r => `  <url><loc>${urlDe(r)}</loc><lastmod>${ETAT[r].d}</lastmod><priority>${prio(r)}</priority></url>`).join('\n')}\n</urlset>\n`);
fs.writeFileSync(path.join(SITE, 'robots.txt'), `User-agent: *\nAllow: /\n\nSitemap: ${URL_SITE}/sitemap.xml\n`);
for (const r of Object.keys(ETAT)) if (!PAGES.includes(r)) delete ETAT[r];
fs.writeFileSync(ETAT_F, JSON.stringify(ETAT, null, 1) + '\n');
// Pages modifiées (adresses complètes), pour prévenir les moteurs de recherche (IndexNow)
if (process.env.CHANGEMENTS) fs.writeFileSync(process.env.CHANGEMENTS, CHANGEES.map(urlDe).join('\n') + (CHANGEES.length ? '\n' : ''));
console.log(PAGES.length, 'pages,', CHANGEES.length, 'modifiées :', CHANGEES.join(', ') || 'aucune');
console.log(stats.map(s => `${s.nomM}: ${s.nbSemPlant} sem/plant, ${s.nbRec} réc`).join(' | '));
