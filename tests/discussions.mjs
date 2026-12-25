// Tests de la v7.44 : les discussions de l'onglet IA. Titre automatique, épingler, renommer, supprimer, appui long. GitHub simulé.
// Usage : node tests/discussions.mjs [adresse du dépôt servi]   (Playwright et Chrome requis)
import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PW || '/opt/node22/lib/node_modules/playwright');
const BASE = process.argv[2] || 'http://127.0.0.1:8765/', REPO = 'test/prive', JETON = 'github_pat_' + 'x'.repeat(40);
const browser = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', headless: true });
const res = [], erreurs = []; const ok = (nom, bon, detail) => { res.push(!!bon); console.log((bon ? 'OK   ' : 'ÉCHEC') + ' · ' + nom + (bon || detail === undefined ? '' : ' · ' + JSON.stringify(detail))); };
const g = { issues: [], com: [], cid: 100, lent: 0, efface: [] };
const handler = async route => { const q = route.request(), m = q.method(), p = new URL(q.url()).pathname.slice(('/repos/' + REPO).length), H = { 'access-control-allow-origin': '*' };
  if (m === 'OPTIONS') return route.fulfill({ status: 204, headers: Object.assign({ 'access-control-allow-headers': '*, Authorization, Content-Type, Accept, X-GitHub-Api-Version', 'access-control-allow-methods': '*, DELETE, PATCH' }, H) });
  const rep = (status, o) => route.fulfill({ status, contentType: 'application/json', headers: H, body: JSON.stringify(o) }).catch(() => {}), t = new Date().toISOString();
  if (g.lent) await new Promise(r => setTimeout(r, g.lent));
  if (m === 'POST' && p === '/issues') { const c = JSON.parse(q.postData()), n = g.issues.length + 1; g.issues.push({ number: n, ...c }); return rep(201, { number: n, html_url: `https://github.com/${REPO}/issues/${n}` }); }
  if (m === 'POST') { const n = +p.split('/')[2], c = { id: ++g.cid, body: JSON.parse(q.postData()).body, issue_url: `https://api.github.com/repos/${REPO}/issues/${n}`, user: { login: 'test' }, created_at: t, updated_at: t }; g.com.unshift(c); return rep(201, c); }
  if (m === 'GET' && p === '/issues/comments') return rep(200, g.com);
  if (m !== 'GET') g.efface.push(m + ' ' + p); return rep(m === 'GET' ? 200 : 404, []); };
const repond = (n, rq, texte) => { const t = new Date(Date.now() + 2000).toISOString(); g.com.unshift({ id: ++g.cid, issue_url: `https://api.github.com/repos/${REPO}/issues/${n}`, user: { login: 'github-actions[bot]' }, created_at: t, updated_at: t, body: `${texte}\n\n<!-- carnet-cout v1 src=max -->\n<!-- carnet-reponse v1 id=${rq} ia=claude -->` }); };
const contexte = async pc => { const c = await browser.newContext(pc ? { viewport: { width: 1440, height: 900 }, locale: 'fr-FR', serviceWorkers: 'block' } : { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, locale: 'fr-FR', serviceWorkers: 'block' });
  await c.route('**/*', r => r.request().url().startsWith(BASE) ? r.continue() : r.abort()); await c.route('https://api.github.com/**', handler); return c; };
const ouvrir = async c => { const p = await c.newPage(); p.on('pageerror', e => erreurs.push(e.message)); await p.goto(BASE, { waitUntil: 'load' }); await p.waitForFunction(() => IA_PRET); await p.evaluate(([repo, jeton]) => { ghEcrire({ repo, jeton }); IA_VUE = 'disc'; showTab('ia'); renderIA(); }, [REPO, JETON]); return p; };
const jusqua = async (p, f, a) => { for (let i = 0; i < 100; i++) { if (await p.evaluate(f, a).catch(() => false)) return true; await p.waitForTimeout(60); } return false; };
const dire = async (p, t) => { await p.evaluate(t => { document.querySelector('#rq-texte').innerText = t; ajoutRemarque(); }, t); await jusqua(p, () => P.remarques.every(r => r.etat === 'envoyee')); return p.evaluate(() => { const r = P.remarques[P.remarques.length - 1]; return { id: r.id, issue: r.issue }; }); };
const titres = p => p.evaluate(() => { openHistorique(); const L = [...document.querySelectorAll('#sheet [data-disc] b')].map(x => x.textContent); closeSheet(); return L; });
const lire = async (p, issue) => { await p.evaluate(() => { lectureRep = null; return actualiserReponses(); }); await p.waitForTimeout(60); };

