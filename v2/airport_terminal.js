// 高崎 T3 出发层，沿机场既有 r / n 轴制作。游戏的三座廊桥仍用于环岛观光。
// 动态航显读取游戏时间和登机牌；国际区仅办理问询，与国内登机状态相互独立。
export function makeTerminal(ctx,{A,P,pt,y0,solid,staff,GATES,SEC}){
  const T=ctx.THREE, root=new T.Group(), [x,z]=P(0,320);
  // 单个航站楼仅六次绘制，瞬时换机位时直接采用 Three.js 视锥剔除。
  root.userData.noFarCull=true; root.name='XMN_T3'; root.position.set(x,y0+.061,z);
  root.rotation.y=Math.atan2(...A.frame.n);
  const ink='#123751',blue='#166195',white='#fff9ec',gold='#ffca62',steel='#9fabb4',wood='#b97640';
  const boxes=[],lights=[],cylinders=[],signs=[],services=[];
  function add(geo,material,r=0,y=0,n=320,rot=0){
    material.userData.toy=true;
    const obj=new T.Mesh(geo,material); obj.position.set(r,y,n-320);obj.rotation.y=rot;root.add(obj);return obj;
  }
  // 下边缘高度，宽沿 r，进深沿 n。
  const box=(r,n,y,w,d,h,c,lit=false,rz=0)=>(lit?lights:boxes).push([r,n,y,w,d,h,c,rz]);
  const column=(r,n,y,w,h,c)=>cylinders.push([r,n,y,w,w,h,c,0]);
  const desk=(r,n,w,d,h,c)=>{
    box(r,n,0,w,d,h,c);box(r,n,h,w+.15,d+.13,.08,white);
    solid(r-w/2,r+w/2,n-d/2,n+d/2,y0+h);
  };
  const person=(r,n,v)=>staff(r,n,v);
  const sign=(r,n,y,w,h,txt,bg=ink,fg=white,flip=false)=>{
    signs.push({r,n,y,w,h,txt,bg,fg,flip});
    box(r,n+(flip?.092:-.092),y-h/2-.047,w+.11,.16,h+.094,bg);
  };
  const station=(key,r,n,action,detail,radius=1.85)=>services.push({key,...pt(r,n),r,localN:n,action,detail,radius});
  function plant(r,n){
    column(r,n,0,.86,.56,white);
    column(r,n,.55,.73,.05,'#674c37');
    for(let j=-2;j<=2;j++)box(r+j*.13,n,.59,.19,.31,.84-Math.abs(j)*.13,j%2?'#619357':'#31805e',false,-j*.38);
  }
  function hold(r,n,h){
    for(const s of [-1,1])box(r+s,n,h,.055,.055,13.8-h,steel);
  }
  // 浅暖石材地坪及嵌条。
  const [fc,fg]=ctx.cv(512,512);
  fg.fillStyle='#b4ae9d';fg.fillRect(0,0,512,512);
  for(let i=0;i<4;i++)for(let j=0;j<4;j++){
    fg.fillStyle=['#e6dfd1','#ece6d9','#eee8df','#e9e3d9'][(i*3+j*7)%4];
    fg.fillRect(128*i+1,j*128+1,126,126);
  }
  const ft=new T.CanvasTexture(fc);ft.colorSpace=T.SRGBColorSpace;
  ft.wrapS=ft.wrapT=T.RepeatWrapping;ft.repeat.set(29,8);ft.anisotropy=4;
  const floor=new T.MeshStandardMaterial({map:ft,emissiveMap:ft,emissive:0xfff4e2,emissiveIntensity:.39,roughness:.23});
  add(new T.PlaneGeometry(139.6,37.6).rotateX(-Math.PI/2),floor,0,.011,321);
  for(const n of [304,313,314.65,323.7,334.55,337.23])box(0,n,.017,139.3,.145,.01,'#778f9c');
  for(const r of [-47,-23,-6,6,23,47])box(r,321,.016,.15,37.7,.01,'#96a6a9');
  for(const c of SEC){
    for(const s of [-1,1])box(c.r+s,321,.033,.10,9,.014,blue);
    for(let j=0;j<3;j++)box(c.r,320+2*j,.035,.9,.16,.016,'#2589af');
  }
  // 候机区与值机大厅上的双坡白色桁架、格栅及吊灯。
  for(let i=-6;i<=6;i++){
    const r=i*11;
    for(const s of [-1,1]){
      box(r+s*2.75,321,11.15,5.88,37.5,.44,white,false,-s*.27);
      box(r+s*2.75,321,10.94,5.81,37.5,.105,'#fff9d9',true,-s*.27);
    }
    box(r,321,9.94,.15,37.62,.38,steel);
    for(let k=0;k<5;k++)box(r+1+k*1.97,321,12.82,.17,37.55,.45,wood);
    for(const n of [305,315,326,337]){
      box(r,n,8.4,.07,.07,3.51,steel);
      box(r,n,8.16,3.4,.64,.23,steel);
      box(r,n,8.07,3.31,.58,.098,'#fffcdf',true);
    }
  }
  for(const r of [-47,-23,23,47])for(const n of [314.85,335.4]){
    column(r,n,0,1,10.56,white);column(r,n,0,1.12,.44,steel);
    for(const h of [2.6,2.93,9.8])column(r,n,h,1.035,.13,blue);
    for(const s of [-1,1])box(r+s*1.16,n,9.27,.31,.4,3.55,white,false,-s*.79);
    solid(r-.45,r+.45,n-.45,n+.45,y0+11);
  }
  for(const n of [302.22,339.79])for(const y of [3.57,6.45,9.44,12.49])box(0,n,y,139.6,.16,.135,steel);
  // 出发层路边，三个入口均有门号。
  for(const r of [-35,0,35]){
    const num=r===-35?'01':r===0?'03':'05';
    sign(r,340.46,4.24,6.14,1.03,num+'   出 发    Departures',ink,gold);
    for(const s of [-1,1])box(r+3.1*s,340.31,0,.27,.36,4.66,steel);
    box(r,346,6.14,17,.18,.14,'#fff4c4',true);
  }
  for(const j of [-1,1])sign(36*j,340.56,10.8,7,3.3,'T3',blue);
  // 每个值机岛配独立柜号及传送带，不改变旧值机点。
  for(const rc of [-35,35]){
    const island=rc<0?'A':'B';
    box(rc,329.2,3.39,18.45,.28,1.76,ink);
    for(const s of [-1,1]){
      box(rc+s*8.88,327.3,0,.32,.48,4.74,steel);
      box(rc+s*6.22,328.6,4.6,.14,.14,8.7,steel);
      plant(rc+s*9.95,329.05);
    }
    box(rc,327.8,5.09,18.84,3.29,.28,white);
    box(rc,328.9,4.96,18.49,.18,.13,'#fff6ce',true);
    sign(rc,329.41,4.21,17.94,1.49,island+'     国内值机      DOMESTIC CHECK-IN',ink);
    for(let k=0;k<6;k++){
      const r=rc-7.5+k*3;
      sign(r,328.89,2.51,2.58,1.03,island+'0'+(k+1),blue);
      box(r,328.65,3.05,.1,.12,.57,steel);
      box(r,328.2,.08,2.78,.23,.92,white);
      box(r,328.37,.18,2.52,.12,.52,blue);
      box(r,328.05,1.08,2.86,.54,.09,steel);
      box(r,328.68,1.15,.95,.07,.48,ink);
      box(r,328.75,1.23,.81,.05,.29,'#97d9f1',true);
      for(let j=0;j<4;j++)box(r+1.04,328.47+j*.21,.12,.69,.17,.08,steel);
      if(k%2===0){
        box(r+.98,328.98,.19,.51,.43,.7,['#c65947','#31787a','#dca950'][k/2]);
        box(r+.98,328.98,.89,.23,.1,.09,ink);
      }
      for(const n of [330,334]){
        column(r-1.43,n,0,.27,.08,steel);column(r-1.43,n,0,.076,.95,steel);
      }
      box(r-1.43,332,.83,.045,4,.13,blue);
    }
  }
  for(const s of [-1,1]){
    const r=s*13.6;
    hold(r,336,5.2);
    sign(r,336,4.61,13.5,1.21,s===1?'B 值机   /   国际出发  →':'←  餐厅   /   A 值机',ink,gold);
    for(let i=0;i<3;i++){
      const a=s*(8.1+i*2.12);
      desk(a,331.1,1.26,.91,1.13,white);
      box(a,331,1.14,1.23,.44,1.03,blue);
      sign(a,331.37,1.71,1.02,.63,'自助值机',ink);
      box(a,331.58,.82,.78,.04,.07,ink);
      station('self',a,332.32,'自助值机','环岛观光  ·  ¥480',1.47);
    }
  }
  // 单张实时航显。仅在游戏分钟或票态变化后重绘。
  box(0,329,3.02,11.72,.62,4.68,ink);
  hold(0,329,7.68);
  const [dc,d]=ctx.cv(1024,400), dt=new T.CanvasTexture(dc);dt.colorSpace=T.SRGBColorSpace;
  add(new T.PlaneGeometry(11.4,4.43),new T.MeshBasicMaterial({map:dt,toneMapped:false}),0,5.36,329.34);
  station('depart',0,331.4,'查看航班与登机牌','根据当前进度指引下一站',3.4);
  let previous='';
  const clock=()=>Math.floor(ctx.game?.clock?.()??720)%1440;
  const fmt=t=>String(Math.floor(t/60)).padStart(2,'0')+':'+String(t%60).padStart(2,'0');
  const flightStatus=()=>{
    const s=ctx.flight?.state();
    if(s?.phase)return '登机中';
    if(s?.sec)return '请登机';
    if(s?.ticket)return '请安检';
    const t=clock();return t<360||t>=1320?'已停办':'值机中';
  };
  function update(){
    const now=clock(),state=flightStatus(),k=now+state;
    if(previous===k)return;previous=k;
    d.fillStyle='#0c243a';d.fillRect(0,0,1024,400);
    function text(s,x,y,size,c='#fff'){
      d.fillStyle=c;d.font='bold '+size+'px "Microsoft YaHei",sans-serif';d.fillText(s,x,y);
    }
    text('出发航班    DEPARTURES',30,63,45,gold);text(fmt(now),842,63,50);
    d.fillStyle='#204965';d.fillRect(0,87,1024,61);
    const xx=[28,279,544,750];
    ['航班','目的地','登机口','状态'].forEach((t,i)=>text(t,xx[i],131,31));
    ['鹭岛观光','厦门环岛','01',state].forEach((t,i)=>text(t,xx[i],213,43,i===3?'#83eac0':'#fff'));
    text('运营时间    06:00 – 22:00      票价    ¥480',30,279,32,'#aadaf6');
    d.fillStyle='#1c5575';d.fillRect(0,311,1024,88);
    text('←  A 值机岛            ↑  国内安检            B 值机岛  →',29,370,36);
    dt.needsUpdate=true;
  }
  update();
  // 国内候机通道、两侧引导带。保留既有开放行走和登机资格判定。
  sign(0,316.72,3.75,30.2,1.32,'↑     国内安检      DOMESTIC SECURITY    •    01 — 03',ink,gold);
  for(const [i,s] of SEC.entries()){
    const r=s.r;
    sign(r,317,2.74,3.6,.65,'↑    0'+(i+1),'#207369');
    for(const j of [-1,1])box(r+j*1.91,316.37,0,.22,.23,3.35,steel);
    for(let j=0;j<5;j++)box(r-3.19,319.5+j*.39,.93,1.23,.23,.12,steel);
    box(r-3.27,320.3,1.22,1.42,.15,.68,ink);
    box(r-3.27,320.4,1.29,1.29,.06,.5,'#4b8da5',true);
    box(r,316.2,2.2,.88,.13,.067,'#91ffcf',true);
  }
  for(const r of [-43,43]){
    box(r,316,2.57,53,.52,.18,steel);
    for(let j=-5;j<=5;j++)box(r+j*4.74,316.2,.08,.13,.18,2.59,steel);
  }
  sign(0,313.76,5.74,17,1.39,'←   01    02       登机口  Gates       03   →',ink,gold);
  hold(0,313.76,6.36);
  for(const gate of GATES){
    const r=gate.r;
    sign(r,303.6,3.59,5.51,1.3,'0'+(gate.k+1)+'    登机口   Gate',ink,gold);
    box(r,303.5,4.32,.15,.15,8.46,steel);
    const side=gate.k===0?1:-1;
    const a=r+side*3.41;
    desk(a,303.6,2.3,.98,1.08,blue);
    box(a,303.63,1.16,.96,.13,.61,ink);
    sign(a,303.79,1.49,.83,.47,'验票',blue);
    person(a,302.81,960+gate.k);
    for(const s of [-1,1])column(r+s*1.29,304.08,0,.16,1.07,steel);
  }
  for(let k=0;k<6;k++){
    const r=-60+k*22;
    for(let j=0;j<3;j++){
      const n=306+j*2.6;
      box(r,n+.36,.35,8.97,.07,.56,ink);
      for(let m=0;m<=6;m++)box(r-4.5+m*1.5,n,.46,.067,.7,.22,steel);
    }
    if(k!==0&&k!==3)plant(r-5.55,311);
  }
  // 西侧餐饮和东侧问询分区。两处点餐都走游戏的钱包、体力和美食图鉴。
  function dining(r,n,w,c,title,cafe=false){
    box(r,n-3.2,0,w,.36,4.65,c);box(r,n-1.52,4.45,w,4.6,.4,wood);
    box(r,n+.72,4.23,w,.14,.13,'#ffe0a2',true);
    sign(r,n+.92,3.78,w-.18,1.21,title,c);
    for(const j of [-1,1]){
      box(r+(w/2-.2)*j,n-1.5,0,.39,3.52,4.54,wood);
      solid(r+(w/2-.2)*j-.2,r+(w/2-.2)*j+.2,n-3.2,n+.19,y0+4);
      plant(r+j*(w/2+.78),n+.55);
    }
    solid(r-w/2,r+w/2,n-3.4,n-3,y0+4.6);
    desk(r,n,w-1.15,1.17,1.05,wood);
    for(let j=-5;j<=5;j++)box(r+j*(w-2)/11,n+.61,.09,.082,.07,.94,c);
    for(let j=-1;j<=1;j++){
      const pos=r+j*w*.286;
      sign(pos,n-2.81,2.28,w*.257,1.22,cafe?['少糖','奶茶  ¥15','即取'][j+1]:['厦门小吃','沙茶面  ¥25','现煮鲜汤'][j+1],ink,gold);
      column(pos,n,1.14,.42,.18,white);column(pos,n,1.33,.34,.05,'#d47732');
      box(pos,n-1.34,4.06,.61,.61,.25,'#fff1c6',true);
    }
    person(r-1.1,n-1.24,cafe?932:930);
    box(r+1,n+.15,1.14,.85,.24,.66,ink);
    box(r+1,n+.29,1.21,.67,.07,.49,'#6dbfd8',true);
    station(cafe?'tea2':'scm',r,n+1.51,cafe?'奶茶  ·  ¥15':'沙茶面  ·  ¥25',cafe?'候机茶铺  ·  体力 +12':'闽南面馆  ·  体力 +35',3.24);
  }
  dining(-58,324,16,'#913e26','闽 南 面 馆      MINNAN NOODLES');
  dining(60,306.8,10,'#267064','候机茶铺    TEA',true);
  for(const r of [-65,-61,-55,-51])for(const n of [329.32,333.55]){
    column(r,n,0,.23,.76,steel);column(r,n,.74,1.76,.09,wood);
    solid(r-.68,r+.68,n-.68,n+.68,y0+.89);
    for(const s of [-1,1]){
      box(r+s*1.18,n,.13,.67,.73,.33,'#325f67');
      box(r+s*1.47,n,.41,.086,.73,.53,'#325f67');
      column(r+s*.44,n,.83,.19,.26,white);
    }
    column(r,n,.83,.36,.084,white);column(r,n,.91,.32,.046,'#ce8e48');
  }
  // 国际出发在东侧。走到问询台可了解手续，观光机票只走国内通道。
  box(58.3,318,.02,21.7,.48,5.68,'#e8e1d5');
  solid(47.45,69.15,317.76,318.24,y0+5.68);
  sign(58.3,323.26,4.95,19.75,1.31,'国际出发     INTERNATIONAL DEPARTURES',ink,gold);
  hold(58.3,323.2,5.6);
  for(const s of [-1,1]){
    const r=58.3+4.86*s;
    desk(r,323,6.73,1.42,1.16,ink);
    const color=s<0?'#ae3f3c':'#187258';
    sign(r,323.32,3,6.73,1.08,s<0?'申报咨询    Declare':'无申报咨询    Nothing to declare',color);
    for(const a of [-1,1])box(r+a*3.22,323,.06,.16,.21,3.5,steel);
    box(r,323.73,.22,6.16,.12,.67,color);
    box(r-1,323.1,1.26,.86,.16,.57,steel);
    person(r+.35,321.8,s+947);
    station(s<0?'declare':'info',r,324.6,s<0?'查询海关申报流程':'查询国际出发流程','国际出发服务台  ·  观光航班请走国内通道',2.5);
  }
  sign(58.3,318.35,2.55,7.7,1.25,'海关   CUSTOMS',blue);
  for(const s of [-1,1])plant(58.3+s*9.6,324.2);
  // 候机区靠窗座椅、墙面木格栅和返向行走标识。
  for(const r of [-60,-38,-16,6,28,50]){
    for(let j=0;j<3;j++){
      const n=306+j*2.6;
      for(let k=0;k<6;k++){
        const a=r-3.75+k*1.5;
        box(a,n+.215,.46,1.38,.19,.49,k%3===0?'#427d8f':'#38658a');
        box(a,n-.05,.415,1.39,.47,.055,'#418095');
        box(a,n+.127,.87,1.31,.04,.044,steel);
      }
    }
  }
  for(const r of [-69.54,69.54]){
    for(let j=0;j<25;j++){
      if(r>0&&[310,333].some(n=>Math.abs(303.16+j*1.48-n)<3.49))continue;
      box(r,303+j*1.48,.06,.23,.36,8.57,wood);
      box(r*.998,303.32+j*1.48,.06,.28,.14,8.57,'#bd9464');
    }
    box(r,321,8.66,.33,37.59,.13,'#fff3cc',true);
  }
  for(const r of [-57,-32,29,57]){
    sign(r,315.72,1.85,9.8,1.09,r<0?'候机区  ✈   01   02':'候机区  ✈   03',ink,gold,true);
    for(let j=-4;j<=4;j++)box(r+2*j,315.55,.01,.25,.27,2.53,wood);
  }
  for(const r of [-43,-22,23,46])for(const n of [311,325])plant(r,n);
  // 一张静态导向标牌图集。每块牌按自身宽高比排字，避免拉伸字体。
  const cols=4,rows=Math.ceil(signs.length/cols);
  const [atlas,q]=ctx.cv(4096,rows*168);
  const pos=[],uv=[],idx=[];
  signs.forEach(({r,n,y,w,h,txt,bg,fg,flip},i)=>{
    const x=i%cols*1024,y0=Math.floor(i/cols)*168;
    q.fillStyle=bg;q.fillRect(x,y0,1024,168);
    const width=Math.min(1016,Math.round(156*w/h)),height=Math.min(160,Math.round(width*h/w));
    q.fillStyle=fg;q.textAlign='center';q.textBaseline='middle';
    q.font='bold '+Math.round(height*.62)+'px "Microsoft YaHei",sans-serif';
    q.fillText(txt,x+512,y0+85,width*.93);
    const u0=(x+512-width/2)/atlas.width,u1=(x+512+width/2)/atlas.width;
    const v0=1-(y0+84+height/2)/atlas.height,v1=1-(y0+84-height/2)/atlas.height;
    const a=w*(flip?-.5:.5),z=n-320;
    pos.push(r-a,y-h/2,z,r+a,y-h/2,z,r+a,y+h/2,z,r-a,y+h/2,z);
    uv.push(u0,v0,u1,v0,u1,v1,u0,v1);
    const j=i*4;idx.push(j,j+1,j+2,j,j+2,j+3);
  });
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(idx);
  const map=new T.CanvasTexture(atlas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
  add(geo,new T.MeshBasicMaterial({map,toneMapped:false}));
  function batch(list,geometry,lit){
    const mat=lit?new T.MeshBasicMaterial({toneMapped:false}):new T.MeshStandardMaterial({roughness:.54});
    mat.userData.toy=true;
    const b=new T.InstancedMesh(geometry,mat,list.length),o=new T.Object3D();
    list.forEach(([r,n,y,w,d,h,c,rz],i)=>{
      o.position.set(r,y+h/2,n-320);o.scale.set(w,h,d);o.rotation.z=rz;o.updateMatrix();
      b.setMatrixAt(i,o.matrix);b.setColorAt(i,new T.Color(c));
    });
    b.receiveShadow=!lit;root.add(b);
  }
  batch(boxes,new T.BoxGeometry(),false);batch(lights,new T.BoxGeometry(),true);
  batch(cylinders,new T.CylinderGeometry(.5,.5,1,12),false);
  ctx.scene.add(root);
  let t=0;
  function tick(delta){
    if((t-=delta)>0)return;t=.24;
    if(ctx.camera.position.distanceToSquared(root.position)<420*420)update();
  }
  tick(.25);ctx.onFrame.push(tick);
  return {
    points:services,
    refresh:update,
    near(p){return services.find(s=>Math.hypot(s.x-p.x,s.z-p.z)<s.radius&&Math.abs(s.y-p.y)<1.9);},
    state:()=>({services:services.length,signs:signs.length,instances:boxes.length+lights.length+cylinders.length,draws:root.children.length,status:flightStatus()})
  };
}
