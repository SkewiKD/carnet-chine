// v7.17.1 : « Rentrer » montre le logement pendant un voyage ; recherche des besoins du quotidien.
// Usage : node tests/rentrer-recherche.mjs http://127.0.0.1:8765/  (Chrome et Playwright requis)
import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PW || '/opt/node22/lib/node_modules/playwright');
const BASE = process.argv[2] || 'http://127.0.0.1:8765/';
const b = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', headless: true });
const res = []; const ok = (n, v, d = '') => { res.push(!!v); console.log((v ? 'OK   ' : 'ÉCHEC') + ' · ' + n + (d ? ' · ' + d : '')); };
const page = async date => { const c = await b.newContext({ viewport: { width: 375, height: 667 }, isMobile: true, hasTouch: true, locale: 'fr-FR', timezoneId: 'Asia/Shanghai', serviceWorkers: 'block' });
  await c.route('**/*', r => r.request().url().startsWith(BASE) ? r.continue() : r.abort());
  const p = await c.newPage(); p.on('pageerror', e => ok('aucune erreur JavaScript', false, e.message));
  await p.clock.install({ time: new Date(date) }); await p.goto(BASE); await p.waitForTimeout(900); return p; };
const show = p => p.$eval('#show', e => e.innerText);
const shot = async (p, n) => { if (process.env.CAP) await p.screenshot({ path: process.env.CAP + '/' + n + '.png' }); };

// 1. hors voyage : le campus, comme avant
let p = await page('2027-04-10T21:00:00+08:00');
await p.evaluate(() => { sejMaj('pekin', { du: '2027-04-15', au: '2027-04-17', ok: true }); openShow('campus'); });
ok('avant le voyage : campus', /长安校区/.test(await show(p)) && !(await p.$('#show [data-rentrer-voy]')));
// 2. en voyage, sans logement : il le demande
p = await page('2027-04-16T21:00:00+08:00');
await p.evaluate(() => { sejMaj('pekin', { du: '2027-04-15', au: '2027-04-17', ok: true }); openShow('campus'); });
ok('en voyage sans logement : demande où tu dors', await p.$('#show [data-rentrer-choix]') && !/长安校区/.test(await show(p)));
await shot(p, 'choix');
await p.click('#show [data-h-guide="pekin-H1"]'); await p.waitForTimeout(150);
let t = await show(p);
ok('logement du guide : nom et adresse', /桔子酒店/.test(t) && /牛街西里1号/.test(t) && !/长安校区/.test(t));
ok('même choix dans « À réserver »', await p.evaluate(() => sejOf('pekin').heb) === 'pekin-H1');
await shot(p, 'guide');
await p.click('#show [data-h-changer]'); await p.fill('#h-adr', '北京测试酒店 东城区测试胡同8号 <b>'); await p.click('#show [data-h-ok]'); await p.waitForTimeout(150);
t = await show(p); ok('adresse collée : affichée et passe devant', /测试胡同8号/.test(t) && !/桔子酒店/.test(t));
await shot(p, 'collee');
await p.click('#show [data-rentrer-npu]'); ok('le campus reste accessible', /长安校区/.test(await show(p)));
await p.click('#show [data-rentrer-voy]'); ok('retour au logement', /测试胡同8号/.test(await show(p)));
await p.reload(); await p.waitForTimeout(900); await p.evaluate(() => openShow('campus'));
ok('gardée après rechargement', /测试胡同8号/.test(await show(p)));
ok('cleanSej garde l\'adresse (export, import)', await p.evaluate(() => cleanSej(JSON.parse(JSON.stringify(sejOf('pekin')))).adrs.pekin.includes('测试胡同8号')));
await p.evaluate(() => { vyHeb('pekin', 'pekin', '', 'pekin-H3'); renderShow(); });
ok('choisir un logement du guide remplace l\'adresse collée', /朵哈酒店/.test(await show(p)) && !(await p.evaluate(() => sejOf('pekin').adrs)));
await p.evaluate(() => { closeShow(); voyPause(true); openShow('campus'); }); ok('voyage en pause : campus', /长安校区/.test(await show(p)));
// 3. plusieurs villes : le logement de la ville du jour
p = await page('2027-05-03T21:00:00+08:00');
await p.evaluate(() => { sejMaj('guangzhou', { du: '2027-05-01', au: '2027-05-04', ok: true, villes: [{ id: 'guangzhou', n: 2 }, { id: 'shenzhen', n: 2 }], heb: 'guangzhou-H1', hebs: { shenzhen: 'shenzhen-H1' } }); openShow('campus'); });
t = await show(p); ok('ville du jour (Shenzhen)', /登巴国际青年旅舍/.test(t) && !/背包十年/.test(t));
// 4. recherche
const q = w => p.evaluate(w => { const R = chercher(w); return { n: R.n, fs: R.fs.map(x => x.id), ns: R.ns.map(x => x.id), html: rechercheHTML(w) }; }, w);
const nj = await q('牛街'), n1 = await q('niujie'), n2 = await q('niu jie');
ok('niujie = 牛街', nj.fs.length > 1 && nj.fs.every(x => n1.fs.includes(x)) && nj.fs.every(x => n2.fs.includes(x)), [nj.fs.length, n1.fs.length, n2.fs.length].join('/'));
for (const w of ['pharmacie', 'médicament']) { const r = await q(w); ok(w + ' : pas de cantine, Amap 药店', !r.fs.some(x => ['xian-045', 'xian-046', 'xian-125'].includes(x)) && /data-rech-autour="药店"/.test(r.html), r.n + ' résultats'); }
for (const w of ['ATM', 'DAB', 'distributeur']) { const r = await q(w); ok(w + ' : distributeur du campus et Amap 取款机', r.ns.includes('atm') && /data-rech-autour="取款机"/.test(r.html), r.n + ' résultats'); }
const md = await q('médecin'); ok('médecin : hôpital du campus en tête, Amap 医院', md.fs[0] === 'xian-065' && /data-rech-autour="医院"/.test(md.html));
for (const [w, id] of [['colis', 'colis'], ['laverie', 'laverie'], ['SIM', 'sim']]) { const r = await q(w); ok(w + ' trouve encore sa fiche', r.ns.includes(id), r.n + ' · ' + r.ns.join()); }
const pa = await q('paomo'); ok('une recherche ordinaire n\'affiche pas Amap', pa.n > 0 && !/data-rech-autour/.test(pa.html));
await p.evaluate(() => { closeShow(); showTab('explorer'); }); await p.fill('#xq', 'pharmacie'); await p.waitForTimeout(500); await shot(p, 'pharmacie');
ok('pas de débordement à 375 px', await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
await b.close(); console.log(res.filter(Boolean).length + '/' + res.length); process.exit(res.every(Boolean) ? 0 : 1);
