// Garde-fous de la V6 : une version qui échoue à l'un d'eux n'est pas publiée.
// Usage : node tests/gardefous.mjs [adresse de la version testée] [adresse de la v5.44 pour la migration]
// Il faut Playwright et Chrome (chemins ci-dessous) et un serveur local qui sert le dépôt.
import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const PW = process.env.PW || '/opt/node22/lib/node_modules/playwright';
const { chromium } = require(PW);
const BASE = process.argv[2] || 'http://127.0.0.1:8765/';
const ANCIENNE = process.argv[3] || '';
const LOT = Number(process.env.LOT || 4);            // garde-fous actifs selon le lot livré (3 = écrans clés)
const CHROME = process.env.CHROME || '/usr/bin/google-chrome';
const res = []; const ok = (nom, bon, detail = '') => { res.push({ nom, bon, detail }); console.log((bon ? 'OK   ' : 'ÉCHEC') + ' · ' + nom + (detail ? ' · ' + detail : '')); };

const browser = await chromium.launch({ executablePath: CHROME, headless: true });
async function contexte(vw = 390, vh = 844, opts = {}) {
  const ctx = await browser.newContext({ viewport: { width: vw, height: vh }, deviceScaleFactor: 2, isMobile: true, hasTouch: true,
    locale: 'fr-FR', timezoneId: 'Asia/Shanghai', serviceWorkers: opts.sw ? 'allow' : 'block' });
  const externes = [];
  await ctx.route('**/*', r => { const u = r.request().url(); if (u.startsWith(BASE) || (ANCIENNE && u.startsWith(ANCIENNE))) return r.continue(); externes.push(u); return r.abort(); });
  const page = await ctx.newPage(); const erreurs = [];
  page.on('pageerror', e => erreurs.push(e.message)); page.on('console', m => { if (m.type() === 'error') erreurs.push(m.text()); });
  return { ctx, page, externes, erreurs };
}
const attendre = ms => new Promise(r => setTimeout(r, ms));

// A · chargement, erreurs, requêtes externes, poids
{
  const { ctx, page, externes, erreurs } = await contexte();
  await page.goto(BASE, { waitUntil: 'load' }); await attendre(1500);
  const poids = (await (await page.request.get(BASE + 'index.html')).body()).length;
  ok('Poids de index.html ≤ 3,4 Mo (v7.1 : la taille n\'est plus une contrainte, garde-fou contre un fichier gonflé par erreur ; v7.4 : +121 fiches ; v7.7 : +108 adresses Dianping ; v7.11 : manques des dossiers et Shenzhen ; v7.22 : 33 événements et saisons datés ; v7.24 : voyages par étape ; v7.25 et 7.26 : nouveaux écrans ; v7.31 et 7.32 : synchro, mises à jour depuis la Chine ; v7.44 : 3,4 Mo)', poids <= 3400000, (poids / 1e6).toFixed(3) + ' Mo');
  ok('Aucune erreur au chargement', erreurs.length === 0, erreurs.slice(0, 3).join(' | '));
  ok('Aucune requête externe au chargement', externes.length === 0, externes.slice(0, 3).join(' | '));
  await ctx.close();
}

