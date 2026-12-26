// 实物餐台选菜。沿相机正中的视线检测当前摊位的样品，远景装饰不参与。
// dots 是餐台本地坐标 [偏移, 高度, 深度, 菜单下标, 可点半径]，三维餐台的位置以米计。
export function dishTargets(x,y,z,a,dots){
 const u=Math.cos(a),v=Math.sin(a);
 return dots.map(([s,h,t,i,r])=>({x:x+s*u+t*v,y:y+h,z:z+s*-v+t*u,i,r}))
}
export function aimedDish(camera,items,targets){
 const m=camera?.matrixWorld.elements;
 if(!m||!targets?.length)return -1;
 let pick=-1,best=1;
 for(const item of targets){
   const {i,r}=item;
   if(!items[i])continue;
   const x=item.x-m[12],y=item.y-m[13],z=item.z-m[14];
   const depth=-(m[8]*x+m[9]*y+m[10]*z);
   if(depth<.04||depth>10)continue;
   const score=(x*x+y*y+z*z-depth*depth)/(r*r);
   if(score<best){best=score;pick=i}
 }
 return pick
}
export function pointToOrder(c,action,items,targets){
 if(!targets?.length)return action;
 action.samples=targets;
 action.aim=()=>aimedDish(c.camera,items,targets);
 action.dishHint=()=>{
   const item=items[action.aim()];
   if(item)return (item.n??item[0])+' ¥'+(item.p??item[1])+' · 点单'
 };
 return action
}
