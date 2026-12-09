'use strict';
(function(root){
const names={king:'史莱姆王',eye:'克苏鲁之眼',eater:'世界吞噬怪',brain:'克苏鲁之脑',bee:'蜂王',deer:'鹿角怪',skeletron:'骷髅王',wall:'血肉墙',destroyer:'毁灭者',twins:'双子魔眼',prime:'机械骷髅王',plantera:'世纪之花',golem:'石巨人',cultist:'拜月邪教徒',moon:'月亮领主',queen:'史莱姆皇后',fishron:'猪龙鱼公爵',empress:'光之女皇',goblin:'哥布林军队 T1',goblin2:'哥布林军队 T2',t1:'撒旦军队 T1',pirate:'海盗入侵',t2:'撒旦军队 T2',pumpkin:'南瓜月',frost:'霜月',martian:'火星暴乱',t3:'撒旦军队 T3'};
const mech=['destroyer','twins','prime'];
const groups={599:['eater','brain','skeletron','wall',...mech,'plantera','golem','cultist','moon','goblin2'],600:['king','eye','bee','deer','queen','fishron','empress'],601:['goblin','t1','wall','pirate','t2','pumpkin','frost','martian','t3']};
const req={goblin2:['hard'],t1:['evil'],destroyer:['hard'],twins:['hard'],prime:['hard'],queen:['hard'],fishron:['hard'],empress:['plantera'],pirate:['hard'],t2:['mech'],plantera:['mech_all'],golem:['plantera'],cultist:['golem','skeletron'],moon:['cultist'],pumpkin:['plantera'],frost:['plantera'],martian:['golem'],t3:['golem']};
const key='terra-gift-run-v4';
function gates(done){const g=new Set(['early',...done]);if(g.has('eater')||g.has('brain'))g.add('evil');if(g.has('wall')){g.add('hard');g.add('ore2');g.add('ore3');}if(mech.some(x=>g.has(x)))g.add('mech');if(mech.every(x=>g.has(x)))g.add('mech_all');return g;}
function missing(done,source){const g=gates(done);return (req[source]||[]).filter(x=>!g.has(x));}
function label(id,source){return +id===601&&source==='wall'?'首次进入困难模式':names[source];}
// Higher-tier events also complete all previously unclaimed lower tiers.
const eventPredecessors={goblin2:['goblin'],t2:['t1'],t3:['t1','t2']};
function grant(done,boxes,source){
 if(!names[source]||done.has(source)||missing(done,source).length)return false;
 for(const stage of [...(eventPredecessors[source]||[]),source]){
  if(done.has(stage))continue;
  done.add(stage);
  const progress=[...gates(done)];
  for(const [id,sources] of Object.entries(groups))if(sources.includes(stage)){
   const key=`${id}:${stage}`;
   if(!boxes.has(key))boxes.set(key,{id:+id,source:stage,progress:progress.slice()});
  }
 }
 return true;
}
// Preview the minimum legal prerequisites, without granting any real progress.
function preview(done,source){
 const virtual=new Set(done);
 function visit(s){if(virtual.has(s))return;for(const gate of req[s]||[]){if(gates(virtual).has(gate))continue;
  if(gate==='hard')visit('wall');else if(gate==='evil'){virtual.add('evil');}
  else if(gate==='mech'){visit(mech[0]);}else if(gate==='mech_all'){for(const m of mech)visit(m);}else visit(gate);
 }for(const stage of eventPredecessors[s]||[])virtual.add(stage);virtual.add(s);}
 visit(source);return [...gates(virtual)];
}
const api={key,names,mech,groups,gates,missing,label,grant,preview};if(typeof module!=='undefined')module.exports=api;else root.GiftProgress=api;
})(globalThis);
