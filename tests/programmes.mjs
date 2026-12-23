// v7.17 : un seul programme par voyage, et une proposition qui change à Xi'an.
// La promesse de « J'ai X jours » est dans le programme ; la page du voyage = le mode voyage ; pas de site fermé ; un midi et un soir ; réservations à l'heure près ; rotation.
import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', headless: true });
const res=[]; const ok=(n,v,d='')=>{res.push(!!v);console.log((v?'OK   ':'ÉCHEC')+' · '+n+(d?' · '+d:''));};
const ctx = await b.newContext({ viewport:{width:375,height:740}, isMobile:true, hasTouch:true, locale:'fr-FR', timezoneId:'Asia/Shanghai', serviceWorkers:'block' });
await ctx.route('**/*', r=>r.request().url().startsWith('http://127.0.0.1:8765/') ? r.continue() : r.abort());
const p = await ctx.newPage(); const err=[]; p.on('pageerror',e=>err.push(e.message));
await p.goto('http://127.0.0.1:8765/'); await p.waitForTimeout(1200);

// 1. la promesse de la carte (« J'ai X jours ») est dans le programme, avec un départ un samedi, un vendredi et le 1er mai
const PROM = {
  '2|chengdu':[/panda/i,/parc du Peuple/i], '2|chongqing':[/Hongya|洪崖/i,/fondue|火锅/i], '2|shenzhen':[/华强北/,/OCT|华侨城/], '2|lanzhou':[/nouilles|牛肉面/i],
  '3|pekin':[/Jinshanling|金山岭/i,/Cité interdite|故宫/i,/牛街/], '3|shanghai':[/Bund|外滩/i,/石库门|ruelles/i], '3|guangzhou':[/Huaisheng|怀圣/i,/dim sum/i,/croisière|夜游/i], '3|chengdu':[/panda/i,/opéra/i,/Du Fu|杜甫/i,/Wuhou|武侯/i],
  '4|lanzhou':[/Danxia|丹霞/i], '4|pekin':[/Cité interdite|故宫/i,/Muraille|长城/i,/牛街/,/Musée national|国家博物馆/i,/798/], '4|guangzhou':[/Huaisheng|怀圣|vieux Canton/i,/华强北/], '4|zhangjiajie':[/piliers|袁家界|Yuanjiajie/i],
  '5|lanzhou':[/Danxia|丹霞/i,/Dunhuang|莫高窟/i], '5|hongkong':[/华强北/,/skyline|Star Ferry|天星/i], '5|yangshuo':[/radeau|竹筏/i], '5|zhangjiajie':[/piliers|袁家界|Yuanjiajie/i],
  '7|lanzhou':[/Linxia|临夏/i,/Labrang|拉卜楞/i,/Danxia|丹霞/i], '7|kunming':[/Erhai|洱海/i,/Cangshan|苍山/i], '7|guangzhou':[/dim sum/i,/华强北/,/skyline|Star Ferry|天星/i] };
const prog = (id, villes, du, n)=>p.evaluate(([id,villes,du,n])=>{ S.sim = '2027-03-20'; const L = villes && villes.length>1 ? villes : null, D = vySegs(du, vyAdd(du, n-1), L ? sansV(L, id, du, n) : null, id);
  function sansV(L){ const k = Math.floor(n/L.length); return {'4|guangzhou':[['guangzhou',2],['shenzhen',2]],'5|hongkong':[['shenzhen',2],['hongkong',3]],'7|guangzhou':[['guangzhou',2],['shenzhen',2],['hongkong',3]]}[n+'|'+id].map(([i,m])=>({id:i,n:m})); }
  return vyProg(D, null).map(x=>{ const e = document.createElement('div'); e.innerHTML = x.rep ? '' : vySlotsHTML(x.g.id, x.j, x.iso); e.querySelectorAll('[data-vy-autres-jours]').forEach(y=>y.remove());
    return {iso:x.iso, v:x.g.id, id:x.rep?'':x.j.id, rep:x.rep, tx:(x.rep?'':x.j.t+' ')+e.textContent}; }); }, [id,villes,du,n]);
