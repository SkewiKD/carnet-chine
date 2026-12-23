// Version ordinateur (v7.30) : à partir de 900 × 500 px. Menu, sept écrans, panneau d'un lieu, clavier, bouton Précédent, carte, carton, frise, synchro avec le téléphone, passage au format téléphone.
// Usage : node tests/pc.mjs [adresse du dépôt servi]   (Playwright et Chrome requis)
import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PW || '/opt/node22/lib/node_modules/playwright');
const BASE = process.argv[2] || 'http://127.0.0.1:8765/';
const browser = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', headless: true });
const res = []; const ok = (nom, bon, detail = '') => { res.push(!!bon); console.log((bon ? 'OK   ' : 'ÉCHEC') + ' · ' + nom + (detail !== '' ? ' · ' + (typeof detail === 'string' ? detail : JSON.stringify(detail)) : '')); };
const externes = [], erreurs = []; let faux = null;   // faux GitHub pour la synchro
async function ouvre(w, h, opts = {}) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, screen: { width: Math.max(w, 1440), height: Math.max(h, 900) }, locale: 'fr-FR', timezoneId: 'Asia/Shanghai', serviceWorkers: 'block', colorScheme: opts.nuit ? 'dark' : 'light' });
  await ctx.route('**/*', async r => { const u = r.request().url(); if (u.startsWith(BASE)) return r.continue(); if (u.startsWith('https://api.github.com/') && faux) return faux(r); externes.push(u); return r.abort(); });
  const p = await ctx.newPage(); p.setDefaultTimeout(6000); p.on('pageerror', e => erreurs.push(w + '×' + h + ' ' + e.message));
  if (opts.date) { await p.clock.install({ time: new Date(opts.date) }); await p.clock.resume(); }
  await p.goto(BASE, { waitUntil: 'load' }); await p.waitForTimeout(600); return { ctx, p, W: ms => p.waitForTimeout(ms || 220) };
}
const pcOuvert = p => p.evaluate(() => { const s = document.querySelector('#sheet'); return s.classList.contains('on') && s.classList.contains('pan'); });
const PARTIES = [], partie = f => PARTIES.push(f);   // chaque partie a sa fenêtre : elles tournent trois à la fois
const ECRANS = ['accueil', 'explorer', 'carte', 'guides', 'npu', 'ia', 'carnet'];

// 1 · chaque écran, à quatre tailles de fenêtre, clair puis sombre : le menu, rien qui dépasse, rien d'écrit en plus petit que 13 px, aucun mot du doigt
for (const [w, h, nuit] of [[1440, 900, false], [1200, 760, true], [1024, 768, false], [900, 560, true]]) partie(async () => {
  const { ctx, p, W } = await ouvre(w, h, { nuit, date: w === 1440 ? '2027-03-23T12:10:00+08:00' : '' });
  const pb = [];
  for (const k of ECRANS.concat('ville')) {
    if (k === 'ville') await p.evaluate(() => openDest('chengdu')); else await p.click(`.pcn-b[data-pcn=${k}]`);
    await W(260);
    const r = await p.evaluate(k => {
      const sc = document.querySelector('.screen.on'), M = document.querySelector('#app > main').getBoundingClientRect(), N = document.querySelector('.pcnav').getBoundingClientRect(), pb = [];
      if (N.height !== innerHeight || Math.round(M.left) !== Math.round(N.width) || Math.round(M.right) !== innerWidth) pb.push('cadre ' + [N.width, M.left, M.right]);
      if (getComputedStyle(document.querySelector('.tabbar')).display !== 'none') pb.push('barre du bas visible');
      if (k !== 'ville' && !document.querySelector(`.pcn-b.on[data-pcn="${k}"]`)) pb.push('menu : écran pas marqué');
      if (sc.scrollWidth > sc.clientWidth + 1) pb.push('défilement horizontal ' + (sc.scrollWidth - sc.clientWidth));
      const vis = e => { const r = e.getBoundingClientRect(); return r.width > 1 && r.height > 1 && getComputedStyle(e).visibility !== 'hidden'; };
      const coupe = e => { for (let q = e.parentElement; q && q !== sc; q = q.parentElement) { const o = getComputedStyle(q); if (o.overflowX !== 'visible') return true; } return false; };
      const textes = [...sc.querySelectorAll('*')].filter(e => !e.closest('svg') && [...e.childNodes].some(n => n.nodeType === 3 && n.nodeValue.trim()) && vis(e) && !e.closest('.sr'));
      const dep = textes.filter(e => e.getBoundingClientRect().right > M.right + 1 && !coupe(e)).slice(0, 3).map(e => e.className + ':' + e.textContent.trim().slice(0, 30)); if (dep.length) pb.push('dépasse : ' + dep);
      const petit = textes.filter(e => parseFloat(getComputedStyle(e).fontSize) < 12.9).slice(0, 3).map(e => e.className + ':' + e.textContent.trim().slice(0, 30)); if (petit.length) pb.push('trop petit : ' + petit);
      const doigt = textes.map(e => [...e.childNodes].filter(n => n.nodeType === 3).map(n => n.nodeValue).join(' ')).filter(t => /\bTouche (?:un|une|le|la|les|«)|appui long|[Rr]este appuyé|\bce téléphone\b/.test(t)).slice(0, 3); if (doigt.length) pb.push('mot du téléphone : ' + doigt);
      return pb.map(x => k + ' : ' + x);
    }, k);
    pb.push(...r);
  }
  ok(`Ordinateur ${w}×${h}${nuit ? ' (nuit)' : ''} : les sept écrans et une ville tiennent dans la fenêtre, menu compris`, !pb.length, pb.slice(0, 6).join(' | '));
  const c = await p.evaluate(() => { const lum = c => { const v = c.match(/[\d.]+/g).slice(0, 3).map(x => { x /= 255; return x <= .03928 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4; }); return .2126 * v[0] + .7152 * v[1] + .0722 * v[2]; };
    const r = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); }, g = e => getComputedStyle(document.querySelector(e));
    const sur = (a, b) => { const x = a.match(/[\d.]+/g).map(Number), y = b.match(/[\d.]+/g).map(Number), k = x[3] === undefined ? 1 : x[3]; return 'rgb(' + [0, 1, 2].map(i => x[i] * k + y[i] * (1 - k)).join(',') + ')'; };
    return [r(g('.pcn-b:not(.on)').color, g('.pcnav').backgroundColor), r(g('.pcn-m').color, sur(g('.pcn-m').backgroundColor, g('.pcnav').backgroundColor)), r(g('.pcn-q').color, g('.pcnav').backgroundColor)].map(x => Math.round(x * 10) / 10); });
  ok(`Ordinateur ${w}×${h} : le menu se lit (contraste d'au moins 4,5)`, c.every(x => x >= 4.5), c);
  await ctx.close();
});

