// Tests de la v7.43 : choisir une sortie (« J'y vais ») et la suivre étape par étape sur « Aujourd'hui ».
// Usage : node tests/guide.mjs [adresse du dépôt servi]   (Playwright et Chrome requis)
import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PW || '/opt/node22/lib/node_modules/playwright');
const BASE = process.argv[2] || 'http://127.0.0.1:8765/';
const browser = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', headless: true });
const res = []; const ok = (nom, bon, detail = '') => { res.push(bon); console.log((bon ? 'OK   ' : 'ÉCHEC') + ' · ' + nom + (detail && !bon ? ' · ' + detail : '')); };
const erreurs = [];
const ouvrir = async (iso, vue = { width: 390, height: 844 }) => { const ctx = await browser.newContext({ viewport: vue, isMobile: vue.width < 600, hasTouch: vue.width < 600, locale: 'fr-FR', timezoneId: 'Asia/Shanghai', serviceWorkers: 'block' });
  await ctx.route('**/*', r => r.request().url().startsWith(BASE) ? r.continue() : r.abort());
  const p = await ctx.newPage(); p.on('pageerror', e => erreurs.push(String(e))); if (iso) await p.clock.install({ time: new Date(iso + '+08:00') });
  await p.goto(BASE, { waitUntil: 'load' }); await p.waitForTimeout(iso ? 300 : 700); if (iso) await p.clock.runFor(1500); return p; };
const pas = p => p.evaluate(() => { const s = document.querySelector('#s-accueil [data-sg]'); return s ? { id: s.dataset.sg, k: s.querySelector('[data-sg-etape]').dataset.sgEtape, i: +/étape (\d+)/.exec(s.querySelector('.sg-k').textContent)[1], n: s.querySelectorAll('.sg-p li').length, pz: s.querySelectorAll('.sg-p .pz').length, cur: s.querySelectorAll('[aria-current]').length } : null; });

// 1. Avant le départ : un essai, rien n'est gardé
{ const p = await ouvrir('2026-12-26T12:00:00');
  const v = await p.evaluate(() => { openSortie('fontaine'); const b = document.querySelector('.sheetbar [data-choisir]'); b.click(); return { sim: S.sim, sg: S.sg && S.sg.id, ls: localStorage.getItem(SG_KEY), txt: document.querySelector('#s-accueil').innerText }; });
  ok('Avant le départ, « J\'y vais » ouvre un essai en mars et ne garde rien', !!v.sim && v.sg === 'fontaine' && !v.ls && /essai/.test(v.txt), JSON.stringify({ sim: v.sim, ls: v.ls }));
  await p.evaluate(() => finSim ? finSim() : 0).catch(() => {}); await p.reload(); await p.clock.runFor(1500);
  ok('Après l\'essai, l\'accueil habituel revient', !(await pas(p))); await p.context().close(); }

// 2. En vrai, sur place : du choix à la fin
{ const p = await ouvrir('2027-03-25T18:30:00');
  const c = await p.evaluate(() => { const b = document.querySelector('#s-accueil .prop [data-choisir]'), id = b.closest('[data-out]').dataset.out; b.click(); return { id, voir: true }; });
  let e = await pas(p); ok('Bouton de l\'accueil : la sortie choisie s\'affiche, première étape en cours', e && e.id === c.id && e.i === 1 && e.cur === 1, JSON.stringify(e));
  await p.evaluate(() => sgChoisir('fontaine')); const ks = [];
  e = await pas(p); const n = e.n;
  for (let i = 0; i < n; i++) { e = await pas(p); ks.push(e.k); if (e.i !== i + 1 || e.pz !== i) ks.push('!'); if (i < n - 1) await p.evaluate(() => document.querySelector('[data-sg-suite]').click()); }
  ok('« J\'y suis », « C\'est fait » : y aller, lieux et repas, rentrer, dans l\'ordre', ks[0] === 'aller' && ks[n - 1] === 'retour' && ks.includes('meal') && ks.filter(k => k === 'step').length === 3 && !ks.includes('!'), ks.join(','));
  await p.reload(); await p.clock.runFor(1500); e = await pas(p);
  ok('Rouvrir l\'app : la même sortie, à la même étape', e && e.id === 'fontaine' && e.i === n, JSON.stringify(e));
  await p.evaluate(() => document.querySelectorAll('.sg-p button')[1].click()); e = await pas(p); ok('Toucher une étape de la ligne : on y va, en arrière aussi', e.i === 2);
  const exp = await p.evaluate(() => JSON.stringify(exportObj())); ok('Le suivi reste sur ce téléphone, absent de l\'export', !exp.includes('carnet-chine-sortie'));
  await p.evaluate(() => openSortie('fontaine')); const bar = await p.evaluate(() => document.querySelector('.sheetbar').innerText); ok('Page de la sortie choisie : elle dit qu\'elle est en cours', /En cours|Ne plus y aller/.test(bar), bar); await p.evaluate(() => closeSheet());
  await p.evaluate(() => document.querySelector('[data-sg-changer]').click()); const apres = await pas(p); await p.evaluate(() => document.querySelector('.toast button, #toast button').click()); e = await pas(p);
  ok('« Changer de sortie » rend l\'accueil, « Annuler » revient à la même étape', !apres && e && e.i === 2, JSON.stringify({ apres, e }));
  await p.evaluate(() => sgVa(99)); await p.evaluate(() => document.querySelector('[data-sg-suite]').click()); await p.clock.runFor(400);
  const f = await p.evaluate(() => ({ t: (document.querySelector('[data-sg-fini]') || {}).innerText || '', n: document.querySelectorAll('[data-sg-fini] .row').length, ls: localStorage.getItem(SG_KEY) }));
  ok('« Je suis rentré » : fini, avec les lieux à tamponner', f.n === 3 && !f.ls && !(await pas(p)), JSON.stringify(f));
  await p.evaluate(() => { closeSheet(); sgChoisir('fontaine'); wipeStore && 0; }); await p.context().close(); }

