// v7.47 : la réponse s'affiche dès qu'elle arrive. Lecture rapide (seulement ce qui a changé), rythme, rien ne bouge à l'écran pour rien ; et la liste des corrections dans les documents. Faux GitHub.
// Usage : node tests/reponse-rapide.mjs http://127.0.0.1:8765/   (Playwright et Chrome requis ; CAPTURES=dossier pour garder des images)
import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PW || '/opt/node22/lib/node_modules/playwright');
const BASE = process.argv[2] || 'http://127.0.0.1:8765/', REPO = 'test/remarques', CAP = process.env.CAPTURES;
const browser = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', headless: true });
let n = 0, echecs = 0; const ok = (nom, bon, detail = '') => { n++; if (!bon) echecs++; console.log((bon ? 'OK   ' : 'ÉCHEC') + ' · ' + nom + (!bon && detail ? ' · ' + detail : '')); };
const g = { issues: [], C: [], id: 1000, lectures: [], coupe: 0, docs: null }; let page;
const heure = async () => page.evaluate(() => Date.now()), iso = t => new Date(t).toISOString().slice(0, 19) + 'Z';
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: 'fr-FR', timezoneId: 'Asia/Shanghai', serviceWorkers: 'block' });
await ctx.route('**/*', async route => {
  const req = route.request(), u = new URL(req.url()), m = req.method(), p = u.pathname, h = req.headers();
  if (req.url().startsWith(BASE)) return route.continue(); if (u.host !== 'api.github.com') return route.abort();
  const json = (s, o, plus = {}) => route.fulfill({ status: s, contentType: 'application/json', headers: { 'access-control-allow-origin': '*', 'access-control-expose-headers': 'ETag', ...plus }, body: s === 304 ? '' : JSON.stringify(o) });
  if (m === 'POST' && p === `/repos/${REPO}/issues`) { const i = { number: g.issues.length + 1, body: JSON.parse(req.postData()).body }; g.issues.push(i); return json(201, { number: i.number, html_url: `https://github.com/${REPO}/issues/${i.number}` }); }
  if (m === 'POST' && /\/comments$/.test(p)) { const t = iso(await heure()), c = { id: ++g.id, issue: +p.split('/').at(-2), body: JSON.parse(req.postData()).body, login: 'test', cr: t, up: t }; g.C.push(c); return json(201, { id: c.id }); }
  if (m === 'GET' && p === `/repos/${REPO}/issues/comments`) {
    const s = u.searchParams.get('since') || '', L = g.C.filter(c => c.up >= s).sort((a, b) => b.up.localeCompare(a.up) || b.id - a.id), e = '"' + L.map(c => c.id + c.up).join() + '"', dit = h['if-none-match'] || '';
    g.lectures.push({ since: s, dit, n: L.length, rien: dit === e, t: await heure() }); if (g.coupe > 0) { g.coupe--; return route.abort(); }
    return dit === e ? json(304, null) : json(200, L.map(c => ({ id: c.id, body: c.body, issue_url: `https://api.github.com/repos/${REPO}/issues/${c.issue}`, user: { login: c.login }, created_at: c.cr, updated_at: c.up })), { etag: e }); }
  if (p.endsWith('/contents/documents/changements.json')) return g.docs ? json(200, g.docs) : json(404, {});
  if (m === 'GET') return json(200, p === `/repos/${REPO}` ? { private: true } : []);
  return json(404, {});
});
page = await ctx.newPage(); const erreurs = []; page.on('pageerror', e => erreurs.push(String(e)));
await page.clock.install({ time: new Date('2027-04-08T18:00:00+08:00') });
await page.goto(BASE, { waitUntil: 'load' }); await page.waitForTimeout(500);
await page.evaluate(r => { ghEcrire({ repo: r, jeton: 'github_pat_' + 'x'.repeat(40) }); choisirIA('claude'); showTab('ia'); }, REPO);
const passe = async ms => { for (let i = 0; i < ms; i += 1000) { await page.clock.runFor(1000); await page.waitForTimeout(25); } };
const bot = async (issue, body) => { const t = iso(await heure()); g.C.push({ id: ++g.id, issue, body, login: 'github-actions[bot]', cr: t, up: t }); }, lisible = t => t.replace(/[\s\u00a0\u202f\u2060]+/g, ' '), ecran = async () => lisible(await page.evaluate(() => document.querySelector('#rq-liste').innerText));
const ecrire = async t => { await page.evaluate(x => { document.querySelector('#rq-texte').innerText = x; ajoutRemarque(); }, t); await passe(2000); return page.evaluate(() => P.remarques[P.remarques.length - 1].id); };
// 1. un message part : lectures toutes les 4 secondes, la première en entier, les suivantes seulement sur ce qui a changé
g.C.push({ id: 900, issue: 99, body: 'autre discussion', login: 'test', cr: '2027-04-01T00:00:00Z', up: '2027-04-01T00:00:00Z' });
const id1 = await ecrire('On mange où ce soir ?'); g.lectures = []; await passe(17000);
ok('regarde toutes les 4 secondes', g.lectures.length >= 4 && g.lectures.length <= 5, g.lectures.length + ' lectures en 17 s');
ok('ne redemande que ce qui a changé', g.lectures.slice(1).every(l => l.since) && g.lectures.at(-1).rien, JSON.stringify(g.lectures));
ok('Claude : moins d’une minute annoncée', /moins d’une minute en général/.test(await ecran()));
// 2. il traite, puis il répond : affiché en 4 secondes au plus, et l'écran ne clignote pas entre-temps
await page.evaluate(() => { window.MVT = []; new MutationObserver(() => MVT.push(document.querySelector('#rq-statut').textContent)).observe(document.querySelector('#rq-statut'), { childList: true, characterData: true, subtree: true }); });
await passe(9000); ok('rien n’arrive : rien ne bouge à l’écran', await page.evaluate(() => MVT.length) === 0, await page.evaluate(() => MVT.join('|')));
await bot(1, 'Demande en cours\n<!-- carnet-routage v1 id=' + id1 + ' ia=claude etat=encours -->'); await passe(5000); ok('« traite la demande » en moins de 5 secondes', /Claude Max traite la demande/.test(await ecran()));
await bot(1, 'Chez **回民街**.\n\n[titre] Dîner halal en ville\n<!-- carnet-cout v1 src=max -->\n<!-- carnet-reponse v1 id=' + id1 + ' ia=claude -->'); await passe(5000);
ok('réponse affichée en moins de 5 secondes', /Chez .*回民街/.test(await ecran()) && await page.evaluate(() => etatDemande(P.remarques[0]).code) === 'repondu', (await ecran()).slice(-300));
ok('jamais « Vérification en cours » pendant l’attente', !(await page.evaluate(() => MVT.join('|'))).includes('en cours…'), await page.evaluate(() => MVT.join('|')));
ok('titre de la discussion reçu', /Dîner halal/.test(await page.evaluate(() => titreDisc(P.remarques[0])))); if (CAP) await page.screenshot({ path: CAP + '/reponse.png' });
g.lectures = []; await passe(20000); ok('plus rien d’attendu : le rythme retombe', g.lectures.length <= 1, g.lectures.length + ' lectures en 20 s');
// 3. une réponse modifiée ensuite remplace la première, sans doublon ; le bouton « Actualiser » relit tout
const id2 = await ecrire('Et demain ?'); await bot(1, 'Étape 1\n<!-- carnet-reponse v1 id=' + id2 + ' ia=claude -->'); await passe(6000); const c = g.C.at(-1);
const id3 = await ecrire('Merci, et après ?'); await passe(3000); c.body = c.body.replace('Étape 1', 'Étape 2'); c.up = iso(await heure()); await passe(6000);
ok('réponse modifiée : remplacée, pas doublée', /Étape 2/.test(await ecran()) && !/Étape 1/.test(await ecran()) && await page.evaluate(() => cacheRep.liste.length) === 2);
g.lectures = []; await page.evaluate(() => actualiserReponses()); await page.waitForTimeout(150); ok('« Actualiser » relit tout', g.lectures.length === 1 && !g.lectures[0].since);
// 4. réseau coupé un instant : la lecture suivante redemande tout ce qui a changé, sans « rien de neuf »
await passe(5000); g.coupe = 1; g.lectures = []; await passe(4000); const rate = await page.evaluate(() => document.querySelector('#rq-statut').textContent); await passe(4000);
ok('coupure : dite, puis reprise seule', /injoignable/.test(rate) && g.lectures.length >= 2 && !g.lectures[1].dit && !/injoignable/.test(await page.evaluate(() => document.querySelector('#rq-statut').textContent)), rate + JSON.stringify(g.lectures));
// 5. copie d'avant la 7.47 (sans numéros) : une lecture entière d'abord ; après trois minutes, toutes les 15 secondes ; après un quart d'heure, 45
await page.evaluate(() => { cacheRep.liste.forEach(x => delete x.k); }); g.lectures = []; await passe(9000); ok('ancienne copie : relue en entier une fois', !g.lectures[0].since && !!g.lectures[1].since, JSON.stringify(g.lectures));
await passe(170000); g.lectures = []; await passe(60000); ok('après trois minutes : toutes les 15 secondes', g.lectures.length >= 3 && g.lectures.length <= 5, g.lectures.length + ' en une minute');
await page.evaluate(() => { P.remarques.forEach(r => { r.t -= 9e5; if (r.te) r.te -= 9e5; }); }); await passe(16000); g.lectures = []; await passe(90000); ok('après un quart d’heure : toutes les 45 secondes, en entier', g.lectures.length === 2 && g.lectures.every(l => !l.since), JSON.stringify(g.lectures));
// 6. ChatGPT : délai différent
await page.evaluate(() => choisirIA('gpt1')); await ecrire('Pour ChatGPT'); ok('ChatGPT : quelques minutes', /GPT principal[^]*quelques minutes/.test(await ecran()));
// 7. ce que l'IA a corrigé dans les documents
await page.evaluate(() => openMemoire()); await passe(1000); ok('aucune correction : dit simplement', /rien pour l'instant/.test(await page.evaluate(() => document.querySelector('[data-docs]').innerText)));
g.docs = { n: 2, changements: [{ n: 1, jour: '2027-04-02', doc: 'CONTEXTE.md', ancien: 'pas attribuée', nouveau: 'double, 600 ¥ par mois', op: 'corrige' }, { n: 2, jour: '2027-04-05', doc: 'documents/xian-campus.md', nouveau: 'Cantine 45 : dîner dès <b>13 h</b>.', op: 'ajoute' }, { x: 1 }] };
await page.evaluate(() => closeSheet()); await passe(6000); await page.evaluate(() => openMemoire()); await passe(1000); await page.evaluate(() => { document.querySelector('[data-docs]').open = true; });
const D = lisible(await page.evaluate(() => document.querySelector('[data-docs]').innerText)); ok('corrections : la plus récente d’abord, avec l’ancienne ligne', /2 changements/.test(D) && D.indexOf('Cantine 45') < D.indexOf('double, 600 ¥') && /Xi'an Campus · 5 avril 2027/.test(D) && /Où tu en es · 2 avril 2027 · avant : « pas attribuée »/.test(D), D);
if (CAP) { await page.evaluate(() => document.querySelector('[data-docs]').scrollIntoView()); await page.waitForTimeout(200); await page.screenshot({ path: CAP + '/corrections.png' }); }
ok('effacé avec le jeton', await page.evaluate(() => { oublierReponses(); return !localStorage.getItem('carnet-chine-documents'); }));
ok('aucune erreur JS', erreurs.length === 0, erreurs.join(' | '));
await browser.close(); console.log(n - echecs + '/' + n + ' contrôles'); process.exit(echecs ? 1 : 0);