// 2 · le panneau d'un lieu, à la souris et au clavier
partie(async () => {
  const { ctx, p, W } = await ouvre(1440, 900);
  await p.click('.pcn-b[data-pcn=explorer]'); await W();
  await p.evaluate(() => { document.querySelector('#s-explorer').scrollTop = 2600; }); await W();
  const c = await p.evaluate(() => { const e = [...document.querySelectorAll('#xlist .xcase')].filter(e => { const r = e.getBoundingClientRect(); return r.top > 230 && r.bottom < 820; })[2]; return { id: e.dataset.x, y: e.getBoundingClientRect().top }; });
  const carte = `#xlist .xcase[data-x="${c.id}"]`, etat = () => p.evaluate(s => { const e = document.querySelector(s), sh = document.querySelector('#sheet'), r = sh.getBoundingClientRect(), M = document.querySelector('#app > main').getBoundingClientRect(); return { y: e.getBoundingClientRect().top, ici: e.classList.contains('pc-ici'), on: sh.classList.contains('on'), pan: sh.classList.contains('pan'), G: [Math.round(M.right), Math.round(r.left), Math.round(r.right)], inerte: document.querySelector('#app > main').inert, fiche: S.fiche, n: (document.querySelector('.pcf-n small') || {}).textContent, pile: PILE.length }; }, carte);
  await p.click(carte); await W(350); let e = await etat();
  ok('Un lieu s\'ouvre dans un panneau à droite, la liste reste à côté et utilisable', e.on && e.pan && e.G[0] === e.G[1] && e.G[2] === 1440 && !e.inerte && e.fiche === c.id, e);
  ok('La carte cliquée reste à la même hauteur et reste marquée', e.ici && Math.abs(e.y - c.y) < 3, [c.y, e.y]);
  await p.keyboard.press('ArrowRight'); await W(); const s = await etat(); ok('→ passe au lieu suivant de la liste, sans empiler', s.fiche !== c.id && s.pile === e.pile && s.n !== e.n, [e.n, s.n]);
  await p.keyboard.press('ArrowLeft'); await W(); ok('← revient au précédent', (await etat()).fiche === c.id);
  await p.evaluate(() => { PC_ORI = 'feuille'; openNiveaux(); }); await W(300);
  ok('Une fenêtre se pose au milieu, le panneau reste visible derrière', await p.evaluate(() => !!document.querySelector('.pcfant [data-fiche-open]') && !document.querySelector('#sheet').classList.contains('pan') && document.querySelector('#veil').classList.contains('on')));
  await p.keyboard.press('Escape'); await W(300); e = await etat(); ok('Échap ferme la fenêtre et rend le panneau', e.on && e.pan && e.fiche === c.id && await p.evaluate(() => !document.querySelector('.pcfant')));
  await p.click('#sheet [data-act=montrer]'); await W(300);
  const m = await p.evaluate(() => { const r = document.querySelector('#show').getBoundingClientRect(), b = document.querySelector('#show .body'); return { on: document.querySelector('#show').classList.contains('on'), l: Math.round(r.left), d: Math.round(innerWidth - r.right), h: Math.round(r.top), b: Math.round(innerHeight - r.bottom), coupe: b.scrollHeight - b.clientHeight }; });
  ok('Montrer : un carton au milieu, rien de coupé', m.on && Math.abs(m.l - m.d) <= 1 && Math.abs(m.h - m.b) <= 1 && m.l > 60 && m.coupe <= 1, m);
  await p.keyboard.press('Escape'); await W(300); e = await etat(); ok('Échap ferme le carton, pas la fiche', e.on && e.pan && await p.evaluate(() => !document.querySelector('#show').classList.contains('on')));
  await p.goBack(); await W(300); e = await etat(); ok('Le bouton Précédent du navigateur ferme le panneau, la liste n\'a pas bougé', !e.on && Math.abs(e.y - c.y) < 4, [c.y, e.y]);
  await p.focus(carte); await p.keyboard.press('Enter'); await W(300);
  ok('Au clavier : Entrée ouvre le panneau et y place le focus', await p.evaluate(() => document.querySelector('#sheet').contains(document.activeElement)));
  await p.keyboard.press('Escape'); await W(300); ok('Au clavier : Échap rend le focus à la carte', await p.evaluate(id => (document.activeElement.dataset || {}).x === id, c.id));
  await p.hover(carte); await p.click(`[data-pcc="${c.id}"]`); await W(); ok('Le cœur range le lieu dans les envies, sans ouvrir la fiche', await p.evaluate(id => statutOf(id) === 'envie' && !document.querySelector('#sheet').classList.contains('on'), c.id));
  await p.keyboard.press('/'); await W(); await p.keyboard.type('mosquee'); await W(300); ok('/ ouvre la recherche et la frappe y arrive', await p.evaluate(() => document.activeElement.id === 'xq' && document.querySelectorAll('#xlist [onclick*=openFiche]').length > 2));
  await ctx.close();
});

