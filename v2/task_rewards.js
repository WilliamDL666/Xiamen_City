// 设计依据：沿用厦门玩具城市桌面版、原生DOM任务卡和奶油橙配色；无新增人物、声音或付费素材。
// 线索来源复用现有任务；隐藏任务只要求在原有拍照点拍照，不新增实体或突破房产/营业限制。
export const CLUE_CHAINS = [
  {id:'oldtown',n:'旧城时光手账',sources:['sm10','sm11','sm12'],texts:['门牌记着老街的名字。','钟楼见证来往的船。','夜色把鹭江连成一页。'],at:[-320,822],nAt:'演武大桥观景平台',d:'集齐旧城线索后，到演武大桥观景平台按 K，再按空格拍下海与老城。',item:'纪念品·旧城时光手账'},
  {id:'island',n:'琴岛的三张明信片',sources:['gl05','gl07','gl08'],texts:['风把明信片送进巷子。','长桥把海景留在纸上。','塑像守着岛上的归途。'],at:[-2600,169],nAt:'菽庄花园海上长桥附近',d:'集齐琴岛线索后，到菽庄花园海上长桥附近按 K，再按空格拍下海景。',item:'纪念品·琴岛明信片音乐盒'}
];
const ITEMS={sm07:'纪念品·八市海鲜冰箱贴',xd07:'纪念品·演武海景立牌',jy06:'纪念品·小飞机模型'};
export function taskReward(p){
  const chain=CLUE_CHAINS.find(c=>c.sources.includes(p.id)),item=ITEMS[p.id];
  return chain?{kind:'clue',text:`线索 · ${chain.n}`,chain:chain.id}:item?{kind:'item',text:`道具 · ${item}`,item}:{kind:'money',text:`金钱 · ¥${+p.reward?.money||0}`};
}
export function clueProgress(done){return CLUE_CHAINS.map(c=>({...c,clues:c.sources.filter(id=>(done[id]?.n||0)>0),unlocked:c.sources.every(id=>(done[id]?.n||0)>0)}));}
export function makeTaskRewards(ctx,done){
  let stored={};try{stored=JSON.parse(localStorage.getItem('xm.taskclues'))||{};}catch(e){}
  const completed=stored.completed&&typeof stored.completed==='object'?stored.completed:{};
  const save=()=>localStorage.setItem('xm.taskclues',JSON.stringify({version:1,completed}));
  const chains=()=>clueProgress(done).map(c=>({...c,done:!!completed[c.id]}));
  function finish(p){const r=taskReward(p);if(r.item)ctx.game.addItem(r.item);return r.kind==='money'?'':r.text;}
  function hidden(){return chains().filter(c=>c.unlocked&&!c.done).map(c=>({id:'hidden:'+c.id,x:c.at[0],z:c.at[1],n:'隐藏任务 · '+c.n,d:c.d,reward:'道具 · '+c.item,kind:'item',go:()=>ctx.play?.goTo({x:c.at[0],z:c.at[1],n:c.nAt})||false}));}
  ctx.on('photo',()=>{
    if(ctx.getMode?.()!=='walk')return;const p=ctx.__P;if(!p)return;
    for(const c of chains())if(c.unlocked&&!c.done&&Math.hypot(p.x-c.at[0],p.z-c.at[1])<=60&&Math.abs((p.y||0)-ctx.ground(p.x,p.z))<5){
      completed[c.id]=true;save();ctx.game.addItem(c.item);ctx.toast?.('隐藏任务完成 · '+c.n,c.item+'已放进背包');ctx.emit?.('hidden_task_done',{id:c.id});
    }
  });
  return {finish,chains,hidden};
}