// B · système : tailles, rayons, rouge, contraste, dans les deux thèmes, sur les écrans principaux
const ECRANS = [
  ['aujourd\'hui', () => { closeSheet(); closeShow(); showTab('accueil'); }],
  ['explorer', () => { showTab('explorer'); }],
  ['carte', () => { showTab('carte'); }],
  ['guides', () => { showTab('guides'); }],
  ['campus', () => { showTab('npu'); }],
  ['destination', () => { openDest('chengdu'); }],
  ['carnet', () => { showTab('carnet'); }],
  ['fiche', () => { openFiche('xian-001'); }],
  ['carton', () => { closeSheet(); openShow('halal'); }],
  ['carton-lieu', () => { closeShow(); openShow('dest', 'xian-001'); }],
  ['ia', () => { closeShow(); showTab('ia'); }],
  ['ia-vérifications', () => { iaVue('verif'); }],
  ['ia-nouveautés', () => { iaVue('nouv'); }],
  ['qui répond', () => { iaVue('disc'); openQuiRepond(); }],
  ['filtres', () => { closeSheet(); showTab('explorer'); openXFiltres(); }],
  ['budget', () => { closeSheet(); openBudget(); }],
  ['réglages', () => { closeSheet(); openSettings(); }],
  ['ia et github', () => { closeSheet(); openReglagesGH(); }],
  ['week-ends depuis aujourd\'hui', () => { closeSheet(); closeShow(); showTab('accueil'); depuisAccueil('guides'); }],
  ['aperçu de mars', () => { closeSheet(); closeShow(); showTab('accueil'); setSim('2027-03-23', '18:30'); }],
];
const ROUGE_PERMIS = '.btn.primary, .tab.on, .ph-vide, .h1 em, .em, .stamp, .sceau, .stp, .tamp, .sbtn.on.envie, .visite, .cover .seal-big, .item.danger, .btn.efface, [data-danger], [data-rouge], .osm';
async function scan(page, theme) {
  return page.evaluate(({ theme, ROUGE_PERMIS }) => {
    document.documentElement.setAttribute('data-theme', theme);
    const px = v => parseFloat(v) || 0;
    const rgb = c => { const m = String(c).match(/rgba?\(([^)]+)\)/); if (!m) return null; const p = m[1].split(/[ ,/]+/).filter(Boolean).map(Number); return { r: p[0], g: p[1], b: p[2], a: p.length > 3 ? p[3] : 1 }; };
    const lum = c => { const f = v => { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }; return .2126 * f(c.r) + .7152 * f(c.g) + .0722 * f(c.b); };
    const fond = el => { let couches = []; for (let e = el; e; e = e.parentElement) { const c = rgb(getComputedStyle(e).backgroundColor); if (c && c.a > 0) { couches.push(c); if (c.a >= .99) break; } } let r = { r: 255, g: 255, b: 255 }; for (const c of couches.reverse()) r = { r: c.r * c.a + r.r * (1 - c.a), g: c.g * c.a + r.g * (1 - c.a), b: c.b * c.a + r.b * (1 - c.a) }; return r; };
    const sceau = rgb(getComputedStyle(document.documentElement).getPropertyValue('--seal').trim().replace(/^#(..)(..)(..)$/, (m, a, b, c) => `rgb(${parseInt(a, 16)},${parseInt(b, 16)},${parseInt(c, 16)})`));
    const memeCouleur = (a, b) => a && b && a.a > .5 && Math.abs(a.r - b.r) + Math.abs(a.g - b.g) + Math.abs(a.b - b.b) < 12;
    const tailles = new Set([13, 15, 17, 20, 28, 34, 38]), rayons = new Set([0, 8, 14, 18, 999]);   // v7.1 : titres de 38, cartes de 18
    const pb = { taille: [], rayon: [], rouge: [], contraste: [], chevauche: [] };
    const nom = e => (e.id ? '#' + e.id : e.tagName.toLowerCase()) + (e.classList.length ? '.' + [...e.classList].slice(0, 2).join('.') : '') + ' « ' + (e.textContent || '').trim().slice(0, 24) + ' »';
    const opaciteEff = e => { let o = 1; for (let x = e; x && x !== document.documentElement; x = x.parentElement) o *= parseFloat(getComputedStyle(x).opacity); return o; };
    const decoupe = (e, q, soi) => { let r = { l: q.left, t: q.top, rr: q.right, b: q.bottom }; for (let x = soi ? e : e.parentElement; x && x !== document.body; x = x.parentElement) { const st = getComputedStyle(x); if (st.overflow !== 'visible' || st.overflowX !== 'visible' || st.overflowY !== 'visible') { const c = x.getBoundingClientRect(); r = { l: Math.max(r.l, c.left), t: Math.max(r.t, c.top), rr: Math.min(r.rr, c.right), b: Math.min(r.b, c.bottom) }; } } r.l = Math.max(r.l, 0); r.t = Math.max(r.t, 0); r.rr = Math.min(r.rr, innerWidth); r.b = Math.min(r.b, innerHeight); return r.rr - r.l > 1 && r.b - r.t > 1 ? { left: r.l, top: r.t, right: r.rr, bottom: r.b, width: r.rr - r.l, height: r.b - r.t } : null; };
    const visibles = [...document.querySelectorAll('#app *')].filter(e => { if (e.closest('svg') && e.tagName.toLowerCase() !== 'svg') return false; const r = e.getBoundingClientRect(); if (!r.width || !r.height || r.bottom < 0 || r.top > innerHeight || r.right < 0 || r.left > innerWidth) return false; if (!decoupe(e, r)) return false; const s = getComputedStyle(e); if (e.checkVisibility && !e.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true, contentVisibilityAuto: true })) return false; return s.visibility !== 'hidden' && s.display !== 'none' && opaciteEff(e) > .05 && !e.closest('[inert]'); });
    for (const e of visibles) {
      const s = getComputedStyle(e), texte = [...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim());
      if (texte) {
        const t = Math.round(px(s.fontSize)), dansCarton = !!e.closest('#show'), onglet = !!e.closest('.tabbar');
        const permis = tailles.has(t) || (onglet && t === 12) || (dansCarton && [40, 150].includes(t)) || !!e.closest('.ph-vide');   // v7.1 : caractères décoratifs à la place d'une photo
        if (!permis) pb.taille.push(t + ' px ' + nom(e));
        const c = rgb(s.color), f = fond(e); if (c) { const L1 = lum(c), L2 = lum(f); const ratio = (Math.max(L1, L2) + .05) / (Math.min(L1, L2) + .05); const grand = t >= 24 || (t >= 18.6 && +s.fontWeight >= 600); if (ratio < (grand ? 3 : 4.5) && c.a > .5) pb.contraste.push(ratio.toFixed(2) + ' ' + nom(e)); }
        if (memeCouleur(rgb(s.color), sceau) && !e.closest(ROUGE_PERMIS)) pb.rouge.push('texte ' + nom(e));
      }
      const bordure = px(s.borderTopWidth) > 0 && s.borderTopStyle !== 'none', fondVisible = (rgb(s.backgroundColor) || { a: 0 }).a > 0;
      if (bordure || fondVisible) {
        for (const k of ['borderTopLeftRadius', 'borderTopRightRadius', 'borderBottomLeftRadius', 'borderBottomRightRadius']) {
          const v = s[k]; if (v.includes('%')) { if (v !== '50%') pb.rayon.push(v + ' ' + nom(e)); continue; }
          const n = Math.round(px(v)), r = e.getBoundingClientRect();
          if (!rayons.has(n) && !(n >= Math.min(r.width, r.height) / 2 - 1)) { pb.rayon.push(n + ' px ' + nom(e)); break; }
        }
        if ((fondVisible && memeCouleur(rgb(s.backgroundColor), sceau)) || (bordure && memeCouleur(rgb(s.borderTopColor), sceau))) if (!e.closest(ROUGE_PERMIS)) pb.rouge.push('fond/bord ' + nom(e));
      }
    }
    // textes qui se chevauchent (rectangles des lignes de texte, hors parents et enfants)
    const calque = e => { for (let x = e; x && x.id !== 'app'; x = x.parentElement) { const p = getComputedStyle(x).position; if (p === 'sticky' || p === 'fixed' || p === 'absolute') return x; } return null; };
    const boites = [];
    for (const e of visibles) for (const n of e.childNodes) if (n.nodeType === 3 && n.textContent.trim()) { const r = document.createRange(); r.selectNodeContents(n); for (const q0 of r.getClientRects()) { const q = decoupe(e, q0, true); if (q && q.width > 2 && q.height > 2 && q0.height - q.height < 2) boites.push({ e, q, c: calque(e) }); } }
    for (let i = 0; i < boites.length; i++) for (let j = i + 1; j < boites.length; j++) {
      const a = boites[i], b = boites[j]; if (a.e === b.e || a.e.contains(b.e) || b.e.contains(a.e) || a.c !== b.c) continue;
      const x = Math.min(a.q.right, b.q.right) - Math.max(a.q.left, b.q.left), y = Math.min(a.q.bottom, b.q.bottom) - Math.max(a.q.top, b.q.top);
      if (!(x > 2 && y > Math.min(a.q.height, b.q.height) * .35)) continue;
      // confirmation : au centre de l'intersection, les deux textes sont-ils réellement visibles (aucun fond opaque entre eux) ?
      const cx = (Math.max(a.q.left, b.q.left) + Math.min(a.q.right, b.q.right)) / 2, cy = (Math.max(a.q.top, b.q.top) + Math.min(a.q.bottom, b.q.bottom)) / 2;
      const pile = document.elementsFromPoint(cx, cy);
      const ia = pile.findIndex(z => a.e === z || a.e.contains(z)), ib = pile.findIndex(z => b.e === z || b.e.contains(z));
      if (ia < 0 && ib < 0) continue;
      const haut = Math.min(ia < 0 ? 1e9 : ia, ib < 0 ? 1e9 : ib), bas = Math.max(ia, ib);
      if (ia < 0 || ib < 0) continue; // l'un des deux est entièrement recouvert à cet endroit
      const cache = pile.slice(haut + 1, bas).some(z => { const c = rgb(getComputedStyle(z).backgroundColor); return c && c.a > .9 && !(a.e.contains(z) || b.e.contains(z)); });
      if (!cache) pb.chevauche.push(nom(a.e) + ' × ' + nom(b.e));
    }
    for (const k in pb) pb[k] = [...new Set(pb[k])];
    return pb;
  }, { theme, ROUGE_PERMIS });
}
{
  const { ctx, page } = await contexte();
  await page.goto(BASE, { waitUntil: 'load' }); await attendre(1200);
  const total = { taille: [], rayon: [], rouge: [], contraste: [], chevauche: [] };
  for (const theme of ['clair', 'sombre']) for (const [nomE, fn] of ECRANS) {
    try { await page.evaluate(fn); } catch (e) { total.taille.push('écran ' + nomE + ' : ' + String(e).slice(0, 80)); }
    await attendre(350);
    for (let pas = 0; pas < 6; pas++) {
      const encore = await page.evaluate(pas => { const c = document.querySelector('#sheet.on') || document.querySelector('.screen.on'); if (!c || document.querySelector('#show.on')) return pas === 0; const y = pas * (c.clientHeight - 80); if (pas && y >= c.scrollHeight - 20) return false; c.scrollTop = y; return true; }, pas);
      if (!encore) break;
      await attendre(120);
      const pb = await scan(page, theme);
      for (const k in pb) for (const x of pb[k]) total[k].push(theme + ' · ' + nomE + ' · ' + x);
    }
    await page.evaluate(() => { const c = document.querySelector('#sheet.on') || document.querySelector('.screen.on'); if (c) c.scrollTop = 0; });
  }
  for (const k in total) total[k] = [...new Set(total[k])];
  ok('Tailles de texte dans l\'échelle', total.taille.length === 0, total.taille.length + ' écarts' + (total.taille.length ? ' : ' + total.taille.slice(0, 6).join(' | ') : ''));
  ok('Rayons 8 / 14 / 18 / 999', total.rayon.length === 0, total.rayon.length + ' écarts' + (total.rayon.length ? ' : ' + total.rayon.slice(0, 6).join(' | ') : ''));
  ok('Rouge réservé (sceau, marques actives, danger)', total.rouge.length === 0, total.rouge.length + ' écarts' + (total.rouge.length ? ' : ' + total.rouge.slice(0, 6).join(' | ') : ''));
  ok('Contraste du texte ≥ 4,5:1 (3:1 en grand)', total.contraste.length === 0, total.contraste.length + ' écarts' + (total.contraste.length ? ' : ' + total.contraste.slice(0, 6).join(' | ') : ''));
  ok('Aucun texte ne se chevauche', total.chevauche.length === 0, total.chevauche.length + ' cas' + (total.chevauche.length ? ' : ' + total.chevauche.slice(0, 8).join(' | ') : ''));
  if (process.env.DETAIL) console.log(JSON.stringify(total, null, 1));
  await ctx.close();
}

// C · élément principal visible sans défiler (lot 3 et après)
if (LOT >= 3) for (const [vw, vh] of [[375, 667], [390, 664]]) {
  const { ctx, page } = await contexte(vw, vh);
  await page.goto(BASE, { waitUntil: 'load' }); await attendre(1200);
  const cas = [
    ['objet du tri (préparation)', () => { showTab('aujourdhui'); }, '[data-principal]'],
    ['proposition (sur place)', () => { setSim('2027-03-23', '18:30'); showTab('aujourdhui'); }, '[data-principal]'],
    ['nom du lieu (fiche)', () => { openFiche('xian-001'); }, '#sheet [data-fiche-nom]'],
    ['phrase du carton', () => { closeSheet(); openShow('halal'); }, '#show [data-principal]'],
  ];
  for (const [nomC, fn, sel] of cas) {
    await page.evaluate(fn); await attendre(450);
    const vu = await page.evaluate(sel => { const e = document.querySelector(sel); if (!e) return 'absent'; const r = e.getBoundingClientRect(), tab = document.querySelector('.tabbar'); const bas = (document.querySelector('#sheet.on') || document.querySelector('#show.on')) ? innerHeight : (tab ? tab.getBoundingClientRect().top : innerHeight); return r.top >= 0 && r.bottom <= bas + 1 ? '' : 'bas à ' + Math.round(r.bottom) + ' px pour ' + Math.round(bas); }, sel);
    ok('Visible sans défiler en ' + vw + '×' + vh + ' : ' + nomC, vu === '', vu);
  }
  await ctx.close();
}

