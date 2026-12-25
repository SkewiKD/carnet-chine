// v7.44.2 : l'heure de l'app est celle de Chine, que le téléphone soit réglé en France, en Chine ou ailleurs. Aucun appel réel.
// Usage : node tests/fuseau.mjs http://127.0.0.1:8765/   (Playwright et Chrome requis)
import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PW || '/opt/node22/lib/node_modules/playwright');
const BASE = process.argv[2] || 'http://127.0.0.1:8765/';
const browser = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', headless: true });
let n = 0, echecs = 0; const ok = (nom, bon, detail = '') => { n++; if (!bon) echecs++; console.log((bon ? 'OK   ' : 'ÉCHEC') + ' · ' + nom + (!bon ? ' · ' + JSON.stringify(detail) : '')); };
const errs = [];
const lire = async (fuseau, instant) => {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, locale: 'fr-FR', timezoneId: fuseau, serviceWorkers: 'block' });
  await ctx.route(u => !u.href.startsWith(BASE), r => r.abort());
  const p = await ctx.newPage(); p.on('pageerror', e => errs.push(fuseau + ' ' + instant + ' ' + e)); await p.clock.install({ time: new Date(instant) });
  await p.goto(BASE, { waitUntil: 'load' }); await p.clock.runFor(1500);
  const r = await p.evaluate(() => { const c = clockNow(), sit = iaSituation(true).split('\n').find(l => l.includes('Heure en Chine')) || '';
    const etats = {}; Object.keys(FICHES).filter(id => FICHES[id].dest === 'xian').forEach(id => { try { const e = ouvFiche(id, FICHES[id]); etats[id] = e ? e.cls + ' ' + e.t : ''; } catch (x) { etats[id] = 'erreur ' + x.message; } });
    openRentrerDetail(); const ren = document.querySelector('#sheet').innerText; closeSheet();
    return { iso: todayISO(), h: c.h, m: c.m, reel: realToday(), sem: WEEK[0].iso, slot: S.slot, mode: modeNow(), sit, etats, ren, prep: (document.querySelector('#s-accueil') || {}).innerText || '', campus: npuMaintenantHTML().replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' '), jour: (WEEK[0].full + ' ' + WEEK[0].n) }; });
  r.p = p; r.ctx = ctx; return r; };
const F = ['Europe/Paris', 'Asia/Shanghai', 'America/New_York'];
// l'instant de la remarque de SkewiK : 23 h 52 à Paris le vendredi 25 décembre, 6 h 52 à Xi'an le samedi 26
for (const [instant, iso, h, m, texte, camp] of [
  ['2026-12-25T22:52:00Z', '2026-12-26', 6, 52, 'samedi 26 décembre 2026, 6 h 52', 'Samedi'],
  ['2027-03-25T22:52:00Z', '2027-03-26', 6, 52, 'vendredi 26 mars 2027, 6 h 52', 'Vendredi'],
  ['2027-04-10T10:30:00Z', '2027-04-10', 18, 30, 'samedi 10 avril 2027, 18 h 30', 'Samedi'],
  ['2027-07-05T17:05:00Z', '2027-07-06', 1, 5, 'mardi 6 juillet 2027, 1 h 05', 'Mardi']]) {
  const R = []; for (const f of F) R.push(await lire(f, instant));
  const chine = R[1];
  R.forEach((r, i) => { const q = `${instant.slice(0, 16)}Z, téléphone ${F[i]}`;
    ok(q + ' : date et heure de Chine', r.iso === iso && r.h === h && r.m === m && r.sem === iso, [r.iso, r.h, r.m, r.sem]);
    ok(q + ' : situation envoyée à l\'IA', r.sit.includes('Heure en Chine : ' + texte) && r.sit.includes('autre fuseau') === (i !== 1), r.sit);
    ok(q + ' : campus', r.campus.trim().startsWith(camp) && r.campus.includes('en Chine') === (i !== 1), r.campus.slice(0, 120));
    if (i !== 1) { const dif = Object.keys(chine.etats).filter(k => chine.etats[k] !== r.etats[k]);
      ok(q + ' : mêmes lieux ouverts ou fermés, même sortie, même retour qu\'un téléphone en Chine', Object.keys(chine.etats).length > 50 && !Object.values(chine.etats).some(x => x.startsWith('erreur')) && !dif.length && r.slot === chine.slot && r.mode === chine.mode && r.ren.replace(/ en Chine/g, '') === chine.ren, [dif.slice(0, 3), r.slot, chine.slot, r.ren.slice(0, 80), chine.ren.slice(0, 80)]); } });
  if (iso === '2026-12-26') {
    ok('avant le départ, à Paris : la date et le compte à rebours de l\'accueil restent ceux du téléphone', R[0].reel === '2026-12-25' && /vendredi 25\sdécembre/i.test(R[0].prep) && /57\sjours/.test(R[0].prep), R[0].prep.slice(0, 200));
    ok('avant le départ, téléphone en Chine : un jour de moins', R[1].reel === iso && /samedi 26\sdécembre/i.test(R[1].prep) && /56\sjours/.test(R[1].prep), R[1].prep.slice(0, 200)); }
  if (iso === '2027-03-26') ok('pendant le séjour : dépenses et tampons à la date de Chine, même téléphone resté en France', R[0].reel === iso, R[0].reel);
  for (const r of R) await r.ctx.close(); }
// minuit en Chine tombe à 18 h à Paris (heure d'été) : l'écran ouvert change de jour tout seul
{ const r = await lire('Europe/Paris', '2027-04-10T15:58:00Z'); ok('17 h 58 à Paris : encore samedi 10 en Chine', r.iso === '2027-04-10' && r.h === 23, r.iso);
  await r.p.clock.runFor(4 * 60e3); ok('trois minutes plus tard : dimanche 11, sans recharger', await r.p.evaluate(() => WEEK[0].iso === '2027-04-11' && todayISO() === '2027-04-11'), await r.p.evaluate(() => WEEK[0].iso)); await r.ctx.close(); }
ok('aucune erreur JS', errs.length === 0, errs);
await browser.close(); console.log(n - echecs + '/' + n + ' vérifications OK'); process.exit(echecs ? 1 : 0);
