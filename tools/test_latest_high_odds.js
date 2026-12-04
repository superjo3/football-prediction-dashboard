/* Mandatory latest-round display regression. Run from repository root: node tools/test_latest_high_odds.js */
'use strict';
const fs=require('node:fs'), path=require('node:path'), vm=require('node:vm'), assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..');
const index=fs.readFileSync(path.join(root,'index.html'),'utf8');
const scripts=[...index.matchAll(/<script\s+src="([^"?]+)(?:\?[^"]*)?"/g)].map(x=>x[1]).filter(x=>/^latest-rounds-.*\.js$/.test(x));
assert.equal(scripts.length,1,'Expected exactly one active latest-round overlay');
const context={window:{FOOTBALL_DATA:{}}};
vm.createContext(context);
const displayInputs=[...index.matchAll(/<script\s+src="(round-sync-[^"?]+\.js)(?:\?[^"]*)?"/g)].map(x=>x[1]);
for(const input of [...displayInputs,scripts[0]])vm.runInContext(fs.readFileSync(path.join(root,input),'utf8'),context,{filename:input});
const w=context.window, rs=w.NEXT_ROUND_DATA;
assert.equal(new Set(rs.map(r=>r.league)).size,5,'Five leagues required');
const dec3=context.window.ROUND_SYNC_20261203;
if(dec3){
 const la=rs.find(r=>r.league==='LALIGA'&&r.gw===15);
 assert.equal(la.rows.filter(f=>f.one.rank).length,3,'Frozen LaLiga baseline R1–R3');
 assert.equal(la.rows.filter(f=>f.draw_research.rank).length,3,'Frozen LaLiga draw R1–R3');
 assert.equal(la.rows.filter(f=>f.ou.rank).length,3,'Frozen LaLiga OU R1–R3');
 for(const t of la.tracks)assert.equal(la.rows.filter(f=>f.tracks[t].rank).length,3,'Frozen LaLiga '+t+' R1–R3');
 assert.ok(!/RR[123]/.test(w.latestRoundView(la.record_id)),'Rank labels must not double-prefix R');
 assert.ok(w.latestRoundView(la.record_id).includes('正式單雙 PASS；85% 金選 R1 PASS'));
 assert.ok(w.latestSettlementPanel('LALIGA').includes('9/10＝90.00%'));
 assert.ok(w.latestSettlementPanel('SERIEA').includes('6/6＝100.00%'));
}
const early=rs.find(r=>r.league==='EPL'&&r.gw===14);
assert.ok(early && early.rows.length===10,'EPL GW14 ten fixtures');
assert.deepEqual([...early.rows.map(f=>f.match_id)],Array.from({length:10},(_,i)=>'EPL-2026-27-GW14-'+String(i+1).padStart(2,'0')));
assert.equal(early.rows[0].kickoff_utc,'2026-12-05T12:30:00Z');
for(const get of [f=>f.one,f=>f.ou,...early.tracks.map(t=>f=>f.tracks[t])])
  assert.deepEqual([...early.rows.map(f=>get(f).rank).filter(Boolean)].sort(),[1,2,3]);
assert.ok(early.rows.every(f=>f.market.AH===null));
const newestEpl=rs.filter(r=>r.league==='EPL').sort((a,b)=>b.gw-a.gw)[0];
assert.equal(w.FOOTBALL_DATA.LATEST_PREMATCH.EPL,newestEpl.record_id);
const earlyView=w.latestRoundView(early.record_id);
assert.ok(earlyView.includes('85% 金選 R1：PASS')&&earlyView.includes('和局風險觀察'));
assert.ok(earlyView.includes('Tottenham vs Arsenal'));
assert.equal(w.FOOTBALL_DATA.results.filter(x=>x.record_id===early.record_id).length,0);
assert.ok(w.latestSettlementPanel('EPL').includes('英超 GW13 賽後結算'));
if(newestEpl.gw===14)assert.ok(w.latestRoundsView().includes('英超 GW14 · 10場'));

