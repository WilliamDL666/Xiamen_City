// 烤台备料与出品。按食材格的大小绘制金属分格，所有串都有接触阴影，
// 与烤网使用同一份三维模型和酱色。没有 WebGL 时，用现有透明图作为降级。
const {PI,min,max,sin,cos}=Math;
function oval(c,x,y,w,h,fill,rotation=0){
  c.fillStyle=fill;c.beginPath();c.ellipse(x,y,w,h,rotation,0,PI*2);c.fill();
}
function block(c,x,y,w,h,rad,fill){
  c.fillStyle=fill;c.beginPath();c.roundRect(x,y,w,h,rad);c.fill();
}
function shine(c,x,y,w,h,...colors){
  const g=c.createLinearGradient(x,y,x+w,y+h);
  colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v));
  return g;
}
function label(c,x,y,size,text,maxw,color='#ffefda'){
  c.textAlign='center';c.textBaseline='middle';c.fillStyle=color;
  c.font='800 '+size+'px "Microsoft YaHei",sans-serif';c.fillText(text,x,y,maxw);
}
function steel(c,x,y,w,h,k){
  const r=min(w*.17,h*.18,11*k);
  block(c,x,y+3*k,w,h,r,'#5e4436');
  block(c,x,y,w,h,r,shine(c,x,y,w*.31,h,'#f2ddbd','#a78a6d','#fffff4','#998075','#fff0cd'));
  const p=min(3*k,w*.07);
  block(c,x+p,y+p,w-2*p,h-2*p,r*.85,shine(c,x,y,w,h,'#7b6257','#c5ae91','#978374','#e7d7c1'));
  block(c,x+p*2,y+p*2,w-4*p,h-4*p,r*.72,shine(c,x,y,w*.16,h,'#5e514d','#a59482','#e5d8bf'));
}
function tong(c,x,y,s){
  c.save();c.translate(x,y);c.rotate(-.58);
  for(const sign of [-1,1]){
    c.save();c.rotate(sign*.13);const w=s*.052;
    block(c,-w*.5,0,w,s*.72,w/2,shine(c,-w*.5,0,w,0,'#57413a','#fffdeb','#71655e'));
    block(c,-w*.62,-.026*s,w*1.24,.18*s,w*.47,shine(c,-w*.6,0,w,0,'#6f5345','#e2d3c1','#9a918b'));
    for(let i=0;i<3;i++)block(c,-w*.51,.025*s+i*w*.72,w,w*.18,w*.08,'#77645b');
    block(c,-w*.56,s*.335,w*1.12,s*.3,w*.45,shine(c,-w/2,0,w,0,'#652c19','#d47e42','#943f21'));
    c.restore();
  }
  c.restore();
}
function garnish(c,x,y,w,h){
  // 叶片沿盘边展开，留出中间的摆串空间。
  for(let j=0;j<10;j++){
    const a=2*PI*j/10;
    c.save();c.translate(x+cos(a)*w*.303,y+sin(a)*h*.3);c.rotate(a);
    for(const s of [-1,0,1])oval(c,w*.027,s*w*.024,w*.069,w*.032,shine(c,0,0,w*.09,0,'#35642f','#71a036','#b4c951'),s*.35);
    block(c,-w*.035,0,w*.125,w*.007,w*.002,'#c9df72');c.restore();
  }
  const a=x+w*.32,b=y+h*.057,r=w*.094;
  oval(c,a,b,r,r*.83,'#f5cb3c');oval(c,a,b,r*.86,r*.71,'#fff9cb');oval(c,a,b,r*.74,r*.62,'#ffdf5d');
  for(let i=0;i<4;i++){c.save();c.translate(a,b);c.rotate(i*PI/4);block(c,-r*.78,-.5,r*1.56,1,.4,'#fff6ce');c.restore()}
}
export function plating(grill,kinds,art){
  let atlas=null,cache=null;
  function portion(c,kind,row,x,y,s,angle,spice,shadow=true){
    c.save();c.translate(x,y);c.rotate(angle);
    if(shadow){
      c.shadowColor='#240d06a6';c.shadowBlur=max(2,s*.04);c.shadowOffsetX=s*.027;c.shadowOffsetY=s*.046;
    }
    if(atlas){
      const {sheet,px,py}=atlas;
      c.drawImage(sheet,px*kind,py*row,px,py,-s*.285,-s*.51,s*.57,s*1.02);
    }else{
      const key=kinds[kind].art,im=art[key+(row>=2?'_done':'')]||art[key];
      if(im)c.drawImage(im,-s/2,-s/2,s,s);
      else{block(c,-.012*s,-.4*s,.024*s,.83*s,s*.007,'#f9c879');for(let j=-1;j<=1;j++)oval(c,0,j*s*.19,s*.12,s*.1,kinds[kind].raw)}
    }
    c.shadowColor='transparent';
    if(spice?.cumin||spice?.chili)for(let j=0;j<16;j++){
      const red=spice.chili&&(!spice.cumin||j%2);
      oval(c,s*.092*cos(j*36),s*(sin(j*28)*.23-.017),s*.012,s*.008,red?'#da3922':'#ffc654',j*13);
    }
    c.restore();
  }
  function tray(c,L,S,dpr){
    const t=L.tray,u=L.u;
    if(!cache||cache.w!==t.w||cache.h!==t.h||cache.pr!==dpr||!atlas){
      if(!atlas&&grill)try{atlas=grill.portions(kinds.length)}catch(e){console.warn('备料托盘沿用插画',e);grill=null}
      if(!cache||cache.w!==t.w||cache.h!==t.h||cache.pr!==dpr||cache.art!==Object.keys(art).length){
        const cv=document.createElement('canvas'),pr=Math.min(2,Math.max(1.5,dpr));
        cv.width=Math.ceil((t.w+16)*pr);cv.height=Math.ceil((t.h+16)*pr);
        const g=cv.getContext('2d');g.scale(pr,pr);g.translate(8-t.x,8-t.y);
        steel(g,t.x,t.y,t.w,t.h,u);
        for(const [i,r] of L.trayItems.entries()){
          const x=r.x+1,y=r.y+1,w=r.w-2,h=r.h-2,k= Math.min(h/100,w/78,1.4);
          steel(g,x,y,w,h,k);
          const s=min(w*.82,h*.76),cy=y+h*.428;
          const pieces=w/s>1.35?3:2;
          for(let j=0;j<pieces;j++){
            const off=j-(pieces-1)*.5;
            portion(g,i,0,r.cx+off*s*.33,cy+sin(i*7+j)*s*.022,s,-.134+sin(i*8+j*7)*.074);
          }
          block(g,x+3*k,y+h*.802,w-6*k,h*.183,3*k,shine(g,0,y+h*.802,0,h*.2,'#705748','#46372f'));
          label(g,r.cx,y+h*.89,max(9,min(13*u,h*.135)),kinds[i].name,w-8*k);
        }
        cache={cv,w:t.w,h:t.h,pr:dpr,art:Object.keys(art).length};
      }
    }
    c.drawImage(cache.cv,t.x-8,t.y-8,t.w+16,t.h+16);
    const need = S.orders.flatMap(o=>o.items.filter(i=>!i.got&&!S.slots.some(sk=>sk?.reserved===i)).map(i=>i.k));
    for(const [i,r] of L.trayItems.entries()){
      if(S.drag?.kind==='new'&&S.drag.k===i)block(c,r.x+1,r.y+1,r.w-2,r.h-2,8,'#ffd56c48');
      if(!need.includes(i))continue;
      const rad=min(r.h*.09,r.w*.117);
      oval(c,r.x+rad+2,r.y+rad+2,rad,rad,'#eb7222');
      label(c,r.x+rad+2,r.y+rad+2,rad*1.38,''+need.filter(k=>i===k).length,2*rad);
    }
  }
  function dish(c,x,y,w,h,pieces,show){
    c.save();
    const size=min(w,h*1.3);w=size;h=size*.79;
    oval(c,x+2,y+h*.094,w*.5,h*.49,'#4519006b');
    oval(c,x,y+h*.056,w*.5,h*.49,shine(c,x-w*.5,0,w,0,'#876453','#f1d9b3','#cb9e76','#704a32'));
    oval(c,x,y,w*.5,h*.49,shine(c,x,y-h*.5,0,h,'#fae4bc','#fffaf4'));
    for(const k of [.955,.923,.81])oval(c,x,y,w*k*.5,h*k*.49,k===.955?'#1d5d66':k===.923?'#fff3de':shine(c,x,y-h*.43,0,h*.86,'#bfb298','#ece1c6','#fff7dc'));
    garnish(c,x,y,w,h);
    const n=pieces.length,s=w*.67;
    for(let i=0;i<n;i++){
      const it=pieces[i],j=i-(n-1)*.5,dx=j*min(w*.201,w*.52/max(1,n-1));
      portion(c,it.k,it.sauce?3:2,x+dx,y-dx*.266,s,-.32-.076*j,it);
    }
    c.restore();
  }
  function hold(c,d,sk,L){
    const k=d.kind==='new'?d.k:sk.kind,x=d.x-d.dx,y=d.y-d.dy,s=L.slotSide;
    const p=sk?Math.max(...sk.p)/kinds[k].t:0;
    c.save();c.translate(x,y);c.rotate(.19);
    portion(c,k,p>=.72?(sk.sauce?3:2):p>.21?1:0,0,0,s,0,sk);
    tong(c,-.023*s,.045*s,s*.91);c.restore();
    return [x+.22*s,y+.42*s];
  }
  return {tray,dish,portion,hold};
}
