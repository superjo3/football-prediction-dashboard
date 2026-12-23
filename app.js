'use strict';
const D=window.FOOTBALL_DATA;
const $=s=>document.querySelector(s);
const esc=v=>String(v??'—').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const M={'1x2':'1X2 勝和負',ou25:'全場大小 2.5',parity:'全場單雙'};
const names=Object.fromEntries(D.leagues.map(l=>[l.id,l.name]));
const PERF=window.MODEL_PERFORMANCE_DATA||{leagues:{}};
let homeLeague='EPL';
const roundById=new Map(D.rounds.map(r=>[r.id,r]));
const resultByKey=new Map(D.results.map(r=>[r.record_id+'|'+r.match_id,r]));
function result(p){return resultByKey.get(p.record_id+'|'+p.match_id)}
function actual(p,m){const r=result(p);if(!r?.score)return null;const [h,a]=r.score;return m==='1x2'?(h>a?'主勝':h<a?'客勝':'和'):m==='ou25'?(h+a>2?'大':'小'):((h+a)%2?'單':'雙')}
function normDirection(v,m){const s=String(v??'').trim();if(!s)return null;if(m==='ou25')return /大|over/i.test(s)?'大':/小|under/i.test(s)?'小':s;if(m==='parity')return /單|odd/i.test(s)?'單':/雙|even/i.test(s)?'雙':s;if(m==='1x2')return /主勝|home/i.test(s)?'主勝':/客勝|away/i.test(s)?'客勝':/和|draw/i.test(s)?'和':s;return s}
function hit(p,m){const a=actual(p,m),v=normDirection(p.directions[m],m);return v&&a!==null?v===normDirection(a,m):null}
function effective(rid,version='base'){
 const ps=D.predictions.filter(p=>p.record_id===rid).map(p=>({...p,ranks:{...p.ranks},directions:{...p.directions}}));
 for(const u of D.updates.filter(u=>u.record_id===rid))for(const x of u.rank_additions||[]){const p=ps.find(p=>p.match_id===x.match_id);if(p)p.ranks[x.market]=x.rank;}
 const u=D.updates.find(u=>u.record_id===rid&&u.id===version&&u.selectable);
 if(u)for(const [m,ids] of Object.entries(u.rank_overrides||{})){ps.forEach(p=>p.ranks[m]=null);ids.forEach((mid,i)=>{const p=ps.find(p=>p.match_id===mid);if(p)p.ranks[m]=i+1})}
 return ps;
}
function calc(ps,m,rank=null){let h=0,n=0;for(const p of ps){if(rank!==null&&p.ranks[m]!==rank)continue;const v=hit(p,m);if(v!==null){h+=Number(v);n++}}return {h,n,kind:'逐場核算'}}
function rstats(r,m,rank=null,version='base'){
 const s=calc(effective(r.id,version),m,rank);
 if(rank===null){const q=D.market_reports.find(q=>q.record_id===r.id&&q.market===m);if(q&&q.n>s.n)return {h:q.hits,n:q.n,kind:'來源結算摘要',source:q.source,detail:s}}
 return s;
}
function stats(league,m,rank=null,model=''){
 let h=0,n=0,summaryN=0;const rs=D.rounds.filter(r=>r.league===league&&!r.research_only&&(!model||r.model===model));
 for(const r of rs){const s=rstats(r,m,rank);h+=s.h;n+=s.n;if(s.kind==='來源結算摘要')summaryN+=s.n;}
 if(!model&&rank===null)for(const q of D.market_reports.filter(q=>q.league===league&&q.market===m&&!q.record_id)){h+=q.hits;n+=q.n;summaryN+=q.n;}
 if(!model&&rank!==null)for(const q of D.rank_summaries.filter(q=>q.league===league&&q.market===m)){if(q.hits[rank]!==undefined){h+=q.hits[rank];n+=q.sample_each;summaryN+=q.sample_each}}
 return {h,n,summaryN};
}
const rate=s=>s.n?(100*s.h/s.n).toFixed(1)+'%':'—';
function stattext(s){return `${rate(s)} <span class="muted">${s.n?`${s.h}/${s.n}`:'無已結算樣本'}</span>${s.kind==='來源結算摘要'?'<span class="outcome ambertext">摘要</span>':''}`}
function badge(s,c=''){return `<span class="badge ${c}">${esc(s)}</span>`}
function source(r){return r?`<a class="source" href="#source/${r.version}/${r.start_line}">Master v${r.version} · L${r.start_line}–${r.end_line} ↗</a>`:''}
function table(headers,rows){return `<div class="tablewrap"><table><thead><tr>${headers.map(h=>`<th>${h}</th>`).join('')}</tr></thead><tbody>${rows.map(r=>`<tr>${r.map(c=>`<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`}
function heading(k,h,sub,action=''){return `<div class="heading"><div><p class="eyebrow">${k}</p><h1>${h}</h1><p class="sub">${sub}</p></div>${action}</div>`}
function perfMetric(v,text){
 if(text)return '<span class="muted">'+esc(text)+'</span>';
 if(!v||!Number.isFinite(Number(v.n))||!Number(v.n))return '<span class="muted">N/A</span>';
 const h=Number(v.h),n=Number(v.n),p=(100*h/n).toFixed(1);
 return '<strong>'+p+'%</strong> <span class="muted">'+h+'/'+n+'</span>';
}
function perfRows(id,group){
 const x=PERF.leagues?.[id]?.[group]||[];
 return x;
}
function perfOverallTable(id,group='active'){
 const rows=perfRows(id,group);
 if(!rows.length)return '<div class="empty">沒有此類型的模型績效資料。</div>';
 return table(['模型／版本','身分','樣本範圍','整體單雙勝率','備註'],rows.map(r=>[
   '<strong>'+esc(r.model)+'</strong>',
   badge(r.status||'UNKNOWN',String(r.status||'').includes('OFFICIAL')?'':'gray'),
   esc(r.scope||'—'),
   perfMetric(r.overall,r.overall_text),
   '<span class="tiny">'+esc(r.note||'')+'</span>'
 ]));
}
function perfRankTable(id,group='active'){
 const rows=perfRows(id,group);
 if(!rows.length)return '<div class="empty">沒有此類型的R位績效資料。</div>';
 return table(['模型／版本','樣本範圍','R1','R2','R3','R1+R2','R1+R2+R3'],rows.map(r=>[
   '<strong>'+esc(r.model)+'</strong>',
   esc(r.scope||'—'),
   perfMetric(r.r1,r.r1_text),
   perfMetric(r.r2,r.r2_text),
   perfMetric(r.r3,r.r3_text),
   perfMetric(r.top2,r.top2_text),
   perfMetric(r.top3,r.top3_text)
 ]));
}
function modelPerformanceLeaguePanel(id){
 const latestResults=(window.syncLatestModelPanel?window.syncLatestModelPanel(id):"")+(window.latestSettlementPanel?window.latestSettlementPanel(id):"");
 const data=PERF.leagues?.[id];if(!data)return latestResults;
 return latestResults+'<div class="panel"><div class="heading"><div><h2>'+esc(names[id])+' · 不同單雙模型勝率</h2>'
  +'<p class="sub">Official／Research／Shadow／Challenger 分開；前推與歷史回測不混算。</p></div>'
  +'<a class="button" href="#modelperf">五大聯賽總表 →</a></div>'
  +'<h3>目前前推／最新已結算｜整體勝率</h3>'+perfOverallTable(id,'active')
  +'<h3>目前前推／最新已結算｜R1 / R2 / R3 勝率</h3>'+perfRankTable(id,'active')
  +(perfRows(id,'historical').length?'<details><summary>歷史 OOS／回測／恢復資料（獨立參考，不與前推相加）</summary><h3>歷史研究｜整體勝率</h3>'+perfOverallTable(id,'historical')+'<h3>歷史研究｜R1 / R2 / R3 勝率</h3>'+perfRankTable(id,'historical')+'</details>':'')
  +'<p class="muted">PASS、未指派R位或只做排序的版本顯示 N/A，不把缺資料當0%。只要未來新增可結算的預測版本，就必須新增到這兩張表。</p></div>';
}
function modelPerformancePage(){
 return heading('FIVE LEAGUES / MODEL PERFORMANCE','五大聯賽 · 單雙模型勝率總表','所有有封存預測、研究版、Shadow、Challenger分開顯示；前推與回測不混算。')
  +'<div class="notice"><strong>固定規則：</strong>有實際逐場預測／賽前封存的版本必列整體勝率與R1/R2/R3；只有歷史回放的研究線列在歷史區。一次性REJECT參數掃描不列主表。</div>'
  +(window.latestSettlementPanel?window.latestSettlementPanel(null,true):'')
  +D.leagues.map(l=>'<section>'+modelPerformanceLeaguePanel(l.id)+'</section>').join('');
}
const getLeague=id=>D.leagues.find(l=>l.id===id);
const leagueOptions=chosen=>D.leagues.map(l=>`<option value="${l.id}" ${l.id===chosen?'selected':''}>${l.name} · ${l.english}</option>`).join('');
function latest(id){if(D.LATEST_PREMATCH?.[id]&&roundById.has(D.LATEST_PREMATCH[id]))return roundById.get(D.LATEST_PREMATCH[id]);const rid=(id==='EPL'?D.LATEST_BY_LEAGUE?.[id]:null)||D.LATEST_RESEARCH?.[id]||D.LATEST_BY_LEAGUE?.[id];if(rid)return roundById.get(rid);return D.rounds.filter(r=>r.league===id).sort((a,b)=>b.gw-a.gw)[0]}
function versions(rid){return D.updates.filter(u=>u.record_id===rid&&u.selectable)}
function latestLink(r){if(packageFor(r.id))return '#round/'+r.id;const u=versions(r.id).at(-1);return '#round/'+r.id+(u?'/'+u.id:'')}
function roundStatus(r){
 const p=packageFor(r.id), ps=effective(r.id);
 const scored=ps.filter(x=>Array.isArray(result(x)?.score)&&result(x).score.length===2).length;
 const excluded=ps.filter(x=>result(x)?.status==='ABANDONED').length;
 const total=p?.fixtures?.length||ps.length;
 const report=p?.results||p?.result_summary||p?.settlement||{};
 const hasResults=scored>0||D.market_reports.some(q=>q.record_id===r.id);
 const complete=total>0&&scored+excluded===total;
 const review=D.reviews.some(v=>v.record_id===r.id&&!['PREMATCH_AUDIT','MODEL_POLICY'].includes(v.type))||p?.postmatch_review?.status==='COMPLETE'||p?.review?.state==='COMPLETE';
 const label=(r.research_only?'Research · ':'')+(complete?'RESULT · SETTLEMENT_COMPLETE':scored?'RESULT · PARTIAL':p?'OPEN / PRE-KICK':hasResults?'RESULT 部分摘要':'OPEN');
 return {scored,excluded,total,hasResults,label,review,prekick:D.updates.some(u=>u.record_id===r.id&&u.type==='PRE-KICK')||!!p?.pre_kick_status&&!['PENDING','NOT_FOUND_NOT_SETTLED','NOT_FOUND'].includes(p.pre_kick_status)};
}
function cards(id,round=null,version='base',model=''){return `<div class="grid kpis">${Object.entries(M).map(([m,label])=>{const s=round?rstats(round,m,null,version):stats(id,m,null,model);return `<div class="card"><span class="muted">${label}</span><div class="metric">${rate(s)} <small>${s.h} / ${s.n}</small></div><div class="muted">${round?(s.kind==='來源結算摘要'?`來源結算摘要 · 逐場可核 ${s.detail.h}/${s.detail.n}`:'本輪可核對樣本'):`${names[id]} · 可用封存結算${s.summaryN?'（含摘要'+s.summaryN+'筆）':''}`}</div><div class="bar"><i style="width:${s.n?100*s.h/s.n:0}%"></i></div></div>`}).join('')}</div>`}
function ranktable(id,model=''){return table(['市場','R1 累計','R2 累計','R3 累計'],Object.entries(M).map(([m,l])=>[l,...[1,2,3].map(n=>stattext(stats(id,m,n,model)))]))}
function historical(id){const rows=D.historical_totals.filter(t=>t.league===id);return !rows.length?'':`<details><summary>Master 報告的歷史累計（獨立對照，不與上表相加）</summary><div class="panel">${table(['市場／範圍','全場','R1','R2','R3','來源'],rows.map(t=>[M[t.market]+`<div class="muted">${esc(t.scope)}</div><div class="tiny">${esc(t.note)}</div>`,t.n?stattext({h:t.hits,n:t.n}):'未列全場累計',...[1,2,3].map(k=>t.ranks[k]?stattext({h:t.ranks[k][0],n:t.ranks[k][1]}):'未列'),source(t.source)]))}<p class="muted">上方重算採已匯入的逐場資料與明示輪次摘要。此處完整保留原文累計，其涵蓋範圍可能較大；不倒推缺失場次。</p></div></details>`}
function recent(id){const top=latest(id)?.gw||0;return `<div class="panel"><h2>最近 5 輪 <span class="muted">${names[id]} · GW${Math.max(1,top-4)}–${top}</span></h2>${table(['輪次','1X2','大小2.5','單雙','資料狀態'],Array.from({length:Math.min(5,top)},(_,i)=>top-4+i).filter(gw=>gw>0).map(gw=>{const r=D.rounds.find(r=>r.league===id&&r.gw===gw);return [r?`<a class="good" href="${latestLink(r)}">GW${gw} →</a>`:'GW'+gw,...Object.keys(M).map(m=>{if(r)return stattext(rstats(r,m));const q=D.market_reports.find(q=>q.league===id&&q.gw===gw&&q.market===m&&!q.record_id);return q?stattext({h:q.hits,n:q.n,kind:'來源結算摘要'}):'—'}),r?badge(roundStatus(r).label,roundStatus(r).hasResults?'':'gray'):D.rank_summaries.some(s=>s.league===id&&s.gw===gw)?badge('R位摘要','gray'):badge('未收錄','gray')]}))}<p class="muted">未收錄／未結算不當0%；摘要與逐場計算有不同涵蓋範圍。</p></div>`}
function home(){return (window.latestRoundsView?'<div class="notice"><strong>12/23 五大聯賽最新預測（48場已封存）</strong> · <a href="#latest">查看最新賽果、研究版及順位勝率 →</a></div>':'')+heading('FIVE LEAGUES / RESEARCH WORKSPACE','每一輪，都有跡可循。','五大聯賽已接入 · 原始預測、盤前更新、賽果與檢討分層保存。')+`<div class="grid leaguegrid">${D.leagues.map(l=>{const rs=D.rounds.filter(r=>r.league===l.id),r=latest(l.id);return `<a class="leaguecard" href="#league/${l.id}"><div class="code">${l.id}</div><strong>${l.name} <span class="muted">↗</span></strong>${badge(rs.length+'輪逐場')}<div class="muted">最新 GW${r.gw} · ${esc(roundStatus(r).label)}</div>${packageCard(r.id)}</a>`}).join('')}</div><div class="panel"><div class="heading"><h2>五大聯賽累計表現</h2>${badge('已匯入範圍 · 跨歷代版本','gray')}</div>${table(['聯賽','1X2','大小2.5','單雙','最新一輪'],D.leagues.map(l=>[esc(l.name),...Object.keys(M).map(m=>stattext(stats(l.id,m))),`<a class="good" href="${latestLink(latest(l.id))}">GW${latest(l.id).gw} →</a>`]))}<p class="muted">只累計已匯入逐場與明示的輪次結算摘要；不等於所有歷史輪次，亦非單一模型勝率。原文更長期累計可在各聯賽頁獨立查閱。</p></div><div class="filters"><label for="homeleague">查看聯賽</label><select id="homeleague">${leagueOptions(homeLeague)}</select></div><div id="homebody"></div>`}
function homebody(){const id=homeLeague,r=latest(id);$('#homebody').innerHTML=MyParity.panel(personalContexts(),'我的單雙累計命中率')+(id==='BUNDESLIGA'?bundesDualOverview():'')+packageSummary(r.id)+(id==='EPL'?eplDualTrackView(true):'')+(id==='SERIEA'?serieaTripleOverview():'')+(id==='LALIGA'?laligaParityOverview():'')+cards(id)+`<div class="panel"><h2>${names[id]} · R1 / R2 / R3 已匯入累計</h2>${ranktable(id)}<p class="muted">原始版＋賽前R3補充為預設統計基準；更新版另比較，單輪不重複累加。候補R3不計。法甲R位為原文相對排名，非80%精選。</p></div>`+recent(id)+`<div class="heroaside"><h2>${names[id]}最新紀錄 · GW${r.gw}</h2><p>${esc(r.note)}</p><a href="${latestLink(r)}">查看最新版本 →</a></div>`+historical(id);bindPersonal()}
function league(id){const l=getLeague(id);if(!l)return empty();const rs=D.rounds.filter(r=>r.league===id&&!(id==='EPL'&&r.id.includes('R90-RECOVERY-SHADOW')));return heading(l.english,names[id]+' · 賽季檔案','2026–27 · 保存已收錄原始版本；新舊模型分欄、候補與正式R位分開。','<a class="button primary" href="'+latestLink(latest(id))+'">最新 GW'+latest(id).gw+' →</a>')+(id==='EPL'?eplDualTrackView(true):'')+(id==='SERIEA'?serieaTripleOverview():'')+(id==='LALIGA'?laligaParityOverview():'')+modelPerformanceLeaguePanel(id)+D.audit_notes.filter(n=>n.league===id&&!(n.message.includes('GW8無逐場Record')&&rs.some(r=>r.gw===8))).map(n=>`<div class="notice">${esc(n.message)} ${source(n.source)}</div>`).join('')+`<div class="filters"><label>賽季 <select id="seasonfilter"><option>2026-27</option></select></label><label>模型版本 <select id="modelfilter"><option value="">歷代紀錄（跨版本）</option>${[...new Set(rs.map(r=>r.model))].map(m=>`<option>${esc(m)}</option>`).join('')}</select></label><label>輪次 <select id="gwfilter"><option value="">全部輪次</option>${[...new Set([...rs.map(r=>r.gw),...D.rank_summaries.filter(s=>s.league===id).map(s=>s.gw),...D.market_reports.filter(s=>s.league===id).map(s=>s.gw)])].sort((a,b)=>a-b).map(g=>`<option>${g}</option>`).join('')}</select></label><label>狀態 <select id="statefilter"><option value="">全部狀態</option><option>OPEN</option><option>PRE-KICK</option><option>RESULT</option><option>REVIEW</option></select></label></div><div id="leaguebody"></div>`}
function leaguebody(id){const gw=$('#gwfilter').value,model=$('#modelfilter').value,st=$('#statefilter').value;let rs=D.rounds.filter(r=>r.league===id&&!(id==='EPL'&&r.research_only&&r.id.includes('R90-RECOVERY-SHADOW'))&&(!model||r.model===model)&&(!gw||r.gw===+gw)).sort((a,b)=>b.gw-a.gw);rs=rs.filter(r=>{const s=roundStatus(r);return !st||st==='OPEN'&&!s.hasResults||st==='RESULT'&&s.hasResults||st==='PRE-KICK'&&s.prekick||st==='REVIEW'&&s.review});let rows=rs.map(r=>{const s=roundStatus(r);return [`<a class="good" href="#round/${r.id}"><strong>GW${r.gw} →</strong></a><div class="tiny">${versions(r.id).length?'含獨立更新版':''}</div>`,esc(r.snapshot),`<span class="mini">${esc(r.model)}</span>`,badge(s.label,s.hasResults?'':'gray')+' '+(s.review?badge('REVIEW'):'')+' '+badge(s.prekick?'PRE-KICK':'PRE-KICK 缺','gray'),...Object.keys(M).map(m=>stattext(rstats(r,m))),[1,2,3].map(n=>`R${n} ${stattext(rstats(r,'parity',n))}`).join('<br>')]});if(!model&&(!st||st==='RESULT')){const known=new Set(D.rounds.filter(r=>r.league===id).map(r=>r.gw));const gs=[...new Set([...D.rank_summaries,...D.market_reports].filter(q=>q.league===id&&!known.has(q.gw)&&(!gw||q.gw===+gw)).map(q=>q.gw))].sort((a,b)=>b-a);for(const g of gs){const q=D.rank_summaries.find(q=>q.league===id&&q.gw===g);rows.push(['GW'+g,'僅來源摘要','逐場資料未收錄',badge('RESULT 摘要','gray'),...Object.keys(M).map(m=>{const a=D.market_reports.find(a=>a.league===id&&a.gw===g&&a.market===m);return a?stattext({h:a.hits,n:a.n}):'—'}),q?Object.entries(q.hits).map(([k,h])=>`R${k} ${h}/1`).join(' · ')+'<br>'+source(q.source):'—'])}}
$('#leaguebody').innerHTML=(id==='BUNDESLIGA'?bundesDualOverview():'')+(id==='SERIEA'?serieaTripleOverview():'')+cards(id,null,'base',model)+`<div class="panel"><h2>輪次封存</h2>${rows.length?table(['GW','版本','模型','狀態','1X2','大小','單雙','單雙R位'],rows):'<div class="empty">沒有符合條件的紀錄。缺失快照不會補造。</div>'}</div><div class="panel"><h2>已匯入 R1 / R2 / R3 累計</h2>${ranktable(id,model)}<p class="muted">此處依模型篩選；不隨輪次／狀態篩選改變累計。不同歷代模型合計只表示封存軌跡，不能當成單一模型能力。</p></div>`+historical(id)+recent(id)}
function raw(s){return `<details><summary>${esc(s.title)}　${source(s.source)}</summary><pre class="raw">${esc(s.text)}</pre></details>`}
function sourceSection(r){return D.source_sections.find(s=>s.source.version===r.version&&s.source.start_line<=r.start_line&&s.source.end_line>=r.start_line)}
function round(id,version='base'){if(id.includes('R90-RECOVERY-SHADOW')){const orig=eplOfficialRound(id);if(orig&&orig.id!==id)return packagePage(orig.id);}if(packageFor(id))return packagePage(id);const r=roundById.get(id);if(!r)return empty();const st=roundStatus(r),u=D.updates.find(u=>u.id===version&&u.record_id===id);return heading(`${r.league} / 2026–27 / MATCHWEEK ${r.gw}`,`${names[r.league]} 第 ${r.gw} 輪`,`${esc(r.model)}<br><span class="tiny">${esc(r.id)}</span>`,`<a class="button" href="#league/${r.league}">← 返回${names[r.league]}</a>`)+`<div class="notice">${esc(r.note)} ${source(r.source)}</div><div class="filters"><label for="versionfilter">預測版本</label><select id="versionfilter"><option value="base" ${version==='base'?'selected':''}>${r.coverage==='recovered'?'恢復版（XUAN更新後）':'原始版＋賽前R3補充'}</option>${versions(id).map(u=>`<option value="${u.id}" ${version===u.id?'selected':''}>${esc(u.label)}</option>`).join('')}</select>${u?badge(u.type,'amber'):badge(r.snapshot,'gray')}</div>${u?`<div class="notice">目前顯示 ${esc(u.label)}，原始預測未變更。${source(u.source)} ${esc(u.status||'')}</div>`:''}<div class="timeline"><span class="stage done">${r.coverage==='recovered'?'恢復紀錄':'OPEN'} · ${esc(r.snapshot)}</span><span class="stage ${st.prekick?'done':'missing'}">PRE-KICK · ${st.prekick?'已收錄':'缺失'}</span><span class="stage ${st.hasResults?'done':'missing'}">RESULT · ${st.hasResults?`${st.scored}/${st.total}筆比分${st.excluded?'，另'+st.excluded+'場排除':''}`:'待結算'}</span><span class="stage ${st.review?'done':'missing'}">REVIEW · ${st.review?'已追加':'未收錄'}</span></div>`+cards(r.league,r,version)+`<div class="panel"><h2>本版本三市場 R1 / R2 / R3</h2>${selectionTable(id,version)}</div>${marketHighOddsPanel(r,effective(id,version))}${marketOddsPanel(r,effective(id,version))}<div class="tabs" role="group" aria-label="詳情類別">${[['matches','比賽與命中'],['predictions','原始預測'],['updates','盤前更新／盤口'],['results','正式賽果'],['reviews','賽後檢討／修正']].map(([v,n],i)=>`<button data-tab="${v}" class="${i===0?'selected':''}">${n}</button>`).join('')}</div><div id="roundbody"></div>`}
function selectionTable(id,version){const ps=effective(id,version);return table(['市場','R1','R2','R3'],Object.entries(M).map(([m,label])=>[label,...[1,2,3].map(rank=>{const p=ps.find(p=>p.ranks[m]===rank);if(!p)return '未正式封存';const h=hit(p,m);return `<strong>${esc(p.fixture)}</strong><br>${esc(p.directions[m])} ${h===null?badge('待結算','gray'):badge(h?'命中':'未中',h?'':'amber')}`})]))}
function renderTextTable(text){const ls=text.split('\n');let out='',i=0;while(i<ls.length){if(ls[i].startsWith('|')){const rows=[];while(i<ls.length&&ls[i].startsWith('|')){const l=ls[i++];if(!/^\|[-: |]+\|$/.test(l))rows.push(l.trim().replace(/^\||\|$/g,'').split('|').map(x=>esc(x.replaceAll('**','').replaceAll('`','').trim())))}out+=table(rows[0]||[],rows.slice(1));}else{const chunk=[];while(i<ls.length&&!ls[i].startsWith('|'))chunk.push(ls[i++]);out+=`<pre class="raw textblock">${esc(chunk.join('\n'))}</pre>`}}return out}
function roundbody(id,version,tab='matches'){
 const r=roundById.get(id),ps=effective(id,version);let html='';
 if(tab==='matches')html=`<div class="filters"><input id="fixturefilter" aria-label="搜尋球隊" placeholder="搜尋球隊…"><label><input id="rankonly" type="checkbox" style="min-width:0"> 只看本版本 R1 / R2 / R3</label></div><div id="personal-round-summary">${MyParity.panel(personalContexts().filter(c=>c.record_id===id),'我的本輪單雙命中率')}</div><div id="matches"></div>`;
 if(tab==='predictions'){html=`<div class="notice">以下只讀原始預測層。後來R3補充與順位修正存於盤前更新，從不回寫此表。${source(r.source)}</div>`+table(['場次',...Object.values(M),'原始R位'],D.predictions.filter(p=>p.record_id===id).map(p=>[esc(p.fixture),...Object.keys(M).map(m=>esc(p.directions[m]||'未收錄原始方向')),esc(Object.entries(p.ranks).filter(x=>x[1]).map(([m,n])=>M[m]+' R'+n).join(' / '))]))+raw(sourceSection(r.source));}
 if(tab==='updates'){
  const us=D.updates.filter(u=>u.record_id===id);html=`<div class="notice">MID／MARKETUPDATE／二次審計不是 T-1h PRE-KICK。缺少同源快照時，不生成正式 OPEN→PRE-KICK 命中統計。</div>`;
  html+=us.map(u=>`<div class="panel"><h2>${esc(u.label||u.type)} · ${esc(u.recorded_at)}</h2>${source(u.source)}${u.selectable?`<p><a class="button" href="#round/${id}/${u.id}">切換至這個版本 →</a></p>`:''}${u.rank_additions?table(['賽前新增','市場','順位'],u.rank_additions.map(x=>[esc(ps.find(p=>p.match_id===x.match_id)?.fixture),M[x.market],'R'+x.rank])):''}${u.rank_overrides?table(['市場','原始版R1/R2/R3','更新版R1/R2/R3'],Object.keys(u.rank_overrides).map(m=>[M[m],[1,2,3].map(k=>effective(id).find(p=>p.ranks[m]===k)?.fixture||'未列').map(esc).join('<br>'),u.rank_overrides[m].map(mid=>esc(ps.find(p=>p.match_id===mid)?.fixture)).join('<br>')])):''}${u.text?renderTextTable(u.text):''}</div>`).join('');
  if(!us.length)html+='<div class="empty">沒有獨立盤前更新；原始Record的市場背景保留如下。</div>';
  html+=raw(sourceSection(r.source));
 }
 if(tab==='results')html=`<div class="panel">${table(['比賽','比分','1X2實際','大小實際','單雙實際','來源'],ps.map(p=>[esc(p.fixture),result(p)?.score?result(p).score.join(' – '):result(p)?.status==='ABANDONED'?'腰斬／排除':'未收錄',...Object.keys(M).map(m=>actual(p,m)||'—'),result(p)?source(result(p).source):'—']))}</div>`;
 if(tab==='reviews'){const vs=D.reviews.filter(v=>v.record_id===id);html=vs.map(v=>`<div class="panel"><h2>${esc(v.title||'賽後檢討與修正建議')}</h2>${badge(v.type==='PREMATCH_AUDIT'?'賽前審計，非賽後檢討':'追加紀錄 · 不回改預測','amber')} ${source(v.source)}${renderTextTable(v.text)}</div>`).join('')||'<div class="empty">未收錄獨立檢討。</div>';}
 $('#roundbody').innerHTML=html;
 if(tab==='matches'){matchtable(id,version);$('#fixturefilter').oninput=()=>matchtable(id,version);$('#rankonly').onchange=()=>matchtable(id,version)}
}
function matchtable(id,version){let ps=effective(id,version);const q=$('#fixturefilter').value.trim();if(q)ps=ps.filter(p=>p.fixture.includes(q)||(window.FOOTBALL_ZH_TW?.translate(p.fixture)||'').includes(q));if($('#rankonly').checked)ps=ps.filter(p=>Object.values(p.ranks).some(Boolean));const r=roundById.get(id),headers=['比賽','最終比分',...Object.values(M),'賠率／盤口','我的單雙'];$('#matches').innerHTML=`<div class="panel">${ps.length?table(headers,ps.map(p=>{const row=[`<div class="match"><strong>${esc(p.fixture)}</strong><div class="tiny muted">${p.match_id}</div></div>`,`<span class="score">${result(p)?.score?result(p).score.join(' – '):result(p)?.status==='ABANDONED'?'腰斬':'—'}</span>`,...Object.keys(M).map(m=>{const v=hit(p,m),reported=D.reported_predictions.find(x=>x.match_id===p.match_id&&x.record_id===id)?.directions[m];return `<div class="resultcell">${esc(p.directions[m]||'未收錄原始方向')}${p.ranks[m]?`<span class="ranktag">R${p.ranks[m]}</span>`:''}<span class="outcome ${v===true?'good':v===false?'bad':'muted'}">${v===null?result(p)?.status==='ABANDONED'?'排除統計':'— 無逐筆結算':`${v?'✓ 命中':'× 未中'} · 實際 ${actual(p,m)}`}</span>${!p.directions[m]&&reported?`<span class="outcome ambertext">結算追述：${esc(reported)}<br>另存，未倒填預測</span>`:''}${p.market_status?.[m]?`<span class="outcome muted">${esc(p.market_status[m])}</span>`:''}</div>`})];row.push(marketOddsCell(r,p));row.push(MyParity.cell(personalContext(r,p)));return row})):'<div class="empty">沒有符合的場次。</div>'}<p class="muted">缺原始預測或賠率的欄位不反推；歷史未保存的賠率一律標 MISSING。</p></div>`;bindPersonal();}
// EPL parity dual-track view: accepts only frozen Shadow records; never mixes Shadow with Official.
// EPL Official and R90 Recovery Shadow remain separate frozen records; display them side-by-side.
function eplOfficialRound(id){
 const r=roundById.get(id);
 if(r?.league==='EPL'&&r.research_only&&id.includes('R90-RECOVERY-SHADOW')){
  const rec=(window.EPL_PARITY_DUAL?.shadow_records||[]).find(x=>x.record_id===id);
  return rec?roundById.get(rec.official_record_id)||r:r;
 }
 return r;
}
function eplShadowRecord(r){
 if(!r||r.league!=='EPL'||r.research_only)return null;
 const cfg=window.EPL_PARITY_DUAL;
 if(cfg?.policy_id!=='EPL-PARITY-2TRACK-20261109'||r.gw<cfg.effective_from_gw)return null;
 const sh=(cfg.shadow_records||[]).find(x=>x.official_record_id===r.id&&x.gw===r.gw&&x.season===r.season);
 if(!sh||!['PREMATCH_FROZEN','SETTLED','SETTLEMENT_INCOMPLETE'].includes(sh.status))return null;
 if(!sh.prediction_cutoff_utc||!sh.first_kickoff_utc||!sh.model_artifact_sha256||!sh.seal_sha256)return null;
 const cutoff=Date.parse(sh.prediction_cutoff_utc),kickoff=Date.parse(sh.first_kickoff_utc);
 if(!Number.isFinite(cutoff)||!Number.isFinite(kickoff)||cutoff>=kickoff)return null;
 const pack=packageFor(r.id),ids=new Set((pack?.fixtures||[]).map(f=>f.match_id));
 if(ids.size!==10||!Array.isArray(sh.predictions)||sh.predictions.length!==10)return null;
 if(new Set(sh.predictions.map(x=>x.match_id)).size!==10||sh.predictions.some(x=>!ids.has(x.match_id)||!['單','雙'].includes(x.direction)))return null;
 if(![1,2,3].every(k=>sh.predictions.filter(x=>x.rank===k).length===1))return null;
 return sh;
}
function eplOfficialRank(p,f){
 const rank=(p?.ranked_picks?.parity||[]).find(x=>x.match_id===f.match_id||(x.home===f.home&&x.away===f.away)||x.match===[f.home,f.away].join(' vs '))?.rank;
 if(typeof rank==='number')return rank;
 const n=Number(String(rank||'').replace(/^R/i,''));return n>=1&&n<=3?n:null;
}
function eplParityPickCell(direction,rank,actualValue,kind){
 if(!['單','雙'].includes(direction))return '<span class="odds-missing">NOT_RUN / MISSING</span>';
 const resultText=actualValue===null?'<span class="outcome muted">待結算</span>':('<span class="outcome '+(direction===actualValue?'good':'bad')+'">'+(direction===actualValue?'✓ 命中':'× 未中')+'</span>');
 return '<div class="resultcell"><strong>'+esc(direction)+'</strong>'+(rank?'<span class="ranktag">R'+rank+'</span>':'')+resultText+(kind==='shadow'?'<span class="outcome muted">Research／不計 Official</span>':'')+'</div>';
}
function eplParityComparisonCells(r,f){
 const p=packageFor(r.id),shadow=eplShadowRecord(r),sp=shadow?.predictions.find(x=>x.match_id===f.match_id);
 const op=D.predictions.find(x=>x.record_id===r.id&&x.match_id===f.match_id);
 const actualValue=op?actual(op,'parity'):null;
 const rankA=eplOfficialRank(p,f);
 const a=eplParityPickCell(f.parity||op?.directions?.parity,rankA,actualValue,'official');
 const b=sp?eplParityPickCell(sp.direction,sp.rank,actualValue,'shadow')+(sp.direction!==(f.parity||op?.directions?.parity)?'<span class="epl-parity-diff">A/B 方向不同</span>':''):'<span class="odds-missing">NOT_RUN / 未驗證封存</span>';
 return {a,b,actual:actualValue||'待結算',rankA,rankB:sp?.rank||null,directionA:f.parity||op?.directions?.parity,directionB:sp?.direction||null};
}
function eplParityOneTable(r,withLink=false){
 const p=packageFor(r.id),fs=p?.fixtures||[];
 const shadow=eplShadowRecord(r);
 const nDifferent=shadow?fs.filter(f=>{const p=shadow.predictions.find(x=>x.match_id===f.match_id);return p&&p.direction!==f.parity}).length:0;
 if(!fs.length)return '<div class="empty">本輪缺少已封存的逐場資料。</div>';
 const rows=fs.map(f=>{
  const c=eplParityComparisonCells(r,f);
  return [esc([f.home,f.away].join(' vs ')),c.a,c.b,esc(c.actual)];
 });
 return '<div class="panel"><div class="heading"><div><h2>GW'+r.gw+' 英超單雙｜兩版合併比較</h2><p class="sub">每場只列一次：A Official 與 B R90 Recovery Shadow 並排，R1／R2／R3 各自標示</p></div>'+(withLink?'<a class="button" href="#round/'+esc(r.id)+'">查看完整輪次、1X2、大小與賠率 →</a>':'')+'</div>'
  +table(['比賽','A · Official 正式版','B · Recovery Shadow','實際單雙'],rows)
  +(shadow?'<p class="muted"><strong>本輪兩版方向不同：'+nDifferent+' 場</strong>；上表已直接標示。</p>':'')+'<p class="muted">B 版：'+(shadow?'賽前獨立凍結，Research／非高信心投注精選':'NOT_RUN 或原始賽前封存尚未通過驗證')+'。兩版命中率分開結算；不改動原始 Record。</p></div>';
}
function eplParityRankResults(r,which){
 const p=packageFor(r.id),s=eplShadowRecord(r),ps=D.predictions.filter(x=>x.record_id===r.id);
 let out=[];
 for(const f of p?.fixtures||[]){
  const sp=s?.predictions.find(z=>z.match_id===f.match_id),op=ps.find(z=>z.match_id===f.match_id);
  const entry=which==='shadow'?{dir:sp?.direction,rank:sp?.rank}: {dir:f.parity||op?.directions?.parity,rank:eplOfficialRank(p,f)};
  const a=op?actual(op,'parity'):null;
  if(['單','雙'].includes(entry.dir))out.push({...entry,actual:a});
 }
 return out;
}
function eplParityStatsText(r,which){
 const xs=eplParityRankResults(r,which);
 const format=(ranks)=>{
  const matches=xs.filter(x=>(ranks===null||ranks.includes(x.rank))&&['單','雙'].includes(x.actual));
  const h=matches.filter(x=>x.dir===x.actual).length;
  return matches.length?((100*h/matches.length).toFixed(1)+'% ('+h+'/'+matches.length+')'):'— 待結算';
 };
 return '全輪 '+format(null)+' · R1 '+format([1])+' · R2 '+format([2])+' · R3 '+format([3])+' · R1+R2 '+format([1,2]);
}
function eplDualTrackView(compact=false){
 const cfg=window.EPL_PARITY_DUAL;
 if(cfg?.policy_id!=='EPL-PARITY-2TRACK-20261109')return '<div class="notice">英超單雙雙軌設定尚未載入；不代填 Shadow。</div>';
 const officialRounds=D.rounds.filter(r=>r.league==='EPL'&&!r.research_only&&r.gw>=cfg.effective_from_gw).sort((a,b)=>b.gw-a.gw);
 const latestR=officialRounds[0];
 if(!latestR)return '<div class="notice">英超尚無 GW'+cfg.effective_from_gw+' 起的雙軌輪次；歷史 Official 保留。</div>';
 const shadow=eplShadowRecord(latestR);
 const desc='<p class="muted">A · Official：'+esc(eplParityStatsText(latestR,'official'))+'<br>B · Recovery Shadow：'+(shadow?esc(eplParityStatsText(latestR,'shadow')):'NOT_RUN · 無有效凍結資料')+'</p>';
 if(compact)return '<div class="panel"><h2>英超 GW'+latestR.gw+'｜單雙雙版本同表</h2>'+desc+'<a class="button" href="#eplparity">開啟兩版逐場比較 →</a></div>';
 const links=officialRounds.map(r=>'<a class="button" href="#round/'+esc(r.id)+'">GW'+r.gw+' 完整預測</a>').join(' ');
 return eplParityOneTable(latestR,true)+'<div class="panel"><h3>兩版獨立命中率</h3>'+desc+'<p class="muted">GW11 起的每輪原始凍結不覆寫；賽前比較不等於正式勝率。</p>'+links+'</div>';
}
function eplParityDualPage(){const r=window.NEXT_ROUND_DATA?.filter(x=>x.league==='EPL').sort((a,b)=>b.gw-a.gw)[0];return (r&&window.latestRoundView?window.latestRoundView(r.record_id):heading('EPL PARITY / COMBINED','英超單雙 · 雙版本同表','每場一列：Official 與 Recovery Shadow 並排；原始模型與命中率仍獨立。'))+eplDualTrackView(false)}

// LaLiga A/B parity: research only, separate frozen identities and historical sample boundaries.
/* 西甲 A/B/C 三線研究：只讀賽前封存 Record＋獨立賽果 ledger。 */
function laligaParityTripleData(){
 const cfg=window.LALIGA_PARITY_DUAL;
 if(!cfg?.GW13?.fixtures||cfg.GW13.fixtures.length!==10)return null;
 const ids={A:cfg.A_id,B:cfg.B_id,C:'LALIGA-2026-27-GW13-20261116-V2-RESEARCH-REBUILT-V1'};
 const norm=s=>String(s||'').replace(/\s+/g,'').toLowerCase();
 const maps={};
 for(const [key,id] of Object.entries(ids)){
  if(!packageFor(id))return null;
  const ps=D.predictions.filter(x=>x.record_id===id);
  const byFixture=new Map();
  for(const p of ps)if(!byFixture.has(norm(p.fixture)))byFixture.set(norm(p.fixture),p);
  if(byFixture.size!==10)return null;
  maps[key]=byFixture;
 }
 const rows=cfg.GW13.fixtures.map(f=>{
  const fixture=f.home+' vs '+f.away, key=norm(fixture);
  const predictions=Object.fromEntries(['A','B','C'].map(k=>[k,maps[k].get(key)]));
  const sc=predictions.A?result(predictions.A)?.score:null;
  const score=Array.isArray(sc)&&sc.length===2&&sc.every(v=>Number.isInteger(v)&&v>=0)?sc:null;
  const actualParity=score?(score[0]+score[1])%2?'單':'雙':null;
  const tracks={};
  for(const k of ['A','B','C']){
   const p=predictions[k],pick=p?.directions?.parity||null,rank=p?.ranks?.parity||null;
   tracks[k]={pick,rank,hit:actualParity!==null&&pick?pick===actualParity:null};
  }
  return {fixture,home:f.home,away:f.away,kickoff_taipei:f.kickoff_taipei,
   score,actualParity,tracks,b_probability:f.B_p_odd,b_gate:!!f.B_strict_gate,
   disagreement:new Set(['A','B','C'].map(k=>tracks[k].pick)).size>1};
 });
 if(rows.some(x=>Object.values(x.tracks).some(t=>!['單','雙'].includes(t.pick))))return null;
 const gw14=window.NEXT_ROUND_DATA?.find(x=>x.league==='LALIGA'&&x.gw===14&&x.record_id==='LALIGA-2026-27-GW14-20261125-RESEARCH-A-B-REBUILT')||null;
 const all=rows.map(x=>({score:x.score,actualParity:x.actualParity,tracks:x.tracks}));
 // Count only complete append-only settled rounds, not immutable prematch status.
 const settledRounds=[13];
 for(const gw of [14,15]){
  const round=window.NEXT_ROUND_DATA?.find(x=>x.league==='LALIGA'&&x.gw===gw);
  const q=window.ROUND_SYNC_20261203?.settlement?.rounds?.find(x=>x.parent_record_id===round?.record_id&&x.status==='SETTLEMENT_COMPLETE');
  if(!round||!q||round.rows.length!==10)continue;
  const byId=new Map(q.fixtures.map(x=>[x.match_id,x.score]));
  const pending=round.rows.map(f=>{
   const sc=byId.get(f.match_id),score=Array.isArray(sc)&&sc.length===2&&sc.every(v=>Number.isInteger(v)&&v>=0)?sc:null;
   const actualParity=score?(score[0]+score[1])%2?'單':'雙':null;
   const keys={A:'A · 定性延續',B:'B · EXTENDED',C:'REBUILT V1'};
   const tracks=Object.fromEntries(Object.entries(keys).map(([k,v])=>{const t=f.tracks?.[v]||{};return [k,{pick:t.pick||null,rank:t.rank||null,hit:actualParity===null?null:t.pick===actualParity}]}));
   return {score,actualParity,tracks};
  });
  if(pending.length===10&&pending.every(x=>x.score&&Object.values(x.tracks).every(t=>['單','雙'].includes(t.pick)))){all.push(...pending);settledRounds.push(gw);}
 }
 return {cfg,ids,rows,gw14,all,settledRounds,settled:rows.every(x=>!!x.score)};
}
function laligaParityStat(d,k,rank=null){
 let h=0,n=0;
 for(const row of d.all){
  const t=row.tracks[k];
  if(!row.score||!t?.pick||(rank!==null&&Number(t.rank)!==rank))continue;
  h+=Number(t.hit===true);n++;
 }
 return {h,n};
}
function laligaParityRate(stat){
 return stat.n?'<strong>'+stat.h+'/'+stat.n+'</strong>（'+(100*stat.h/stat.n).toFixed(1)+'%）':'<span class="muted">尚未結算</span>';
}
/* LaLiga GW13: one ledger-derived row per original Research method; never count
   the same physical fixture twice inside a model, and never merge Official. */
function laligaGw13PerformancePanel(){
 const definitions=[
  {label:'A · V2 人工延續',id:'LALIGA-2026-27-GW13-20261116-V2-RESEARCH-CONTINUITY-A',type:'Research'},
  {label:'B · 固定 EXTENDED',id:'LALIGA-2026-27-GW13-20261117-EXTENDED-FROZEN-PROXY-RESEARCH',type:'Research'},
  {label:'C · REBUILT V1',id:'LALIGA-2026-27-GW13-20261116-V2-RESEARCH-REBUILT-V1',type:'Research'},
  {label:'MARKETPROXY · 早期基準',id:'LALIGA-2026-27-GW13-20261109-RESEARCH-MARKETPROXY',type:'Research 基準（不併入 A/B/C）'}
 ];
 const resultRows=definitions.map(d=>{
  const items=D.predictions.filter(x=>x.record_id===d.id);
  const unique=new Map();
  for(const p of items)if(p.match_id&&!unique.has(p.match_id))unique.set(p.match_id,p);
  const stats={overall:{h:0,n:0},R1:{h:0,n:0},R2:{h:0,n:0},R3:{h:0,n:0}};
  let settled=0;
  for(const p of unique.values()){
   const score=result(p)?.score;
   if(!Array.isArray(score)||score.length!==2||!score.every(v=>Number.isInteger(v)&&v>=0))continue;
   settled++;
   const pick=p.directions?.parity;
   if(pick!=='單'&&pick!=='雙')continue;
   const hit=pick===((score[0]+score[1])%2?'單':'雙');
   stats.overall.n++;stats.overall.h+=Number(hit);
   const rank=Number(p.ranks?.parity);
   if(rank>=1&&rank<=3){
    const k='R'+rank;
    stats[k].n++;stats[k].h+=Number(hit);
   }
  }
  const fmt=o=>o.n?'<strong>'+o.h+'/'+o.n+'</strong>（'+(100*o.h/o.n).toFixed(1)+'%）':'<span class="muted">PASS / 未結算</span>';
  const top2={h:stats.R1.h+stats.R2.h,n:stats.R1.n+stats.R2.n};
  const top3={h:top2.h+stats.R3.h,n:top2.n+stats.R3.n};
  return ['<strong>'+esc(d.label)+'</strong><span class="outcome muted">'+esc(d.type)+'</span>',
   settled+'/10',fmt(stats.overall),fmt(stats.R1),fmt(stats.R2),fmt(stats.R3),fmt(top2),fmt(top3)];
 });
 return '<div class="panel"><h2>西甲 GW13｜全部單雙研究方法勝率（分別結算）</h2>'
  +'<p class="muted">每個模型各有10場，不合併成20／30／40場。逐場依原封存 Record ID＋Match ID 找比分；不修改賽前預測。下表為GW13單輪統計，非跨季長期85%金選績效。</p>'
  +table(['版本／身分','比分完成','整輪單雙','R1','R2','R3','R1＋R2','R1～R3'],resultRows)
  +'<p class="muted">A、B、C 與 MARKETPROXY 均為 Research，不計 Official；MARKETPROXY 是早期基準。R 位只計原封存順位，PASS 不計。B 的1X2與大小2.5原本未預測，不能補算。</p>'
  +'<p><a href="#laligaparity">查看西甲 A／B／C 完整逐場對照 →</a></p></div>';
}
function laligaParityStatsTable(d){
 const keys=['A','B','C'];
 const metric=(name,rank)=>[name,...keys.map(k=>laligaParityRate(laligaParityStat(d,k,rank)))];
 const combined=(name,limit)=>[name,...keys.map(k=>{
  let h=0,n=0;
  for(let r=1;r<=limit;r++){const v=laligaParityStat(d,k,r);h+=v.h;n+=v.n;}
  return laligaParityRate({h,n});
 })];
 return '<div class="panel"><h2>三模型單雙勝率與 R1／R2／R3 前推累計</h2>'
  +'<p class="muted">同一場對各模型各計一次；只計已完整核實結算的前推輪次。目前完整結算 GW'+esc(d.settledRounds.join('、GW'))+'；尚未結算輪次不計。三線全部 Research，不納入 Official。</p>'
  +table(['指標','A · V2 延續','B · EXTENDED','C · REBUILT V1'],
   [metric('全輪單雙',null),metric('單雙 R1',1),metric('單雙 R2',2),metric('單雙 R3',3),combined('R1＋R2 累計',2),combined('R1＋R2＋R3 累計',3)])
  +'</div>';
}
function laligaParityCell(t,actualParity,bGate=false){
 if(!t?.pick)return '<span class="muted">MISSING</span>';
 const known=actualParity==='單'||actualParity==='雙';
 const correct=known&&t.pick===actualParity;
 return '<div class="resultcell"><strong>'+esc(t.pick)+'</strong>'
  +(t.rank?'<span class="ranktag">R'+esc(t.rank)+'</span>':'')
  +(bGate?'<span class="badge">嚴格研究 gate 通過</span>':'')
  +'<span class="outcome '+(known?(correct?'good':'bad'):'muted')+'">'
  +(known?(correct?'✓ 命中':'× 未中'):'賽前封存 · 待結算')+'</span></div>';
}
function laligaParityComparisonRows(d){
 return d.rows.map(row=>[
  '<span class="tiny">'+esc((row.kickoff_taipei||'').slice(5))+'</span>',
  '<strong>'+esc(row.fixture)+'</strong>',
  laligaParityCell(row.tracks.A,row.actualParity),
  laligaParityCell(row.tracks.B,row.actualParity,row.b_gate),
  laligaParityCell(row.tracks.C,row.actualParity),
  row.disagreement?'<span class="outcome ambertext">方向不一致</span>':'<span class="outcome muted">三線同向</span>',
  row.score?'<strong>'+esc(row.score.join('–'))+'</strong><span class="outcome">實際 '+esc(row.actualParity)+'</span>':'<span class="muted">待結算</span>'
 ]);
}
/* LaLiga GW13 source-accurate parity shown in every archive round table. */
function laligaGw13FourTrackCells(f,d){
 const key=s=>String(s||'').replace(/\s+/g,'').toLowerCase();
 const fixture=f.fixture||f.home+' vs '+f.away;
 const row=d?.rows?.find(x=>key(x.fixture)===key(fixture));
 const baseId='LALIGA-2026-27-GW13-20261109-RESEARCH-MARKETPROXY';
 const base=D.predictions.find(x=>x.record_id===baseId&&key(x.fixture)===key(fixture));
 if(!row)return Array(4).fill('<span class="muted">封存紀錄對應缺失</span>').concat(['<span class="muted">比分待核對</span>']);
 const actual=row.actualParity;
 const basePick={pick:base?.directions?.parity||null,rank:base?.ranks?.parity||null};
 const resultCell=row.score?'<div class="resultcell"><strong>'+esc(row.score.join('–'))+'</strong><span class="outcome">實際單雙：'+esc(actual)+'</span></div>':'<span class="muted">待結算／比分缺失</span>';
 return [laligaParityCell(row.tracks.A,actual),laligaParityCell(row.tracks.B,actual,row.b_gate),
  laligaParityCell(row.tracks.C,actual),laligaParityCell(basePick,actual),resultCell];
}
function laligaParityGw14Rows(d){
 if(!d.gw14||!Array.isArray(d.gw14.rows))return [];
 const keys={A:'A · 定性延續',B:'B · EXTENDED',C:'REBUILT V1'};
 return d.gw14.rows.map(f=>[
  '<span class="tiny">'+esc((f.kickoff_taipei||'').slice(5))+'</span>',
  '<strong>'+esc(f.fixture)+'</strong>',
  ...['A','B','C'].map(k=>{
   const p=f.tracks?.[keys[k]]||{};
   return laligaParityCell({pick:p.pick,rank:p.rank},null);
  }),
  '<span class="muted">未結算，不計命中率</span>'
 ]);
}
function laligaParityOverview(){
 const d=laligaParityTripleData();if(!d)return '';
 const keys=['A','B','C'];
 const s=keys.map(k=>k+'：'+laligaParityStat(d,k).h+'/'+laligaParityStat(d,k).n).join('　｜　');
 return '<div class="panel"><div class="heading"><div><h2>西甲單雙 A／B／C 三模型｜GW13–15 已結算</h2>'
  +'<p class="sub">原版 V2 定性延續 · EXTENDED 六季固定 · REBUILT V1；各線獨立 R1／R2／R3，不混入 Official。</p></div>'
  +'<a class="button primary" href="#laligaparity">查看 GW16 賽前、研究線與三模型勝率 →</a></div>'
  +table(['台灣時間','比賽','A · V2','B · EXTENDED','C · REBUILT','分歧','GW13 賽果'],laligaParityComparisonRows(d))
  +'<p class="muted"><strong>GW13–15 累計單雙：</strong>'+esc(s)+'。GW16 已封存、尚未結算，詳細資料請進入三模型比較頁。</p></div>';
}
function laligaParityDualPage(){
 const d=laligaParityTripleData();
 if(!d)return heading('LALIGA / PARITY','西甲單雙 A／B／C','資料缺失：三條模型的已封存 GW13 Record 必須完整');
 const h=d.cfg.historical;
 const rate=(hits,n)=>n?'<strong>'+hits+'/'+n+'（'+(100*hits/n).toFixed(1)+'%）</strong>':'N/A';
 const histRows=[
  ['GW9–12 · 原先研究方向',rate(h.gw09_12.A.hits,h.gw09_12.A.n),rate(h.gw09_12.B.hits,h.gw09_12.B.n),'未有同口徑紀錄'],
  ['GW9–12 · 研究 R1＋R2',rate(h.gw09_12.A.r1r2_hits,h.gw09_12.A.r1r2_n),rate(h.gw09_12.B.r1r2_hits,h.gw09_12.B.r1r2_n),'未有同口徑紀錄'],
  ['GW1–12 · 六季模型回溯留出','未有同口徑紀錄',rate(h.gw01_12.B.hits,h.gw01_12.B.n),'未有同口徑紀錄']
 ];
 const rankRows=[1,2,3].map(n=>['R'+n,...['A','B','C'].map(k=>{
  const row=d.rows.find(x=>Number(x.tracks[k].rank)===n);
  return row?'<strong>'+esc(row.fixture)+'</strong> · '+esc(row.tracks[k].pick)
   +(row.actualParity!==null?' '+(row.tracks[k].hit?'✓':'×'):' · 待結算'):'PASS／未選';
 })]);
 const recent=window.NEXT_ROUND_DATA?.filter(r=>r.league==="LALIGA").sort((a,b)=>b.gw-a.gw)[0];
 const top=recent&&window.latestRoundView?window.latestRoundView(recent.record_id):"";
 return heading('LALIGA / PARITY A+B+C','西甲單雙 · A／B／C 三模型對照','2026–27 · 全場單雙方向、R1／R2／R3、逐場比分、整輪與前推累計勝率分開核算。')
  +'<div class="notice"><strong>A：</strong>V2 定性延續，非原版 Exact 自動重播。<strong>B：</strong>六季固定 EXTENDED，使用代理盤口。<strong>C：</strong>V2 REBUILT V1，獨立凍結重建方法。三條都是 Research，正式高信心依封存規則 PASS／NOT_RUN。沒有擅自改模型或預測。</div>'
  +laligaParityStatsTable(d)
  +top
  +laligaGw13PerformancePanel()
  +'<div class="panel"><h2>GW13｜三條模型逐場賽後對答案（各 10 場）</h2>'
  +table(['台灣時間','比賽','A · V2','B · EXTENDED','C · REBUILT','分歧','正式比分'],laligaParityComparisonRows(d))
  +'<p class="muted">GW13 A、B、C 各自封存研究模型；同一場比分只做一次賽後事實核對，不以版本數充當比賽場數。</p></div>'
  +'<div class="panel"><h2>GW13｜三線各自 R1／R2／R3</h2>'
  +table(['研究順位','A · V2 定性延續','B · EXTENDED','C · REBUILT V1'],rankRows)
  +'<p class="muted">僅研究相對順位；B 在 GW13 只有皇馬 R1 通過嚴格信心門檻。研究排名不等於正式投注 R 位。</p></div>'
  +'<div class="panel"><h2>歷史對照（不能併入前推累計）</h2>'
  +table(['樣本期間','A · 既有研究','B · 回溯留出','C · REBUILT'],histRows)
  +'<p class="muted">GW9–12 A 為當時研究方向，與 GW13 A 不屬完全相同的可自動重播程式；B GW1–12 為回溯留出，不是當時真正逐輪賽前發布。這些數字與上方 GW13–15 前推累計完全分開。</p></div>'
  +'<div class="panel"><h2>賽前封存資料與模型身分</h2>'
  +'<a class="button" href="#round/'+esc(d.ids.A)+'">A 賽前封存及 1X2／大小 →</a> '
  +'<a class="button" href="#round/'+esc(d.ids.B)+'">B 固定 EXTENDED →</a> '
  +'<a class="button" href="#round/'+esc(d.ids.C)+'">C REBUILT V1 →</a> '
  +'<a class="button" href="#modelperf">五大聯賽模型勝率總表 →</a>'
  +'<p class="muted">B 只產生單雙方向，1X2 與大小2.5 為 NOT_RUN；保留所有原始賽前 Record，Bet365 PRE-KICK 缺失時不倒填。</p></div>';
}
function research(){return heading('PARITY RESEARCH LAB','單雙研究室','五大聯賽分開查看 · 來源封存摘要，非本次重新回測。')+`<div class="notice">英超單雙自 GW11 起分 Official 與 R90 Recovery Shadow，<a href="#eplparity">查看雙版本</a>；兩版命中率嚴格分開。</div><div class="notice">英超Exact與四聯賽Common Proxy分開。其他聯賽未有Exact資料時明示缺口，不能以Proxy冒充。</div><div class="filters"><label>聯賽 <select id="researchleague">${leagueOptions('EPL')}</select></label><label>模型 <select id="researchmodel"><option value="">全部模型</option></select></label><label>賽季 <select id="researchseason"><option value="">全部賽季</option></select></label></div><div id="researchtable"></div>`}
function researchFilters(){const id=$('#researchleague').value,rows=D.research.filter(r=>(r.league||'EPL')===id);$('#researchmodel').innerHTML='<option value="">全部模型</option>'+[...new Set(rows.map(r=>r.model))].map(m=>`<option>${esc(m)}</option>`).join('');$('#researchseason').innerHTML='<option value="">全部賽季</option>'+[...new Set(rows.map(r=>r.season))].sort().map(s=>`<option>${esc(s)}</option>`).join('');researchtable()}
function researchtable(){const id=$('#researchleague').value,m=$('#researchmodel').value,s=$('#researchseason').value;const rows=D.research.filter(r=>(r.league||'EPL')===id&&(!m||r.model===m)&&(!s||r.season===s));$('#researchtable').innerHTML=(id==='EPL'?'<div class="notice"><strong>R90 V1 第三階段來源稽核｜Research only</strong> · 檢查 21 份 ZIP（19 份不同封存），未找到原始英超方向及 Q 模型權重；251 欄 Exact 矩陣只存 152 筆舊 R1 身份，其他候選缺原始 Q。原 R90 未能精確重跑；不更動 Official。<a href="https://github.com/superjo3/football-prediction-dashboard/blob/main/research/R90_V1_Stage3_Recovery_Report_20261109.md" target="_blank" rel="noopener noreferrer">查看來源稽核</a></div>':'')+(id==='EPL'?'<div class="notice"><strong>舊 R90 V1：歷史輸出找回，模型權重尚缺</strong> · 復原 2022–25 共 114 輪、228 筆 R1/R2；R1 84/114（73.7%）、R2 68/114（59.6%），2024–25 R1＋R2 55/76（72.4%）。原 R1 與另一封存 114/114 場核對一致；新版模仿選場未達 Exact，缺原始方向權重與 Q 係數。同輪時間戳尚待驗證，Official 不變。<a href="https://github.com/superjo3/football-prediction-dashboard/blob/main/research/R90_V1_Recovery_Research_Report_20261109.md" target="_blank" rel="noopener noreferrer">查看恢復稽核</a></div>':'')+(id==='EPL'?'<div class="notice"><strong>V14 方向重建｜Research、未升級</strong> · 11 季 4,180 場；2025–26 同場全輪 V13 183/380（48.2%），V14 驗證期選出方法 177/380（46.6%），R1＋R2 34/76 vs 38/76（不同選場）。其餘候選最佳 41/76，但沒有統計顯著改善。此季已被先前研究看過，不是新盲測；Official 不變。<a href="https://github.com/superjo3/football-prediction-dashboard/blob/main/research/EPL_Parity_V14_Distribution_Report_20261109.md" target="_blank" rel="noopener noreferrer">V14 完整報告</a></div>':'')+(id==='EPL'?'<div class="notice"><strong>V12 vs V13 同場檢驗｜未升級</strong> · 2025–26 相同 76 場：V12 37/76（48.7%）、V13 39/76（51.3%）；嚴格時間 62 場：27/62 vs 28/62。差異不顯著。V13 R1＋R2 34/76（44.7%），信心排名缺乏辨識力。<a href="https://github.com/superjo3/football-prediction-dashboard/blob/main/research/EPL_Parity_V12_V13_Paired_Report_20261109.md" target="_blank" rel="noopener noreferrer">完整同場研究報告</a>（Research，非 Official）</div>':'')+(id==='EPL'?'<div class="notice"><strong>V13 完整歷史研究 · 不升級</strong>｜11 季 4,180 場；2025–26 保留季全輪 183/380（48.2%），R1＋R2 34/76（44.7%）。勝出研究模型未超越基準；Official 不變。<a href="https://github.com/superjo3/football-prediction-dashboard/blob/main/research/EPL_Parity_V13_FullHistory_Report_20261109.md" target="_blank" rel="noopener noreferrer">查看 V13 稽核報告</a></div>':'')+(id!=='EPL'?`<div class="notice">${names[id]} XUAN-R1 Exact：N/A，缺完整73欄；以下為Common Proxy／Native。CONFIRM、AGAINST與PASS只列合併期間，不補造分季。</div>`:'')+`<div class="panel">${rows.length?table(['模型','賽季','樣本','命中率','用途／限制','來源'],rows.map(r=>[esc(r.model),esc(r.season),r.n,stattext({h:r.hits,n:r.n}),esc(r.scope),source(r.source)])):'<div class="empty">沒有此條件的封存統計。</div>'}</div>`+(id==='EPL'?'<div class="notice">CONFIRM／AGAINST／無訊號分組共74筆，與76筆總樣本有2筆未說明的缺口；不自行補造分類。PASS漂亮數字屬探索性，不等同正式前推能力。</div>':'')+D.source_sections.filter(x=>x.source.version===56&&(id==='EPL'?x.title.includes('EPL 單雙玄學'):x.title.startsWith('Research Result｜CROSS-LEAGUE'))).map(raw).join('')}
function cross(){return heading('CROSS-LEAGUE-PARITY-XUAN-V1','跨聯賽，經得起驗證嗎？','固定方向，只比較選場。Exact與Proxy分開，原有正式模型保持獨立。')+`<div class="notice"><strong>跨聯賽泛化：未通過升級。</strong> 四聯賽Exact尚未驗證；Proxy總淨增益 −2，不足以升級。</div><div class="grid kpis"><div class="card"><div class="muted">英超 Exact · 兩季</div><div class="metric">+2 <small>淨增益</small></div><div class="muted">52/76 → 54/76</div></div><div class="card"><div class="muted">四聯賽 Common Proxy</div><div class="metric">−2 <small>淨增益</small></div><div class="muted">205/394 → 203/394</div></div><div class="card"><div class="muted">跨聯賽 Exact 狀態</div><div class="metric" style="font-size:25px">尚未驗證</div><div class="muted">缺完整73個底層欄位</div></div></div><div class="panel">${table(['聯賽／期間','研究線','BASE','XUAN','改場','救回','害掉','淨增益'],D.cross_league.map(r=>[names[r.league]+`<div class="tiny muted">${esc(r.seasons)}</div>`,badge(r.line,r.line==='Exact'?'':'amber'),stattext({h:r.base[0],n:r.base[1]}),stattext({h:r.xuan[0],n:r.xuan[1]}),r.changed,r.rescued,r.harmed,`<strong class="${r.net>0?'good':'bad'}">${r.net>0?'+':''}${r.net}</strong><br>${source(r.source)}`]))}</div><div class="panel"><h2>四聯賽 Proxy 分季結果</h2>${table(['聯賽','賽季','BASE','XUAN_PROXY','淨差','Native R1'],D.cross_seasons.map(r=>r.map(esc)))}</div>`+D.source_sections.filter(s=>s.source.version===56&&s.title.includes('CROSS-LEAGUE-PARITY-XUAN-V1')).map(raw).join('')}
function archive(){return heading('SOURCE OF TRUTH','正式歷史來源','Master v55、v56與v57均保留原始檔；新版追加資料，不覆寫舊快照。')+`<div class="filters"><input id="sourcesearch" placeholder="搜尋Record、聯賽、研究或關鍵字" aria-label="搜尋來源"><select id="sourceversion" aria-label="來源版本"><option value="57">Master v57（最新）</option><option value="56">Master v56</option><option value="55">Master v55（第一版）</option></select><a class="button" href="source/R1_R2_Master_v57.md" download>下載Master v57</a></div><div id="sourcelist"></div>`}
function sourcelist(){const q=$('#sourcesearch').value.toLowerCase(),v=+$('#sourceversion').value;$('#sourcelist').innerHTML=D.source_sections.filter(s=>s.source.version===v&&s.text.toLowerCase().includes(q)).map(raw).join('')||'<div class="empty">找不到相符段落。</div>'}
function about(){return heading('DATA CONTRACT / V2','保留歷史，讓新紀錄接續。','HTML / CSS / JavaScript + JSON · 本機開啟 · 無需後端')+`<div class="panel"><h2>資料層與統計口徑</h2>${table(['資料','用途','規則'],[['predictions.json','原始賽前方向／原始順位','保留v1條目，追加四聯賽'],['updates.json','R3追加、MARKETUPDATE、二次審計','新ID；順位覆蓋只在所選版本的畫面套用'],['results.json','比分／腰斬','腰斬不計；缺比分不補'],['reviews.json','檢討、政策、審計','賽前審計明示，不當賽後分析'],['reported_predictions.json','只在結算表追述的方向','不倒填原始預測'],['market_reports.json','有全輪結算數、缺完整明細','取代該輪部分明細統計，絕不相加'],['rank_summaries.json','缺逐場表的早期R位結算','有明示順位結果才累計'],['historical_totals.json','Master報告的完整累計快照','獨立對照，不與重算合併'],['research.json','研究分季／合併期間','不和本季正式實績混合']])}<p>全輪累計使用已匯入輪次；有明示結算摘要時整輪採摘要，避免以少量已知比分代表全輪。R位統計採可核對的逐場順位與早期順位摘要。候補R3排除。每輪只計原始版＋賽前R3補充一次，更新版獨立比較。</p><p>德甲模型版本改變、法甲1X2 challenger與V1近似參考均保留標記。「歷代紀錄」不是同一模型的驗證成績。</p><h2>如何使用與更新</h2><ol class="auditlist"><li>解壓縮後雙擊index.html；無需伺服器，字體沿用加大版。</li><li>新增Master另存快照。不要改寫既有預測；使用新ID新增事件或新輪次。</li><li>tools/append_event.py支援既有輪次追加比分、非方向性快照和檢討；新增輪次或排序修正需擴充匯入器、重新驗證。</li><li>網站不會自動抓盤、同步其他對話或重新執行模型。</li></ol><button id="export">匯出Dashboard JSON</button><details><summary>來源版本與SHA-256</summary><pre class="raw">${esc(JSON.stringify(D.sources,null,2))}</pre></details><p class="muted">靜態檔案不能阻止人工編輯；雜湊與追加工具用於偵測意外改動，不是不可竄改資料庫。</p></div>`}
function empty(){return '<div class="empty">找不到頁面。<a href="#home">返回首頁</a></div>'}
function render(){
 const [page='home',id,arg]=(location.hash.slice(1)||'home').split('/');
 document.querySelectorAll('nav a').forEach(a=>a.classList.toggle('active',a.getAttribute('href')==='#'+page+(page==='league'?'/'+id:'')));
 $('#crumb').textContent='工作空間 / '+({home:'總覽',league:names[id],round:'輪次詳細',research:'單雙研究室',cross:'跨聯賽驗證',archive:'來源檔案',source:'來源追溯',about:'資料與更新方式',mypicks:'我的單雙',eplparity:'英超單雙雙版本',laligaparity:'西甲單雙三模型',modelperf:'模型勝率總表',latest:'最新五大聯賽預測'}[page]||'總覽');
 $('#app').innerHTML=page==='latest'&&window.latestRoundsView?window.latestRoundsView():page==='round'&&window.NEXT_ROUND_DATA?.some(x=>x.record_id===id)?window.latestRoundView(id):page==='eplparity'?eplParityDualPage():page==='laligaparity'?laligaParityDualPage():page==='modelperf'?modelPerformancePage():page==='mypicks'?heading('MY PARITY PICKS','我的單雙','只計有填的場次，與模型正式統計分開。')+MyParity.page(personalContexts()):page==='home'?home():page==='league'?league(id):page==='round'?round(id,arg||'base'):page==='research'?research():page==='cross'?cross():page==='archive'?archive():page==='about'?about():page==='source'?(()=>{const r={version:arg?+id:55,start_line:arg?+arg:+id},s=sourceSection(r);return s?heading('MASTER V'+r.version,'原始來源追溯',`定位至第 ${r.start_line} 行`)+`<div class="panel"><h2>${esc(s.title)}</h2>${source(s.source)}${renderTextTable(s.text)}</div>`:empty()})():empty();
 if(page==='home'){homebody();$('#homeleague').onchange=()=>{homeLeague=$('#homeleague').value;homebody()}}
 if(page==='league'&&getLeague(id)){leaguebody(id);for(const k of ['gwfilter','modelfilter','statefilter','seasonfilter'])$('#'+k).onchange=()=>leaguebody(id)}
 if(page==='round'&&roundById.has(id)&&!packageFor(id)){const v=arg||'base';roundbody(id,v);$('#versionfilter').onchange=()=>{location.hash='round/'+id+($('#versionfilter').value==='base'?'':'/'+$('#versionfilter').value)};document.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>{document.querySelectorAll('[data-tab]').forEach(x=>x.classList.remove('selected'));b.classList.add('selected');roundbody(id,v,b.dataset.tab)})}
 if(page==='research'){researchFilters();$('#researchleague').onchange=researchFilters;$('#researchmodel').onchange=researchtable;$('#researchseason').onchange=researchtable}
 if(page==='archive'){sourcelist();$('#sourcesearch').oninput=sourcelist;$('#sourceversion').onchange=sourcelist}
 if($('#export'))$('#export').onclick=()=>{const u=URL.createObjectURL(new Blob([JSON.stringify(D,null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=u;a.download='football-dashboard-v2.json';a.click();setTimeout(()=>URL.revokeObjectURL(u),1000)};
 bindPersonal();
 window.scrollTo(0,0);
}

function packageFor(id){return [...(D.official_forecasts||[]),...(D.research_forecasts||[])].find(p=>p.record_id===id)}
function displayValue(v){return typeof v==='string'?v:JSON.stringify(v)}
function fmtOdds(v){if(v===undefined||v===null||v==='')return '<span class="odds-missing">MISSING</span>';if(Array.isArray(v))return esc(v.join(' / '));if(typeof v==='object')return esc(Object.entries(v).map(([k,x])=>k+': '+x).join(' · '));return esc(v)}
function oddsRecord(r,f){
 const fixture=f.fixture||f.home+' vs '+f.away;
 const p=packageFor(r.id);
 const pools=[...(p?.market_odds||[]),...(p?.odds||[]),...(p?.matches||[]),...(D.market_odds||[])];
 return pools.find(x=>{
   const fx=x.fixture||x.match||((x.home&&x.away)?x.home+' vs '+x.away:'');
   return fx&&fx.replace(/\s+/g,'').toLowerCase()===fixture.replace(/\s+/g,'').toLowerCase();
 })||{};
}
function oddsNum(v){const n=Number(v);return Number.isFinite(n)?n.toFixed(2):esc(v)}
function signedHandicap(v){const n=Number(v);if(!Number.isFinite(n))return esc(v);return n>0?'+'+n:n===0?'0':String(n)}
function fixturePick(f,m){return m==='1X2'?(f['1X2']||f.pick_1x2||f.directions?.['1x2']):m==='OU25'?(f.OU25||f.pick_ou25||f.directions?.ou25):null}
function selectedOdds(m,val,f){
 if(!val||typeof val!=='object')return null;
 const pick=fixturePick(f,m);
 if(m==='1X2'){
   const k=String(pick||'').includes('主勝')?'home':String(pick||'').includes('客勝')?'away':String(pick||'').includes('和')?'draw':null;
   return k&&Number.isFinite(Number(val[k]))?Number(val[k]):null;
 }
 if(m==='OU25'){
   const k=String(pick||'').includes('大')?'over':String(pick||'').includes('小')?'under':null;
   return k&&Number.isFinite(Number(val[k]))?Number(val[k]):null;
 }
 return null;
}
function formattedMarketOdds(m,val,f){
 if(val===undefined||val===null||val==='')return '<span class="odds-missing">MISSING</span>';
 if(!val||typeof val!=='object'||Array.isArray(val))return fmtOdds(val);
 const pick=fixturePick(f,m), selected=selectedOdds(m,val,f);
 const wrap=(k,label)=>{
   const raw=val[k];if(raw===undefined||raw===null||raw==='')return label+' —';
   const isSelected=m==='1X2'?(k==='home'&&String(pick).includes('主勝'))||(k==='away'&&String(pick).includes('客勝'))||(k==='draw'&&String(pick).includes('和')):(k==='over'&&String(pick).includes('大'))||(k==='under'&&String(pick).includes('小'));
   return '<span class="'+(isSelected?'odds-selected-value':'')+'">'+label+' '+oddsNum(raw)+'</span>';
 };
 const body=m==='1X2'?[wrap('home','主'),wrap('draw','和'),wrap('away','客')].join(' ｜ '):[wrap('over','大'),wrap('under','小')].join(' ｜ ');
 return body+(selected>1.8?'<span class="high-odds-badge">選中 '+oddsNum(selected)+' &gt; 1.80</span>':'');
}
function formattedAH(val,f){
 if(val===undefined||val===null||val==='')return '<span class="odds-missing">MISSING</span>';
 if(!val||typeof val!=='object'||Array.isArray(val))return fmtOdds(val);
 const h=Number(val.line_home),home=f.home||String(f.fixture||'').split(' vs ')[0]||'主隊',away=f.away||String(f.fixture||'').split(' vs ')[1]||'客隊';
 if(!Number.isFinite(h))return fmtOdds(val);
 return '<span class="ah-readable"><strong>'+esc(home)+' '+signedHandicap(h)+' @'+oddsNum(val.home)+'</strong><span>｜</span><strong>'+esc(away)+' '+signedHandicap(-h)+' @'+oddsNum(val.away)+'</strong></span>';
}
function bundesligaPredictionCell(r,f,m){
 const pick=fixturePick(f,m)||'—',o=oddsRecord(r,f),open=o.open||o.OPEN||o.openproxy||o.OPENPROXY||o.odds_open||{};
 const val=m==='1X2'?(open['1X2']||open.one_x_two||o.open_1x2):(open.OU25||open.ou25||open['O/U2.5']||o.open_ou25);
 const selected=selectedOdds(m,val,f),high=selected>1.8;
 return '<div class="'+(high?'prediction-high-odds':'')+'"><strong>'+esc(pick)+'</strong>'+(high?'<span class="high-odds-badge">賠率 '+oddsNum(selected)+' &gt; 1.80</span>':'')+'</div>';
}
function bundesligaOddsCell(r,f){
 if(r.league!=='BUNDESLIGA')return '—';
 const o=oddsRecord(r,f),open=o.open||o.OPEN||o.openproxy||o.OPENPROXY||o.odds_open||{},pre=o.pre_kick||o.PRE_KICK||o.prekick||o.odds_pre_kick||{};
 const movement=o.movement||o.market_move||o.delta||{};
 const line=(label,val,m)=>{const high=(m==='1X2'||m==='OU25')&&selectedOdds(m,val,f)>1.8;const body=m==='AH'?formattedAH(val,f):formattedMarketOdds(m,val,f);return '<div class="odds-line '+(high?'odds-line-high':'')+'"><span>'+label+'</span><strong>'+body+'</strong></div>';};
 const open1=open['1X2']||open.one_x_two||o.open_1x2;
 const openOU=open.OU25||open.ou25||open['O/U2.5']||o.open_ou25;
 const openAH=open.AH||open.ah||o.open_ah;
 const pre1=pre['1X2']||pre.one_x_two||o.pre_1x2;
 const preOU=pre.OU25||pre.ou25||pre['O/U2.5']||o.pre_ou25;
 const preAH=pre.AH||pre.ah||o.pre_ah;
 const move=movement.label||movement.status||movement.summary||o.market_move_label;
 return '<div class="odds-cell">'
   +'<div class="odds-head">OPEN / OPENPROXY</div>'+line('1X2',open1,'1X2')+line('O/U2.5',openOU,'OU25')+line('AH',openAH,'AH')
   +'<div class="odds-head">PRE-KICK</div>'+line('1X2',pre1,'1X2')+line('O/U2.5',preOU,'OU25')+line('AH',preAH,'AH')
   +'<div class="odds-move">'+(move?badge(move, /Against|Strong Against/i.test(String(move))?'amber':''):'<span class="odds-missing">Movement: MISSING</span>')+'</div>'
   +'</div>';
}
function bundesligaOddsPanel(r,fixtures){
 if(r.league!=='BUNDESLIGA')return '';
 return '<div class="panel odds-panel"><div class="heading"><div><h2>每場賠率／盤口</h2><p class="muted">德甲固定保存：1X2、O/U2.5、AH；OPEN/OPENPROXY → PRE-KICK。模型選中方向賠率 &gt; 1.80 以琥珀色標示；高賠率不代表更高勝率。缺資料只顯示 MISSING，不事後補造。</p></div>'+badge('EVERY MATCH')+'</div>'
   +table(['比賽','賠率／盤口'],fixtures.map(f=>[esc(f.fixture||f.home+' vs '+f.away),bundesligaOddsCell(r,f)]))+'</div>';
}
function oddsMarketRecord(r,f){
 const p=packageFor(r.id)||{};
 const fixture=f.fixture||[f.home,f.away].filter(Boolean).join(' vs ');
 const clean=x=>String(x||'').toLowerCase().replace(/[\s\u2010-\u2015_-]+/g,'').trim();
 const same=x=>!!x&&((x.match_id&&f.match_id&&x.match_id===f.match_id)||clean(x.fixture||x.match||[x.home,x.away].filter(Boolean).join(' vs '))===clean(fixture));
 const pools=[...(Array.isArray(p.market_odds)?p.market_odds:[]),...(Array.isArray(p.odds)?p.odds:[]),...(Array.isArray(D.market_odds)?D.market_odds:[])];
 const found=pools.find(same);
 let base=found||null;
 if(!base){
  const m=(Array.isArray(p.matches)?p.matches:[]).find(same);
  if(m&&(Array.isArray(m.market_1x2)||Array.isArray(m.market_ou25))){
   base={fixture,source_label:m.source_type||'MARKETPROXY_RESEARCH',open:{
    '1X2':Array.isArray(m.market_1x2)&&m.market_1x2.length===3?{home:m.market_1x2[0],draw:m.market_1x2[1],away:m.market_1x2[2]}:null,
    OU25:Array.isArray(m.market_ou25)&&m.market_ou25.length===2?{over:m.market_ou25[0],under:m.market_ou25[1]}:null,
    AH:null},pre_kick:null,movement:{status:'BASELINE_ONLY'}};
  }
 }
 if(!base){
  const fprice=f.market_odds||f.odds;
  if(fprice&&typeof fprice==='object')base={fixture,source_label:p.source_and_cutoff?.market_type||'UNKNOWN',open:fprice,pre_kick:f.pre_kick_odds||null};
 }
 if(!base)base={fixture,source_label:p.source_and_cutoff?.market_type||'NOT_SAVED',pre_kick:null};
 const snapshots=window.FOOTBALL_PREKICK_SNAPSHOTS?.snapshots||[];
 const add=Array.isArray(snapshots)?snapshots.filter(x=>x&&x.record_id===r.id&&x.snapshot_type==='PRE_KICK'&&x.validated===true&&
   ((x.match_id&&f.match_id&&x.match_id===f.match_id)||(!x.match_id&&clean(x.fixture)===clean(fixture)))&&x.odds&&x.captured_at_utc&&x.source_url&&x.bookmaker).sort((a,b)=>String(a.captured_at_utc).localeCompare(String(b.captured_at_utc))).at(-1):null;
 if(!add)return base;
 // This is a separately sealed snapshot; never rewrite the archived opening odds.
 return {...base,pre_kick:add.odds,pre_kick_timestamp:add.captured_at_utc,pre_kick_bookmaker:add.bookmaker,pre_kick_source_url:add.source_url,same_bookmaker_verified:add.comparable_to_open===true};
}
function oddsSnapshot(o,kind){
 const v=kind==='pre'?(o.pre_kick||o.PRE_KICK||o.prekick||o.odds_pre_kick):(o.open||o.OPEN||o.OPENPROXY||o.openproxy||o.odds_open);
 const s=v&&typeof v==='object'&&!Array.isArray(v)?v:{};
 const x=s['1X2']||s.one_x_two||s.open_1x2||o[kind==='pre'?'pre_1x2':'open_1x2'];
 const y=s.OU25||s.ou25||s['O/U2.5']||o[kind==='pre'?'pre_ou25':'open_ou25'];
 const ah=s.AH||s.ah||o[kind==='pre'?'pre_ah':'open_ah'];
 return {'1X2':Array.isArray(x)?{home:x[0],draw:x[1],away:x[2]}:x,'OU25':Array.isArray(y)?{over:y[0],under:y[1]}:y,AH:ah};
}

function oddsPrice(x){if(x===null||x===undefined||x==='')return null;const n=Number(x);return Number.isFinite(n)&&n>1&&n<1001?n:null}

function oddsKey(m,pick){
 const t=String(pick||'').trim().toUpperCase();
 if(m==='1X2'){
  if(t==='1'||t==='H'||t==='HOME'||t.includes('主勝'))return 'home';
  if(t==='2'||t==='A'||t==='AWAY'||t.includes('客勝'))return 'away';
  if(t==='X'||t==='D'||t==='DRAW'||t.includes('平')||t.includes('和'))return 'draw';
 }
 if(m==='OU25'){
  if(t==='OVER'||t.startsWith('O2')||t.startsWith('OVER ')||t.includes('大'))return 'over';
  if(t==='UNDER'||t.startsWith('U2')||t.startsWith('UNDER ')||t.includes('小'))return 'under';
 }
 return null;
}

function oddsPick(f,m){return m==='1X2'?f['1X2']||f.pick_1x2||f.directions?.['1x2']:f.OU25||f.pick_ou25||f.directions?.ou25}

function oddsSelected(m,values,f){
 const k=oddsKey(m,oddsPick(f,m));return k&&values&&typeof values==='object'?oddsPrice(values[k]):null;
}

function oddsFmtNumber(v){const n=oddsPrice(v);return n===null?'<span class="odds-missing">MISSING</span>':n.toFixed(2)}

function oddsFullMarket(m,v,f){
 if(!v||typeof v!=='object')return '<span class="odds-missing">MISSING</span>';
 const cols=m==='1X2'?[['home','主'],['draw','和'],['away','客']]:[['over','大'],['under','小']];
 const chosen=oddsKey(m,oddsPick(f,m));
 return cols.map(([k,label])=>{
  const num=oddsPrice(v[k]),classes=[k===chosen?'odds-selected-value':'',k===chosen&&num!==null&&num>1.80?'odds-hot-price':''].filter(Boolean).join(' ');
  return '<span class="'+classes+'">'+label+' '+(num===null?'MISSING':num.toFixed(2))+'</span>';
 }).join(' <span class="odds-sep">｜</span> ');
}

function oddsAHLine(v,f){
 if(!v||typeof v!=='object'||v.line_home===null||v.line_home===undefined||v.line_home==='')return '<span class="odds-missing">MISSING</span>';
 const n=Number(v.line_home);if(!Number.isFinite(n))return '<span class="odds-missing">MISSING</span>';
 const nameH=f.home||String(f.fixture||'').split(' vs ')[0]||'主隊',nameA=f.away||String(f.fixture||'').split(' vs ')[1]||'客隊';
 const fmt=x=>x>0?'+'+x:x===0?'0':String(x);
 return '<span class="ah-readable"><strong>'+esc(nameH)+' '+fmt(n)+' @'+oddsFmtNumber(v.home)+'</strong><span>｜</span><strong>'+esc(nameA)+' '+fmt(-n)+' @'+oddsFmtNumber(v.away)+'</strong></span>';
}

function oddsLine(label,m,val,f){
 const selected=m!=='AH'?oddsSelected(m,val,f):null;
 const body=m==='AH'?oddsAHLine(val,f):oddsFullMarket(m,val,f);
 return '<div class="odds-line '+(selected!==null&&selected>1.80?'odds-line-high':'')+'"><span class="odds-market-name">'+label+'</span><strong>'+body+'</strong></div>';
}

function oddsHasData(s){
 return Object.values(s).some(v=>v&&typeof v==='object'&&Object.values(v).some(x=>oddsPrice(x)!==null));
}

function oddsPreStatus(p){
 const v=p?.pre_kick_status;
 if(typeof v==='string'&&v.toUpperCase().includes('PENDING'))return 'PENDING';
 if(v&&typeof v==='object'&&String(v.status||'').toUpperCase().includes('PENDING'))return 'PENDING';
 return 'MISSING';
}

function oddsDelta(s1,s2){const a=oddsPrice(s1),b=oddsPrice(s2);if(a===null||b===null)return null;return b-a}

function oddsDiffText(v){if(v===null)return 'MISSING';const d=Math.round(v*100)/100;return (d>0?'↑ +':d<0?'↓ ':'＝ ')+d.toFixed(2)}

function oddsMovement(o,f,p,op,pre){
 if(!oddsHasData(pre))return '<div class="odds-move"><span class="odds-missing">賽前變化：'+oddsPreStatus(p)+'</span></div>';
 let chunks=[];
 for(const [m,title] of [['1X2','1X2'],['OU25','O/U2.5']]){
  const key=oddsKey(m,oddsPick(f,m)),a=op[m],b=pre[m],dv=key?oddsDelta(a?.[key],b?.[key]):null;
  if(dv!==null)chunks.push('<div class="odds-shift"><strong>'+title+' 預測方向</strong>：'+oddsFmtNumber(a[key])+' → '+oddsFmtNumber(b[key])+' <span class="'+(dv>0?'odds-up':dv<0?'odds-down':'')+'">'+oddsDiffText(dv)+'</span></div>');
 }
 const rows=[];
 for(const [m,labels] of [['1X2',[['home','主'],['draw','和'],['away','客']]],['OU25',[['over','大'],['under','小']]]]){
  if(!op[m]||!pre[m])continue;
  const parts=labels.map(([k,t])=>{const v=oddsDelta(op[m][k],pre[m][k]);return v===null?null:t+' '+oddsDiffText(v)}).filter(Boolean);
  if(parts.length)rows.push(m+'：'+parts.join('／'));
 }
 if(op.AH&&pre.AH&&op.AH.line_home!==null&&pre.AH.line_home!==null&&op.AH.line_home!==undefined&&pre.AH.line_home!==undefined&&Number.isFinite(Number(op.AH.line_home))&&Number.isFinite(Number(pre.AH.line_home))){
  rows.push('AH 主讓球：'+String(op.AH.line_home)+' → '+String(pre.AH.line_home));
  const h=oddsDelta(op.AH.home,pre.AH.home),a=oddsDelta(op.AH.away,pre.AH.away);
  rows.push('AH 主水 '+oddsDiffText(h)+'／客水 '+oddsDiffText(a));
 }
 const multi=/MULTIBOOK|CROSSBOOK|CROSS_BOOK|PROXY/i.test(String(o.source_label||''))&&!o.same_bookmaker_verified;
 return '<div class="odds-move">'+(chunks.join('')||'<span class="odds-missing">預測方向變化：MISSING</span>')
  +(rows.length?'<details><summary>展開全部賠率與讓球盤變化</summary><div class="odds-shift-details">'+rows.map(x=>'<div>'+esc(x)+'</div>').join('')+'</div></details>':'')
  +(multi?'<div class="tiny muted">比較盤可能混合莊家；僅列價差，不判定 Market Confirm / Against。</div>':'')
  +'</div>';
}

function marketOddsCell(r,f){
 const p=packageFor(r.id)||{},o=oddsMarketRecord(r,f),op=oddsSnapshot(o,'open'),pre=oddsSnapshot(o,'pre');
 const label=String(o.source_label||p.source_and_cutoff?.market_type||'NOT_SAVED'),hasOpen=oddsHasData(op),hasPre=oddsHasData(pre);
 const title=/MARKETPROXY|OPENPROXY|CROSSBOOK|MULTIBOOK|PROXY/i.test(label)?'OPENPROXY / CURRENT':'OPEN（已封存）';
 const note='<div class="odds-source">資料：'+esc(label)+'</div>';
 return '<div class="odds-cell">'
  +'<div class="odds-head">'+title+'</div>'
  +oddsLine('1X2', '1X2',op['1X2'],f)+oddsLine('O/U2.5','OU25',op.OU25,f)+oddsLine('AH','AH',op.AH,f)
  +'<div class="odds-head">PRE-KICK '+(hasPre?'已封存':oddsPreStatus(p))+'</div>'
  +oddsLine('1X2','1X2',pre['1X2'],f)+oddsLine('O/U2.5','OU25',pre.OU25,f)+oddsLine('AH','AH',pre.AH,f)
  +oddsMovement(o,f,p,op,pre)+(hasOpen?note:'<div class="odds-missing">尚無本場可查的賠率快照</div>');
}

function marketPredictionCell(r,f,m){
 const pick=oddsPick(f,m)||'MISSING',o=oddsMarketRecord(r,f),op=oddsSnapshot(o,'open'),n=oddsSelected(m,op[m],f);
 const hot=n!==null&&n>1.80;
 return '<div class="'+(hot?'prediction-high-odds':'market-prediction')+'"><strong>'+esc(pick)+'</strong><span class="odds-picked-price">'+(n!==null?' @'+n.toFixed(2):' · 賠率 MISSING')+'</span>'+(hot?'<span class="high-odds-badge">選中 '+n.toFixed(2)+' &gt; 1.80</span>':'')+'</div>';
}

function marketHighOddsPanel(r,fs){
 if(!r||!fs?.length)return '';
 const hits=[];let known=0;
 for(const f of fs)for(const m of ['1X2','OU25']){
  const op=oddsSnapshot(oddsMarketRecord(r,f),'open');
  const n=oddsSelected(m,op[m],f);
  if(n!==null){known++;if(n>1.8)hits.push([esc(f.fixture||f.home+' vs '+f.away),m==='1X2'?'1X2':'大小2.5',esc(oddsPick(f,m)), '<span class="high-odds-badge">'+n.toFixed(2)+' &gt; 1.80</span>']);}
 }
 return '<div class="panel odds-highlight-panel"><h2>本輪預測方向賠率 &gt; 1.80</h2><p class="muted">'+hits.length+' 筆超過門檻；'+known+'/'+(fs.length*2)+' 筆預測方向有封存比較價。僅計 1X2／大小2.5，不把機率當成賠率。此表不是投注建議。</p>'
  +(hits.length?table(['比賽','市場','預測','初始快照價格'],hits):'<p class="odds-missing">無符合條件的已保存價格；未取得賠率的場次仍為 MISSING。</p>')+'</div>';
}

function marketOddsPanel(r,fixtures){
 if(!r||!fixtures?.length)return '';
 return '<div class="panel odds-panel"><div class="heading"><div><h2>每場賠率與 PRE-KICK 變化</h2><p class="muted">五大聯賽統一格式：1X2／大小2.5／亞洲讓球盤；初始快照 → PRE-KICK。只有選中方向有實際價格且 &gt; 1.80 才以琥珀色標示。OPENPROXY 不是已核實的 Bet365 首盤；缺值維持 MISSING／PENDING。</p></div>'+badge('EVERY MATCH')+'</div>'
  +table(['比賽','賠率／盤口（含變化）'],fixtures.map(f=>[esc(f.fixture||f.home+' vs '+f.away),marketOddsCell(r,f)]))+'</div>';
}

function packageCard(id){const p=packageFor(id);if(!p)return '';return `<div class="tiny">${p.research_only?'Research · ':''}${esc(displayValue(p.PASS))}<br>${(p.ranked_picks.parity||[]).map(x=>esc(x.rank+' '+(x.match||x.home+' vs '+x.away)+' → '+x.pick)).join('<br>')}</div>`}
function packageSummary(id){
 const p=packageFor(id);if(!p)return '';
 const round=roundById.get(id),state=round?roundStatus(round):null;
 const ps=D.predictions.filter(x=>x.record_id===id);
 const vals=Object.entries(M).map(([m,label])=>{let hits=0,n=0;for(const x of ps){const v=hit(x,m);if(v!==null){hits+=Number(v);n++}}return {label,hits,n}});
 const kpis=vals.some(v=>v.n)?'<div class="grid kpis">'+vals.map(v=>'<div class="card"><span class="muted">'+esc(v.label)+'</span><div class="metric">'+v.hits+' / '+v.n+'</div></div>').join('')+'</div>':'';
 const rtable=table(['市場','R1','R2','R3'],['1X2','OU25','parity'].map(m=>[m,...['R1','R2','R3'].map(rank=>{const x=(p.ranked_picks?.[m]||[]).find(x=>x.rank===rank);return x?esc((x.match||x.home+' vs '+x.away)+' → '+x.pick)+(x.formal_selector===false?' '+badge('SHADOW / 非正式精選','gray'):'')+(x.status?' '+badge(x.status,'gray'):''):'—'})]));
 return '<div class="panel"><h2>最新 GW'+esc(p.gw)+' · '+(p.research_only?'Research':'封存預測')+'</h2><p><strong>目前核對狀態：</strong>'+esc(state?.label||'未核對')+'</p><details><summary>查看原始 Package 狀態</summary><pre class="raw">'+esc(displayValue(p.status))+'</pre></details>'+kpis+rtable+'<p>PASS: '+esc(displayValue(p.PASS))+'</p></div>';
}
function packageSettlementPanel(p){
 const ps=D.predictions.filter(x=>x.record_id===p.record_id);
 const scored=ps.filter(x=>Array.isArray(result(x)?.score)&&result(x).score.length===2);
 if(!scored.length)return '<div class="panel"><h2>賽後對答案</h2><p class="muted">尚未有本輪正式比分，維持 OPEN / PRE-KICK；不顯示命中率。</p></div>';
 const research=!!p.research_only;
 const actuals=(x,m)=>actual(x,m);
 const rankNote=(m)=>research?'Research / 非正式':m==='parity'&&p.ranked_picks?.parity?.[0]?.formal_selector===false?'Shadow / 正式 PASS':m==='ou25'&&p.ranked_picks?.OU25?.[0]?.formal_selector===false?'Relative / 正式 PASS':'正式／封存順位';
 const norm={};
 const marks=(x,m)=>{
  const v=x.directions?.[m],a=actuals(x,m),hitResult=hit(x,m);
  const rank=x.ranks?.[m],rankText=rank?' '+badge('R'+rank+' · '+rankNote(m),'gray'):'';
  return v?'<strong>'+esc(v)+'</strong>'+rankText+' '+(a===null?badge('待結算','gray'):badge(hitResult?'命中':'未中',hitResult?'':'amber')):'PASS / MISSING';
 };
 const rows=ps.map(x=>{
  const r=result(x),sc=r?.score;
  return [esc(x.fixture),Array.isArray(sc)?esc(sc.join(' – ')):'待結算',marks(x,'1x2'),marks(x,'ou25'),marks(x,'parity')];
 });
 const total=p.fixtures?.length||ps.length,complete=scored.length===total;
 const summ=Object.entries(M).map(([m,name])=>{let h=0,n=0;for(const x of ps){const v=hit(x,m);if(v!==null){h+=Number(v);n++}}return name+': '+h+'/'+n});
 const summary='<p><strong>'+esc((research?'Research / 不計 Official · ':'')+(complete?'SETTLEMENT_COMPLETE':'PARTIAL / INCOMPLETE')+' · '+scored.length+'/'+total)+'</strong></p><p>'+esc(summ.join('　｜　'))+'</p>';
 const rankRows=Object.entries(M).map(([m,name])=>[name,...[1,2,3].map(n=>{const x=ps.find(y=>y.ranks?.[m]===n);if(!x)return m==='parity'&&p.PASS?.parity?'PASS':'未選／PASS';const h=hit(x,m);return esc(x.fixture)+' · '+esc(x.directions[m]||'PASS')+' '+badge(rankNote(m),'gray')+' '+(h===null?badge('待結算','gray'):badge(h?'命中':'未中',h?'':'amber'))})]);
 return '<div class="panel"><h2>逐場對答案｜最終比分與三市場命中</h2>'+summary+table(['比賽','最終比分','1X2','O/U2.5','單雙'],rows)+'<h3>R1 / R2 / R3 對答案</h3>'+table(['市場','R1','R2','R3'],rankRows)+'<p class="muted">只按原封存預測與比分核算，PASS 不計；Research、Shadow、Relative 不計入正式精選績效。缺資料不補造。</p></div>';
}

/* Bundesliga GW10: immutable Official; Phase2 Shadow; Phase12 research preview. */
function bundesDual(r,p){
 const c=window.BUNDESLIGA_PARITY_DUAL;
 if(!c||!r||!p||r.id!==c.record_id||r.league!=='BUNDESLIGA'||r.gw!==c.gw)return null;
 const fs=p.fixtures||[],xs=c.fixtures||[];
 if(fs.length!==9||xs.length!==9||new Set(xs.map(x=>x.home+'|'+x.away)).size!==9)return null;
 if(fs.some(f=>!xs.some(x=>x.home===f.home&&x.away===f.away)))return null;
 for(const k of ['phase2_rank','phase12_rank'])if(new Set(xs.map(x=>x[k])).size!==9||xs.some(x=>!Number.isInteger(x[k])||x[k]<1||x[k]>9))return null;
 return c;
}
// Read settled goals from the existing result ledger, never from the prediction/market table.
function bundesActual(r,f){
 const fixture=(f.home+' vs '+f.away).replace(/\s+/g,'');
 const pick=(D.predictions||[]).find(q=>q.record_id===r.id&&String(q.fixture||'').replace(/\s+/g,'')===fixture);
 const sc=pick?result(pick)?.score:null;
 if(!Array.isArray(sc)||sc.length!==2||!sc.every(v=>Number.isInteger(v)&&v>=0))return null;
 return {score:sc,parity:(sc[0]+sc[1])%2?'單':'雙'};
}
function bundesParityCell(direction,rank,type,actualParity){
 const r=rank>=1&&rank<=3;
 const known=actualParity==='單'||actualParity==='雙',correct=known&&direction===actualParity;
 return '<div class="resultcell"><strong>'+esc(direction||'MISSING')+'</strong>'
  +(r?'<span class="ranktag">R'+rank+'</span>':'')
  +'<span class="outcome '+(known?(correct?'good':'bad'):'muted')+'">'+(known?(correct?'✓ 命中':'× 未中'):'待結算')+'</span>'
  +'<span class="outcome muted">'+esc(type==='official'?'Official · 正式R位PASS':type==='phase2'?'Phase2 · Shadow':'Phase12 · 玄學預覽')+'</span>'
  +(type==='phase12'?'<span class="outcome muted">Research / 未完成正式賽前封存</span>':'')
  +'</div>';
}
function bundesV3Cell(x,actualParity){
 const a=x.p17_direction_proxy,b=x.p18_direction_proxy,agree=x.p17_p18_same_proxy===true&&a===b;
 const keep=x.p17_p18_keep_proxy===true;
 const known=actualParity==='單'||actualParity==='雙',correct=known&&agree&&a===actualParity;
 return '<div class="resultcell"><strong>P17 '+esc(a)+' / P18 '+esc(b)+'</strong>'
   +'<span class="outcome">'+(agree?'兩者同向':'兩者分歧')+' · '+(keep?'<span class="good">三方 KEEP</span>':'<span class="muted">'+(agree?'研究同向':'PASS')+'</span>')+'</span>'
   +'<span class="outcome '+(agree&&known?(correct?'good':'bad'):'muted')+'">'+(!agree?'方向分歧 · V3不計':!known?'待結算':correct?'✓ 同向命中':'× 同向未中')+'</span>'
   +'<span class="outcome muted">研究代理 · 7項原始特徵缺失 · 非 Exact</span></div>';
}
function bundesFourTrackStats(c,p){
 const scored=(p.fixtures||[]).map(f=>({f,x:c.fixtures.find(x=>x.home===f.home&&x.away===f.away),actual:bundesActual({id:c.record_id},f)})).filter(v=>v.x&&v.actual);
 const full={n:scored.length,h:scored.filter(v=>v.f.parity===v.actual.parity).length};
 const agree=scored.filter(v=>v.x.p17_p18_same_proxy===true&&v.x.p17_direction_proxy===v.x.p18_direction_proxy);
 const gate={n:agree.length,h:agree.filter(v=>v.x.p17_direction_proxy===v.actual.parity).length};
 const keep=scored.filter(v=>v.x.p17_p18_keep_proxy===true);
 const keepHit=keep.filter(v=>v.f.parity===v.actual.parity).length;
 const p17Hit=scored.filter(v=>v.x.p17_direction_proxy===v.actual.parity).length;
 const p18Hit=scored.filter(v=>v.x.p18_direction_proxy===v.actual.parity).length;
 const rs=(k)=>{const v=scored.filter(z=>z.x[k]<=3);return v.filter(z=>z.f.parity===z.actual.parity).length+'/'+v.length;};
 const fmt=v=>v.n?(v.h+'/'+v.n+' = '+(100*v.h/v.n).toFixed(2)+'%'):'待結算';
 return '<h3>第10輪｜四種單雙預測個別命中率</h3>'
  +table(['版本','有效預測','命中場數／勝率','精選R位狀態'],[
   ['<strong>Official V2-RG1</strong>', '全輪單雙（正式）',fmt(full),'正式R1／R2／R3：PASS（不計）'],
   ['<strong>Phase2 Shadow</strong>','方向同Official，研究排序',fmt(full),'研究前3名：'+rs('phase2_rank')],
   ['<strong>Phase12 玄學預覽</strong>','方向同Official，研究排序',fmt(full),'研究前3名：'+rs('phase12_rank')],
   ['<strong>V3 · P17＋P18 同向</strong>','兩者同向才納入；分歧PASS',fmt(gate),'三方同向KEEP：'+keepHit+'/'+keep.length]
  ])
  +'<p class="muted">以已核實的逐場比分計算；V3兩套研究代理方向不同的場次不列入分母。P17單獨'+p17Hit+'/'+full.n+'、P18單獨'+p18Hit+'/'+full.n+'，僅供研究對照。Phase12未完成正式賽前封存；V3缺7項原始特徵，均非Exact。研究命中率與Official嚴格前推累計分開，未結算不當作0%。</p>';
}
function bundesDualOverview(){
 const c=window.BUNDESLIGA_PARITY_DUAL;
 const r=c&&roundById.get(c.record_id),p=r&&packageFor(r.id);
 if(!bundesDual(r,p))return '';
 const a=[...c.fixtures].sort((x,y)=>x.phase2_rank-y.phase2_rank);
 const b=[...c.fixtures].sort((x,y)=>x.phase12_rank-y.phase12_rank);
 const fmt=x=>'<strong>'+esc(x.home+' vs '+x.away)+'</strong> → 雙';
 const rows=[0,1,2].map(i=>['R'+(i+1),fmt(a[i]),fmt(b[i])]);
 const v3=c.fixtures.filter(x=>x.p17_p18_keep_proxy);
 return '<div class="panel"><h2>德甲 GW10 單雙｜三版本研究比較</h2>'
  +'<p><strong>正式 V2-RG1：</strong>9場全雙，正式 R1／R2／R3 為 PASS。以下兩版都是研究順位，不計 Official 命中率。</p>'
  +bundesFourTrackStats(c,p)
  +table(['排名','Phase2 Shadow（已封存）','Phase12 三術共振（研究預覽）'],rows)
  +'<p><strong>V3 · Phase2 × P17 × P18：</strong>'+v3.length+' / 9場三方同向 KEEP 候選（'+v3.map(x=>esc(x.home+' vs '+x.away)).join('、')+'）；其餘PASS。P17與P18兩者本身同向7/9場，但其中4場共同判單，與主模型判雙不一致。</p>'
  +'<p class="muted">2024–26 R1+R2 歷史回放：Phase2 '+esc(c.history.phase2)+'；Phase12 '+esc(c.history.phase12)+'；V3探索期同向R位35/45（77.78%，覆蓋45/136，並非每輪固定兩場）。V3第10輪為缺少7項原始特徵的研究代理，非Exact，不能將補值穩定度視為命中率。Phase12未完成正式賽前封存；三版不計入Official。</p>'
  +'<a class="button" href="#round/'+esc(c.record_id)+'">查看9場同表及賠率 →</a></div>';
}

function serieaTriple(r,p){
 const c=window.SERIEA_PARITY_TRIPLE;
 if(!c||!r||!p||r.id!==c.record_id||r.league!=='SERIEA'||r.gw!==c.gw)return null;
 const fs=p.fixtures||[],xs=c.fixtures||[];
 if(fs.length!==10||xs.length!==10||new Set(xs.map(x=>x.home+'|'+x.away)).size!==10)return null;
 if(fs.some(f=>!xs.some(x=>x.home===f.home&&x.away===f.away)))return null;
 return c;
}
function serieaTripleCell(direction,rank,track){
 const label=track==='A'?'A · 現行網站 Research':track==='B'?'B · Fixed Runner V1':'C · 三術 Robust Vote';
 const extra=track==='A'?'EARLY-MARKETPROXY / 非舊 Exact':track==='B'?'Frozen Challenger / TEST_ONLY':'Research Shadow / 未升級';
 return '<div class="resultcell"><strong>'+esc(direction||'MISSING')+'</strong>'
  +(rank?'<span class="ranktag">R'+rank+'</span>':'')
  +'<span class="outcome muted">'+esc(label)+'</span>'
  +'<span class="outcome muted">'+esc(extra)+'</span></div>';
}
function serieaTripleOverview(){
 const c=window.SERIEA_PARITY_TRIPLE;
 const r=c&&roundById.get(c.record_id),p=r&&packageFor(r.id);
 if(!serieaTriple(r,p))return '';
 const rankLine=k=>{
  const a=c.fixtures.find(x=>x.a_rank===k),b=c.fixtures.find(x=>x.b_rank===k),z=c.fixtures.find(x=>x.c_rank===k);
  const fmt=(x,d)=>x?'<strong>'+esc(x.home+' vs '+x.away)+'</strong> → '+esc(d):'PASS';
  return ['R'+k,fmt(a,a?.a_direction),fmt(b,b?.b_direction),fmt(z,z?.c_direction)];
 };
 const ab=c.fixtures.filter(x=>x.a_direction!==x.b_direction).length;
 const ac=c.fixtures.filter(x=>x.a_direction!==x.c_direction).length;
 const bc=c.fixtures.filter(x=>x.b_direction!==x.c_direction).length;
 return '<div class="panel"><h2>義甲 GW12 單雙｜A／B／C 三版本</h2>'
  +'<p class="muted">A＝目前網站既有 GW12 Research；B＝Fixed Runner V1 Challenger；C＝八字＋梅花＋紫微 Robust Vote Shadow。三版分開保存，不混入歷史 Official 命中率。</p>'
  +table(['排名','A · 現行網站版','B · Fixed Runner V1','C · 三術 Robust Vote'],[1,2,3].map(rankLine))
  +'<p class="muted">方向分歧：A/B '+ab+' 場 · A/C '+ac+' 場 · B/C '+bc+' 場。</p>'
  +(c.settlement?.status==='COMPLETE'?'<p class="muted"><strong>GW12 已結算：</strong>A 5/10 · B 3/10 · C 3/10；R1/R2/R3：A 2/3 · B 1/3 · C 1/3。三版身分維持分離。</p>':'')
  +'<a class="button" href="#round/'+esc(c.record_id)+'">查看10場 A／B／C 同表＋賠率 →</a></div>';
}

function packagePage(id){
 const p=packageFor(id),r=roundById.get(id);
 if(!p||!r)return empty();
 const fs=Array.isArray(p.fixtures)?p.fixtures:[];
 const meta=table(['欄位','Package 原值'],['record_id','status','model','PASS','PARITY_SKEW_ALERT','XUAN_status','pre_kick_status','research_only','counts_as_official_forward_result','integrity_flags'].map(k=>[esc(k),esc(displayValue(p[k]))]));
 const dual=r.league==='EPL'&&!r.research_only&&r.gw>=11;
 const italian=serieaTriple(r,p);
 const german=bundesDual(r,p);
 const laliga13=r.league==='LALIGA'&&r.gw===13;
 const laligaTracks=laliga13?laligaParityTripleData():null;
 const fixtureRows=fs.map(f=>{
  const common=[esc(f.home+' vs '+f.away),marketPredictionCell(r,f,'1X2'),marketPredictionCell(r,f,'OU25')];
  if(laliga13)return [...common,...laligaGw13FourTrackCells(f,laligaTracks),marketOddsCell(r,f),MyParity.cell(personalContext(r,f))];
  if(dual){const c=eplParityComparisonCells(r,f);return [...common,c.a,c.b,esc(c.actual),marketOddsCell(r,f),MyParity.cell(personalContext(r,f))];}
  if(italian){const x=italian.fixtures.find(x=>x.home===f.home&&x.away===f.away);const actual=Array.isArray(x.score)?'<strong>'+esc(x.score.join('–'))+'</strong><span class="outcome">單雙 '+esc(x.actual_parity)+'</span>':'待結算';return [...common,serieaTripleCell(x.a_direction,x.a_rank,'A'),serieaTripleCell(x.b_direction,x.b_rank,'B'),serieaTripleCell(x.c_direction,x.c_rank,'C'),actual,marketOddsCell(r,f),MyParity.cell(personalContext(r,f))];}
  if(german){const x=german.fixtures.find(x=>x.home===f.home&&x.away===f.away),z=bundesActual(r,f),a=z?.parity||null;
   const actualCell=z?'<div class="resultcell"><strong>'+esc(z.score.join('–'))+'</strong><span class="outcome">實際單雙：<strong>'+esc(a)+'</strong></span></div>':'<span class="muted">待結算／比分缺失</span>';
   return [...common,bundesParityCell(f.parity,null,'official',a),bundesParityCell(f.parity,x.phase2_rank,'phase2',a),bundesParityCell(f.parity,x.phase12_rank,'phase12',a),bundesV3Cell(x,a),actualCell,marketOddsCell(r,f),MyParity.cell(personalContext(r,f))];}
  return [...common,esc(f.parity||'MISSING'),marketOddsCell(r,f),MyParity.cell(personalContext(r,f))];
 });
 return heading(r.league+' / GW'+p.gw,names[r.league]+' 第 '+p.gw+' 輪',p.research_only?'Research · RESEARCH_ONLY · 不計入 official 統計':'正式封存 Package',`<a class="button" href="#league/${r.league}">返回聯賽</a>`)
 +packageSummary(id)
 +((r.league==='LALIGA'&&r.gw===13)?laligaGw13PerformancePanel():'')
 +(italian?serieaTripleOverview():'')
 +(german?bundesDualOverview():'')
 +(laliga13?laligaParityOverview():'')
 +'<div class="panel"><h2>封存狀態與模型</h2>'+meta+'<p>GitHub: '+esc(D.github_status)+'</p><a href="'+esc(r.package_path||'#')+'">原始 Dashboard Package JSON</a></div>'
 +MyParity.panel(personalContexts().filter(c=>c.record_id===id),'我的本輪單雙命中率')
 +marketHighOddsPanel(r,fs)
 +'<div class="panel"><h2>本輪已封存預測與賠率'+(dual?'｜單雙 A／B 同表':italian?'｜義甲單雙 A／B／C 三版同表':german?'｜德甲單雙四欄同表（Official＋三研究線）':laliga13?'｜西甲單雙 A／B／C＋早期基準':'')+'</h2>'+table(dual?['比賽','1X2','大小2.5','A · Official 單雙','B · Recovery Shadow 單雙','實際單雙','賠率／變化','我的單雙']:italian?['比賽','1X2','大小2.5','A · 現行網站版','B · Fixed Runner V1','C · 三術 Robust Vote','實際比分／單雙','賠率／變化','我的單雙']:german?['比賽','1X2','大小2.5','Official 單雙（R位 PASS）','Phase2 Shadow 單雙','Phase12 玄學研究預覽','V3 · P17＋P18 同向','實際比分／單雙','賠率／變化','我的單雙']:laliga13?['比賽','1X2','大小2.5','A · V2 原版單雙','B · EXTENDED 單雙','C · REBUILT 單雙','MARKETPROXY · 早期單雙','實際比分／單雙','賠率／變化','我的單雙']:['比賽','1X2','大小2.5','單雙','賠率／變化','我的單雙'],fixtureRows)+(dual?'<p class="muted">B 為賽前封存 Research，不計 Official 勝率。<a href="#eplparity">查看英超雙版本詳細比較</a></p>':italian?'<p class="muted">A 為原已封存 GW12 Research，並非舊 WF6/R90 Exact；B 為固定可重複 Challenger；C 為三術 Robust Vote Shadow。A/B/C 均分開追蹤，不回寫歷史 Official。賠率、&gt;1.80 標記與我的單雙欄位照舊保留。</p>':german?'<p class="muted">德甲正式V2-RG1不變。每場實際比分／單雙及各欄✓／×按既有正式賽果表核對。Phase2、Phase12只是單雙排序不同，方向仍與Official一致；V3按P17／P18兩者同向且已完賽的場次計算（分歧PASS），三方KEEP另列。Phase12未完成正式賽前封存，V3缺7項原始特徵而非Exact，研究績效絕不混入Official；賠率、1.8標記及PRE-KICK狀態不變。</p>':laliga13?'<p class="muted">GW13 1X2／大小 2.5 與賠率沿用本頁封存來源；單雙 A／B／C／MARKETPROXY 四個原始研究版本獨立顯示，附各自 R 位、命中標記及比分。全部為 Research，不混入 Official；Bet365 PRE-KICK 缺失不補造。<a href="#laligaparity">完整 A／B／C 比較與勝率 →</a></p>':'')+'</div>'
 +packageSettlementPanel(p)
 +'<details class="panel"><summary>獨立查看本輪全部賠率／盤口</summary>'+marketOddsPanel(r,fs)+'</details>';
}
function personalContext(r,f){
 const fixture=f.fixture||f.home+' vs '+f.away;
 const same=D.predictions.filter(x=>{const rr=roundById.get(x.record_id);return rr?.league===r.league&&rr.season===r.season&&rr.gw===r.gw&&x.fixture.replace(/\s+/g,'')===fixture.replace(/\s+/g,'')});
 const scored=same.map(result).find(x=>x?.score||x?.status==='ABANDONED')||result(f);
 const raw=packageFor(r.id);
 const extra=[...(raw?.predictions||[]),...(raw?.matches||[])].find(x=>x.match===fixture||x.fixture===fixture)||{};
 const taipei=f.kickoff_taipei||extra.kickoff_taipei;
 const kickoff=f.kickoff_utc||extra.kickoff_utc||(taipei?taipei.replace(' ','T')+':00+08:00':null);
 return {league:r.league,season:r.season,gw:r.gw,record_id:r.id,fixture,score:scored?.score||f.score||null,abandoned:scored?.status==='ABANDONED',kickoff};
}
function personalContexts(){return D.rounds.flatMap(r=>(packageFor(r.id)?.fixtures||effective(r.id)).map(f=>personalContext(r,f)))}
function bindPersonal(){MyParity.bind(personalContexts(),()=>{const y=window.scrollY;render();window.scrollTo(0,y)})}

window.addEventListener('hashchange',render);render();

