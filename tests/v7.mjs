// Tests de la v7 : Ma semaine, check-list, dépenses en haut, export/import des nouvelles données,
// version classique (v6.11) qui garde les données de la v7, sauvegarde GitHub refusée vers un dépôt public.
// Usage : node tests/v7.mjs [adresse du dépôt servi]   (Playwright et Chrome requis)
import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PW || '/opt/node22/lib/node_modules/playwright');
const BASE = process.argv[2] || 'http://127.0.0.1:8765/';
const browser = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', headless: true });
const res = []; const ok = (nom, bon, detail = '') => { res.push(bon); console.log((bon ? 'OK   ' : 'ÉCHEC') + ' · ' + nom + (detail ? ' · ' + detail : '')); };
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, locale: 'fr-FR', timezoneId: 'Asia/Shanghai', serviceWorkers: 'block' });
const externes = [];
let faux = null;   // faux GitHub pour la sauvegarde
await ctx.route('**/*', async r => { const u = r.request().url();
  if (u.startsWith(BASE)) return r.continue();
  if (u.startsWith('https://api.github.com/') && faux) return faux(r);
  externes.push(u); return r.abort(); });
const page = await ctx.newPage(); const erreurs = []; page.on('pageerror', e => erreurs.push(String(e)));
await page.goto(BASE, { waitUntil: 'load' }); await page.waitForTimeout(1000);
const att = ms => page.waitForTimeout(ms || 200);

// Photos : le dossier photos/ ne contient que les photos libres listées dans PHOTOS (jamais tes photos perso),
// et tes photos (IndexedDB) ne partent ni dans l'export ni dans la sauvegarde GitHub.
{ const fs = require('fs'), path = require('path'); const dir = path.join(path.dirname(new URL(import.meta.url).pathname), '..', 'photos');
  const lire = d => fs.existsSync(d) ? fs.readdirSync(d).filter(f => !f.startsWith('.')) : [];
  const petites = lire(dir).filter(f => f !== 'grand'), grandes = lire(path.join(dir, 'grand')), surDisque = petites.concat(grandes);   // v7.30 : photos/grand/, une partie des mêmes photos en 1600 px pour l'ordinateur
  const listees = await page.evaluate(() => Object.values(PHOTOS).map(p => p.f));
  const enTrop = surDisque.filter(f => !listees.includes(f)), manquent = listees.filter(f => !petites.includes(f)).concat((await page.evaluate(() => [...PC_GRANDES])).filter(f => !grandes.includes(f)).map(f => 'grand/' + f), grandes.filter(f => !petites.includes(f)));
  const sansCredit = await page.evaluate(() => Object.entries(PHOTOS).filter(([k, p]) => !p.a || !p.l || !p.u).map(([k]) => k));
  ok('Photos du dépôt : uniquement les photos libres listées et créditées (aucune photo perso)', !enTrop.length && !manquent.length && !sansCredit.length, JSON.stringify({ enTrop, manquent, sansCredit })); }
const mp = await page.evaluate(async () => { const c = document.createElement('canvas'); c.width = 40; c.height = 30; c.getContext('2d').fillRect(0, 0, 40, 30);
  const b = await new Promise(z => c.toBlob(z, 'image/jpeg')); await lphMettre('xian-003', b); await lphCharger();
  const info = lphInfo('xian-003'); const ex = JSON.stringify(exportObj());
  return { moi: !!(info && info.moi), fuite: /blob:|data:image|carnet-chine-photos-lieux/.test(ex) }; });
ok('Ta photo reste sur le téléphone : affichée, absente de l\'export', mp.moi && !mp.fuite, JSON.stringify(mp));

// 1. Barre d'onglets
const tabs = await page.evaluate(() => [...document.querySelectorAll('.tabbar .tab')].map(b => b.dataset.tab || 'montrer'));
ok('Barre comme en v6.11 : Aujourd\'hui, Explorer, Montrer, IA, Carnet (plus d\'onglet Semaine)', JSON.stringify(tabs) === JSON.stringify(['accueil', 'explorer', 'montrer', 'ia', 'carnet']), tabs.join(','));
const ia = await page.evaluate(async () => { const haut = !!document.querySelector('#iaHaut'); document.querySelector('.tab[data-tab=ia]').click(); await new Promise(z => setTimeout(z, 250));
  const dans = S.tab === 'ia'; openFiche('xian-002'); await new Promise(z => setTimeout(z, 250)); const planif = [...document.querySelectorAll('[data-planifier]')].length; closeSheet(); showTab('accueil');
  return { haut, dans, planif, planifAcc: document.querySelectorAll('#s-accueil [data-planifier]').length }; });
