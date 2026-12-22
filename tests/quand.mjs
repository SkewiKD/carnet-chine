// v7.22 : la bonne période sans avoir de dates, et « J'ai X jours » qui tient compte du moment (4 semaines, un mois, peu importe).
// Usage : node tests/quand.mjs http://127.0.0.1:8765/  (Chrome et Playwright requis)
import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PW || '/opt/node22/lib/node_modules/playwright');
const BASE = process.argv[2] || 'http://127.0.0.1:8765/', CAP = process.env.CAP;
const b = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', headless: true });
const res = []; const ok = (n, v, d = '') => { res.push(!!v); console.log((v ? 'OK   ' : 'ÉCHEC') + ' · ' + n + (d ? ' · ' + d : '')); };
const c = await b.newContext({ viewport: { width: 375, height: 667 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: 'fr-FR', timezoneId: 'Asia/Shanghai', serviceWorkers: 'block' });
await c.route('**/*', r => r.request().url().startsWith(BASE) ? r.continue() : r.abort());
const p = await c.newPage(); p.on('pageerror', e => ok('aucune erreur JavaScript', false, e.message));
await p.clock.install({ time: new Date('2027-04-08T10:30:00+08:00') }); await p.goto(BASE); await p.waitForTimeout(800);
const jour = d => p.clock.setFixedTime(new Date(d + 'T10:30:00+08:00'));
const liste = async (d, k, q) => { await jour(d); return p.evaluate(([k, q]) => { S.jx = k; S.jxQ = q; S.voy = 'list'; S.sejDraft = null; S.vyForm = null; showTab('guides'); renderGuides(); return [...document.querySelectorAll('#jx .jx-top, #jx .jx-alt')].map(e => ({ id: e.dataset.jxTop || e.dataset.jxAlt, m: e.querySelector('.jx-m').textContent, go: e.querySelector('.jx-go').textContent })); }, [k, q]); };
const txt = L => L.map(x => x.id + ' : ' + x.m + ' ' + x.go).join(' | ');

// 1. données
const D = await p.evaluate(() => ({ d: DEST.map(x => x.id).filter(k => !PER[k]), n: Object.values(PER).reduce((t, x) => t + x.ev.length, 0), mal: Object.entries(PER).flatMap(([k, x]) => x.ev.filter(e => !(isISO(e.du) && isISO(e.au) && e.du <= e.au && e.c && e.zh && e.src && VY_NIV[e.n])).map(e => k + ' ' + e.t).concat([...x.b, ...x.m].filter(y => !(y[0] <= y[1] && y[2])).map(y => k + ' ' + y[2]))), pont: Object.entries(PER).filter(([, x]) => x.b.some(y => y[0] <= '2027-05-01' && y[1] >= '2027-05-05')).map(x => x[0]) }));
ok('12 destinations, chacune avec ses périodes', !D.d.length && D.n === 33 && !D.mal.length, D.n + ' événements ' + D.mal.join(', ')); ok('aucune bonne période ne contient le pont du 1er mai', !D.pont.length, D.pont.join(' '));

// 2. sans date : une ligne par destination
await liste('2027-04-08', null, null); let L = await p.$$eval('.dests [data-dper]', E => E.map(e => e.textContent)); ok('« Plutôt … » sous chaque destination', L.length === 12, L.join(' | '));
ok('Kunming : fin avril, pour le marché de Dali', L.some(t => /^Plutôt fin avril\s:\smarché de Dali et jacarandas/.test(t)));

// 3. les 4 prochaines semaines, par défaut
L = await liste('2027-04-08', '7', null); ok('par défaut, les 4 semaines qui viennent sont écrites', /8 avril au 5 mai/.test(await p.$eval('.jx-q', e => e.textContent)) && await p.$eval('[data-jx-quand]', e => e.value) === '4s');
ok('7 jours début avril : Kunming monte pour la fête 三月街', L[0].id === 'kunming' && /三月街/.test(L[0].m) && /21.*27 avril/.test(L[0].go), txt(L));
if (CAP) await p.screenshot({ path: CAP + '/q-7.png' });
L = await liste('2027-06-10', '7', null); ok('mêmes 7 jours en juin : Kunming descend, saison des pluies', L[0].id !== 'kunming' && /pluies/.test(L.find(x => x.id === 'kunming').m), txt(L));
L = await liste('2027-04-08', '3', null); ok('F1 à Shanghai dite en avril', /Formule 1 \(16-18 avril\)/.test(L.find(x => x.id === 'shanghai').m), txt(L));
L = await liste('2027-03-20', '4', null); ok('une destination meilleure plus tard reste visible', L.length === 4 && L.some(x => /mieux (vaut attendre|à partir de)/.test(x.m)), txt(L));
L = await liste('2026-12-22', '4', null); ok('avant l\'arrivée : début du séjour, pas décembre', /au début du séjour/.test(await p.$eval('[data-jx-quand]', e => e.selectedOptions[0].textContent)) && L.every(x => !/déc\./.test(x.go)), txt(L));

// 4. cours et ponts
for (const k of ['2', '3', '4']) { L = await liste('2027-04-08', k, null); const X = await p.evaluate(k => jxClasse(JX.find(x => x.k === k)).map(x => { let n = 0; for (let i = 0; i < +k; i++) if (jourOuvre(addJ(x.du, i))) n++; return { d: x.du, n, pont: x.du <= '2027-05-05' && addJ(x.du, +k - 1) >= '2027-05-01' }; }), k); ok(k + ' jours : au plus ' + (k - 2) + ' jour de cours manqué, hors du pont', X.every(x => x.n <= k - 2 && !x.pont), X.map(x => x.d + '/' + x.n).join(' ')); }
ok('aucun départ avant après-demain', (await p.evaluate(() => JX.flatMap(g => jxClasse(g).map(x => x.du)))).every(d => d >= '2027-04-10'));

// 5. un mois, puis peu importe
await liste('2027-04-08', '2', null); await p.selectOption('[data-jx-quand]', '2027-06'); await p.waitForTimeout(150); L = await p.$$eval('#jx .jx-go', E => E.map(e => e.textContent)); ok('« en juin » : tous les départs en juin', L.length === 4 && L.every(t => /juin/.test(t)), L.join(' '));
L = await liste('2027-04-08', '4', 'tout'); ok('« peu importe » : dans l\'ordre du prochain bon moment', L[0].id === 'pekin' && L[L.length - 1].id === 'lanzhou' && /Mai\. Au programme le dim\. 16 mai : Aïd/.test(L[L.length - 1].m), txt(L)); if (CAP) await p.screenshot({ path: CAP + '/q-tout.png' });
await liste('2027-04-08', '7', null); await p.click('.jx-top'); await p.waitForTimeout(300); ok('la carte ouvre le formulaire à la date conseillée', await p.$eval('#vy-du', e => e.value) === '2027-04-21' && await p.$eval('#vy-n', e => e.value) === '7');

// 6. page de la destination
await p.evaluate(() => { S.sejDraft = null; S.vyForm = null; openDest('shanghai', 'prog'); }); await p.waitForTimeout(250); ok('« Pas encore de dates » dit la bonne période', /Plutôt .*F1 du 16 au 18 avril/.test(await p.$eval('[data-per]', e => e.textContent)));
await p.click('[data-per-ev-voir]'); await p.waitForTimeout(300); const E = await p.$eval('[data-per-ev]', e => e.innerText); ok('le lien montre les événements avec niveau, dates et réservation', /Formule 1/.test(E) && /confirmé/.test(E) && /16-18 avril/.test(E) && /Vers le 11-20 juin, d'après 2026/.test(E) && /Réserver/.test(E)); if (CAP) await p.screenshot({ path: CAP + '/q-ev.png' });
await p.evaluate(() => { openDest('shanghai', 'prog'); vyOuvrir('shanghai'); }); await p.waitForTimeout(250); ok('départ suggéré pour la F1', (await p.$$eval('.vy-sug .pill', L => L.map(e => e.textContent))).some(t => /Formule 1/.test(t)));
await p.click('.vy-sug .pill:has-text("Formule 1")'); ok('un geste met la date', await p.$eval('#vy-du', e => e.value) === '2027-04-17');
ok('voyage daté : l\'événement est dit', await p.evaluate(() => vyAlertes('shanghai', '2027-04-16', '2027-04-18').some(a => a.k === 'bon' && /Formule 1/.test(a.t))));
await liste('2027-04-08', '4', null); ok('rien ne dépasse de l\'écran', await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
await b.close(); console.log(res.filter(Boolean).length + '/' + res.length); process.exit(res.every(Boolean) ? 0 : 1);