const c = await contexte(), p = await ouvrir(c);
// 1. Titre automatique
const auto = await p.evaluate(() => [["Salut, est-ce que tu peux me dire comment rentrer depuis Xiaozhai ?"], ["Je veux manger un bon paomo pas trop loin de la tour de la Cloche ce soir, tu conseilles quoi ?"], ['Photo'], ['ok'], ["Le bus 346 passe où ? Et à quelle heure ?"], ['大雁塔怎么走'], ["C'est loin ?", 'xian-002'], ["Qu'est-ce qu'il y a à voir à Luoyang en deux jours avec un petit budget"]].map(([texte, joint]) => titreAuto({ texte, joint, t: 1 })));
ok('Titre tiré de la première phrase : sans « salut », ni coupé au milieu d\'un mot', auto[0] === 'Comment rentrer depuis Xiaozhai ?' && /^Manger un bon paomo/.test(auto[1]) && auto.every(t => t.length > 1 && t.length < 60) && !/ (de|la|à|un)…$/.test(auto.join('\n')) && /loin/.test(auto[6]) && auto[6].length > 12, auto);
const d1 = await dire(p, 'Salut, tu peux me dire quelles villes faire en deux jours ?');
ok('Le premier message demande un titre à l\'IA, la marque du routeur reste à la fin', /\[titre\]/.test(g.issues[0].body) && /<!-- carnet-demande v1 id=rq-\S+ ia=\w+[^>]*-->$/.test(g.issues[0].body.trim()), g.issues[0].body.slice(-300));
repond(d1.issue, d1.id, 'Luoyang ou Pingyao.\n\n[titre] Week-ends en train depuis Xi’an.'); await lire(p);
let e = await p.evaluate(() => ({ t: document.querySelector('[data-disc-titre]').textContent, l: document.querySelector('#rq-liste').innerText }));
ok('Première réponse : la discussion prend le titre de l\'IA, la ligne disparaît du texte', e.t === 'Week-ends en train depuis Xi’an' && /Pingyao/.test(e.l) && !/titre\]/.test(e.l), e);
const s1 = await dire(p, 'Et avec des montagnes ?'); ok('La suite de la discussion ne redemande pas de titre', !/\[titre\]/.test(g.com[0].body));
repond(d1.issue, s1.id, 'Hua Shan.\n[titre] Autre chose'); await lire(p); ok('Un titre déjà donné ne change plus', (await titres(p))[0] === 'Week-ends en train depuis Xi’an');

// 2. Téléphone : appui long, trois points, renommer
await p.evaluate(() => nouvelleDiscussion()); const d2 = await dire(p, 'Un bon paomo près de la tour de la Cloche ?');
const cdp = await c.newCDPSession(p), doigt = async (sel, ms, glisse = 0) => { const b = await p.locator(sel).boundingBox(), x = b.x + 60, y = b.y + b.height / 2; await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
  if (glisse) for (let i = 1; i < 6; i++) await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x, y: y - glisse * i / 5 }] }); await p.waitForTimeout(ms); await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await p.waitForTimeout(350); };