// C (suite) · le bouton de la proposition se voit sans défiler, à toute heure (v7.26 : avant, seul le titre était vérifié)
if (LOT >= 3) for (const [vw, vh] of [[375, 667], [390, 664], [390, 844]]) {
  const { ctx, page } = await contexte(vw, vh);
  await page.goto(BASE, { waitUntil: 'load' }); await attendre(1200);
  const R = await page.evaluate(pas => { const L = []; let n = 0; showTab('accueil');
    for (const d = new Date('2027-03-02T12:00Z'); d < new Date('2027-07-01'); d.setUTCDate(d.getUTCDate() + pas)) for (const h of ['09:30', '14:00', '18:30', '21:00', '22:50']) {
      const iso = d.toISOString().slice(0, 10); setSim(iso, h); showTab('accueil'); const e = document.querySelector('#s-accueil [data-voir], #s-accueil [data-rentrer] .btn'); if (!e) continue; n++;
      const r = e.getBoundingClientRect(), bas = document.querySelector('.tabbar').getBoundingClientRect().top; if (r.top < 0 || r.bottom > bas + 1) L.push(iso + ' ' + h + ' : ' + Math.round(r.bottom) + ' px pour ' + Math.round(bas)); }
    return { n, L }; }, +(process.env.PAS || 9));
  ok('Bouton de la proposition visible sans défiler en ' + vw + '×' + vh + ' (' + R.n + ' moments)', R.n > 40 && !R.L.length, R.L.length + ' : ' + R.L.slice(0, 4).join(' | '));
  await ctx.close();
}

// D · aperçu de mars signalé sur tous les écrans (lot 3 et après)
if (LOT >= 3) {
  const { ctx, page } = await contexte();
  await page.goto(BASE, { waitUntil: 'load' }); await attendre(1200);
  await page.evaluate(() => setSim('2027-03-23', '18:30'));
  const manque = [];
  for (const t of ['aujourdhui', 'explorer', 'ia', 'carnet']) { await page.evaluate(t => showTab(t), t); await attendre(250); if (!(await page.evaluate(() => { const b = document.querySelector('.apercu'); return !!b && b.getBoundingClientRect().height > 0; }))) manque.push(t); }
  await page.evaluate(() => openFiche('xian-001')); await attendre(300);
  if (!(await page.evaluate(() => { const b = document.querySelector('.apercu'); const r = b && b.getBoundingClientRect(); return !!r && r.height > 0 && r.bottom <= document.querySelector('#sheet').getBoundingClientRect().top + 2; }))) manque.push('fiche');
  ok('Bandeau d\'aperçu sur tous les écrans', manque.length === 0, manque.join(', '));
  await ctx.close();
}

// E · hors ligne : 0 requête externe, fiche et carton utilisables
{
  const { ctx, page, externes, erreurs } = await contexte(390, 844, { sw: true });
  await page.goto(BASE, { waitUntil: 'load' });
  await page.evaluate(async () => { const r = await navigator.serviceWorker.ready; return !!r.active; }).catch(() => false);
  await attendre(1500);
  await ctx.setOffline(true);
  await page.reload({ waitUntil: 'load' }).catch(() => {}); await attendre(1200);
  const marche = await page.evaluate(() => { try { openFiche('xian-001'); const a = !!document.querySelector('#sheet.on .zhname'); closeSheet(); openShow('halal'); const b = document.querySelector('#show.on'); closeShow(); return a && !!b; } catch (e) { return false; } }).catch(() => false);
  ok('Hors ligne : l\'app se rouvre, fiche et carton marchent', marche, erreurs.slice(0, 2).join(' | '));
  ok('Hors ligne : aucune requête externe', externes.length === 0, externes.slice(0, 3).join(' | '));
  await ctx.close();
}

// G · petits et grands écrans, cartons en paysage (lot 4 et après) : rien ne déborde en largeur, aucun texte ne se chevauche
if (LOT >= 4) {
  const ECRANS_L = [
    ['préparation', () => { closeSheet(); closeShow(); setSim(null); showTab('accueil'); }],
    ['sur place', () => { setSim('2027-03-23', '18:30'); showTab('accueil'); }],
    ['explorer', () => { showTab('explorer'); }],
    ['guides', () => { showTab('guides'); }],
    ['campus', () => { showTab('npu'); }],
    ['week-ends depuis aujourd\'hui', () => { showTab('accueil'); depuisAccueil('guides'); }],
    ['destination · programme', () => { openDest('chengdu'); }],
    ['destination · à réserver', () => { destO('resa'); }],
    ['destination · lieux', () => { openDest('pekin', 'lieux'); }],
    ['destination · infos', () => { destO('infos'); }],
    ['ia', () => { showTab('ia'); }],
    ['carnet', () => { showTab('carnet'); }],
    ['fiche', () => { openFiche('xian-001'); }],
    ['carton', () => { closeSheet(); openShow('halal'); }],
    ['carton du lieu', () => { closeShow(); openShow('chauffeur', 'xian-001'); }],
  ];
  const deborde = [], chev = [];
  for (const [vw, vh] of [[320, 568], [375, 667], [390, 844], [430, 932]]) {
    const { ctx, page } = await contexte(vw, vh);
    await page.goto(BASE, { waitUntil: 'load' }); await attendre(1200);
    for (const [nomE, fn] of ECRANS_L) {
      try { await page.evaluate(fn); } catch (e) { deborde.push(vw + ' · ' + nomE + ' : ' + String(e).slice(0, 60)); continue; }
      await attendre(300);
      const d = await page.evaluate(() => { const c = document.querySelector('#show.on') || document.querySelector('#sheet.on') || document.querySelector('.screen.on'); const r = [];
        if (document.documentElement.scrollWidth > innerWidth + 1) r.push('page ' + document.documentElement.scrollWidth + ' px');
        if (c && c.scrollWidth > c.clientWidth + 1) r.push((c.id || c.className) + ' ' + c.scrollWidth + '/' + c.clientWidth + ' px');
        return r.join(', '); });
      if (d) deborde.push(vw + ' · ' + nomE + ' · ' + d);
      const pb = await scan(page, 'clair'); for (const x of pb.chevauche) chev.push(vw + ' · ' + nomE + ' · ' + x);
    }
    await ctx.close();
  }
  ok('320, 375, 390 et 430 px : rien ne déborde en largeur', deborde.length === 0, deborde.length + ' cas' + (deborde.length ? ' : ' + deborde.slice(0, 6).join(' | ') : ''));
  ok('320, 375, 390 et 430 px : aucun texte ne se chevauche', chev.length === 0, chev.length + ' cas' + (chev.length ? ' : ' + [...new Set(chev)].slice(0, 6).join(' | ') : ''));
  const pays = [];
  for (const [vw, vh] of [[667, 375], [844, 390]]) {
    const { ctx, page } = await contexte(vw, vh);
    await page.goto(BASE, { waitUntil: 'load' }); await attendre(1200);
    for (const [nomC, fn] of [['halal', () => openShow('halal')], ['lieu', () => { closeShow(); openShow('chauffeur', 'xian-001'); }], ['rentrer', () => { closeShow(); openShow('campus'); }]]) {
      await page.evaluate(fn); await attendre(350);
      const v = await page.evaluate(() => { const e = document.querySelector('#show.on [data-principal]') || document.querySelector('#show.on .addr'); if (!e) return 'élément principal absent'; const r = e.getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight + 1 && r.right <= innerWidth + 1 ? '' : 'hors écran (' + Math.round(r.bottom) + ' px pour ' + innerHeight + ')'; });
      if (v) pays.push(vw + '×' + vh + ' · ' + nomC + ' · ' + v);
      const pb = await scan(page, 'clair'); for (const x of pb.chevauche) pays.push(vw + '×' + vh + ' · ' + nomC + ' · ' + x);
    }
    await ctx.close();
  }
  ok('Cartons en paysage : texte principal entier, rien ne se chevauche', pays.length === 0, pays.slice(0, 6).join(' | '));
}

