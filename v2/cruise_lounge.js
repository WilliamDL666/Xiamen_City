// 远航路新航站楼，参照 docs/外包/邮轮中心实景/13～17。
// 端厅和出发大厅共用原来的 s、t 轴。建筑静态细节与文字各一批，地面反光不重画全城。
import {seaGates} from './finish_ocean.js?v=1012';
import {crafted} from './finish_carve.js?v=1012';
import {fitout} from './arcade_kit.js?v=1012';

export function finishTerminal(ctx,term,{scene,booths,xray,gates,BS,LED_S,gateT0,gateT1,shops,busy,blk,stand,face}){
  const T=ctx.THREE,{toW,tR,smid,s0,s1,g}=term;
  const [x,z]=toW(0,0),[a,c]=toW(1,0),[b,e]=toW(0,1);
  const base=new T.Matrix4().set(a-x,0,b-x,x,0,1,0,g,c-z,0,e-z,z,0,0,0,1);
  const K=fitout(T,scene,'厦门邮轮母港 · 航站楼内装',base);
  const {root,box,tube,turn,sign,beam,plant,panel}=K,pi=Math.PI;
  const navy='#163353',sea='#22608b',breeze='#91bfcf',ice='#f1f6f5',pearl='#fffefa',sand='#ffeec6',
    metal='#96a8b0',dark='#182b3c',gold='#efb542',beech='#d9ae7f',brown='#895939',mint='#6adcce';
  const at=(s,dt)=>tR(s)[0]+dt;
  const staff=(s,t,v=3,ds=0,dt=-1)=>{
    const [x,z]=toW(s,t);stand.push({x,y:g+.03,z,ry:face(ds,dt),v});
  };
  const flat=(s,y,t,w,d,col,k=1)=>panel([[s-w/2,y,t-d/2],[s+w/2,y,t-d/2],[s+w/2,y,t+d/2],[s-w/2,y,t+d/2]],col,k);
  const shadow=(s,t,w,d)=>turn(s,.056,t,[[w*.71,0,'#ccc9c2',1],[w*.42,.001,'#918f8d'],[0,.003,'#626264']],14,d/w);
  function overhead(s,t,w,txt,sub,y=3.28,angle=pi){
    const ax=Math.cos(angle),az=-Math.sin(angle);
    box(s,y,t,w,.71,.145,navy,angle);
    for(const j of [-1,1]){
      tube(s+j*.416*w*ax,y+.71,t+j*.416*w*az,.023,7.89-y-.71,metal,6);
      sign(s-j*az*.08,y+.08,t+j*ax*.08,w-.064,.584,txt,navy,ice,angle+(j<0?pi:0),sub);
    }
    box(s,y,t,w,.07,.159,gold,angle);
  }
  // 抛光石材在视角较低时映出线灯和灯池，地面按实际边界逐段裁剪。
  {
    const pos=[],uv=[],idx=[];
    for(let s=s0+.24;s<s1-.5;s+=.8){
      const l=tR(s),r=tR(s+.8);if(!l||!r)continue;
      const k=pos.length/3;
      for(const [u,v] of [[s,l[0]+.17],[s,l[1]-.17],[s+.8,r[1]-.17],[s+.8,r[0]+.17]]){
        pos.push(u,.049,v);uv.push(u,v);
      }
      idx.push(k,k+1,k+2,k,k+2,k+3);
    }
    const geo=new T.BufferGeometry();geo.setIndex(idx);
    geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    const source=new T.ShaderMaterial({
      side:T.DoubleSide,toneMapped:false,
      vertexShader:`varying vec2 p; varying vec3 dir;
      void main(){p=uv; vec4 w=modelMatrix*vec4(position,1.);dir=(vec4(w.xyz-cameraPosition,0.)*modelMatrix).xyz;
        gl_Position=projectionMatrix*viewMatrix*w;}`,
      fragmentShader:`varying vec2 p; varying vec3 dir;
      void main(){
        vec2 k=p/1.3,dd=max(fwidth(k),vec2(.001));
        vec2 grout=abs(fract(k+.5)-.5)/dd;
        float tile=fract(sin(dot(mod(floor(k),21.),vec2(7.,13.)))*3352.);
        float seam=1.-smoothstep(.0,.71,min(grout.x,grout.y));
        vec3 C=vec3(.644,.632,.606)+(tile-.5)*.061-seam*.062;
        vec2 band=abs(fract(k/8.)-.5);
        C*=1.-.36*(1.-smoothstep(.016,.02,min(band.x,band.y)));
        vec2 sight=p+dir.xz*(7.85/max(.14,-dir.y));
        vec2 strip=abs(fract(sight/8.)-.5);
        float reflection=(1.-smoothstep(.0,.05,strip.x))*.22+(1.-smoothstep(.02,.25,length(strip)))*.91;
        float fade=1.-smoothstep(11.,38.,length(dir));
        C+=vec3(.15,.14,.11)*reflection*fade;
        gl_FragColor=vec4(C,1.);
        #include <colorspace_fragment>
      }`
    });
    source.userData.noToy=true;root.add(new T.Mesh(geo,source));
  }
  for(let s=s0+10;s<s1-6;s+=16){
    const r=tR(s);if(!r)continue;
    for(let t=r[0]+10;t<r[1]-6;t+=16){
      if(term.distEdge(s,t)<4)continue;
      shadow(s,t,1.44,1.44);
      for(const [y,R,h,col] of [[0,.506,.2,metal],[.19,.478,.071,pearl],[7.62,.545,.24,ice],[7.845,.712,.101,sand]]){
        tube(s,y,t,R,h,col,16);
      }
    }
  }
  // 参照中庭照片的白色环廊、双跑扶梯和线形灯。楼上为出发层布景。
  function balcony(s,t,w,d){
    box(s,4.21,t,w,.64,d,ice);
    flat(s,4.204,t,w,d,pearl);
    for(const j of [-1,1]){
      const z=t+j*(d/2-.04);
      box(s,4.204,z,w,.087,.146,sand);
      box(s,5.78,z,w,.052,.055,metal);
      for(let i=-w/2;i<w/2;i+=1.68)box(s+i,4.85,z,.037,.947,.042,metal);
    }
    for(let i=-w/2+2;i<w/2;i+=4){
      flat(s+i,4.196,t,.526,.82,sand,1.5);
      if(i%8===2)plant(s+i,4.857,t,.94);
    }
  }
  const m=smid,entry=at(m,0);
  for(const n of [-1,1]){
    const s=m+n*36,z=entry+8.81;
    balcony(s,z,21,5.3);
    const u=m+n*41.65;
    for(const j of [-1,1])tube(u+j*2,0,z,.388,4.217,ice,18);
    for(const j of [-1,1]){
      const sx=u+j*2;
      if(!busy(sx-.55,sx+.55,z-.55,z+.55))blk(sx-.54,sx+.54,z-.54,z+.54);
    }
  }
  function stair(){
    for(const off of [25,-23,31,-35,35,-31]){
      const u=m+off,z=entry+4.74,sgn=Math.sign(off);
      const L=9.32,H=4.854,w=2.72,v=u+sgn*L;
      const sa=Math.min(u,v)-.6,sb=Math.max(u,v)+.6;
      if(z<Math.max(at(sa,1.73),at(sb,1.73))||busy(sa,sb,z-1.54,z+1.54,.09))continue;
      const x0=m+sgn*25.5;
      // 上端落在同侧回廊外沿。
      if(Math.abs(v-x0)>20)continue;
      const xMid=(u+v)/2;
      box(v+sgn*.622,H-.325,z+1.354,1.62,.324,5.561,ice);
      for(let j=0;j<31;j++){
        const h=(j+1)*H/31,x=u+(j+.5)*(v-u)/31;
        box(x,h-.25,z,L/31+.007,.25,w,metal);
        box(x-sgn*L/64,h,z,.032,.009,w,gold);
      }
      for(let j=-1;j<=1;j++){
        const t=z+j*w/2;
        beam(u,.912,t,v,5.766,t,.064,dark,7);
        beam(u,0,t,v,H,t,.079,ice,7);
        for(let i=0;i<=8;i++)box(u+i*(v-u)/8,i*H/8,t,.058,.91,.056,metal);
        if(j)panel([[u,.08,t],[v,H+.08,t],[v,H-.67,t],[u,-.67,t]],pearl);
      }
      panel([[u,-.67,z-1.36],[u,-.67,z+1.36],[v,H-.67,z+1.36],[v,H-.67,z-1.36]],pearl);
      blk(sa,sb,z-1.542,z+1.542);overhead(xMid,z,5.67,'出发层 · 值船','DEPARTURES',6.47);
      return true;
    }
    return false;
  }
  const stairs=stair();
  // 值船大厅。问询台前立面、秤台、行李带、挂屏、胸卡色的登船牌。
  {
    const t=entry+6.964;
    box(m,.137,t,6,.86,.136,navy);
    for(let j=-20;j<=20;j++)box(m+j*.143,.124,t-.074,.076,.957,.033,beech);
    sign(m,.284,t-.1,3.58,.616,'综合问询  INFORMATION',navy,ice,pi,'厦 门 国 际 邮 轮 中 心');
    shadow(m,t+.52,6.2,1.71);
    for(const j of [-1,1]){
      staff(m+1.23*j,t+1.68,j>0?7:8);plant(m+3.794*j,0,t+.6,1.26);
      box(m+j*1.561,1.164,t+.56,.468,.332,.069,dark);
      box(m+j*1.561,1.309,t+.522,.136,.031,.016,ice);
    }
    for(const j of [-8.2,-5.4,5.4,8.2]){
      box(m+j,1.58,entry+13,2.46,.65,.307,navy);
      sign(m+j,1.622,entry+12.84,2.407,.556,'鹭江 · 海上之旅',navy,sand,pi,'XIAMEN  CRUISE');
    }
    overhead(m-12.66,entry+9.78,5.24,'值船柜台  A  B','CHECK-IN',3.45);
    overhead(m+12.66,entry+9.78,5.24,'值船柜台  C  D','CHECK-IN',3.45);
  }
  for(const [i,offset] of [-39,-21,3,21].entries()){
    const u=m+offset,t=at(u,19);
    const key=String.fromCharCode(65+i);
    shadow(u,t,14.4,2.46);
    box(u,.119,t-.608,13.976,.863,.048,'#396585');
    box(u,.921,t-.637,14,.072,.031,sand);
    box(u,3.19,t+1.75,14.09,.353,.59,navy);
    box(u,3.181,t+1.462,14.09,.064,.061,gold);
    for(const j of [-1,1]){
      box(u+j*6.785,0,t+1.512,.31,3.19,.116,beech);
      sign(u+j*4.956,1.98,t+1.532,1.963,1.147,key,navy,ice,pi);
    }
    for(let k=-2;k<=2;k++){
      const s=u+k*2.6,n=key+'0'+(3-k);
      sign(s,.462,t-.643,1.154,.417,n,navy,ice,pi);
      box(s,.44,t-1.26,1.01,.026,.599,dark);
      for(let j=0;j<7;j++)box(s,.46,t-1.51+.084*j,.927,.016,.018,metal);
      sign(s,1.161,t-.214,.473,.269,'请出示证件',navy,ice,pi);
      box(s+.429,1.127,t-.347,.157,.041,.215,navy);
      if(k%2===0){
        staff(s+.37,t+1.08,[7,8,13][k/2+1]);
        box(s-.346,1.104,t-.01,.144,.006,.224,ice,.18);
        box(s-.346,1.111,t-.01,.143,.006,.064,sea,.18);
      }
      if(k)box(s+.987,.143,t-.656,.051,.746,.049,metal);
    }
  }
  for(const [i,u] of [m-10,m,m+10].entries()){
    const t=at(u,29);
    box(u-.05,1.204,t,2.048,1.073,.945,ice);
    box(u-.05,1.237,t-.492,1.744,.839,.043,'#122236');
    for(let j=0;j<12;j++)box(u-.862+j*.148,1.507,t-.535,.14,.529,.058,'#415566');
    box(u-.048,2.149,t-.497,2.006,.087,.039,sea);
    sign(u-2.81,2.462,t-.14,1.751,.509,'0'+(i+1)+'  安检',navy,ice,pi);
    box(u-2.81,2.345,t,1.796,.657,.242,navy);
    for(let j=-1;j<=1;j+=2)box(u-2.8+j*.451,.33,t-.159,.05,1.685,.031,mint);
    staff(u+2.81,t+.239,7);
    shadow(u,t,4,1.79);
  }
  // 闸口识别屏、边检人工和快捷通道、托运行李。
  for(const [s,t,n] of booths){
    box(s-.18,2.156,t,.148,.74,1.055,navy);
    tube(s-.183,2.86,t,.052,4.99,metal,6);
    box(s-.721,.167,t,.074,.681,1.487,sea);
    sign(s-.761,.349,t,1.228,.315,'边防检查  '+n,navy,ice,-pi/2);
    box(s-.242,1.625,t,.12,.24,.452,ice);
    box(s-.306,1.651,t,.034,.152,.344,breeze);
    shadow(s,t,1.75,1.95);
  }
  for(const t of gates){
    box(BS-.71,1.077,t,.113,.826,.216,metal);
    sign(BS-.776,1.498,t,.28,.321,'↑',navy,mint,-pi/2);
  }
  for(const [s,t] of xray){
    sign(s-1.257,1.369,t,1.39,.297,'行李检查',navy,ice,-pi/2);
    for(let i=0;i<15;i++)box(s+1.31+i*.211,.754,t,.07,.028,.838,metal);
    for(let i=0;i<3;i++)box(s-3.9+i*1.1,.96+(i%2)*.15,t,.17,.04,.068,dark);
  }
  for(const t of [gateT0,gateT1]){
    box(LED_S-2.21,2.965,t,.139,.917,3.466,navy);
    for(const s of [-1,1])tube(LED_S-2.211,3.797,t+s*1.335,.023,4.135,metal,6);
    box(LED_S-2.247,2.951,t,.179,.087,3.46,gold);
    for(const dt of [.4,1.6])sign(LED_S-2.42,.271,t+dt,.224,.56,'↑',navy,mint,-pi/2);
    staff(LED_S-.471,t-1.03,11,-1,0);
  }
  // 出发层的小商铺。每间留中间开口和净空步道，两侧货架，后墙展示柜。
  for(const [j,[s,t]] of shops.entries()){
    const color=['#197062','#963e38','#694530'][j];
    box(s,3.756,t-2.8,10.24,.244,6.07,color);
    flat(s,3.752,t-2.801,10.22,6.04,pearl);
    for(let i=-4;i<=4;i++)flat(s+i,3.728,t-2.918,.148,5.72,sand);
    box(s,.065,t-5.51,9.818,3.681,.218,beech);
    box(s,2.663,t,10,.989,.186,color);
    sign(s,2.767,t+.103,8,.742,['便利店  EXPRESS','厦门伴手礼  GIFTS','简餐 · 饮品  CAFÉ'][j],color,ice);
    box(s,2.603,t,10,.062,.22,sand);
    for(const a of [-1,1]){
      box(s+a*4.852,.068,t-2.787,.238,3.741,5.811,beech);
      for(let j=0;j<19;j++)box(s+a*4.985,.085,t-.25-j*.295,.067,3.557,.072,brown);
      box(s+a*5.031,.398,t-2.781,.044,2.879,4.365,color);
      sign(s+a*5.067,1.313,t-2.781,4.016,1.152,['旅途补给','厦门伴手礼','简餐 · 饮品'][j],color,ice,a*pi/2,'XIAMEN   CRUISE   TERMINAL');
      box(s+a*4.852,.048,t+.12,.256,3.682,.137,brown);
      blk(s+4.85*a-.186,s+4.85*a+.186,t-5.781,t+.177);
      box(s+a*3.415,.04,t-1.94,1.98,.991,.79,color);
      box(s+a*3.415,1.026,t-1.94,2.035,.082,.867,pearl);
      blk(s+a*3.415-1.072,s+a*3.415+1.072,t-2.516,t-1.393);
      shadow(s+a*3.415,t-1.94,2,.995);
      if(a>0)staff(s+3.26,t-2.798,11,0,1);
      if(crafted&&j===0)continue;
      if(j===2){
        if(crafted)continue;
        K.pastry(s+a*3.737,1.114,t-1.974);
        K.latte(s+a*3.177,1.114,t-1.974);
      }else{
        for(let k=0;k<5;k++)box(s+a*3.413+(k-2)*.349,1.11,t-1.984,.273,.223+k%2*.121,.236,[gold,sea,brown,mint,beech][k]);
      }
    }
    blk(s-4.8,s+4.8,t-5.89,t-4.62);
    for(let k=0;k<4;k++){
      const y=.478+k*.523;
      box(s,y,t-5.15,9.39,.073,.56,pearl);
      for(let i=-13;i<=13;i++){
        const x=s+i*.339,col=[gold,sea,'#ec725a',mint,navy,sand][(i+19+k*5)%6];
        box(x,y+.073,t-5.11,.272,.272+(i+13)%2*.118,.293,col);
        box(x,y+.168,t-4.953,.183,.09,.022,ice);
      }
    }
    sign(s,2.63,t-5.31,7.6,.622,['旅途补给','闽南风物','手冲咖啡  ·  轻食'][j],brown,ice);
    const [n,p,st]=[['矿泉水',3,4],['厦门馅饼',15,12],['拿铁',22,10]][j];
    const where=['便利店','厦门伴手礼','简餐 · 饮品'][j];
    term.IA.push({s:s+3.11,t:t-.877,r:1.63,label:()=>['买'+n,where+' · ¥'+p+' · 体力 +'+st],
      act:()=>{
        ctx.tablePlay.eat({n,p,st,kind:'food',id:'terminal_snack_'+j,where});
      }});
  }
  // 北侧咖啡吧与南侧免税店，原收银和交互落点不动。
  {
    const s=s0+22,t=at(s,6);
    box(s,2.84,t-1.225,7.6,1.21,.132,brown);
    box(s,3.975,t,8.659,.209,3.57,beech);
    flat(s,3.966,t,8.618,3.54,'#fff2dc');
    for(const u of [-2.89,2.89])box(s+u,1.056,t+.682,.15,2.997,.15,brown);
    for(let j=-2;j<=2;j++){
      const u=s+j*1.119;
      tube(u,2.312,t,.018,1.66,dark,6);
      turn(u,2.204,t,[[0,0,sand],[.237,.001,gold],[.16,.144,beech],[0,.212,brown]],10);
      K.latte(u,1.11,t-.8);
    }
    staff(s+1.09,t+1.58,3);
    const u=s1-22,v=at(u,4);
    box(u,4.2,v+.089,14.022,1.236,.159,'#792539');
    box(u,5.406,v+.063,14.314,.144,.299,gold);
    for(let k=0;k<6;k++)for(let i=0;i<5;i++){
      const y=.512+i*.59;
      box(u-6+k*2.2,y,v+5.516,1.47,.064,.362,brown);
      for(const j of [-1,0,1])box(u-6+k*2.2+j*.39,y+.078,v+5.503,.259,.299,.26,[gold,sea,mint][j+1]);
    }
  }
  K.flush();
  seaGates(root,m,shops,at);
  return {stairs};
}
