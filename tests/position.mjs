// v7.42.0 : « Rentrer » depuis ta position. node tests/position.mjs [adresse]
import { createRequire } from 'module'; const { chromium } = createRequire(import.meta.url)('/opt/node22/lib/node_modules/playwright');
const BASE = process.argv[2] || 'http://127.0.0.1:8765/', b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' }); let n = 0, ko = 0;
const ok = (t, v, d) => { n++; if (!v) ko++; console.log(`${v ? 'ok' : 'ÉCHEC'} · ${t}${v ? '' : ' : ' + String(d).slice(0, 500)}`); };
const vu = async (lon, lat, h, plus) => { const c = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, locale: 'fr-FR', timezoneId: 'Asia/Shanghai', serviceWorkers: 'block', ...(lon == null ? {} : { geolocation: { longitude: lon, latitude: lat }, permissions: ['geolocation'] }) });
  const p = await c.newPage(); let err = ''; p.on('pageerror', e => { err += e.message; }); await p.route('**/*', r => r.request().url().startsWith(BASE) ? r.continue() : r.abort()); await p.goto(BASE); await p.waitForTimeout(300);
  await p.evaluate(([h, plus]) => { if (plus) Function(plus)(); setSim('2027-03-25', h); showTab('accueil'); renderAccueil(); openRentrerDetail(); }, [h, plus]); await p.waitForTimeout(250);
  const avant = await p.locator('[data-rm-moi]').count(); if (avant) { await p.click('[data-rm-moi]'); await p.waitForTimeout(500); }
  const lire = () => p.evaluate(() => ({ t: document.querySelector('[data-rm-ici]').innerText.replace(/\s+/g, ' '), general: !!document.querySelector('[data-rm-general]')?.checkVisibility(), large: document.documentElement.scrollWidth })), r = await lire();
  if (await p.locator('[data-rm-ex]').count()) { await p.click('[data-rm-ex]'); await p.waitForTimeout(200); r.ex = await lire(); } r.avant = avant; r.err = err; await c.close(); return r; };
let r = await vu(108.9595, 34.22, '19:00'); ok('Dayanta, 19 h : à pied, lignes 3 et 6, DiDi, heure limite, le général s\'efface', /Pars d'ici avant 22 h 20/.test(r.t) && /lignes 3 et 6/.test(r.t) && /科技路/.test(r.t) && !r.general && r.large <= 390 && !r.err, JSON.stringify(r));
r = await vu(108.935, 34.158, '15:00'); ok('Weiqu, 15 h : la ligne 15, et le bus 346 tant qu\'il roule', /lignes 15 et 6/.test(r.t) && /郭杜西/.test(r.t) && /346/.test(r.t), r.t);
r = await vu(108.947, 34.255, '22:45'); ok('centre, 22 h 45 : dit que tu rentres après minuit', /après minuit, vers 0 h/.test(r.t), r.t);
r = await vu(108.947, 34.26, '23:58'); ok('centre, 23 h 58 : dernier métro passé, DiDi direct', /DiDi direct le dernier métro est passé/.test(r.t), r.t);
r = await vu(108.9388, 34.33, '22:20'); ok('station sans dernier métro relevé : l\'app le dit', /Dernier métro non relevé/.test(r.t), r.t);
r = await vu(108.766, 34.036, '19:00'); ok('près du campus : à pied', /à côté du campus/.test(r.t), r.t);
r = await vu(108.85, 33.95, '15:00'); ok('montagne : loin du métro, DiDi direct', /DiDi direct loin du métro/.test(r.t), r.t);
r = await vu(108.947, 34.26, '05:20'); ok('5 h 20 : le métro n\'est pas ouvert', /ouvre vers 6 h/.test(r.t), r.t);
r = await vu(2.35, 48.85, '19:00'); ok('Paris : loin, la page générale reste, un exemple depuis 钟楼', /8\s?300 km/.test(r.t) && r.general && /Exemple depuis/.test(r.ex.t) && /Pars d'ici avant 22 h 35/.test(r.ex.t), JSON.stringify(r));
r = await vu(null, null, '19:00'); ok('position refusée : la page générale reste, et le réglage à toucher', /refusée/.test(r.t) && r.general, JSON.stringify(r));
r = await vu(108.9595, 34.22, '19:00', "P.reglages.campus='youyi'"); ok('campus de Youyi : pas de bouton', !r.avant && !r.err, JSON.stringify(r));
{ const p = await b.newPage(); await p.goto(BASE); await p.waitForTimeout(300); const e = await p.evaluate(() => CARTE.stations.map(s => [s[2], metroDe(s[2])]).filter(([n, m]) => !m || !(m.min >= 0 && m.min < 130) || m.voie.some(v => !CARTE.stations.some(s => s[2] === v[1] && s[4].split(',').includes(v[0]))) || (m.voie[0] && !CARTE.stations.find(s => s[2] === n)[4].split(',').includes(m.voie[0][0]))).map(x => x[0])); ok('les 205 stations ont un temps et des changements qui existent', !e.length, e.join()); }
console.log(ko ? `${ko} échec(s) sur ${n}` : `${n}/${n}`); await b.close(); process.exit(ko ? 1 : 0);
