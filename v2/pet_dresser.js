// 同一件装饰只解锁一次，各自保留搭配。还没有宠物时可先给展示品种配好默认穿搭。
export const categories={head:'头饰',face:'眼镜',neck:'领饰',back:'背饰'};
export const collection=[
 ['head','boater','鼓浪屿草帽','手编帽檐 · 海军蓝缎带',65],
 ['head','beret','草莓贝雷帽','樱红软呢 · 向日葵别针',80],
 ['head','sprout','春日发芽','青绿双叶 · 柑橘发夹',28],
 ['head','sailor','白帆水手帽','双条纹帽沿 · 锚形金徽',96],
 ['face','tea','琥珀圆镜','蜂蜜金细框 · 透亮茶镜',55],
 ['face','ocean','环岛墨镜','钴蓝镜片 · 深色圆框',68],
 ['face','peach','蜜桃苏打','珊瑚粉框 · 樱色镜片',60],
 ['face','ink','文学社','玳瑁细框 · 透明平光镜',36],
 ['neck','knot','汽水领结','莓红双结 · 珍珠扣',32],
 ['neck','navy','海风水手巾','蓝白双层 · 金扣领巾',58],
 ['neck','lemon','小雏菊','奶白花瓣 · 暖黄花蕊',25],
 ['neck','bell','招福铃铛','朱红结绳 · 金色响铃',48],
 ['back','bag','远足书包','太妃皮革 · 口袋与搭扣',118],
 ['back','wings','白鹭之翼','奶白叠羽 · 金色尾梢',138],
 ['back','melon','西瓜挎包','条纹果皮 · 糖霜瓜瓤',76],
 ['back','bloom','太阳花背包','杏黄花瓣 · 可可绒面',88]
].map(([slot,id,n,d,p])=>({slot,id,n,d,p}));
export const petItems=Object.fromEntries(collection.map(o=>[o.id,o]));
export const petKey=p=>p.id||'breed:'+p.breed;
const slots=Object.keys(categories);
export function petLook(S,p){
 const d=S.wardrobe,look=d?.looks?.[petKey(p)]??d?.looks?.['breed:'+p.breed],clean={};
 for(const k of slots){
   const id=look?.[k];if(petItems[id]?.slot===k&&d.owned?.includes(id))clean[k]=id;
 }
 return clean
}
export function estimate(S,p,draft){
 const old=petLook(S,p),buy=[],look={};let changes=0;
 for(const slot of slots){
   const id=draft[slot];
   if(id!=null){
     if(petItems[id]?.slot!==slot)return null;
     look[slot]=id;
     if(!S.wardrobe?.owned?.includes(id))buy.push(id)
   }
   if(old[slot]!==look[slot])changes++
 }
 return {cost:buy.reduce((s,id)=>s+petItems[id].p,0),buy,changes,look}
}
export function unlock(P,wallet,p,draft,quoted){
 const S=P._S,q=estimate(S,p,draft);
 if(!q||q.cost!==quoted||p.id&&!P.list().some(o=>o.id===p.id))return '搭配有变化，请重新确认';
 if(!q.changes)return '已经穿戴这套装饰';
 if(q.cost&&!wallet.spend(q.cost,'宠物衣橱 · '+q.buy.map(id=>petItems[id].n).join('、')))return '余额不足，搭配还在试戴中';
 const d=S.wardrobe??={owned:[],looks:{}};
 d.owned.push(...q.buy);d.looks[petKey(p)]=q.look;P.save();
 if(p.id){
   P.body(p.id)?.wear?.(q.look);
   if(P.out()?.id===p.id)P.outBody()?.wear?.(q.look)
 }
 return true
}