// 3 · fenêtre étroite : le menu se réduit, le panneau passe par-dessus la page
partie(async () => {
  const { ctx, p, W } = await ouvre(1024, 768);
  await p.click('.pcn-b[data-pcn=explorer]'); await W(); const av = await p.evaluate(() => document.querySelector('#s-explorer').clientWidth);
  await p.click('#xlist .xcase'); await W(350);
  const e = await p.evaluate(() => ({ l: document.querySelector('#s-explorer').clientWidth, pan: document.querySelector('#sheet').classList.contains('pan'), nav: Math.round(document.querySelector('.pcnav').getBoundingClientRect().width) }));
  ok('Fenêtre de 1024 px : menu réduit, panneau par-dessus, la page garde sa largeur', e.pan && e.l === av && e.nav <= 110, e);
  await p.click('.pcx-t .h1', { position: { x: 20, y: 20 } }); await W(300); ok('Un clic à côté referme le panneau', await p.evaluate(() => !document.querySelector('#sheet').classList.contains('on')));
  await ctx.close();
});

// 4 · avant le départ : trier au clavier ; discussion : Entrée envoie ; frise : la raison au survol
partie(async () => {
  const { ctx, p, W } = await ouvre(1280, 800, { date: '2026-12-22T13:00:00+08:00' });
  const id = () => p.evaluate(() => document.querySelector('.tri[data-tri]').dataset.tri), a = await id();
  await p.keyboard.press('ArrowRight'); const b = await id(); await p.keyboard.press('ArrowLeft'); ok('Accueil : ← → parcourent les vingt incontournables', a !== b && await id() === a, [a, b]);
  await p.keyboard.press('e'); await W(); const c = await id(); await p.keyboard.press('n'); await W(); ok('Accueil : E range en envie, N écarte, et le suivant arrive', await p.evaluate(([a, c]) => statutOf(a) === 'envie' && statutOf(c) === 'non', [a, c]) && await id() !== c);
  await p.click('.pcn-b[data-pcn=guides]'); await W();
  const f = await p.evaluate(() => { const g = document.querySelector('.pcs'); g.scrollIntoView(); return { l: g.querySelectorAll('.pcs-r').length, d: DEST.length, hors: [...g.querySelectorAll('.pcs-b i')].filter(i => { const r = i.getBoundingClientRect(), z = i.parentElement.getBoundingClientRect(); return r.left < z.left - 7 || r.right > z.right + 7; }).length }; });
  ok('« Quand partir » : une ligne par destination, aucune bande hors du cadre', f.l === f.d && !f.hors, f);
  await p.hover('.pcs-r[data-dest=pekin] i.bon'); await W(); ok('« Quand partir » : la raison s\'affiche au survol', await p.evaluate(() => { const b = document.querySelector('#pcbulle'); return !!b && !b.hidden && b.textContent.length > 15; }), await p.evaluate(() => (document.querySelector('#pcbulle') || {}).textContent || ''));
  await p.click('.pcn-b[data-pcn=ia]'); await W(); await p.click('#rq-texte'); await p.keyboard.type('Bonjour'); await p.keyboard.press('Shift+Enter'); await p.keyboard.type('et merci');
  const deux = await p.evaluate(() => chatTexte()); await p.keyboard.press('Enter'); await W(350);
  ok('Discussion : Maj+Entrée va à la ligne, Entrée envoie', deux === 'Bonjour\net merci' && await p.evaluate(() => (P.remarques || []).length === 1 && chatTexte() === ''), deux);
  ok('Discussion : après l\'envoi, le curseur reste dans le message', await p.evaluate(() => document.activeElement.id) === 'rq-texte');
  await ctx.close();
});

