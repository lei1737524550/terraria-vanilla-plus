
// Keep an untranslated copy for lossless exports after switching languages.
const exportSource = document.documentElement.cloneNode(true);
const articleId = document.documentElement.dataset.article || '';
let replacementPending = false;

async function exportHtml() {
 try {
 const output = exportSource.cloneNode(true);
 const current = activePage.id;
 const wholeWiki = current === 'home';
 if (!wholeWiki) {
  output.dataset.article = current;
  for (const section of output.querySelectorAll('main > section')) {
   if (section.id !== current) section.remove();
  }
  const title = output.querySelector('main > section h2');
  if (title) {
   const tabTitle = output.querySelector('title');
   tabTitle.textContent = title.textContent + ' · Terraria Vanilla+ Wiki';
   tabTitle.dataset.en = (title.dataset.en || title.textContent) + ' · Terraria Vanilla+ Wiki';
  }
 }
 output.dataset.defaultLang = currentLang;
 // Inline the split resources so the existing HTML export/import workflow remains usable.
 for (const resource of output.querySelectorAll('[data-export-inline]')) {
  const attr = resource.localName === 'link' ? 'href' : 'src';
  const path = resource.getAttribute(attr);
  const response = await fetch(new URL(path, document.baseURI));
  if (!response.ok) throw new Error('HTTP '+response.status+': '+path);
  let code = await response.text();
  const inline = document.createElement(resource.localName === 'link' ? 'style' : 'script');
  if (resource.localName === 'link') code = code.replaceAll('url("../wiki/', 'url("assets/wiki/');
  inline.textContent = code;
  if (resource.localName === 'script') inline.dataset.wikiResource = path;
  resource.replaceWith(inline);
 }
 // On standalone exports the main script executes after the announcement loader.
 const mainScript = output.querySelector('script[data-wiki-resource="assets/js/wiki.js"]');
 if (mainScript) output.querySelector('body').append(mainScript);
 if (wholeWiki && window.VanillaAnnouncements) {
  const snapshot = await window.VanillaAnnouncements.snapshot();
  if (snapshot) {
   const data = document.createElement('script');
   data.type = 'application/json'; data.id = 'announcement-snapshot';
   data.textContent = JSON.stringify(snapshot).replaceAll('<','\\u003c');
   output.querySelector('#announcement-snapshot')?.remove();
   output.querySelector('head').append(data);
  }
 }
 const filename = wholeWiki ? 'index.html' : current + '.html';
 const file = new Blob(['<!DOCTYPE html>\n', output.outerHTML], {type:'text/html;charset=utf-8'});
 const url = URL.createObjectURL(file);
 const link = document.createElement('a');
 link.href = url;
 link.download = filename;
 document.body.append(link);
 link.click();
 link.remove();
 setTimeout(() => URL.revokeObjectURL(url), 30000);
 } catch (error) {
  const message = tr('导出失败，请通过 HTTP 打开完整 Wiki。','Export failed. Open the complete Wiki over HTTP.')+' '+error.message;
  $('export-status').textContent = message;
  document.querySelector('.export-tools').hidden = false;
 }
}

function refreshReader() {
 const main = document.querySelector('main');
 const aside = document.getElementById('reader-toc');
 const article = activePage && activePage.id !== 'home';
 main.classList.toggle('reading', Boolean(article));
 const headings = article ? Array.from(activePage.querySelectorAll('h3[id], details[id]')) : [];
 const show = headings.length > 1;
 main.classList.toggle('has-toc', show);
 aside.hidden = !show;
 if (!show) return;
 const details = aside.querySelector('details');
 if (aside.dataset.page !== activePage.id) {
  details.open = window.matchMedia('(min-width:721px)').matches;
  aside.dataset.page = activePage.id;
 }
 const links = headings.map(heading => {
  const title = (heading.matches('details') ? heading.querySelector('summary') : heading).cloneNode(true);
  for (const icon of title.querySelectorAll('.sprite')) icon.remove();
  const link = document.createElement('a');
  link.href = '#' + heading.id;
  link.textContent = title.textContent.trim();
  return link;
 });
 aside.querySelector('nav').replaceChildren(...links);
}

