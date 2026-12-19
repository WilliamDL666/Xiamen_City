// 以实际门面为局部坐标系。与门厅共用一张图集、一批顶点，不增加绘制调用。
export function frontGarden(ctx,c,quad,clear,X,Y,Z,U,V,half,kind,seed){
  const club=kind===2||kind===3||kind===5,brick=kind===0||kind===4;
  const span=half+.23,deep=club?5.7:brick?3.65:4.6;
  const at=(t,d)=>[X+t*U+d*V,Z+t*V-d*U];
  const g=ctx.ground(...at(0,1));
  // 路边、斜坡和狭巷只做门廊，花台不伸进车道、人行道、店铺和既有设施。
  for(const t of [-span,0,span])for(const d of [2.15,deep]){
    const [x,z]=at(t,d);
    if(!clear(ctx,c,x,z,true)||Math.abs(ctx.ground(x,z)-g)>.052)return;
  }
  const spots=c._courts??=[];
  for(const q of spots)if(Math.abs((X-q.x)*q.u+(Z-q.z)*q.v)<span+q.w&&Math.abs((X-q.x)*q.v-(Z-q.z)*q.u)<deep+q.d)return;
  const [cx,cz]=at(0,deep*.5);
  if(ctx.obsIn?.(cx-6,cz-6,cx+6,cz+6,(x,z,r)=>Math.abs((x-X)*U+(z-Z)*V)<span+r&&Math.abs((x-cx)*V-(z-cz)*U)<deep*.5+r))return;
  spots.push({x:X,z:Z,w:span,d:deep,u:U,v:V});
  const tile=brick?0xc37a56:club?0xd2c2a5:0xb4b5ac,edge=brick?0xffd79d:club?0x544d49:0x63737b;
  const y=g-Y+.047;
  function slab(l,r,a,b,h,tint,gain=1,glow=0){
    quad([l,h,a],[l,h,b],[r,h,b],[r,h,a],tint,gain,glow);
  }
  const border=.158,depth=deep-.05;
  slab(-span,span,.38,deep,y,edge);
  const bays=club?5:3;
  for(let j=0;j<4;j++)for(let k=0;k<bays;k++){
    const w=2*(span-border)/bays,l=w*k-span+border,b=.47+j*(depth-.47)*.25;
    slab(l,l+w-.025,b,b+(depth-.47)*.25-.03,y+.012,tile,.92+.08*((seed+j+2*k)%3));
  }
  const oak=brick?0x7d4334:0x995d3d,lamp=0xffde95;
  // 不同的雨棚与迎宾灯，在玻璃门前留出通往广场的宽通道。
  if(club){
    const w=span-.1,d=2.12;
    slab(-w,w,.45,d,2.61,edge);
    quad([-w,2.54,d],[w,2.54,d],[w,2.74,d],[-w,2.74,d],0x856042);
    quad([-w,2.57,d+.02],[w,2.57,d+.02],[w,2.61,d+.02],[-w,2.61,d+.02],lamp,1,1);
    for(let k=-2;k<=2;k++)slab(k*1.13-.24,k*1.13+.24,1.18,1.31,2.59,lamp,1,1);
  }
  for(const s of [-1,1]){
    const mid=s*(span-.67),r=club?.49:.386;
    // 四边八角矮花钵，展开叶片和花穗。
    const p=(i,h,r)=>[mid+Math.cos(i*Math.PI/4)*r,y+h,1.86+Math.sin(i*Math.PI/4)*r];
    for(let i=0;i<8;i++){
      quad(p(i,0,r*.71),p(i+1,0,r*.71),p(i+1,.44,r),p(i,.44,r),club?edge:oak,.82+.2*Math.cos(i));
      quad(p(i,.43,r),p(i+1,.43,r),p(i+1,.49,r),p(i,.49,r),club?0xe9b362:0xffdbb0);
      const leaf=i%2?.76:.93;
      quad(p(i,.46,.02),p(i+.67,.78,.21),p(i,leaf,r*1.24),p(i-.61,.76,.23),[0x418646,0x26835d,0x96be57][i%3]);
      if(i%2)quad(p(i,.8,.26),p(i+.48,.9,.35),p(i,.99,.37),p(i-.48,.9,.35),brick?0xed7d55:0xff93ad);
    }
    if(club)slab(s*(span-.31),s*(span-.24),2.6,depth-.24,y+.025,lamp,1,1);
  }
}