// 5 · synchro : un carnet vide propose de relier l'ordinateur, et le code copié sur le téléphone ramène le carnet
partie(async () => {
  const { ctx, p, W } = await ouvre(1440, 900); let fichier = '{"app":"carnet-chine-synchro","v":1,"a":{"tel":{"n":"iPhone","t":' + Date.now() + '}},"k":{"statuts/xian-008":[5,{"s":"envie","t":5}]}}\n';
  faux = async r => { const u = new URL(r.request().url()), m = r.request().method(), J = (s, o) => r.fulfill({ status: s, contentType: 'application/json', body: JSON.stringify(o) });
    if (/^\/repos\/[^/]+\/[^/]+$/.test(u.pathname)) return J(200, { private: true });
    if (u.pathname.endsWith('/contents/synchro/carnet.json')) { if (m === 'PUT') { fichier = Buffer.from(JSON.parse(r.request().postData()).content, 'base64').toString('utf8'); return J(200, {}); } return r.fulfill({ status: 200, body: fichier }); }
    return J(200, []); };
  await p.evaluate(() => showTab('carnet')); await W(); await p.click('#s-carnet .pck-tel [data-tel-synchro]'); await W();
  await p.fill('#sy-code', 'CC1-' + Buffer.from(JSON.stringify(['moi/depot', 'ghp_faux_jeton_de_test_0123456789'])).toString('base64url')); await p.click('[data-sy-relier]'); await p.waitForFunction(() => syConf().t > 0);
  const t = await p.evaluate(() => ({ envie: statutOf('xian-008'), etat: document.querySelector('[data-sy-etat]').textContent, app: document.querySelector('[data-sy-app]').textContent, vide: !!document.querySelector('#s-carnet .pck-tel') }));
  ok('Synchro : le code du téléphone relie l\'ordinateur, son carnet arrive', t.envie === 'envie' && /iPhone/.test(t.app) && !t.vide, t);
  await p.evaluate(() => { closeSheet(); setStatut('xian-022', 'plus'); }); await p.waitForFunction(() => !syAttend(syNote())); ok('Synchro : un choix fait sur l\'ordinateur repart, celui du téléphone reste', /"statuts\/xian-022"/.test(fichier) && /"statuts\/xian-008"/.test(fichier) && !/ghp_/.test(fichier));
  faux = null; await ctx.close();
});

