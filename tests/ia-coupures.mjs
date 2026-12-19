// Chaîne IA : coupures réseau et reprises. Un faux GitHub (interception de api.github.com) compte les tickets et
// commentaires créés ; chaque scénario vérifie qu'un message part exactement une fois, dans l'ordre, sans perte.
// Scénarios 24-25 : le navigateur renvoie de lui-même une écriture coupée (Chrome le fait) ; l'app fait le ménage.
// Scénarios 29-32 (v6.5, lot 2 de l'audit) : jeton refusé annoncé tout de suite, une seule bulle d'erreur, pastille des réponses, « Demander à l'IA ».
// Usage : node tests/ia-coupures.mjs http://127.0.0.1:8765/  (Chrome et Playwright requis) ; SEUL=29,30 pour ne rejouer que ces scénarios
import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const BASE = process.argv[2] || 'http://127.0.0.1:8765/';
const REPO = 'test/remarques', JETON = 'github_pat_' + 'x'.repeat(40);
const DELAIS = { essais: [300, 300, 300, 300, 300], incertain: 500, delai: 1500, delaiPhoto: 1500, bail: 4000 };
const dormir = ms => new Promise(r => setTimeout(r, ms));
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', headless: true });
let echecs = 0; const bilan = [];

function fauxGitHub() {
  const g = { issues: [], comments: {}, n: 0, cid: 1000, posts: 0, puts: 0, fichiers: new Set(), scen: [], lag: 0, log: [] };
  g.creer = (type, corps, num) => {
    const t = Date.now();
    if (type === 'issue') { const n = ++g.n; const it = { number: n, html_url: `https://github.com/${REPO}/issues/${n}`, title: corps.title, body: corps.body, cree: t, updated_at: new Date(t).toISOString(), state: 'open' }; g.issues.push(it); return { number: n, html_url: it.html_url }; }
    const id = ++g.cid; (g.comments[num] ||= []).push({ id, num, body: corps.body, cree: t, updated_at: new Date(t).toISOString() }); return { id };
  };
  g.handler = async route => {
    const req = route.request(), u = new URL(req.url()), m = req.method(), p = u.pathname; let mm;
    g.log.push(m + ' ' + p + u.search);
    const json = (status, obj, headers) => route.fulfill({ status, contentType: 'application/json', headers, body: JSON.stringify(obj) }).catch(() => {});
    if (g.tout401) return json(401, { message: 'Bad credentials' });   // v6.5 : jeton refusé sur toutes les requêtes
    const post = async (type, num) => {
      const corps = JSON.parse(req.postData() || '{}'); g.posts++;
      const b = g.scen.length ? g.scen.shift() : 'ok';
      switch (b) {
        case 'ok': return json(201, g.creer(type, corps, num));
        case 'double': g.creer(type, corps, num); return json(201, g.creer(type, corps, num));
        case 'coupe-avant': return route.abort('connectionreset').catch(() => {});
        case 'coupe-apres': g.creer(type, corps, num); return route.abort('connectionreset').catch(() => {});
        case '502-apres': g.creer(type, corps, num); return route.fulfill({ status: 502, body: 'Bad gateway' }).catch(() => {});
        case '502-avant': return route.fulfill({ status: 502, body: 'Bad gateway' }).catch(() => {});
        case 'lent-apres': g.creer(type, corps, num); await dormir(3000); return json(201, { number: 0 });
        case 'illisible': g.creer(type, corps, num); return route.fulfill({ status: 201, contentType: 'application/json', body: '{"numb' }).catch(() => {});
        case '401': return json(401, { message: 'Bad credentials' });
        case 'limite': return json(403, { message: 'API rate limit exceeded' }, { 'x-ratelimit-remaining': '0' });
        case 'pend-apres': g.creer(type, corps, num); await dormir(20000); return json(201, { number: 0 });
      }
    };
    if (m === 'POST' && p === `/repos/${REPO}/issues`) return post('issue');
    if (m === 'POST' && (mm = p.match(new RegExp(`^/repos/${REPO}/issues/(\\d+)/comments$`)))) return post('comment', +mm[1]);
    if (m === 'GET' && p === `/repos/${REPO}/issues`) {
      const pp = +(u.searchParams.get('per_page') || 30), page = +(u.searchParams.get('page') || 1), now = Date.now();
      const L = g.issues.filter(i => now - i.cree >= g.lag && (u.searchParams.get('state') !== 'open' || i.state === 'open')).sort((a, b) => b.cree - a.cree || b.number - a.number);
      return json(200, L.slice((page - 1) * pp, page * pp).map(i => ({ number: i.number, html_url: i.html_url, body: i.body, title: i.title })));
    }
    if (m === 'GET' && (mm = p.match(new RegExp(`^/repos/${REPO}/issues/(\\d+)/comments$`)))) {
      const pp = +(u.searchParams.get('per_page') || 30), page = +(u.searchParams.get('page') || 1), since = u.searchParams.get('since'), now = Date.now();
      const L = (g.comments[+mm[1]] || []).filter(c => now - c.cree >= g.lag && (!since || c.updated_at >= since));
      return json(200, L.slice((page - 1) * pp, page * pp).map(c => ({ id: c.id, body: c.body })));
    }
    if (m === 'GET' && p === `/repos/${REPO}/issues/comments`) {
      const L = Object.values(g.comments).flat().sort((a, b) => b.cree - a.cree || b.id - a.id);
      return json(200, L.map(c => ({ id: c.id, body: c.body, issue_url: `https://api.github.com/repos/${REPO}/issues/${c.num}`, user: { login: c.login || REPO.split('/')[0] }, created_at: c.updated_at, updated_at: c.updated_at })));
    }
    if (m === 'DELETE' && (mm = p.match(new RegExp(`^/repos/${REPO}/issues/comments/(\\d+)$`)))) {
      g.suppr = (g.suppr || 0) + 1;
      for (const k of Object.keys(g.comments)) g.comments[k] = g.comments[k].filter(c => c.id !== +mm[1]);
      return route.fulfill({ status: 204, body: '' }).catch(() => {});
    }
    if (m === 'PATCH' && (mm = p.match(new RegExp(`^/repos/${REPO}/issues/(\\d+)$`)))) {
      const it = g.issues.find(i => i.number === +mm[1]); if (!it) return json(404, { message: 'Not Found' });
      const corps = JSON.parse(req.postData() || '{}'); if (corps.state) it.state = corps.state; g.fermes = (g.fermes || 0) + 1;
      return json(200, { number: it.number, state: it.state });
    }
    if (m === 'PUT' && p.startsWith(`/repos/${REPO}/contents/`)) { g.puts++; const f = p.slice(`/repos/${REPO}/contents/`.length); if (g.fichiers.has(f)) return json(422, { message: 'sha wasn\'t supplied' }); g.fichiers.add(f); return json(201, { content: { path: f } }); }
    return json(404, { message: 'Not Found' });
  };
  return g;
}

