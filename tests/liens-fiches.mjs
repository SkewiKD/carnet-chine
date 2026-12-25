// v7.4.7 (v7.5.1 : nom + code) : dans les réponses des IA, un lieu cité par son nom chinois (ou son code) ouvre sa fiche. Faux GitHub, aucun appel réel.
// Usage : node tests/liens-fiches.mjs http://127.0.0.1:8765/  (Chrome et Playwright requis)
import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PW || '/opt/node22/lib/node_modules/playwright');
const BASE = process.argv[2] || 'http://127.0.0.1:8765/';
const REPO = 'test/remarques', JETON = 'github_pat_' + 'x'.repeat(40);
// même expression que le routeur du dépôt privé (.github/carnet/commun.mjs)
const ID = 'rq-[a-z0-9-]{4,60}';
const RE_DEMANDE = new RegExp('<!--\\s*carnet-demande v1 id=(' + ID + ') ia=(gpt1|gpt2|claude)(?: transfert=(' + ID + '))?(?: src=(max|api|auto))?\\s*-->\\s*$');
const browser = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', headless: true });
let n = 0, echecs = 0; const ok = (c, m) => { n++; if (!c) { echecs++; console.log('ÉCHEC : ' + m); } };
const g = { issues: [], comments: {}, cid: 1000 };
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, locale: 'fr-FR', timezoneId: 'Europe/Paris' });
await ctx.addInitScript(() => { window.CARNET_TEST_DELAIS = { essais: [300, 300, 300], incertain: 500, delai: 1500, delaiPhoto: 1500, bail: 4000 }; });
await ctx.route(u => !u.href.startsWith(BASE) && !u.href.startsWith('https://api.github.com/'), r => r.abort());
await ctx.route('https://api.github.com/**', async route => {
  const req = route.request(), u = new URL(req.url()), m = req.method(), p = u.pathname; let mm;
  const json = (s, o) => route.fulfill({ status: s, contentType: 'application/json', body: JSON.stringify(o) });
  const t = new Date().toISOString();
  if (m === 'POST' && p === `/repos/${REPO}/issues`) { const c = JSON.parse(req.postData()); const nn = g.issues.length + 1; g.issues.push({ number: nn, title: c.title, body: c.body }); return json(201, { number: nn, html_url: `https://github.com/${REPO}/issues/${nn}` }); }
  if (m === 'POST' && (mm = p.match(/\/issues\/(\d+)\/comments$/))) { const c = JSON.parse(req.postData()); const id = ++g.cid; (g.comments[mm[1]] ||= []).push({ id, body: c.body, login: 'test', t }); return json(201, { id }); }
  if (m === 'GET' && p === `/repos/${REPO}/issues`) return json(200, g.issues.map(i => ({ number: i.number, html_url: `https://github.com/${REPO}/issues/${i.number}`, body: i.body, title: i.title })));
  if (m === 'GET' && (mm = p.match(/\/issues\/(\d+)\/comments$/))) return json(200, (g.comments[mm[1]] || []).map(c => ({ id: c.id, body: c.body })));
  if (m === 'GET' && p === `/repos/${REPO}/issues/comments`) return json(200, Object.entries(g.comments).flatMap(([k, L]) => L.map(c => ({ id: c.id, body: c.body, issue_url: `https://api.github.com/repos/${REPO}/issues/${k}`, user: { login: c.login }, created_at: c.t, updated_at: c.t }))).sort((a, b) => b.id - a.id));
  return json(404, { message: 'Not Found' });
});
const page = await ctx.newPage(); const errs = []; page.on('pageerror', e => errs.push(String(e)));
await page.goto(BASE, { waitUntil: 'load' }); await page.waitForTimeout(600);
await page.evaluate(([repo, jeton]) => ghEcrire({ repo, jeton }), [REPO, JETON]);
await page.evaluate(() => showTab('ia')); await page.waitForTimeout(200);
const attendre = async (cond, ms = 15000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await page.evaluate(cond).catch(() => false)) return true; await page.waitForTimeout(150); } return false; };
await page.evaluate(() => choisirIA('claude'));
await page.evaluate(() => { const el = document.querySelector('#rq-texte'); el.innerText = 'Où manger près de la Grande Mosquée ?'; ajoutRemarque(); });
await attendre(() => (P.remarques || []).every(r => r.etat === 'envoyee'));
const id = await page.evaluate(() => P.remarques[0].id);
g.comments['1'] = g.comments['1'] || [];
g.comments['1'].push({ id: ++g.cid, login: 'github-actions[bot]', t: new Date().toISOString(), body: 'Après la prière à **化觉巷清真大寺**, va chez 定家小酥肉 (清真 confirmé).\n- Autre idée : xian-003\n- Pas un lieu : xian-999, `化觉巷清真大寺`, [page](https://example.com/a)\n\n<!-- carnet-cout v1 src=max -->\n<!-- carnet-reponse v1 id=' + id + ' ia=claude -->' });
await page.evaluate(() => actualiserReponses()); await attendre(() => !lectureRep); await page.waitForTimeout(500);
const liens = await page.evaluate(() => [...document.querySelectorAll('#rq-liste .bul.ia a.lien-fiche')].map(a => [a.textContent, a.dataset.lienFiche]));
const nom3 = await page.evaluate(() => nomCourt('xian-003'));
ok(!/xian-/.test(nom3) && JSON.stringify(liens) === JSON.stringify([['化觉巷清真大寺', 'xian-123'], ['定家小酥肉', 'xian-002'], [nom3, 'xian-003']]), 'liens : nom complet, nom sans succursale, code remplacé par le nom du lieu (v7.44.2) ; rien dans le code, les liens ou un code inconnu · ' + JSON.stringify(liens));
const b = await page.$('#rq-liste .bul.ia a.lien-fiche'); await b.scrollIntoViewIfNeeded(); await b.click(); await page.waitForTimeout(700);
ok(await page.evaluate(() => S.fiche === 'xian-123' && !!document.querySelector('#sheet [data-fiche-open="xian-123"]')), 'un toucher ouvre la fiche de la Grande Mosquée');
await page.screenshot({ path: process.env.CAPTURE || '/tmp/liens-fiches.png' });
await page.evaluate(() => closeSheet()); await page.waitForTimeout(300);
ok(await page.evaluate(() => !!document.querySelector('#rq-liste .bul.ia a.lien-fiche')), 'retour à la discussion');
ok(await page.evaluate(() => { const d = document.createElement('div'); d.innerHTML = mdMini('KTV (纯K · 好乐迪) et 外滩'); return d.querySelectorAll('a.lien-fiche').length === 1 && d.querySelector('a.lien-fiche').textContent === '外滩'; }), 'nom porté par plusieurs fiches : pas de lien');
ok(await page.evaluate(() => { const d = document.createElement('div'); d.innerHTML = mdMini("la fiche de la Grande Mosquée de Xi'an (xian-123). Et **Erli** (xian-999)."); const a = d.querySelector('a.lien-fiche');
  return d.querySelectorAll('a.lien-fiche').length === 1 && a.textContent === "Grande Mosquée de Xi'an" && a.dataset.lienFiche === 'xian-123' && !d.textContent.includes('(xian-123)') && d.textContent.includes('(xian-999)'); }), 'nom + (code) : lien sur le nom, code caché ; code inconnu laissé');