const final=w.EPL_GW13_FINAL_20261204.rounds[0];
assert.equal(final.status,'SETTLEMENT_COMPLETE');
assert.equal(final.fixtures.length,10);
assert.deepEqual([...final.fixtures.at(-1).score],[1,1]);
assert.deepEqual([...final.metrics.map(m=>m.h)],[6,6,4,4]);
assert.deepEqual([...final.cumulative.map(m=>m.hits)],[9,14,11,10]);
assert.equal(w.FOOTBALL_DATA.results.filter(x=>x.record_id===final.parent_record_id).length,10);
const finalHtml=w.latestRoundView(final.parent_record_id);
assert.ok(finalHtml.includes('EPL_GW13_20261204_FINAL_RESULT_ADDENDUM.json'));
assert.ok(finalHtml.includes('10/10 場完賽')&&finalHtml.includes('英超 GW12–13 同口徑'));
assert.ok(!finalHtml.includes('SETTLEMENT_INCOMPLETE'));
assert.ok(w.latestRoundsView().includes('GW13 已完整結算'));
vm.runInContext(fs.readFileSync(path.join(root,'verified-results-data.js'),'utf8'),context);
const scores=w.FIVE_LEAGUE_VERIFIED_RESULTS.items;
assert.equal(scores.length,58);
assert.equal(new Set(scores.map(f=>f.id)).size,58);
assert.deepEqual([...scores.find(f=>f.id==='FT-EPL-2026-27-GW13-10').score],[1,1]);

function key(f,m){
 const p=String((m==='1X2'?f.one:f.ou)?.pick||'').toUpperCase();
 if(m==='1X2')return /主勝|^1$|^H$|^HOME$/.test(p)?'home':/客勝|^2$|^A$|^AWAY$/.test(p)?'away':/和|平|^X$|^D$|^DRAW$/.test(p)?'draw':null;
 return /大|^OVER|^O2/.test(p)?'over':/小|^UNDER|^U2/.test(p)?'under':null;
}
function expected(r){
 let total=0,known=0;
 for(const f of r.rows)for(const m of ['1X2','OU25']){
  const k=key(f,m),v=k?f.market?.[m]?.[k]:null;
  if(v!=null&&v!==''&&Number.isFinite(Number(v))&&Number(v)>1){known++;if(Number(v)>1.8)total++}
 }
 return {total,known};
}
function verify(r){
 const {total,known}=expected(r);
 const html=w.latestRoundView(r.record_id);
 assert.ok(html.includes('本輪預測方向賠率 &gt; 1.80'),r.league+' missing high-odds summary');
 const head=html.match(/(\d+) 筆超過1\.80；(\d+)\/(\d+) 筆預測方向有封存比較價/);
 assert.ok(head,r.league+' missing odds counts');
 assert.equal(Number(head[1]),total,r.league+' summary count');
 assert.equal(Number(head[2]),known,r.league+' known prices');
 assert.equal(Number(head[3]),r.rows.length*2,r.league+' market denominator');
 const list=html.split('<h2>本輪預測方向賠率 &gt; 1.80</h2>')[1].split('<h2>全輪預測及賠率</h2>')[0];
 assert.equal((list.match(/class="high-odds-badge"/g)||[]).length,total,r.league+' independent list count');
 const table=html.split('<h2>全輪預測及賠率</h2>')[1].split('<h2>各版本 R1／R2／R3</h2>')[0];
 assert.equal((table.match(/class="prediction-high-odds"/g)||[]).length,total,r.league+' prediction cell highlight count');
 return total;
}
for(const r of rs)console.log(r.league+' GW'+r.gw+': '+verify(r)+' high-odds entries PASS');
assert.equal((w.latestRoundsView().match(/<h3>預測方向賠率 &gt; 1\.80<\/h3>/g)||[]).length,5,'Missing overview lists');
// Boundary and nonselected-price regression: mutate in-memory copy only, never source files.
const r=rs[0],f=r.rows[0],old=f.market;
f.one={...f.one,pick:'主勝'};f.ou={...f.ou,pick:'大2.5'};
f.market={'1X2':{home:1.8,draw:9,away:8},OU25:{over:null,under:5},AH:null};
verify(r);
f.market={'1X2':{home:1.81,draw:9,away:8},OU25:{over:1.8001,under:5},AH:null};
verify(r);
f.market=old;
console.log('PASS: strict >1.80, missing values and non-selected prices; no source data mutated.');