async function contexte(g, opts = {}) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, locale: 'fr-FR', timezoneId: 'Europe/Paris' });
  await ctx.addInitScript(([d, decal]) => { window.CARNET_TEST_DELAIS = d; if (decal) { const n0 = Date.now; Date.now = () => n0() + decal; } }, [Object.assign({}, DELAIS, opts.delais || {}), opts.decalage || 0]);
  await ctx.route(u => !u.href.startsWith(BASE) && !u.href.startsWith('https://api.github.com/'), r => r.abort());
  await ctx.route('https://api.github.com/**', g.handler);
  return ctx;
}
async function ouvrir(ctx, gh = true) {
  const page = await ctx.newPage(); page.erreurs = []; page.on('pageerror', e => page.erreurs.push(String(e)));
  await page.goto(BASE, { waitUntil: 'load' }); await page.waitForTimeout(600);
  if (gh) await page.evaluate(([repo, jeton]) => ghEcrire({ repo, jeton }), [REPO, JETON]);
  await page.evaluate(() => showTab('ia')); await page.waitForTimeout(200);
  return page;
}
const ecrire = (page, texte) => page.evaluate(t => { const el = document.querySelector('#rq-texte'); el.innerText = t; ajoutRemarque(); }, texte);
const etats = page => page.evaluate(() => (P.remarques || []).map(r => ({ id: r.id, texte: r.texte, etat: r.etat, issue: r.issue, cid: r.cid, envoi: r.envoi || null })));
const attendre = async (page, cond, ms = 15000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await page.evaluate(cond).catch(() => false)) return true; await page.waitForTimeout(150); } return false; };
const toutEnvoye = () => (P.remarques || []).length > 0 && P.remarques.every(r => r.etat === 'envoyee');
function compter(g, id) {
  const m = 'carnet-demande v1 id=' + id + ' ';
  return g.issues.filter(i => (i.body || '').includes(m)).length + Object.values(g.comments).flat().filter(c => (c.body || '').includes(m)).length;
}
async function scenario(nom, fn) {
  if (process.env.SEUL && !process.env.SEUL.split(',').some(x => nom.startsWith(x.trim() + '.'))) return;   // SEUL=14,29 : ne rejouer que ces scénarios
  const t0 = Date.now(); let ok = true, detail = '';
  try { const r = await fn(); if (r !== true) { ok = false; detail = typeof r === 'string' ? r : JSON.stringify(r); } }
  catch (e) { ok = false; detail = String(e).slice(0, 300); }
  if (!ok) echecs++;
  bilan.push((ok ? 'OK    ' : 'ÉCHEC ') + nom + ' (' + ((Date.now() - t0) / 1000).toFixed(1) + ' s)' + (detail ? ' : ' + detail : ''));
  console.log(bilan[bilan.length - 1]);
}
// vérifie : chaque message envoyé exactement une fois, tous « envoyee », aucune erreur JS
async function exactementUne(page, g, attendus) {
  const L = await etats(page);
  if (L.length !== attendus) return 'messages dans l\'app : ' + L.length + ' au lieu de ' + attendus;
  for (const r of L) { const n = compter(g, r.id); if (n !== 1) return `${r.texte} : ${n} exemplaire(s) sur GitHub`; if (r.etat !== 'envoyee') return `${r.texte} : état ${r.etat} ${JSON.stringify(r.envoi)}`; }
  if (page.erreurs.length) return 'erreurs JS : ' + page.erreurs.join(' | ');
  return true;
}