// 6 · la fenêtre rétrécit : la version téléphone revient telle quelle, puis l'ordinateur
partie(async () => {
  const { ctx, p, W } = await ouvre(1280, 800);
  await p.click('.pcn-b[data-pcn=explorer]'); await W(); await p.click('#xlist .xcase'); await W(300);
  await p.setViewportSize({ width: 390, height: 844 }); await W(500);
  const t = await p.evaluate(() => ({ nav: !!document.querySelector('.pcnav'), barre: getComputedStyle(document.querySelector('.tabbar')).display !== 'none', reste: [...document.querySelectorAll('.pcx,.pca,.pck,.pcu,.pci,.pcv,.pcfant,#pcbulle')].map(e => e.className), feuille: document.querySelector('#sheet').classList.contains('on'), pan: document.querySelector('#sheet').classList.contains('pan'), fiche: S.fiche, large: document.querySelector('.screen.on').scrollWidth }));
  ok('Fenêtre ramenée à 390 px : version téléphone, sans reste de l\'ordinateur', !t.nav && t.barre && !t.reste.length && t.large <= 390, t);
  ok('Le lieu ouvert le reste : une feuille sur le téléphone, puis de nouveau le panneau', t.feuille && !t.pan && t.fiche);
  await p.setViewportSize({ width: 1280, height: 800 }); await W(500);
  ok('Fenêtre rouverte à 1280 px : la version ordinateur revient', await p.evaluate(() => !!document.querySelector('.pcnav') && !!document.querySelector('#s-explorer .pcx') && getComputedStyle(document.querySelector('.tabbar')).display === 'none') && await pcOuvert(p));
  await ctx.close();
});

// 7 · le bouton Précédent rend l'écran d'avant, Suivant le redonne ; recharger la page garde le lieu ouvert ; un double-clic n'agit qu'une fois
partie(async () => {
  const { ctx, p, W } = await ouvre(1440, 900);
  const ou = () => p.evaluate(() => S.tab + (S.tab === 'voyages' ? ':' + S.voy : ''));
  await p.click('.pcn-b[data-pcn=explorer]'); await W(); await p.evaluate(() => { document.querySelector('#s-explorer').scrollTop = 900; }); await W();
  await p.click('.pcn-b[data-pcn=guides]'); await W(); await p.click('.pcaf.mur[data-dest=pekin]'); await W(350); const L = [await ou()];
  await p.goBack(); await W(300); L.push(await ou()); await p.goBack(); await W(300); L.push(await ou()); const y = await p.evaluate(() => document.querySelector('#s-explorer').scrollTop);
  await p.goForward(); await W(300); L.push(await ou());
  ok('Précédent rend l\'écran d\'avant à la même hauteur, Suivant le redonne', L.join() === 'voyages:pekin,guides,explorer,guides' && Math.abs(y - 900) < 4, [L, y]);
  await p.click('.pcn-b[data-pcn=explorer]'); await W(); await p.evaluate(() => { document.querySelector('#s-explorer').scrollTop = 0; }); await W();
  await p.dblclick('#xlist .xcase >> nth=2'); await W(450);
  const d = await p.evaluate(() => ({ id: S.fiche, tampons: Object.keys(P.visites || {}).length, statuts: Object.keys(P.statuts).length }));
  ok('Un double-clic sur un lieu l\'ouvre, sans rien tamponner ni refermer', await pcOuvert(p) && !!d.id && !d.tampons && !d.statuts, d);
  await p.reload({ waitUntil: 'load' }); await W(900);
  ok('Recharger la page rend le lieu ouvert', await pcOuvert(p) && await p.evaluate(() => S.fiche) === d.id, await p.evaluate(() => [S.tab, S.fiche]));
  await p.evaluate(() => { const e = new KeyboardEvent('keydown', { key: 'Escape', isComposing: true, bubbles: true, cancelable: true }); document.body.dispatchEvent(e); }); await W();
  ok('Échap pendant une saisie en pinyin ne ferme rien', await pcOuvert(p));
  await p.hover('.pcx-k >> nth=0'); await p.click('.pcc >> nth=0'); await W(300);
  const s = await p.evaluate(() => { const t = document.querySelector('.toast').getBoundingClientRect(), f = document.querySelector('#sheet').getBoundingClientRect(); return { t: [Math.round(t.left), Math.round(t.right)], f: Math.round(f.left), n: document.querySelector('.pcnav').offsetWidth }; });
  ok('Le message court s\'affiche dans la page, pas sous le panneau', s.t[0] >= s.n && s.t[1] <= s.f, s);
  await ctx.close();
});

// 8 · une fenêtre où tu as écrit : ni un clic à côté ni un changement de taille ne l'efface
partie(async () => {
  const { ctx, p, W } = await ouvre(1280, 800);
  await p.click('.pcn-b[data-pcn=explorer]'); await W(); await p.click('.pcx-aj'); await W(350);
  const champ = '#sheet input.inp >> nth=0', lit = () => p.evaluate(() => { const i = document.querySelector('#sheet.on input.inp'); return i && i.value; });
  await p.click(champ); await p.keyboard.type('Chez Ma'); await p.mouse.click(240, 400); await W(300); const a = await lit();
  await p.setViewportSize({ width: 600, height: 800 }); await W(500); const b = await lit(); await p.setViewportSize({ width: 1280, height: 800 }); await W(500); const c = await lit();
  ok('Ajouter un lieu : le texte écrit survit à un clic à côté et à un changement de taille', a === 'Chez Ma' && b === a && c === a, [a, b, c]);
  await p.keyboard.press('Escape'); await W(300); ok('Échap ferme la fenêtre', await p.evaluate(() => !document.querySelector('#sheet').classList.contains('on')));
  await ctx.close();
});

