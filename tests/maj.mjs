// Mises à jour (v7.32) : l'app se met à jour par son site ; s'il ne répond pas (Chine), par l'API de GitHub, sans changer d'adresse ni toucher au carnet.
// Le test sert lui-même l'app (site qu'on peut couper) et joue l'API. Usage : node tests/maj.mjs  (Chrome et Playwright requis)
import { createRequire } from 'module';
import { createHash } from 'crypto';
import http from 'http';
import fs from 'fs';
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PW || '/opt/node22/lib/node_modules/playwright');
const R = new URL('..', import.meta.url).pathname, vraie = fs.readFileSync(R + 'index.html', 'utf8'), swVrai = fs.readFileSync(R + 'sw.js', 'utf8');
const V = /name="carnet-version" content="([^"]+)"/.exec(vraie)[1], VIEUX = '7.0.0-aaaaaaaaaa', NEUF = '9.9.9-bbbbbbbbbb', JETON = 'github_pat_' + 'x'.repeat(40);
const page = v => vraie.replace(V, v), sha1 = b => createHash('sha1').update(`blob ${Buffer.byteLength(b)}\0`).update(b).digest('hex'), dormir = ms => new Promise(r => setTimeout(r, ms));
const serveurs = [];
// un site qu'on peut couper et une API, propres à chaque essai
async function hebergement() { const site = { v: VIEUX, coupe: false, sw: true }, api = { v: V, mode: 'ok', log: [] }, serveur = http.createServer((q, r) => {
  const p = q.url.split('?')[0].replace(/^\/$/, '/index.html'); if (site.coupe || !site.sw && p !== '/version.json') return q.socket.destroy();
  let d = p === '/index.html' ? page(site.v) : p === '/version.json' ? JSON.stringify({ v: site.v }) : p === '/sw.js' ? swVrai.replace(V, site.v) : null;
  if (d === null) try { d = fs.readFileSync(R + p.slice(1)); } catch (e) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': { html: 'text/html; charset=utf-8', js: 'text/javascript', json: 'application/json', png: 'image/png', jpg: 'image/jpeg' }[p.split('.').pop()] || 'application/octet-stream' }); r.end(d);
});
await new Promise(ok => serveur.listen(0, '127.0.0.1', ok)); serveurs.push(serveur); return { site, api, BASE: `http://127.0.0.1:${serveur.address().port}/` }; }
const browser = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', headless: true });
let echecs = 0, faits = 0; const ok = (nom, c, d) => { faits++; if (!c) echecs++; console.log((c ? 'OK    · ' : 'ÉCHEC · ') + nom + (c || d === undefined ? '' : ' : ' + JSON.stringify(d))); };
const jusqua = async (f, ms = 15000) => { const t = Date.now(); for (;;) { let r = false; try { r = await f(); } catch (e) {} if (r) return r; if (Date.now() - t > ms) return false; await dormir(80); } };
const FILE = [], essai = f => FILE.push(f);
async function installe(auto = 1e9) {   // un téléphone où la vieille version est installée, avec un carnet
  const { site, api, BASE } = await hebergement(), ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, locale: 'fr-FR' });
  await ctx.route('https://api.github.com/**', route => {
    const q = route.request(), f = new URL(q.url()).pathname.split('/contents/')[1], jeton = q.headers().authorization, H = { 'access-control-allow-origin': '*', 'access-control-expose-headers': 'ETag', 'access-control-allow-headers': 'Authorization' };
    if (q.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: H }); api.log.push(f + (jeton ? ' +jeton' : ''));
    if (api.mode === 'coupe' || api.mode === 'coupe-page' && f === 'index.html') return route.abort('connectionreset'); if (api.mode === 'limite' && !jeton) return route.fulfill({ status: 403, headers: H, body: '{}' });
    let d = f === 'version.json' ? JSON.stringify({ v: api.v }) : f === 'index.html' ? page(api.v) : null; if (d === null) try { d = fs.readFileSync(R + f); } catch (e) { return route.fulfill({ status: 404, headers: H, body: '{}' }); }
    const etag = `"${sha1(d)}"`; if (api.mode === 'abime' && f === 'index.html') d = d.slice(0, 2e6) + d.slice(2e6 + 9); if (api.mode === 'sans-fin' && f === 'index.html') return route.fulfill({ status: 200, headers: H, body: d.slice(0, 2e6) });
    return route.fulfill({ status: 200, headers: Object.assign({ etag }, H), contentType: 'application/vnd.github.raw+json', body: d });
  });
  await ctx.addInitScript(a => { window.CARNET_TEST_DELAIS = { maj: { site: 1500, sw: 2500, api: 3000, page: 8000, auto: a, ecart: 0 } }; }, auto); await ctx.addInitScript(() => { try { localStorage.setItem('carnet-chine-photos-pre', 'x'); } catch (e) {} });
  const p = await ctx.newPage(); p.err = []; p.on('pageerror', e => p.err.push(e.message)); await p.goto(BASE); await jusqua(() => p.evaluate(() => IA_PRET && !!navigator.serviceWorker.controller)); await p.evaluate(() => { P.notes['xian-001'] = 'ma note'; setStatut('xian-002', 'envie'); save(); }); return { p, site, api, BASE };
}
const version = p => p.evaluate(() => IA_PRET && versionComplete()), dit = p => p.evaluate(() => ($('#maj-etat') || {}).textContent || ''), carnet = p => p.evaluate(() => P.notes['xian-001'] === 'ma note' && statutOf('xian-002') === 'envie');
const verifie = async p => { await p.evaluate(() => { openVersion(); }); await p.click('#sheet [data-maj]'); }, sw = p => p.evaluate(async () => (await caches.keys()).filter(k => k.startsWith('carnet-chine-')));

