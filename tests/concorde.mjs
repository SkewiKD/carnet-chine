// v7.23 : la raison d'un conseil est dans le programme, à une date où elle existe ; hors de ces dates, elle n'est écrite nulle part.
// Usage : node tests/concorde.mjs http://127.0.0.1:8765/  (Chrome et Playwright requis)
import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PW || '/opt/node22/lib/node_modules/playwright');
const BASE = process.argv[2] || 'http://127.0.0.1:8765/', CAP = process.env.CAP;
const b = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', headless: true });
const res = []; const ok = (n, v, d = '') => { res.push(!!v); console.log((v ? 'OK   ' : 'ÉCHEC') + ' · ' + n + (d ? ' · ' + d : '')); };
const page = async date => { const c = await b.newContext({ viewport: { width: 375, height: 667 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: 'fr-FR', timezoneId: 'Asia/Shanghai', serviceWorkers: 'block' });
  await c.route('**/*', r => r.request().url().startsWith(BASE) ? r.continue() : r.abort());
  const p = await c.newPage(); p.on('pageerror', e => ok('aucune erreur JavaScript', false, e.message));
  await p.clock.install({ time: new Date(date + 'T10:30:00+08:00') }); await p.goto(BASE); await p.waitForTimeout(700); return p; };
const court = L => L.length + ' cas' + (L.length ? ' : ' + L.slice(0, 5).join(' | ') : '');
let p = await page('2027-02-22');

// 1. toutes les durées, toutes les cartes, tous les moments : on ouvre la carte et on lit le programme affiché
for (const j of ['2026-12-22', '2027-03-05', '2027-03-20', '2027-04-08', '2027-05-10', '2027-06-01']) { await p.clock.setFixedTime(new Date(j + 'T10:30:00+08:00'));
  const R = await p.evaluate(() => { const mal = [], fort = Object.values(PER).flatMap(x => x.ev); let n = 0, evs = 0;
    for (const q of ['4s', 'tout', ...jxMois()]) for (const g of JX) { S.jxQ = q; jxClasse(g).forEach(x => { n++; const ou = [q, g.k, x.r.id, x.du].join(' '), dits = fort.filter(e => x.dit.includes(e.c)); if (!dits.length) return; evs++;
      S.sejDraft = null; S.vyForm = null; P.voyages = {}; jxOuvrir(g.k, g.L.indexOf(x.r)); const D = S.sejDraft; if (!D || D.du !== x.du) { mal.push(ou + ' ouvre ' + (D && D.du)); return; }
      const P_ = vyProg(vySegs(D.du, addJ(D.du, D.n - 1), vyVillesDe(x.r.id), x.r.id), null), J = P_.filter(y => !y.rep && (y.j.evs || []).some(e => dits.includes(e))), y = J[0];
      if (!y) { mal.push(ou + ' : ' + x.dit); return; } const e = y.j.evs.find(e => dits.includes(e)); if (y.iso < e.du || y.iso > e.au) mal.push(ou + ' hors dates'); if (!x.dit.includes(fmtD(y.iso, true))) mal.push(ou + ' autre jour'); if (!e.id || !y.j.s.some(s => s[1].includes(e.id))) mal.push(ou + ' absent des moments'); }); }
    S.jxQ = null; S.sejDraft = null; S.vyForm = null; return { mal, n, evs }; });
  ok('conseils du ' + j + ' : la raison citée est dans le programme ouvert', !R.mal.length && R.n > 50, R.n + ' conseils, ' + R.evs + ' événements cités, ' + court(R.mal)); }

// 2. toutes les destinations, durées et dates de départ : un événement n'est jamais hors de ses dates, et les journées restent complètes
const T = await p.evaluate(() => { const mal = []; let n = 0; for (const d of DEST) for (let k = 1; k <= 8; k++) for (let a = '2027-02-20'; a <= '2027-07-10'; a = addJ(a, 1)) { n++; const P_ = vyProg(vySegs(a, addJ(a, k - 1), null, d.id), null), vus = [];
    P_.forEach((x, i) => { if (x.iso !== addJ(a, i)) mal.push(d.id + ' ' + a + ' jour manquant'); const E = x.rep ? [] : x.j.evs || [], refs = x.j.s.flatMap(s => s[1]).filter(r => /^ev-/.test(r)); vus.push(...E.map(e => e.id)); E.forEach(e => { if (x.iso < e.du || x.iso > e.au) mal.push(e.id + ' le ' + x.iso); if (!refs.includes(e.id)) mal.push(e.id + ' non écrit'); }); if (refs.some(r => !E.some(e => e.id === r))) mal.push(d.id + ' ' + x.iso + ' ref orpheline'); if (x.j.evj && !E.length) mal.push(x.j.id + ' le ' + x.iso); if (E.some(e => e.fin) && i === k - 1 && k > 1) mal.push(d.id + ' retour le jour même ' + x.iso); });
    if (new Set(vus).size !== vus.length) mal.push(d.id + ' ' + a + ' en double'); if (P_.length !== k) mal.push(d.id + ' ' + a + ' ' + P_.length + '/' + k); const ids = P_.filter(x => !x.rep).map(x => x.j.id); if (new Set(ids).size !== ids.length) mal.push(d.id + ' ' + a + ' journée répétée'); } return { mal, n }; });
ok('chaque événement reste dans ses dates, une seule fois', !T.mal.length, T.n + ' voyages, ' + court(T.mal));
ok('la journée d\'origine n\'est jamais modifiée', await p.evaluate(() => Object.values(VYD).flat().every(j => j.evj || (!j.evs && !j.s.some(s => s[1].some(r => /^ev-/.test(r)))))));

// 3. à l'écran, un voyage confirmé par événement : avant, pendant, après. Programme, à réserver, infos, accueil et mode voyage
const texte = () => p.evaluate(() => { const o = {}; const id = Object.keys(P.voyages)[0]; for (const v of ['prog', 'resa', 'lieux', 'infos']) { S.voy = null; openDest(id, v); o[v] = $('#s-voyages').innerHTML; } showTab('accueil'); renderAccueil(); o.accueil = $('#s-accueil').innerHTML; return o; });
const EV = await p.evaluate(() => Object.entries(PER).flatMap(([k, x]) => x.ev.filter(e => e.j && e.e).map(e => ({ k, id: e.id, du: e.du, au: e.au, mots: [e.id, e.zh, e.t, e.tt, e.res, e.l.fr].filter(Boolean), autres: x.ev.filter(y => y.id !== e.id && y.j).map(y => [y.du, y.au]) }))));
const met = (id, du, n) => p.evaluate(([id, du, n]) => { S.sejDraft = null; S.vyForm = null; P.voyages = { [id]: { sej: { du, au: addJ(du, n - 1), ok: true, fait: {} } } }; save && save(); }, [id, du, n]).catch(() => {});
const plus = (d, n) => new Date(Date.parse(d + 'T00:00:00Z') + n * 864e5).toISOString().slice(0, 10);
const present = [], fuites = [], change = []; for (const e of EV) { const n = ['kunming', 'xiahe'].includes(e.k) ? 7 : 4;
  // un départ où l'app le place, puis juste avant et juste après
  const du = await p.evaluate(([k, id, n, du, au]) => { const e = PER[k].ev.find(x => x.id === id); for (let a = addJ(du, 1 - n); a <= au; a = addJ(a, 1)) if (vyProg(vySegs(a, addJ(a, n - 1), null, k), null).some(x => (x.j.evs || []).includes(e))) return a; }, [e.k, e.id, n, e.du, e.au]);
  if (!du) { present.push(e.id + ' jamais placé'); continue; }
  for (const [nom, d, dans] of [['pendant', du, 1], ['avant', plus(e.du, -n), 0], ['pendant bis', du, 1], ['après', plus(e.au, 1), 0]]) { await met(e.k, d, n); const o = await texte();
    if (dans && !o.prog.includes(e.id)) (nom === 'pendant' ? present : change).push(e.id + ' ' + nom);
    if (!dans) for (const [ou, h] of Object.entries(o)) e.mots.forEach(m => { if (h.includes(m)) fuites.push(e.id + ' ' + nom + ' ' + ou + ' « ' + m + ' »'); }); }
  // mode voyage, le jour même puis hors période
  for (const [d, dans] of [[du, 1], [plus(e.au, 1), 0]]) { await met(e.k, d, n); let vu = false; for (let i = 0; i < n; i++) { await p.clock.setFixedTime(new Date(plus(d, i) + 'T10:30:00+08:00')); const h = await p.evaluate(() => { showTab('accueil'); renderAccueil(); return $('#s-accueil').innerHTML; }); if (h.includes(e.id) || e.mots.some(m => h.includes(m))) vu = true; } if (vu !== !!dans) (dans ? present : fuites).push(e.id + ' mode voyage'); } await p.clock.setFixedTime(new Date('2027-02-22T10:30:00+08:00')); }
ok('pendant : chaque événement est écrit dans le programme et en mode voyage', !present.length, EV.length + ' événements, ' + court(present));
ok('avant et après : aucune trace, dans aucun écran', !fuites.length, court(fuites)); ok('changer les dates l\'enlève puis le remet', !change.length, court(change));

// 4. Formule 1 : le billet n'est à réserver que si la course est au programme
const f1 = async (du, n) => { await met('shanghai', du, n); const o = await texte(); return [o.prog.includes('ev-shanghai-f1'), /Billet du Grand Prix/.test(o.resa)]; };
ok('F1 : billet à réserver du 17 au 19 avril', (await f1('2027-04-17', 3)).every(Boolean)); if (CAP) { await p.evaluate(() => openDest('shanghai', 'resa')); await p.screenshot({ path: CAP + '/c-f1.png' }); }
ok('F1 : pas de billet si le voyage finit le dimanche', (await f1('2027-04-16', 3)).every(x => !x)); ok('F1 : rien la semaine suivante', (await f1('2027-04-23', 3)).every(x => !x));
const libres = await p.evaluate(() => vyJourneesDe('shanghai').concat(vyJourneesDe('hongkong')).filter(j => j.evj).length); ok('les journées d\'un seul jour ne sont jamais proposées en « Autre journée »', !libres);
ok('sans dates, l\'exemple ne cite aucun événement', await p.evaluate(() => { P.voyages = {}; S.sejDraft = null; return DEST.every(d => vyProgDe(d.id).P.every(x => !(x.j.evs || []).length)); }));

// 5. le cas demandé : Pékin, 4 jours en avril puis en mai
await met('pekin', '2027-04-09', 4); await p.evaluate(() => { S.voy = null; openDest('pekin', 'prog'); }); await p.waitForTimeout(200); ok('Pékin en avril : les cerisiers sont dans une journée', (await p.$$('[data-vy-ev="ev-pekin-cerisiers"]')).length === 1); ok('rien ne dépasse de l\'écran', await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
if (CAP) { await p.$eval('[data-vy-ev]', e => e.scrollIntoView({ block: 'center' })); await p.screenshot({ path: CAP + '/c-pekin-avril.png' }); }
await met('pekin', '2027-05-14', 4); await p.evaluate(() => { S.voy = null; openDest('pekin', 'prog'); }); await p.waitForTimeout(200); ok('Pékin en mai : la journée de 牛街 redevient normale', !(await p.$('[data-vy-ev]')) && !/玉渊潭|Yuyuantan/.test(await p.$eval('#s-voyages', e => e.innerHTML)));
await b.close(); console.log(res.filter(Boolean).length + '/' + res.length); process.exit(res.every(Boolean) ? 0 : 1);