// 3. Jours : pour plus tard, après minuit, le lendemain, deux jours, donnée abîmée
{ const p = await ouvrir('2027-03-26T00:40:00'); const poser = g => p.evaluate(g => { localStorage.setItem(SG_KEY, typeof g === 'string' ? g : JSON.stringify(g)); renderAccueil(); return { on: !!document.querySelector('[data-sg]'), av: !!document.querySelector('[data-sg-avenir]') }; }, g);
  let v = await poser({ id: 'fontaine', iso: '2027-03-25', slot: 'soir', i: 5 }); ok('À 0 h 40, la sortie de la veille est encore affichée', v.on);
  v = await poser({ id: 'fontaine', iso: '2027-03-27', slot: 'soir', i: 0 }); ok('Choisie pour un autre jour : une ligne sur l\'accueil', !v.on && v.av);
  v = await poser('{abîmé'); ok('Donnée abîmée : accueil normal', !v.on && !v.av); v = await poser({ id: 'nexistepas', iso: '2027-03-26', i: 0 }); ok('Sortie inconnue : accueil normal', !v.on); await p.context().close();
  const q = await ouvrir('2027-03-28T10:00:00'); v = await q.evaluate(() => { const f = id => { localStorage.setItem(SG_KEY, JSON.stringify({ id, iso: '2027-03-27', slot: 'journee', i: 0 })); renderAccueil(); return !!document.querySelector('[data-sg]'); }; return { deux: f('xian-w-centre'), un: f('fontaine') }; });
  ok('Le lendemain à 10 h : une sortie de deux jours continue, une sortie d\'un soir est finie', v.deux && !v.un, JSON.stringify(v)); await q.context().close(); }

// 4. Toutes les sorties, toutes les étapes, téléphone et ordinateur
for (const [nom, vue] of [['téléphone', { width: 360, height: 780 }], ['ordinateur', { width: 1440, height: 900 }]]) { const p = await ouvrir(null, vue);
  const r = await p.evaluate(() => { const pb = []; let n = 0; setSim('2027-03-27', '09:30'); for (const o of OUT) { sgChoisir(o.id); const L = sgEtapes(o, sgLire().slot), S0 = document.querySelector('#s-accueil');
      if (new Set(o.steps.map(s => s.id)).size > L.filter(x => x.k === 'step').length) pb.push(o.id + ' : étape perdue');
      const lettres = t => t.toLowerCase().replace(/[^\p{L}\p{N}]/gu, ''), repas = lettres((o.meal && o.meal.text || '').slice(0, 24)); let dit = !repas;
      for (let i = 0; i < L.length; i++) { sgVa(i); n++; const el = S0.querySelector('[data-sg]'), t = el ? el.innerText : ''; if (!el || /undefined|NaN|\[object|null/.test(t)) pb.push(o.id + '/' + i + ' : texte'); if (!el) continue;
        if (lettres(el.textContent).includes(repas)) dit = true;
        if (S0.scrollWidth > S0.clientWidth + 1) pb.push(o.id + '/' + i + ' : déborde'); const c = el.querySelector('.sg-c'); if ([...c.querySelectorAll('.btn')].some(b => b.scrollWidth > b.clientWidth + 1 || b.offsetHeight < 40)) pb.push(o.id + '/' + i + ' : bouton'); if (!c.querySelector('h2').textContent.trim()) pb.push(o.id + '/' + i + ' : sans titre'); } if (!dit) pb.push(o.id + ' : conseil de repas perdu'); } return { pb, n, s: OUT.length }; });
  ok(`${r.s} sorties, ${r.n} étapes (${nom}) : aucun trou, rien ne déborde, aucun lieu ni repas perdu`, !r.pb.length, r.pb.length + ' : ' + r.pb.slice(0, 12).join(' ; ')); await p.context().close(); }

// 5. Un voyage en cours passe avant la sortie ; tout effacer efface aussi la sortie choisie
{ const p = await ouvrir('2027-04-10T10:00:00'); const v = await p.evaluate(() => { sgChoisir('fontaine'); const a = !!document.querySelector('[data-sg]'); const vrai = voyActif; voyActif = () => ({}); const h = voyAccueilHTML; voyAccueilHTML = () => '<p data-faux-voyage></p>';
    let b; try { renderAccueil(); } catch (e) {} b = !!document.querySelector('[data-faux-voyage]') && !document.querySelector('[data-sg]'); voyActif = vrai; voyAccueilHTML = h; wipeStore(); renderAccueil(); return { a, b, c: !document.querySelector('[data-sg]') && !localStorage.getItem(SG_KEY) }; });
  ok('Un voyage en cours passe avant ; « Tout effacer » retire la sortie choisie', v.a && v.b && v.c, JSON.stringify(v)); await p.context().close(); }

ok('Aucune erreur JavaScript', !erreurs.length, erreurs.slice(0, 3).join(' | '));
await browser.close(); const n = res.filter(Boolean).length; console.log(`\n${n}/${res.length} vérifications passées`); process.exit(n === res.length ? 0 : 1);