ok('IA dans la barre du bas, plus de bouton en haut ; plus de bouton « Planifier »', !ia.haut && ia.dans && !ia.planif && !ia.planifAcc, JSON.stringify(ia));
const nv = await page.evaluate(async () => { const avant = [...document.querySelectorAll('#s-ia [data-iavue]')].map(b => b.dataset.iavue); openVersion(); await new Promise(z => setTimeout(z, 200));
  const classique = !!document.querySelector('#sheet [data-classique]'); const b = [...document.querySelectorAll('#sheet .item')].find(x => /Nouveautés/.test(x.textContent)); b.click(); await new Promise(z => setTimeout(z, 250));
  const r = { vues: avant, sheet: !!document.querySelector('#sheet .nv'), classique }; closeSheet(); return r; });
ok('Nouveautés dans Carnet › Version, plus dans l\'IA ; lien vers la version classique', !nv.vues.includes('nouv') && nv.sheet && nv.classique, JSON.stringify(nv));

// 2. Montrer
const mo = await page.evaluate(async () => { openShow('halal'); const t = [...document.querySelectorAll('#show .tabs button')].map(b => b.textContent.trim());
  showVa('quiz'); const q = S.plus === 'questions' && !!document.querySelector('#show .yn');
  showVa('chauffeur'); const l = ['chauffeur', 'dest'].includes(S.show); const vtc = !!document.querySelector('#show [data-vtc]');
  const deb = [...document.querySelectorAll('#show .tabs button')].filter(b => b.scrollWidth > b.clientWidth + 1).map(b => b.textContent);
  closeShow(); return { t, q, l, vtc, deb }; });
ok('Montrer : 清真 · Questions · Lieu · VTC · Rentrer · Phrases, chacun d\'un geste, rien ne déborde', mo.t.length === 5 && mo.q && mo.l && mo.vtc && mo.deb.length === 0, JSON.stringify(mo));

// 3. Données de l'ancienne « Ma semaine » (onglet retiré en v7.3) : toujours lues, exportées et fusionnées, vérifications, retirer, annuler
const se = await page.evaluate(async () => { const T = todayISO(), id = 'xian-002';
  openPlanifier('f', id); await new Promise(z => setTimeout(z, 200)); const k = [...document.querySelectorAll('#sheet [data-pj-k] li')].map(x => x.textContent);
  document.querySelector('#sheet [data-pj-ok]').click(); await new Promise(z => setTimeout(z, 200));
  showTab('semaine'); await new Promise(z => setTimeout(z, 200)); const carte = document.querySelector(`#s-semaine [data-pin="f:${id}"]`);
  const checks = carte ? [...carte.querySelectorAll('.pl-k li')].map(x => x.textContent) : [];
  const n = (P.plan[T] || []).length;
  // sortie
  openPlanifier('s', OUT[0].id); await new Promise(z => setTimeout(z, 150)); document.querySelector('#sheet [data-pj-ok]').click(); await new Promise(z => setTimeout(z, 150));
  const n2 = (P.plan[T] || []).length;
  return { k, checks, n, n2, badge: !!document.querySelector(`#s-semaine [data-jour="${T}"] .sj-n`) }; });
ok('Ma semaine : épingler un lieu et une sortie ; ouverture et halal vérifiés', se.n === 1 && se.n2 === 2 && se.checks.length >= 2 && se.k.length >= 2 && se.badge, JSON.stringify(se));
const lundi = await page.evaluate(async () => { // un lieu fermé ce jour-là donne une alerte
  for (let i = 0; i < 14; i++) { const iso = addJ(todayISO(), i), d = weekFrom(iso)[0]; const id = Object.keys(FICHES).find(x => placeOff(x, d));
    if (id) { const c = planChecks({ k: 'f', id }, iso); return { id, iso, ko: c.some(x => x.ok === false) }; } } return null; });
ok('Ma semaine : un lieu fermé ce jour-là est signalé', !!(lundi && lundi.ko), JSON.stringify(lundi));

// 4. Export / import : plan, check-list, tombstones
const ei = await page.evaluate(async () => { checkMettre('alipay', true); const T = todayISO();
  const exp = JSON.stringify(exportObj()); const avant = JSON.stringify(P.plan);
  planRetirer(T, 'f', 'xian-002', true); const apres = (P.plan[T] || []).length;
  const rep = importText(exp, 'texte'); const revenu = (P.plan[T] || []).some(e => e.id === 'xian-002');
  // ancien export (v6.11) sans les nouvelles clés : rien ne se perd
  const ancien = JSON.parse(exp); delete ancien.plan; delete ancien.check; delete ancien.planSuppr; importText(JSON.stringify(ancien), 'texte');
  return { apres, revenu, garde: (P.plan[T] || []).length, check: !!(P.check.alipay && P.check.alipay.v), avant }; });
ok('Export/import : un lieu retiré ne revient pas avec un vieil export ; un export v6.11 n\'efface rien ; la check-list suit', ei.apres === 1 && !ei.revenu && ei.garde === 1 && ei.check, JSON.stringify(ei));