// H · un signe, un sens (v6.6) : aucun rond dessiné sans mot, ● ◐ ○ seulement pour la fiabilité ; liste Explorer en deux lignes, tri visible
{
  const { ctx, page } = await contexte(390, 664);
  await page.goto(BASE, { waitUntil: 'load' }); await attendre(1200);
  const ECRANS_S = [
    ['préparation', () => { closeSheet(); closeShow(); setSim(null); showTab('accueil'); }],
    ['sur place', () => { setSim('2027-03-23', '18:30'); showTab('accueil'); }],
    ['explorer', () => { setSim(null); ongletClic('explorer'); xVue('lieux'); }],
    ['carte', () => { xVue('carte'); S.carteAide = true; carteTeteMaj(); }],
    ['campus', () => { showTab('npu'); }],
    ['destination · lieux', () => { openDest('chengdu', 'lieux'); }],
    ['ia', () => { showTab('ia'); }],
    ['carnet', () => { showTab('carnet'); }],
    ['fiche', () => { openFiche('xian-001'); }],
    ['signes et sources', () => { closeSheet(); openNiveaux(); }],
  ];
  const pb = [];
  for (const [nomE, fn] of ECRANS_S) {
    try { await page.evaluate(fn); } catch (e) { pb.push(nomE + ' : ' + String(e).slice(0, 60)); continue; }
    await attendre(350);
    for (let pas = 0; pas < 6; pas++) {
      const encore = await page.evaluate(pas => { const c = document.querySelector('#sheet.on') || document.querySelector('.screen.on'); if (!c) return pas === 0; const y = pas * (c.clientHeight - 80); if (pas && y >= c.scrollHeight) return false; c.scrollTop = y; return true; }, pas);
      if (!encore) break;
      await attendre(100);
      const r = await page.evaluate(() => {
        const out = [];
        for (const e of document.querySelectorAll('#app *')) {
          if (e.closest('svg')) continue;
          const q = e.getBoundingClientRect(); if (!q.width || !q.height || q.bottom < 0 || q.top > innerHeight) continue;
          const s = getComputedStyle(e);
          const rond = q.width <= 14 && q.height <= 14 && Math.abs(q.width - q.height) < 1.5 && (s.borderTopLeftRadius.includes('%') || parseFloat(s.borderTopLeftRadius) >= q.width / 2 - .5) && !e.textContent.trim();
          const vu = !/rgba\(0, 0, 0, 0\)|transparent/.test(s.backgroundColor) || (parseFloat(s.borderTopWidth) > 0 && s.borderTopStyle !== 'none');
          if (rond && vu && s.visibility !== 'hidden' && s.display !== 'none') out.push('rond sans mot (' + (typeof e.className === 'string' ? e.className : e.tagName) + ')');
          for (const n of e.childNodes) if (n.nodeType === 3 && /[●◐○◯]/.test(n.textContent)) out.push('glyphe « ' + n.textContent.trim().slice(0, 30) + ' »');
          if (e.classList.contains('fia') && !e.textContent.trim()) out.push('rond de fiabilité sans mot');
          const av = getComputedStyle(e, '::before'); if (av.content && av.content !== 'none' && av.content !== 'normal' && (av.borderTopLeftRadius === '50%' || /[●◐○]/.test(av.content)) && !e.classList.contains('fia')) out.push('rond dessiné hors fiabilité (' + (typeof e.className === 'string' ? e.className : e.tagName) + ' « ' + e.textContent.trim().slice(0, 20) + ' »)');
        }
        return out;
      });
      for (const x of r) pb.push(nomE + ' · ' + x);
    }
  }
  ok('Un signe, un sens : aucun rond sans mot, ● ◐ ○ réservés à la fiabilité', pb.length === 0, pb.length + ' cas' + (pb.length ? ' : ' + [...new Set(pb)].slice(0, 6).join(' | ') : ''));
  await page.evaluate(() => { closeSheet(); setSim(null); ongletClic('explorer'); xVue('lieux'); xReset(); document.querySelector('#s-explorer').scrollTop = 0; });
  await attendre(400);
  const L = await page.evaluate(() => { const rows = [...document.querySelectorAll('#xlist .xcase')], bas = document.querySelector('.tabbar').getBoundingClientRect().top;
    const h = rows.map(r => r.getBoundingClientRect().height).sort((a, b) => a - b);
    return { lieux: rows.length, mediane: Math.round(h[Math.floor(h.length / 2)] || 0), entiers: rows.filter(r => { const q = r.getBoundingClientRect(); return q.top >= 0 && q.bottom <= bas; }).length,
      legende: !!document.querySelector('#s-explorer [data-leg]'), tri: !!document.querySelector('#s-explorer [data-xtri]'), sansHalalEcrit: rows.filter(r => r.querySelector('.d')).length }; });
  ok('Explorer (v7.25) : une grille de photos (≤ 235 px par lieu, 2 lieux entiers en 390×664), sans légende', L.lieux > 100 && L.mediane <= 235 && L.entiers >= 2 && !L.legende && !L.sansHalalEcrit, JSON.stringify(L));
  ok('Explorer : le tri est visible au-dessus de la liste', L.tri);
  await ctx.close();
}

// I · la fiche « décider d'abord » (v6.7) : « Montrer » au premier écran pour au moins 150 des 169 fiches de Xi'an (390×664),
// ni « Non trouvé » ni « manque » affichés, une seule fiabilité en tête, résumé en romain sur 3 lignes, halal dans le bloc de décision
{
  const { ctx, page } = await contexte(390, 664);
  await page.goto(BASE, { waitUntil: 'load' }); await attendre(1200);
  const F = await page.evaluate(async () => {
    const r = { xian: 0, montrer: 0, jargon: [], fia: [], avis: [], halal: [], ordre: [] };
    for (const id of Object.keys(FICHES)) {
      const f = FICHES[id]; openFiche(id); await new Promise(z => setTimeout(z, 0));
      const sh = document.querySelector('#sheet'), fi = sh.querySelector('.fiche'), bar = sh.querySelector('.sheetbar'), bt = sh.querySelector('[data-act="montrer"]');
      if (f.dest === 'xian') { r.xian++; const ph = sh.querySelector('.f-ph:not(.ph-vide)'), marge = ph ? ph.getBoundingClientRect().height : 0;   // v7.1 : une photo en tête décale d'autant
        if (bt && bar && bt.getBoundingClientRect().bottom <= bar.getBoundingClientRect().top + 1 + marge) r.montrer++; }
      if (/Non trouvé|: manque|ticket n°|GCJ-02/.test(fi.innerText)) r.jargon.push(id);
      const tete = sh.querySelector('.f-prov'); if (!tete || tete.querySelectorAll('[data-niveau]').length !== 1 || tete.querySelectorAll('[data-verif-tete]').length > 1) r.fia.push(id);
      const av = sh.querySelector('[data-avis]'); if (av && (getComputedStyle(av).fontStyle === 'italic' || av.getBoundingClientRect().height > 3 * parseFloat(getComputedStyle(av).lineHeight) + 2)) r.avis.push(id);
      if (['ok', 'prob', 'none', 'bad'].includes((f.h || {}).lvl) && !sh.querySelector('[data-dec] [data-dec-k="halal"] .hc')) r.halal.push(id);
      const dec = sh.querySelector('[data-dec]'); if (dec && bt && !(dec.compareDocumentPosition(bt) & Node.DOCUMENT_POSITION_FOLLOWING)) r.ordre.push(id);
    }
    closeSheet(); return r;
  });
  ok('Fiche : « Montrer ce lieu » au premier écran (390×664) pour au moins 150 fiches de Xi\'an', F.montrer >= 150, F.montrer + ' / ' + F.xian);
  ok('Fiche : ni « Non trouvé », ni « manque », ni numéro de ticket, ni coordonnées à l\'écran', F.jargon.length === 0, F.jargon.slice(0, 6).join(' '));
  ok('Fiche : une seule fiabilité en tête', F.fia.length === 0, F.fia.slice(0, 6).join(' '));
  ok('Fiche : résumé en romain, 3 lignes au plus', F.avis.length === 0, F.avis.slice(0, 6).join(' '));
  ok('Fiche : statut halal dans le bloc de décision, avant les boutons', F.halal.length === 0 && F.ordre.length === 0, F.halal.concat(F.ordre).slice(0, 6).join(' '));
  await ctx.close();
}