const JXL = await p.evaluate(()=>JX.map(g=>({k:g.k, L:g.L.map(r=>({id:r.id, villes:r.villes||null}))})));
let nProm = 0;
for (const g of JXL) for (const r of g.L) { const cle = g.k+'|'+r.id, W = PROM[cle]; if (!W) { ok('promesse écrite pour '+cle, false); continue; }
  for (const du of ['2027-04-17','2027-04-16','2027-05-01']) { const P_ = await prog(r.id, r.villes, du, +g.k), T = P_.map(x=>x.tx).join(' '), m = W.filter(w=>!w.test(T)); nProm++;
    if (m.length) ok(`${cle} départ ${du} : la promesse est dans le programme`, false, m.join(' ')+' | '+P_.map(x=>x.id||'libre').join(' ')); } }
ok(`promesses des cartes : ${nProm} programmes relus`, nProm===JXL.reduce((t,g)=>t+g.L.length,0)*3);

// 2. pour chaque ville, 60 dates de départ et 2 à 6 jours : pas de journée en double, aucun site principal fermé, un midi et un soir ou un manque écrit
const large = await p.evaluate(()=>{ const pb = {double:[], ferme:[], vide:[], cv:[]}; let n = 0;
  Object.keys(VYD).forEach(id=>{ for (let k=0;k<60;k++) for (const m of [2,3,4,6]) { const du = vyAdd('2027-03-06', k*2), P_ = vyPlanVille(id, du, m), v = P_.filter(x=>!x.rep).map(x=>x.j.id); n++;
    if (new Set(v).size!==v.length) pb.double.push(id+' '+du+' '+m);
    P_.forEach(x=>{ if (!x.rep && vyJourFerme(x.j, x.iso)) pb.ferme.push(id+' '+x.iso+' '+x.j.id+' ('+m+' j)'); if (x.j.id==='gz-V2' || JSON.stringify(x.j.s).includes('guangzhou-V2')) pb.cv.push(x.j.id); }); } 
    VYD[id].filter(j=>!j.route).forEach(j=>{ const E = j.s.map(s=>s[2].length); if (E.filter(Boolean).length < 2 && !j.manque) pb.vide.push(j.id);
      const meme = j.s.filter(s=>s[2].length).map(s=>s[2].map(x=>Array.isArray(x)?x[0]:x)); for (let i=1;i<meme.length;i++) if (meme[i].length && meme[i].every(x=>meme[i-1].includes(x)) ) pb.double.push('repas '+j.id); }); });
  return {n, pb}; });
ok(`${large.n} programmes : aucune journée ni adresse de repas en double`, !large.pb.double.length, large.pb.double.slice(0,5).join(' ; '));
ok('aucun site principal fermé le jour prévu', !large.pb.ferme.length, large.pb.ferme.slice(0,8).join(' ; ')+(large.pb.ferme.length?' … '+large.pb.ferme.length:''));
ok('chaque journée a deux repas, ou dit ce qui manque', !large.pb.vide.length, large.pb.vide.join(' '));
ok('红专厂 (fermé) dans aucun programme', !large.pb.cv.length);

// 3. la page du voyage et le mode voyage montrent la même journée, chaque jour, voyages à une ou plusieurs villes
for (const [id, villes, du, n] of [['chengdu',null,'2027-04-16',4],['pekin',null,'2027-04-17',3],['lanzhou',null,'2027-05-01',5],['kunming',null,'2027-07-03',5],['guangzhou',[{id:'guangzhou',n:2},{id:'shenzhen',n:2}],'2027-04-30',4]]) {
  const r = await p.evaluate(([id,villes,du,n])=>{ S.sim = '2027-03-20'; P.sejours = P.sejours||{}; const av = JSON.stringify(P); sejMaj(id, {du, au:vyAdd(du,n-1), ok:true, villes:villes||undefined});
    const e = document.createElement('div'); e.innerHTML = destJoursHTML(id); const G = [...e.querySelectorAll('[data-vy-jours] [data-vy-jour]')].map(x=>x.dataset.vyJour+' '+((x.querySelector('[data-vy-jt]')||{dataset:{}}).dataset.vyJt||'libre')), M = [];
    for (let i=0;i<n;i++) { const iso = vyAdd(du,i); setSim(iso,'10:00'); const a = voyActif(), x = a && vyJourneeInfo(a), h = document.createElement('div'); if (a) h.innerHTML = voyAccueilHTML(a); M.push(iso+' '+(x ? (x.x.rep ? 'libre' : (h.querySelector('[data-vy-journee]')||{dataset:{}}).dataset.vyJournee) : 'pas de mode voyage')); }
    S.sim = null; P = JSON.parse(av); return {G, M}; }, [id,villes,du,n]);
  ok(`${id} ${n} j : guide = mode voyage`, r.G.length===n && r.G.join()===r.M.join(), r.G.join()===r.M.join() ? r.G.map(x=>x.slice(11)).join(' ') : JSON.stringify(r)); }

