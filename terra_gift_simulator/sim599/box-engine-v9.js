'use strict';
const BoxEngine=(()=>{
const H=typeof module!=='undefined'?require('../core/shared-history.js'):GiftHistory;
const stages=['邪恶Boss','骷髅王','血肉墙','机械三王','世纪之花','石巨人','拜月邪教徒','月亮领主'], jobs=['战士','法师','射手','召唤师'], tiers=['普通','稀有','卓越','传说'];
const base=m=>m==='随机'?[30,34,30,6]:[36,34,27,3];
const mech=['destroyer','twins','prime'];
const slots=['head','body','legs'], slotNames={head:'头部',body:'胸部',legs:'腿部'};
const arr=x=>Array.isArray(x)?x:x==null?[]:[x];
const uniq=(xs,key)=>[...new Map(xs.map(x=>[key(x),x])).values()];
function load(raw){const p=stages.map(()=>({}));for(const [path,v] of Object.entries(raw)){let i=Number(path.split('_')[0]);p[i][v.category||'weapon']=v;}if(p.some(x=>!x.weapon||!x.armor||!x.combat_accessory))throw Error('奖池不完整');return p;}
function eligible(i,s,b){const a=i.availability;const rank={evil:0,skeletron:1,wall:2,early:2,pre_first_mech:2,first:3,all3:3,plantera:4,golem:5,cultist:6,moon_lord:7,moonlord:7};if(rank[a]!==undefined&&s<rank[a])return false;if(a==='all3'&&b.length!==3)return false;if(a==='first'&&!b.length)return false;return arr(i.required_bosses).every(x=>b.includes(x));}
// 空档等额瓜分。仅永久武器的传说上限可放宽至6%；达到上限后，剩余概率转给非空低档。
function probability(m,valid,legendCap=base(m)[3]){
 const p=base(m),out=p.map((v,i)=>valid[i]?v:0);
 const targets=[0,1,2].filter(i=>valid[i]&&p[i]>0);
 let missing=p.reduce((a,v,i)=>a+(valid[i]?0:v),0);
 const room=valid[3]?Math.max(0,legendCap-out[3]):0;
 if(room>0){const share=Math.min(room,missing/(targets.length+1));out[3]+=share;missing-=share;}
 if(targets.length)for(const i of targets)out[i]+=missing/targets.length;
 return out;
}
function pick(xs,rng=Math.random,weight=()=>1){if(!xs.length)return null;let ws=xs.map(weight),r=rng()*ws.reduce((a,b)=>a+b,0);for(let i=0;i<xs.length;i++){r-=ws[i];if(r<0)return xs[i];}return xs[xs.length-1];}
const hasJob=(i,j,generic=false)=>{let a=arr(i.jobs||i.job);return a.includes(j)||(generic&&a.includes('通用'));};
const cons=i=>i.group==='消耗品'||(Number(i.quantity)>1);
const part=(a,s,id)=>({family:a.family||a.set_key||a.key,item_id:id,name:a.name+' · '+slotNames[s]+(arr(a.part_ids[s]).length>1?' '+(arr(a.part_ids[s]).indexOf(id)+1):''),slot:s,quantity:1});
const variants={string:[...Array.from({length:14},(_,i)=>3293+i),3308],counterweight:[3309,3310,3311,3312,3313,3314]};
const variantNames={string:['红','橙','黄','黄绿','绿','蓝绿','青','天蓝','蓝','紫','紫罗兰','粉','棕','白','黑'],counterweight:['黑','蓝','绿','紫','红','黄']};
function group(i){if(i.variant_group==='counterweight'||/Counterweight$/.test(i.key)&&variants.counterweight.includes(i.item_id))return 'counterweight';if(variants.string.includes(i.item_id))return 'string';return i.key;}
// History is shared across stages and modes; only permanent equipment is excluded.
const COAL={item_id:1922,name:'煤球',quantity:1};
function familyPick(xs,rng){let groups=new Map();for(let x of xs){let f=x.family||x.key;if(!groups.has(f))groups.set(f,[]);groups.get(f).push(x)}let family=pick([...groups.values()],rng)||[];let units=new Map();for(const x of family){let ids=x.part_ids?slots.map(k=>x.part_ids[k]):[x.item_id];let key=ids.map(id=>Math.min(id,...(H.relations.equivalent.find(g=>g.includes(id))||[]))).join('/');if(!units.has(key))units.set(key,[]);units.get(key).push(x)}return pick(pick([...units.values()],rng)||[],rng);}
function prepare(pool,s,b,j,m,armorMode='all',seen=new Set()){
 const blocked=H.blocked(seen),ok=i=>eligible(i,s,b),unseen=i=>!blocked.has(i.item_id);
 const original=uniq(pool.weapon.items.filter(i=>ok(i)&&hasJob(i,j)),i=>i.item_id);
 const permanent=original.filter(i=>!cons(i)&&unseen(i));
 const refill=j==='射手'&&original.some(i=>!cons(i))&&!permanent.length;
 const weapon=refill?original:original.filter(i=>cons(i)?j==='射手':unseen(i));
 const armor=pool.armor.items.filter(i=>ok(i)&&(armorMode==='all'||hasJob(i,j,m==='随机')));
 const parts=uniq(armor.flatMap(a=>slots.flatMap(k=>arr(a.part_ids?.[k]).filter(id=>!blocked.has(id)).map(id=>part(a,k,id)))),x=>x.item_id);
 const availableSlots=slots.filter(k=>parts.some(i=>i.slot===k));
 // Enumerate real three-piece loadouts; shared parts and equivalent variants are excluded by history.
 const sets=[];for(const a of armor){if(a.complete_set_eligible===false)continue;for(const h of arr(a.part_ids?.head))for(const body of arr(a.part_ids?.body))for(const l of arr(a.part_ids?.legs)){
 const ids={head:h,body,legs:l},missing=slots.filter(k=>!blocked.has(ids[k]));if(missing.length)sets.push({...a,family:a.family||a.set_key||a.key,part_ids:ids,missing});}}
 const full=sets.filter(a=>a.missing.length===3),candidates=full.length?full:sets;
 const byTier=xs=>[1,2,3,4].map(t=>xs.filter(x=>x.tier===t));
 const w=byTier(weapon),ac=byTier(pool.combat_accessory.items.filter(i=>ok(i)&&hasJob(i,j,true))).map(xs=>accessoryCandidates(xs).filter(unseen));
 const weaponProb=probability(m,w.map(x=>!!x.length),6);
 const outcomeWeapon=weaponProb.map((v,k)=>refill&&w[k].length?v*w[k].filter(x=>cons(x)||ammoCandidates(pool,s,b,x,k+1).items.length).length/w[k].length:v);
 // The refill pool uses exactly the same distribution as an initially empty history at this stage.
 return {w,ac,parts,availableSlots,sets:candidates,refill,outcomeWeapon,probs:{weapon:weaponProb,armor:probability(m,[availableSlots.length>=1,availableSlots.length>=2,availableSlots.length>=3,candidates.length>0]),accessory:probability(m,ac.map(x=>!!x.length))}};
}
function ammoCandidates(pool,s,b,w,t){let a=pool.weapon.ammunition||{},overrides=a.weapon_overrides||{};if(Object.hasOwn(overrides,w.key))return {all:true,items:overrides[w.key].filter(i=>eligible(i,s,b))};let type=({Quad_Barrel_Shotgun:'bullet','Quad-Barrel_Shotgun':'bullet',Hallowed_Repeater:'arrow',Snowman_Cannon:'rocket'})[w.key];if(!type)return {all:false,items:[]};let cand=(a.items||[]).filter(i=>i.ammo_type===type&&eligible(i,s,b));let best=[...new Set(cand.map(i=>i.tier))].sort((a,b)=>a-b);let level=best.filter(x=>x<=t).pop()??best[0];return {all:false,items:cand.filter(i=>i.tier===level)};}
function accessoryCandidates(items){return uniq(items,group).flatMap(unit=>{let g=group(unit);return variants[g]?variants[g].map((id,i)=>({...unit,item_id:id,name:variantNames[g][i]+(g==='string'?'绳':'平衡锤'),variant_label:g==='string'?'绳索颜色组':'平衡锤颜色组'})):[unit];});}
function roll(pool,s,b,m,seen=new Set(),_unused=.25,rng=Math.random,armorMode='all'){
 b=s>3?mech:s===3?b:[];
 const j=m==='随机'?pick(jobs,rng):m,p=prepare(pool,s,b,j,m,armorMode,seen),rewards=[];
 const tier=k=>{let draw=rng()*100,sum=0;for(let i=0;i<4;i++){sum+=p.probs[k][i];if(draw<sum)return i+1;}return null;};
 const add=(category,t,items,reason='')=>rewards.push({category,tier:t,items:items.filter(Boolean).map(i=>({...i})),reason});
 const result=()=>({stage:s,bosses:b.slice(),mode:m,job:j,rewards});
 let t=tier('weapon'),w=t?pick(p.w[t-1],rng):null;
 if(!w)add('武器',null,[COAL],'本次无可发放武器，获得煤球 ×1');
 else if(cons(w))add('武器',t,[{...w,permanent:false}],'消耗性武器 · 不记入永久历史');
 else if(p.refill){let a=ammoCandidates(pool,s,b,w,t),out=a.all?a.items:a.items.length?[pick(a.items,rng)]:[];add('武器',out.length?t:null,out.length?out.map(i=>({...i,permanent:false})):[COAL],w.name+' · 永久武器耗尽，仅发放配套弹药；无弹药则煤球');}
 else {add('武器',t,[{...w,quantity:1}]);if(j==='射手'){let a=ammoCandidates(pool,s,b,w,t),out=a.all?a.items:a.items.length?[pick(a.items,rng)]:[];if(out.length)add('配套弹药',t,out,'武器附赠；数量按配置');}}
 t=tier('armor');
 if(t===4){let a=familyPick(p.sets,rng);add('盔甲',t,a.missing.map(k=>part(a,k,a.part_ids[k])),a.name+(a.missing.length===3?' · 完整套装':' · 补齐缺失部件'));}
 else if(t){let avail=[...p.availableSlots],out=[];for(let n=0;n<t;n++){let k=pick(avail,rng);let x=familyPick(p.parts.filter(i=>i.slot===k&&!out.some(v=>v.item_id===i.item_id)),rng);if(!x)throw Error('盔甲部位配置冲突');out.push(x);avail=avail.filter(s=>s!==k);}out.sort((a,b)=>slots.indexOf(a.slot)-slots.indexOf(b.slot));add('盔甲',t,out,'不同部位散件，可来自不同套装');}
 t=tier('accessory');if(t){let units=uniq(p.ac[t-1],group),unit=pick(units,rng),g=group(unit);let x=pick(p.ac[t-1].filter(i=>group(i)===g),rng);add('战斗饰品',t,[{...x,quantity:1}]);}
 return result();
}
function record(r,seen){for(const x of r.rewards)if(['武器','盔甲','战斗饰品'].includes(x.category))for(const i of x.items)if(i.item_id!==COAL.item_id&&i.permanent!==false&&!cons(i))seen.add(i.item_id);}
return {version:10,COAL,boxId:599,stages,jobs,tiers,mech,load,prepare,base,roll,record,probability,eligible,ammoCandidates,accessoryCandidates};})();
if(typeof module!=='undefined')module.exports=BoxEngine;
