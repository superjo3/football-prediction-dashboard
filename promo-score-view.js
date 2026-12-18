'use strict';
/* Separate, read-only research view: no writes to sealed predictions or personal picks. */
(function(){
 const dataset=window.PROMO_SCORE_CASES;
 if(!dataset||!Array.isArray(dataset.cases))return;
 const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const safeUrl=v=>typeof v==='string'&&/^https:\/\//i.test(v)?v:null;
 const scoreOK=s=>Array.isArray(s)&&s.length===2&&s.every(x=>Number.isInteger(x)&&x>=0);
 const equalScore=(a,b)=>scoreOK(a)&&scoreOK(b)&&a[0]===b[0]&&a[1]===b[1];
 const score=s=>scoreOK(s)?s.join(' : '):'—';
 const normal=s=>String(s??'').toLowerCase().replace(/\s+/g,'').replace(/fc$/,'');
 const aliases={
  Arsenal:['Arsenal FC','阿仙奴','阿森納','兵工廠','阿仙那'],
  'Manchester United':['Manchester United FC','Man Utd','Man United','曼聯','曼徹斯特聯'],
  'Manchester City':['Manchester City FC','Man City','曼城'],
  Chelsea:['Chelsea FC','車路士','切爾西'],
  Liverpool:['Liverpool FC','利物浦'],
  Toulouse:['Toulouse FC','圖盧茲','土魯斯','吐魯茲'],
  Rennes:['Stade Rennais FC','Stade Rennais','雷恩']
 };
 function matchTeam(value,key,label){
  return [key,label,...(aliases[key]||[])].map(normal).includes(normal(value));
 }
 function officialResult(c){
  // The standalone historical score remains authoritative; never overwrite it with a new ledger.
  if(scoreOK(c.result90))return {score:c.result90,source:c.resultSource,origin:'官方賽果'};
  if(!['EPL','LIGUE1','SERIEA','BUNDESLIGA','LALIGA'].includes(c.league)||!Number.isInteger(c.gw))return null;
  const matches=(window.FIVE_LEAGUE_VERIFIED_RESULTS?.items||[]).filter(x=>x.league===c.league&&x.season===c.season&&x.gw===c.gw&&x.status==='FT'&&scoreOK(x.score)&&matchTeam(x.home,c.homeKey,c.home)&&matchTeam(x.away,c.awayKey,c.away));
  return matches.length===1?{score:matches[0].score,source:matches[0].source_url,origin:'已核實聯賽賽果'}:null;
 }
 function rows(){
  return dataset.cases.map(c=>{
   const r=officialResult(c);
   return {...c,resolved:r,primaryHit:r&&scoreOK(c.primaryPrediction)?equalScore(c.primaryPrediction,r.score):null,
    candidateHit:r&&Array.isArray(c.otherPredictions)?c.otherPredictions.some(s=>equalScore(s,r.score)):null};
  }).sort((a,b)=>b.matchDate.localeCompare(a.matchDate));
 }
 function summary(list=rows()){
  const scope=list.filter(c=>c.promoScope==='SCORE');
  const settled=scope.filter(c=>c.resolved);
  const eligible=settled.filter(c=>c.primaryHit!==null);
  return {tracked:scope.length,settled:settled.length,pending:scope.length-settled.length,eligible:eligible.length,hits:eligible.filter(c=>c.primaryHit).length,unconfirmed:list.length-scope.length};
 }
 const taipei=x=>{
  if(!x)return null;
  const t=Date.parse(x);return Number.isFinite(t)?new Date(t+8*3600000).toISOString().slice(0,16).replace('T',' '):null;
 };
 const badge=(t,k='gray')=>'<span class="badge '+k+'">'+esc(t)+'</span>';
 const link=(url,label)=>safeUrl(url)?'<a class="source" target="_blank" rel="noopener noreferrer" href="'+esc(url)+'">'+esc(label)+'</a>':'';
 function matchRow(c){
  const res=c.resolved;
  const date=taipei(c.kickoffUtc);
  const pred=scoreOK(c.primaryPrediction)?'<strong class="score">'+score(c.primaryPrediction)+'</strong><div class="muted">'+esc(c.predictionProvenance)+'</div>':badge('未封存正比','gray');
  const candidate=Array.isArray(c.otherPredictions)&&c.otherPredictions.length?'<div class="muted">其他候選 '+c.otherPredictions.filter(scoreOK).map(score).join('、')+'</div>':'';
  const actual=res?'<strong class="score">'+score(res.score)+'</strong><div class="muted">總進球 '+(res.score[0]+res.score[1])+' · '+((res.score[0]+res.score[1])%2?'單':'雙')+'</div>':badge('待核對比分','gray');
  const status=c.promoScope!=='SCORE'?badge('活動市場待確認','amber'):c.primaryHit===true?badge('主推命中',''):c.primaryHit===false?badge('主推未中','amber'):res?badge('無原正比，不計','gray'):badge('待賽／待核對','gray');
  return '<tr><td><span class="muted">'+esc(c.competition)+'</span><div><strong>'+esc(c.home)+' vs '+esc(c.away)+'</strong></div><div class="muted">'+esc(c.matchDate)+'（當地）'+(date?' · 台灣 '+esc(date):'')+'</div></td><td>'+pred+candidate+'</td><td>'+actual+'</td><td>'+status+(c.candidateHit===true?'<div class="muted">曾列於其他候選</div>':'')+'</td><td>'+esc(c.note)+'<div class="muted">回報 '+esc(c.reportedOn)+'</div><details><summary>紀錄依據</summary><div style="padding:0 12px 12px" class="muted">'+esc(c.evidence)+'<br>'+esc(c.id)+'</div></details>'+link(res?.source,res?.origin||'核對比分')+(c.fixtureSource?' '+link(c.fixtureSource,'核對賽程'):'')+'</td></tr>';
 }
 function section(title,list){
  return '<section class="panel"><h2>'+esc(title)+'</h2><div class="tablewrap"><table><thead><tr><th>賽事 / 日期</th><th>原主推比分</th><th>實際 90 分鐘比分</th><th>對答案</th><th>備註／來源</th></tr></thead><tbody>'+list.map(matchRow).join('')+'</tbody></table></div></section>';
 }
 function view(){
  if(location.hash!=='#promo-score')return;
  const app=document.getElementById('app');if(!app)return;
  const list=rows(),s=summary(list);
  const metric=(name,value,caption)=>'<div class="card"><div class="muted">'+esc(name)+'</div><div class="metric">'+esc(value)+'</div><div class="muted">'+esc(caption)+'</div></div>';
  app.innerHTML='<div class="heading"><div><h1>返還投注比分追蹤</h1><p class="sub">網站活動指定場次 · 原始主推與實際比分獨立記錄</p></div></div><div class="grid kpis">'+metric('已回報正比活動場次',s.tracked+' 場','含 '+s.pending+' 場未取得比分')+metric('已核對90分鐘比分',s.settled+' 場','不含活動市場待確認與未完賽')+metric('主推比分命中',s.eligible?s.hits+'/'+s.eligible:'—','僅有原始主推與實際比分者計入')+'</div><div class="notice">活動資訊來自使用者回報，網站條款未獨立核實。歷史回顧不重跑，不把其他候選當主推命中；小樣本不能證明網站預知賽果或未來有可利用優勢。</div>'+section('正比返還指定場次',list.filter(c=>c.promoScope==='SCORE'))+(s.unconfirmed?section('其他返還活動 · 市場／場次對應待確認（不計入統計）',list.filter(c=>c.promoScope!=='SCORE')):'')+'<div class="panel"><h2>記錄規則</h2><p class="muted">新增賽前原主推時保留時間與來源；完賽後追加90分鐘比分、來源與檢討。超級盃延長賽／十二碼須獨立記錄。與正式模型、我的單雙績效分開。最後建立紀錄：'+esc(dataset.updated_on)+'。</p></div>';
  const crumb=document.getElementById('crumb');if(crumb)crumb.textContent='研究與追溯 / 返還投注比分追蹤';
 }
 window.PROMO_SCORE_RESEARCH=Object.freeze({rows,summary,view});
 // Matches existing verified-results overlay pattern: core hash render runs first.
 window.addEventListener('hashchange',()=>setTimeout(view,0));
 view();
})();
