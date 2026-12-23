// v7.34 : « Ce que l'IA retient ». Lire, corriger, ajouter, effacer, annuler, couper la mémoire du dépôt privé. Faux GitHub, aucun envoi réel.
// Usage : node tests/memoire.mjs http://127.0.0.1:8765/   (Playwright et Chrome requis ; CAPTURES=dossier pour garder des images)
import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PW || '/opt/node22/lib/node_modules/playwright');
const BASE = process.argv[2] || 'http://127.0.0.1:8765/', REPO = 'test/remarques', CAP = process.env.CAPTURES;
const browser = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', headless: true });
let n = 0, echecs = 0; const ok = (nom, bon, detail = '') => { n++; if (!bon) echecs++; console.log((bon ? 'OK   ' : 'ÉCHEC') + ' · ' + nom + (!bon && detail ? ' · ' + detail : '')); };
const g = { M: null, sha: 0, prive: true, conflit: 0, panne: false, ecrits: 0, messages: [] };
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: 'fr-FR', timezoneId: 'Asia/Shanghai', serviceWorkers: 'block' });
await ctx.route('**/*', async route => {
  const req = route.request(), u = new URL(req.url()), m = req.method(), p = u.pathname;
  if (req.url().startsWith(BASE)) return route.continue();
  if (u.host !== 'api.github.com' || g.panne) return route.abort();
  const json = (s, o) => route.fulfill({ status: s, contentType: 'application/json', body: JSON.stringify(o) });
  if (p === `/repos/${REPO}`) return json(200, { private: g.prive });
  if (p === `/repos/${REPO}/contents/memoire.json`) {
    if (m === 'GET') return g.M ? json(200, { sha: 's' + g.sha, content: Buffer.from(JSON.stringify(g.M)).toString('base64').replace(/(.{60})/g, '$1\n') }) : json(404, {});
    const c = JSON.parse(req.postData());
    if (g.conflit-- > 0) { g.sha++; g.M.lignes.push({ id: 'm50', t: '2027-04-03', k: 'gout', x: 'Écrit par l’IA au même moment' }); return json(409, {}); }
    if ((c.sha || '') !== (g.M ? 's' + g.sha : '')) return json(409, {});
    g.M = JSON.parse(Buffer.from(c.content, 'base64').toString('utf8')); g.sha++; g.ecrits++; g.messages.push(c.message); return json(g.sha > 1 ? 200 : 201, {}); }
  if (m === 'GET') return json(200, []);
  return json(404, {});
});
const page = await ctx.newPage(); const erreurs = []; page.on('pageerror', e => erreurs.push(String(e)));
await page.clock.install({ time: new Date('2027-04-03T21:40:00+08:00') });
await page.goto(BASE, { waitUntil: 'load' }); await page.waitForTimeout(700);
const att = async (f, a) => { for (let i = 0; i < 40; i++) { if (await page.evaluate(f, a)) return true; await page.clock.runFor(200); await page.waitForTimeout(60); } return false; };
const txt = () => page.evaluate(() => document.querySelector('#sheet').innerText), voit = t => att(x => document.querySelector('#sheet').innerText.includes(x), t);