// J · noms lisibles (v6.7) : aucun choix de tri, titre de lieu, repas ou station de la carte écrit seulement en caractères
{
  const { ctx, page } = await contexte(390, 844);
  await page.goto(BASE, { waitUntil: 'load' }); await attendre(1200);
  const J = await page.evaluate(async () => {
    const seul = t => /[㐀-鿿]/.test(t) && !/[A-Za-zÀ-ÿ]{2}/.test(t), att = () => new Promise(z => setTimeout(z, 40));
    const r = { tri: [], lignes: [], fiches: [], auj: [], carte: [] };
    ongletClic('explorer'); xVue('lieux'); xSet('xs-ville', 'xian'); await att();
    r.tri = [...document.querySelectorAll('#xs-ordre option')].map(o => o.textContent).filter(seul);
    for (const v of ['xian', 'chengdu', 'lanzhou', 'pekin', 'shanghai', 'chongqing', 'guangzhou']) {
      xSet('xs-ville', v); await att();
      document.querySelectorAll('.xrow .xb > b, .xcase > b').forEach(b => { if (seul(b.textContent)) r.lignes.push(v + ' : ' + b.textContent); });
    }
    xSet('xs-ville', 'xian');
    r.fiches = Object.keys(FICHES).filter(id => seul(nomListe(id)) || seul(FICHES[id].acc || '')).slice(0, 8);
    for (const [d, h] of [['2027-03-23', '18:30'], ['2027-03-24', '12:00'], ['2027-03-27', '09:00'], ['2027-03-28', '15:00']]) {
      setSim(d, h); showTab('accueil'); await att();
      document.querySelectorAll('.screen.on .eat-n, .screen.on .pc-t, .screen.on .pc-mini b').forEach(e => { if (seul(e.textContent)) r.auj.push(d + ' ' + h + ' : ' + e.textContent); });
    }
    setSim(null); ongletClic('explorer'); xVue('carte'); await att();
    document.querySelectorAll('.screen.on svg text.lab').forEach(t => { const l = (t.firstChild && t.firstChild.nodeType === 3 ? t.firstChild.nodeValue : t.textContent) || ''; if (seul(l)) r.carte.push(l); });
    xVue('lieux'); return r;
  });
  ok('Noms lisibles : tri « près du métro … » en lettres latines', J.tri.length === 0, J.tri.slice(0, 5).join(' | '));
  ok('Noms lisibles : aucune ligne de l\'Explorer au nom en caractères seuls (7 villes)', J.lignes.length === 0, J.lignes.slice(0, 5).join(' | '));
  ok('Noms lisibles : aucun lieu au nom en caractères seuls (343 fiches)', J.fiches.length === 0, J.fiches.join(' '));
  ok('Noms lisibles : Aujourd\'hui, étapes et repas avec un nom latin', J.auj.length === 0, J.auj.slice(0, 5).join(' | '));
  ok('Noms lisibles : stations de la carte en lettres latines', J.carte.length === 0, J.carte.length + ' : ' + J.carte.slice(0, 8).join(' '));
  await ctx.close();
}

// K · tes questions halal et tes lieux (v6.8) : un « non » met le lieu « ✕ À éviter » partout et s'annule, un bilan rassurant ne change
// jamais le statut, un partage Amap ou Dianping collé est nettoyé, un lieu à toi a ses quatre actions et « Supprimer » à part, l'export garde le bilan
{
  const { ctx, page } = await contexte(390, 844);
  await page.goto(BASE, { waitUntil: 'load' }); await attendre(1200);
  const K = await page.evaluate(async () => {
    const att = (ms = 60) => new Promise(z => setTimeout(z, ms)), r = {}, Q = PH.cards.halal.questions;
    const bilan = async non => { openShow('plus'); S.plus = 'questions'; S.qa = null; renderShow(); for (let i = 0; i < Q.length; i++) { qaRep(i === non ? (Q[i].good === 'yes' ? 'no' : 'yes') : Q[i].good); await att(5); } };
    const T = [
      ['【高德地图】老米家大雨泡馍\n地址：陕西省西安市莲湖区大皮院路125号\n电话：029-87257850\nhttps://surl.amap.com/2kXyZ', '老米家大雨泡馍', '陕西省西安市莲湖区大皮院路125号'],
      ['我在这里：老米家大雨泡馍，地址：西安市莲湖区大皮院125号 https://surl.amap.com/abc', '老米家大雨泡馍', '西安市莲湖区大皮院125号'],
      ['【大众点评】老米家大雨泡馍(大皮院店) 4.6分 人均¥35 莲湖区大皮院路125号 http://dpurl.cn/abc', '老米家大雨泡馍(大皮院店)', '莲湖区大皮院路125号'],
      ['我在大众点评发现了一家很赞的商户：老米家大雨泡馍，地址：西安市莲湖区大皮院125号，快来看看吧～ http://dpurl.cn/xyz', '老米家大雨泡馍', '西安市莲湖区大皮院125号'],
      ['清真·老陈家烩菜（东新街总店）\n地址：新城区东新街326号\n营业时间：10:00-21:30\n电话：13800000000', '清真·老陈家烩菜（东新街总店）', '新城区东新街326号'],
    ];
    r.collage = T.filter(([t, n, a]) => { const c = cleanPaste(t); return c.zh !== n || c.adresse !== a; }).map(([t]) => t.slice(0, 14));
    if (cleanAdr('地址：西安市莲湖区大皮院125号  电话：029-1234567') !== '西安市莲湖区大皮院125号') r.collage.push('adresse');
    // un lieu proposé pour manger dans une sortie, puis « non » à une question
    const o = OUT.find(o => { const h = halalSite(o); return h && FICHES[h.id] && FICHES[h.id].h.lvl === h.lvl && !((o.meal || {}).subs || []).some(x => x.parent === h.id); });
    const id = o && halalSite(o).id, avant = id && FICHES[id].h.lvl; r.id = id;
    if (id) {
      openFiche(id); await bilan(1);
      r.verdict = !!document.querySelector('#show [data-verdict][data-rouge]') && !!document.querySelector('#show [data-hq-noter]');
      document.querySelector('#show [data-hq-noter]').click(); await att(300);
      r.evite = FICHES[id].h.lvl === 'evite' && !!document.querySelector('#sheet [data-dec-k="halal"] .hc.evite[data-rouge]') && !!document.querySelector('#sheet [data-hq-annuler]');
      const h2 = halalSite(o); r.sortie = !(h2 && h2.id === id);
      closeSheet(); ongletClic('explorer'); xVue('lieux'); await att(150);
      const row = document.querySelector('#xlist [data-x="' + id + '"]'); r.explorer = row ? /À éviter/.test(row.textContent) : 'ligne absente';
      const dv = document.createElement('div'); dv.innerHTML = carnetRow(id); r.carnet = !!dv.querySelector('.hc.evite');
      openFiche(id); await att(); document.querySelector('#sheet [data-hq-annuler]').click(); await att(300);
      r.annule = FICHES[id].h.lvl === avant && !(P.halalQ || {})[id] && !document.querySelector('#sheet [data-hq-annuler]');
      closeSheet();
    }
    // bilan rassurant sur un lieu « non vérifié » : le statut ne bouge pas
    const n = Object.keys(FICHES).find(k => FICHES[k].h.lvl === 'none' && (FICHES[k].ty || []).includes('manger'));
    if (n) { openFiche(n); await bilan(-1); const b = document.querySelector('#show [data-hq-noter]'); if (b) { b.click(); await att(300); }
      r.rassurant = !!b && FICHES[n].h.lvl === 'none' && /pas une preuve/.test((document.querySelector('#sheet [data-dec-k="halal"]') || {}).textContent || ''); closeSheet(); }
    // un lieu à toi
    openAdd(); await att(); document.querySelector('#a-paste').value = T[3][0]; fillPaste(); document.querySelector('#a-fr').value = 'Lieu test'; saveMine(); await att(300);
    const m = P.mine[P.mine.length - 1], sh = document.querySelector('#sheet');
    r.mine = !!m && m.zh === '老米家大雨泡馍' && m.adresse === '西安市莲湖区大皮院125号';
    const lab = [...sh.querySelectorAll('.f-act button, .f-act a, #verif-bloc [data-verif-demande]')].map(x => x.textContent.trim());
    r.actions = ['Montrer ce lieu', 'Y aller', "Demander à l'IA", 'Faire vérifier et compléter'].filter(t => !lab.includes(t));
    const su = sh.querySelector('[data-act="supprimer"]'); r.supprimer = !!su && su.hasAttribute('data-danger') && !su.closest('.f-act');
    sh.querySelector('[data-act="montrer"]').click(); await att(200); await bilan(2);
    const bm = document.querySelector('#show [data-hq-noter]'); if (bm) { bm.click(); await att(300); }
    r.mineEvite = !!bm && hqMine(m) === 'evite' && !!document.querySelector('#sheet [data-mine-open] .hc.evite');
    closeSheet();
    // export puis import : le bilan revient et s'applique
    if (id) { P.halalQ[id] = { d: '2027-03-24', t: Date.now(), ko: 2, n: Q.length }; save(); hqApplique();
      const e = JSON.stringify(exportObj()); delete P.halalQ[id]; save(); hqApplique(); const sans = FICHES[id].h.lvl;
      importText(e); await att(200); r.export = sans === avant && FICHES[id].h.lvl === 'evite' && (P.halalQ[id] || {}).ko === 2; }
    return r;
  });
  ok('Halal à toi : un partage Amap ou Dianping collé donne le nom et l\'adresse seuls', K.collage.length === 0, K.collage.join(' | '));
  ok('Halal à toi : un « non » donne « ✕ À éviter » sur la fiche, dans l\'Explorer et le Carnet, et la sortie ne le propose plus pour manger', !!(K.id && K.verdict && K.evite && K.sortie && K.explorer === true && K.carnet), JSON.stringify(K).slice(0, 200));
  ok('Halal à toi : « Annuler » rend le statut d\'avant', !!K.annule, K.id || 'aucun lieu');
  ok('Halal à toi : un bilan rassurant ne change jamais le statut', !!K.rassurant);
  ok('Lieu à toi : Montrer, Y aller, Demander à l\'IA, Faire vérifier et compléter ; Supprimer à part', !!(K.mine && K.actions.length === 0 && K.supprimer), K.actions.join(', '));
  ok('Lieu à toi : un « non » le met « ✕ À éviter »', !!K.mineEvite);
  ok('Export puis import : le bilan halal revient', !!K.export);
  await ctx.close();
}