// 9 · la carte : des photos à la place des numéros, qui ne clignotent pas ; une station rend la liste
partie(async () => {
  const { ctx, p, W } = await ouvre(1440, 900);
  await p.click('.pcn-b[data-pcn=carte]'); await W(500);
  const c = await p.evaluate(() => { const L = () => [...document.querySelectorAll('#osm .pcm-ph')], a = L(); Carte.render(); const b = L(), m = document.querySelector('#s-carte .mapwrap').getBoundingClientRect(), n = document.querySelector('#near').getBoundingClientRect(); return { photos: a.length, gardees: a.length === b.length && a.every(x => b.includes(x)), haut: [Math.round(m.top), Math.round(innerHeight - m.bottom)], bords: [Math.round(m.right), Math.round(n.left), Math.round(n.right)], quartiers: document.querySelectorAll('#near .zone > summary .gl-ph img').length }; });
  ok('Carte : des photos aux stations, gardées d\'un dessin à l\'autre, toute la hauteur, les quartiers à côté', c.photos >= 8 && c.gardees && !c.haut[0] && !c.haut[1] && c.bords[0] === c.bords[1] && c.bords[2] === 1440 && c.quartiers >= 6, c);
  const st = async n => { const q = await p.evaluate(n => { const m = document.querySelector('#s-carte .mapwrap').getBoundingClientRect(), L = [...document.querySelectorAll('#osm .grp[data-st]')].map(e => { const r = (e.querySelector('image') || e).getBoundingClientRect(); return { st: e.dataset.st, x: r.left + r.width / 2, y: r.top + r.height / 2 }; }).filter(q => q.x > m.left + 320 && q.x < m.right - 90 && q.y > 120 && q.y < 760 && document.elementFromPoint(q.x, q.y) && (document.elementFromPoint(q.x, q.y).closest('.grp') || { dataset: {} }).dataset.st === q.st); return L[n]; }, n); await p.mouse.click(q.x, q.y); await W(350); return q.st; };
  const a = await st(0); ok('Carte : un clic sur une station montre ses lieux', await p.evaluate(a => S.station === a && document.querySelectorAll('#near .row').length > 0, a), a);
  await p.click('#near .row >> nth=0'); await W(350); const o = await pcOuvert(p); const b = await st(1);
  ok('Carte : fiche ouverte, une autre station referme la fiche et rend la liste', o && !await pcOuvert(p) && await p.evaluate(b => S.station === b, b), [o, b]);
  await ctx.close();
});

// 10 · l'accueil en affiche et le mur des voyages, à trois largeurs : grandes photos chargées, rien ne se chevauche
for (const w of [900, 1280, 1680]) partie(async () => {
  const { ctx, p, W } = await ouvre(w, 860, { date: '2026-12-22T13:00:00+08:00' }); await W(700);
  const a = await p.evaluate(() => { const h = document.querySelector('.pcah'), f = h.querySelector('.pcd-ph').getBoundingClientRect(), g = h.querySelector('.pcd-g').getBoundingClientRect(), sc = document.querySelector('#s-accueil'), i = h.querySelector('img.pc-gr'), s = h.querySelector('.pcslip').getBoundingClientRect(), T = [...h.querySelectorAll('.pcd-g :is(h1, h2, p, button, .tri-f)')].map(e => e.getBoundingClientRect()).filter(r => r.width);
    return { bord: Math.round(f.right - sc.getBoundingClientRect().left - sc.clientWidth), large: i ? i.naturalWidth : 0, sur: T.filter(r => r.right > s.left + 1 && r.left < s.right && r.bottom > s.top && r.top < s.bottom).length, sous: T.filter(r => r.bottom > g.bottom + 1).length, vingt: document.querySelectorAll('.pcpl-i img').length, rangs: new Set([...document.querySelectorAll('.pcpl-i')].map(e => e.offsetTop)).size, affiches: document.querySelectorAll('.pcafs .pcaf').length }; });
  ok(`Accueil avant le départ, ${w} px : la photo touche le bord, le titre chinois ne couvre aucun texte, les vingt lieux sont là`, a.bord === 0 && a.large >= 1200 && !a.sur && !a.sous && a.vingt === 20 && a.rangs <= 2 && a.affiches === 6, a);
  await p.click('.pcn-b[data-pcn=guides]'); await W(400);
  const M = await p.evaluate(() => { const L = [...document.querySelectorAll('.pcaf.mur')], R = e => e.getBoundingClientRect(); L.forEach(e => e.classList.add('t')); const st = document.createElement('style'); st.textContent = '.pcaf.t .pcaf-q{max-height:6.4em!important;margin:5px 0 4px!important;opacity:1!important;transition:none!important}'; document.head.append(st);
    const x = L.filter(e => { const s = R(e.querySelector('.pcslip')), b = R(e.querySelector('.pcaf-b')), c = R(e), n = R(e.querySelector('.pcaf-b b')); return b.bottom > c.bottom || b.top < c.top || (n.top < s.bottom && n.left < s.right); }).map(e => e.dataset.dest); st.remove();
    return { n: L.length, d: DEST.length, chev: x, halal: L.filter(e => /清真/.test(e.textContent)).length }; });
  ok(`Voyages, ${w} px : une affiche par destination avec son halal, le pourquoi du survol tient dans la photo`, M.n === M.d && !M.chev.length && M.halal === M.d, M);
  await ctx.close();
});

