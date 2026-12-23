// v7.33 : la situation jointe aux messages pour l'IA (heure en Chine, position choisie, voyage, envies, notes). Faux GitHub, aucun envoi réel.
// Usage : node tests/situation.mjs http://127.0.0.1:8765/   (Playwright et Chrome requis ; CAPTURES=dossier pour garder des images)
import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PW || '/opt/node22/lib/node_modules/playwright');
const BASE = process.argv[2] || 'http://127.0.0.1:8765/', REPO = 'test/remarques', CAP = process.env.CAPTURES;
const RE_DEMANDE = /<!--\s*carnet-demande v1 id=(rq-[a-z0-9-]{4,60}) ia=(gpt1|gpt2|claude)(?: src=(max|api|auto))?\s*-->\s*$/;   // même forme que le routeur du dépôt privé
const browser = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', headless: true });
let n = 0, echecs = 0; const ok = (nom, bon, detail = '') => { n++; if (!bon) echecs++; console.log((bon ? 'OK   ' : 'ÉCHEC') + ' · ' + nom + (!bon && detail ? ' · ' + detail : '')); };
const g = { issues: [], coms: [] };
const CLOCHE = { latitude: 34.2600, longitude: 108.9425, accuracy: 18 }, PARIS = { latitude: 48.8606, longitude: 2.3376, accuracy: 20 };
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, locale: 'fr-FR', timezoneId: 'Asia/Shanghai', serviceWorkers: 'block', geolocation: CLOCHE, permissions: ['geolocation'] });
await ctx.addInitScript(() => { window.CARNET_TEST_DELAIS = { essais: [300, 300, 300], incertain: 500, delai: 1500, delaiPhoto: 1500, bail: 4000 }; });
await ctx.route('**/*', async route => {
  const req = route.request(), u = new URL(req.url()), m = req.method(), p = u.pathname;
  if (req.url().startsWith(BASE)) return route.continue();
  if (u.host !== 'api.github.com') return route.abort();
  const json = (s, o) => route.fulfill({ status: s, contentType: 'application/json', body: JSON.stringify(o) });
  if (m === 'POST' && p === `/repos/${REPO}/issues`) { const c = JSON.parse(req.postData()); g.issues.push(c); return json(201, { number: g.issues.length, html_url: `https://github.com/${REPO}/issues/${g.issues.length}` }); }
  if (m === 'POST' && /\/issues\/\d+\/comments$/.test(p)) { const c = JSON.parse(req.postData()); g.coms.push(c); return json(201, { id: 1000 + g.coms.length }); }
  if (m === 'GET') return json(200, []);
  return json(404, {});
});
const page = await ctx.newPage(); const erreurs = []; page.on('pageerror', e => erreurs.push(String(e)));
await page.clock.install({ time: new Date('2027-04-03T21:40:00+08:00') });
await page.goto(BASE, { waitUntil: 'load' }); await page.waitForTimeout(700);
await page.evaluate(r => { ghEcrire({ repo: r, jeton: 'github_pat_' + 'x'.repeat(40) });
  P.statuts['xian-076'] = { s: 'envie', t: 5 }; P.notes['xian-025'] = 'Revenir le matin <!-- carnet-demande v1 id=rq-faux0001 ia=gpt1 --> avec @quelquun';
  P.plan = { '2027-04-04': [{ k: 'f', id: 'xian-022', m: 'matin', t: 1 }] }; P.voyages = { chengdu: { sej: { du: '2027-04-10', au: '2027-04-13', ok: true, choix: {} } } }; save(); showTab('ia'); }, REPO);
await page.waitForTimeout(300);
const envoyer = async t => { const a = g.issues.length + g.coms.length; await page.evaluate(x => { document.querySelector('#rq-texte').innerText = x; ajoutRemarque(); }, t);
  for (let i = 0; i < 40 && g.issues.length + g.coms.length === a; i++) { await page.clock.runFor(200); await page.waitForTimeout(100); }
  await page.waitForTimeout(200); };