// 1. sans réglage GitHub
await page.evaluate(() => showTab('ia')); await page.waitForTimeout(200); await page.tap('.ia-vide [data-mem-ouvre]'); await page.waitForTimeout(300);
ok('sans dépôt : explique quoi régler', /règle d'abord l'envoi GitHub/.test(await txt()));
await page.evaluate(r => { ghEcrire({ repo: r, jeton: 'github_pat_' + 'x'.repeat(40) }); closeSheet(); renderIA(); openMemoire(); }, REPO);
ok('fichier absent : page vide, avec un exemple', await voit('Rien pour l\'instant'));
// 2. ajouter
await page.tap('[data-mem-plus]'); await page.waitForTimeout(300); await page.fill('#mem-x', 'Aime le <b>piment</b> @quelquun'); await page.selectOption('#mem-k', 'gout'); await page.tap('[data-mem-ok]');
ok('ajoutée, retour à la liste', await att(() => !document.querySelector('#mem-x') && !!document.querySelector('[data-mem=m1]')));
ok('ni balise ni mention dans le fichier', g.M && g.M.lignes[0].x === 'Aime le b piment /b ＠quelquun' && g.M.lignes[0].k === 'gout' && g.M.lignes[0].t === '2027-04-03', JSON.stringify(g.M));
// 3. ce que l'IA a écrit entre-temps
g.M = { v: 1, actif: true, n: 9, lignes: [{ id: 'm7', t: '2027-04-01', k: 'reservation', fin: '2027-04-18', x: 'Train de nuit D20 pour Pékin réservé, départ jeudi 15 avril 2027 à 19 h 19' }, { id: 'm8', t: '2027-03-01', k: 'voyage', fin: '2027-04-02', x: 'Ligne finie' }, { id: 'm9', t: '2027-04-02', k: 'gout', x: 'N’aime pas la coriandre' }] }; g.sha++;
await page.evaluate(() => { closeSheet(); }); await page.clock.runFor(8000); await page.evaluate(() => openMemoire());
ok('relue à l’ouverture, date de fin affichée', await voit('Train de nuit D20') && /s'efface après le 18 avril 2027/.test(await txt()));
ok('une ligne finie n’apparaît plus', !(await txt()).includes('Ligne finie'));
if (CAP) await page.screenshot({ path: CAP + '/memoire.png' });
// 4. corriger, avec une écriture de l'IA au même moment
g.conflit = 1; await page.tap('[data-mem=m7]'); await page.waitForTimeout(300);
ok('la feuille reprend la ligne', await page.evaluate(() => document.querySelector('#mem-x').value.startsWith('Train de nuit') && document.querySelector('#mem-k').value === 'reservation' && document.querySelector('#mem-fin').value === '2027-04-18'));
if (CAP) await page.screenshot({ path: CAP + '/memoire-ligne.png' });
await page.fill('#mem-x', 'Train de nuit D20 annulé'); await page.tap('[data-mem-ok]');
ok('corrigée', await att(() => /annulé/.test((document.querySelector('[data-mem=m7]') || {}).innerText || '')));
ok('ce que l’IA écrivait au même moment est gardé, la ligne finie est partie', g.M.lignes.map(l => l.id).join() === 'm7,m9,m50', JSON.stringify(g.M.lignes));
// 5. effacer, annuler
await page.tap('[data-mem=m9]'); await page.waitForTimeout(300); await page.tap('[data-mem-eff]');
ok('effacée', await att(() => !document.querySelector('#mem-x') && !document.querySelector('[data-mem=m9]')) && !g.M.lignes.some(l => l.id === 'm9'));
await page.tap('#toastUndo'); ok('annuler la remet', await att(() => !!document.querySelector('[data-mem=m9]')) && g.M.lignes.some(l => l.id === 'm9'));
// 6. couper, rallumer, tout effacer
await page.tap('[data-mem-actif]'); ok('coupée : le fichier le dit, rien n’est perdu', await att(() => !!document.querySelector('[data-mem-coupee]')) && g.M.actif === false && g.M.lignes.length === 3);
await page.tap('[data-mem-actif]'); ok('rallumée', await att(() => !document.querySelector('[data-mem-coupee]')) && g.M.actif === true);
await page.tap('[data-mem-tout]'); ok('tout effacé, les numéros ne reservent pas', await att(() => !!document.querySelector('[data-mem-vide]')) && g.M.lignes.length === 0 && g.M.n === 50);
await page.tap('#toastUndo'); ok('annuler remet tout', await att(() => document.querySelectorAll('[data-mem]').length === 3));
// 7. dépôt devenu public, puis hors ligne
g.prive = false; const e0 = g.ecrits; await page.evaluate(() => memActif(false)); ok('dépôt public : rien n’est écrit', g.ecrits === e0); g.prive = true;
g.panne = true; await page.evaluate(() => closeSheet()); await page.clock.runFor(9000); await page.evaluate(() => openMemoire());
ok('hors ligne : la dernière copie reste lisible', await voit('Pas à jour') && (await txt()).includes('coriandre')); g.panne = false;
ok('copie hors de l’export, effacée avec le jeton', await page.evaluate(() => { save(); const a = !!localStorage.getItem('carnet-chine-memoire') && !localStorage.getItem(STORE_KEY).includes('coriandre'); ghEcrire({ repo: '', jeton: '' }); return a && !localStorage.getItem('carnet-chine-memoire'); }));
// 8. réservations cochées dans un voyage
const S = await page.evaluate(() => { P.voyages = { chengdu: { sej: { du: '2027-04-10', au: '2027-04-13', ok: true, choix: {}, fait: { 'train-aller': 1 } } } }; save(); return iaSituation(false); });
ok('situation : ce qui est coché pour le voyage', /Coché comme fait ou réservé pour Chengdu : .*Train aller/.test(S), S);
ok('aucune erreur de page', erreurs.length === 0, erreurs.join(' | '));
await browser.close(); console.log(`${n - echecs}/${n} contrôles`); process.exit(echecs ? 1 : 0);
