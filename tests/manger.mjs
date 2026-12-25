// v7.18 : « Manger » : 清真 d'abord, ouvert à cette heure, par distance ; position refusée, absente ou lointaine ; horaires inconnus jamais dits ouverts.
// Usage : node tests/manger.mjs http://127.0.0.1:8765/  (Chrome et Playwright requis)
import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PW || '/opt/node22/lib/node_modules/playwright');
const BASE = process.argv[2] || 'http://127.0.0.1:8765/', CAP = process.env.CAP;
const b = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', headless: true });
const res = []; const ok = (n, v, d = '') => { res.push(!!v); console.log((v ? 'OK   ' : 'ÉCHEC') + ' · ' + n + (d ? ' · ' + d : '')); };
const page = async (date, o = {}) => { const c = await b.newContext({ viewport: { width: 375, height: 667 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: 'fr-FR', timezoneId: 'Asia/Shanghai', serviceWorkers: 'block', colorScheme: o.sombre ? 'dark' : 'light', ...(o.pos ? { geolocation: { longitude: o.pos[0], latitude: o.pos[1], accuracy: 20 }, permissions: ['geolocation'] } : {}) });
  await c.route('**/*', r => r.request().url().startsWith(BASE) ? r.continue() : r.abort());
  const p = await c.newPage(); p.on('console', x => x.type() === 'log' && console.log('  ', x.text())); p.on('pageerror', e => ok('aucune erreur JavaScript', false, e.message));
  if (o.refus) await p.addInitScript(() => { navigator.geolocation.getCurrentPosition = (a, e) => setTimeout(() => e({ code: 1 }), 20); });
  if (o.muet) await p.addInitScript(() => { navigator.geolocation.getCurrentPosition = (a, e) => setTimeout(() => e({ code: 3 }), 20); });
  await p.clock.install({ time: new Date(date) }); await p.goto(BASE); await p.waitForTimeout(900);
  await p.evaluate(v => { showTab('explorer'); if (v) xSet('xs-ville', v); xSet('xs-type', 'manger'); }, o.ville || ''); await p.waitForTimeout(200); return p; };
const lire = p => p.evaluate(() => { const box = document.querySelector('#xlist'), hors = r => !r.closest('details');
  const R = [...box.querySelectorAll('.xrow')].map(r => ({ id: r.dataset.x, k: r.dataset.etat, t: r.querySelector('.xo').textContent, km: (r.querySelector('.xkm') || {}).textContent || '', lvl: FICHES[r.dataset.x].h.lvl, s: 0, haut: hors(r) }));
  return { R, A: R.filter(x => x.haut), o: (box.querySelector('[data-man-origine]') || {}).innerText || '', n: document.querySelector('[data-xcount]').textContent, large: document.documentElement.scrollWidth <= innerWidth, h: Math.max(...[...box.querySelectorAll('.xrow')].filter(hors).map(r => r.getBoundingClientRect().height)) }; });
const m = t => { const x = t.replace(/[≈<\s]/g, '').replace(',', '.'); return /km$/.test(x) ? parseFloat(x) * 1000 : parseFloat(x); };
const shot = async (p, n) => { if (CAP) await p.screenshot({ path: CAP + '/' + n + '.png' }); };

// 1. mardi 19 h 40, depuis le campus, sans demander la position
let p = await page('2027-03-16T19:40:00+08:00'); let L = await lire(p); await shot(p, 'm-campus');
ok('10 lieux au plus, puis les plis', L.A.length <= 10 && L.A.length > 4, L.A.length + ' · ' + L.A.map(x => x.id + ' ' + x.km + ' ' + x.t).slice(0, 5).join(' | '));
ok('seulement 清真 confirmé ou probable en haut', L.A.every(x => ['ok', 'prob'].includes(x.lvl)));
ok('aucun lieu fermé en haut ; la cantine fermée à 19 h est dans le pli', L.A.every(x => x.k !== 'off') && L.R.some(x => x.id === 'xian-046' && !x.haut && x.k === 'off'));
ok('le resto à côté du campus est en tête', ['xian-110-a', 'xian-126-c'].includes(L.A[0].id) || m(L.A[0].km) < 2000, L.A[0].id);
ok('origine dite : campus, et bouton de position', /Depuis le campus/.test(L.o) && await p.$('[data-man-moi]'), L.o);
ok('l\'heure remplace le compte', /19\sh\s40/.test(L.n));
ok('ni heure ni « horaires inconnus » coupés', await p.evaluate(() => [...document.querySelectorAll('#xlist > .xrow .xm')].every(e => e.scrollWidth <= e.clientWidth + 1)));
ok('v7.25 : nom, halal, heure et prix entiers, rien de coupé (≤ 132 px), pas de débordement', L.h <= 132 && L.large, L.h + ' px');
ok('sans horaire écrit : « horaires inconnus », jamais « ouvert »', await p.evaluate(() => [...document.querySelectorAll('#xlist .xrow')].every(r => { const o = ouvFiche(r.dataset.x, FICHES[r.dataset.x]), t = r.querySelector('.xo').textContent; return (o && o.cls === 'on') === /^(jusqu|ferme à|ouvert 24)/.test(t); })));
// 2. midi à la cantine
p = await page('2027-03-16T12:10:00+08:00'); L = await lire(p);
ok('à 12 h 10, la cantine 清真 du campus est première', L.A[0].id === 'xian-046' && L.A[0].k === 'on', L.A[0].id + ' ' + L.A[0].t);
// 3. dans le quartier musulman
p = await page('2027-03-20T13:00:00+08:00', { pos: [108.9365, 34.2655] }); await p.click('[data-man-moi]'); await p.waitForTimeout(400); L = await lire(p); await shot(p, 'm-moi');
ok('position : tout le haut à moins de 2 km', L.A.every(x => m(x.km) <= 2000) && /ta position/.test(L.o), L.A.map(x => x.km).join(' '));
ok('l\'heure de fermeture tient dans la ligne', await p.evaluate(() => [...document.querySelectorAll('#xlist > .xrow .xm')].every(e => e.scrollWidth <= e.clientWidth + 1)));
ok('ouvert connu avant inconnu à distance voisine', L.A[0].k === 'on', L.A.map(x => x.k).join(' '));
ok('position jamais écrite sur le téléphone', await p.evaluate(() => !Object.values(localStorage).some(v => /108\.93|34\.265/.test(v))));
await p.reload(); await p.waitForTimeout(900); await p.evaluate(() => { showTab('explorer'); xSet('xs-type', 'manger'); }); await p.waitForTimeout(400);
ok('déjà accordée : reprise sans bouton', /ta position/.test((await lire(p)).o));
// 4. refusée, introuvable, loin
p = await page('2027-03-20T13:00:00+08:00', { refus: true }); await p.click('[data-man-moi]'); await p.waitForTimeout(300); L = await lire(p); await shot(p, 'm-refus');
ok('refusée : dit où l\'autoriser, garde le campus et la liste', /refusée/.test(L.o) && /campus/.test(L.o) && L.A.length > 4, L.o);
p = await page('2027-03-20T13:00:00+08:00', { muet: true }); await p.click('[data-man-moi]'); await p.waitForTimeout(300); L = await lire(p);
ok('introuvable : campus et « Réessayer »', /introuvable/.test(L.o) && /Réessayer/.test(L.o) && L.A.length > 4);
p = await page('2027-03-20T13:00:00+08:00', { pos: [2.35, 48.85] }); await p.click('[data-man-moi]'); await p.waitForTimeout(300); L = await lire(p);
ok('hors de la ville : le dit et revient au campus', /loin/.test(L.o) && /campus/.test(L.o));
// 5. autres villes
for (const [v, pos] of [['pekin', [116.3662, 39.8845]], ['shanghai', [121.4780, 31.2360]], ['hongkong', [114.1722, 22.2977]]]) { p = await page('2027-04-16T12:30:00+08:00', { ville: v, pos }); L = await lire(p);
  ok(v + ' sans position : ouverts d\'abord, pas de distance', /pas de distance/i.test(L.o) && L.A.every(x => !x.km) && L.A.length > 0);
  await p.click('[data-man-moi]'); await p.waitForTimeout(300); L = await lire(p); ok(v + ' avec position : distances là où un point existe', /ta position/.test(L.o) && L.R.some(x => x.km), L.A.map(x => x.id + ' ' + x.km).slice(0, 4).join(' | ')); if (v === 'pekin') await shot(p, 'm-pekin'); }
// 6. tri, type, recherche, préparation, nuit
p = await page('2027-03-16T19:40:00+08:00'); await p.selectOption('#xs-ordre', 'etoiles'); await p.waitForTimeout(150);
ok('« recommandés » rend l\'ancienne liste', !(await p.$('[data-man-origine]')) && (await p.$$('#xlist .xrow')).length > 100);
await p.evaluate(() => xSet('xs-type', 'histoire')); ok('les autres types ne changent pas', !(await p.$('[data-man-origine]')) && await p.evaluate(() => xLoad().tri) === 'etoiles');
await p.evaluate(() => xReset()); for (const [q, v] of [['j\'ai faim', true], ['manger ce soir', true], ['manger halal pékin', false], ['paomo', false]]) { await p.fill('#xq', q); await p.waitForTimeout(350); ok('recherche « ' + q + ' »', !!(await p.$('[data-rech="faim"]')) === v); }
p = await page('2026-12-22T12:00:00+08:00'); ok('avant le départ : liste d\'avant', !(await p.$('[data-man-origine]')) && !(await p.$('#xs-ordre option[value="maintenant"]')));
p = await page('2027-03-17T01:30:00+08:00', { sombre: true }); L = await lire(p); await shot(p, 'm-nuit'); ok('la nuit : prévient', /beaucoup d'adresses sont fermées/.test(await p.$eval('[data-man-origine]', e => e.textContent)));
// 7. v7.19 : enseigne d'abord, tri sans stations, « près d'ici » pour les autres types, fiches allégées sans perte
p = await page('2027-03-20T13:00:00+08:00');
ok('deux choix de tri, aucune station', (await p.$$eval('#xs-ordre option', L => L.map(o => o.value).join())) === 'maintenant,etoiles');
ok('aucun nom en double parmi les restaurants d\'une ville', await p.evaluate(() => { const v = {}; return Object.entries(FICHES).filter(([, f]) => (f.ty || []).includes('manger') && !(f.ty || []).includes('fastfood')).every(([id, f]) => { const k = f.dest + '|' + nomListe(id, f); if (v[k]) console.log(k); return v[k] ? false : (v[k] = 1); }); }));
ok('l\'enseigne puis le plat', /^Yang Qiang, brochettes$/.test(await p.evaluate(() => nomListe('xian-171'))));
await p.evaluate(() => { document.querySelector('[data-man="suite"]').open = true; }); ok('« horaires inconnus » entier aussi dans le pli', await p.evaluate(() => [...document.querySelectorAll('[data-man="suite"] .xm')].every(e => e.scrollWidth <= e.clientWidth + 1)));
await p.evaluate(() => { xSet('xs-type', 'marches'); xSet('xs-ordre', 'maintenant'); }); await p.waitForTimeout(150);
const D = await p.$$eval('#xlist .xrow .xkm', L => L.map(e => e.textContent)); ok('« près d\'ici » : les marchés aussi par distance', D.length > 5 && D.map(m).every((x, i, T) => !i || x >= T[i - 1] - 600), D.slice(0, 6).join(' '));
await p.evaluate(() => xSet('xs-type', 'nature')); ok('nature : pas de tri par distance, trop peu de positions', !(await p.$('#xs-ordre')) && !(await p.$('.xkm')));
ok('fiches : rien de perdu, les textes complets restent dans la fiche', await p.evaluate(() => Object.entries(FICHES).filter((_, i) => i % 4 === 0).every(([id, f]) => { openFiche(id); const net = x => x.replace(/Lire la suite/g, '').replace(/[^\p{L}\p{N}]/gu, '').toLowerCase(), t = net(document.querySelector('#sheet').textContent), dans = x => { x = String(x || ''); const u = /https?:/.test(x) ? x.replace(/https?:\S+/g, '') : x; return t.includes(net(u)); };
  const ok = [f.pq].concat((f.autres || []).map(a => a[1]), f.res || [], f.verify || []).every(x => dans(x) || dans(document.createRange().createContextualFragment(rmEsc(String(x), f.stNom)).textContent)); if (!ok) console.log(id); return ok; })));
ok('« Tout savoir » reste en place, avant les sources', await p.evaluate(() => { openFiche('xian-078'); const a = document.querySelector('[data-tiroir]'), s = document.querySelector('[data-sources]'); return !!a && !!(a.compareDocumentPosition(s) & 4) && /Pourquoi y aller/.test(a.textContent); }));
// 8. relevé Amap autour du campus (22 déc. 2026)
p = await page('2027-03-16T19:40:00+08:00'); L = await lire(p); await shot(p, 'm-campus2');
ok('un soir de cours : 7 adresses ouvertes ou plus à moins de 2,5 km, sans 崇德楼 (alcool) ni 炭火1988 (ouverture incertaine)', L.A.filter(x => x.k === 'on' && m(x.km) <= 2500).length >= 7 && !L.A.some(x => x.id === 'xian-126-c' || x.id === 'xian-263' && x.k === 'on'), L.A.map(x => x.id + ' ' + x.km + ' ' + x.t).join(' | '));
ok('葫芦头泡馍 (porc probable) n\'est pas dans la liste', !(await p.evaluate(() => Object.values(FICHES).some(f => /葫芦头/.test(f.zh)))));
ok('relevé Amap : « confirmé » seulement avec 清真 vu sur une photo datée', await p.evaluate(() => Object.keys(FICHES).filter(k => +k.slice(5) >= 256 && /^xian-\d+$/.test(k)).every(k => ['prob', 'none'].includes(FICHES[k].h.lvl) || /photo.* 2026.*Dianping/.test(FICHES[k].h.why))));
p = await page('2027-03-17T02:30:00+08:00'); L = await lire(p); ok('à 2 h 30, le paomo ouvert toute la nuit est en tête, seul ouvert près du campus', L.A[0].id === 'xian-267' && /^ouvert 24\sh.24$/.test(L.A[0].t) && L.A.filter(x => x.k === 'on' && m(x.km) < 15000).length === 1, L.A.slice(0, 2).map(x => x.id + ' ' + x.t).join(' | '));
// 9. horaires Amap de Xi'an (22 déc. 2026)
const H = await p.evaluate(() => { const L = xItems('xian').filter(i => (i.ty || []).includes('manger') && ['ok', 'prob'].includes(i.h.lvl) && i.q !== 'train'); return { n: L.length, inc: L.filter(i => manEtat(i, null).t === 'horaires inconnus').map(i => i.id), fiche: L.filter(i => manEtat(i, null).t === 'voir la fiche').map(i => i.id) }; });
ok('au plus 20 adresses halal de Xi\'an sans horaires', H.inc.length <= 20, H.n + ' · ' + H.inc.join(' ') + ' · voir la fiche : ' + H.fiche.join(' '));
ok('autre succursale sur Amap : pas d\'horaires empruntés', ['xian-127-b', 'xian-186', 'xian-221', 'xian-213', 'xian-253', 'xian-230', 'xian-219', 'xian-169', 'xian-251', 'xian-216'].every(k => H.inc.includes(k)));
p = await page('2027-03-15T12:30:00+08:00'); ok('fermé le lundi : dit fermé', await p.evaluate(() => manEtat(Object.assign({ id: 'xian-147' }, FICHES['xian-147']), null).k) === 'off');
ok('Hancheng, Yan\'an et Ankang dans leur propre pli', await p.evaluate(() => { const d = [...document.querySelectorAll('[data-man="hors"] .xrow')].map(r => r.dataset.x); return d.includes('xian-057-a') && d.includes('xian-091-b') && ![...document.querySelectorAll('#xlist .xrow')].some(r => FICHES[r.dataset.x].q === 'train' && !r.closest('[data-man="hors"]')); }));
await b.close(); console.log(res.filter(Boolean).length + '/' + res.length); process.exit(res.every(Boolean) ? 0 : 1);
