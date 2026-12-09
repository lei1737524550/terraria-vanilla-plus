'use strict';
(function(root){
const H=typeof module!=='undefined'?require('../core/shared-history.js'):root.GiftHistory;
const CATS=['move','explore','mobility_equipment'];
function create(data){
 const base=data.rules.probabilities.map(Number), cap=Number(data.rules.legendary_cap);
 const graph=new Map(); for(const item of [...data.editor_state.items,...Object.values(data.pools).flatMap(p=>p.items)])graph.set(item.item_id,item.inherits_item_ids||[]);
 const closure=new Map(); for(const id of graph.keys()){const s=new Set(),visit=x=>{if(s.has(x)||x===id)return;s.add(x);for(const y of graph.get(x)||[])visit(y)};for(const x of graph.get(id)||[])visit(x);closure.set(id,s)}
 const exclusive=new Set(data.rules.exclusive_variant_groups||[]), groupById=new Map(), members=new Map();
 for(const item of [...data.editor_state.items,...Object.values(data.pools).flatMap(p=>p.items)]){const g=item.variant_group;if(!exclusive.has(g))continue;groupById.set(item.item_id,g);if(!members.has(g))members.set(g,new Set());members.get(g).add(item.item_id);}
 function inherited(seen){const b=new Set(seen);for(const id of seen)for(const j of closure.get(id)||[])b.add(j);return b;}
 function blocked(seen){return H.blocked(seen);}
 function reason(id,seen){if(seen.has(id))return '已获得';if(inherited(seen).has(id))return '已被上位装备排除';if(blocked(seen).has(id))return '全局继承或等价排除';return '';}

 function preset(boss){return new Set(data.bosses.find(b=>b.key===boss).suggested_gates);}
 function missing(boss,item,progress=preset(boss)){const req=new Set([item.gate,...(item.required_progress||[]),...(item.required_bosses||[])].filter(Boolean));if(item.stage==='hardmode')req.add('hard');return [...req].filter(g=>g!=='early'&&g!=='event'&&!progress.has(g));}
 // Seasonal items have no permanent progress gate. Compensation depends on the acquisition snapshot only.
 function poolItems(boss,progress=preset(boss)){return data.pools[boss].items.filter(i=>!i.fallback_missing_gate||!progress.has(i.fallback_missing_gate)).map(i=>{const f=i.tier_if_missing_gate;if(!f||progress.has(f.gate))return i;return {...i,tier:f.tier,tier_name:['普通','稀有','卓越','传说'][f.tier-1]};});}
 function eligible(boss,seen,cat,progress=preset(boss)){const b=blocked(seen);return poolItems(boss,progress).filter(i=>(!cat||i.reward_category===cat)&&!b.has(i.item_id)&&!missing(boss,i,progress).length&&Number.isInteger(i.tier)&&i.tier>=1&&i.tier<=4);}
 function probabilities(tiers){const p=base.map((v,i)=>tiers[i].length?v:0);const empty=base.reduce((s,v,i)=>s+(tiers[i].length?0:v),0); const active=tiers.map((t,i)=>t.length?i:-1).filter(i=>i>=0); if(active.length)for(const i of active)p[i]+=empty/active.length;let spill=Math.max(0,p[3]-cap);p[3]-=spill;const lower=active.filter(i=>i!==3);if(lower.length)for(const i of lower)p[i]+=spill/lower.length;return [...p,Math.max(0,100-p.reduce((a,b)=>a+b,0))];}
 function prepare(boss,seen,cat,progress){const items=eligible(boss,seen,cat,progress);const tiers=Array.from({length:4},()=>[]);for(const i of items)tiers[i.tier-1].push(i);return {tiers,probs:probabilities(tiers)};}
 function groups(items){const g=new Map();for(const i of items){const k=i.variant_group?'g:'+i.variant_group:'i:'+i.item_id;if(!g.has(k))g.set(k,[]);g.get(k).push(i)}return [...g.values()];}
 function outcomes(boss,seen,cat,progress){const {tiers,probs}=prepare(boss,seen,cat,progress);const out=[];for(let t=0;t<4;t++){if(!probs[t])continue;const gs=groups(tiers[t]);for(const g of gs)for(const item of g)out.push({item,tier:t+1,p:probs[t]/100/gs.length/g.length});}if(probs[4]>1e-10)out.push({item:null,tier:0,p:probs[4]/100});return out;}
 function pick(arr,rng){let x=rng()*100;for(let i=0;i<arr.length;i++){x-=arr[i];if(x<0)return i;}return arr.findLastIndex(v=>v>0);}
 function draw(boss,seen,rng=Math.random,progress){const rewards=[];for(const cat of CATS){const {tiers,probs}=prepare(boss,seen,cat,progress);const t=pick(probs,rng);if(t===4){rewards.push({cat,tier:0,item:null});continue;}const gs=groups(tiers[t]);const g=gs[Math.floor(rng()*gs.length)];const item=g[Math.floor(rng()*g.length)];seen.add(item.item_id);rewards.push({cat,tier:t+1,item});}return {rewards,coal:rewards.every(r=>!r.item)};}
 // Exact marginal probabilities in the actual sequential draw order, including cross-category inheritance.
 function theory(boss,seen,progress){const rows=CATS.map(()=>[0,0,0,0,0]);let coal=0;function visit(k,s,w,any){if(k===CATS.length){if(!any)coal+=w;return;}const {probs}=prepare(boss,s,CATS[k],progress);for(let t=0;t<5;t++)rows[k][t]+=w*probs[t];if(k===CATS.length-1){if(!any)coal+=w*probs[4]/100;return;}for(const o of outcomes(boss,s,CATS[k],progress)){const next=o.item?new Set([...s,o.item.item_id]):s;visit(k+1,next,w*o.p,any||!!o.item);}}visit(0,seen,1,false);return {rows,coal:coal*100};}
 return {data,base,cap,blocked,reason,eligible,prepare,probabilities,groups,draw,theory,closure,preset,missing,poolItems};
}
const api={create,CATS};if(typeof module!=='undefined')module.exports=api;else root.AccessoryEngine=api;
})(globalThis);