const vue = () => p.evaluate(() => ({ menu: !!document.querySelector('#sheet.on .dm-f'), hist: !!document.querySelector('#sheet.on .hd'), feuille: document.querySelector('#sheet').classList.contains('on') }));
let v; await p.evaluate(() => openHistorique()); await p.waitForTimeout(350);
// v7.44.3 : le menu s'ouvre sous le doigt posé ; le lever, où qu'il soit, ne ferme rien et n'active rien (« Supprimer » compris)
{ const touche = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
  const etat = () => p.evaluate(() => ({ menu: !!document.querySelector('#sheet.on .dm-f'), n: document.querySelectorAll('#sheet .dm-f button').length, sel: getComputedStyle(document.querySelector('.dm-f button') || document.body).userSelect, fond: getComputedStyle(document.querySelector('.ia-sujet')).userSelect, txt: String(getSelection()), nb: P.remarques.length, tr: document.querySelector('#sheet').style.transform }));
  const b = await p.locator(`#sheet [data-hd="${d1.id}"]`).boundingBox(), nb = (await etat()).nb; await touche('touchStart', b.x + 60, b.y + 20); await p.waitForTimeout(250); let t = await etat(); ok('Appui de 0,25 s : rien encore', !t.menu, t);
  await p.waitForTimeout(500); t = await etat(); ok('Doigt encore posé : le menu est ouvert, rien n\'est sélectionnable', t.menu && t.sel === 'none' && t.fond === 'none' && !t.txt, t);
  await touche('touchEnd'); await p.waitForTimeout(900); t = await etat(); const u = await p.evaluate(() => ({ bloc: document.documentElement.classList.contains('sel-non'), bul: getComputedStyle(document.querySelector('.bul')).userSelect, doigt: window.__doigtPose })); ok('Doigt levé : le menu reste ; les réponses redeviennent copiables', t.menu && !u.bloc && u.bul !== 'none' && !u.doigt, { t, u });
  // le menu ouvert exactement sous le doigt, sur chacun de ses boutons, puis sur le fond
  const cibles = await p.evaluate(() => [...document.querySelectorAll('#sheet .dm-f button')].map(x => { const r = x.getBoundingClientRect(); return [x.dataset.dm, r.x + r.width / 2, r.y + r.height / 2]; }).concat([['fond', 180, 40]]));
  ok('Le menu a bien « Supprimer » parmi ses choix', cibles.some(x => x[0] === 'supprimer'), cibles);
  for (const [nom, x, y] of cibles) { await p.evaluate(() => { closeSheet(); openHistorique(); }); await p.waitForTimeout(400);
    // la ligne est amenée sous le point visé, pour que le bouton apparaisse sous le doigt
    await p.evaluate(([id, y]) => { const h = document.querySelector(`#sheet [data-hd="${id}"]`), r = h.getBoundingClientRect(); h.style.cssText = `position:fixed;z-index:99;left:0;right:0;top:0;height:60px`; const z = h.getBoundingClientRect(); h.style.top = (y - 30 - z.top) + 'px'; }, [d1.id, y]);
    const sous = await p.evaluate(([x, y]) => { const h = document.elementFromPoint(x, y); return h && h.closest('.hd') && !h.closest('.hd-x') ? 'ligne' : h && h.className; }, [Math.min(x, 200), y]);
    await touche('touchStart', Math.min(x, 200), y); await p.waitForTimeout(700); const pendant = await etat(); await touche('touchMove', Math.min(x, 200) + 4, y + 14); await touche('touchEnd'); await p.waitForTimeout(350); const apres = await etat();
    ok(`Relâché sur « ${nom} » : rien n'est activé, le menu reste`, sous === 'ligne' && pendant.menu && apres.menu && apres.n === pendant.n && apres.nb === nb && !apres.tr, { sous, pendant, apres }); }
  // juste après, un vrai toucher marche, et la feuille se tire toujours vers le bas
  await p.tap('#sheet [data-dm=supprimer]'); await p.waitForTimeout(200); ok('Un vrai toucher ensuite : « Supprimer » demande confirmation', await p.evaluate(() => !!document.querySelector('[data-dm-oui]')));
  await p.evaluate(() => { closeSheet(); openHistorique(); }); await p.waitForTimeout(400); await doigt(`#sheet [data-hd="${d1.id}"]`, 700); v = await vue(); ok('Toujours là après un second appui', v.menu, v);
  const m = await p.locator('#sheet .dm-t').boundingBox(); await touche('touchStart', 150, m.y + 8); for (let i = 1; i < 9; i++) { await touche('touchMove', 150, m.y + 8 + i * 18); await p.waitForTimeout(16); } await touche('touchEnd'); await p.waitForTimeout(450); v = await vue(); ok('La feuille se ferme toujours en la tirant vers le bas', !v.menu, v);
  await p.evaluate(id => { closeSheet(); openHistorique(); openDisc(id, ''); }, d1.id); await p.waitForTimeout(350); }
