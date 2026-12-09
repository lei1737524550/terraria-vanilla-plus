'use strict';
const Catalog = (() => {
  const entries = new Map();
  const adapters = {};
  const modeNames = ['随机','战士','射手','法师','召唤师'];
  const stageOrder = 'king eye eater brain bee deer goblin t1 skeletron wall queen goblin2 pirate destroyer twins prime t2 plantera pumpkin frost empress fishron golem martian t3 cultist moon'.split(' ');
  const stageEN = Object.fromEntries(stageOrder.map((key,i)=>[key,[
    'King Slime','Eye of Cthulhu','Eater of Worlds','Brain of Cthulhu','Queen Bee','Deerclops','Goblin Army T1',"Old One’s Army T1",'Skeletron','Wall of Flesh','Queen Slime','Goblin Army T2','Pirate Invasion','The Destroyer','The Twins','Skeletron Prime',"Old One’s Army T2",'Plantera','Pumpkin Moon','Frost Moon','Empress of Light','Duke Fishron','Golem','Martian Madness',"Old One’s Army T3",'Lunatic Cultist','Moon Lord'
  ][i]]));
  const images = {king:3318,eye:3319,eater:3320,brain:3321,bee:3322,deer:5111,skeletron:3323,wall:3324,queen:4957,destroyer:3325,twins:3326,prime:3327,plantera:3328,golem:3329,cultist:3331,moon:3332,fishron:3330,empress:4782,goblin:'goblin',goblin2:'goblin',t1:'oldones',t2:'oldones',t3:'oldones',pirate:'pirate',pumpkin:'pumpkin',frost:'frost',martian:'martian'};
  const mainline = new Set('skeletron wall destroyer twins prime plantera golem cultist moon'.split(' '));
  const itemPath = id => '../assets/items/'+id+'.png';
  const stagePath = key => typeof images[key]==='number'?itemPath(images[key]):'stage-icons/'+images[key]+'.png';
  const friendly = key => key?.replaceAll('_',' ');
  function index(data) {
    if (!data || typeof data!=='object') return;
    if (data.item_id && data.name) {
      const old=entries.get(data.item_id);
      const en=data.name_en || (/[a-z]/i.test(data.key||'')?friendly(data.key):old?.en);
      entries.set(data.item_id,{zh:data.name,en});
    }
    if(data.part_ids && data.name) {
      for (const [slot,ids] of Object.entries(data.part_ids)) {
        for (const [i,id] of [ids].flat().entries()) {
          const zh={head:'头部',body:'胸部',legs:'腿部'}[slot];
          entries.set(id,{zh:data.name+' · '+zh,en:friendly(data.key)+' · '+{head:'Head',body:'Body',legs:'Legs'}[slot]+(Array.isArray(ids)&&ids.length>1?' '+(i+1):'')});
        }
      }
    }
    for (const v of Object.values(data)) index(v);
  }
  const files=['sim599/weapon-pools-v9.json','sim599/goblin-t2-extra.json','sim600/accessory-pools-v2.json','sim601/function-pools-v1.json'];
  async function load() {
    let datasets;
    if (/^(file|content):$/.test(location.protocol)) {
      await new Promise((ok,fail)=>{const s=document.createElement('script');s.src='ui/local-data.js';s.onload=ok;s.onerror=fail;document.head.append(s);});
      datasets=globalThis.GiftLocalData;delete globalThis.GiftLocalData;
    } else {
      datasets=await Promise.all(files.map(async path=>{const res=await fetch(path);if(!res.ok)throw Error(path+' ('+res.status+')');return res.json();}));
    }
    datasets.forEach(index);
    const colors=['Red','Orange','Yellow','Lime','Green','Teal','Cyan','Sky Blue','Blue','Purple','Violet','Pink','Brown','White','Black'];
    [...Array.from({length:14},(_,i)=>3293+i),3308].forEach((id,i)=>entries.set(id,{...entries.get(id),en:colors[i]+' String'}));
    ['Black','Blue','Green','Purple','Red','Yellow'].forEach((c,i)=>entries.set(3309+i,{...entries.get(3309+i),en:c+' Counterweight'}));
    entries.set(1922,{zh:'煤球',en:'Coal'});
    adapters[599]=weaponAdapter(datasets[0],datasets[1]);
    adapters[600]=accessoryAdapter(datasets[2]);adapters[601]=utilityAdapter(datasets[3]);
  }
  // Presentation for the two engines with the same category/reward interface.
  function equipment(engine,data) {
    const E=engine.create(data),cats=engine.CATS;
    const key=s=>s==='wall'?'hard':s;
    return {
      cats,
      roll(ctx,seen,rng) {
        const r=E.draw(key(ctx.source),seen,rng,new Set(ctx.progress));
        const groups=r.rewards.map(g=>({cat:g.cat,tier:g.tier,items:g.item?[{...g.item,quantity:1,tier:g.tier}]:[]}));
        if(r.coal)groups.push({cat:'coal',tier:0,items:[{item_id:data.rules.empty_box.item_id,name:'煤球',quantity:1,tier:0}]});
        return {groups};
      },
      theory(ctx,seen){return E.theory(key(ctx.source),seen,new Set(ctx.progress)).rows;},
      pool(ctx,seen) {
        const s=key(ctx.source),progress=new Set(ctx.progress),blocked=E.blocked(seen);
        const items=E.poolItems?E.poolItems(s,progress):data.pools[s].items;
        return cats.map(cat=>{
          const probs=E.prepare(s,seen,cat,progress).probs;
          const sections=[1,2,3,4].map(tier=>({tier,prob:probs[tier-1],items:items.filter(i=>i.reward_category===cat&&i.tier===tier).sort((a,b)=>a.item_id-b.item_id).map(i=>({i,reason:blocked.has(i.item_id)?E.reason(i.item_id,seen):E.missing(s,i,progress).length?'未解锁':''}))})).filter(s=>s.items.length);
          return {cat,sections};
        });
      }
    };
  }
  return {entries,adapters,stageOrder,stageEN,mainline,stagePath,itemPath,modeNames,equipment,load};
})();
