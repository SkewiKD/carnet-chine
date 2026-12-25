// Une photo en grand (v7.38) : l'ouvrir, l'agrandir, la fermer de toutes les façons, au doigt et à la souris.
// Usage : node tests/photo.mjs [adresse du dépôt servi]   (Playwright et Chrome requis)
import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PW || '/opt/node22/lib/node_modules/playwright');
const BASE = process.argv[2] || 'http://127.0.0.1:8765/';
const browser = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', headless: true });
const res = [], erreurs = []; const ok = (nom, bon, d = '') => { res.push(!!bon); console.log((bon ? 'OK   ' : 'ÉCHEC') + ' · ' + nom + (bon ? '' : ' · ' + JSON.stringify(d))); };
const ouvre = async (o) => { const ctx = await browser.newContext(Object.assign({ locale: 'fr-FR', timezoneId: 'Asia/Shanghai', serviceWorkers: 'block' }, o)); await ctx.route('**/*', r => r.request().url().startsWith(BASE) ? r.continue() : r.abort());
  const p = await ctx.newPage(); p.on('pageerror', e => erreurs.push(e.message)); await p.goto(BASE, { waitUntil: 'load' }); await p.waitForTimeout(500); return { ctx, p }; };
const etat = p => p.evaluate(() => { const V = document.querySelector('#visu'), i = V.querySelector('img'), m = i && new DOMMatrix(getComputedStyle(i).transform); return { on: V.classList.contains('on') && getComputedStyle(V).visibility === 'visible', s: m ? +m.a.toFixed(2) : 0, x: m ? m.e : 0, y: m ? m.f : 0, pile: PILE.map(c => c.k).join(), fiche: document.querySelector('#sheet').classList.contains('on'), h: history.state && history.state.cc || 0, inerte: document.querySelector('#sheet').inert, l: (V.querySelector('.visu-l') || {}).innerText || '', src: i ? i.getAttribute('src') : '' }; });