await p.evaluate(() => history.back()); await p.waitForTimeout(400); await doigt(`#sheet [data-hd="${d1.id}"]`, 700, 40); v = await vue(); ok('Faire défiler n\'ouvre pas le menu', !v.menu, v);
if (!v.hist) { await p.evaluate(() => openHistorique()); await p.waitForTimeout(350); }
await p.tap(`#sheet [data-disc-pts="${d1.id}"] >> visible=true`); await p.waitForTimeout(350); v = await vue(); ok('Trois points : le menu s\'ouvre', v.menu, v); await p.evaluate(() => history.back()); await p.waitForTimeout(400); v = await vue(); ok('Retour : la liste revient', v.hist && !v.menu, v);
await p.tap(`#sheet [data-disc-pts="${d1.id}"] >> visible=true`); await p.waitForTimeout(350);
await p.tap('#sheet [data-dm=renommer]'); await p.waitForTimeout(200); await p.fill('#dm-nom', '  '); await p.tap('[data-dm-ok]'); ok('Un nom vide est refusé', await p.evaluate(() => !!document.querySelector('#dm-nom')));
await p.fill('#dm-nom', 'Mes week-ends & l’été'); await p.tap('[data-dm-ok]'); await p.waitForTimeout(300); v = await vue(); e = await p.evaluate(() => [...document.querySelectorAll('#sheet [data-disc] b')].map(x => x.textContent));
ok('Renommée : retour à la liste, avec le nouveau nom', v.hist && e.includes('Mes week-ends & l’été'), { v, e });
await p.evaluate(id => { const o = discDe(id); delete o.m.a; closeSheet(); }, d1.id); await lire(p); e = await p.evaluate(id => ({ m: discDe(id).m, t: titreDisc(discDe(id)) }), d1.id);
ok('Un titre de l\'IA qui arrive après n\'écrase pas ton nom', e.t === 'Mes week-ends & l’été' && e.m.a, e);
await p.evaluate(id => { openDisc(id, 'nom'); document.querySelector('[data-dm-auto]').click(); }, d1.id); ok('« Reprendre le titre automatique »', (await titres(p)).includes('Week-ends en train depuis Xi’an'));

// 3. Épingler
await p.evaluate(id => discEpingle(id), d1.id); e = await titres(p); ok('Épinglée : en tête, devant une plus récente', e[0] === 'Week-ends en train depuis Xi’an' && e.length === 2, e);
await p.reload(); await p.waitForFunction(() => IA_PRET); ok('Épingle et titre gardés après fermeture', JSON.stringify(await titres(p)) === JSON.stringify(e));
ok('300 messages : une discussion épinglée n\'est pas la première effacée', await p.evaluate(id => { const L = P.remarques.concat(Array.from({ length: 320 }, (x, i) => ({ id: 'rq-z' + i, t: 9e12 + i, texte: 'x', etat: 'envoyee', ouvre: true, issue: 1000 + i }))), B = rqBorne(L); return B.length <= 302 && B.some(r => r.id === id) && B.filter(r => r.fil === 1).length === 1; }, d1.id));

