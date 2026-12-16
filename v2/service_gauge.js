// 统一餐饮操作进度。ratio、target 是同坐标系下的真实操作状态。
export const classicKitchen=new URLSearchParams(globalThis.location?.search).has('oldkitchen');
export function gauge(c,x,y,w,h,ratio,{target,alert=false,done=false}={}){
  const cap=n=>Math.min(1,Math.max(0,n||0)),r=cap(ratio),green=done||(target&&r>=target[0]&&r<=target[1]);
  c.save();
  const bar=(x,y,w,h,r,color)=>{c.beginPath();c.roundRect(x,y,w,h,r);c.fillStyle=color;c.fill()};
  bar(x,y,w,h,h*.5,'#48291de3');
  const p=Math.min(h*.2,2);
  if(r>0)bar(x+p,y+p,(w-p*2)*r,h-p*2,h*.45,alert?'#f95b46':green?'#56d3a8':'#ffa642');
  if(target)for(const mark of target){
    const ax=x+(w-p*2)*cap(mark)+p;
    c.fillStyle='#ffefbb';c.fillRect(ax-.8,y-1,1.6,h+2);
  }
  c.fillStyle='#fffbef';c.beginPath();c.arc(x+p+(w-p*2)*r,y+h/2,h*.23,0,2*Math.PI);c.fill();c.restore();
}
export function ribbon(c,cx,y,width,steps,index){
  const w=width/steps.length,h=Math.max(21,Math.min(32,w*.37));
  c.save();c.translate(cx-width/2,y);c.textAlign='center';c.textBaseline='middle';
  c.font='800 '+Math.min(14,h*.46)+'px "Microsoft YaHei",sans-serif';
  c.fillStyle='#432a20ee';c.beginPath();c.roundRect(-3,-3,width+6,h+6,h*.6);c.fill();
  steps.forEach((v,i)=>{
    c.fillStyle=i===index?'#f88a36':i<index?'#16775d':'#f9edda';
    c.beginPath();c.roundRect(i*w+.8,0,w-1.6,h,h*.5);c.fill();
    c.fillStyle=i<=index?'#fff9f0':'#70543e';
    c.fillText((i<index?'✓ ':'')+v,(i+.5)*w,h/2,w-5);
  });c.restore();
}
