// Synchro (v7.31) : le même carnet sur un téléphone et un ordinateur simulés, par un faux GitHub (interception de api.github.com).
// Vérifie qu'un changement passe, qu'un changement des deux côtés n'efface rien, que les coupures ne perdent ni ne doublent rien,
// et que rien ne part sans « Activer », ni vers un dépôt public. Dernière partie : ni jeton ni carnet dans les fichiers publics du dépôt.
// Usage : node tests/synchro.mjs http://127.0.0.1:8765/  (Chrome et Playwright requis) ; SEUL=3,4 pour ne rejouer que ces scénarios
import { createRequire } from 'module';
import { createHash } from 'crypto';
import { execSync } from 'child_process';
import fs from 'fs';
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PW || '/opt/node22/lib/node_modules/playwright');
const BASE = process.argv[2] || 'http://127.0.0.1:8765/', REPO = 'test/prive', JETON = 'github_pat_' + 'x'.repeat(40);
const DELAIS = { essais: [300, 300, 300, 300, 300], incertain: 500, delai: 1500, delaiPhoto: 1500, bail: 4000, sy: { note: 20, envoi: 60, ouvre: 80, actif: 250, calme: 250, repos: 250, occupe: 80, pause: 40, essais: [200, 200, 200, 200, 200] } };
const UA = { tel: 'Mozilla/5.0 (iPhone; CPU iPhone OS 26_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.1 Mobile/15E148 Safari/604.1', pc: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.1 Safari/605.1.15' };
const dormir = ms => new Promise(r => setTimeout(r, ms));
const browser = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', headless: true });
let echecs = 0, faits = 0; const erreurs = [];
const ok = (nom, c, detail) => { faits++; if (!c) echecs++; console.log((c ? 'OK    · ' : 'ÉCHEC · ') + nom + (c || detail === undefined ? '' : ' : ' + JSON.stringify(detail))); };
const sha1 = t => createHash('sha1').update(`blob ${Buffer.byteLength(t)}\0`).update(t).digest('hex');

// Le faux GitHub : un dépôt avec sa branche main, et la branche « synchro » quand l'app l'a créée. scen : ce qui arrive aux prochaines écritures.
function fauxGitHub() {
  const g = { prive: true, droits: true, jeton: true, txt: null, branche: false, passe: [], retard: 0, scen: [], log: [], issues: [], com: {}, cid: 100, autres: [], arbres: {}, fichiers: {}, puts: 0 };
  const poser = t => { if (g.txt !== null) g.passe.push(g.txt); g.txt = t; g.branche = true; g.puts++; };
  g.poser = poser; g.lire = () => JSON.parse(g.txt); g.val = k => (g.lire().k[k] || [])[1];
  g.handler = async route => {
    const req = route.request(), u = new URL(req.url()), m = req.method(), p = u.pathname, R = '/repos/' + REPO, H = { 'access-control-allow-origin': '*', 'access-control-expose-headers': 'ETag, Retry-After, X-RateLimit-Remaining' };
    if (m === 'OPTIONS') return route.fulfill({ status: 204, headers: Object.assign({ 'access-control-allow-headers': '*, Authorization, If-None-Match, Accept, Content-Type, X-GitHub-Api-Version', 'access-control-allow-methods': 'GET,POST,PUT,DELETE' }, H) });
    g.log.push(m + ' ' + p); const rep = (status, o, h) => route.fulfill({ status, contentType: 'application/json', headers: Object.assign({}, H, h), body: typeof o === 'string' ? o : JSON.stringify(o) }).catch(() => {});
    if (g.panne) return route.abort('connectionreset').catch(() => {});
    if (!g.jeton) return rep(401, { message: 'Bad credentials' });
    if (!p.startsWith(R)) { g.autres.push(p); return rep(404, {}); }
    const q = p.slice(R.length), corps = () => JSON.parse(req.postData() || '{}');
    if (m === 'GET' && q === '') return rep(200, { private: g.prive, full_name: REPO });
    if (q === '/contents/synchro/carnet.json') {
      if (m === 'GET') {
        if (u.searchParams.get('ref') !== 'synchro') { g.autres.push(p + u.search); return rep(404, {}); }
        if (!g.branche || g.txt === null) return rep(404, { message: 'No commit found for the ref synchro' });
        const t = g.retard && g.passe.length ? (g.retard--, g.passe[g.passe.length - 1]) : g.txt, s = sha1(t);
        if (g.sans304 && req.headers()['if-none-match']) return route.abort('failed').catch(() => {});
        if (req.headers()['if-none-match'] === `"${s}"`) return rep(304, '', { etag: `"${s}"` });
        return rep(200, t, { etag: `"${s}"` });
      }
      const c = corps(), b = g.scen.length ? g.scen.shift() : 'ok'; if (c.branch !== 'synchro') { g.autres.push('PUT ' + c.branch); return rep(422, {}); }
      if (!g.droits) return rep(403, { message: 'Resource not accessible by personal access token' });
      if (b === 'coupe-avant') return route.abort('connectionreset').catch(() => {}); if (b === '502') return rep(502, {});
      if (!g.branche) return rep(g.absente || 404, { message: 'Branch synchro not found' });
      if (b === 'autre-avant') g.poser(g.autre(g.txt));
      if (g.txt !== null && !c.sha) return rep(422, { message: '"sha" wasn\'t supplied.' }); if (g.txt !== null && c.sha !== sha1(g.txt)) return rep(409, { message: 'does not match' });
      const t = Buffer.from(c.content, 'base64').toString('utf8'); poser(t); if (b === 'coupe-apres') return route.abort('connectionreset').catch(() => {}); if (b === 'lent') await dormir(400); return rep(200, { content: { sha: sha1(t) } });
    }
    const ph = q.match(/^\/contents\/((synchro\/)?photos\/[\w.\/-]+\.jpg)$/);
    if (ph && m === 'GET') { if (ph[2] && u.searchParams.get('ref') !== 'synchro') g.autres.push(p + u.search); const f = g.fichiers[ph[1]]; return f ? route.fulfill({ status: 200, headers: H, contentType: 'application/vnd.github.raw+json', body: f }).catch(() => {}) : rep(404, {}); }
    if (ph && ph[2] && m === 'PUT') { const c = corps(); if (c.branch !== 'synchro') { g.autres.push('PUT ' + p); return rep(422, {}); } if (!g.branche) return rep(404, {}); if (g.fichiers[ph[1]]) return rep(422, { message: '"sha" wasn\'t supplied.' }); g.fichiers[ph[1]] = Buffer.from(c.content, 'base64'); return rep(201, {}); }
    if (q.startsWith('/git/') && m === 'POST') { const c = corps(); if (!g.droits) return rep(403, {});
      if (q === '/git/trees') { const s = sha1(JSON.stringify(c.tree)); g.arbre = c.tree; g.arbres[s] = c.tree[0].content; return rep(201, { sha: s }); }
      if (q === '/git/commits') { const s = sha1('commit' + c.tree); g.parents = c.parents; g.arbres[s] = g.arbres[c.tree]; return rep(201, { sha: s }); }
      if (q === '/git/refs') { if (g.course) { g.poser(g.course); g.course = null; } if (g.branche) return rep(422, { message: 'Reference already exists' }); if (c.ref !== 'refs/heads/synchro') { g.autres.push(c.ref); return rep(422, {}); } poser(g.arbres[c.sha]); return rep(201, {}); } }
    if (m === 'POST' && q === '/issues') { const c = corps(), n = g.issues.length + 1; g.issues.push(Object.assign({ number: n }, c)); return rep(201, { number: n, html_url: `https://github.com/${REPO}/issues/${n}` }); }
    if (m === 'POST' && /^\/issues\/\d+\/comments$/.test(q)) { const id = ++g.cid, n = +q.split('/')[2]; (g.com[n] ||= []).push({ id, body: corps().body }); return rep(201, { id }); }
    if (m === 'GET' && q.startsWith('/issues')) return rep(200, []);
    g.autres.push(m + ' ' + q); return rep(404, {});
  };
  return g;
}
async function ouvrir(g, type, opts = {}) {
  const ctx = opts.ctx || await browser.newContext(type === 'tel' ? { viewport: { width: 390, height: 844 }, userAgent: UA.tel, hasTouch: true, isMobile: true, serviceWorkers: 'block', locale: 'fr-FR' } : { viewport: { width: 1440, height: 900 }, userAgent: UA.pc, serviceWorkers: 'block', locale: 'fr-FR' });
  if (!opts.ctx) { await ctx.route('**/*', r => r.request().url().startsWith(BASE) ? r.continue() : r.abort()); await ctx.route('https://api.github.com/**', r => g.handler(r)); await ctx.addInitScript(d => { window.CARNET_TEST_DELAIS = d; }, DELAIS); }
  const p = await ctx.newPage(); p.on('pageerror', e => erreurs.push(type + ' : ' + e.message)); await p.goto(BASE + (opts.page || '')); if (!opts.page) await p.waitForFunction(() => typeof IA_PRET !== 'undefined' && IA_PRET); p.type_ = type; return p;
}
const relier = p => p.evaluate(([repo, jeton]) => { ghEcrire({ repo, jeton }); return syActiver(); }, [REPO, JETON]);
const jusqua = async (f, ms = 6000) => { const t = Date.now(); for (;;) { let r = false; try { r = await f(); } catch (e) {} if (r) return r; if (Date.now() - t > ms) return false; await dormir(40); } };
// tout est échangé : plus rien à envoyer nulle part, et chaque appareil a lu le dernier état
const calme = (g, ...P) => jusqua(async () => { const h = sha1(g.txt); for (const p of P) { const e = await p.evaluate(() => ({ s: syCopie().s, n: syAttend(), c: SY_COURS, m: syAttend(syNote() || { k: {} }) })); if (e.n || e.c || e.m || e.s !== h) return false; } return h === sha1(g.txt); });
const etat = p => p.evaluate(() => { const o = syPlat(cleanStoreV5(JSON.parse(JSON.stringify(P)))); return syJ(o); });
const pareils = async (a, b) => (await etat(a)) === (await etat(b));
const horsLigne = (p, v) => p.context().setOffline(v);
const SEUL = (process.env.SEUL || '').split(',').filter(Boolean).map(Number); let num = 0;
async function scenario(nom, f) {
  num++; if (SEUL.length && !SEUL.includes(num)) return; const g = fauxGitHub(), P = [], n = erreurs.length;
  try { await f(g, async (t, o) => { const p = await ouvrir(g, t, o); P.push(p); return p; }); } catch (e) { ok(num + ' ' + nom, false, String(e && e.message || e).slice(0, 400)); }
  if (g.autres.length) ok(num + ' aucune requête ailleurs que prévu', false, g.autres.slice(0, 5)); if (erreurs.length > n) ok(num + ' aucune erreur JavaScript', false, erreurs.slice(n, n + 3));
  for (const c of new Set(P.map(p => p.context()))) await c.close();
}
const T = (n, nom) => `${n} ${nom}`;

await scenario('rien ne part sans Activer', async (g, app) => {
  const tel = await app('tel'); await tel.evaluate(([repo, jeton]) => { ghEcrire({ repo, jeton }); setStatut('xian-001', 'envie'); saveNote('xian-001', 'à moi'); }, [REPO, JETON]); await dormir(700);
  ok(T(num, 'sans « Activer », aucune requête et aucune copie'), !g.log.length && await tel.evaluate(() => !localStorage.getItem(SY_COPIE) && !localStorage.getItem(SY_KEY)), g.log);
  g.absente = 422; await relier(tel); ok(T(num, 'premier envoi : la branche est créée même si GitHub dit autrement qu\'elle manque'), await jusqua(() => g.txt !== null) && g.val('statuts/xian-001').s === 'envie', g.log);
});

await scenario('première liaison par l\'écran, dans les deux sens', async (g, app) => {
  const tel = await app('tel'), pc = await app('pc');
  await tel.evaluate(([repo, jeton]) => { ghEcrire({ repo, jeton }); setStatut('xian-001', 'envie'); setStatut('xian-002', 'non'); P.notes['xian-001'] = 'goûter < 30 ¥'; addVisit('xian-003', '2026-12-20'); P.mine.push({ id: 'm-1', zh: '测试', acc: 'Lieu à moi', adresse: '', note: '', t: 5 });
    P.depenses.push(cleanDepense({ id: 'dp-a1', d: '2026-12-20', m: 12.5, dev: 'EUR', cat: 'repas', t: 7 })); P.budget.total = 6000; P.budget.t = 9; planAjouter('2027-03-05', 'f', 'xian-001', 'soir'); sejMaj('chengdu', { du: '2027-04-03', au: '2027-04-05', ok: true }); P.reglages.tail = '1234'; save(); renderCarnet(); }, [REPO, JETON]);
  await tel.evaluate(() => { showTab('carnet'); $('#toast').classList.remove('on'); undoFn = null; }); await tel.click('[data-menu=synchro]'); await tel.click('[data-sy-activer]'); await tel.waitForSelector('[data-sy-copier]');
  ok(T(num, 'téléphone : « Activer » crée la branche à part, sans historique'), await jusqua(() => g.txt !== null) && g.parents.length === 0 && g.arbre.length === 1 && g.arbre[0].path === 'synchro/carnet.json', g.log);
  ok(T(num, 'le fichier porte le carnet, jamais le jeton'), g.val('statuts/xian-001').s === 'envie' && g.val('notes/xian-001') === 'goûter < 30 ¥' && !g.txt.includes(JETON) && !g.txt.includes('github_pat'), Object.keys(g.lire().k));
  const code = await tel.evaluate(() => syCode());
  await pc.evaluate(() => { setStatut('xian-005', 'plus'); showTab('carnet'); $('#toast').classList.remove('on'); undoFn = null; }); await pc.evaluate(() => openSynchro()); await pc.fill('#sy-code', 'Bonjour ' + code + ' '); await pc.click('[data-sy-relier]');
  await pc.waitForSelector('[data-sy-stop]'); ok(T(num, 'ordinateur : le code collé relie, le carnet arrive'), await calme(g, tel, pc) && await pareils(tel, pc), [await etat(tel), await etat(pc)]);
  ok(T(num, 'le statut de l\'ordinateur est arrivé sur le téléphone'), await tel.evaluate(() => statutOf('xian-005') === 'plus'));
  const v = await pc.evaluate(() => ({ note: P.notes['xian-001'], t: visitesOf('xian-003').length, m: P.mine.length, d: P.depenses.length, b: P.budget.total, plan: (P.plan['2027-03-05'] || []).length, sej: sejOf('chengdu') && sejOf('chengdu').du, tail: P.reglages.tail, A: syAppareils().map(x => x[1].n).sort() }));
  ok(T(num, 'notes, tampons, lieux, dépenses, budget, semaine, voyage, réglages'), v.note === 'goûter < 30 ¥' && v.t === 1 && v.m === 1 && v.d === 1 && v.b === 6000 && v.plan === 1 && v.sej === '2027-04-03' && v.tail === '1234', v);
  ok(T(num, 'les deux appareils se voient'), v.A.join() === 'Mac,iPhone', v.A);
  const n = g.puts; await dormir(900); ok(T(num, 'au repos, plus aucune écriture'), g.puts === n, [n, g.puts]);
});

await scenario('changements chacun de son côté, hors ligne', async (g, app) => {
  const tel = await app('tel'), pc = await app('pc'); await tel.evaluate(() => { setStatut('xian-001', 'envie'); setStatut('xian-002', 'envie'); P.notes['xian-004'] = 'une\ndeux\ntrois'; addVisit('xian-003', '2026-12-20'); }); await relier(tel); await relier(pc); await calme(g, tel, pc);
  await horsLigne(tel, true); await horsLigne(pc, true);
  await tel.evaluate(() => { setStatut('xian-001', 'habitue'); P.notes['xian-004'] = 'zéro\nune\ndeux\ntrois'; addVisit('xian-006', '2026-12-21'); save(); }); await dormir(150);
  await pc.evaluate(() => { setStatut('xian-002', 'non'); P.notes['xian-004'] = 'une\ntrois\nquatre'; removeVisit('xian-003', visitesOf('xian-003')[0].t); P.depenses.push(cleanDepense({ id: 'dp-b1', d: '2026-12-21', m: 3, dev: 'CNY', cat: 'repas', t: Date.now() })); save(); }); await dormir(150);
  await horsLigne(tel, false); await horsLigne(pc, false); ok(T(num, 'au retour du réseau, les deux carnets sont les mêmes'), await calme(g, tel, pc) && await pareils(tel, pc));
  const v = await tel.evaluate(() => ({ a: statutOf('xian-001'), b: statutOf('xian-002'), n: P.notes['xian-004'], v3: visitesOf('xian-003').length, v6: visitesOf('xian-006').length, d: P.depenses.length, j: (syConf().j || []).length }));
  ok(T(num, 'chaque changement est passé'), v.a === 'habitue' && v.b === 'non' && v.v3 === 0 && v.v6 === 1 && v.d === 1, v);
  ok(T(num, 'la même note changée des deux côtés garde les lignes des deux'), v.n === 'zéro\nune\ntrois\nquatre', v.n); ok(T(num, 'rien à signaler'), v.j === 0, v.j);
});

await scenario('la même chose changée des deux côtés', async (g, app) => {
  const tel = await app('tel'), pc = await app('pc'); await tel.evaluate(() => { setStatut('xian-001', 'envie'); addVisit('xian-003', '2026-12-20'); P.mine.push({ id: 'm-1', zh: '测试', acc: 'Avant', adresse: '', note: '', t: 5 }); save(); sejMaj('chengdu', { du: '2027-04-03', au: '2027-04-05', ok: true, fait: { r0: 1 } }); }); await relier(tel); await relier(pc); await calme(g, tel, pc);
  await horsLigne(tel, true); await horsLigne(pc, true); const t = await tel.evaluate(() => visitesOf('xian-003')[0].t);
  await tel.evaluate(t => { setStatut('xian-001', 'habitue'); editVisit('xian-003', t, { note: 'soupe' }); P.mine[0].acc = 'Téléphone'; P.mine[0].note = 'note'; save(); sejMaj('chengdu', { fait: { r0: 1, r1: 1 } }); }, t); await dormir(150);
  await pc.evaluate(t => { setStatut('xian-001', 'non'); removeVisit('xian-003', t); P.mine[0].acc = 'Ordinateur'; P.mine[0].adresse = 'rue'; save(); sejMaj('chengdu', { du: '2027-04-10', au: '2027-04-12', fait: {} }); }, t); await dormir(150);
  await horsLigne(tel, false); await jusqua(() => g.val('statuts/xian-001').s === 'habitue'); await horsLigne(pc, false); ok(T(num, 'mêmes carnets à la fin'), await calme(g, tel, pc) && await pareils(tel, pc));
  const v = await pc.evaluate(() => ({ s: statutOf('xian-001'), v: visitesOf('xian-003').map(x => x.note), m: P.mine[0], sej: sejOf('chengdu'), j: syConf().j }));
  ok(T(num, 'statut : le plus récent gagne, l\'autre est dans le journal'), v.s === 'non' && v.j.some(x => x.k === 'statuts/xian-001' && x.p === 'habitue' && x.g === 'non'), v);
  ok(T(num, 'effacé d\'un côté, annoté de l\'autre : le tampon reste'), v.v.length === 1 && v.v[0] === 'soupe', v.v);
  ok(T(num, 'lieu à moi : chaque champ de son côté, le nom le plus récent'), v.m.acc === 'Ordinateur' && v.m.adresse === 'rue' && v.m.note === 'note', v.m);
  ok(T(num, 'voyage : les nouvelles dates, sans une case cochée pour les anciennes'), v.sej.du === '2027-04-10' && !(v.sej.fait || {}).r1, v.sej);
  await pc.evaluate(() => { closeSheet(); openSynchro(); }); ok(T(num, 'le journal se lit dans « Synchro »'), /remplacé « Habitué »/.test((await pc.textContent('[data-sy-journal]')).replace(/\u00a0/g, ' ')), await pc.textContent('[data-sy-journal]'));
});

await scenario('coupures pendant l\'envoi', async (g, app) => {
  const tel = await app('tel'), pc = await app('pc'); await tel.evaluate(() => { P.notes['xian-001'] = 'un'; save(); }); await relier(tel); await relier(pc); await calme(g, tel, pc);
  g.scen = ['coupe-avant']; await tel.evaluate(() => { P.notes['xian-001'] = 'un\ndeux'; save(); }); ok(T(num, 'coupé avant l\'arrivée : renvoyé'), await calme(g, tel, pc) && g.val('notes/xian-001') === 'un\ndeux');
  g.scen = ['coupe-apres']; await tel.evaluate(() => { P.notes['xian-001'] = 'un\ndeux\ntro'; save(); }); await jusqua(() => g.val('notes/xian-001').endsWith('tro')); await tel.evaluate(() => { P.notes['xian-001'] = 'un\ndeux\ntrois'; save(); });
  ok(T(num, 'réponse perdue, puis la note continue : pas de ligne en double'), await calme(g, tel, pc) && await pc.evaluate(() => P.notes['xian-001']) === 'un\ndeux\ntrois', g.val('notes/xian-001'));
  g.scen = ['coupe-apres']; await tel.evaluate(() => { P.depenses.push(cleanDepense({ id: 'dp-c1', d: '2026-12-21', m: 3, dev: 'CNY', cat: 'repas', t: Date.now() })); save(); }); await jusqua(() => !!g.val('depenses/dp-c1')); await tel.evaluate(() => { budRetirer('dp-c1'); });
  ok(T(num, 'dépense envoyée sans réponse puis retirée : elle ne revient pas'), await calme(g, tel, pc) && !(await tel.evaluate(() => P.depenses.length)) && !(await pc.evaluate(() => P.depenses.length)), g.val('depenses/dp-c1'));
  g.scen = ['502', '502']; await pc.evaluate(() => setStatut('xian-009', 'envie')); ok(T(num, 'GitHub en panne un moment : ça part quand il revient'), await calme(g, tel, pc) && await tel.evaluate(() => statutOf('xian-009')) === 'envie');
  g.panne = true; await pc.evaluate(() => setStatut('xian-010', 'envie')); await jusqua(() => pc.evaluate(() => !!syConf().err)); const e = await pc.evaluate(() => syEtat()); g.panne = false; ok(T(num, 'l\'écran le dit'), e.cls === 'att' && /ne répond pas/.test(e.t), e); await calme(g, tel, pc);
  g.sans304 = true; await pc.evaluate(() => setStatut('xian-012', 'envie')); ok(T(num, 'un réseau qui casse les réponses « rien de neuf » : le fichier entier est relu, ça passe'), await jusqua(() => tel.evaluate(() => statutOf('xian-012') === 'envie'))); g.sans304 = false; await calme(g, tel, pc);
  g.scen = ['lent']; await tel.evaluate(() => { P.notes['xian-002'] = 'a'; save(); }); await jusqua(() => g.val('notes/xian-002') === 'a'); await tel.evaluate(() => { delete P.notes['xian-002']; P.notes['xian-003'] = 'pendant'; save(); });
  ok(T(num, 'changé pendant l\'envoi : l\'effacement passe aussi'), await calme(g, tel, pc) && await pc.evaluate(() => !P.notes['xian-002'] && P.notes['xian-003'] === 'pendant'), g.txt);
});

await scenario('deux écritures en même temps', async (g, app) => {
  const tel = await app('tel'), pc = await app('pc'); await relier(tel); await relier(pc); await calme(g, tel, pc);
  for (let i = 0; i < 6; i++) await Promise.all([tel.evaluate(i => setStatut('xian-01' + i, 'envie'), i), pc.evaluate(i => setStatut('xian-02' + i, 'plus'), i), dormir(90)]);
  ok(T(num, 'rafale des deux côtés : tout arrive partout'), await calme(g, tel, pc) && await pareils(tel, pc) && await tel.evaluate(() => Object.keys(P.statuts).length) === 12, await tel.evaluate(() => P.statuts));
  g.autre = t => { const o = JSON.parse(t); o.k['statuts/xian-030'] = [Date.now(), { s: 'envie', t: Date.now() }]; return JSON.stringify(o); }; g.scen = ['autre-avant']; await tel.evaluate(() => setStatut('xian-031', 'envie'));
  ok(T(num, '409 : on relit, on réunit, on renvoie'), await calme(g, tel, pc) && await pc.evaluate(() => statutOf('xian-030') === 'envie' && statutOf('xian-031') === 'envie'));
  await tel.evaluate(() => { P.notes['xian-001'] = 'v1'; save(); }); await calme(g, tel, pc); await tel.evaluate(() => { P.notes['xian-001'] = 'v2'; save(); }); await calme(g, tel, pc); g.retard = 3; await dormir(900);
  ok(T(num, 'une lecture en retard de GitHub ne ramène pas l\'ancien texte'), await tel.evaluate(() => P.notes['xian-001']) === 'v2' && await pc.evaluate(() => P.notes['xian-001']) === 'v2');
});

await scenario('branche créée par l\'autre au même moment', async (g, app) => {
  const tel = await app('tel'); g.course = JSON.stringify({ app: 'carnet-chine-synchro', v: 1, a: { autre: { n: 'Mac', t: Date.now() } }, k: { 'statuts/xian-040': [5, { s: 'envie', t: 5 }] } }); await tel.evaluate(() => setStatut('xian-041', 'envie')); await relier(tel);
  ok(T(num, 'les deux carnets sont réunis'), await calme(g, tel) && g.val('statuts/xian-040').s === 'envie' && g.val('statuts/xian-041').s === 'envie' && await tel.evaluate(() => statutOf('xian-040')) === 'envie');
});

await scenario('première liaison de deux carnets déjà remplis', async (g, app) => {
  const tel = await app('tel'), pc = await app('pc');
  await tel.evaluate(() => { P.statuts['xian-001'] = { s: 'envie', t: 1000 }; P.statuts['xian-002'] = { s: 'envie', t: 5000 }; P.notes['xian-001'] = 'du téléphone'; P.notes['xian-002'] = 'pareil'; P.visites['xian-003'] = [{ d: '2026-11-02', note: '' }, { d: '2026-11-02', note: 'deux' }]; P.voyages.chengdu = { t: 5, passes: [{ du: '2026-01-01', au: '2026-01-02', v: ['chengdu'] }] }; P.reglages.campus = 'youyi'; P.reglages.campusT = 50; P.recent = ['a', 'b']; save(); });
  await pc.evaluate(() => { P.statuts['xian-001'] = { s: 'non', t: 2000 }; P.statuts['xian-002'] = { s: 'plus', t: 4000 }; P.notes['xian-001'] = 'de l\'ordinateur'; P.notes['xian-002'] = 'pareil'; P.visites['xian-003'] = [{ d: '2026-11-02', note: '' }, { d: '2026-11-02', note: 'deux' }]; P.voyages.chengdu = { t: 5, passes: [{ du: '2026-02-01', au: '2026-02-02', v: ['chengdu'] }] }; P.recent = ['b', 'c']; save(); });
  await relier(tel); await relier(pc); ok(T(num, 'mêmes carnets'), await calme(g, tel, pc) && await pareils(tel, pc));
  const v = await tel.evaluate(() => ({ a: statutOf('xian-001'), b: statutOf('xian-002'), n: P.notes['xian-001'], n2: P.notes['xian-002'], v: visitesOf('xian-003').length, p: P.voyages.chengdu.passes.length, c: P.reglages.campus, r: P.recent }));
  ok(T(num, 'statuts : le plus récent de chaque ; notes réunies ; tampons sans heure pas doublés'), v.a === 'non' && v.b === 'envie' && v.n.includes('du téléphone') && v.n.includes('de l\'ordinateur') && v.n2 === 'pareil' && v.v === 2 && v.p === 2 && v.c === 'youyi' && v.r.slice().sort().join() === 'a,b,c', v);
});

await scenario('messages aux IA', async (g, app) => {
  const tel = await app('tel'), pc = await app('pc'); await relier(tel); await relier(pc); await calme(g, tel, pc);
  await horsLigne(tel, true); await tel.evaluate(() => { showTab('ia'); $('#rq-texte').innerText = 'Quel resto ce soir ?'; ajoutRemarque(); }); await dormir(300); ok(T(num, 'un message pas encore parti reste sur son appareil'), await pc.evaluate(() => P.remarques.length) === 0);
  await horsLigne(tel, false); await jusqua(() => g.issues.length === 1); ok(T(num, 'parti une fois, il se voit sur l\'autre appareil'), await jusqua(() => pc.evaluate(() => P.remarques.length === 1 && P.remarques[0].etat === 'envoyee' && P.remarques[0].issue === 1)) && await calme(g, tel, pc), await pc.evaluate(() => P.remarques));
  await pc.evaluate(() => { showTab('ia'); rouvrirDiscussion(P.remarques[0].id); $('#rq-texte').innerText = 'Et demain ?'; ajoutRemarque(); }); ok(T(num, 'l\'ordinateur continue la même discussion'), await jusqua(() => (g.com[1] || []).length === 1) && await jusqua(() => tel.evaluate(() => P.remarques.length === 2)), g.log.slice(-6));
  await calme(g, tel, pc); await dormir(600); ok(T(num, 'aucun envoi en double'), g.issues.length === 1 && g.com[1].length === 1 && await pareils(tel, pc));
  await tel.evaluate(() => { vuEcrire({ rep: 777, lus: { 1: 888 } }); }); await calme(g, tel, pc); ok(T(num, 'lu ici, lu là-bas'), await jusqua(() => pc.evaluate(() => vuLire().rep === 777 && vuLire().lus[1] === 888)));
});

await scenario('refus', async (g, app) => {
  const tel = await app('tel'); g.prive = false; await tel.evaluate(() => { setStatut('xian-001', 'envie'); }); await relier(tel); await dormir(500);
  ok(T(num, 'dépôt public : rien n\'est écrit et la synchro s\'arrête'), g.txt === null && !g.log.some(l => l.startsWith('PUT') || l.startsWith('POST')) && await tel.evaluate(() => !syOn() && /public/.test(syLigne())), [g.log, await tel.evaluate(() => syLigne())]);
  await tel.evaluate(() => { showTab('carnet'); openSynchro(); }); ok(T(num, 'l\'écran dit pourquoi'), /est public/.test(await tel.textContent('[data-sy]')));
  g.prive = true; g.droits = false; await relier(tel); ok(T(num, 'jeton sans « Contents » : la raison exacte'), /Contents/.test(await tel.evaluate(() => syEtat().t)) && g.txt === null, await tel.evaluate(() => syEtat()));
  g.droits = true; await calme(g, tel); const n = g.puts; g.prive = false; await tel.evaluate(() => setStatut('xian-002', 'envie')); await jusqua(() => tel.evaluate(() => !syOn())); await dormir(300);
  ok(T(num, 'dépôt rendu public plus tard : l\'envoi suivant ne part pas'), g.puts === n && await tel.evaluate(() => !syOn()), [n, g.puts]);
  g.prive = true; await relier(tel); await calme(g, tel); g.jeton = false; await tel.evaluate(() => setStatut('xian-003', 'envie')); await jusqua(() => tel.evaluate(() => /expiré/.test(syEtat().t))); ok(T(num, 'jeton expiré : dit, et rien n\'est perdu'), await tel.evaluate(() => syAttend() === 1 && /expiré/.test(syEtat().t)), await tel.evaluate(() => syEtat()));
  g.jeton = true; ok(T(num, 'il repart quand le jeton marche'), await calme(g, tel) && g.val('statuts/xian-003').s === 'envie');
});

await scenario('tout effacer, arrêter, reprendre', async (g, app) => {
  const tel = await app('tel'), pc = await app('pc'); await tel.evaluate(() => { for (let i = 10; i < 40; i++) setStatut('xian-0' + i, 'envie'); P.notes['xian-001'] = 'n'; save(); }); await relier(tel); await relier(pc); await calme(g, tel, pc); const n = g.puts;
  await pc.evaluate(() => { showTab('carnet'); openWipe(); }); ok(T(num, '« Tout effacer » annonce que l\'autre appareil garde tout'), /autre appareil/.test(await pc.textContent('#sheet')));
  await pc.evaluate(() => wipeAll()); await dormir(600); ok(T(num, 'effacé ici seulement'), await pc.evaluate(() => !Object.keys(P.statuts).length && !syOn()) && g.puts === n && await tel.evaluate(() => Object.keys(P.statuts).length) === 30);
  await pc.click('#toastUndo'); await jusqua(() => pc.evaluate(() => syOn())); ok(T(num, '« Annuler » remet le carnet et la synchro'), await pc.evaluate(() => Object.keys(P.statuts).length === 30 && syOn()) && await calme(g, tel, pc) && await pareils(tel, pc));
  await pc.evaluate(() => wipeAll()); await dormir(200); await pc.reload(); await pc.waitForFunction(() => IA_PRET); await dormir(400); ok(T(num, 'effacé pour de bon : rien ne revient tout seul'), await pc.evaluate(() => !Object.keys(P.statuts).length));
  await relier(pc); ok(T(num, 'relié à nouveau : le carnet revient'), await calme(g, tel, pc) && await pareils(tel, pc) && await pc.evaluate(() => Object.keys(P.statuts).length) === 30);
  await pc.evaluate(() => syArrete()); await pc.evaluate(() => { delete P.notes['xian-001']; save(); }); await tel.evaluate(() => setStatut('xian-050', 'plus')); await calme(g, tel); await dormir(400); ok(T(num, 'arrêtée ici : rien n\'entre ni ne sort'), await pc.evaluate(() => !statutOf('xian-050')) && g.val('notes/xian-001') === 'n');
  await relier(pc); ok(T(num, 'reprise : les changements faits entre-temps passent, effacements compris'), await calme(g, tel, pc) && await pareils(tel, pc) && await tel.evaluate(() => !P.notes['xian-001']) && await pc.evaluate(() => statutOf('xian-050')) === 'plus');
});

await scenario('carnet vidé, illisible, ou écrit par la version classique', async (g, app) => {
  const tel = await app('tel'); await tel.evaluate(() => { for (let i = 10; i < 40; i++) setStatut('xian-0' + i, 'envie'); P.notes['xian-001'] = 'prix < 30 ¥'; P.voyages.chengdu = { t: 5, passes: [{ du: '2026-01-01', au: '2026-01-02', v: ['chengdu'] }] }; P.reglages.campus = 'youyi'; P.reglages.campusT = 50; save(); }); await relier(tel); await calme(g, tel); const avant = await etat(tel), n = g.puts, ctx = tel.context();
  for (const [nom, f] of [['vidé', () => localStorage.removeItem('carnet-chine-v5')], ['illisible', () => localStorage.setItem('carnet-chine-v5', '{"v":5,"statuts":{"xi')]]) { await tel.evaluate(f); await tel.reload(); await tel.waitForFunction(() => IA_PRET); await dormir(500); ok(T(num, 'carnet ' + nom + ' : la copie le rend, rien n\'est effacé sur GitHub'), await etat(tel) === avant && g.val('statuts/xian-010') && g.puts === n, [await tel.evaluate(() => Object.keys(P.statuts).length), g.puts - n]); }
  const cl = await app('tel', { ctx, page: 'classique/' }); await cl.waitForFunction(() => typeof P !== 'undefined' && typeof save === 'function'); const perdu = await cl.evaluate(() => { P.statuts['xian-060'] = { s: 'envie', t: Date.now() }; save(); const o = JSON.parse(localStorage.getItem('carnet-chine-v5')); return !(o.voyages.chengdu || {}).passes && !o.reglages.w; }); await cl.close();
  await tel.reload(); await tel.waitForFunction(() => IA_PRET); await calme(g, tel); const v = await tel.evaluate(() => ({ p: (P.voyages.chengdu.passes || []).length, n: P.notes['xian-001'], s: statutOf('xian-060'), t: P.reglages.campusT }));
  ok(T(num, 'la version classique ne fait rien perdre (elle, elle perdait)'), perdu && v.p === 1 && v.n === 'prix < 30 ¥' && v.s === 'envie' && v.t === 50 && g.val('voyages/chengdu').passes.length === 1 && g.val('statuts/xian-060').s === 'envie', [perdu, v]);
});

await scenario('deux onglets sur le même ordinateur', async (g, app) => {
  const a = await app('pc'), b = await app('pc', { ctx: a.context() }), tel = await app('tel'); await relier(a); await relier(tel); await calme(g, a, tel);
  await a.evaluate(() => setStatut('xian-001', 'envie')); ok(T(num, 'l\'autre onglet suit'), await jusqua(() => b.evaluate(() => statutOf('xian-001') === 'envie')));
  await b.evaluate(() => { P.notes['xian-002'] = 'onglet b'; save(); }); await a.evaluate(() => setStatut('xian-003', 'plus')); ok(T(num, 'aucun onglet n\'écrase l\'autre'), await calme(g, a, tel) && await jusqua(async () => (await pareils(a, b)) && (await pareils(a, tel))) && await tel.evaluate(() => P.notes['xian-002'] === 'onglet b' && statutOf('xian-003') === 'plus' && statutOf('xian-001') === 'envie'), [await etat(a), await etat(b), await etat(tel)]);
  await tel.evaluate(() => { setStatut('xian-001', 'non'); }); ok(T(num, 'reçu une fois, vu dans les deux'), await jusqua(async () => await a.evaluate(() => statutOf('xian-001')) === 'non' && await b.evaluate(() => statutOf('xian-001')) === 'non'));
  const n = g.puts; await dormir(900); ok(T(num, 'pas d\'aller-retour sans fin'), g.puts === n, g.puts - n);
});

await scenario('ne dérange pas', async (g, app) => {
  const tel = await app('tel'), pc = await app('pc'); await relier(tel); await relier(pc); await calme(g, tel, pc);
  await pc.evaluate(() => { $('#toast').classList.remove('on'); undoFn = null; openFiche('xian-001'); }); await pc.evaluate(() => { document.querySelectorAll('#sheet details').forEach(d => { d.open = true; }); }); await pc.focus('#f-note'); await pc.keyboard.type('je suis en train'); await tel.evaluate(() => { setStatut('xian-001', 'envie'); P.notes['xian-001'] = 'du téléphone'; save(); }); await calme(g, tel); await dormir(700);
  ok(T(num, 'rien ne bouge pendant que tu écris'), await pc.evaluate(() => $('#f-note').value === 'je suis en train' && document.activeElement === $('#f-note') && !P.notes['xian-001']));
  await pc.evaluate(() => $('#f-note').blur()); await jusqua(() => pc.evaluate(() => !undoFn && !!P.notes['xian-001'])); ok(T(num, 'ensuite, les deux textes sont là'), await calme(g, tel, pc) && await tel.evaluate(() => P.notes['xian-001'].includes('je suis en train') && P.notes['xian-001'].includes('du téléphone')), g.val('notes/xian-001'));
  ok(T(num, 'la fiche ouverte montre ce qui est arrivé'), await jusqua(() => pc.evaluate(() => $('#f-note').value.includes('du téléphone') && $('#sheet').classList.contains('on'))));
  await pc.evaluate(() => { closeSheet(); showTab('guides'); $('#s-guides').scrollTop = 400; }); const y = await pc.evaluate(() => $('#s-guides').scrollTop); await tel.evaluate(() => setStatut('xian-008', 'envie')); await calme(g, tel, pc); ok(T(num, 'la page garde sa place'), await pc.evaluate(() => $('#s-guides').scrollTop) === y, [y, await pc.evaluate(() => $('#s-guides').scrollTop)]);
  ok(T(num, 'un mot discret dit ce qui est arrivé'), /Reçu de ton iPhone : 1 statut/.test((await pc.textContent('#toastTxt')).replace(/\u00a0/g, ' ')), await pc.textContent('#toastTxt'));
});

await scenario('versions différentes', async (g, app) => {
  const tel = await app('tel'); await tel.evaluate(() => { setStatut('xian-001', 'envie'); }); await relier(tel); await calme(g, tel);
  const o = g.lire(); o.k['statuts/xian-001'] = [Date.now() + 10, { s: 'plus', t: Date.now(), couleur: 'bleu' }]; o.k['nouveau/x'] = [Date.now(), { z: 1 }]; o.k['statuts/__proto__'] = [5, { s: 'non', t: 5 }]; g.poser(JSON.stringify(o)); await calme(g, tel); ok(T(num, 'ce que cette version ne connaît pas n\'est pas effacé'), await tel.evaluate(() => statutOf('xian-001')) === 'plus' && g.val('nouveau/x').z === 1);
  await tel.evaluate(() => setStatut('xian-001', 'habitue')); await calme(g, tel); ok(T(num, 'même après un changement ici'), g.val('statuts/xian-001').s === 'habitue' && g.val('statuts/xian-001').couleur === 'bleu' && g.val('nouveau/x').z === 1, g.val('statuts/xian-001'));
  const q = g.lire(); q.v = 2; g.poser(JSON.stringify(q)); const n = g.puts; await tel.evaluate(() => setStatut('xian-002', 'envie')); await jusqua(() => tel.evaluate(() => /version plus récente/.test(syEtat().t))); ok(T(num, 'format plus récent : l\'app demande sa mise à jour et n\'écrase rien'), g.puts === n && await tel.evaluate(() => /version plus récente/.test(syEtat().t)), await tel.evaluate(() => syEtat()));
});

await scenario('photos de lieux', async (g, app) => {
  const tel = await app('tel'), pc = await app('pc'), mettre = (p, id, c) => p.evaluate(async ([id, c]) => { const k = document.createElement('canvas'); k.width = 60; k.height = 40; const x = k.getContext('2d'); x.fillStyle = c; x.fillRect(0, 0, 60, 40); const b = await new Promise(ok => k.toBlob(ok, 'image/jpeg', .8)); await lphMettre(id, b); await lphCharger(); return syEmpreinte(await b.arrayBuffer()); }, [id, c]);
  const ici = (p, id) => p.evaluate(async id => { const b = (await lphTous())[id]; return b && MESPH[id] ? syEmpreinte(await b.arrayBuffer()) : ''; }, id), nb = () => Object.keys(g.fichiers).length;
  const a = await mettre(tel, 'xian-003', 'red'); await relier(tel); await relier(pc);
  ok(T(num, 'une photo déjà là passe sur l\'autre appareil, à l\'identique'), await jusqua(async () => await ici(pc, 'xian-003') === a) && !!g.fichiers['synchro/photos/' + a + '.jpg'], Object.keys(g.fichiers));
  const b = await mettre(pc, 'xian-003', 'blue'); ok(T(num, 'remplacée sur l\'ordinateur : le téléphone suit'), await jusqua(async () => await ici(tel, 'xian-003') === b));
  await calme(g, tel, pc); await tel.evaluate(async () => { await lphMettre('xian-003', null); await lphCharger(); }); ok(T(num, 'retirée sur le téléphone : l\'ordinateur suit'), await jusqua(async () => !(await ici(pc, 'xian-003')) && await pc.evaluate(() => !MESPH['xian-003'])));
  await calme(g, tel, pc); await horsLigne(tel, true); await horsLigne(pc, true); const c = await mettre(tel, 'xian-004', 'green'); await dormir(60); const d = await mettre(pc, 'xian-004', 'gold'); await horsLigne(tel, false); await jusqua(() => g.val('photos/xian-004') === c); await horsLigne(pc, false);
  ok(T(num, 'deux photos pour le même lieu : les deux appareils montrent la même, l\'autre reste dans le dépôt et le journal'), await jusqua(async () => { const x = await ici(tel, 'xian-004'); return x && x === await ici(pc, 'xian-004') && x === g.val('photos/xian-004'); }) && !!g.fichiers['synchro/photos/' + c + '.jpg'] && !!g.fichiers['synchro/photos/' + d + '.jpg'] && await pc.evaluate(() => (syConf().j || []).some(x => x.c === 'photos')), [await ici(tel, 'xian-004'), await ici(pc, 'xian-004'), c, d]);
  g.fichiers['photos/2026-12/x.jpg'] = g.fichiers['synchro/photos/' + a + '.jpg']; await tel.evaluate(() => { P.remarques.push(cleanRemarque({ id: 'r-ph1', fiche: '', nom: '', texte: 'Photo', date: '2026-12-20', t: Date.now() - 9e5, etat: 'envoyee', url: 'https://github.com/test/prive/issues/7', num: 7, photos: [{ id: 'ph-abc123', path: 'photos/2026-12/x.jpg' }] })); save(); });
  await jusqua(() => pc.evaluate(() => P.remarques.length === 1)); await calme(g, tel, pc); const mini = await pc.evaluate(async () => { const i = document.createElement('img'); i.dataset.ph = 'ph-abc123'; document.body.append(i); await phRemplir(); return i.src; }); ok(T(num, 'photo envoyée aux IA depuis le téléphone : sa vignette se voit sur l\'ordinateur'), mini.startsWith('blob:'), mini);
  await calme(g, tel, pc); g.prive = false; const n = nb(); await mettre(tel, 'xian-005', 'pink'); await jusqua(() => tel.evaluate(() => !syOn())); await dormir(300); ok(T(num, 'dépôt devenu public : la photo reste sur l\'appareil'), nb() === n && !(await tel.evaluate(() => syOn())) && !!(await ici(tel, 'xian-005')));
});

// Le cas de départ : un vrai carnet sur le téléphone, un ordinateur vide, ou avec des essais dont on ne veut plus. Dans tous les ordres, le téléphone garde tout
await scenario('téléphone déjà rempli, ordinateur à remplir', async (g, app) => {
  const plein = p => p.evaluate(() => { P = cleanStoreV5({ v: 5, statuts: { 'xian-001': { s: 'envie', t: 5e11 }, 'xian-002': { s: 'habitue', t: 6e11 }, 'chengdu-R1': { s: 'plus', t: 7e11 } }, visites: { 'xian-003': [{ d: '2026-12-01', note: 'bon', t: 8e11 }] }, notes: { 'xian-001': 'ligne 1\nligne 2' }, mine: [{ id: 'm-1', zh: '回民街', acc: 'Mon coin', adresse: 'rue', note: 'n', t: 9e11 }], depenses: [{ id: 'dp-1', d: '2026-12-02', m: 12.5, dev: 'CNY', cat: 'repas', t: 9e11 }], check: { alipay: 1 }, budget: { total: 6000, taux: 7.5, dev: 'CNY', t: 9e11 } }); save(); sejMaj('chengdu', { du: '2027-04-03', au: '2027-04-05', ok: true, fait: { r0: 1 } }); renderAll(); return 1; });
  const essais = p => p.evaluate(() => { setStatut('xian-001', 'non'); P.notes['xian-001'] = 'essai'; P.depenses.push(cleanDepense({ id: 'dp-essai', d: '2026-12-22', m: 1, dev: 'CNY', cat: 'repas', t: Date.now() })); save(); }), rien = p => p.evaluate(() => !Object.keys(P.statuts).length && !Object.keys(P.notes).length && !P.depenses.length);
  const nouveau = () => { Object.assign(g, { txt: null, branche: false, passe: [], fichiers: {} }); };
  { const tel = await app('tel'), pc = await app('pc'); await plein(tel); const av = await etat(tel); await relier(tel); await relier(pc); await calme(g, tel, pc); ok(T(num, 'téléphone d\'abord, puis ordinateur vide : tout arrive, le téléphone n\'a pas bougé'), await etat(tel) === av && await etat(pc) === av);
    await pc.evaluate(() => wipeAll()); await dormir(500); ok(T(num, '« Tout effacer » sur l\'ordinateur déjà relié : le téléphone et GitHub gardent tout'), await rien(pc) && await etat(tel) === av && g.val('statuts/xian-002').s === 'habitue' && !(await pc.evaluate(() => syOn())));
    await relier(pc); await calme(g, tel, pc); ok(T(num, 'relié de nouveau : tout revient sur l\'ordinateur'), await etat(pc) === av && await etat(tel) === av); }
  nouveau(); { const tel = await app('tel'), pc = await app('pc'); await plein(tel); const av = await etat(tel); await relier(pc); await calme(g, pc); await relier(tel); await calme(g, tel, pc); ok(T(num, 'ordinateur vide d\'abord, puis téléphone : pareil'), await etat(tel) === av && await etat(pc) === av); }
  nouveau(); { const tel = await app('tel'), pc = await app('pc'); await plein(tel); await essais(pc); const av = await etat(tel); await relier(tel); await pc.evaluate(() => openSynchro()); await tel.evaluate(() => { closeSheet(); syArrete(); openSynchro(); });
    ok(T(num, 'l\'écran prévient sur l\'ordinateur, pas sur le téléphone'), /déjà 3 éléments/.test(await pc.textContent('#sheet')) && !(await tel.$('[data-sy-deja]'))); await relier(tel); await pc.evaluate(() => { openWipe(); wipeAll(); }); await relier(pc); await calme(g, tel, pc); ok(T(num, 'des essais sur l\'ordinateur, « Tout effacer », puis relié : exactement le carnet du téléphone'), await etat(tel) === av && await etat(pc) === av); }
  nouveau(); { const tel = await app('tel'), pc = await app('pc'); await plein(tel); await essais(pc); await relier(tel); await relier(pc); await calme(g, tel, pc); const v = await tel.evaluate(() => ({ s: statutOf('xian-001'), n: P.notes['xian-001'], d: P.depenses.map(x => x.id).sort().join(), j: (syConf().j || []).length })); ok(T(num, 'des essais gardés sur l\'ordinateur : les deux carnets se réunissent'), await pareils(tel, pc) && v.n.includes('ligne 1\nligne 2') && v.n.includes('essai') && v.d === 'dp-1,dp-essai', v); console.log('        sans remise à zéro, le téléphone montre : ' + JSON.stringify(v)); }
});

// Trois appareils, des changements tirés au sort, le réseau qui coupe avant ou après l'écriture, des lectures en retard : à la fin, le même carnet partout, rien de perdu, rien de revenu. GRAINE=n pour un autre tirage
await scenario('au hasard', async (g, app) => {
  const D = [await app('tel'), await app('pc'), await app('tel')], tours = +(process.env.TOURS || 90), plus = new Set(), moins = new Set(), dep = new Set(), depOff = new Set(), off = [false, false, false]; let sd = (+process.env.GRAINE || 1) * 7919, n = 0;
  const al = m => { sd = (sd + 0x6D2B79F5) | 0; let t = Math.imul(sd ^ (sd >>> 15), 1 | sd); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % m; };
  for (const [i, p] of D.entries()) { await p.evaluate(i => { P.notes['xian-00' + (i + 1)] = `[dep-${i}]`; save(); }, i); plus.add(`[dep-${i}]`); }
  await Promise.all(D.map(relier));
  for (let x = 0; x < tours; x++) {
    const i = al(3), p = D[i], op = al(10), k = 'xian-00' + (1 + al(4)), id = `${i}-${++n}`;
    if (op < 4) { await p.evaluate(([k, l, haut]) => { const L = (P.notes[k] || '').split('\n').filter(Boolean); L.splice(haut ? 0 : L.length, 0, l); P.notes[k] = L.join('\n'); save(); }, [k, `[${id}]`, al(2)]); plus.add(`[${id}]`); }
    else if (op === 4) { const l = await p.evaluate(k => { const L = (P.notes[k] || '').split('\n').filter(Boolean), l = L.shift(); if (!l) return ''; if (L.length) P.notes[k] = L.join('\n'); else delete P.notes[k]; save(); return l; }, k); if (l) moins.add(l); }
    else if (op === 5 || op === 6) { await p.evaluate(id => { P.depenses.push(cleanDepense({ id: 'dp-' + id, d: '2026-12-21', m: 3, dev: 'CNY', cat: 'repas', t: Date.now() })); save(); }, id); dep.add('dp-' + id); }
    else if (op === 7) { const y = await p.evaluate(() => { const y = P.depenses[P.depenses.length - 1]; if (y) budRetirer(y.id); return y && y.id; }); if (y) depOff.add(y); }
    else if (op === 8) { off[i] = !off[i]; await horsLigne(p, off[i]); } else g.scen.push(['coupe-avant', 'coupe-apres', 'coupe-apres', '502', 'lent'][al(5)]);
    if (al(4) === 0) await p.evaluate(([k, s]) => setStatut(k, s), ['xian-01' + al(5), ['envie', 'non', 'plus', null][al(4)]]); if (al(4) === 0) g.retard = al(3); await dormir(al(110));
  }
  for (const p of D) await horsLigne(p, false); g.scen = []; const fini = await calme(g, ...D) || await calme(g, ...D), E = await Promise.all(D.map(etat)); ok(T(num, 'trois appareils : le même carnet partout'), fini && E[0] === E[1] && E[1] === E[2]);
  const f = await D[0].evaluate(() => ({ l: Object.values(P.notes).join('\n').split('\n'), d: P.depenses.map(x => x.id) })), N = new Set(f.l), perdu = [...plus].filter(x => !moins.has(x) && !N.has(x)), revenu = [...moins].filter(x => N.has(x));
  ok(T(num, `${plus.size} lignes ajoutées, ${moins.size} retirées : aucune perdue, revenue ni doublée`), !perdu.length && !revenu.length && f.l.length === N.size, { perdu, revenu }); ok(T(num, `${dep.size} dépenses, ${depOff.size} retirées : le compte est bon`), [...dep].every(x => f.d.includes(x) !== depOff.has(x)) && f.d.length === dep.size - depOff.size, f.d);
});

await scenario('discussions : renommer, épingler, supprimer', async (g, app) => {
  const tel = await app('tel'), pc = await app('pc'), poser = p => p.evaluate(() => { const m = (id, k) => Object.assign({ id, t: 5e11, texte: 'x', etat: 'envoyee', ia: 'claude' }, k);
    P.remarques = [m('rq-long1', { ouvre: true, issue: 1 }), ...Array.from({ length: 24 }, (x, i) => m('rq-suite' + i, { t: 6e11 + i, issue: 1, fil: 1 })), m('rq-autre1', { ouvre: true, issue: 2, t: 7e11 })]; save(); });
  await poser(tel); await relier(tel); await relier(pc); await calme(g, tel, pc);
  await horsLigne(tel, true); await horsLigne(pc, true); await tel.evaluate(() => discEpingle('rq-autre1')); await pc.evaluate(() => { openDisc('rq-autre1', 'nom'); $('#dm-nom').value = 'Mon nom'; discNomme('rq-autre1'); });
  await horsLigne(tel, false); await horsLigne(pc, false); await calme(g, tel, pc); const L = await Promise.all([tel, pc].map(p => p.evaluate(() => { const m = discDe('rq-autre1').m; return m.n + '/' + m.p; })));
  ok(T(num, 'épinglée sur l\'un, renommée sur l\'autre : les deux restent'), L.every(x => x === 'Mon nom/1'), L);
  await tel.evaluate(() => discSupprime('rq-long1')); await calme(g, tel, pc); const N = await Promise.all([tel, pc].map(p => p.evaluate(() => P.remarques.map(r => r.id).join())));
  ok(T(num, 'une longue discussion supprimée part des deux appareils, l\'autre reste'), N.every(x => x === 'rq-autre1') && await pareils(tel, pc), N);
  await pc.reload(); await pc.waitForFunction(() => typeof IA_PRET !== 'undefined' && IA_PRET); await calme(g, tel, pc); ok(T(num, 'elle ne revient pas à la réouverture'), await pc.evaluate(() => P.remarques.length === 1));
});

// ni jeton, ni carnet, dans ce que ce dépôt public contient
{ const F = execSync('git ls-files -co --exclude-standard', { cwd: new URL('..', import.meta.url) }).toString().split('\n').filter(f => f && fs.existsSync(new URL('../' + f, import.meta.url)) && !/\.(jpg|png|webp|woff2?)$/.test(f)), M = [];
  for (const f of F) { const t = fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8'); if (/github_pat_[A-Za-z0-9]{22}_[A-Za-z0-9]{59}|gh[pousr]_[A-Za-z0-9]{36}|sk-ant-[A-Za-z0-9-]{20}|CC1-[A-Za-z0-9_-]{60}/.test(t) || f.startsWith('synchro/') || f.endsWith('.json') && t.includes('"carnet-chine-synchro"')) M.push(f); }
  ok('ni jeton GitHub, ni carnet dans les fichiers publics du dépôt (' + F.length + ' fichiers lus)', !M.length, M); }
await browser.close();
console.log(`\n${faits - echecs} sur ${faits}, échecs : ${echecs}`); process.exit(echecs ? 1 : 0);
