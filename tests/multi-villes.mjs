import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', headless: true });
const res=[]; const ok=(n,v,d='')=>{res.push(v);console.log((v?'OK   ':'ÉCHEC')+' · '+n+(d?' · '+d:''));};
const ctx = await b.newContext({ viewport:{width:375,height:740}, deviceScaleFactor:2, isMobile:true, hasTouch:true, locale:'fr-FR', timezoneId:'Asia/Shanghai', serviceWorkers:'block' });
const ext=[]; await ctx.route('**/*', r=>{ const u=r.request().url(); if(u.startsWith('http://127.0.0.1:8765/')) return r.continue(); ext.push(u); return r.abort(); });
const p = await ctx.newPage(); const err=[]; p.on('pageerror',e=>err.push(e.message));
// L'heure compte : le soir et la nuit, l'accueil ne propose pas « Autre journée ». L'essai se passe donc toujours à 10 h 30 en Chine.
await p.clock.setFixedTime(new Date('2027-03-20T10:30:00+08:00'));
await p.goto('http://127.0.0.1:8765/'); await p.waitForTimeout(1500);
const W = ms=>p.waitForTimeout(ms||150);
const guides = async()=>{ await p.evaluate(()=>{ S.sejDraft=null; S.vyForm=null; S.sejEdit=null; S.jx=null; showTab('guides'); renderGuides(); }); await W(200); };
const cap = async ()=>{};
const villesForm = ()=>p.$$eval('#s-voyages [data-vy-ville]', l=>l.map(e=>e.dataset.vyVille+':'+parseInt(e.querySelector('[data-vy-vn]').textContent)).join(' '));
const jours = ()=>p.$$eval('#s-voyages [data-vy-jour]', l=>l.map(e=>e.dataset.vyJv+'/'+((e.querySelector('[data-vy-jt]')||{}).dataset||{}).vyJt));
const onglet = async o=>{ await p.click(`#s-voyages [data-dest-o="${o}"]`); await W(); };
await p.evaluate(()=>{ S.sim='2027-03-20'; });

// v7.22 : l'ordre des cartes dépend du moment, on les choisit par destination
const carte = id=>p.click(`#s-guides [data-jx-top="${id}"], #s-guides [data-jx-alt="${id}"]`);

// A. toutes les entrées de « J'ai X jours »
const JXL = await p.evaluate(()=>JX.map(g=>({k:g.k, L:g.L.map(r=>({id:r.id, titre:r.titre||'', villes:r.villes||null}))})));
const attendu = {'4|guangzhou':'guangzhou:2 shenzhen:2', '5|hongkong':'shenzhen:2 hongkong:3', '7|guangzhou':'guangzhou:2 shenzhen:2 hongkong:3'};
for (const g of JXL) for (let i = 0; i < g.L.length; i++) {
  const r = g.L[i], n = g.k==='7' ? 7 : +g.k, nom = r.titre || r.id;
  await guides(); await p.click(`#s-guides [data-jx="${g.k}"]`); await W();
  await carte(r.id); await W(300);
  const st = await p.evaluate(()=>({voy:S.voy, n:(document.getElementById('vy-n')||{}).value, dr:S.sejDraft}));
  ok(`${g.k} j · ${nom} : ouvre ${r.id} avec ${n} jours`, st.voy===r.id && +st.n===n, JSON.stringify({voy:st.voy, n:st.n}));
  const v = await villesForm(), cle = g.k+'|'+r.id;
  if (r.villes && r.villes.length>1) {
    ok(`   villes ${attendu[cle]}`, v===attendu[cle], v);
    const J = await jours(); const libres = J.filter(x=>x.endsWith('/undefined')).length;
    const seen = new Set(), rep = J.filter(x=>{ if (x.endsWith('/undefined')) return false; if (seen.has(x)) return true; seen.add(x); return false; });
    ok(`   jour par jour : ${J.length} jours, aucune journée en double`, J.length===n && rep.length===0, J.join(' ') + ' libres:'+libres);
    if (r.villes.includes('hongkong')) ok('   visa Hong Kong en tête du programme', await p.$('#s-voyages [data-dest-c="prog"] .dest-visa, #s-voyages [data-dest-c="prog"] [data-visa]').then(x=>!!x) || await p.evaluate(()=>/2 entrées|entrée/.test(document.querySelector('#dest-c').textContent.slice(0,1500))));
    await cap(`jx-${g.k}-${r.id}`);
  } else ok(`   une seule ville (${v||'pas de lignes'})`, v==='');
}

