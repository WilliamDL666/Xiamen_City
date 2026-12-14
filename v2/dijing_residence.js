// 帝景苑主层的固定陈设。坐标、材质、光影开关和合批均沿用 penthouse。
// 杯具、软包、灯带和五金依附原家具；活动件（冰箱门、镜面、屏幕）不并入。
const legacy=new URLSearchParams(location.search);
export const residence=!legacy.has('oldresidence')&&!legacy.has('oldskyhome');

// 闽南花砖纹样转成同色压纹。保留原布纤维，只在软包上铺排。
export function jacquard(q,w,h,linen){
  linen(q,w,h);
  q.save();
  const r=w/8;
  q.scale(1,h/w);
  for(let j=-1;j<=8;j++)for(let i=-1;i<=8;i++){
    const x=r*(i+(j&1)*.5),y=j*r;
    q.beginPath();
    for(let n=0;n<4;n++){
      const a=Math.PI*.5*n;
      q.ellipse(x+.245*r*Math.cos(a),y+.245*r*Math.sin(a),r*.201,r*.104,a,0,2*Math.PI);
      q.closePath();
    }
    q.strokeStyle='#31445439';q.lineWidth=1.15;q.stroke();
    q.fillStyle='#515d7814';q.fill();
    q.beginPath();q.arc(x,y,r*.071,0,Math.PI*2);q.fillStyle='#45434150';q.fill();
  }
  q.restore();
}

