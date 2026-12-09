'use strict';
function weaponAdapter(data, extra) {
  const E=BoxEngine, pools=E.load(data),wall=pools[2];
  const goblin={...wall,weapon:{...wall.weapon,items:[...wall.weapon.items,...extra.items],ammunition:{...wall.weapon.ammunition,weapon_overrides:{...wall.weapon.ammunition.weapon_overrides,...extra.weapon_overrides}}}};
  const ranks={eater:0,brain:0,skeletron:1,wall:2,goblin2:2,destroyer:3,twins:3,prime:3,plantera:4,golem:5,cultist:6,moon:7};
  const cats=['武器','盔甲','战斗饰品'];
  function config(ctx) {
    const s=ranks[ctx.source];
    const bosses=s>3?E.mech:s===3?E.mech.filter(k=>ctx.progress.includes(k)):[];
    return {s,bosses,pool:ctx.source==='goblin2'?goblin:pools[s]};
  }
  const jobs=ctx=>ctx.mode==='随机'?E.jobs:[ctx.mode];
  const percentages=list=>[...list,Math.max(0,100-list.reduce((sum,v)=>sum+v,0))];
  return {
    cats,
    roll(ctx,seen,rng) {
      const {pool,s,bosses}=config(ctx),r=E.roll(pool,s,bosses,ctx.mode,seen,.25,rng,'all');
      E.record(r,seen);
      return {job:r.job,groups:r.rewards.map(g=>({cat:g.category,tier:g.tier||0,note:g.reason,items:g.items.map(i=>({...i,tier:g.tier||0}))}))};
    },
    theory(ctx,seen) {
      const {pool,s,bosses}=config(ctx),js=jobs(ctx),rows=cats.map(()=>Array(5).fill(0));
      for(const j of js){
        const a=E.prepare(pool,s,bosses,j,ctx.mode,'all',seen);
        [a.outcomeWeapon,a.probs.armor,a.probs.accessory].forEach((v,c)=>percentages(v).forEach((p,t)=>rows[c][t]+=p/js.length));
      }
      return rows;
    },
    pool(ctx,seen) {
      const {pool,s,bosses}=config(ctx),out=[];
      for(const job of jobs(ctx)){
        const a=E.prepare(pool,s,bosses,job,ctx.mode,'all',seen);
        ['weapon','armor','accessory'].forEach((key,c)=>{
          const sections=[];
          for(let t=0;t<4;t++){
            const items=c===0?a.w[t]:c===2?a.ac[t]:t===3?a.sets:a.parts;
            if(items.length||a.probs[key][t])sections.push({tier:t+1,prob:a.probs[key][t],parts:c===1&&t<3?t+1:0,items:items.map(i=>({i}))});
          }
          const coal=percentages(a.outcomeWeapon)[4];
          if(c===0&&coal>1e-7)sections.push({tier:0,prob:coal,items:[{i:E.COAL}]});
          out.push({cat:cats[c],job,refill:c===0&&a.refill,sections});
        });
        if(job==='射手') {
          const sections=[];
          a.w.forEach((ws,t)=>{for(const w of ws){
            if(w.group==='消耗品'||w.quantity>1)continue;
            const ammo=E.ammoCandidates(pool,s,bosses,w,t+1);
            if(ammo.items.length)sections.push({tier:t+1,weapon:w,all:ammo.all,items:ammo.items.map(i=>({i}))});
          }});
          if(sections.length)out.push({cat:'配套弹药',job,sections});
        }
      }
      return out;
    }
  };
}