await scenario('1. Envoi normal', async () => {
  const g = fauxGitHub(), ctx = await contexte(g), p = await ouvrir(ctx);
  await ecrire(p, 'Message un'); await attendre(p, toutEnvoye);
  const r = await exactementUne(p, g, 1); await ctx.close(); return r;
});
for (const [nom, scen] of [['2. Coupure avant GitHub', 'coupe-avant'], ['3. Coupure après création (réponse perdue)', 'coupe-apres'], ['4. Erreur 502 après création', '502-apres'], ['5. Erreur 502 sans création', '502-avant'], ['6. Délai dépassé après création', 'lent-apres'], ['7. Réponse 201 illisible', 'illisible'], ['8. Limite de débit (403)', 'limite']]) {
  await scenario(nom, async () => {
    const g = fauxGitHub(); g.scen = [scen]; const ctx = await contexte(g), p = await ouvrir(ctx);
    await ecrire(p, 'Message ' + scen); await attendre(p, toutEnvoye, 20000);
    const r = await exactementUne(p, g, 1); await ctx.close(); return r;
  });
}
await scenario('9. Réponse illisible et GitHub en retard pour lister', async () => {
  const g = fauxGitHub(); g.scen = ['illisible']; g.lag = 1200; const ctx = await contexte(g), p = await ouvrir(ctx);
  await ecrire(p, 'Message en retard'); await attendre(p, toutEnvoye, 20000);
  const r = await exactementUne(p, g, 1); await ctx.close(); return r;
});
await scenario('10. Application fermée pendant l\'envoi, puis rouverte', async () => {
  const g = fauxGitHub(); g.scen = ['pend-apres']; const ctx = await contexte(g); let p = await ouvrir(ctx);
  await ecrire(p, 'Message interrompu'); await p.waitForTimeout(400);
  const avant = await etats(p); await p.close();
  p = await ouvrir(ctx, false); await attendre(p, toutEnvoye, 20000);
  const r = await exactementUne(p, g, 1); await ctx.close();
  return r === true && !(avant[0].envoi && avant[0].envoi.inc) ? 'la trace « envoi en cours » n\'était pas écrite avant la requête' : r;
});
await scenario('11. Déclencheurs simultanés (5 appels, retour réseau, retour au premier plan)', async () => {
  const g = fauxGitHub(); const ctx = await contexte(g), p = await ouvrir(ctx, false);
  await ecrire(p, 'Message simultané');
  await p.evaluate(([repo, jeton]) => { ghEcrire({ repo, jeton }); for (let i = 0; i < 5; i++) envoyerRemarques(i % 2 === 0); dispatchEvent(new Event('online')); document.dispatchEvent(new Event('visibilitychange')); relancerEnvois(); }, [REPO, JETON]);
  await attendre(p, toutEnvoye);
  const r = await exactementUne(p, g, 1); await ctx.close(); return r === true && g.posts !== 1 ? g.posts + ' requêtes de création au lieu de 1' : r;
});
await scenario('12. Hors ligne puis retour du réseau : trois messages, dans l\'ordre', async () => {
  const g = fauxGitHub(); const ctx = await contexte(g), p = await ouvrir(ctx);
  await ctx.setOffline(true);
  await ecrire(p, 'Premier'); await p.waitForTimeout(150); await ecrire(p, 'Deuxième'); await p.waitForTimeout(150); await ecrire(p, 'Troisième');
  await p.waitForTimeout(500);
  if (g.posts) return 'une requête est partie hors ligne';
  await ctx.setOffline(false); await attendre(p, toutEnvoye, 20000);
  let r = await exactementUne(p, g, 3);
  if (r === true) {
    // le 1er ouvre la discussion (ticket), les suivants sont des commentaires de ce ticket, dans l'ordre
    const iss = g.issues.map(i => i.body.split('\n')[0]), com = (g.comments[1] || []).map(c => c.body.split('\n')[0]);
    if (iss.join('|') !== 'Premier' || com.join('|') !== 'Deuxième|Troisième') r = 'ordre : tickets ' + iss.join('|') + ' ; commentaires ' + com.join('|');
  }
  await ctx.close(); return r;
});
await scenario('13. Suites de discussion avec coupures (commentaires)', async () => {
  const g = fauxGitHub(); const ctx = await contexte(g), p = await ouvrir(ctx);
  await ecrire(p, 'Ouverture'); await attendre(p, toutEnvoye);
  g.scen = ['ok', 'coupe-apres', '502-apres', 'coupe-avant'];
  await ctx.setOffline(true);
  for (const t of ['Suite A', 'Suite B', 'Suite C', 'Suite D']) { await ecrire(p, t); await p.waitForTimeout(120); }
  await ctx.setOffline(false); await attendre(p, toutEnvoye, 25000);
  let r = await exactementUne(p, g, 5);
  if (r === true) { const com = (g.comments[1] || []).map(c => c.body.split('\n')[0]).join('|'); if (com !== 'Suite A|Suite B|Suite C|Suite D') r = 'ordre des commentaires : ' + com; }
  await ctx.close(); return r;
});
await scenario('14. Jeton refusé (401) : pas de nouvel essai automatique, puis réessai à la main', async () => {
  const g = fauxGitHub(); g.scen = ['401']; const ctx = await contexte(g), p = await ouvrir(ctx);
  await ecrire(p, 'Message refusé'); await p.waitForTimeout(2500);
  const L = await etats(p);
  if (g.posts !== 1) { await ctx.close(); return g.posts + ' essais après un refus net (attendu : 1)'; }
  if (!(L[0].envoi && L[0].envoi.def && /401/.test(L[0].envoi.err || ''))) { await ctx.close(); return 'refus non signalé : ' + JSON.stringify(L[0].envoi); }
  await p.evaluate(() => envoyerRemarques(true)); await attendre(p, toutEnvoye);
  const r = await exactementUne(p, g, 1); await ctx.close(); return r;
});
await scenario('15. Deux onglets ouverts sur le même carnet', async () => {
  const g = fauxGitHub(); const ctx = await contexte(g); const a = await ouvrir(ctx, false);
  await ecrire(a, 'Message deux onglets'); const b = await ouvrir(ctx, false);
  await a.evaluate(([repo, jeton]) => ghEcrire({ repo, jeton }), [REPO, JETON]);
  g.scen = ['lent-apres'];
  await Promise.all([a.evaluate(() => envoyerRemarques(false)), b.evaluate(() => envoyerRemarques(false))]);
  await attendre(a, toutEnvoye, 20000); await attendre(b, toutEnvoye, 20000);
  // l'onglet resté en retard écrit à son tour : rien ne doit repartir
  await b.evaluate(() => save()); const c = await ouvrir(ctx, false); await c.waitForTimeout(4000);
  const n = compter(g, (await etats(a))[0].id), ec = await etats(c);
  await ctx.close();
  if (n !== 1) return n + ' exemplaires sur GitHub';
  if (ec[0].etat !== 'envoyee') return 'après réouverture : ' + ec[0].etat;
  return true;
});
await scenario('16. Photo jointe, réponse perdue après création', async () => {
  const g = fauxGitHub(); g.scen = ['coupe-apres']; const ctx = await contexte(g), p = await ouvrir(ctx);
  await p.evaluate(async () => { const c = document.createElement('canvas'); c.width = 40; c.height = 30; const b = await new Promise(r => c.toBlob(r, 'image/jpeg')); const id = 'ph-test1'; await phPut(id + ':full', b); await phPut(id + ':mini', b); chatPhotos = [id]; });
  await ecrire(p, 'Message avec photo'); await attendre(p, toutEnvoye, 20000);
  let r = await exactementUne(p, g, 1);
  if (r === true && g.fichiers.size !== 1) r = g.fichiers.size + ' fichiers photo';
  if (r === true && !g.issues[0].body.includes('photos/')) r = 'le ticket ne cite pas la photo';
  await ctx.close(); return r;
});
await scenario('17. Photo perdue sur le téléphone : le message part quand même', async () => {
  const g = fauxGitHub(); const ctx = await contexte(g), p = await ouvrir(ctx);
  await p.evaluate(() => { chatPhotos = ['ph-absente']; });
  await ecrire(p, 'Message photo perdue'); await attendre(p, toutEnvoye, 20000);
  let r = await exactementUne(p, g, 1);
  if (r === true && !/pas pu être relue/.test(g.issues[0].body)) r = 'la perte de la photo n\'est pas mentionnée';
  await ctx.close(); return r;
});
await scenario('18. Horloge du téléphone en avance de 3 h, réponse perdue', async () => {
  const g = fauxGitHub(); g.scen = ['coupe-apres']; const ctx = await contexte(g, { decalage: 3 * 3600e3 }), p = await ouvrir(ctx);
  await ecrire(p, 'Message horloge'); await attendre(p, toutEnvoye, 20000);
  const r = await exactementUne(p, g, 1); await ctx.close(); return r;
});
await scenario('19. Horloge en avance, suite de discussion à réponse perdue', async () => {
  const g = fauxGitHub(); const ctx = await contexte(g, { decalage: 3 * 3600e3 }), p = await ouvrir(ctx);
  await ecrire(p, 'Ouverture horloge'); await attendre(p, toutEnvoye);
  g.scen = ['coupe-apres']; await ecrire(p, 'Suite horloge'); await attendre(p, toutEnvoye, 20000);
  const r = await exactementUne(p, g, 2); await ctx.close(); return r;
});
await scenario('20. Retirer pendant l\'envoi est refusé', async () => {
  const g = fauxGitHub(); g.scen = ['lent-apres']; const ctx = await contexte(g), p = await ouvrir(ctx);
  await ecrire(p, 'Message à garder'); await p.waitForTimeout(300);
  await p.evaluate(() => supprRemarque(P.remarques[0].id));
  await attendre(p, toutEnvoye, 20000);
  const r = await exactementUne(p, g, 1); await ctx.close(); return r;
});
await scenario('21. Réseau coupé pendant la vérification : on attend, on ne renvoie pas', async () => {
  const g = fauxGitHub(); g.scen = ['coupe-apres']; const ctx = await contexte(g), p = await ouvrir(ctx);
  await ecrire(p, 'Message vérification'); await p.waitForTimeout(200);
  await ctx.setOffline(true); await p.waitForTimeout(1500);
  const pendant = g.posts;
  await ctx.setOffline(false); await attendre(p, toutEnvoye, 20000);
  const r = await exactementUne(p, g, 1); await ctx.close();
  return r === true && (pendant !== 1 || g.posts !== 1) ? 'requêtes de création : ' + g.posts : r;
});
await scenario('22. Transfert à une autre IA, réponse perdue', async () => {
  const g = fauxGitHub(); const ctx = await contexte(g), p = await ouvrir(ctx);
  await ecrire(p, 'Question pour GPT'); await attendre(p, toutEnvoye);
  g.scen = ['coupe-apres'];
  await p.evaluate(() => transfererDemande(P.remarques[0].id, 'claude', true)); await attendre(p, toutEnvoye, 20000);
  let r = await exactementUne(p, g, 2);
  if (r === true) { const c = (g.comments[1] || []); if (c.length !== 1 || !/ia=claude transfert=rq-/.test(c[0].body)) r = 'transfert mal marqué : ' + (c[0] ? c[0].body.slice(-90) : 'absent'); }
  await ctx.close(); return r;
});
await scenario('23. Demande de vérification d\'une fiche, erreur 502 après création', async () => {
  const g = fauxGitHub(); g.scen = ['502-apres']; const ctx = await contexte(g), p = await ouvrir(ctx);
  await p.evaluate(() => demanderVerif('xian-001')); await attendre(p, toutEnvoye, 20000);
  let r = await exactementUne(p, g, 1);
  if (r === true && !/Vérifier les informations/.test(g.issues[0].title)) r = 'titre : ' + g.issues[0].title;
  await ctx.close(); return r;
});
await scenario('24. Le navigateur renvoie de lui-même une suite coupée : le doublon est supprimé', async () => {
  const g = fauxGitHub(); const ctx = await contexte(g), p = await ouvrir(ctx);
  await ecrire(p, 'Ouverture'); await attendre(p, toutEnvoye);
  g.scen = ['double']; await ecrire(p, 'Suite renvoyée par le navigateur'); await attendre(p, toutEnvoye);
  const r2 = (await etats(p))[1];
  if (compter(g, r2.id) !== 2) { await ctx.close(); return 'le faux GitHub n\'a pas créé le doublon'; }
  await p.evaluate(() => actualiserReponses());
  const fini = async () => compter(g, r2.id) === 1;
  const t0 = Date.now(); while (Date.now() - t0 < 10000 && !(await fini())) await p.waitForTimeout(150);
  let r = await exactementUne(p, g, 2);
  const reste = (g.comments[1] || []).filter(c => c.body.includes('carnet-demande v1 id=' + r2.id + ' '));
  if (r === true && (reste.length !== 1 || reste[0].id !== r2.cid)) r = 'exemplaire gardé : ' + (reste[0] && reste[0].id) + ', connu de l\'app : ' + r2.cid;
  if (r === true) { await p.evaluate(() => actualiserReponses()); await p.waitForTimeout(800); if (g.suppr !== 1) r = g.suppr + ' suppressions au lieu de 1'; }
  await ctx.close(); return r;
});
await scenario('25. Le navigateur renvoie de lui-même une ouverture coupée : le ticket en double est fermé', async () => {
  const g = fauxGitHub(); g.scen = ['double']; const ctx = await contexte(g), p = await ouvrir(ctx);
  await ecrire(p, 'Ouverture renvoyée par le navigateur'); await attendre(p, toutEnvoye);
  const r1 = (await etats(p))[0];
  await p.evaluate(() => actualiserReponses());
  const ouverts = () => g.issues.filter(i => i.state === 'open' && i.body.includes('carnet-demande v1 id=' + r1.id + ' '));
  const t0 = Date.now(); while (Date.now() - t0 < 10000 && ouverts().length !== 1) await p.waitForTimeout(150);
  let r = true;
  if (g.issues.length !== 2) r = 'le faux GitHub n\'a pas créé le doublon';
  else if (ouverts().length !== 1 || ouverts()[0].number !== r1.issue) r = 'tickets ouverts : ' + ouverts().map(i => i.number).join(',') + ', connu de l\'app : ' + r1.issue;
  else if ((await etats(p)).length !== 1 || (await etats(p))[0].etat !== 'envoyee') r = 'état de l\'app : ' + JSON.stringify(await etats(p));
  if (r === true) { await p.evaluate(() => actualiserReponses()); await p.waitForTimeout(800); if (g.fermes !== 1) r = g.fermes + ' fermetures au lieu de 1'; }
  if (r === true && p.erreurs.length) r = 'erreurs JS : ' + p.erreurs.join(' | ');
  await ctx.close(); return r;
});
await scenario('26. Premier message écrit avant le réglage GitHub : il reste à l\'écran, puis sa réponse s\'affiche', async () => {
  const g = fauxGitHub(); const ctx = await contexte(g), p = await ouvrir(ctx, false);
  const T = 'Premier message sans réglage';
  await ecrire(p, T);
  const visible = () => p.evaluate(t => { const l = document.querySelector('#rq-liste'); return !!l && l.innerText.includes(t) && !l.querySelector('[data-disc-vide]'); }, T);
  if (!(await visible())) { await ctx.close(); return 'bulle absente avant le réglage'; }
  await p.evaluate(() => openReglagesGH());
  await p.fill('#gh-repo', REPO); await p.fill('#gh-jeton', JETON);
  await p.click('[data-gh-save]');
  await attendre(p, toutEnvoye);
  await p.evaluate(() => closeSheet()); await p.waitForTimeout(300);
  let r = true;
  const L = await etats(p);
  if (L.length !== 1 || L[0].etat !== 'envoyee' || compter(g, L[0].id) !== 1) r = 'envoi : ' + JSON.stringify(L);
  else if (!(await p.evaluate(id => { const o = discCourante(); return !!o && o.id === id && P.fil === o.issue; }, L[0].id))) r = 'la discussion affichée n\'est plus celle du message';
  else if (!(await visible())) r = 'bulle absente après le réglage';
  if (r === true) { await p.evaluate(() => showTab('accueil')); await p.waitForTimeout(200); await p.evaluate(() => showTab('ia')); await p.waitForTimeout(300); if (!(await visible())) r = 'bulle absente après un changement d\'onglet'; }
  if (r === true) {
    const id = L[0].id, num = L[0].issue;
    (g.comments[num] ||= []).push({ id: ++g.cid, num, login: 'github-actions[bot]', body: 'Réponse du robot de test\n<!-- carnet-reponse v1 id=' + id + ' ia=gpt1 -->', cree: Date.now(), updated_at: new Date().toISOString() });
    await p.evaluate(() => actualiserReponses());
    if (!(await attendre(p, () => (document.querySelector('#rq-liste')?.innerText || '').includes('Réponse du robot de test'), 8000))) r = 'réponse non affichée sans rouvrir la discussion';
    else if (!(await visible())) r = 'question absente à côté de la réponse';
  }
  if (r === true && p.erreurs.length) r = 'erreurs JS : ' + p.erreurs.join(' | ');
  await ctx.close(); return r;
});
await scenario('27. Changement de dépôt : une discussion déjà envoyée ne suit pas dans le nouveau dépôt', async () => {
  const g = fauxGitHub(); const ctx = await contexte(g), p = await ouvrir(ctx);
  await ecrire(p, 'Discussion dans le premier dépôt'); await attendre(p, toutEnvoye);
  await p.evaluate(() => openReglagesGH());
  await p.fill('#gh-repo', 'test/autre-depot'); await p.click('[data-gh-save]'); await p.waitForTimeout(400);
  const etat = await p.evaluate(() => ({ fil: P.fil ?? null, disc: P.disc ?? null, cour: !!discCourante() }));
  let r = etat.fil === null && etat.disc === null && !etat.cour ? true : 'discussion gardée : ' + JSON.stringify(etat);
  if (r === true && p.erreurs.length) r = 'erreurs JS : ' + p.erreurs.join(' | ');
  await ctx.close(); return r;
});
await scenario('28. Vérification : « Vérifiée » seulement si la réponse cite une source, datée du jour de réception', async () => {
  const g = fauxGitHub(); const ctx = await contexte(g), p = await ouvrir(ctx);
  await p.evaluate(() => demanderVerif('xian-001')); await attendre(p, toutEnvoye, 20000);
  const [r1] = await etats(p);
  const repondre = texte => (g.comments[r1.issue] ||= []).push({ id: ++g.cid, num: r1.issue, login: 'github-actions[bot]', body: texte + '\n<!-- carnet-reponse v1 id=' + r1.id + ' ia=gpt1 -->', cree: Date.now(), updated_at: new Date().toISOString() });
  const label = async () => { await attendre(p, () => !lectureRep, 8000); await p.evaluate(() => actualiserReponses()); return p.evaluate(() => { const h = document.createElement('div'); h.innerHTML = verifHTML('xian-001'); return (h.querySelector('[data-verif-label]') || {}).textContent; }); };
  repondre('Statut : vérifié\nVérifié le : 2020-01-01\nRien n’a changé.\nSources : aucune (simulation)');
  let r = true; const l1 = await label();
  if (l1 !== 'Réponse sans source') r = 'sans source : « ' + l1 + ' »';
  if (r === true) { await p.waitForTimeout(1100); repondre('Statut : vérifié\nVérifié le : 2020-01-01\nHoraires confirmés.\nSources : https://www.dianping.com/shop/1 (2026-12-10)'); const l2 = await label(); if (l2 !== 'Vérifiée') r = 'avec source : « ' + l2 + ' »'; }
  if (r === true) { const d = await p.evaluate(() => [verifEtat('xian-001').date, jourLocal(Date.now())]); if (!(d[0] >= d[1])) r = 'date de vérification ' + d[0] + ', avant le jour de réception ' + d[1]; }
  if (r === true && p.erreurs.length) r = 'erreurs JS : ' + p.erreurs.join(' | ');
  await ctx.close(); return r;
});
await scenario('29. Jeton refusé derrière un envoi à confirmer : annoncé tout de suite, sans nouvel essai automatique', async () => {
  const g = fauxGitHub(); g.scen = ['coupe-apres']; g.lag = 60000;   // GitHub crée le ticket mais tarde à le lister : le premier message reste « à confirmer »
  const ctx = await contexte(g, { delais: { incertain: 60000 } }), p = await ouvrir(ctx);
  await ecrire(p, 'Premier message, coupé');
  let r = (await attendre(p, () => (P.remarques[0].envoi || {}).inc === true && !ghEnCours, 8000)) ? true : 'premier message pas « à confirmer » : ' + JSON.stringify(await etats(p));
  const posts0 = g.posts;
  if (r === true) {
    g.tout401 = true;
    await ecrire(p, 'Second message, jeton refusé');
    if (!(await attendre(p, () => !ghEnCours && etatEnvoi(P.remarques[1]).code === 'jeton', 4000))) r = 'jeton refusé non annoncé : ' + JSON.stringify(await p.evaluate(() => [etatEnvoi(P.remarques[0]), etatEnvoi(P.remarques[1])]));
  }
  if (r === true) {
    const d = await p.evaluate(() => ({ ia: document.querySelector('#s-ia').innerText, toast: document.querySelector('#toast').classList.contains('on') ? document.querySelector('#toastTxt').textContent : '', regler: !!document.querySelector('[data-rq-act] [data-rq-regler]') }));
    if (/nouvel essai/.test(d.ia + ' ' + d.toast)) r = 'un nouvel essai est encore annoncé : ' + (d.toast || d.ia.slice(0, 300));
    else if (!/Jeton GitHub refusé/.test(d.ia)) r = 'bandeau GitHub sans le refus du jeton';
    else if (!d.regler) r = 'pas de bouton « Régler GitHub » sous le message';
  }
  if (r === true) { await p.waitForTimeout(2500); if (g.posts !== posts0) r = 'nouvel essai automatique malgré le refus : ' + (g.posts - posts0) + ' envoi(s)'; }
  if (r === true) { g.tout401 = false; g.lag = 0; await p.evaluate(() => envoyerRemarques(true)); await attendre(p, toutEnvoye, 15000); r = await exactementUne(p, g, 2); }
  if (r === true && await p.evaluate(() => ghRefusActif())) r = 'refus du jeton encore affiché après un envoi réussi';
  await ctx.close(); return r;
});
await scenario('30. Erreur d\'une IA : une seule bulle, avec les actions de secours dessous', async () => {
  const g = fauxGitHub(); const ctx = await contexte(g), p = await ouvrir(ctx);
  await ecrire(p, 'Question qui échoue'); await attendre(p, toutEnvoye);
  const [m] = await etats(p);
  (g.comments[m.issue] ||= []).push({ id: ++g.cid, num: m.issue, login: 'github-actions[bot]', body: 'Erreur de test : l’IA n’a pas pu répondre.\n<!-- carnet-erreur v1 id=' + m.id + ' ia=gpt1 -->', cree: Date.now(), updated_at: new Date().toISOString() });
  await p.evaluate(() => actualiserReponses());
  let r = (await attendre(p, () => !!document.querySelector('#rq-liste .bul.ia.err'), 8000)) ? true : 'erreur non affichée';
  if (r === true) {
    const d = await p.evaluate(() => { const l = document.querySelector('#rq-liste'), err = l.querySelectorAll('.bul.ia.err'), t = l.querySelector('[data-transf-ouvrir]');
      return { err: err.length, att: l.querySelectorAll('[data-bul-attente]').length, transf: !!t, apres: !!t && err.length > 0 && !!(err[err.length - 1].compareDocumentPosition(t) & Node.DOCUMENT_POSITION_FOLLOWING), haut: t ? Math.round(t.getBoundingClientRect().height) : 0 }; });
    if (d.err !== 1 || d.att !== 0) r = 'bulles d’erreur : ' + JSON.stringify(d);
    else if (!d.transf || !d.apres) r = 'actions absentes sous l’erreur : ' + JSON.stringify(d);
    else if (d.haut < 44) r = 'bouton « Transférer » de ' + d.haut + ' px';
  }
  if (r === true && p.erreurs.length) r = 'erreurs JS : ' + p.erreurs.join(' | ');
  await ctx.close(); return r;
});
await scenario('31. Pastille de l’onglet IA : seulement les réponses non lues, avec leur nombre', async () => {
  const g = fauxGitHub(); const ctx = await contexte(g), p = await ouvrir(ctx);
  const pastille = () => p.evaluate(() => { const b = document.querySelector('.tab[data-tab=ia] .tab-pt'); return { vue: getComputedStyle(b).display !== 'none', txt: b.textContent, aria: document.querySelector('.tab[data-tab=ia]').getAttribute('aria-label') }; });
  await p.evaluate(() => showTab('accueil')); await p.waitForTimeout(200);
  let a = await pastille(), r = a.vue ? 'pastille au premier lancement : ' + JSON.stringify(a) : true;
  if (r === true) {
    await p.evaluate(() => showTab('ia')); await ecrire(p, 'Question pour la pastille'); await attendre(p, toutEnvoye);
    await p.evaluate(() => showTab('accueil')); await p.waitForTimeout(200);
    const [m] = await etats(p);
    ['Première réponse', 'Seconde réponse'].forEach((txt, i) => (g.comments[m.issue] ||= []).push({ id: ++g.cid, num: m.issue, login: 'github-actions[bot]', body: txt + '\n<!-- carnet-reponse v1 id=' + m.id + ' ia=gpt1 -->', cree: Date.now(), updated_at: new Date(Date.now() + i * 1000).toISOString() }));
    await p.evaluate(() => actualiserReponses()); await attendre(p, () => !lectureRep && cacheRep.liste.length >= 2, 8000);
    a = await pastille();
    if (!a.vue || a.txt !== '2' || !/2 réponses non lues/.test(a.aria || '')) r = 'pastille après deux réponses : ' + JSON.stringify(a);
  }
  if (r === true) { await p.evaluate(() => showTab('ia')); await p.waitForTimeout(300); a = await pastille(); if (a.vue) r = 'pastille encore là, discussion à l’écran : ' + JSON.stringify(a); }
  if (r === true && p.erreurs.length) r = 'erreurs JS : ' + p.erreurs.join(' | ');
  await ctx.close(); return r;
});
await scenario('32. « Demander à l\'IA » : recherche vide, campus et carte préremplissent la question, sans rien envoyer', async () => {
  const g = fauxGitHub(); const ctx = await contexte(g), p = await ouvrir(ctx);
  const texte = () => p.evaluate(() => (document.querySelector('#rq-texte') || {}).innerText || '');
  let r = await p.evaluate(() => { const d = document.createElement('div'); d.innerHTML = rechercheHTML('xyzqw'); document.body.appendChild(d); const b = d.querySelector('[data-demander-ia]'); if (b) b.click(); d.remove(); return !!b; }) ? true : 'pas de « Demander à l’IA » dans la recherche vide';
  if (r === true) { await p.waitForTimeout(300); const t = await texte(); if (!/Je cherche « xyzqw »/.test(t)) r = 'recherche : texte « ' + t + ' »'; }
  if (r === true) {
    await p.evaluate(() => showTab('npu')); await p.waitForTimeout(300);
    const ok = await p.evaluate(() => { const b = document.querySelector('[data-ia-sugg="npu"] .pill'); if (b) b.click(); return !!b; });
    await p.waitForTimeout(300); const t = await texte(), j = await p.evaluate(() => chatJoint === CAMPUS_ID && !!document.querySelector('[data-chat-joint]'));
    if (!ok || !/Comment rentrer au campus de Chang’an/.test(t) || !j) r = 'campus : ' + JSON.stringify({ ok, t, j });
  }
  if (r === true) {
    await p.evaluate(() => { S.station = '钟楼'; showTab('carte'); }); await p.waitForTimeout(600);   // depuis la v7.2 aucune station n'est choisie d'office
    const ok = await p.evaluate(() => { const b = document.querySelector('[data-ia-sugg="carte"] .pill'); if (b) b.click(); return !!b; });
    await p.waitForTimeout(300); const t = await texte();
    if (!ok || !/Un resto 清真 ouvert maintenant près de la station/.test(t)) r = 'carte : ' + JSON.stringify({ ok, t });
  }
  if (r === true) { const n = await p.evaluate(() => (P.remarques || []).length); if (n || g.posts) r = 'quelque chose est parti sans « Envoyer » : ' + n + ' message(s), ' + g.posts + ' envoi(s)'; }
  if (r === true && p.erreurs.length) r = 'erreurs JS : ' + p.erreurs.join(' | ');
  await ctx.close(); return r;
});
await scenario('33. Vérification point par point : le détail s\'affiche, la fiche dit qui a vérifié, quand, et ce qui a changé', async () => {
  const g = fauxGitHub(); const ctx = await contexte(g), p = await ouvrir(ctx);
  await p.evaluate(() => demanderVerif('xian-001')); await attendre(p, toutEnvoye, 20000);
  const [r1] = await etats(p), it = g.issues.find(i => i.number === r1.issue) || {};
  let r = String(it.body || '').includes('Halal : …\nHoraires : …\nPrix : …\nAdresse : …') ? true : 'le ticket ne demande pas le détail point par point';
  if (r === true) {
    (g.comments[r1.issue] ||= []).push({ id: ++g.cid, num: r1.issue, login: 'github-actions[bot]', body: 'Statut : vérifié\nVérifié le : 2027-03-02\n**Halal** : vérifié · 清真 sur l’enseigne (photo Dianping, 2027-03-01)\nHoraires : changé · 7 h-21 h (Amap, 2027-03-02)\nPrix : vérifié — 11 ¥ (Ctrip, 2027-03-02)\nAdresse : pas trouvé\nSources : https://www.dianping.com/shop/1 (2027-03-01)\n<!-- carnet-reponse v1 id=' + r1.id + ' ia=gpt1 -->', cree: Date.now(), updated_at: new Date().toISOString() });
    await attendre(p, () => !lectureRep, 8000); await p.evaluate(() => actualiserReponses()); await attendre(p, () => !lectureRep, 8000);
    const v = await p.evaluate(() => { openFiche('xian-001'); return { pts: [...document.querySelectorAll('#sheet [data-verif-points] .vpt')].map(e => e.innerText.replace(/\s+/g, ' ').trim()), tete: (document.querySelector('#sheet [data-verif-tete]') || {}).textContent || '', chg: ((document.querySelector('#sheet [data-dec-k="ouvert"] [data-ia-change]') || {}).textContent || '') }; });
    if (v.pts.length !== 4 || !/^Halal vérifié · 清真/.test(v.pts[0]) || !/^Horaires changé · 7 h-21 h/.test(v.pts[1]) || !/^Prix vérifié · 11 ¥/.test(v.pts[2]) || !/^Adresse pas trouvé$/.test(v.pts[3])) r = 'détail : ' + JSON.stringify(v.pts);
    else if (!/^vérifié par GPT principal le /.test(v.tete)) r = 'en tête : « ' + v.tete + ' »';
    else if (!/^Changé selon GPT principal, le .* : 7 h-21 h/.test(v.chg)) r = 'horaires changés non signalés dans le bloc de décision : « ' + v.chg + ' »';
  }
  if (r === true && p.erreurs.length) r = 'erreurs JS : ' + p.erreurs.join(' | ');
  await ctx.close(); return r;
});
console.log('\n' + (echecs ? echecs + ' scénario(s) en échec' : 'Tous les scénarios passent') + ' (' + bilan.length + ')');
await browser.close();
process.exit(echecs ? 1 : 0);
