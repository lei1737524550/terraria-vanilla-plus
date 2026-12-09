'use strict';
const Run = (() => {
  const P=GiftProgress;
  let state,usable=true,readable=true;
  function restore() {
    let next={version:4,seen:[],items:[],done:[],boxes:[],mode:'随机',journal:[],stats:{}};
    try {
      const raw=localStorage.getItem(P.key);
      if(raw) {
        const old=JSON.parse(raw);
        if(old.version!==4||!['seen','items','done','boxes'].every(k=>Array.isArray(old[k])))throw Error('unknown save');
        next={...next,...old};
      } else {
        next.seen=[...GiftHistory.load()];next.items=[...GiftBackpack.load().values()];
      }
      readable=true;
    } catch {usable=false;readable=false;if(state)return;}
    state=next;
  }
  function save() {
    if(!readable)return;
    try{localStorage.setItem(P.key,JSON.stringify(state));usable=true;}catch{usable=false;}
  }
  function box(id,source){return state.boxes.find(x=>x.id===id&&x.source===source);}
  function context(id,source) {
    return {id,source,mode:state.mode,progress:box(id,source)?.progress||P.preview(new Set(state.done),source)};
  }
  function claim(id,source) {
    const done=new Set(state.done), boxes=new Map(state.boxes.map(x=>[x.id+':'+x.source,x]));
    if(!P.groups[id].includes(source)||!P.grant(done,boxes,source))return false;
    state.done=[...done];state.boxes=[...boxes.values()];save();return true;
  }
  const blank=cats=>cats.map(()=>Array(5).fill(0));
  function tally(adapter,r,counts) {
    adapter.cats.forEach((cat,c)=>{
      const group=r.groups.find(g=>g.cat===cat),tier=group?.tier||0;
      counts[c][tier?tier-1:4]++;
    });
  }
  function track(type,id,n,counts,theory) {
    const key=type+'-'+id;
    const s=state.stats[key]||{n:0,counts:blank(counts),expected:blank(counts)};
    s.n+=n;
    counts.forEach((row,c)=>row.forEach((v,t)=>{s.counts[c][t]+=v;s.expected[c][t]+=n*theory[c][t]/100;}));
    state.stats[key]=s;
  }
  function simplify(i){return {item_id:i.item_id,name:i.name,quantity:i.quantity||1,tier:i.tier||0,category:i.category,mount_id:i.mount_id};}
  function open(id,source,rng=Math.random) {
    const held=box(id,source);if(!held)return;
    const ctx=context(id,source),a=Catalog.adapters[id],seen=new Set(state.seen);
    const theory=a.theory(ctx,seen),r=a.roll(ctx,seen,rng),counts=blank(a.cats);tally(a,r,counts);
    const previous=new Set([...state.seen,...state.items.map(i=>i.item_id)]);
    const groups=r.groups.map(g=>({...g,items:g.items.map(i=>({...simplify(i),previouslySeen:previous.has(i.item_id)}))}));
    const bag=new Map();GiftBackpack.add(bag,state.items);GiftBackpack.add(bag,groups.flatMap(g=>g.items));
    state.items=[...bag.values()];state.seen=[...seen];state.boxes=state.boxes.filter(x=>x!==held);
    const record={id,source,mode:ctx.mode,job:r.job,time:Date.now(),groups};
    state.journal.push(record);track('run',id,1,counts,theory);save();return record;
  }
  function batch(id,source,n,rng=Math.random) {
    const ctx=context(id,source),a=Catalog.adapters[id],seen=new Set(state.seen);
    const theory=a.theory(ctx,seen),counts=blank(a.cats),items=new Map();
    for(let k=0;k<n;k++){
      const r=a.roll(ctx,new Set(seen),rng);tally(a,r,counts);
      for(const g of r.groups)for(const raw of g.items){
        const i=simplify(raw),key=i.item_id+':'+i.tier,old=items.get(key);
        if(old){old.quantity+=i.quantity;old.hits++;}else items.set(key,{...i,hits:1});
      }
    }
    track('batch',id,n,counts,theory);save();
    return {id,source,mode:ctx.mode,n,counts,theory,items:[...items.values()].sort((a,b)=>b.tier-a.tier||b.hits-a.hits||a.item_id-b.item_id)};
  }
  function setMode(m){if(Catalog.modeNames.includes(m)){state.mode=m;save();}}
  function reset(){
    state={version:4,seen:[],items:[],done:[],boxes:[],mode:'随机',journal:[],stats:{}};
    readable=true;save();
    if(usable){GiftHistory.reset(new Set());GiftBackpack.save(new Map());}
  }
  async function change(fn) {
    const work=()=>{if(usable)restore();return fn();};
    if(navigator.locks && location.protocol!=='file:')return navigator.locks.request(P.key,work);
    return work();
  }
  restore();
  return {get state(){return state;},get usable(){return usable;},box,context,claim,open,batch,setMode,change,restore,reset};
})();