{ // --- téléphone, vrais doigts
  const { ctx, p } = await ouvre({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }), W = ms => p.waitForTimeout(ms || 450), c = await ctx.newCDPSession(p);
  const doigts = (type, L) => c.send('Input.dispatchTouchEvent', { type, touchPoints: L.map(([x, y], id) => ({ x, y, id })) });
  const glisse = async (de, a, n = 8, ms = 16) => { await doigts('touchStart', de); for (let k = 1; k <= n; k++) { await doigts('touchMove', de.map((d, i) => [d[0] + (a[i][0] - d[0]) * k / n, d[1] + (a[i][1] - d[1]) * k / n])); await W(ms); } await W(90); await doigts('touchEnd', []); };
  const fiche = async id => { await p.evaluate(id => openFiche(id), id); await W(); const b = await p.locator('#sheet .f-ph').boundingBox(); return [b.x + b.width / 2, b.y + 110, b]; };
  let [x, y, b] = await fiche('xian-022'); await p.touchscreen.tap(x, y); await W(); let e = await etat(p);
  ok('toucher la photo d\'une fiche l\'ouvre en grand, avec son titre et son auteur', e.on && e.pile === 'sheet,photo' && e.inerte && /Armée de terre cuite/.test(e.l) && /xiquinhosilva/.test(e.l), e);
  await p.touchscreen.tap(195, 420); await W(120); await p.touchscreen.tap(195, 420); await W(); e = await etat(p); ok('deux touchers agrandissent', e.on && e.s >= 2, e);
  const x0 = e.x; await glisse([[300, 420]], [[180, 420]]); await W(); e = await etat(p); ok('agrandie, la photo se déplace au doigt', e.on && e.x < x0 - 60, [x0, e]);
  await glisse([[300, 420]], [[-2000, 420]]); await W(); e = await etat(p); ok('elle ne sort pas de l\'écran', Math.abs(e.x) <= 390 * (e.s - 1) / 2 + 1, e);
  await p.touchscreen.tap(195, 420); await W(120); await p.touchscreen.tap(195, 420); await W(); e = await etat(p); ok('deux touchers de plus la remettent entière', e.on && e.s === 1, e);
  await p.touchscreen.tap(195, 420); await W(120); await p.touchscreen.tap(195, 420); await W(); await p.touchscreen.tap(195, 640); await W(120); await p.touchscreen.tap(195, 640); await W(); e = await etat(p); ok('même quand le doigt finit sur le noir, elle reste ouverte', e.on && e.s === 1, e);
  await glisse([[170, 420], [220, 420]], [[90, 420], [300, 420]]); await W(); e = await etat(p); ok('écarter deux doigts agrandit', e.on && e.s > 2, e);
  await glisse([[60, 420], [330, 420]], [[180, 420], [210, 420]]); await W(); e = await etat(p); ok('les rapprocher la remet entière', e.on && e.s === 1, e);
  await glisse([[195, 420]], [[195, 455]], 6, 40); await W(); e = await etat(p); ok('un petit glissé la laisse ouverte et en place', e.on && e.s === 1 && e.y === 0, e);
  await glisse([[195, 420]], [[195, 640]]); await W(); e = await etat(p); ok('la glisser vers le bas la ferme, la fiche reste', !e.on && e.fiche && e.pile === 'sheet' && !e.inerte && e.h === 1, e);
  await p.touchscreen.tap(x, y); await W(); await p.goBack().catch(() => {}); await W(); e = await etat(p); ok('Précédent ferme la photo, pas la fiche', !e.on && e.fiche && e.pile === 'sheet', e);
  await p.touchscreen.tap(x, y); await W(); await p.touchscreen.tap(195, 120); await W(); e = await etat(p); ok('toucher à côté la ferme sans rien ouvrir derrière', !e.on && e.fiche && e.pile === 'sheet', e);
  await p.touchscreen.tap(x, y); await W(); await p.locator('.visu-x').tap(); await W(); e = await etat(p); ok('la croix la ferme', !e.on && e.fiche && e.pile === 'sheet', e);
  await p.touchscreen.tap(x, b.y + 40); await W(); e = await etat(p); ok('le haut de la photo, sous la poignée, l\'ouvre aussi', e.on, e); await p.evaluate(() => visuFerme()); await W();
  await p.locator('.f-ph-b').click({ trial: true }); await p.evaluate(() => { window.__c = 0; lphChoisir = () => { window.__c++; }; }); await p.locator('.f-ph-b').tap(); await W(); e = await etat(p); ok('« Ma photo » garde son rôle', !e.on && await p.evaluate(() => window.__c) === 1, e);
  await p.touchscreen.tap(x, y); await W(); await p.evaluate(() => openFiche('xian-023')); await W(); e = await etat(p); ok('une fiche redessinée derrière referme la photo proprement', !e.on && e.fiche && !/photo/.test(e.pile) && !e.inerte, e);
  await p.touchscreen.tap(x, y); await W(); ok('l\'état gardé ne contient pas la photo', await p.evaluate(() => etatObj().pile.every(c => c.k === 'sheet')));
  await p.evaluate(() => { visuFerme(); closeSheet(); openDest('chengdu'); }); await W(); await p.locator('#s-voyages .vi-ph').tap(); await W(700); e = await etat(p); ok('la photo d\'une ville s\'ouvre, en version 1600 px', e.on && /Chengdu/.test(e.l) && /photos\/grand\//.test(e.src), e); await p.evaluate(() => visuFerme()); await W();
  const ill = await p.evaluate(() => Object.keys(FICHES).find(id => { const i = lphInfo(id); return i && i.illu; })); await p.evaluate(id => openFiche(id), ill); await W(); await p.locator('#sheet .f-ph').tap(); await W(); e = await etat(p); ok('une photo qui n\'est pas le lieu le dit', e.on && /^Photo d'illustration\s:\s/.test(e.l), e);
  await p.evaluate(() => { visuFerme(); const f = document.querySelector('#sheet .f-ph'); phKo(f.querySelector('img'), 'xian-022'); document.querySelector('#sheet .f-ph').click(); }); await W(); e = await etat(p); ok('sans photo (hors connexion), rien ne s\'ouvre', !e.on, e);
  await p.setViewportSize({ width: 844, height: 390 }); await p.evaluate(() => { closeSheet(); openFiche('xian-022'); }); await W(); await p.evaluate(() => document.querySelector('#sheet .f-ph').click()); await W(); const g = await p.evaluate(() => { const r = document.querySelector('#visu').getBoundingClientRect(); return [r.width, r.height, innerWidth, innerHeight]; }); ok('téléphone couché : tout l\'écran', g[0] === g[2] && g[1] === g[3], g);
  await ctx.close();
}
{ // --- ordinateur, souris et clavier
  const { ctx, p } = await ouvre({ viewport: { width: 1440, height: 900 }, screen: { width: 1440, height: 900 } }), W = ms => p.waitForTimeout(ms || 450);
  await p.evaluate(() => { showTab('explorer'); openFiche('xian-022'); }); await W(); await p.locator('#sheet .f-ph').click({ position: { x: 200, y: 130 } }); await W(); let e = await etat(p); ok('ordinateur : un clic ouvre la photo', e.on && e.pile.endsWith('sheet,photo'), e);
  await p.mouse.click(720, 450); await W(); e = await etat(p); ok('un clic dessus agrandit', e.on && e.s >= 2, e); await p.mouse.click(720, 450); await W(); e = await etat(p); ok('un second la remet entière', e.on && e.s === 1, e);
  await p.mouse.wheel(0, -300); await W(); e = await etat(p); ok('la molette agrandit', e.s > 1, e);
  const av = await p.evaluate(() => S.fiche); await p.keyboard.press('ArrowRight'); await W(); ok('les flèches ne changent pas la fiche derrière', await p.evaluate(() => S.fiche) === av && (await etat(p)).on);
  await p.keyboard.press('Escape'); await W(); e = await etat(p); ok('Échap ferme la photo, pas la fiche', !e.on && e.fiche, e);
  await p.locator('#sheet .f-ph').focus(); await p.keyboard.press('Enter'); await W(); e = await etat(p); ok('Entrée l\'ouvre au clavier', e.on, e); await p.keyboard.press('Enter'); await W(); e = await etat(p); ok('Entrée sur la croix la ferme', !e.on && e.fiche, e);
  await p.evaluate(() => { closeSheet(); openDest('chengdu'); }); await W(); await p.locator('#s-guides .pcd-ph, #s-voyages .pcd-ph').first().click({ position: { x: 60, y: 60 } }); await W(); e = await etat(p); ok('la photo d\'une ville s\'ouvre aussi', e.on && /Chengdu/.test(e.l), e);
  await ctx.close();
}
ok('aucune erreur de page', !erreurs.length, erreurs);
await browser.close(); const n = res.filter(Boolean).length; console.log(`${n}/${res.length}`); process.exit(n === res.length ? 0 : 1);