function refreshExportTools() {
 const home = activePage?.id === 'home';
 $('export-wiki').hidden = !home;
 
 refreshReader();
 $('export-html').hidden = home;
 $('export-html').textContent = tr('导出本页 HTML','Export this page');
 document.querySelector('.export-tools').hidden = home && !replacementPending;
 $('replace-page').hidden = home || Boolean(articleId);
 $('export-status').textContent = replacementPending
  ? tr('已有条目替换。返回首页导出完整 Wiki 即可保存。','A page was replaced. Export the full Wiki from Home to save your changes.')
  : '';
}

function readReplacement(source, id) {
 // Parse inside an inert template and bring in only the article markup.
 const template = document.createElement('template');
 template.innerHTML = source;
 const sections = template.content.querySelectorAll('main > section');
 if (sections.length !== 1 || sections[0].id !== id || !sections[0].querySelector('h2')) {
  throw new Error(tr('请选择从本页导出的 HTML，条目 ID 必须一致。','Choose an HTML export of this page with the same section ID.'));
 }
 const section = sections[0];
 const tags = new Set('section h2 h3 h4 h5 h6 p div span a strong em i b small s u sub sup ul ol li dl dt dd blockquote hr br table caption thead tbody tfoot tr th td figure figcaption img video source details summary pre code label output input svg rect path line circle text g'.split(' '));
 const attrs = new Set('id class lang role alt width height loading decoding data-id data-en data-en-alt data-en-aria-label data-en-placeholder aria-hidden aria-label for placeholder type value min max step open scope colspan rowspan viewBox viewbox d x y x1 y1 x2 y2 cx cy r fill stroke stroke-width stroke-linejoin stroke-linecap stroke-dasharray opacity fill-opacity transform text-anchor'.split(' '));
 for (const el of [section, ...section.querySelectorAll('*')]) {
  if (!tags.has(el.localName) || (el.localName === 'input' && el.getAttribute('type') !== 'range')) {
   el.remove();
   continue;
  }
  for (const {name,value} of [...el.attributes]) {
   const goodLink = name === 'href' && el.localName === 'a' &&
    /^(#[\w.-]+|https?:\/\/[^\s]+|assets\/movies\/[\w.-]+\.mp4|terra_gift_simulator\/index\.html|remote_multiplayer\/index\.html)$/i.test(value);
   const goodImage = name === 'src' && el.localName === 'img' &&
    /^(assets\/items\/[\w.-]+\.png|data:image\/(?:webp|png|jpeg|gif);base64,[a-z\d+/=]+)$/i.test(value);
   const goodVideo = (el.localName === 'video' || el.localName === 'source') && ((name === 'src' && /^assets\/movies\/[\w.-]+\.mp4$/i.test(value)) || (el.localName === 'video' && ['controls','playsinline'].includes(name)) || (el.localName === 'video' && name === 'preload' && ['none','metadata'].includes(value)));
   const legendColor = name === 'style' && /^--c:#[a-f\d]{6}$/i.test(value);
   if (!attrs.has(name) && !goodLink && !goodImage && !goodVideo && !legendColor) el.removeAttribute(name);
   if ((name === 'fill' || name === 'stroke') && !/^(?:none|currentcolor|[a-z]+|#[a-f\d]{3,8})$/i.test(value)) el.removeAttribute(name);
  }
 }
 const otherIds = new Set([...document.querySelectorAll('[id]')].filter(el => !activePage.contains(el)).map(el => el.id));
 for (const el of [section, ...section.querySelectorAll('[id]')]) {
  if (!/^[\w.-]+$/.test(el.id) || otherIds.has(el.id)) {
   throw new Error(tr('条目含重复或无效的 ID。','This page contains a duplicate or invalid ID.'));
  }
  otherIds.add(el.id);
 }
 return section;
}

async function replaceArticle(file) {
 const previous = activePage;
 if (articleId || !file || previous.id === 'home') return;
 try {
  const source = await file.text();
  if (previous !== activePage) return;
  const imported = readReplacement(source, previous.id);
  const stored = exportSource.querySelector('main > section#' + previous.id);
  stored.replaceWith(imported.cloneNode(true));
  const live = document.importNode(imported, true);
  for (const svg of previous.querySelectorAll(".chart svg")) chartResize?.unobserve(svg);
  previous.replaceWith(live);
  observeCharts(live);
  // Unchanged nodes may already be displayed in English. Keep their original translations.
  collectTranslations(live, previous);
  setLanguage(currentLang, false);
  replacementPending = true;
  route({initial:true});
 } catch (error) {
  $('export-status').textContent = error.message;
 }
}

const langKey='terraria-vanilla-plus-language';
let currentLang=document.documentElement.dataset.defaultLang==='en'?'en':'zh-CN';
const requestedLanguage=new URLSearchParams(location.search).get('lang');
try { const saved=localStorage.getItem(langKey); if(saved) currentLang=saved==='en'?'en':'zh-CN'; } catch(e) {}
if(requestedLanguage==='en') currentLang='en';
if(requestedLanguage==='zh'||requestedLanguage==='zh-CN') currentLang='zh-CN';
const tr=(zh,en)=>currentLang==='en'?en:zh;
let translatedText=[];
let translatedAttrs=[];
function collectTranslations(root=document, old=null) {
 if (old) {
  translatedText=translatedText.filter(item=>!old.contains(item.el));
  translatedAttrs=translatedAttrs.filter(item=>!old.contains(item.el));
 }
 for (const el of root.querySelectorAll('[data-en]')) {
  if (!el.childElementCount) translatedText.push({el,zh:el.textContent,en:el.dataset.en});
 }
 for (const attr of ['alt','aria-label','placeholder']) {
  for (const el of root.querySelectorAll('[data-en-'+attr+']')) {
   translatedAttrs.push({el,attr,zh:el.getAttribute(attr),en:el.getAttribute('data-en-'+attr)});
  }
 }
}
collectTranslations();
function setLanguage(lang,remember=true){
 currentLang=lang==='en'?'en':'zh-CN';
 document.documentElement.lang=currentLang;
 for(const item of translatedText) item.el.textContent=tr(item.zh,item.en);
 for(const item of translatedAttrs) item.el.setAttribute(item.attr,tr(item.zh,item.en));
 const categoryCount = document.querySelectorAll('#home .module-group').length;
 const featureCount = document.querySelectorAll('#home .catalog .module-card').length;
 if (document.getElementById('category-count')) document.getElementById('category-count').textContent = tr(categoryCount+' 个分类',categoryCount+' categories');
 if (document.getElementById('feature-count')) document.getElementById('feature-count').textContent = tr(featureCount+' 项功能',featureCount+' features');
 document.getElementById('lang-zh').setAttribute('aria-pressed',String(currentLang!=='en'));
 document.getElementById('lang-en').setAttribute('aria-pressed',String(currentLang==='en'));
 if(remember){try{localStorage.setItem(langKey,currentLang)}catch(e){}; if(requestedLanguage){try{const u=new URL(location.href);u.searchParams.set('lang',currentLang==='en'?'en':'zh');history.replaceState(null,'',u)}catch(e){}}}
 for (const {required,render} of charts) if (required.every(id=>$(id))) render();
 const remoteLink = document.getElementById('remote-multiplayer-link');
 if (remoteLink) remoteLink.href = 'remote_multiplayer/index.html?lang=' + (currentLang === 'en' ? 'en' : 'zh');
 refreshExportTools();
}

const $=id=>document.getElementById(id), NS='http://www.w3.org/2000/svg';
const v=x=>1/(1-Math.min(x,.7)), g=x=>10/3+7*Math.asinh(12.7*(x-.7))/(3*Math.asinh(8.89)), m=x=>2*g(x), fmt=x=>x.toFixed(2)+'×';
function node(tag,attrs,txt){const e=document.createElementNS(NS,tag);Object.entries(attrs).forEach(([k,v])=>e.setAttribute(k,v));if(txt!==undefined)e.textContent=txt;return e}
function graph(id,xmax,ymax,xTicks,yTicks,lines,marks,xf,yf,xlabel,ylabel) {
 const svg = $(id);
 svg.replaceChildren();
 const width = Math.max(230, Math.min(760, Math.round(svg.clientWidth) || 640));
 const compact = width < 480;
 const height = compact ? 218 : 312;
 const left = compact ? 34 : 52, right = width - 19, top = 24, bottom = height - 47;
 svg.setAttribute('viewBox', '0 0 ' + width + ' ' + height);
 const X = x => left + (right-left)*x/xmax;
 const Y = y => bottom - (bottom-top)*y/ymax;
 const add = (tag, attrs, text) => svg.append(node(tag,attrs,text));
 for (const y of yTicks) {
  add('line',{x1:left,x2:right,y1:Y(y),y2:Y(y),class:'gridline'});
  add('text',{x:left-6,y:Y(y)+4,'text-anchor':'end'},yf(y));
 }
 for (const x of xTicks) {
  add('line',{x1:X(x),x2:X(x),y1:top,y2:bottom,class:'gridline'});
  add('text',{x:X(x),y:bottom+17,'text-anchor':'middle'},xf(x));
 }
 add('path',{d:'M'+left+','+top+'V'+bottom+'H'+right,class:'axis',fill:'none'});
 add('text',{x:(left+right)/2,y:height-5,'text-anchor':'middle'},xlabel);
 add('text',{x:left,y:14},ylabel);
 for (const line of lines) {
  const points=[];
  for(let i=0;i<=180;i++) {
   const x=xmax*i/180;
   points.push(X(x).toFixed(2)+','+Y(line.fn(x)).toFixed(2));
  }
  add('path',{d:'M'+points.join(' L'),fill:'none',stroke:line.color,'stroke-width':2.7,
   'stroke-linejoin':'round','stroke-linecap':'round',...(line.dash ? {'stroke-dasharray':'6 4'} : {})});
 }
 for(const mark of marks) {
  add('line',{x1:X(mark.x),x2:X(mark.x),y1:top,y2:bottom,stroke:mark.color||'#b68b50','stroke-dasharray':'4 5'});
  if(mark.label) add('text',{x:X(mark.x)+5,y:top+13},mark.label);
  if(mark.y!==undefined) add('circle',{cx:X(mark.x),cy:Y(mark.y),r:4.3,fill:mark.color||'#229b70',stroke:'white','stroke-width':1});
 }
}
function stats(id,rows){const container=$(id);container.textContent='';container.append(...rows.map(([label,value])=>{let d=document.createElement('div'),b=document.createElement('b'),s=document.createElement('span');b.textContent=value;s.textContent=label;d.append(b,s);return d}))}
function mine(){let x=+$('mineX').value/100,t=+$('mineT').value;$('mineXOut').textContent=Math.round(x*100)+'%';$('mineTOut').textContent=t+' tick';graph('miningChart',1.5,12,[0,.25,.5,.7,1,1.25,1.5],[0,2,4,6,8,10,12],[{fn:v,color:'#8693a7',dash:true},{fn:g,color:'#3182ce'},{fn:m,color:'#229b70'}],[{x:.7,label:tr("70% 拐点","70% inflection")},{x,y:m(x),color:'#229b70'}],x=>Math.round(x*100)+'%',y=>y+'×',tr("原版累计挖掘加成","Total vanilla mining bonus"),tr("频率倍率","Frequency multiplier"));stats('mineStats',[[tr("原版理论倍率","Vanilla theoretical multiplier"),fmt(v(x))],[tr("仅新曲线","New curve only"),fmt(g(x))],[tr("模组理论倍率","Mod theoretical multiplier"),fmt(m(x))],[tr("原版 / 模组计时","Vanilla / mod interval"),Math.max(1,Math.floor(t/v(x)))+' / '+Math.max(1,Math.floor(t/m(x)))+' tick']])}
function place(){let t=+$('placeT').value;$('placeTOut').textContent=t+' tick';let max=Math.max(4,Math.ceil(t/5)*5);graph('placeChart',1.5,max,[0,.25,.5,.7,1,1.25,1.5],Array.from({length:6},(_,i)=>max*i/5),[{fn:v,color:'#8693a7',dash:true},{fn:x=>1+x,color:'#3182ce'},{fn:x=>t,color:'#229b70'}],[{x:.7,label:tr("挖掘封顶","Mining cap")}],x=>Math.round(x*100)+'%',y=>Number(y.toFixed(1))+'×',tr("各自类别的累计加成","Bonus in each category"),tr("频率倍率","Frequency multiplier"));stats('placeStats',[[tr("原版 +50%（理论）","Vanilla +50% (theory)"),'1.50×'],[tr("模组计时目标","Mod interval target"),'1 tick'],[tr("模组计时倍率（理论）","Mod timer multiplier (theory)"),fmt(t)]])}
function fish(){let t=+$('fishT').value;$('fishTOut').textContent=t+tr(" 秒"," s");graph('fishChart',t,660,[0,t/4,t/2,t*3/4,t],[0,165,330,495,660],[{fn:x=>Math.min(660,660*x/t),color:'#8693a7'},{fn:x=>Math.min(660,2640*x/t),color:'#229b70'}],[{x:t/4,y:660,color:'#229b70'}],x=>Number(x.toFixed(2))+'s',y=>y,tr("等待时间（秒）","Waiting time (seconds)"),tr("上钩进度","Bite progress"));stats('fishStats',[[tr("原版示意","Vanilla example"),t+tr(" 秒"," s")],[tr("模组示意","Mod example"),Number((t/4).toFixed(2))+tr(" 秒"," s")],[tr("理想等待缩减","Ideal waiting reduction"),'75%']])}
function craftGraph(){
 const t=+$('craftTime').value,limit=x=>2**(x<2?0:Math.min(8,Math.floor((x-2)/.5)+1));
 $('craftTimeOut').textContent=t.toFixed(1)+' s';
 graph('craftChart',8,256,[0,2,4,6,8],[0,64,128,192,256],[{fn:x=>1,color:'#8693a7',dash:true},{fn:limit,color:'#229b70'}],[{x:t,y:limit(t),color:'#229b70'}],x=>x+'s',y=>y,tr('长按时间','Hold time'),tr('批量上限','Batch limit'));
 stats('craftStats',[[tr('原版单次上限','Vanilla crafts per trigger'),'1'],[tr('模组单次上限','Mod crafts per trigger'),String(limit(t))]]);
}
const charts = [
 {input:['mineX','mineT'], required:['mineX','mineT','mineXOut','mineTOut','miningChart','mineStats'], render:mine},
 {input:['placeT'], required:['placeT','placeTOut','placeChart','placeStats'], render:place},
 {input:['fishT'], required:['fishT','fishTOut','fishChart','fishStats'], render:fish},
 {input:['craftTime'], required:['craftTime','craftTimeOut','craftChart','craftStats'], render:craftGraph}
];
// Repaint axes at the actual display width when a chart opens or the viewport changes.
const chartWidths = new WeakMap();
const chartResize = 'ResizeObserver' in window ? new ResizeObserver(entries => {
 for (const {target,contentRect} of entries) {
  const width = Math.round(contentRect.width);
  if (!width || chartWidths.get(target) === width) continue;
  chartWidths.set(target,width);
  const plot = charts.find(chart => chart.required.includes(target.id));
  if (plot && plot.required.every(id => $(id))) plot.render();
 }
}) : null;
function observeCharts(root) {
 for (const svg of root.querySelectorAll('.chart svg[id]')) chartResize?.observe(svg);
}
observeCharts(document);
document.addEventListener('input',event=>{
 const chart=charts.find(item=>item.input.includes(event.target.id));
 if(chart?.required.every(id=>$(id))) chart.render();
});
document.getElementById('lang-zh').addEventListener('click',()=>setLanguage('zh-CN'));
document.getElementById('lang-en').addEventListener('click',()=>setLanguage('en'));

// Keep per-view scroll positions; accept numeric offsets from older releases.
const scrollCacheKey='terraria-vanilla-plus-scroll-v1'+(articleId?'#'+articleId:'');
let scrollCache=Object.create(null);
try{const saved=JSON.parse(sessionStorage.getItem(scrollCacheKey)||'{}');if(saved&&typeof saved==='object')for(const [k,v] of Object.entries(saved)){if(Number.isFinite(v)&&v>=0)scrollCache[k]={y:v};else if(v&&Number.isFinite(v.y)&&v.y>=0)scrollCache[k]=v;}}catch(e){}
try{history.scrollRestoration='manual'}catch(e){}
let activePage=null,activeHash=null,restoring=false,routeVersion=0;
function captureScroll(){
 const entry={y:Math.max(0,window.scrollY),lang:currentLang,width:window.innerWidth};
 if(activePage?.id==='home'&&entry.y>0){
  const cards=Array.from(activePage.querySelectorAll('.module-card'));
  const i=cards.findIndex(card=>card.getBoundingClientRect().bottom>0);
  if(i>=0){entry.card=cards[i].getAttribute('href');entry.index=i;entry.offset=cards[i].getBoundingClientRect().top;}
 }
 return entry;
}
function saveScroll(){
 if(!activePage||restoring||location.hash!==activeHash)return;
 scrollCache[activePage.id]=captureScroll();
 try{sessionStorage.setItem(scrollCacheKey,JSON.stringify(scrollCache))}catch(e){}
}
function restorePosition(page,entry){
 let y=entry?.y||0;
 if(page.id==='home'&&entry?.card&&(entry.lang!==currentLang||entry.width!==window.innerWidth)){
  const cards=Array.from(page.querySelectorAll('.module-card'));
  const card=cards[entry.index]?.getAttribute('href')===entry.card?cards[entry.index]:cards.find(c=>c.getAttribute('href')===entry.card);
  if(card)y=window.scrollY+card.getBoundingClientRect().top-entry.offset;
 }
 window.scrollTo({top:Math.max(0,y),behavior:'instant'});
}
function route({initial=false,explicit=false}={}){
 const hash=location.hash;if(!initial&&hash===activeHash)return;
 let key=hash.slice(1)||'home';try{key=decodeURIComponent(key)}catch(e){}
 const target=document.getElementById(key),page=target?.closest('main > section')||$(articleId||'home');
 const anchor=target&&target!==page&&page.contains(target),entry=scrollCache[page.id];
 const version=++routeVersion;restoring=true;
 for(const sec of document.querySelectorAll('main > section'))sec.hidden=sec!==page;
 activePage=page;activeHash=hash;
 refreshExportTools();
 // Explicit subsection links go to that heading. Reload/back restores the saved view.
 if (anchor) {
  for (let el = target; el && el !== page; el = el.parentElement) if (el.matches('details')) el.open = true;
 }
 if (explicit && !anchor) {
  page.classList.remove('view-in');
  void page.offsetWidth;
  page.classList.add('view-in');
  const heading = page.querySelector('h1,h2');
  if (heading) { heading.tabIndex = -1; heading.focus({preventScroll:true}); }
 }
 if(anchor&&(explicit||!entry)){target.scrollIntoView({block:'start',behavior:'instant'})}
 else restorePosition(page,entry);
 requestAnimationFrame(()=>{if(version!==routeVersion)return;restoring=false;saveScroll()});
}
document.addEventListener('click',e=>{
 const link=e.target.closest?.('a[href^="#"]');
 if(!link||e.defaultPrevented||e.button!==0||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey||link.target&&link.target!=='_self')return;
 e.preventDefault();saveScroll();
 if(link.hash===location.hash||(link.hash==='#home'&&!location.hash&&activePage?.id==='home'))return;
 history.pushState(null,'',link.getAttribute('href'));route({explicit:true});
});
window.addEventListener('scroll',saveScroll,{passive:true});
window.addEventListener('pagehide',saveScroll);
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden')saveScroll()});
window.addEventListener('popstate',()=>route());window.addEventListener('hashchange',()=>route());
if (articleId) {
 for (const link of document.querySelectorAll('a[href^="#"]')) {
  if (!$(link.hash.slice(1))) link.setAttribute('href','index.html'+link.hash);
 }
}
$('export-html').addEventListener('click',exportHtml);
$('export-wiki').addEventListener('click',exportHtml);
$('replace-page').addEventListener('click',()=>$('replacement-file').click());
$('replacement-file').addEventListener('change',event=>{
 const file=event.target.files[0];
 event.target.value='';
 replaceArticle(file);
});
setLanguage(currentLang,false);
route({initial:true});

// Item assets remain optional in partial repository snapshots.
function updateItemImage(img) {
 if (!(img instanceof HTMLImageElement) || !img.getAttribute('src')?.startsWith('assets/items/')) return;
 img.hidden = !img.naturalWidth;
 img.removeAttribute('data-item-pending');
}
document.addEventListener('load', e => updateItemImage(e.target), true);
document.addEventListener('error', e => updateItemImage(e.target), true);
for (const img of document.querySelectorAll('img[src^="assets/items/"]')) if (img.complete) updateItemImage(img);