// L · lot 5 (v6.9) : « Xi'an dans N jours » et « date à confirmer », une barre « Demander à l'IA… » sans suggestion et qui n'envoie rien,
// campus et week-ends ouverts depuis Aujourd'hui sans changer d'onglet (retour « ‹ Aujourd'hui » à la même place), Explorer inchangé,
// règle du retour sans point de départ supposé, campus « réponse d'abord », grands caractères des destinations sans lettres latines
{
  const { ctx, page, externes } = await contexte(390, 844);
  await page.goto(BASE, { waitUntil: 'load' }); await attendre(1200);
  const n0 = externes.length;
  const L = await page.evaluate(async () => {
    const att = (ms = 150) => new Promise(z => setTimeout(z, ms)), r = {}, txt = e => (e ? e.innerText || e.textContent : '').replace(/\s+/g, ' ');
    const et = () => ({ tab: S.tab, on: [...document.querySelectorAll('.tab[data-tab].on')].map(b => b.dataset.tab).join(','), back: ((document.querySelector('#s-' + S.tab + ' .backlink') || {}).textContent || '').trim() });
    closeSheet(); closeShow(); setSim(null); showTab('accueil'); await att();
    r.titre = /^Xi'an dans \d+\sjours?$/.test(document.querySelector('#s-accueil h1').textContent);
    r.date = sejourDe().ok || /date à confirmer/.test(document.querySelector('[data-sejour]').textContent);
    r.barre = !document.querySelector('#s-accueil [data-ia-barre]') && document.querySelectorAll('#s-accueil [data-avant]').length === 1;
    r.sugg = document.querySelectorAll('#s-accueil .pill:not(.ap-pill), #s-accueil .ia-sugg').length;
    const d0 = JSON.stringify([P.disc || null, P.fil || null]);
    ongletClic('ia'); await att(300);
    r.ia = S.tab === 'ia' && !!document.querySelector('#rq-texte') && JSON.stringify([P.disc || null, P.fil || null]) === d0;
    ongletClic('accueil'); await att();
    const sc = document.querySelector('#s-accueil'); sc.scrollTop = 400; await att(); const y0 = sc.scrollTop;
    document.querySelector('[data-acc-lien="campus"]').click(); await att();
    const e1 = et(); r.campus = e1.tab === 'npu' && e1.on === 'accueil' && e1.back === "Aujourd'hui";
    document.querySelector('#s-npu [data-retour-accueil]').click(); await att();
    r.retour = S.tab === 'accueil' && et().on === 'accueil' && Math.abs(sc.scrollTop - y0) <= 2;
    document.querySelector('[data-acc-lien="voyages"]').click(); await att();
    const e2 = et(); r.zz = [...document.querySelectorAll('#s-guides .dest .zz')].map(e => e.textContent).filter(t => /[A-Za-z]/.test(t));
    document.querySelector('#s-guides [data-dest="chengdu"]').click(); await att(250); const e3 = et();
    r.weekends = e2.tab === 'guides' && e2.on === 'accueil' && e2.back === "Aujourd'hui" && e3.tab === 'voyages' && e3.on === 'accueil' && e3.back === 'Week-ends et voyages';
    ongletClic('explorer'); xVue('npu'); await att();
    const e4 = et(); r.explorer = e4.tab === 'npu' && e4.on === 'explorer' && !!document.querySelector('#s-npu [data-xtete="npu"] [data-xvue="npu"].on');
    // règle du retour : la gare d'arrivée et son heure, jamais un départ supposé de Zhonglou
    const T = {}, gare = '西安国际医学中心';
    setSim('2027-03-24', '22:00'); showTab('npu'); npuVa(null); await att(250); T.maintenant = txt(document.querySelector('#s-npu [data-npu-now] .npu-rm'));
    npuVa('transports'); await att(250); T.campus = txt(document.querySelector('#s-npu [data-item="retour"]'));
    showTab('accueil'); await att(250); T.aujourdhui = txt(document.querySelector('#s-accueil [data-rentrer]'));
    setSim('2027-03-24', '21:00'); openShow('campus'); await att(300); T.carton = txt(document.querySelector('#show [data-pour-toi]'));
    closeShow(); openReperes('xian-rentrer'); await att(300); T.repere = txt(document.querySelector('#sheet [data-rm]')); closeSheet();
    r.rm = Object.entries(T).filter(([k, t]) => !t.includes(gare) || !/avant 23 h 15/.test(t) || /pars (de |vers )?(Zhonglou|钟楼)/i.test(t)).map(([k, t]) => k + ' : ' + t.slice(0, 70));
    // campus : la réponse d'abord, les sources repliées
    setSim(null); showTab('npu'); const sansRep = [], srcVisible = [];
    for (const rb of NPU_D.rub) { npuVa(rb.id); await att(60);
      document.querySelectorAll('#s-npu .npu-list > li[data-item]').forEach(li => { if (li.querySelector('.npu-q') && !li.querySelector('.npu-rep')) sansRep.push(rb.id + '/' + li.dataset.item);
        const vis = [...li.querySelectorAll('.npu-tx')].filter(x => !x.closest('details')).map(x => x.textContent).join(' ');
        if (/Source\s*:/.test(vis)) srcVisible.push(rb.id + '/' + li.dataset.item); }); }
    r.sansRep = sansRep; r.srcVisible = srcVisible;
    npuVa(null); ongletClic('accueil');
    return r;
  });
  ok('Aujourd\'hui : « Xi\'an dans N jours », « date à confirmer » tant que les dates ne sont pas confirmées', !!(L.titre && L.date));
  ok('Aujourd\'hui : avant le départ (v7.25), une seule carte « Avant de partir », sans question suggérée ; l\'onglet IA ouvre la saisie et n\'envoie rien', !!(L.barre && L.sugg === 0 && L.ia) && externes.length === n0, JSON.stringify({ barre: L.barre, sugg: L.sugg, ia: L.ia }));
  ok('Depuis Aujourd\'hui : le campus et les week-ends restent dans Aujourd\'hui, retour « ‹ Aujourd\'hui » à la même place', !!(L.campus && L.retour && L.weekends), JSON.stringify({ campus: L.campus, retour: L.retour, weekends: L.weekends }));
  ok('Depuis Explorer : Ma vie à NPU est un onglet d\'Explorer (Lieux, Carte, Voyages, NPU)', !!L.explorer);
  ok('Retour avant minuit : la gare 西安国际医学中心 et « avant 23 h 15 », sans départ supposé de Zhonglou', L.rm.length === 0, L.rm.join(' | '));
  ok('Campus : chaque élément commence par sa réponse, les sources restent repliées', L.sansRep.length === 0 && L.srcVisible.length === 0, L.sansRep.concat(L.srcVisible).slice(0, 6).join(', '));
  ok('Destinations : les grands caractères restent sans lettres latines', L.zz.length === 0, L.zz.join(', '));
  await ctx.close();
}