essai(async () => { const { p, site, api, BASE } = await installe(); await verifie(p); ok('site joignable, même version : à jour, sans autre route', await jusqua(async () => /^À jour/.test(await dit(p))) && !api.log.length, [await dit(p), api.log]);
  site.v = V; await p.evaluate(() => closeSheet()); await verifie(p); ok('site joignable, nouvelle version : par le site, comme avant', await jusqua(async () => await version(p) === V) && !api.log.length && await carnet(p), [await version(p), api.log]); await p.context().close(); });

essai(async () => { const { p, site, api, BASE } = await installe(); site.coupe = true; await verifie(p); ok('site coupé : la nouvelle version arrive par l\'API', await jusqua(async () => await version(p) === V), [await version(p), await dit(p), api.log]);
  ok('même adresse, carnet intact, sans jeton', p.url().startsWith(BASE) && await carnet(p) && !api.log.some(x => /jeton/.test(x)), api.log); api.mode = 'coupe'; await p.reload(); ok('elle s\'ouvre ensuite sans aucun réseau', await jusqua(async () => await version(p) === V) && await carnet(p));
  await p.goto(BASE + 'index.html'); ok('par l\'autre adresse du même fichier aussi', await version(p) === V);
  api.mode = 'ok'; site.coupe = false; await verifie(p); ok('site revenu mais en retard d\'une version : pas de retour en arrière', await jusqua(async () => /^À jour/.test(await dit(p))) && await version(p) === V, await dit(p));
  site.v = NEUF; api.mode = 'coupe'; await p.evaluate(() => closeSheet()); await verifie(p); ok('site revenu avec une version plus récente : il reprend la main', await jusqua(async () => await version(p) === NEUF) && (await sw(p)).length === 1 && await carnet(p), [await version(p), await sw(p)]); ok('aucune erreur JavaScript', !p.err.length, p.err); await p.context().close(); });

