// v7.21 : prévenir à temps. Voyage lointain dont une vente ouvre, plusieurs voyages, envies, ponts 3 semaines avant, rappels .ics.
// Usage : node tests/rappels.mjs http://127.0.0.1:8765/  (Chrome et Playwright requis)
import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PW || '/opt/node22/lib/node_modules/playwright');
const BASE = process.argv[2] || 'http://127.0.0.1:8765/', CAP = process.env.CAP;
const b = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', headless: true });
const res = []; const ok = (n, v, d = '') => { res.push(!!v); console.log((v ? 'OK   ' : 'ÉCHEC') + ' · ' + n + (d ? ' · ' + d : '')); };
const page = async (date, V = [], envies = []) => { const c = await b.newContext({ viewport: { width: 375, height: 667 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: 'fr-FR', timezoneId: 'Asia/Shanghai', serviceWorkers: 'block', acceptDownloads: true });
  await c.route('**/*', r => r.request().url().startsWith(BASE) ? r.continue() : r.abort());
  const p = await c.newPage(); p.on('pageerror', e => ok('aucune erreur JavaScript', false, e.message));
  await p.clock.install({ time: new Date(date) }); await p.goto(BASE); await p.waitForTimeout(700);
  await p.evaluate(([V, E]) => { V.forEach(([id, du, au, fait]) => { P.voyages = P.voyages || {}; P.voyages[id] = { sej: { du, au, ok: true, fait: fait || {} } }; }); E.forEach(id => setStatut(id, 'envie')); showTab('accueil'); renderAccueil(); }, [V, envies]); await p.waitForTimeout(150); return p; };
const cartes = p => p.$$eval('#s-accueil [data-vy-avenir]', L => L.map(e => e.innerText.replace(/\s+/g, ' ')));
const sem = p => p.evaluate(() => (document.querySelector('#s-accueil [data-week]') || { innerText: '' }).innerText.replace(/\s+/g, ' '));
const LZ = ['lanzhou', '2027-05-01', '2027-05-05'];
let p = await page('2027-03-22T10:30:00+08:00', [LZ]); ok('40 jours avant, rien à réserver : pas de carte', !(await cartes(p)).length);
p = await page('2027-03-30T10:30:00+08:00', [LZ]); let C = await cartes(p); ok('32 jours avant : la vente de Mogao est annoncée 5 jours avant', C.length === 1 && /Mogao : ouvre le dim\. 4 avril/.test(C[0]), C.join(' | '));
if (CAP) await p.screenshot({ path: CAP + '/r-mogao.png' });
p = await page('2027-04-04T10:30:00+08:00', [LZ]); C = await cartes(p); ok('27 jours avant : Mogao en vente', /Mogao : en vente maintenant/.test(C[0] || ''), C.join(' | '));
p = await page('2027-04-04T10:30:00+08:00', [[...LZ, { r0: 1, r1: 1, r2: 1, r3: 1 }]]); ok('coché : la carte disparaît', !(await cartes(p)).length);
p = await page('2027-04-18T10:30:00+08:00', [['chengdu', '2027-04-24', '2027-04-26'], LZ, ['pekin', '2027-05-28', '2027-05-30']]); C = await cartes(p); ok('deux voyages à réserver : deux cartes, pas le troisième', C.length === 2 && /Chengdu/.test(C[0]) && /Lanzhou/.test(C[1]), C.join(' | '));
p = await page('2027-04-18T10:30:00+08:00', [['chengdu', '2027-04-24', '2027-04-26'], ['chongqing', '2027-04-28', '2027-04-29'], LZ]); ok('trois voyages : deux cartes et un lien', (await cartes(p)).length === 2 && /^1 autre voyage/.test(await p.$eval('[data-vy-avenir-plus]', e => e.textContent)));
await p.click('[data-vy-avenir-plus]'); await p.waitForTimeout(200); ok('le lien ouvre la liste des voyages', await p.evaluate(() => S.tab === 'guides' && !!document.querySelector('[data-vy-liste]')));
p = await page('2027-04-10T10:30:00+08:00', [['shanghai', '2027-05-14', '2027-05-16']]); ok('Disneyland hors programme et sans envie : pas de rappel', !(await cartes(p)).length);
p = await page('2027-04-10T10:30:00+08:00', [['shanghai', '2027-05-14', '2027-05-16']], ['shanghai-F7']); C = await cartes(p); ok('Disneyland en envie : rappelé 30 jours avant', /Disneyland Shanghai : ouvre le mer\. 14 avril/.test(C[0] || ''), C.join(' | '));
// ponts
for (const [d, re, n] of [['2027-04-09', /^(?!.*Pont du 1er mai)/, 'pont du 1er mai : rien 22 jours avant'], ['2027-04-11', /Pont du 1er mai \(1er au 5 mai\) : trains en vente dès le ven\. 16 avril/, 'annoncé 20 jours avant'], ['2027-04-17', /Pont du 1er mai.*trains déjà en vente/, 'après l\'ouverture : déjà en vente'], ['2027-05-01', /劳动节/, 'le jour même : la date seulement']]) { p = await page(d + 'T10:30:00+08:00'); const t = await sem(p); ok(n, re.test(t), t.slice(0, 260)); if (CAP && d === '2027-04-11') await p.screenshot({ path: CAP + '/r-pont.png', fullPage: false }); }
p = await page('2027-04-17T10:30:00+08:00', [LZ]); ok('voyage déjà prévu sur le pont : pas de doublon', !/Pont du 1er mai/.test(await sem(p)));
// rappels .ics
p = await page('2027-03-30T10:30:00+08:00', [LZ]); await p.evaluate(() => openDest('lanzhou', 'resa')); await p.waitForTimeout(250);
await p.$eval('[data-vy-cal]', e => e.scrollIntoView({ block: 'center' })); if (CAP) await p.screenshot({ path: CAP + '/r-cal.png' });
const [dl] = await Promise.all([p.waitForEvent('download'), p.click('[data-vy-cal]')]); const { readFileSync } = await import('fs'); const ics = readFileSync(await dl.path(), 'utf8'), plat = ics.replace(/\r\n /g, '');
ok('fichier .ics bien formé', dl.suggestedFilename() === 'rappels-lanzhou.ics' && /^BEGIN:VCALENDAR\r\n/.test(ics) && /END:VCALENDAR\r\n$/.test(ics) && !/[^\r]\n/.test(ics) && ics.split('\r\n').every(l => Buffer.byteLength(l) <= 75) && (ics.match(/BEGIN:VEVENT/g) || []).length === (ics.match(/END:VEVENT/g) || []).length);
const E = plat.split('BEGIN:VEVENT').slice(1), M = E.find(e => /Mogao/.test(e)) || '';
ok('Mogao : le 4 avril à 8 h de Chine, avec alarme', /DTSTART:20270404T000000Z/.test(M) && /BEGIN:VALARM/.test(M) && /heure de Chine/.test(M), M.slice(0, 260).replace(/\r\n/g, ' / '));
ok('trains aller et retour, et le voyage sur ses jours', E.some(e => /SUMMARY:Réserver : Train aller/.test(e) && /DTSTART:20270416T/.test(e)) && E.some(e => /Train retour/.test(e) && /DTSTART:20270421T/.test(e)) && /DTSTART;VALUE=DATE:20270501\r\nDTEND;VALUE=DATE:20270506/.test(plat));
ok('identifiants uniques', new Set(plat.match(/UID:.*/g)).size === E.length);
p = await page('2027-04-20T10:30:00+08:00', [['pekin', '2027-05-08', '2027-05-10']]); const T = await p.evaluate(() => calICS('pekin').replace(/\r\n /g, '')); ok('Cité interdite : 20 h de Chine = 12 h UTC, alarme 15 min avant', /Cité interdite\r\nDTSTART:20270501T120000Z/.test(T) && /TRIGGER:-PT15M/.test(T));
p = await page('2027-03-30T10:30:00+08:00'); await p.evaluate(() => openDest('lanzhou', 'resa')); await p.waitForTimeout(200); ok('sans voyage confirmé : pas de bouton', !(await p.$('[data-vy-cal]')));
await b.close(); console.log(res.filter(Boolean).length + '/' + res.length); process.exit(res.every(Boolean) ? 0 : 1);