// 5. Carnet : dépenses en haut, check-list
const ca = await page.evaluate(async () => { showTab('carnet'); await new Promise(z => setTimeout(z, 150)); const el = document.querySelector('#s-carnet');
  const d = el.querySelector('[data-dep-haut]'), c = el.querySelector('[data-check-haut]'), h1 = el.querySelector('h1');
  return { dep: !!d && d.getBoundingClientRect().top < 260, ordre: !!(d && h1 && (h1.compareDocumentPosition(d) & 4)), check: !!c, txt: c ? c.textContent : '' }; });
ok('Carnet : Dépenses du jour juste sous le titre, check-list cochable', ca.dep && ca.ordre && ca.check && /1 sur/.test(ca.txt), JSON.stringify(ca));

// 6. Version classique : mêmes données, garde les clés de la v7
const cl = await ctx.newPage(); const errCl = []; cl.on('pageerror', e => errCl.push(String(e)));
await cl.goto(BASE + 'classique/', { waitUntil: 'load' }); await cl.waitForTimeout(1000);
const clr = await cl.evaluate(() => { const titre = document.title; setStatut('xian-003', 'envie'); const brut = JSON.parse(localStorage.getItem('carnet-chine-v5'));
  return { titre, plan: !!(brut.plan && Object.keys(brut.plan).length), check: !!(brut.check && brut.check.alipay), tab: !!document.querySelector('.tab[data-tab=ia]') }; });
ok('Classique v6.11 : s\'ouvre, garde la semaine et la check-list de la v7 en écrivant', clr.plan && clr.check && clr.tab && /classique/.test(clr.titre) && errCl.length === 0, JSON.stringify(clr) + errCl.join('|'));
await cl.close();
await page.reload({ waitUntil: 'load' }); await att(800);
const re = await page.evaluate(() => ({ envie: statutOf('xian-003'), plan: Object.keys(P.plan).length }));
ok('Retour en v7 après la classique : rien de perdu', re.envie === 'envie' && re.plan >= 1, JSON.stringify(re));

// 7. Sauvegarde GitHub : refusée vers un dépôt public, écrite dans un dépôt privé
let ecrit = null, prive = false;
faux = async r => { const u = new URL(r.request().url()), m = r.request().method();
  if (/^\/repos\/[^/]+\/[^/]+$/.test(u.pathname)) return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ private: prive }) });
  if (u.pathname.endsWith('/contents/sauvegardes/carnet.json')) { if (m === 'GET') return ecrit ? r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ sha: 'abc', content: ecrit }) }) : r.fulfill({ status: 404, body: '{}' });
    if (m === 'PUT') { ecrit = JSON.parse(r.request().postData()).content; return r.fulfill({ status: 201, contentType: 'application/json', body: '{}' }); } }
  return r.fulfill({ status: 200, contentType: 'application/json', body: '[]' }); };
const sv = await page.evaluate(async () => { localStorage.setItem('carnet-chine-github', JSON.stringify({ repo: 'moi/depot', jeton: 'ghp_faux_jeton_de_test_0123456789' }));
  sauvMettre({ on: true, prive: '', h: '' }); const a = await sauvGitHub(true); const c1 = sauvConf(); return { a, on: c1.on }; });
ok('Sauvegarde : rien n\'est envoyé vers un dépôt public, et elle se désactive', !sv.a.ok && !sv.on && ecrit === null, JSON.stringify(sv));
prive = true;
const sv2 = await page.evaluate(async () => { sauvMettre({ on: true, prive: '', err: '' }); const a = await sauvGitHub(true); const b = await sauvGitHub(false); return { a, b }; });
const contenu = ecrit ? JSON.parse(Buffer.from(ecrit, 'base64').toString('utf8')) : null;
ok('Sauvegarde : écrite dans le dépôt privé, une seule fois tant que rien ne change, sans le jeton', sv2.a.ok && sv2.b.t === 'déjà à jour' && !!contenu && !!contenu.plan && !JSON.stringify(contenu).includes('"jeton"') && !/blob:|data:image/.test(JSON.stringify(contenu)), JSON.stringify(sv2));
const rs = await page.evaluate(async () => { const T = todayISO(); P.plan = {}; P.statuts = {}; save(); await sauvRestaurer(); return { plan: Object.keys(P.plan).length, envie: statutOf('xian-003') }; });
ok('Restaurer depuis GitHub : le carnet revient (fusion)', rs.plan >= 1 && rs.envie === 'envie', JSON.stringify(rs));

ok('Aucune requête externe hors GitHub simulé, aucune erreur JS', externes.length === 0 && erreurs.length === 0, externes.concat(erreurs).slice(0, 4).join(' | '));
await browser.close();
const n = res.filter(x => !x).length; console.log(n ? `\n${n} échec(s)` : `\nTous les tests v7 passent (${res.length}).`); process.exit(n ? 1 : 0);