export function promenade({THREE:T,RoundedBoxGeometry,add,cyl,disc,hs,ht,LZ,DX,DZ,KX,BDX,BDZ,BZ2,TBX,TBZ,px0,pz0,pz1,renewed,m}){
  const {brassM:gold,steelM:steel,whiteM:ivory,blackM:ink,walnutM:wood,marbleM:stone,
    darkStoneM:slate,velvetM:ocean,camelM:tan,linenM:linen,duvetM:silk,globeM:lamp,
    pinkM:pink,greenM:leaf,petalM:petal,orangeM:amber,blobM:shade}=m;
  const pi=Math.PI,half=pi/2,sides=[-1,1];
  const b=(x,y,z,w,h,d,mat,turn=0,round=0,tilt=0)=>{
    const g=round?new RoundedBoxGeometry(w,h,d,1,round):new T.BoxGeometry(w,h,d);
    add(g.rotateX(tilt).rotateY(turn).translate(x,y,z),mat);
  };
  const ring=(x,y,z,r,t,mat,n=20)=>add(new T.TorusGeometry(r,t,5,n).rotateX(half).translate(x,y,z),mat);
  const spin=(x,y,z,pts,mat,n=18)=>add(new T.LatheGeometry(pts.map(([r,h])=>new T.Vector2(r,h)),n).translate(x,y,z),mat);
  const curve=(pts,r,mat,n=8)=>add(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(q=>new T.Vector3(...q))),n,r,5),mat);
  const oval=(x,y,z,w,h,d,mat,roll=0,turn=0)=>add(new T.SphereGeometry(1,9,6).scale(w,h,d).rotateZ(roll).rotateY(turn).translate(x,y,z),mat);
  // 地毯普遍高于原地板接触影。只在家具脚下补一层柔阴。
  const shadow=(x,z,w,d,y=.062)=>add(new T.PlaneGeometry(w,d).rotateX(-half).translate(x,y,z),shade);
  function flowers(x,y,z,size){
    // 迎光的玉兰枝，分两层花瓣，枝条、叶脉和花心共用原有材质。
    for(let i=0;i<5;i++){
      const a=2.4*i,cs=Math.cos(a),sn=Math.sin(a),h=size*(.49-.052*i),r=size*(.127+.038*i);
      const X=x+r*cs,Z=z-r*sn;
      curve([[x,y,z],[x+.37*r*cs,y+h*.69,z-.37*r*sn],[X,y+h,Z]],.007*size,leaf,5);
      oval(x+.46*r*cs,y+h*.72,z-.46*r*sn,size*.105,size*.016,size*.037,leaf,.44,a-.22);
      for(let j=0;j<5;j++){
        const u=j*1.257+i;
        oval(X+.039*size*Math.cos(u),y+h+.014*size,Z-.039*size*Math.sin(u),
          .052*size,.016*size,.029*size,i%2?petal:pink,.42,u);
      }
      oval(X,y+h+.025*size,Z,size*.021,size*.022,size*.021,amber);
    }
  }
  // 玄关白鹭的羽翅、嵌铜圆台和海浪雕纹。
  shadow(0,7.2,2.1,1.96,.043);
  for(const [y,r,t] of [[.073,.459,.019],[.135,.457,.006],[.932,.425,.011],[1.046,.48,.007]])ring(0,y,7.2,r,t,gold,48);
  for(const s of sides){
    oval(.074*s,2.396,6.661,.011,.011,.013,ink);
    for(let j=0;j<9;j++){
      const length=.36-j*.019;
      oval(s*(.38-.011*j),1.831-.031*j,7.157+.028*j,.055,length,.043,j===0?gold:ivory,-s*(.76+.035*j),s*.15);
    }
    for(let i=0;i<3;i++)curve([[s*.36,1.055,7.2],[s*.292,1.124+i*.052,7.22],[s*.143,1.11+i*.061,7.3],[s*.2,1.095+i*.055,7.32]],.019,i===2?gold:ivory);
  }
  for(let j=0;j<36;j++){
    const a=j*pi/18,r=.439;
    b(Math.cos(a)*r,.518,7.2+Math.sin(a)*r,.039,.734,.023,j%3?slate:gold,-a);
  }
  // 客厅的弧形组合沙发、石几与窗边单人位。
  for(let j=0;j<14;j++){
    const a=pi+.425+j*(pi-.85)/13;
    shadow(3.78*Math.cos(a),LZ+3.78*Math.sin(a),2.13,2.13,.064);
  }
  for(const s of sides){
    const x=s*3.4,z=LZ+3.6;
    b(x,.50,z-.022,.77,.136,.729,tan,0,.064);
    b(x,.733,z+.204,.74,.40,.219,linen,0,.103,.165);
    b(x,.637,z+.031,.505,.196,.183,ocean,0,.083);
    for(const t of sides)b(x+t*.442,.695,z,.099,.042,.73,wood,0,.013);
    shadow(x,z,1.76,1.62);
    for(const [w,y] of [[.259,.582],[.244,.563]])ring(x+s*.85,y,z,w,.007,gold);
  }
  ring(-.2,.348,LZ+.2,1.048,.01,gold,64);
  ring(1.55,.445,LZ+1.3,.546,.008,gold,40);
  shadow(-.2,LZ+.2,3.04,3.04);
  shadow(1.55,LZ+1.3,1.47,1.47);
  // 西餐长桌。骨瓷金边、折叠餐巾和高脚杯，中央保留原桌花与烛台。
  shadow(DX,DZ,3.97,7.65,.068);
  for(const s of sides){
    b(DX+s*1.098,.732,DZ,.012,.018,5.53,gold);
    for(const q of [-2.1,-.7,.7,2.1]){
      const x=DX+s*.7,z=DZ+q;
      shadow(x,z,.48,.48,.783);
      ring(x,.798,z,.151,.004,gold);
      b(x,.814,z,.204,.032,.084,ocean,.19*s,.011);
      b(x,.831,z,.036,.008,.112,gold,.19*s);
      for(const d of sides){
        b(x,.788,z+d*.206,.213,.007,.013,steel);
        b(x+s*.059,.791,z+d*.206,.105,.01,.018,gold);
      }
      const u=x-s*.254;
      spin(u,.781,z+.123,[[.039,0],[.039,.005],[.005,.012],[.005,.098],[.035,.114],[.044,.151],[.039,.188],[0,.188]],steel,12);
      disc(u,z+.123,.036,.97,wood,12);
      b(DX+s*1.5,.527,z,.455,.049,.484,tan,0,.02);
      shadow(DX+s*1.5,z,.87,.81);
    }
  }
  // 厨房。双耳珐琅汤锅、铜旋钮、龙头、水槽拉篮、下柜压条。
  {
    const x=KX-.25,z=-9.2;
    spin(x,.966,z,[[.102,0],[.119,.024],[.121,.151],[.132,.155],[.129,.17],[0,.17]],ocean);
    spin(x,1.136,z,[[.122,0],[.103,.019],[.043,.035],[0,.035]],steel);
    ring(x,1.131,z,.129,.006,gold);
    cyl(x,z,.03,.016,1.17,1.197,gold,12);
    for(const s of sides)curve([[x+s*.12,1.096,z-.051],[x+s*.172,1.097,z-.036],[x+s*.172,1.097,z+.036],[x+s*.12,1.096,z+.051]],.009,gold);
    for(let i=0;i<4;i++)cyl(KX-.15+.10*i,-8.624,.019,.019,.961,.969,i===1?lamp:steel,8);
    for(let i=0;i<4;i++){
      const u=-6.65,t=-16.728+.079*i;
      b(u,.996,t,.406,.012,.013,steel);
    }
    for(let k=0;k<2;k++)b(-6.65-.19+.38*k,.989,-16.61,.016,.013,.294,steel);
    cyl(-6.687,-16.32,.026,.022,1.247,1.30,gold,14);
    for(let i=0;i<10;i++){
      const z=-16.95+(i-4.5)*.77;
      for(const s of sides)b(-6.984,.466,z+s*.338,.008,.534,.009,gold);
      for(const y of [.201,.729])b(-6.984,y,z,.008,.008,.684,gold);
    }
    for(let i=0;i<8;i++){
      const x=KX-1.435+i*.41;
      for(let j=-3;j<=3;j++)b(x+.051*j,.474,-15.525,.018,.56,.012,slate);
    }
    for(let s of sides)shadow(KX+s,-14.798,1.03,1.05,.058);
    shadow(KX,-15.91,5.62,2.43);
  }
  // 私影座位背面皮革嵌板、滚边与独立头枕。前方投影光路不设装饰。
  if(renewed){
    for(let i=-2;i<=2;i++){
      const x=i*1.06;
      // 原椅背约 6.8° 后仰。
      b(x,.793,-13.279,.719,.827,.047,wood,0,.022,-.118);
      b(x,.793,-13.308,.653,.753,.029,ocean,0,.014,-.118);
      for(const s of sides)b(x+s*.328,.8,-13.318,.013,.739,.009,gold,0,0,-.118);
      b(x,1.049,-13.36,.173,.045,.008,gold,0,0,-.118);
      for(let j=-2;j<=2;j++)b(x+j*.106,.695,-13.318,.018,.459,.017,slate,0,0,-.118);
      shadow(x,-12.75,1.7,1.89,.068);
    }
  }
  {
    const z=-hs+3.6;
    // 书房皮革写字垫和桌下抽屉，侧柜上的拱形钟。
    shadow(0,z,4.12,2.14);
    b(0,.781,z,1.41,.002,.812,ocean);
    for(const s of sides){
      b(s*.673,.783,z,.004,.002,.781,gold);
      b(0,.783,z+s*.391,1.35,.002,.004,gold);
      for(let i=0;i<3;i++){
        b(s*.954,.642-i*.192,z,.463,.181,.838,wood);
        b(s*.954,.646-i*.192,z+.425,.135,.017,.021,gold);
      }
    }
    const x=-5.648,t=-16.35;
    b(x,.853,t,.279,.058,.512,slate,0,.02);
    b(x,1.006,t,.155,.265,.349,wood,0,.03);
    add(new T.CylinderGeometry(.175,.175,.159,30).rotateZ(-half).translate(x,1.13,t),wood);
    add(new T.CircleGeometry(.151,32).rotateY(half).translate(x+.081,1.13,t),ivory);
    add(new T.TorusGeometry(.145,.012,5,32).rotateY(half).translate(x+.084,1.13,t),gold);
    for(let j=0;j<12;j++)b(x+.084,1.13+.116*Math.sin(j*pi/6),t+.116*Math.cos(j*pi/6),.005,.018,.008,ink,0,0,half+j*pi/6);
    curve([[x+.091,1.189,t-.081],[x+.091,1.13,t],[x+.091,1.166,t+.048]],.005,ink,4);
  }
  // 主卧。抽屉双框、梳妆凳软包、玉兰花、床尾长凳与窗侧卧榻。
  flowers(14.295,1.157,-16.27,1.17);
  for(const s of sides)flowers(s*4.721,1.388,4.35,1.13);
  for(let i=0;i<3;i++){
    const x=10.9+(i-1)*.513;
    b(x,.403,-15.837,.499,.652,.026,wood);
    for(const y of [.251,.569]){
      b(x,y,-15.819,.473,.302,.017,slate);
      b(x,y,-15.805,.451,.28,.012,ivory);
      b(x,y+.069,-15.788,.142,.022,.025,gold);
    }
  }
  spin(10.9,.024,-15.5,[[.224,0],[.217,.036],[.07,.056],[.041,.126]],gold);
  spin(10.9,.397,-15.5,[[.168,0],[.242,.025],[.252,.096],[.204,.134],[0,.138]],ocean,26);
  ring(10.9,.494,-15.5,.248,.007,gold);
  shadow(10.9,-15.5,.93,.93);
  for(let i=-3;i<=3;i++)b(BDX+2.95,.482,BDZ+i*.222,.477,.086,.218,tan,0,.037);
  b(BDX+3.2,.396,BDZ,.018,.019,1.552,gold);
  shadow(BDX+1.7,BDZ,4.83,3.52);
  {
    const x=ht-2.4,z=BZ2+1.6;
    // 同一局部坐标建靠背、座面和锥脚。
    const at=(u,v)=>[x+u*Math.cos(.5)+v*Math.sin(.5),z-u*Math.sin(.5)+v*Math.cos(.5)];
    b(x,.292,z,1.702,.39,.69,ocean,.5,.083);
    b(x,.537,z,1.56,.126,.644,silk,.5,.061);
    const [X,Z]=at(-.718,0);
    b(X,.69,Z,.257,.586,.692,ocean,.5,.1);
    const [a,c]=at(-.474,0);
    b(a,.729,c,.247,.252,.514,tan,.5,.108);
    for(const s of sides)for(const q of sides){
      const [u,v]=at(.695*s,.24*q);
      cyl(u,v,.039,.027,.022,.124,gold,8);
    }
    shadow(x,z,2.57,1.88);
  }
  // 双台盆凹面与镀金出水臂、浴缸木座和淋浴地漏。
  for(const x of [10.2,12.2]){
    const z=BZ2-.42;
    spin(x,.9,z,[[.165,0],[.204,.059],[.222,.131],[.222,.14],[.209,.14],[.187,.071],[.093,.026],[0,.026]],ivory,28);
    ring(x,1.039,z,.217,.004,gold,28);
    disc(x,z,.028,.929,steel,16);
    curve([[x,1.152,z+.278],[x,1.211,z+.25],[x,1.211,z+.123],[x,1.16,z+.113]],.014,gold);
    for(const s of sides)cyl(x+s*.116,z+.234,.025,.028,.9,.961,gold,12);
  }
  shadow(TBX,TBZ,1.98,3.1,.073);
  for(const y of [.12,.543])add(new T.TorusGeometry(y>.2?.48:.454,.008,5,36).rotateX(half).scale(1,1,1.9).translate(TBX,y,TBZ),gold);
  cyl(TBX+.45,TBZ+1.25,.101,.134,.021,.101,stone);
  for(let i=0;i<2;i++)cyl(TBX+.45,TBZ+1.25,.054,.054,.22+i*.14,.24+i*.14,gold,12);
  b(7.31,.077,-hs+.816,1.55,.009,.082,steel);
  for(let j=-12;j<=12;j++)b(7.31+j*.057,.082,-hs+.816,.023,.003,.064,ink);
  // 泳池躺椅的后仰头枕、侧翼搁臂、柚木支架与铜扣。
  for(let j=0,z=pz0+3.6;j<5&&z<pz1-1;j++,z+=3){
    const x=px0-1.7;
    shadow(x-.19,z,3.04,1.4,.059);
    add(new RoundedBoxGeometry(.32,.14,.598,1,.06).rotateZ(-.75).translate(x-1.126,.875,z),j%2?ocean:tan);
    for(const s of sides){
      const t=z+.373*s;
      b(x-.27,.528,t,.948,.045,.058,wood,0,.014);
      for(const p of sides)b(x-.27+.351*p,.389,t,.031,.263,.029,gold);
      add(new T.BoxGeometry(.854,.068,.034).rotateZ(-.75).translate(x-1.056,.615,t-.022*s),wood);
      b(x-.899,.386,t-.022*s,.033,.291,.035,gold);
    }
  }
}
