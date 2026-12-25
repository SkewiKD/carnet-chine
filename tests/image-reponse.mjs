// Une image du dépôt privé dans une réponse d'IA (miniature d'un vlog) : lue avec le jeton, affichée, ouverte en grand. Faux GitHub.
// Usage : node tests/image-reponse.mjs [adresse]   (Playwright et Chrome requis)
import fs from 'fs';
import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PW || '/opt/node22/lib/node_modules/playwright');
const BASE = process.argv[2] || 'http://127.0.0.1:8765/', REPO = 'test/remarques', JETON = 'github_pat_' + 'x'.repeat(40), IM = 'photos/miniatures/vlog-episode1-0123abcd.jpg';
const res = [], errs = []; const ok = (m, c, d = '') => { res.push(!!c); console.log((c ? 'OK   ' : 'ÉCHEC') + ' · ' + m + (c ? '' : ' · ' + JSON.stringify(d))); };
const photo = fs.readFileSync(new URL('../photos/grand/' + fs.readdirSync(new URL('../photos/grand/', import.meta.url)).find(f => f.endsWith('.jpg')), import.meta.url));
const browser = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', headless: true });
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, locale: 'fr-FR', serviceWorkers: 'block' }); let lus = [], panne = false;
await ctx.route(u => !u.href.startsWith(BASE) && !u.href.startsWith('https://api.github.com/'), r => { lus.push('dehors ' + r.request().url()); r.abort(); });
const com = (id, body, t) => ({ id, body, issue_url: `https://api.github.com/repos/${REPO}/issues/1`, user: { login: 'github-actions[bot]' }, created_at: t, updated_at: t });
await ctx.route('https://api.github.com/**', r => { const u = new URL(r.request().url()), j = o => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(o) });
  if (u.pathname.endsWith('/issues/comments')) return j([com(2, `**Le montage est prêt : « Montage v1.mp4 »**, dans ton Drive.\n\n![Miniature](${IM})\n\n![piège](https://exemple.test/x.jpg) ![piège](photos/../secret.jpg)\n\nDis-moi ce que tu veux changer.\n\n<!-- carnet-cout v1 src=max -->\n<!-- carnet-reponse v1 id=rq-test-0001 ia=claude -->`, '2027-04-02T10:00:00Z')]);
  if (u.pathname.includes('/contents/')) { lus.push(decodeURIComponent(u.pathname) + (r.request().headers().authorization ? ' avec jeton' : '')); return panne ? r.fulfill({ status: 404, body: '{}' }) : r.fulfill({ status: 200, contentType: 'image/jpeg', body: photo }); }
  return j([]); });
const page = async () => { const p = await ctx.newPage(); p.on('pageerror', e => errs.push(String(e))); await p.goto(BASE, { waitUntil: 'load' }); await p.waitForTimeout(500);
  await p.evaluate(([repo, jeton]) => { ghEcrire({ repo, jeton }); P.remarques = [{ id: 'rq-test-0001', texte: "Monte l'épisode 1", t: Date.parse('2027-04-02T08:00:00Z'), etat: 'envoyee', issue: 1, url: 'https://github.com/test/remarques/issues/1', ia: 'claude' }]; P.disc = 'rq-test-0001'; showTab('ia'); actualiserReponses(); }, [REPO, JETON]);
  await p.waitForFunction(() => document.querySelector('.bul.ia .md'), null, { timeout: 8000 }); await p.waitForTimeout(900); return p; };
let p = await page(), e = await p.evaluate(() => { const i = document.querySelector('.bul.ia img.rep'); return i && { src: i.src.slice(0, 5), w: i.naturalWidth, l: i.getBoundingClientRect().width, b: document.querySelector('.bul.ia').getBoundingClientRect().width, n: document.querySelectorAll('.bul.ia img').length, large: document.documentElement.scrollWidth }; });
ok('l\'image est lue dans le dépôt privé, avec le jeton', lus.some(x => x === `/repos/${REPO}/contents/${IM} avec jeton`), lus);
ok('elle remplit la bulle, nette et sans déborder', e && e.src === 'blob:' && e.w >= 1000 && e.l > 200 && e.l <= e.b && e.large <= 390, e);
ok('une image d\'ailleurs ou un chemin douteux reste du texte', e && e.n === 1 && !lus.some(x => /exemple|secret/.test(x)), [e, lus]);
if (process.env.CAPTURE) await p.screenshot({ path: process.env.CAPTURE });
await p.locator('.bul.ia img.rep').click(); await p.waitForTimeout(400); ok('un toucher l\'ouvre en grand', await p.evaluate(() => visuOn() && document.querySelector('#visu img').src.startsWith('blob:'))); await p.evaluate(() => visuFerme());
lus = []; await p.evaluate(() => { document.querySelector('#rq-liste').innerHTML = chatHTML(); phRemplir(); }); await p.waitForTimeout(300); ok('elle n\'est pas relue à chaque affichage', !lus.length, lus); await p.close();
lus = []; p = await page(); ok('ni à l\'ouverture suivante : gardée sur le téléphone', !lus.some(x => x.includes(IM)) && await p.evaluate(() => !!document.querySelector('.bul.ia img.rep').naturalWidth), lus);
panne = true; await p.evaluate(() => { phURL.clear(); return phDel('photos/miniatures/vlog-episode1-0123abcd.jpg:mini'); }); await p.evaluate(() => { document.querySelector('#rq-liste').innerHTML = chatHTML(); phRemplir(); }); await p.waitForTimeout(500);
ok('image introuvable : le texte reste, avec « (photo) »', await p.evaluate(() => /Le montage est prêt/.test(document.querySelector('.bul.ia').innerText) && /\(photo\)/.test(document.querySelector('.bul.ia').innerText)));
ok('aucune erreur de page', !errs.length, errs);
await browser.close(); console.log(`${res.filter(Boolean).length}/${res.length}`); process.exit(res.every(Boolean) ? 0 : 1);