// 11 · tablette couchée : la mise en page large, avec les gestes du doigt
partie(async () => {
  const ctx = await browser.newContext({ viewport: { width: 1180, height: 820 }, screen: { width: 1180, height: 820 }, isMobile: true, hasTouch: true, locale: 'fr-FR', timezoneId: 'Asia/Shanghai', serviceWorkers: 'block' });
  await ctx.route('**/*', r => r.request().url().startsWith(BASE) ? r.continue() : r.abort()); const p = await ctx.newPage(); p.setDefaultTimeout(6000); p.on('pageerror', e => erreurs.push('tablette ' + e.message)); await p.goto(BASE, { waitUntil: 'load' }); await p.waitForTimeout(600);
  await p.tap('.pcn-b[data-pcn=explorer]'); await p.waitForTimeout(300);
  const t = await p.evaluate(() => ({ coeur: getComputedStyle(document.querySelector('.pcc')).opacity, nav: !!document.querySelector('.pcnav') }));
  await p.tap('#xlist .xcase >> nth=1'); await p.waitForTimeout(400);
  ok('Tablette couchée : cœurs visibles sans survol, panneau au doigt', t.nav && t.coeur === '1' && await pcOuvert(p), t);
  await ctx.close();
});

// 12 · v7.30.1, la fiche ouverte à côté : l'en-tête des lieux sur une ligne pour les treize villes, le nom vertical entier dans la photo pour les vingt lieux, un long titre à l'aise dans son bouton
partie(async () => {
  const { ctx, p, W } = await ouvre(1440, 900); const pb = [];
  for (const w of [1440, 1612, 1920]) {
    await p.setViewportSize({ width: w, height: 900 }); await p.evaluate(() => { showTab('explorer', null); openFiche('xian-008'); }); await W(420);
    pb.push(...await p.evaluate(async w => { const out = []; for (const [k] of X_VILLES) { pcVilleMettre(k); await new Promise(r => setTimeout(r, 15)); const Y = [...document.querySelector('.pcx-t').children].map(e => { const q = e.getBoundingClientRect(); return q.top + q.height / 2; }); if (Math.max(...Y) - Math.min(...Y) > 8) out.push(w + ' : ' + k); } pcVilleMettre('xian'); return out; }, w));
  }
  ok('Lieux, fiche ouverte : titre, recherche et ajout sur une ligne pour chaque ville', !pb.length, pb.slice(0, 6).join(' | '));
  const noms = []; await p.setViewportSize({ width: 1440, height: 900 });
  for (const pan of [false, true]) noms.push(...await p.evaluate(async pan => { closeSheet(); showTab('accueil', null); if (pan) openFiche('xian-008'); await new Promise(r => setTimeout(r, 420)); const out = [];
    for (const id of TRI) { S.triSel = id; S.triDer = null; renderAccueil(); await new Promise(r => setTimeout(r, 15)); const s = document.querySelector('.pcah .pcslip'); if (s && s.getBoundingClientRect().bottom > document.querySelector('.pcah .pcd-ph').getBoundingClientRect().bottom - 8) out.push((pan ? 'fiche ' : 'page ') + s.textContent); } return out; }, pan));
  ok('Accueil : le nom en caractères reste entier dans la photo, pour les vingt lieux', !noms.length, noms.slice(0, 6).join(' | '));
  const serre = await p.evaluate(() => Object.keys(FICHES).filter(id => FICHES[FICHES[id].parent]).map(id => { openFiche(id); const e = document.querySelector('#sheet [data-parent] .btn'); if (!e) return id + ' sans lien'; const g = document.createRange(); g.selectNodeContents(e.firstChild); const R = e.getBoundingClientRect(), T = [...g.getClientRects()]; return Math.min(T[0].top - R.top, R.bottom - T[T.length - 1].bottom) < 6 ? id : ''; }).filter(Boolean));
  ok('Fiche : « Adresse décrite dans… » a de l\'air, même sur trois lignes', !serre.length, serre.slice(0, 6).join(' | '));
  await ctx.close();
});