ok(await page.evaluate(() => { const d = document.createElement('div'); d.innerHTML = mdMini('Le Musée d’histoire du Shaanxi (code xian-001) ; `Mosquée (xian-123)`'); const a = d.querySelector('a.lien-fiche');
  return d.querySelectorAll('a.lien-fiche').length === 1 && a.textContent === 'Musée d’histoire du Shaanxi' && d.querySelector('code').textContent === 'Mosquée (xian-123)'; }), 'article hors du lien, rien dans le code');
ok(await page.evaluate(() => { const d = document.createElement('div'); d.innerHTML = mdMini('Piscine du campus (xian-125-a), puis xian-126-e et lanzhou-D-H1 ; inconnu xian-125-zz.'); const L = [...d.querySelectorAll('a.lien-fiche')].map(a => a.textContent+'='+a.dataset.lienFiche);
  return JSON.stringify(L) === JSON.stringify(['Piscine du campus=xian-125-a', nomCourt('xian-126-e')+'=xian-126-e', nomCourt('lanzhou-D-H1')+'=lanzhou-D-H1']) && !d.textContent.includes('-a)') && d.textContent.includes('xian-125-zz'); }), 'codes à plusieurs tirets : pris en entier, jamais coupés vers une autre fiche');
ok(await page.evaluate(() => Object.keys(FICHES).every(id => { const d = document.createElement('div'); d.innerHTML = mdMini('Voir ('+id+')'); const a = d.querySelector('a.lien-fiche'); return a && a.dataset.lienFiche === id; })), 'chaque fiche (467) : son code mène à elle');
// v7.44.2 : les deux lignes de la capture de SkewiK (25 décembre), où le code restait affiché
ok(await page.evaluate(() => { const lu = t => { const d = document.createElement('div'); d.innerHTML = mdMini(t); return [d.innerText, [...d.querySelectorAll('a.lien-fiche')].map(a => a.dataset.lienFiche).join()]; };
  const a = lu('西安城墙（Yongningmen 永宁门） (xian-008), à vélo'), b = lu('Sajinqiao 洒金桥 / Dapiyuan 大皮院 (Huifang 回坊) (xian-007), le soir'), c = lu('va à `xian-008` puis xian-999');
  return a[0] === '西安城墙（Yongningmen 永宁门）, à vélo' && a[1] === 'xian-008' && !b[0].includes('xian-') && b[0].includes('回坊') && b[1] === 'xian-007' && !c[0].includes('xian-008') && c[0].includes('xian-999') && c[1] === 'xian-008'; }), 'code après une parenthèse : jamais affiché, un seul lien');
ok(await page.evaluate(() => Object.keys(FICHES).every(id => { const d = document.createElement('div'); d.innerHTML = mdMini('Voir '+id+' ce soir'); return !d.textContent.includes(id); })), 'aucun code de fiche ne se lit dans une réponse');
ok(errs.length === 0, 'aucune erreur JS : ' + errs.join(' | '));
await browser.close();
console.log(n - echecs + '/' + n + ' vérifications OK'); process.exit(echecs ? 1 : 0);
