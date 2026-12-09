'use strict';
(() => {
  const P=GiftProgress,C=Catalog,L=Labels,{t,w}=L;
  const $=id=>document.getElementById(id),ids=[599,600,601];
  const pages=['sim','bag','history','stats'],navIcons=['redeem','backpack','history','monitoring'];
  const pageNames=()=>[t('模拟器','Simulator'),t('背包','Backpack'),t('历史','History'),t('统计','Statistics')];
  const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const icon=(name,cls='')=>'<svg class="icon '+cls+'" aria-hidden="true"><use href="#ic-'+name+'"></use></svg>';
  const sprite=(url,cls='')=>'<img class="sprite '+cls+'" alt="" src="'+esc(url)+'" draggable="false">';
  const itemImg=(id,cls='')=>sprite(C.itemPath(id),cls);
  const action=(key,value='')=>'data-action="'+key+'" data-value="'+esc(value)+'"';
  const button=(key,value,label,cls='btn',mark='',attrs='')=>'<button type="button" class="'+cls+'" '+action(key,value)+' '+attrs+'>'+ (mark?icon(mark):'')+esc(label)+'</button>';
  const chip=(key,value,label,active)=>button(key,value,label,'segment','', 'aria-pressed="'+active+'"');
  const rank=(n,label=L.tier(n))=>'<span class="rank-label r'+n+'">'+esc(label)+'</span>';
  const pct=v=>Number(v.toFixed(2)).toLocaleString(L.lang==='en'?'en-US':'zh-CN')+'%';
  const fmt=n=>Number(n).toLocaleString(L.lang==='en'?'en-US':'zh-CN');
  const progress=()=>new Set(Run.state.done),seen=()=>new Set(Run.state.seen);
  const getSession=(key,fallback)=>{try{return sessionStorage.getItem(key)||fallback;}catch{return fallback;}};
  const setSession=(key,value)=>{try{sessionStorage.setItem(key,value);}catch{}};
  let source=getSession('terra-gift-source','king');if(!P.names[source])source='king';
  let id=+getSession('terra-gift-box',600);
  if(!P.groups[id]?.includes(source))id=ids.find(i=>P.groups[i].includes(source));
  const remembered={};let page=pages.includes(location.hash.slice(1))?location.hash.slice(1):'sim';
  let ready=false,loadError=false,busy=false,historyView='events',statType='run',statId=id;
  let sheet='',sheetFocus=null,stageFilter='all',poolCat='',poolJob='',poolNeedle='',poolData=[];
  let batchN=100,lastBatch=null,lastRecord=null,useGift=null,poolInfo=null;
  const sound=new Audio('sounds/Item_4.wav');sound.preload='auto';
  function audio(){try{sound.currentTime=0;sound.play()?.catch(()=>{});}catch{}}
  function announce(text){$('announce').textContent=text;}
  function select(box,stage){
    id=Number(box);source=stage;remembered[id]=stage;statId=id;
    setSession('terra-gift-box',id);setSession('terra-gift-source',stage);
  }
  function setGift(v){const next=Number(v);select(next,P.groups[next].includes(source)?source:remembered[next]||C.stageOrder.find(s=>P.groups[next].includes(s)));}
  function ensureSource(stage){select(P.groups[id].includes(stage)?id:ids.find(i=>P.groups[i].includes(stage)),stage);}
  function nav() {
    const labels=pageNames(),html=pages.map((p,i)=>'<button class="nav-tab" '+action('nav',p)+(page===p?' aria-current="page"':'')+'><span class="nav-icon">'+icon(navIcons[i])+'</span>'+labels[i]+'</button>').join('');
    for(const n of ['topNav','bottomNav']){$(n).innerHTML=html;$(n).setAttribute('aria-label',t('主导航','Main navigation'));}
    $('language').innerHTML=icon('translate')+'<span>'+t('EN','中文')+'</span>';
    $('language').setAttribute('aria-label',t('Switch to English','切换为中文'));
    $('wiki').setAttribute('aria-label',t('返回 Terraria Vanilla+ Wiki','Back to the Terraria Vanilla+ Wiki'));
    document.documentElement.lang=L.lang==='zh'?'zh-CN':'en';
    document.title=t('礼盒模拟器','Gift Simulator')+' · Terraria Vanilla+';
  }
  function renderHero(){
    const h=$('hero');h.classList.toggle('compact',page!=='sim');
    if(page!=='sim'){h.innerHTML='<h1>'+pageNames()[pages.indexOf(page)]+'</h1>';return;}
    const n=Run.state.done.length,total=C.stageOrder.length;
    h.innerHTML='<h1>'+t('礼盒模拟器','Gift Simulator')+'</h1><div class="hero-progress"><span>'+t('阶段进度','Stage progress')+'</span><span class="progress-track" aria-hidden="true"><i style="width:'+100*n/total+'%"></i></span><b>'+n+' / '+total+'</b></div>';
  }
  function giftTabs() {
    return '<div class="gift-tabs" role="group" aria-label="'+t('选择礼盒','Choose a gift box')+'">'+ids.map(b=>'<button class="gift-tab" '+action('gift',b)+' aria-pressed="'+(b===id)+'">'+itemImg(b)+'<span>'+L.box(b)+'</span></button>').join('')+'</div>';
  }
  function stageButton(s,all=false){
    const done=Run.state.done.includes(s),locked=P.missing(progress(),s).length>0;
    const current=s===source,main=C.mainline.has(s),label=L.stage(s);
    const state=done?t('已完成','Completed'):locked?t('有前置条件','Prerequisites required'):t('可领取','Available');
    const indi=current?'check_circle':done?'done_all':locked?'lock':'';
    return '<button '+action(all?'chooseStage':'stage',s)+' class="stage-btn'+(current?' active':'')+'" aria-pressed="'+current+'" aria-label="'+esc(label+' · '+state+(main?t(' · 主线必打',' · Main progression'):''))+'" title="'+esc(label+' · '+state+(main?t(' · 主线必打',' · Main progression'):''))+'">'+sprite(C.stagePath(s))+'<span>'+esc(label)+'</span>'+(main?icon('local_fire_department','flame'):'')+(indi?icon(indi==='done_all'?'check':indi,'indicator'):'')+'</button>';
  }
  function empty(img,title,detail=''){
    return '<div class="empty">'+itemImg(img)+'<strong>'+esc(title)+'</strong>'+(detail?'<p class="small">'+esc(detail)+'</p>':'')+'</div>';
  }
  function targetStatus(){
    const held=!!Run.box(id,source),done=Run.state.done.includes(source),missing=P.missing(progress(),source);
    if(held)return {badge:t('待开启','Ready to open'),cta:t('开启礼盒','Open box'),act:'open',mark:'redeem'};
    if(done)return {badge:t('已完成','Completed'),cta:t('本阶段已开启','Already opened'),mark:'check'};
    if(missing.length)return {badge:t('未解锁','Locked'),cta:t('尚未解锁','Stage locked'),mark:'lock',missing};
    return {badge:t('可领取','Available'),cta:t('领取礼盒','Claim box'),act:'claim',mark:'inventory_2'};
  }
  function gates(keys){
    const special={hard:L.stage('wall'),evil:w('任意邪恶 Boss'),mech:w('任意机械 Boss'),mech_all:w('全部机械 Boss')};
    return keys.map(k=>special[k]||L.stage(k)||k).join(t('、',', '));
  }
  function simulator(){
    const s=targetStatus(),m=Run.state.mode;
    const stages=C.stageOrder.filter(k=>P.groups[id].includes(k));
    const title=t('奖励阶段','Reward stages');
    const modes=id===599?'<section class="subsection"><div class="section-head"><h2>'+t('职业','Class')+'</h2></div><div class="segments" role="group" aria-label="'+t('选择职业','Choose a class')+'">'+C.modeNames.map(v=>chip('mode',v,w(v),m===v)).join('')+'</div></section>':'';
    return '<div class="workspace"><div class="setup"><section><div class="section-head"><h2>'+t('选择礼盒','Choose a box')+'</h2></div>'+giftTabs()+'</section>'+modes+
      '<section class="subsection stage-section"><div class="section-head"><h2>'+title+'</h2><button class="linkbtn" '+action('stages')+'>'+t('全部阶段','All stages')+icon('chevron_right')+'</button></div><div class="stage-grid">'+stages.map(k=>stageButton(k)).join('')+'</div><button class="stage-mobile" '+action('stages')+'>'+sprite(C.stagePath(source))+'<span><span class="small">'+title+'</span><b>'+esc(L.stage(source,id))+'</b></span>'+icon('expand_more')+'</button></section></div>'+
      '<aside class="console"><div class="console-head"><h2>'+t('开盒台','Opening station')+'</h2><span class="status">'+icon(s.mark==='lock'?'lock':s.mark==='check'?'check_circle':'package_2')+s.badge+'</span></div><div class="console-display">'+
      (id===599?'<button class="emblem" data-cycle="true" aria-label="'+t('双击礼盒切换职业','Double-click the box to cycle class')+'" title="'+t('双击切换职业','Double-click to cycle class')+'">'+itemImg(id)+'</button>':'<div class="emblem">'+itemImg(id)+'</div>')+
      '<h3>'+L.box(id)+'</h3><p>'+esc(L.stage(source,id))+(id===599?' · '+w(m):'')+'</p></div>'+
      (s.missing?'<p class="gate-note">'+t('前置条件 · ','Requires · ')+esc(gates(s.missing))+'</p>':'')+'<div class="action-row">'+button(s.act||'none','',s.cta,'btn primary',s.mark,s.act?'':'disabled')+button('pool','',t('查看奖池','Loot pool'),'btn secondary','layers')+'</div>'+
      '<div class="console-foot"><button class="util-link" '+action('batchSetup')+'>'+icon('science')+t('批量模拟','Batch simulation')+'<span class="end">×'+batchN+'</span>'+icon('chevron_right')+'</button></div></aside></div>';
  }
  function row(i,{sub='',quantity=true,icons=null}={}){
    return '<div class="item-row">'+(icons||itemImg(i.item_id,'list-icon'))+'<div class="item-info"><b>'+esc(L.item(i))+'</b>'+(sub?'<small>'+esc(sub)+'</small>':'')+'</div>'+(quantity?'<span class="quantity">×'+fmt(i.quantity||1)+'</span>':'')+'</div>';
  }
  function bagView(){
    const items=Run.state.items.slice().sort((a,b)=>a.item_id-b.item_id),boxes=Run.state.boxes;
    const grants=boxes.map(x=>'<button class="item-row" '+action('use',x.id+':'+x.source)+'>'+itemImg(x.id,'list-icon')+'<span class="item-info"><b>'+L.box(x.id)+'</b><small>'+esc(L.stage(x.source,x.id))+'</small></span>'+icon('chevron_right')+'</button>').join('');
    const report=button('export','',t('导出数据','Export data'),'btn secondary','download');
    return '<section class="view-panel"><div class="toolbar"><h2>'+t('物品','Items')+' <span class="small">'+items.length+'</span></h2>'+report+'</div>'+
      (grants?'<div class="group"><div class="category-head"><h3>'+t('待开启礼盒','Unopened boxes')+'</h3></div><div class="ledger">'+grants+'</div></div>':'')+
      (items.length?'<div class="group ledger">'+items.map(i=>row(i,{sub:'ID '+i.item_id+' · '+(i.tier?L.tier(i.tier):w('煤球'))})).join('')+'</div>':!boxes.length?empty(5343,t('背包为空','Your backpack is empty'),t('领取阶段礼盒后，可在这里查看礼盒和奖励。','Claim a stage box to see it and its rewards here.')):'')+
      '<div class="section-end">'+button('resetPrompt','',t('清空背包与进度','Reset backpack and progress'),'linkbtn danger','delete',Run.state.done.length||Run.state.seen.length||items.length||boxes.length||Object.keys(Run.state.stats).length?'':'disabled')+'</div></section>';
  }
  function history(){
    const events=Run.state.journal.slice().reverse(),list=Run.state.seen.slice().sort((a,b)=>a-b);
    const opts='<div class="toolbar"><div class="segments">'+chip('historyView','events',t('开盒记录','Openings'),historyView==='events')+chip('historyView','items',t('永久装备','Permanent gear'),historyView==='items')+'</div>'+button('export','',t('导出数据','Export data'),'btn secondary','download')+'</div>';
    if(historyView==='items')return opts+(list.length?'<div class="ledger">'+list.map(item_id=>row(Run.state.items.find(i=>i.item_id===item_id)||{item_id},{sub:'ID '+item_id+' · '+w('已获得'),quantity:false})).join('')+'</div>':empty(599,t('暂无永久装备记录','No permanent gear recorded')));
    return opts+(events.length?events.map(v=>'<details class="log-row"><summary><b>'+L.box(v.id)+'</b> · '+esc(L.stage(v.source,v.id))+' <span class="meta">'+new Date(v.time).toLocaleString(L.lang==='en'?'en-US':'zh-CN')+'</span></summary>'+resultBody(v)+'</details>').join(''):empty(600,t('暂无开盒记录','No openings recorded'),t('新开启的礼盒会记录在这里。已有存档的装备可在「永久装备」查看。','New openings appear here. Gear from earlier saves is listed under Permanent gear.')));
  }
  function table(cat,counts,theory,n) {
    const body=[1,2,3,4,0].map((tier,i)=>'<tr><td>'+rank(tier,!tier&&cat==='武器'?w('煤球'):L.tier(tier))+'</td><td>'+fmt(counts[i])+'</td><td>'+(n?pct(counts[i]*100/n):'—')+'</td><td>'+pct(theory[i])+'</td></tr>').join('');
    return '<section class="data-block"><h3>'+esc(L.cat(cat))+'</h3><div class="table-wrap"><table><thead><tr><th>'+t('稀有度','Rarity')+'</th><th>'+t('次数','Hits')+'</th><th>'+t('实际','Observed')+'</th><th>'+t('理论','Theory')+'</th></tr></thead><tbody>'+body+'</tbody></table></div></section>';
  }
  function stats() {
    const a=C.adapters[statId],s=Run.state.stats[statType+'-'+statId],n=s?.n||0;
    const stage=P.groups[statId].includes(source)?source:C.stageOrder.find(k=>P.groups[statId].includes(k));
    const theory=n?s.expected.map(row=>row.map(v=>v*100/n)):a.theory(Run.context(statId,stage),seen());
    return '<section><div class="toolbar"><div class="segments">'+chip('statType','run',t('角色开盒','Character'),statType==='run')+chip('statType','batch',t('批量模拟','Simulation'),statType==='batch')+'</div><select class="stats-select" id="statBox" aria-label="'+t('礼盒','Gift box')+'">'+ids.map(i=>'<option value="'+i+'" '+(statId===i?'selected':'')+'>'+L.box(i)+'</option>').join('')+'</select></div><div class="metrics-head"><strong>'+fmt(n)+' '+t('次开启','openings')+'</strong>'+button('export','',t('导出数据','Export data'),'linkbtn','download')+'</div><p class="data-note">'+(n?t('各类别以开启次数为分母。理论值按每次开启时的奖池、职业和历史加权。','Each category uses openings as its denominator. Theory averages the odds for the stage, class and history of each opening.'):t('尚无样本。当前理论预览 · ','No samples yet. Theory preview · ')+L.stage(stage,statId)+(statId===599?' · '+w(Run.state.mode):''))+'</p>'+
      a.cats.map((cat,c)=>table(cat,s?.counts[c]||[0,0,0,0,0],theory[c],n)).join('')+'</section>';
  }
  function render(){
    nav();renderHero();
    $('content').setAttribute('aria-busy',String(!ready&&!loadError));
    if(ready)$('content').innerHTML=({sim:simulator,bag:bagView,history,stats})[page]();
    else if(loadError)$('content').innerHTML='<p class="warning">'+t('奖池加载失败，请确认解压了完整目录后重试。','Could not load the loot pools. Extract the complete ZIP and retry.')+'</p>'+button('reload','',t('重新加载','Reload'),'btn tonal');
    else $('content').innerHTML='<p class="loading">'+t('正在加载奖池…','Loading loot pools…')+'</p>';
    $('storageWarning').hidden=Run.usable;$('storageWarning').textContent=t('当前浏览器无法保存进度，请在离开前导出数据。','Browser storage is unavailable. Export your data before leaving.');
  }
  function reFocus(key,value){
    const matches=[...document.querySelectorAll('[data-action]')];
    const target=matches.find(b=>b.dataset.action===key&&(value===undefined||b.dataset.value===String(value))&&b.getClientRects().length&&!b.disabled);
    target?.focus({preventScroll:true});return Boolean(target);
  }
  function go(p){
    if(!pages.includes(p))return;page=p;render();window.scrollTo(0,0);
    if(location.hash!=='#'+p)try{window.history.replaceState(null,'','#'+p);}catch{}
  }
  function modal(kind,title,meta,body,foot=''){
    const d=$('sheet'),fresh=!d.open;
    if(fresh){const node=document.activeElement;sheetFocus=node?.dataset.action?[node.dataset.action,node.dataset.value]:null;}
    sheet=kind;$('sheetTitle').textContent=title;$('sheetMeta').textContent=meta||'';
    $('sheetClose').setAttribute('aria-label',t('关闭','Close'));$('sheetBody').innerHTML=body;$('sheetFoot').innerHTML=foot;$('sheetBody').scrollTop=0;
    if(fresh)d.showModal();$('sheetClose').focus({preventScroll:true});
  }
  function close(){if($('sheet').open)$('sheet').close();}
  function ok(){return button('close','',t('完成','Done'),'btn primary','check');}
  function stagesDialog(){
    const group=(key,zh,en,items)=>'<section class="group"><div class="category-head"><h3>'+t(zh,en)+'</h3></div><div class="stage-picker">'+items.filter(s=>stageFilter==='all'||P.groups[id].includes(s)).map(s=>stageButton(s,true)).join('')+'</div></section>';
    modal('stages',t('选择奖励阶段','Choose a stage'),'', '<div class="segments">'+chip('stageFilter','all',t('全部阶段','All stages'),stageFilter==='all')+chip('stageFilter','current',L.box(id),stageFilter==='current')+'</div>'+group('pre','困难模式之前','Pre-Hardmode',C.stageOrder.slice(0,10))+group('post','困难模式','Hardmode',C.stageOrder.slice(10)));
  }
  function resultBody(rec){
    return rec.groups.map(g=>{
      const txt=L.note(g),tier=g.tier;
      return '<section class="group reward-group r'+tier+'"><div class="category-head"><h3>'+esc(L.cat(g.cat))+'</h3>'+(g.cat==='coal'||(!tier&&g.items.some(i=>i.item_id===1922))?'<span class="rank-label r0">'+w('煤球')+'</span>':rank(tier))+'</div>'+
      (g.items.length?g.items.map(i=>row(i,{sub:'ID '+i.item_id+(i.mount_id!==undefined?' · '+w('坐骑')+' ID '+i.mount_id:'')+(i.category?' · '+L.cat(i.category):'')+(i.previouslySeen?t(' · 已获得过',' · Previously obtained'):'')})).join(''):'<p class="meta">'+t('本次该类别无奖励','No drop in this category')+'</p>')+(txt?'<p class="meta">'+esc(txt)+'</p>':'')+'</section>';
    }).join('');
  }
  function resultDialog(r){lastRecord=r;modal('result',t('获得奖励','Rewards received'),L.box(r.id)+' · '+L.stage(r.source,r.id)+(r.job?' · '+w(r.job)+(r.mode==='随机'?' ('+w(r.mode)+')':''):''),resultBody(r),ok());}
  function poolContent(){
    const available=poolData.filter(g=>!poolJob||g.job===poolJob);
    const choices=[...new Set(available.map(g=>g.cat))];if(!choices.includes(poolCat))poolCat=choices[0];
    const jobButtons=poolInfo.id===599&&poolInfo.mode==='随机'?'<div class="filterbar">'+C.modeNames.slice(1).map(j=>chip('poolJob',j,w(j),poolJob===j)).join('')+'</div>':'';
    const choicesHtml='<div class="filterbar">'+choices.map(c=>chip('poolCat',c,L.cat(c),poolCat===c)).join('')+'</div>';
    return '<label class="search-box">'+icon('search')+'<input type="search" id="poolSearch" aria-label="'+t('搜索当前类别','Search this category')+'" placeholder="'+t('搜索当前类别的名称或 ID','Search this category by name or ID')+'" value="'+esc(poolNeedle)+'"></label>'+jobButtons+choicesHtml+(poolCat==='配套弹药'?'':'<p class="data-note">'+t('百分比表示该类别抽到这一档的概率。','Percentages show the chance of rolling each rarity in this category.')+'</p>')+'<div id="poolList">'+poolList()+'</div>';
  }
  function poolList(){
    const sections=poolData.filter(g=>(!poolJob||g.job===poolJob)&&g.cat===poolCat),needle=poolNeedle.trim().toLowerCase(),blocks=[];
    for(const group of sections){
      if(group.refill)blocks.push('<p class="data-note">'+t('永久武器已耗尽，当前为弹药补给。','Permanent weapons exhausted. Ammunition refill is active.')+'</p>');
      for(const s of group.sections){
        const rows=[];
        for(const {i,reason} of s.items){
          const ids=i.part_ids?Object.values(i.part_ids).flat():[i.item_id];
          const name=L.item(i),idText=ids.join(' / ');
          if(needle&&![name,i.name,i.name_en,idText].some(x=>String(x||'').toLowerCase().includes(needle)))continue;
          const note='ID '+idText+(reason?' · '+w(reason):'');
          rows.push(row(i,{sub:note,quantity:(i.quantity||0)>1,icons:'<span class="stack-icons">'+ids.map(v=>itemImg(v)).join('')+'</span>'}));
        }
        if(!rows.length)continue;
        const header=s.weapon?esc(L.item(s.weapon))+' · '+(s.all?t('全部附赠','All included'):t('随机一组','One random stack')):rank(s.tier,s.tier?L.tier(s.tier):w('煤球'))+'<span>'+pct(s.prob)+'</span>'+(s.parts?'<span class="meta">'+s.parts+t(' 个不同部位',' distinct slots')+'</span>':'');
        blocks.push('<section class="pool-block"><h4>'+header+'</h4><div class="pool-list">'+rows.join('')+'</div></section>');
      }
    }
    return blocks.join('')||'<p class="data-note">'+t('当前没有匹配物品','No matching items')+'</p>';
  }
  function poolDialog(fresh=false){
    if(fresh){
      poolInfo=Run.context(id,source);poolData=C.adapters[id].pool(poolInfo,seen());poolJob=id===599?(poolInfo.mode==='随机'?'战士':poolInfo.mode):'';
      poolCat='';poolNeedle='';
    }
    const preview=P.missing(progress(),source).length?t(' · 阶段预览',' · Stage preview'):'';
    modal('pool',t('查看奖池','Loot pool'),L.box(id)+' · '+L.stage(source,id)+preview,poolContent());
  }
  function batchSetup(){
    modal('batchSetup',t('批量模拟','Batch simulation'),L.box(id)+' · '+L.stage(source,id)+(id===599?' · '+w(Run.state.mode):''),'<p class="data-note">'+t('每次从相同的阶段、职业和获取历史独立抽取。结果计入模拟统计，角色背包和阶段进度保留。','Each trial starts with the same stage, class and item history. Results count toward simulation statistics only.')+'</p><div class="segments">'+[10,100].map(n=>chip('batchN',n,'×'+n,batchN===n)).join('')+'</div>',button('batchGo','',t('模拟 ','Simulate ')+batchN+t(' 次',' draws'),'btn primary','casino'));
  }
  function batchDialog(r){
    const a=C.adapters[r.id];
    modal('batchResult',t('模拟结果','Simulation results'),L.box(r.id)+' · '+L.stage(r.source,r.id)+' · ×'+r.n,
      '<p class="result-notice">'+t('每个类别以 ','Each category uses ')+r.n+t(' 次模拟为分母。下方物品数量为本批合计。',' trials. Item quantities below are batch totals.')+'</p>'+
      '<div class="group"><div class="category-head"><h3>'+t('物品汇总','Items received')+'</h3><small>'+r.items.length+t(' 项',' entries')+'</small></div><div class="ledger">'+r.items.map(i=>row(i,{sub:(i.tier?L.tier(i.tier):w('煤球'))+' · ID '+i.item_id})).join('')+'</div></div>'+
      a.cats.map((cat,c)=>table(cat,r.counts[c],r.theory[c],r.n)).join(''),button('exportBatch','',t('导出本批','Export batch'),'btn secondary','download')+ok());
  }
  function resetPrompt(){modal('reset',t('清空背包与进度？','Reset this character?'),'', '<p>'+t('将删除背包、已领取阶段、获取历史和模拟统计。可先导出当前数据。','This clears the backpack, stage claims, acquisition history and simulation statistics. You can export your data first.')+'</p>',button('export','',t('导出数据','Export data'),'btn secondary','download')+button('reset','',t('确认清空','Reset all'),'btn tonal','delete'));}
  function exportData(batch=false){
    const data=batch?lastBatch:{...Run.state,exportedAt:new Date().toISOString()};
    if(!data)return;
    const url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json;charset=utf-8'})),a=document.createElement('a');
    a.href=url;a.download='terra_gift_'+(batch?'batch':'save')+'_'+new Date().toISOString().slice(0,10)+'.json';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1500);
  }
  function useDialog(){
    const x=useGift;modal('use',L.box(x.id),L.stage(x.source,x.id),'<div class="empty">'+itemImg(x.id)+(x.id===599?'<strong>'+w(Run.state.mode)+'</strong>':'')+'</div>',button('useOpen','',t('开启礼盒','Open box'),'btn primary','redeem'));
  }
  async function openBox(b,s){
    if(busy)return;busy=true;
    try {
      const r=await Run.change(()=>Run.open(b,s));
      if(!r){close();render();return;}
      audio();document.querySelector('.emblem')?.classList.add('opening');
      if(!matchMedia('(prefers-reduced-motion: reduce)').matches)await new Promise(resolve=>setTimeout(resolve,220));
      select(b,s);render();resultDialog(r);
    }catch(e){console.error(e);announce(t('开启失败，请重试。','Could not open the box. Try again.'));}
    finally{busy=false;}
  }
  document.addEventListener('input',e=>{if(e.target.id==='poolSearch'){poolNeedle=e.target.value;$('poolList').innerHTML=poolList();}});
  document.addEventListener('change',e=>{if(e.target.id==='statBox'){statId=+e.target.value;render();$('statBox').focus();}});
  document.addEventListener('click',async e=>{
    const b=e.target.closest('[data-action]');if(!b||b.disabled)return;
    const k=b.dataset.action,v=b.dataset.value;if(busy)return;
    if(k==='nav'){e.preventDefault();go(v);reFocus('nav',v);return;}
    if(k==='language'){L.toggle();render();return;}
    if(k==='reload'){location.reload();return;}if(!ready)return;
    switch(k){
      case 'gift':setGift(v);render();document.querySelector('.emblem')?.classList.add('swap');reFocus(k,v);break;
      case 'stage':ensureSource(v);render();reFocus(k,v);break;
      case 'stages':stageFilter='all';stagesDialog();break;
      case 'chooseStage':ensureSource(v);close();render();break;
      case 'stageFilter':stageFilter=v;stagesDialog();reFocus(k,v);break;
      case 'mode':await Run.change(()=>Run.setMode(v));render();reFocus(k,v);document.querySelector('.emblem')?.classList.add('swap');break;
      case 'claim':{
        const selected=id,stage=source;
        const granted=await Run.change(()=>Run.claim(selected,stage));render();if(selected===id&&stage===source)reFocus('open');
        if(granted)announce(t('礼盒已领取，可以开启。','Box claimed. Ready to open.'));break;
      }
      case 'open':await openBox(id,source);break;
      case 'pool':poolDialog(true);break;
      case 'poolCat':poolCat=v;poolDialog();reFocus(k,v);break;
      case 'poolJob':poolJob=v;poolDialog();reFocus(k,v);break;
      case 'batchSetup':batchSetup();break;
      case 'batchN':batchN=+v;batchSetup();reFocus(k,v);break;
      case 'batchGo':
        busy=true;b.disabled=true;
        try{lastBatch=await Run.change(()=>Run.batch(id,source,batchN));audio();render();batchDialog(lastBatch);}
        finally{busy=false;}break;
      case 'close':close();break;
      case 'use':{const [boxID,stage]=v.split(':');useGift={id:+boxID,source:stage};useDialog();break;}
      case 'useOpen':await openBox(useGift.id,useGift.source);break;
      case 'historyView':historyView=v;render();reFocus(k,v);break;
      case 'statType':statType=v;render();reFocus(k,v);break;
      case 'export':exportData();break;
      case 'exportBatch':exportData(true);break;
      case 'resetPrompt':resetPrompt();break;
      case 'reset':await Run.change(()=>Run.reset());select(600,'king');lastBatch=null;lastRecord=null;close();render();break;
    }
  });
  let tapped=-Infinity;
  document.addEventListener('click',async e=>{
    if(!e.target.closest('[data-cycle]')||busy)return;
    const now=performance.now();if(e.detail===0||now-tapped<450){
      await Run.change(()=>Run.setMode(C.modeNames[(C.modeNames.indexOf(Run.state.mode)+1)%C.modeNames.length]));render();
      announce(w(Run.state.mode));document.querySelector('[data-cycle]')?.focus({preventScroll:true});tapped=-Infinity;
    }else tapped=now;
  });
  let touch=null;
  document.addEventListener('touchstart',e=>{touch=e.target.closest('.gift-tabs')?[e.touches[0].clientX,e.touches[0].clientY]:null;},{passive:true});
  document.addEventListener('touchend',e=>{if(!touch)return;const dx=e.changedTouches[0].clientX-touch[0],dy=e.changedTouches[0].clientY-touch[1];touch=null;if(Math.abs(dx)>65&&Math.abs(dx)>Math.abs(dy)*2){setGift(ids[Math.max(0,Math.min(2,ids.indexOf(id)+(dx<0?1:-1)))]);render();}},{passive:true});
  $('sheet').addEventListener('close',()=>{sheet='';if(!sheetFocus||!reFocus(...sheetFocus)){if(page==='sim')reFocus('pool');else reFocus('nav',page);}sheetFocus=null;});
  $('sheet').addEventListener('click',e=>{if(e.target!==$('sheet'))return;const r=$('sheet').getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)close();});
  window.addEventListener('hashchange',()=>{if(pages.includes(location.hash.slice(1)))go(location.hash.slice(1));});
  window.addEventListener('storage',e=>{if(e.key!==P.key)return;Run.restore();render();if(sheet==='pool')poolDialog(true);if(sheet==='use'&&!Run.box(useGift.id,useGift.source))close();});
  $('wiki').addEventListener('click',async e=>{
    if(e.button||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
    const url=e.currentTarget.href,online='https://lei1737524550.github.io/terraria-vanilla-plus/index.html#home';
    if(location.hostname==='lei1737524550.github.io')return;
    e.preventDefault();
    if(/^(file|content):$/.test(location.protocol)){location.href=online;return;}
    try{location.href=(await fetch(url,{method:'HEAD'})).ok?url:online;}catch{location.href=online;}
  });
  render();C.load().then(()=>{ready=true;render();}).catch(e=>{loadError=true;console.error(e);render();});
})();
