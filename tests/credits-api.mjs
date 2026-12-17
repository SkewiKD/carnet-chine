// v6.11 : Claude par l'abonnement Max ou par les crédits API. Faux GitHub, aucun appel réel.
// Usage : node tests/credits-api.mjs http://127.0.0.1:8765/  (Chrome et Playwright requis)
import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const BASE = process.argv[2] || 'http://127.0.0.1:8765/';
const REPO = 'test/remarques', JETON = 'github_pat_' + 'x'.repeat(40);
// même expression que le routeur du dépôt privé (.github/carnet/commun.mjs)
const ID = 'rq-[a-z0-9-]{4,60}';
const RE_DEMANDE = new RegExp('<!--\\s*carnet-demande v1 id=(' + ID + ') ia=(gpt1|gpt2|claude)(?: transfert=(' + ID + '))?(?: src=(max|api|auto))?\\s*-->\\s*$');
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', headless: true });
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
const ecrire = texte => page.evaluate(t => { const el = document.querySelector('#rq-texte'); el.innerText = t; ajoutRemarque(); }, texte);
const parti = () => (P.remarques || []).every(r => r.etat === 'envoyee');
const dernier = () => { const L = Object.values(g.comments).flat(); return L.length ? L[L.length - 1].body : g.issues[g.issues.length - 1].body; };
// 1. source par défaut : auto ; marqueur lu par le routeur
ok(await page.evaluate(() => claudeSrc()) === 'auto', 'source par défaut : auto');
await page.evaluate(() => choisirIA('claude'));
await ecrire('Question pour Claude'); await attendre(parti);
let m = dernier().match(RE_DEMANDE); ok(m && m[2] === 'claude' && m[4] === 'auto', 'claude auto : ' + dernier().slice(-80));
// 2. crédits API seulement, choisi dans « Qui répond ? »
await page.evaluate(() => openQuiRepond()); await page.waitForTimeout(300);
const feuille = await page.evaluate(() => { const e = document.querySelector('[data-claude-src]'); return e ? { t: e.innerText, n: e.querySelectorAll('[data-csrc]').length } : null; });
ok(feuille && feuille.n === 3 && /Pas encore de réponse par les crédits API/.test(feuille.t), 'encart : 3 choix et estimation avant mesure');
await page.click('[data-csrc="api"]'); await page.waitForTimeout(150);
ok(await page.evaluate(() => document.querySelector('[data-csrc="api"]').getAttribute('aria-checked') === 'true' && localStorage.getItem('carnet-chine-claude-src') === 'api'), 'choix « crédits API » gardé');
await page.evaluate(() => closeSheet()); await page.waitForTimeout(200);
await ecrire('Deuxième question'); await attendre(parti);
m = dernier().match(RE_DEMANDE); ok(m && m[4] === 'api', 'claude api : src=api');
// 3. GPT : pas de src ; transfert vers Claude : transfert puis src
await page.evaluate(() => choisirIA('gpt1')); await ecrire('Pour GPT'); await attendre(parti);
m = dernier().match(RE_DEMANDE); ok(m && m[2] === 'gpt1' && !m[4], 'gpt1 sans src');
await page.evaluate(() => transfererDemande(P.remarques[P.remarques.length - 1].id, 'claude', true)); await attendre(parti, 20000); await page.waitForTimeout(800);
m = dernier().match(RE_DEMANDE); ok(m && m[2] === 'claude' && m[3] && m[4] === 'api', 'transfert vers Claude : transfert + src : ' + dernier().slice(-120));
// 4. réponses : crédits API (avec coût) et Max
const ids = await page.evaluate(() => P.remarques.map(r => r.id));
const issue = '1';
g.comments[issue].push({ id: ++g.cid, login: 'github-actions[bot]', t: new Date().toISOString(), body: 'Réponse par l’API.\n\n<!-- carnet-cout v1 src=api modele=claude-opus-5-5 usd=0.4213 -->\n<!-- carnet-reponse v1 id=' + ids[1] + ' ia=claude -->' });
g.comments[issue].push({ id: ++g.cid, login: 'github-actions[bot]', t: new Date().toISOString(), body: 'Réponse par Max.\n\n<!-- carnet-cout v1 src=max -->\n<!-- carnet-reponse v1 id=' + ids[0] + ' ia=claude -->' });
await page.evaluate(() => actualiserReponses()); await attendre(() => !lectureRep); await page.waitForTimeout(400);
const bul = await page.evaluate(() => [...document.querySelectorAll('#rq-liste .bul.ia[data-rep-ia]')].map(b => ({ src: b.dataset.repSrc || '', nom: b.querySelector('.bul-ia-nom').textContent, meta: (b.nextElementSibling || {}).textContent || '', txt: b.innerText })));
const api = bul.find(b => b.txt.includes('par l’API')), max = bul.find(b => b.txt.includes('par Max'));
ok(api && api.nom === 'Claude (crédits API)' && /≈\s0,42\s\$/.test(api.meta) && !api.txt.includes('carnet-'), 'bulle API : nom, coût, marqueurs cachés ' + JSON.stringify(api));
ok(max && max.nom === 'Claude Max' && !/\$/.test(max.meta), 'bulle Max ' + JSON.stringify(max));
await page.evaluate(() => openQuiRepond()); await page.waitForTimeout(300);
const t2 = await page.evaluate(() => document.querySelector('[data-claude-src]').innerText);
ok(/Ce mois-ci\s:\s0,42\s\$\spour 1\sréponse/.test(t2) && /≈\s236\sréponses encore/.test(t2), 'dépenses du mois : ' + t2.replace(/\s+/g, ' ').slice(0, 160));
// 5. hors export, gardé après rechargement
ok(await page.evaluate(() => !JSON.stringify(P).includes('claude-src') && !JSON.stringify(P).includes('carnet-cout')), 'rien dans l’export');
await page.reload({ waitUntil: 'load' }); await page.waitForTimeout(600);
ok(await page.evaluate(() => claudeSrc()) === 'api', 'choix gardé après rechargement');
ok(errs.length === 0, 'aucune erreur JS : ' + errs.join(' | '));
await browser.close();
console.log(n - echecs + '/' + n + ' vérifications OK'); process.exit(echecs ? 1 : 0);