// 13 · v7.30.2 : un clic droit ou un double-clic ne surligne pas le menu ni les boutons ; les textes d'une fiche se copient
partie(async () => {
  const { ctx, p, W } = await ouvre(1440, 900); const pb = [];
  for (const [nom, f] of [['accueil', () => showTab('accueil')], ['lieux', () => showTab('explorer')], ['voyages', () => showTab('guides')], ['ville', () => openDest('pekin')], ['carte', () => showTab('carte')], ['campus', () => showTab('npu')], ['ia', () => showTab('ia')], ['carnet', () => showTab('carnet')], ['fiche', () => openFiche('xian-008')], ['carton', () => openShow('halal')]]) {
    await p.evaluate(f); await W(160);
    pb.push(...await p.evaluate(nom => { const out = [], w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); let n; while (n = w.nextNode()) { const e = n.parentElement; if (!n.data.trim() || !e.getClientRects().length || !e.closest('button,summary,a.btn,.pcnav')) continue; const s = getComputedStyle(e); if ((s.userSelect || s.webkitUserSelect) !== 'none') out.push(nom + ' : ' + n.data.trim().slice(0, 30)); } return out; }, nom));
  }
  ok('Le texte du menu et des boutons ne se surligne pas', !pb.length, pb.slice(0, 5).join(' | '));
  const copie = await p.evaluate(() => { closeShow(); openFiche('xian-008'); return ['.dec-t', '.avis', '.zh'].map(s => { const e = [...document.querySelectorAll('#sheet ' + s)].find(x => !x.closest('button,summary')); return e ? getComputedStyle(e).userSelect : 'absent'; }); });
  ok('Fiche : le nom chinois, les infos et l\'avis se copient', copie.every(x => x === 'auto' || x === 'text'), copie);
  await ctx.close();
});

// 14 · v7.34.1 : tard le soir, une ou deux sorties au lieu de quatre ; les cartes ne s'étirent pas en bandes
partie(async () => {
  const { ctx, p, W } = await ouvre(1440, 900); const pb = [], vus = new Set();
  for (const w of [900, 1024, 1440, 1920]) { await p.setViewportSize({ width: w, height: 900 }); await W(150);
    for (const [j, hm, n] of [['2027-03-25', '20:45', 2], ['2027-03-25', '21:10', 1]]) {
      const r = await p.evaluate(([j, hm]) => { showTab('accueil'); setSim(j, hm); setVoie('ville'); const g = document.querySelector('.pca-g'), C = g ? [...g.querySelectorAll('.ca')] : [], out = [];
        for (const e of C) { const c = e.getBoundingClientRect(), f = e.querySelector('.ca-ph').getBoundingClientRect(); if (f.height > f.width * 1.35) out.push('photo en bande ' + Math.round(f.width) + '×' + Math.round(f.height)); if (f.width > f.height * 4) out.push('photo en bandeau ' + Math.round(f.width) + '×' + Math.round(f.height));
          if ([...e.querySelectorAll('.btns .btn')].some(b => b.getClientRects().length && b.getBoundingClientRect().right > c.right - 8)) out.push('bouton coupé'); }
        return { n: C.length, out }; }, [j, hm]);
      vus.add(r.n); if (r.n !== n) pb.push(`${w} ${hm} : ${r.n} carte(s) au lieu de ${n}`); pb.push(...r.out.map(x => `${w} ${hm} : ${x}`)); } }
  ok('Accueil, une ou deux sorties seulement : photos en bonnes proportions, boutons entiers, de 900 à 1920 px', !pb.length, pb.slice(0, 6).join(' | '));
  await ctx.close();
});

await Promise.all([0, 1, 2].map(async () => { while (PARTIES.length) { const f = PARTIES.shift(); try { await f(); } catch (e) { ok('Une partie s\'est arrêtée', false, e.message.slice(0, 500)); } } }));
ok('Aucune requête vers l\'extérieur, aucune erreur JavaScript', !externes.length && !erreurs.length, externes.concat(erreurs).slice(0, 4).join(' | '));
await browser.close();
const ko = res.filter(x => !x).length; console.log('\n' + (ko ? ko + ' échec(s)' : res.length + '/' + res.length)); process.exit(ko ? 1 : 0);