// 4. « À réserver » : l'heure d'ouverture compte
const q = await p.evaluate(()=>{ const r = {j:7, h:'20 h'}, du = '2027-04-17', t = '2027-04-10', f = (iso,h)=>{ setSim(iso,h); return vyQuand(du, r, iso).txt; }; const o = [f(t,'09:00'), f(t,'20:30'), f('2027-04-09','21:00')]; S.sim = null; return o; });
ok('ouverture à 20 h : dite avant l\'heure, en vente après', /aujourd'hui à 20 h/.test(q[0]) && /en vente/.test(q[1]) && /ouvre le/.test(q[2]), q.join(' | '));

// 5. halal : la cantine des nationalités n'est pas donnée halal, celle du Xingtian Nord l'est
const c = await p.evaluate(()=>[FICHES['xian-045'].h.lvl, FICHES['xian-046'].h.lvl, OUT.filter(o=>JSON.stringify(o.meal||{}).includes('xian-045')).map(o=>o.id)]);
ok('cantine xian-045 « non vérifié », xian-046 confirmé, 045 plus proposé comme repas', c[0]==='none' && c[1]==='ok' && !c[2].length, JSON.stringify(c));

// 6. « Aujourd'hui » à Xi'an : la proposition change
const rot = await p.evaluate(()=>{ const o = {}; TETES = {}; for (const hm of ['09:00','14:00','18:30']) { const L = []; for (let d='2027-04-06'; d<='2027-05-05'; d=vyAdd(d,1)) { setSim(d,hm); const e = document.querySelector('#s-accueil .prop[data-out]'), id = e && e.dataset.out, s = OUT.find(x=>x.id===id); L.push([d, S.slot, id||'', s ? !!presCampus(s) : false]); if (s) noteTete(mainId(s), d, S.slot); } TETES = {}; o[hm] = L; } S.sim = null; return o; });
for (const hm of Object.keys(rot)) { const L = rot[hm], n = new Set(L.map(x=>x[2])).size, suite = L.filter((x,i)=>i && x[2]===L[i-1][2]).length;
  ok(`${hm} : au moins 12 propositions différentes en 30 jours, jamais deux jours de suite`, n>=12 && !suite, n+' différentes, '+suite+' répétées'); }
const ouvr = await p.evaluate(()=>['2027-04-07','2027-04-10','2027-05-03'].map(iso=>autoSlot(9*60, iso)));
ok('9 h : la soirée un jour de cours, la journée un samedi ou un jour férié', ouvr.join()==='soir,journee,journee', ouvr.join());
ok('un soir de cours à 18 h 30, la ville passe avant le campus', rot['18:30'].filter(x=>x[3]).length<=3, rot['18:30'].filter(x=>x[3]).map(x=>x[2]).join(' '));

// v7.33.1 : le car direct vers 金山岭 ne roule que d'avril à octobre ; un voyage en mars le dit et ne le propose pas
const car = await p.evaluate(()=>[['2027-03-19','2027-03-22'],['2027-03-26','2027-03-29'],['2027-04-16','2027-04-19']].map(([du, au])=>{ const P_ = vyProg(vySegs(du, au, null, 'pekin'), null, true), x = P_.find(y=>y.j.id==='pk-muraille');
  return {al:vyAlertes('pekin', du, au, P_).map(a=>a.t).filter(t=>/金山岭/.test(t)).join(' | '), m:x ? x.j.manque : '', e:x ? vyTr('pekin', x.j, x.iso)[0].e[0].t : ''}; }));
ok('Jinshanling en mars : pas de car depuis 望京西, Mutianyu proposée', car.slice(0,2).every(c=>/^Pas de car/.test(c.al) && !/seulement le week-end/.test(c.al) && /Pas de car direct/.test(c.m) && /Mutianyu/.test(c.m) && /pas de car/.test(c.e)), car[0].al);
ok('Jinshanling en avril : le car du week-end', !/Pas de car/.test(car[2].al) && /ne roule que/.test(car[2].m) && /2 h 30/.test(car[2].e), car[2].al);

ok('aucune erreur dans la page', !err.length, err.slice(0,3).join(' | '));
console.log(`${res.filter(Boolean).length}/${res.length}`); await b.close(); process.exit(res.every(Boolean)?0:1);