// M · lot 6 (v6.10) : la recherche trouve les phrases à montrer et les ouvre en grand ; la sauvegarde dit ce qui a changé depuis la dernière copie ;
// les mises à jour gardent leur dernière vérification ; plus de notes de coulisses ; typographie française ; colonne centrée sur grand écran ; cibles de 44 px
{
  const { ctx, page, externes } = await contexte(390, 844);
  await page.goto(BASE, { waitUntil: 'load' }); await attendre(1200);
  const n0 = externes.length;
  const M = await page.evaluate(async () => {
    const att = (ms = 150) => new Promise(z => setTimeout(z, ms)), r = {};
    const cherche = async q => { xChercher(); const i = document.querySelector('#xq'); i.value = q; i.dispatchEvent(new Event('input', { bubbles: true })); await att(200);
      return [...document.querySelectorAll('#qres [data-res-phrase]')].map(x => x.dataset.resPhrase + ' ' + x.querySelector('b').textContent); };
    r.toilettes = (await cherche('toilettes')).some(x => /toilettes/.test(x));
    r.xiexie = (await cherche('xiexie')).some(x => /^8-1 Merci/.test(x));
    r.hanzi = (await cherche('谢谢')).some(x => /^8-1 Merci/.test(x));
    const h = await cherche('halal'); r.halal = h.some(x => /^questions/.test(x)) && h.some(x => /^diet/.test(x)) && !h.some(x => /parle pas/.test(x));
    await cherche('toilettes'); document.querySelector('#qres [data-res-phrase="6-9"]').click(); await att(250);
    r.grand = document.querySelector('#show').classList.contains('on') && document.querySelector('#show .body').dataset.carton === 'phrase' && document.querySelector('#show [data-principal]').textContent === '请问洗手间在哪里？';
    document.querySelector('#show [data-phrases-retour]').click(); await att(200);
    r.retourGroupe = document.querySelector('#show .body').dataset.carton === 'phrases' && [...document.querySelectorAll('#show details[open]')].map(d => d.dataset.phG).join() === '6';
    closeShow(); xEffaceQ(); await att();
    // sauvegarde
    const sauve = JSON.stringify(P); P.dernierExport = ''; delete P.exportT; delete P.exportN; P.statuts = {}; P.visites = {}; P.notes = {}; save(); renderCarnet(); await att();
    const nb = x => String(x).replace(/[\u00a0\u202f]/g, ' '), ligne = () => { const s = document.querySelector('[data-menu="donnees"] small'); return [nb(s.textContent), s.classList.contains('rappel')]; };
    r.vide = ligne(); setStatut('xian-001', 'envie'); addVisit('xian-002', '2027-03-24'); renderCarnet(); await att(); r.jamais = ligne();
    P.dernierExport = new Date(Date.now() - 20 * 864e5).toISOString().slice(0, 10); P.exportT = Date.now() - 20 * 864e5; P.exportN = notesEmpreinte(); P.notes['xian-003'] = 'note'; save(); renderCarnet(); await att(); r.vieux = ligne();
    openDonnees(); await att(300); r.copie = nb(document.querySelector('#sheet [data-copie]').textContent); r.prot = !!document.querySelector('#sheet [data-protection]').textContent;
    P.exportT = Date.now(); P.exportN = notesEmpreinte(); P.dernierExport = new Date().toISOString().slice(0, 10); save(); r.ajour = depuisCopie().total === 0;
    const c = cleanStoreV5(JSON.parse(JSON.stringify(P))); r.garde = c.exportT === P.exportT && c.exportN === P.exportN;
    closeSheet(); P = JSON.parse(sauve); save(); renderCarnet();
    // mises à jour
    localStorage.removeItem('carnet-chine-maj'); openVersion(); await att(); r.majAvant = nb(document.querySelector('#sheet [data-maj-der]').textContent);
    r.majChine = /itinérance/.test(document.querySelector('#sheet [data-maj-chine]').textContent);
    document.querySelector('#sheet [data-maj]').click(); await att(1500); r.majApres = nb(document.querySelector('#sheet [data-maj-der]').textContent); closeSheet();
    // coulisses : ni dans le texte de l'app, ni dans ses données
    const src = document.querySelector('script').textContent;
    r.coulisses = (src.match(/à ta demande \(exception|ancienne synthèse|non écrit dans le dossier|Recopiés des dossiers|Mes mots, ceux de l'ancien carnet|Une « ancienne note »|version précédente du carnet/g) || []);
    // typographie : aucune espace ordinaire devant : ; ! ? » ni après «, entre un nombre et son unité
    const restes = [];
    for (const t of ['accueil', 'explorer', 'guides', 'npu', 'carnet']) { showTab(t); await att(80);
      const w = document.createTreeWalker(document.querySelector('#s-' + t), NodeFilter.SHOW_TEXT);
      while (w.nextNode()) { const n = w.currentNode; if (n.parentElement.closest('select,option,textarea,input,[contenteditable],svg')) continue; const m = n.nodeValue.match(/.{0,10}(?: [»:;!?]|« |\d (?:h|min|¥|€|jours?)(?=$|[\s.,;:!?)»\/·–-])).{0,6}/); if (m) restes.push(t + ' : ' + m[0]); } }
    openFiche('xian-123'); await att(250); { const w = document.createTreeWalker(document.querySelector('#sheet'), NodeFilter.SHOW_TEXT);
      while (w.nextNode()) { const n = w.currentNode; if (n.parentElement.closest('select,option,textarea,input,[contenteditable],svg')) continue; const m = n.nodeValue.match(/.{0,10}(?: [»:;!?]|« ).{0,6}/); if (m) restes.push('fiche : ' + m[0]); } }
    r.typo = restes; r.cesure = getComputedStyle(document.querySelector('#sheet .txt, #sheet .why, #sheet .note') || document.body).hyphens;
    // cibles : la zone de toucher des segments et des pastilles dépasse leur dessin jusqu'à 44 px
    closeSheet(); ongletClic('explorer'); xVue('lieux'); await att(200);
    const zone = e => { const q = e.getBoundingClientRect(), x = q.left + q.width / 2, h = document.elementFromPoint(x, q.top - 2), b = document.elementFromPoint(x, q.bottom + 2);
      return Math.round(q.height) >= 44 || (!!h && !!b && (h === e || e.contains(h)) && (b === e || e.contains(b)) && q.height + 4 >= 40); };
    r.cibles = [...document.querySelectorAll('#s-explorer [data-xvue], #s-explorer .xchip.xfil')].filter(e => !zone(e)).map(e => e.textContent.trim());
    showTab('accueil'); await att(); const pill = document.querySelector('#s-accueil .ap-pill'); if (pill && !zone(pill)) r.cibles.push('Aperçu de mars');
    openFiche('xian-123'); await att(250); const so = document.querySelector('#sheet [data-voir-sources]'); r.sources = so ? Math.round(so.getBoundingClientRect().height) : 0; closeSheet();
    return r;
  });
  ok('Recherche : « toilettes », « xiexie », « 谢谢 » trouvent la phrase ; « halal » donne les cartons halal, pas « hui » d\'« aujourd\'hui »', !!(M.toilettes && M.xiexie && M.hanzi && M.halal), JSON.stringify({ t: M.toilettes, x: M.xiexie, h: M.hanzi, halal: M.halal }));
  ok('Recherche : la phrase s\'ouvre en grand dans Montrer, le retour rouvre son groupe', !!(M.grand && M.retourGroupe));
  ok('Sauvegarde : « jamais exporté » neutre, puis rappel ocre avec le nombre de changements', M.vide[0] === 'jamais exporté · exporter, importer' && !M.vide[1] && M.jamais[0] === 'jamais exporté · 2 changements à mettre à l\'abri' && M.jamais[1], JSON.stringify([M.vide, M.jamais]));
  ok('Sauvegarde : copie de plus de 14 jours, ce qui a changé depuis, protection du stockage dite', /^exporté il y a 20 jours · 3 changements depuis$/.test(M.vieux[0]) && M.vieux[1] && /il y a 20 jours\)\. Depuis : 1 statut, 1 tampon, des notes\./.test(M.copie) && M.prot && M.ajour && M.garde, JSON.stringify([M.vieux, M.copie]));
  ok('Mises à jour : dernière vérification réussie gardée, conseil pour la Chine', M.majAvant === 'Pas encore vérifiée depuis ce téléphone.' && /^Dernière vérification réussie : à l'instant\.$/.test(M.majApres) && M.majChine, JSON.stringify([M.majAvant, M.majApres]));
  ok('Plus de notes de coulisses dans l\'app', M.coulisses.length === 0, M.coulisses.slice(0, 5).join(' | '));
  ok('Typographie française : espaces insécables devant : ; ! ? », après «, entre nombre et unité ; césure des paragraphes', M.typo.length === 0 && M.cesure === 'auto', M.typo.slice(0, 5).join(' | ') + ' · césure ' + M.cesure);
  ok('Cibles de 44 px : segments, puces, « Aperçu de mars », lien « Sources »', M.cibles.length === 0 && M.sources >= 44, JSON.stringify({ cibles: M.cibles, sources: M.sources }));
  ok('Lot 6 : aucune requête externe', externes.length === n0);
  await ctx.close();
}
// M (suite) · tablette debout et téléphone couché : une colonne de 640 px au centre ; la carte et le carton Montrer gardent toute la largeur (v7.30 : à partir de 900 × 500 px, c'est la version ordinateur, vérifiée dans pc.mjs)
for (const [w, h] of [[820, 1180], [844, 390]]) {
  const { ctx, page } = await contexte(w, h);
  await page.goto(BASE, { waitUntil: 'load' }); await attendre(1000);
  const G = await page.evaluate(async () => {
    const att = (ms = 200) => new Promise(z => setTimeout(z, ms)), b = s => { const q = document.querySelector(s).getBoundingClientRect(); return [Math.round(q.left), Math.round(q.width)]; };
    const r = { W: innerWidth, accueil: b('#s-accueil > *') };
    openFiche('xian-123'); await att(450); r.fiche = b('#sheet'); closeSheet(); await att();
    openShow('halal'); await att(); r.show = b('#show'); closeShow(); await att();
    ongletClic('explorer'); xVue('carte'); await att(400); r.carte = b('#s-carte'); xVue('lieux');
    return r;
  });
  const centre = x => x && x[1] === 640 && Math.abs(x[0] - (G.W - 640) / 2) <= 1;
  ok('Grand écran ' + w + '×' + h + ' : colonne de 640 px centrée, feuilles comprises ; carte et carton en pleine largeur', centre(G.accueil) && centre(G.fiche) && G.show[1] === G.W && G.carte[1] === G.W, JSON.stringify(G));
  await ctx.close();
}

// M (suite) · barre d'onglets (choix B, v6.10) : « Montrer » est un sceau rectangulaire posé dans la barre, tous les libellés sur une
// même ligne de base, aucun au bord de l'écran même à 320 px ; carte : aucune bulle ne touche un sceau ou un anneau 清真, et le nom lu
// d'une station commence par le texte de sa bulle (WCAG 2.5.3)
for (const [w, h] of [[320, 568], [390, 844]]) {
  const { ctx, page } = await contexte(w, h);
  await page.goto(BASE, { waitUntil: 'load' }); await attendre(1000);
  const T = await page.evaluate(async () => {
    const att = (ms = 150) => new Promise(z => setTimeout(z, ms)), pb = [];
    for (const t of ['accueil', 'explorer', 'ia', 'carnet']) {
      ongletClic(t); await att();
      const L = [...document.querySelectorAll('.tabbar .tab span')].map(s => { const g = document.createRange(); g.selectNodeContents(s); return g.getBoundingClientRect(); });
      const bar = document.querySelector('.tabbar').getBoundingClientRect(), d = document.querySelector('.tab-show .disc'), q = d.getBoundingClientRect();
      if (new Set(L.map(x => Math.round(x.bottom))).size !== 1) pb.push(t + ' : libellés sur plusieurs lignes de base');
      if (!(q.top >= bar.top + 2 && q.bottom <= bar.bottom)) pb.push(t + ' : sceau hors de la barre');
      if (Math.round(q.width) !== 44 || Math.round(q.height) !== 30 || getComputedStyle(d).borderTopLeftRadius !== '8px') pb.push(t + ' : sceau ' + Math.round(q.width) + '×' + Math.round(q.height));
      if (L[0].left < 2 || innerWidth - L[4].right < 2) pb.push(t + ' : libellé au bord de l\'écran');
      const e = Math.min(...L.slice(1).map((x, i) => x.left - L[i].right)); if (e < 6) pb.push(t + ' : libellés à ' + e.toFixed(1) + ' px');
    }
    ongletClic('explorer'); xVue('carte'); await att(500);
    for (let z = 0; z < 3; z++) {
      if (z) { Carte.zoomer(1.8); await att(300); }
      const marks = [...document.querySelectorAll('.marques .grp')].map(g => { const c = (g.querySelector('.okring') || g.querySelector('.seal')).getBoundingClientRect(); return { st: g.dataset.st, x: c.left - 1.5, y: c.top - 1.5, r: c.right + 1.5, b: c.bottom + 1.5 }; });
      for (const b of document.querySelectorAll('.marques .grp .bulle')) {
        const u = b.querySelector('rect').getBoundingClientRect(), g = b.closest('.grp'), lab = b.textContent.trim();
        if (g.firstElementChild !== b || !g.getAttribute('aria-label').startsWith(lab)) pb.push('carte : nom lu de « ' + lab + ' »');
        for (const m of marks) { const ix = Math.min(u.right, m.r) - Math.max(u.left, m.x), iy = Math.min(u.bottom, m.b) - Math.max(u.top, m.y); if (ix > .5 && iy > .5) pb.push('carte : « ' + lab + ' » touche ' + m.st); }
      }
    }
    xVue('lieux');
    return pb;
  });
  ok('Barre d\'onglets ' + w + ' px : « Montrer » en sceau dans la barre, une ligne de base, rien au bord ; carte : bulles nettes, nom lu = texte vu', T.length === 0, T.slice(0, 5).join(' | '));
  await ctx.close();
}

// F · migration : un export de la v5.44 importé ici garde statuts, tampons, dépenses et discussions
if (ANCIENNE) {
  const { ctx, page } = await contexte();
  await page.goto(ANCIENNE, { waitUntil: 'load' }); await attendre(1200);
  const exp = await page.evaluate(() => {
    setStatut('xian-001', 'envie'); setStatut('xian-002', 'plus');
    addVisit('xian-001', '2027-03-24');
    P.depenses = P.depenses || []; P.depenses.push({ id: 'dp-test1', d: '2027-03-24', m: 32, dev: 'CNY', cat: 'repas', voy: '', note: 'test', t: Date.now() });
    P.remarques = P.remarques || []; P.remarques.push({ id: 'rq-testmig1', t: Date.now(), texte: 'Question test migration', etat: 'envoyee', ia: 'gpt1', ouvre: true, issue: 41 });
    save(); return JSON.stringify(exportObj());
  });
  const { ctx: ctx2, page: page2 } = await contexte();
  await page2.goto(BASE, { waitUntil: 'load' }); await attendre(1200);
  const apres = await page2.evaluate(json => { importText(json); return { st: JSON.stringify(P.statuts || {}), vis: (P.visites && P.visites['xian-001'] || []).length, dep: (P.depenses || []).some(d => d.id === 'dp-test1'), rq: (P.remarques || []).some(r => r.id === 'rq-testmig1' && r.issue === 41) }; }, exp);
  const bon = apres.st.includes('envie') && apres.st.includes('plus') && apres.vis >= 1 && apres.dep && apres.rq;
  ok('Migration v5.44 → cette version', bon, JSON.stringify(apres).slice(0, 160));
  await ctx.close(); await ctx2.close();
}

// v7.31 : chaque donnée du carnet est partagée par la synchro (syPlat et syPose), ou laissée exprès sur son appareil. Une nouvelle donnée se range dans une des deux listes
{ const { ctx, page } = await contexte(); await page.goto(BASE, { waitUntil: 'load' }); await attendre(600);
  const v = await page.evaluate(() => { const partage = [...SY_OBJ, ...SY_LST, 'visites', 'plan', 'planSuppr', 'rqSuppr', 'reglages', 'budget', 'recent'], reste = ['v', 'archives', 'dernierExport']; return Object.keys(emptyStore()).filter(k => !partage.includes(k) && !reste.includes(k)); });
  ok('Synchro : aucune donnée du carnet oubliée', !v.length, v.join(', ') + (v.length ? ' : à ajouter dans syPlat et syPose' : '')); await ctx.close(); }

// v7.32.1 : l'app rechargée (iOS la ferme souvent en arrière-plan) rouvre la fiche au même endroit, avec sa vérification par une IA ; un seul « retour » la ferme
for (const [nom, vw, vh] of [['téléphone', 390, 844], ['ordinateur', 1440, 900]]) { const { ctx, page, erreurs } = await contexte(vw, vh); await page.goto(BASE, { waitUntil: 'load' }); await attendre(600);
  await page.evaluate(() => { P.remarques.push(cleanRemarque({ id: 'rq-recharge1', t: Date.now(), texte: 'Vérifie', etat: 'envoyee', ia: 'claude', lieu: 'xian-010', issue: 7 })); save(); showTab('explorer'); openSortie('qm-soir'); openFiche('xian-010'); }); await attendre(500);
  await page.evaluate(() => { document.querySelector('#sheet').scrollTop = 300; }); await attendre(500); const vue = () => page.evaluate(() => { const s = document.querySelector('#sheet'); return { on: s.classList.contains('on'), y: Math.round(s.scrollTop), t: s.textContent.includes('秦腔') || /qinqiang/.test(s.textContent), pile: PILE.filter(c => c.k === 'sheet').map(c => c.fn).join(), tab: S.tab }; });
  const av = await vue(); await page.reload({ waitUntil: 'load' }); await attendre(900); const ap = await vue(); await page.goBack().catch(() => {}); await attendre(500); const re = await vue();
  ok('Recharger garde la fiche ouverte (' + nom + ') : même fiche, même endroit, un seul retour pour en sortir', av.on && ap.on && ap.t && ap.pile === av.pile && ap.tab === 'explorer' && Math.abs(ap.y - av.y) < 60 && !re.pile.includes('openFiche') && re.tab === 'explorer' && !erreurs.length, JSON.stringify([av, ap, re, erreurs.slice(0, 2)])); await ctx.close(); }

await browser.close();
const echecs = res.filter(r => !r.bon);
console.log('\n' + (echecs.length ? echecs.length + ' garde-fou(s) en échec : version à ne pas publier.' : 'Tous les garde-fous passent.'));
process.exit(echecs.length ? 1 : 0);