for (const [mode, nom] of [['coupe-page', 'téléchargement coupé'], ['abime', 'page abîmée en route'], ['sans-fin', 'page incomplète, sans empreinte']]) essai(async () => {
  const { p, site, api, BASE } = await installe(); site.coupe = true; api.mode = mode; await verifie(p); ok(nom + ' : refusée, l\'app reste comme elle est', await jusqua(async () => /interrompu/.test(await dit(p))), await dit(p)); await p.reload(); ok(nom + ' : elle s\'ouvre toujours', await version(p) === VIEUX && await carnet(p)); await p.context().close(); });

essai(async () => { const { p, site, api, BASE } = await installe(); site.coupe = true; api.mode = 'coupe'; await verifie(p); ok('rien ne répond : dit, et rien ne change', await jusqua(async () => /illisible/.test(await dit(p))) && await version(p) === VIEUX, await dit(p)); await p.context().close(); });
essai(async () => { const { p, site, api, BASE } = await installe(); await p.evaluate(j => ghEcrire({ repo: 'test/prive', jeton: j }), JETON); site.coupe = true; api.mode = 'limite'; await verifie(p); ok('GitHub limite les lectures anonymes : le jeton prend le relais', await jusqua(async () => await version(p) === V), api.log); await p.context().close(); });
essai(async () => { const { p, site, api, BASE } = await installe(); site.v = V; site.sw = false; await verifie(p); ok('le site dit la version mais ne livre pas la page : l\'autre route finit', await jusqua(async () => await version(p) === V) && await carnet(p), [await dit(p), api.log]); await p.context().close(); });

essai(async () => { const { p, site, api, BASE } = await installe(1500); site.coupe = true; ok('toute seule : la version est préparée, sans recharger la page', await jusqua(() => p.evaluate(async v => await majPrete() === v, V)) && await version(p) === VIEUX); const n = api.log.filter(x => x === 'index.html').length;
  await p.evaluate(() => majAuto()); ok('elle n\'est pas téléchargée deux fois', api.log.filter(x => x === 'index.html').length === n, api.log); await p.reload(); ok('à la prochaine ouverture, elle est là', await version(p) === V && await carnet(p)); ok('aucune erreur JavaScript (toute seule)', !p.err.length, p.err); await p.context().close(); });
essai(async () => { const { p, site, api, BASE } = await installe(1500); site.v = V; site.sw = false; await jusqua(() => p.evaluate(() => !!majLire().vue)); await dormir(400); ok('site joignable : l\'autre route attend que le site ait eu sa chance', !api.log.includes('index.html') && await version(p) === VIEUX, api.log); await p.context().close(); });

essai(async () => { const { p, site, api, BASE } = await installe(); site.coupe = true; const f = await p.evaluate(async () => { const c = await caches.open('photos-carnet-v5'), L = Object.values(PHOTOS).map(x => 'photos/' + x.f), m = L.slice(0, 2); for (const u of L.slice(2)) await c.put(u, new Response('x')); return m; });
  const r = await p.evaluate(async f => { const r = await lphPrecharger(true), c = await caches.open('photos-carnet-v5'), O = []; for (const u of f) { const x = await c.match(u); O.push(x ? [x.headers.get('content-type'), (await x.blob()).size] : 0); } return { r, O }; }, f);
  ok('photos qui manquent : prises par l\'autre route, entières', r.r.n === r.r.tot && r.O.every((x, i) => x && x[0] === 'image/jpeg' && x[1] === fs.statSync(R + f[i]).size), r); await p.context().close(); });

// quatre essais à la fois, chacun avec son site, son API et son navigateur
await Promise.all([0, 1, 2, 3].map(async () => { for (let f; (f = FILE.shift());) try { await f(); } catch (e) { ok('essai arrêté', false, String(e && e.stack || e).slice(0, 400)); } }));
await browser.close(); serveurs.forEach(x => x.close()); console.log(`\n${faits - echecs} sur ${faits}, échecs : ${echecs}`); process.exit(echecs ? 1 : 0);
