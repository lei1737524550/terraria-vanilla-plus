(function(root){
'use strict';
const key='terraria-gift-backpack-v2';
function normalize(items){const m=new Map();for(const i of Array.isArray(items)?items:[]){const id=Number(i?.item_id),q=Number(i?.quantity??1);if(!Number.isSafeInteger(id)||id<1||!Number.isSafeInteger(q)||q<1)continue;const old=m.get(id),sum=(old?.quantity||0)+q;if(!Number.isSafeInteger(sum))continue;m.set(id,{item_id:id,name:id===4131?"虚空袋":String(i.name||old?.name||`#${id}`),quantity:sum,tier:Math.max(old?.tier||0,Math.min(4,Math.max(0,Number(i.tier)||0)))});}return m;}
function load(){try{const raw=localStorage.getItem(key);return raw===null?new Map():normalize(JSON.parse(raw));}catch{return new Map();}}
function refresh(bag){try{const raw=localStorage.getItem(key);const next=raw===null?new Map():normalize(JSON.parse(raw));bag.clear();for(const [id,i] of next)bag.set(id,i);}catch{}}
function add(bag,items){for(const [id,i] of normalize(items)){const old=bag.get(id),quantity=(old?.quantity||0)+i.quantity;if(!Number.isSafeInteger(quantity))continue;bag.set(id,{...i,quantity,tier:Math.max(i.tier,old?.tier||0)});}}
function save(bag){try{localStorage.setItem(key,JSON.stringify([...bag.values()]));return true;}catch{return false;}}
const api={key,load,refresh,add,save};if(typeof module!=='undefined')module.exports=api;else root.GiftBackpack=api;
})(globalThis);