// B. Guangzhou et Shenzhen, de bout en bout
await guides(); await p.click('#s-guides [data-jx="4"]'); await W();
await carte('guangzhou'); await W(300);
await p.fill('#vy-du', '2027-04-30'); await p.dispatchEvent('#vy-du', 'change'); await W();
ok('B dates 30 avril : 2/2', await villesForm()==='guangzhou:2 shenzhen:2');
let J = await jours(); ok('B jour par jour : G G S S', J.map(x=>x.split('/')[0]).join()==='guangzhou,guangzhou,shenzhen,shenzhen', J.join(' '));
ok('B baie de Shenzhen un jour férié (2 mai)', J[2]==='shenzhen/sz-baie', J[2]);
ok('B transfert le jour 3', await p.$$eval('#s-voyages [data-vy-jtr]', l=>l.length===1 && /Guangzhou → Shenzhen/.test(l[0].textContent)));
ok('B alertes : pont du 1er mai', await p.evaluate(()=>/1er mai|Fête du travail|travail/i.test((document.querySelector('[data-dest-al]')||{}).textContent||'')));
await cap('B-form');
// durée plus courte
await p.fill('#vy-n', '3'); await p.dispatchEvent('#vy-n', 'change'); await W();
ok('B 3 jours → 2/1', await villesForm()==='guangzhou:2 shenzhen:1');
ok('B programme suit : 3 jours', (await jours()).length===3);
await p.fill('#vy-n', '1'); await p.dispatchEvent('#vy-n', 'change'); await W();
ok('B 1 jour → Guangzhou seule, note', await villesForm()==='' && !!await p.$('#s-voyages [data-vy-hors]'));
ok('B 1 jour : programme d\'une ville', (await jours()).join()==='guangzhou/gz-vieux', (await jours()).join());
await cap('B-1jour');
await p.fill('#vy-n', '4'); await p.dispatchEvent('#vy-n', 'change'); await W();
ok('B retour à 4 jours → 2/2 (Shenzhen gardée)', await villesForm()==='guangzhou:2 shenzhen:2');
await p.click('#s-voyages [data-vy-ville="shenzhen"] [data-vy-plus]'); await W();
ok('B + Shenzhen → 2/3, 5 jours', await villesForm()==='guangzhou:2 shenzhen:3' && await p.inputValue('#vy-n')==='5');
ok('B texte des dates suit', /\(5\sjours\)/.test(await p.textContent('[data-vy-du]')));
await p.click('#s-voyages [data-vy-ville="guangzhou"] [data-vy-moins]'); await W();
ok('B − Guangzhou → 1/3, 4 jours', await villesForm()==='guangzhou:1 shenzhen:3' && await p.inputValue('#vy-n')==='4');
ok('B − désactivé à 1 jour', await p.$eval('#s-voyages [data-vy-ville="guangzhou"] [data-vy-moins]', e=>e.disabled));
await p.click('#s-voyages [data-vy-retirer="shenzhen"]'); await W();
ok('B retirer Shenzhen → une ville', await villesForm()==='' && (await jours()).every(x=>x.startsWith('guangzhou/')), (await jours()).join());
await p.click('#s-voyages [data-vy-ajout="hongkong"]'); await W();
ok('B + Hong Kong → G puis HK', /^guangzhou:\d hongkong:\d$/.test(await villesForm()), await villesForm());
ok('B transfert TGV West Kowloon', await p.$$eval('#s-voyages [data-vy-vt]', l=>/West Kowloon/.test(l.map(e=>e.textContent).join())));
await p.click('#s-voyages [data-vy-retirer="hongkong"]'); await W();
await p.click('#s-voyages [data-vy-ajout="shenzhen"]'); await W();
ok('B + Shenzhen → 2/2', await villesForm()==='guangzhou:2 shenzhen:2', await villesForm());
await p.click('#s-voyages [data-vy-ok]'); await W(300);
const sj = await p.evaluate(()=>sejOf('guangzhou'));
ok('B confirmer : villes enregistrées', sj && sj.ok && JSON.stringify(sj.villes)==='[{"id":"guangzhou","n":2},{"id":"shenzhen","n":2}]' && sj.du==='2027-04-30' && sj.au==='2027-05-03', JSON.stringify(sj));
ok('B carte du voyage : Guangzhou 2 j → Shenzhen 2 j', /Guangzhou 2 j → Shenzhen 2 j/.test(await p.textContent('[data-vy-villes-ok]')));
await cap('B-confirme');
// À réserver
await onglet('resa');
const R = await p.$$eval('#s-voyages [data-vy-it]', l=>l.map(e=>e.dataset.vyIt+'|'+e.querySelector('b').textContent));
const has = re=>R.some(x=>re.test(x));
ok('B résa : train aller Xi\'an → Guangzhou', has(/train-aller\|.*Xi'an → Guangzhou/));
ok('B résa : train retour Shenzhen → Xi\'an', has(/train-retour\|.*Shenzhen → Xi'an/));
ok('B résa : train Guangzhou → Shenzhen daté', has(/tr-guangzhou-shenzhen\|Train Guangzhou → Shenzhen \(dim/));
ok('B résa : deux logements', has(/^logement\|Logement à Guangzhou/) && has(/logement-shenzhen\|Logement à Shenzhen/));
ok('B résa : Shenzhen garde son conseil Hong Kong (pas de HK dans ce voyage)', has(/shenzhen-r0\|Shenzhen\s:\sSi tu passes/));
ok('B résa : Guangzhou r0..', has(/^r0\|Guangzhou\s:\s/));
const nAv = await p.evaluate(()=>destResaN('guangzhou'));
await p.click('#s-voyages [data-vy-it="tr-guangzhou-shenzhen"] .vy-box'); await W();
ok('B cocher le train de transfert', await p.evaluate(()=>!!(sejOf('guangzhou').fait||{})['tr-guangzhou-shenzhen']) && await p.evaluate(n=>destResaN('guangzhou')===n-1, nAv));
const opt = await p.$eval('#s-voyages select[data-vy-heb="shenzhen"]', e=>e.options[1].value);
await p.selectOption('#s-voyages select[data-vy-heb="shenzhen"]', opt); await W();
ok('B logement de Shenzhen choisi', await p.evaluate(o=>(sejOf('guangzhou').hebs||{}).shenzhen===o && !sejOf('guangzhou').heb, opt));
ok('B sélection gardée après rendu', await p.$eval('#s-voyages select[data-vy-heb="shenzhen"]', e=>e.value)===opt);
await cap('B-resa');
await onglet('lieux');
ok('B lieux : deux villes', (await p.$$eval('#s-voyages [data-vy-lieux-v]', l=>l.map(e=>e.dataset.vyLieuxV).join()))==='guangzhou,shenzhen');
ok('B lieux : fiches de Shenzhen présentes', await p.$$eval('#s-voyages [data-vy-lieux-v="shenzhen"] [onclick*="shenzhen-"]', l=>l.length>=5));
await onglet('infos');
ok('B infos : trajets aller / transfert / retour', await p.$eval('#s-voyages [data-vy-trajets]', e=>/Aller\s:\sXi'an → Guangzhou/.test(e.textContent) && /Train Guangzhou → Shenzhen/.test(e.textContent) && /Retour\s:\sShenzhen → Xi'an/.test(e.textContent)));
ok('B infos : budget par ville', (await p.$$('#s-voyages [data-vy-bud-v]')).length===2);
await cap('B-infos');
await onglet('prog');
// Shenzhen : renvoie au voyage
await p.evaluate(()=>openDest('shenzhen')); await W(300);
ok('B page Shenzhen : « Dans ton voyage »', await p.$eval('#s-voyages [data-vy-dans]', e=>e.dataset.vyDans==='guangzhou' && /Guangzhou puis Shenzhen/.test(e.textContent) && /dim\. 2 → lun\. 3 mai/.test(e.textContent)).catch(()=>false));
await cap('B-shenzhen');
await p.click('#s-voyages [data-vy-voir]'); await W(300);
ok('B « Ouvrir ce voyage » → Guangzhou', await p.evaluate(()=>S.voy==='guangzhou'));
// listes
await guides();
ok('B liste : prochain voyage Guangzhou puis Shenzhen', /Guangzhou puis Shenzhen/.test(await p.textContent('#s-guides [data-vy-liste]')));
ok('B Mes voyages', await p.evaluate(()=>{ openMesVoyages(); const t = document.querySelector('[data-mon-voyage="guangzhou"]').textContent; closeSheet(); return /Guangzhou puis Shenzhen/.test(t); }));
ok('B semaine : le 2 mai est à Shenzhen', await p.evaluate(()=>planVoyage('2027-05-02').id==='shenzhen' && planVoyage('2027-04-30').id==='guangzhou'));
// export / import
ok('B export puis import garde villes et logement', await p.evaluate(()=>{ const x = JSON.parse(JSON.stringify(P.voyages.guangzhou.sej)), c = cleanSej(x); return JSON.stringify(c.villes)===JSON.stringify(x.villes) && c.hebs && c.hebs.shenzhen===x.hebs.shenzhen; }));
ok('B import : villes incohérentes rejetées', await p.evaluate(()=>!cleanSej({du:'2027-04-30', au:'2027-05-03', ok:true, villes:[{id:'guangzhou',n:2},{id:'shenzhen',n:5}]}).villes));
// mode voyage, jour par jour
const prevu = await p.evaluate(()=>{ const s = sejOf('guangzhou'); return vySegsS(s,'guangzhou').flatMap(g=>vyPlanVille(g.id, g.du, g.n).map(x=>x.j.id)); });
const DAYS = ['2027-04-30','2027-05-01','2027-05-02','2027-05-03'];
for (let i = 0; i < 4; i++) {
  await p.evaluate(d=>{ S.sim = d; S.vyPluie=false; showTab('accueil'); renderAccueil(); }, DAYS[i]); await W(250);
  const t = await p.evaluate(()=>({band:(document.querySelector('#s-accueil [data-vy-band]')||{}).textContent||'', j:(document.querySelector('#s-accueil [data-vy-journee]')||{dataset:{}}).dataset.vyJournee, tr:!!document.querySelector('#s-accueil [data-vy-transf]'), dem:!!document.querySelector('#s-accueil [data-vy-demain]'), fin:!!document.querySelector('#s-accueil [data-vy-fin]'), tout:/Guangzhou, puis Shenzhen/.test((document.querySelector('#s-accueil [data-vy-tout]')||{}).textContent), rg:[...document.querySelectorAll('#s-accueil [data-va-jour]')].map(b=>b.classList.contains('on')?1:0).join('')}));
  const ville = i<2 ? 'Guangzhou' : 'Shenzhen';
  ok(`C ${DAYS[i]} : à ${ville}, jour ${i+1}/4`, t.band.includes(ville) && t.rg==='0001'.slice(3-i).padEnd(4, '0'), t.band+' '+t.rg);
  ok(`C ${DAYS[i]} : journée prévue au programme (${prevu[i]})`, t.j===prevu[i], t.j);
  ok(`C ${DAYS[i]} : alertes (demain ${i===1}, aujourd'hui ${i===2}, fin ${i===3})`, t.dem===(i===1) && t.tr===(i===2) && t.fin===(i===3) && t.tout, JSON.stringify(t));
  await cap(`C-${DAYS[i]}`);
}
await p.evaluate(()=>{ S.sim='2027-05-02'; renderAccueil(); }); await W(200);
ok('C logement de Shenzhen affiché le jour à Shenzhen', await p.evaluate(()=>{ const h = (sejOf('guangzhou').hebs||{}).shenzhen; return !!h && document.querySelector('#s-accueil').textContent.includes(document.createRange().createContextualFragment(esc(FICHES[h].acc.split(',')[0])).textContent); }));
await p.click('#s-accueil [data-vy-autre]'); await W(250);
ok('C « Autre journée » enregistrée dans le voyage', await p.evaluate(()=>{ const c = sejOf('guangzhou').choix||{}; return c['2027-05-02']==='sz-tech' && document.querySelector('[data-vy-journee]').dataset.vyJournee==='sz-tech' && !sejOf('shenzhen'); }));
await p.evaluate(()=>showTab('carte')); await W(300);
ok('C carte : liste de Shenzhen le 2 mai', await p.evaluate(()=>/Shenzhen/.test(document.querySelector('#s-carte .voy-carte .pad h1').textContent)));
await cap('C-carte');
await p.click('#s-carte [data-vy-pause]'); await W(300);
ok('C « Retour à Xi\'an » met le voyage en pause', await p.evaluate(()=>sejOf('guangzhou').pause===true && !voyActif()));
await p.evaluate(()=>voyPause(false)); await W(300);
ok('C reprendre le mode voyage', await p.evaluate(()=>!sejOf('guangzhou').pause && voyActif().id==='shenzhen'));
await p.evaluate(()=>{ const a = voyActif(); budBrouillon(); }); 
ok('C dépense rangée sous la ville du jour', await p.evaluate(()=>{ BUD=null; return budBrouillon().voy==='shenzhen'; }));
await p.evaluate(()=>{ S.sim='2027-03-20'; showTab('guides'); openDest('guangzhou','prog'); }); await W(300);
// D. modifier, garder, annuler
await p.click('#s-voyages [data-vy-modif]'); await W();
ok('D Modifier : villes reprises', await villesForm()==='guangzhou:2 shenzhen:2');
await p.fill('#vy-n', '5'); await p.dispatchEvent('#vy-n', 'change'); await W();
ok('D 5 jours → 3/2 en brouillon, voyage inchangé', await villesForm()==='guangzhou:3 shenzhen:2' && await p.evaluate(()=>sejOf('guangzhou').au==='2027-05-03'));
await p.click('#s-voyages [data-vy-garder]'); await W();
ok('D Garder les dates actuelles', await p.evaluate(()=>!S.sejDraft && JSON.stringify(sejOf('guangzhou').villes)==='[{"id":"guangzhou","n":2},{"id":"shenzhen","n":2}]'));
await p.click('#s-voyages [data-vy-modif]'); await W();
await p.click('#s-voyages [data-vy-retirer="shenzhen"]'); await W();
await p.click('#s-voyages [data-vy-ok]'); await W(300);
ok('D Confirmer sans Shenzhen : voyage d\'une ville', await p.evaluate(()=>!sejOf('guangzhou').villes && !voyDe('shenzhen')));
await p.evaluate(()=>openDest('shenzhen')); await W(200);
ok('D page Shenzhen redevient libre', !(await p.$('#s-voyages [data-vy-dans]')));
await p.evaluate(()=>openDest('guangzhou')); await W(200);
await p.click('#s-voyages [data-vy-annuler]'); await W(300);
ok('D Annuler le voyage', await p.evaluate(()=>!sejOf('guangzhou')));
// E. Shenzhen puis Hong Kong
await guides(); await p.click('#s-guides [data-jx="5"]'); await W();
await carte('hongkong'); await W(300);
await p.fill('#vy-du', '2027-05-01'); await p.dispatchEvent('#vy-du', 'change'); await W();
await p.click('#s-voyages [data-vy-ok]'); await W(300);
await onglet('resa');
const R5 = await p.$$eval('#s-voyages [data-vy-it]', l=>l.map(e=>e.dataset.vyIt+'|'+e.querySelector('b').textContent));
ok('E résa : pas de doublon du visa (conseil de Shenzhen retiré)', !R5.some(x=>/Si tu passes ensuite/.test(x)) && R5.some(x=>/Hong Kong\s:\sVisa X2/.test(x)), R5.filter(x=>/isa/.test(x)).join(' / '));
ok('E résa : passage de la frontière le 3 mai', R5.some(x=>/tr-shenzhen-hongkong\|Passer à Hong Kong, à pied \(lun\. 3 mai\)/.test(x)), R5.filter(x=>/tr-/.test(x)).join());
ok('E résa : retour depuis Hong Kong', R5.some(x=>/train-retour\|.*Hong Kong → Xi'an/.test(x)));
ok('E résa : billet de retour vers le continent', R5.some(x=>/Hong Kong\s:\sBillet de retour/.test(x)));
await cap('E-resa');
await onglet('prog');
J = await jours(); ok('E jour par jour : S S H H H', J.map(x=>x.split('/')[0]).join()==='shenzhen,shenzhen,hongkong,hongkong,hongkong', J.join(' '));
ok('E samedi 1er mai : la baie (lumières)', J[0]==='shenzhen/sz-baie', J[0]);
for (const [d, att] of [['2027-05-02','demain'],['2027-05-03','transf']]) { await p.evaluate(x=>{ S.sim=x; renderAccueil(); }, d); await W(200);
  ok(`E ${d} : alerte ${att}`, await p.evaluate(a=>{ const e = document.querySelector('#s-accueil [data-vy-'+a+']'); return !!e && /Hong Kong/.test(e.textContent); }, att)); }
ok('E le 3 mai : mode voyage à Hong Kong', await p.evaluate(()=>voyActif().id==='hongkong' && voyActif().main==='hongkong'));
await p.evaluate(()=>{ S.sim='2027-03-20'; vyAnnuler('hongkong'); }); await W(200);
ok('aucune erreur', err.length===0, err.join(' | '));
ok('aucune requête externe', ext.length===0, ext.join(' '));
await b.close(); const n=res.filter(x=>!x).length; console.log(`${res.length-n}/${res.length}`); process.exit(n?1:0);