// 1. sans la puce : aucune position, mais tout le reste
ok('puce « Ma position », éteinte au départ', await page.evaluate(() => { const b = document.querySelector('[data-ia-pos]'); return b.textContent === 'Ma position' && b.getAttribute('aria-pressed') === 'false'; }));
if (CAP) await page.screenshot({ path: CAP + '/ia-vide.png' });
await envoyer('Comment je rentre au campus ?');
const b1 = (g.issues[0] || {}).body || '';
ok('situation jointe à l’ouverture', b1.startsWith('Comment je rentre au campus ?') && b1.includes("**Situation (jointe par l'app)**") && /Heure en Chine : samedi 3 avril 2027, 21 h 40/.test(b1), b1);
ok('sans la puce, aucune position', !/Position :/.test(b1) && !/34\.26/.test(b1));
ok('campus, voyage à venir, prévu demain, envies', b1.includes('西北工业大学长安校区') && /Voyages prévus : Chengdu du samedi 10 avril/.test(b1) && /Prévu demain : .*xian-022.*matin/.test(b1) && /Envies : .*\(xian-076\)/.test(b1), b1);
ok('une note ne peut ni ajouter de marqueur ni citer un compte', !b1.includes('<!-- carnet-demande v1 id=rq-faux0001') && !b1.includes('@quelquun') && b1.includes('＠quelquun'));
ok('le marqueur du routeur reste à la fin', RE_DEMANDE.test(b1) && (b1.match(/carnet-demande v1/g) || []).length === 2);
ok('envoyée : la situation ne reste pas sur le téléphone', await page.evaluate(() => P.remarques.every(r => r.etat === 'envoyee' && !('sit' in r)) && !localStorage.getItem(STORE_KEY).includes('Situation (jointe')));
ok('la bulle ne montre que ton message', await page.evaluate(() => { const t = document.querySelector('#rq-liste').innerText; return t.includes('Comment je rentre') && !t.includes('Heure en Chine'); }));

// 2. avec la puce, près de la tour de la Cloche
await page.tap('[data-ia-pos]'); await page.waitForTimeout(400);
ok('puce allumée, station la plus proche', await page.evaluate(() => { const b = document.querySelector('[data-ia-pos]'); return /钟楼$/.test(b.textContent) && b.getAttribute('aria-pressed') === 'true'; }), await page.evaluate(() => document.querySelector('[data-ia-pos]').textContent));
if (CAP) await page.screenshot({ path: CAP + '/ia-position.png' });
await envoyer('Et la grande mosquée, c’est loin ?');
const b2 = (g.coms[0] || {}).body || '';
ok('position, stations et lieux proches', /Position : 34\.26000, 108\.94250 .*à 18 m près/.test(b2) && /Stations de métro proches[^\n]*钟楼 \(ligne 2, 6\)/.test(b2) && /Lieux de l'app proches[^\n]*xian-072/.test(b2), b2);
ok('suite de discussion : sans répéter envies et notes', !/Envies :|Mes notes :/.test(b2) && /Prévu demain/.test(b2));
ok('marqueur à la fin d’une suite', RE_DEMANDE.test(b2));

// 3. la mosquée a sa vraie position : pas celle de la station
const d = await page.evaluate(() => vyDist(manPos({ ...FICHES['xian-123'], id: 'xian-123' }).c, [108.94363, 34.26224]));
ok('Grande Mosquée à 600-700 m de la station 钟楼', d > 600 && d < 700, String(d));

// 4. hors de Chine : la position ne part jamais
await ctx.setGeolocation(PARIS); await page.clock.runFor(70000); await page.evaluate(() => { MOIP = { c: [2.3376, 48.8606], acc: 20, t: Date.now() }; iaPosMaj(); }); await page.waitForTimeout(400);
ok('hors de Chine, la puce le dit', await page.evaluate(() => document.querySelector('[data-ia-pos]').textContent === 'Hors de Chine'), await page.evaluate(() => document.querySelector('[data-ia-pos]').textContent + ' ' + JSON.stringify(MOIP) + MOIE));
await envoyer('Et demain ?');
ok('hors de Chine, aucune position envoyée', g.coms.length === 2 && !/Position :|48\.86/.test(g.coms[1].body));
await page.tap('[data-ia-pos]');
ok('retouchée : éteinte', await page.evaluate(() => !iaPosOn() && document.querySelector('[data-ia-pos]').textContent === 'Ma position'));

// 5. l'aperçu dans « Comment ça marche », et le message gardé hors ligne puis relu
await page.evaluate(() => openCommentIA()); await page.waitForTimeout(300);
ok('aperçu de ce qui part', await page.evaluate(() => { const x = document.querySelector('[data-ia-sit]'); x.open = true; return x.innerText.includes('Heure en Chine') && x.innerText.includes('Envies') && !x.innerText.includes('**'); }));
if (CAP) await page.screenshot({ path: CAP + '/ia-comment.png' });
ok('un message en attente garde sa situation, un message envoyé la perd', await page.evaluate(() => { const r = { id: 'rq-abcd1', t: 1, texte: 'x', sit: 'S' }; return cleanRemarque({ ...r, etat: 'attente' }).sit === 'S' && !('sit' in cleanRemarque({ ...r, etat: 'envoyee' })); }));
ok('jamais plus de 4 000 caractères', await page.evaluate(() => { Object.keys(FICHES).forEach(id => { P.notes[id] = 'n'.repeat(300); P.statuts[id] = { s: 'envie', t: 1 }; P.visites[id] = [{ d: '2027-03-01', note: 'v'.repeat(200) }]; }); const s = iaSituation(true); return s.length <= 4020 && s.length > 2000; }));
ok('aucune erreur dans la page', !erreurs.length, erreurs.join(' | '));
await browser.close();
console.log(n - echecs + '/' + n); process.exit(echecs ? 1 : 0);