// 4. Supprimer
const export1 = await p.evaluate(() => JSON.stringify(exportObj())), q = await ouvrir(c);   // un second onglet, ouvert avant la suppression
await p.evaluate(id => { showTab('ia'); rouvrirDiscussion(id); openDisc(id, 'suppr'); }, d1.id); e = await p.evaluate(() => ({ t: document.querySelector('#sheet').innerText, n: P.remarques.length, a: (document.querySelector('[data-dm-gh] a') || {}).href }));
ok('Confirmation : ce qui part, ce qui reste sur GitHub, avec le lien ; rien d\'effacé avant', /Ses 4 messages/.test(e.t) && /GitHub privé/.test(e.t) && e.a.endsWith('/issues/1') && e.n === 3, e);
await p.evaluate(() => document.querySelector('[data-dm-oui]').click()); await p.waitForTimeout(200); e = await p.evaluate(() => ({ r: P.remarques.map(r => r.issue), rep: cacheRep.liste.length, vide: !!document.querySelector('[data-disc-vide]'), f: document.querySelector('#sheet').classList.contains('on'), nl: vuNonLues() }));
ok('Supprimée : messages et réponses partis, l\'écran revient à une nouvelle discussion', JSON.stringify(e.r) === '[2]' && !e.rep && e.vide && !e.f && !e.nl, e);
ok('Rien n\'est effacé ni fermé sur GitHub', !g.efface.length && g.issues.length === 2, g.efface);
await q.waitForTimeout(200); await q.evaluate(() => { P.notes['xian-002'] = 'note'; save(); }); await p.reload(); await p.waitForFunction(() => IA_PRET); await p.evaluate(() => { rqFusionStock(); save(); }); await p.reload(); await p.waitForFunction(() => IA_PRET);
await p.evaluate(t => importText(t, 'texte'), export1); e = await p.evaluate(() => P.remarques.map(r => r.issue)); ok('Un vieil export ne la fait pas revenir', JSON.stringify(e) === '[2]', e); await q.close();
g.lent = 700; await p.evaluate(id => { showTab('ia'); rouvrirDiscussion(id); document.querySelector('#rq-texte').innerText = 'suite'; ajoutRemarque(); }, d2.id); await p.waitForTimeout(150); await p.evaluate(id => discSupprime(id), d2.id);
ok('Pendant un envoi, la suppression attend', await p.evaluate(id => !!discDe(id), d2.id)); g.lent = 0; await jusqua(p, () => P.remarques.every(r => r.etat === 'envoyee'));
const nb = g.com.length; await p.evaluate(() => { P.disc = undefined; ghEcrire({ repo: '', jeton: '' }); }); await p.evaluate(id => { rouvrirDiscussion(id); document.querySelector('#rq-texte').innerText = 'pas parti'; ajoutRemarque(); openDisc(id, 'suppr'); }, d2.id);
e = await p.evaluate(() => document.querySelector('#sheet').innerText); await p.evaluate(([id, repo, jeton]) => { discSupprime(id); ghEcrire({ repo, jeton }); return envoyerRemarques(true); }, [d2.id, REPO, JETON]); await p.waitForTimeout(200);
ok('Un message pas encore parti : prévenu, et il ne part pas', /ne partira pas/.test(e) && g.com.length === nb && !(await p.evaluate(() => P.remarques.length)), { e, n: g.com.length - nb }); await c.close();

// 5. Ordinateur : menu à côté des trois points, clavier, clic droit
{ const c = await contexte(true), p = await ouvrir(c); await dire(p, 'Le métro ferme à quelle heure ?'); const h = '.pci-h .hd'; await p.hover(h); await p.click(h + ' .hd-x');
  const pos = await p.evaluate(() => { const m = document.querySelector('#dm').getBoundingClientRect(); return { ok: m.left >= 0 && m.right <= innerWidth && m.bottom <= innerHeight, f: document.activeElement.dataset.dm }; }); ok('Ordinateur : le menu tient à l\'écran, le clavier y est', pos.ok && pos.f === 'epingler', pos);
  await p.keyboard.press('ArrowDown'); const f = await p.evaluate(() => document.activeElement.dataset.dm); await p.keyboard.press('Escape'); ok('Flèches et Échap', f === 'renommer' && !(await p.$('#dm')), f);
  await p.click(h, { button: 'right' }); await p.click('#dm [data-dm=epingler]'); ok('Clic droit, puis épingler', await p.evaluate(() => !!document.querySelector('.pci-h .hd-g') && !document.querySelector('#dm')));
  await p.click(h, { button: 'right' }); await p.click('#dm [data-dm=renommer]'); await p.fill('#dm-nom', 'Métro'); await p.keyboard.press('Enter'); await p.waitForTimeout(150); ok('Entrée enregistre le nom', await p.evaluate(() => document.querySelector('.pci-d b').textContent === 'Métro' && !document.querySelector('#sheet').classList.contains('on')));
  await p.click(h, { button: 'right' }); await p.mouse.click(900, 300); ok('Un clic ailleurs ferme le menu', !(await p.$('#dm'))); await c.close(); }
ok('Aucune erreur JavaScript', !erreurs.length, erreurs.slice(0, 3));
await browser.close(); const n = res.filter(Boolean).length; console.log(`\n${n}/${res.length} vérifications passées`); process.exit(n === res.length ? 0 : 1);
