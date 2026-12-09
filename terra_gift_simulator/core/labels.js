'use strict';
const Labels=(()=>{
 const words={
  '武装礼盒':'Armament Box','饰品礼盒':'Accessory Box','功能礼盒':'Utility Box','随机':'Random','战士':'Melee','射手':'Ranged','法师':'Magic','召唤师':'Summoner','普通':'Common','稀有':'Rare','卓越':'Exceptional','传说':'Legendary','未发放':'No drop','煤球':'Coal','武器':'Weapons','盔甲':'Armor','战斗饰品':'Combat accessories','配套弹药':'Bonus ammunition','移动饰品':'Movement accessories','探索饰品':'Exploration accessories','钩爪及坐骑':'Hooks & mounts','生产工具':'Production tools','辅助工具':'Support tools','已获得':'Obtained','已被上位装备排除':'Excluded by an upgrade','全局继承或等价排除':'Excluded by an equivalent or inherited item','未解锁':'Locked','困难模式':'Hardmode','任意机械 Boss':'Any mechanical boss','全部机械 Boss':'All mechanical bosses','任意邪恶 Boss':'Either evil boss','首次进入困难模式':'First Hardmode entry','兜底奖励':'Fallback reward','本次无可发放武器，获得煤球 ×1':'No eligible weapon. Received 1 Coal.','消耗性武器 · 不记入永久历史':'Consumable weapon · excluded from permanent history','武器附赠；数量按配置':'Ammunition bundled with the weapon','不同部位散件，可来自不同套装':'Different armor slots, possibly from different sets','镐类':'Pickaxes','斧类':'Axes','锤类':'Hammers','建筑':'Building','电路':'Wiring','涂装':'Painting','农业':'Farming','钓鱼':'Fishing','信息':'Information','经济':'Economy','液体':'Liquids','传送':'Teleportation','综合':'Utility','翅膀':'Wings','钩爪':'Hooks','坐骑':'Mounts'
 };
 const boxNames={599:'武装礼盒',600:'饰品礼盒',601:'功能礼盒'};
 const catNames={move:'移动饰品',explore:'探索饰品',mobility_equipment:'钩爪及坐骑',production:'生产工具',support:'辅助工具',coal:'兜底奖励',wing:'翅膀',hook:'钩爪',mount:'坐骑',pick:'镐类',axe:'斧类',hammer:'锤类',build:'建筑',wire:'电路',paint:'涂装',farm:'农业',fish:'钓鱼',info:'信息',economy:'经济',liquid:'液体',teleport:'传送',utility:'综合'};
 const tiers=['未发放','普通','稀有','卓越','传说'];
 let lang='zh';try{lang=localStorage.getItem('terra-gift-language')||'zh';}catch{}
 function toggle(){lang=lang==='zh'?'en':'zh';try{localStorage.setItem('terra-gift-language',lang);}catch{}}
 const t=(zh,en)=>lang==='en'?en:zh;
 const w=s=>t(s,words[s]||s);
 const stage=(key,id)=>id===601&&key==='wall'?w('首次进入困难模式'):t(GiftProgress.names[key],Catalog.stageEN[key]);
 function item(i) {
   const en=i.name_en||((i.item_id&&Catalog.entries.get(i.item_id)?.en)||(/[a-zA-Z]/.test(i.key||'')?i.key.replaceAll('_',' '):null));
   return t(i.name||Catalog.entries.get(i.item_id)?.zh||'#'+i.item_id,en||('Item #'+i.item_id));
 }
 function note(g){
   if(!g.note||lang!=='en')return g.note||'';
   if(words[g.note])return words[g.note];
   if(g.note.includes('完整套装'))return 'Complete armor set';
   if(g.note.includes('补齐缺失部件'))return 'Missing armor pieces completed';
   if(g.note.includes('永久武器耗尽'))return 'Permanent weapons exhausted. Receive compatible ammunition, or Coal.';
   return '';
 }
 return {get lang(){return lang;},toggle,t,w,stage,item,note,box:id=>w(boxNames[id]),cat:c=>w(catNames[c]||c),tier:n=>w(tiers[n])};
})();
