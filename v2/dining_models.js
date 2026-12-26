// 桌上器皿与食物。曲面使用手绘色阶和法线烘焙，按能单独活动的部件合批。
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
const tau=Math.PI*2;
export const china=0xfff3df,jade=0x126768,ink=0x292639,gold=0xe9a24c;
const sprouts=[0x61aa44,0x8bba35,0x36965b,0xc7dd61];
export function sculpt(T){
  const parts=[],color=new T.Color(),light=new T.Vector3(-.45,.86,.26).normalize(),n=new T.Vector3();
  function shape(g,x,y,z,c,rot=0,sx=1,sy=1,sz=1){
    g.scale(sx,sy,sz);
    if(rot)g.rotateY(rot);
    g.translate(x,y,z);
    if(g.index){const old=g;g=g.toNonIndexed();old.dispose()}
    const norm=g.getAttribute('normal'),rgb=new Float32Array(norm.count*3);
    color.set(c);
    for(let i=0;i<norm.count;i++){
      const dot=n.fromBufferAttribute(norm,i).dot(light),k=.48+.61*Math.max(0,dot)+.14*dot;
      rgb[i*3]=color.r*k+.009;rgb[i*3+1]=color.g*k+.004;rgb[i*3+2]=color.b*(k+.045)+.008;
    }
    g.deleteAttribute('uv');g.deleteAttribute('normal');g.setAttribute('color',new T.BufferAttribute(rgb,3));parts.push(g);
  }
  function box(x,y,z,w,h,d,c,r=0,a=0){shape(r?new RoundedBoxGeometry(w,h,d,2,r):new T.BoxGeometry(w,h,d),x,y,z,c,a)}
  function oval(x,y,z,w,h,d,c,a=0,k=14){shape(new T.SphereGeometry(1,k,Math.max(5,k/2|0)),x,y,z,c,a,w,h,d)}
  function wheel(x,y,z,r,h,c,rb=r,num=48){shape(new T.CylinderGeometry(r,rb,h,num),x,y,z,c)}
  function ring(x,y,z,r,t,c,portion=tau,a=0){shape(new T.TorusGeometry(r,t,8,Math.max(12,Math.floor(portion*9)),portion).rotateX(-Math.PI/2),x,y,z,c,a)}
  function line(points,r,c,steps=10){
    shape(new T.TubeGeometry(new T.CatmullRomCurve3(points.map(v=>new T.Vector3(...v))),steps,r,7),0,0,0,c)
  }
  function lathe(x,y,z,profile,c){shape(new T.LatheGeometry(profile.map(([r,h])=>new T.Vector2(r,h)),64),x,y,z,c)}
  function plate(x,y,z,r,c=china){
    const pts=[[0,.015],[.58,.015],[.62,.007],[.74,.016],[.94,.089],[1,.13],[.99,.155],[.92,.143],[.77,.076],[.65,.056],[0,.056]];
    lathe(x,y,z,pts.map(([a,h])=>[a*r,h*r]),c);
    ring(x,y+.153*r,z,.98*r,.012*r,gold);ring(x,y+.115*r,z,.854*r,.009*r,c===china?jade:china);
    for(let i=0;i<28;i++){
      const a=i*tau/28;
      oval(x+.918*r*Math.cos(a),y+.146*r,z+.918*r*Math.sin(a),.022*r,.008*r,.04*r,i%2?gold:0x40959b,-a,7);
    }
  }
  function leaves(x,y,z,r,count=8){
    for(let i=0;i<count;i++){
      const a=tau*i/count+.24*Math.sin(i*2.2),dx=Math.cos(a),dz=Math.sin(a);
      const leaf=new T.PlaneGeometry(r*.77,r*.49,10,6).rotateX(-Math.PI/2),pos=leaf.attributes.position;
      const length=.84+.15*Math.cos(i*3.7);
      for(let j=0;j<pos.count;j++){
        const u=pos.getX(j)/r+.385,v=pos.getZ(j)/r;
        const s=Math.abs(v)*4;
        pos.setXYZ(j,r*(u+.083)*length,r*(.089+.067*Math.sin(i)+s*(.113+.079*Math.cos(27*u+i))+.139*u*u),r*v*(.6+Math.sin(3.55*u)*.74+.19*Math.cos(u*32+i)));
      }
      leaf.computeVertexNormals();
      shape(leaf,x,y+.015,z,sprouts[i%4],-a);
      line([[x,y+.067,z],[x+dx*r*.42,y+.069,z+dz*r*.42],[x+dx*r*.79,y+.055,z+dz*r*.79]],.009,0xcadf7d,4)
    }
  }
  function sesame(x,y,z,r,count=15){
    for(let i=0;i<count;i++){
      const a=i*2.4,d=r*Math.sqrt((i+.4)/count);
      oval(x+Math.cos(a)*d,y,z+Math.sin(a)*d,.023,.008,.011,i%3?0xffe3a3:0xb57530,a,7);
    }
  }
  function finish(){
    const geo=mergeGeometries(parts);parts.forEach(p=>p.dispose());parts.length=0;
    const mesh=new T.Mesh(geo,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,toneMapped:false}));
    mesh.frustumCulled=false;return mesh;
  }
  return {box,oval,wheel,ring,line,lathe,plate,leaves,sesame,shape,finish}
}

// 用样条轮廓生成肉片和油花，烹调时让同一块肉卷边收缩。
function carve(T,b,steak,done){
  const w=steak?.429:.369,d=steak?.273:.188,h=steak?.156:.098;
  const outline=[[-.98,-.1],[-.84,-.83],[-.51,-.94],[-.34,-.81],[-.02,-.86],[.22,-.97],[.68,-.83],[.93,-.52],[.98,.19],[.79,.64],[.55,.87],[.13,.98],[-.18,.84],[-.53,.9],[-.9,.55]];
  const geo=new T.Shape();geo.moveTo(outline[0][0]*w,outline[0][1]*d);
  geo.splineThru([...outline.slice(1),outline[0]].map(([x,z])=>new T.Vector2(x*w,z*d)));
  const cut=(height,col,bevel=.01)=>{
    const g=new T.ExtrudeGeometry(geo,{steps:1,curveSegments:3,depth:h-2*bevel,bevelEnabled:true,bevelThickness:bevel,bevelSize:bevel,bevelSegments:2});
    g.rotateX(-Math.PI/2);b.shape(g,0,bevel+height,0,col)
  };
  cut(0,done?0x91391c:0xcf2926,.016);
  function ribbon(xs,thick,c,surface=h+.004){
    b.line(xs.map(([x,z])=>[x*w,surface,z*d]),thick,c,12);
  }
  if(!done){
    ribbon([[-.88,.22],[-.71,.43],[-.51,.51],[-.15,.31],[.1,.16],[.37,-.124],[.65,-.22],[.922,-.1]],.017,0xffb68b);
    ribbon([[-.03,.276],[.23,.42],[.55,.623],[.76,.55]],.012,0xffa17f);
    ribbon([[-.585,-.51],[-.52,-.19],[-.38,.03],[-.24,.31]],.008,0xffdfbc);
    for(let j=0;j<32;j++){
      const a=j*2.399,r=Math.sqrt((j+.24)/33),x=Math.sin(a)*r*.785,z=Math.cos(a)*r*.732;
      const c=[0xf06558,0xffbaa1,0xb5281f,0xff8d74][j%4];
      ribbon([[x-.091,z-.051],[x,z+.018],[x+.041,z+.132]],.0041+j%3*.0014,c,h+.002);
    }
    ribbon([[-.845,-.56],[-.623,-.771],[-.248,-.748],[.023,-.856],[.438,-.816],[.818,-.571]],.019,0xffdac1);
  }else{
    for(let j=-2;j<3;j++)ribbon([[j*.286-.174,-.625],[j*.298,.03],[j*.286+.14,.66]],.014,0x561907);
    for(let i=0;i<39;i++){
      const a=i*2.4,r=Math.sqrt(i/40)*.77;
      b.oval(r*w*Math.cos(a),h+.004,r*d*Math.sin(a),.013,.005,.008,[0xffbf52,0x74312a,0x491900,0xe87f30][i%4],a,7);
    }
  }
}

export function portion(T,type,name,done=false){
  const {box,oval,wheel,line,ring,leaves,sesame,shape,finish}=sculpt(T);
  if(type==='sushi'){
    box(0,.098,0,.56,.186,.3,china,.089);
    for(let i=0;i<20;i++)oval(.23*Math.cos(i*2.3),.14+(i%4)*.011,.127*Math.sin(i*2.3),.044,.037,.025,0xffedcf,i,7);
    box(0,.221,0,.65,.115,.324,0xff6e45,.056);
    for(let i=-2;i<3;i++)line([[i*.114-.042,.258,-.144],[i*.114,.28,-.025],[i*.114+.055,.278,.12],[i*.114+.059,.22,.161]],.014,0xffd09b);
    sesame(0,.29,0,.1,4)
  }else if(/虾滑|鱼丸|虾饺|叉烧包|流沙包/.test(name)){
    oval(0,.108,0,.185,.128,.16,/虾/.test(name)?0xffbb97:china);
    for(let i=0;i<10;i++){const a=i*tau/10;oval(.08*Math.cos(a),.17,.08*Math.sin(a),.103,.073,.045,0xffe2b4,-a,10)}
    sesame(0,.244,0,.045,3)
  }else if(/腐竹|冬瓜|鸭血|毛肚/.test(name)){
    const c=/冬瓜/.test(name)?0xcbe7a0:/鸭血/.test(name)?0x792532:/腐竹/.test(name)?0xf3b45e:0x60534f;
    box(0,.049,0,.48,.095,.31,c,.043);
    if(/毛肚|腐竹/.test(name))for(let i=-5;i<=5;i++)line([[i*.038,.092,-.148],[i*.038+.016,.11,0],[i*.038,.09,.148]],.013,c);
  }else if(/手擀面/.test(name)){
    for(let i=0;i<8;i++)ring(0,.018+i*.016,0,.138+.034*Math.sin(i),.026,0xffdf9d,5.6,i)
  }else if(/冰淇淋|冰沙|麦旋风|烧仙草/.test(name)){
    wheel(0,.117,0,.212,.226,0xe5a34a,.146);
    for(let i=0;i<3;i++)oval(i===0?0:i===1?.095:-.095,i===0?.454:.296,0,.139,.136,.142,[0xffc34b,0xdff9bc,0xff817e][i]);
    sesame(0,.589,0,.05,5);
  }else if(type!=='burger'&&/可颂|牛角包|酥|蛋挞|曲奇/.test(name)){
    for(let i=-3;i<=3;i++)oval(i*.08,.09,i*i*.016,.08,.142-.019*Math.abs(i),.154-.02*Math.abs(i),i%2?0xec9431:0xffb24c,i*.239);
  }else if(type==='cake'){
    for(let i=0;i<5;i++)box(0,.032+i*.061,0,.46,.064,.36,i%2?china:0xe8a94c,.024);
    oval(0,.359,0,.11,.091,.09,0xe52440);leaves(.012,.414,0,.088,4)
  }else if(type==='burger'&&!/薯条|鸡块|麦乐鸡/.test(name)){
    wheel(0,.048,0,.351,.086,0xe59635,.298);wheel(0,.104,0,.346,.032,0xdf3523);
    wheel(0,.18,0,.372,.119,0x6b2917);box(0,.245,0,.575,.023,.575,0xffb214,.012,.58);leaves(0,.243,0,.424);
    oval(0,.35,0,.38,.148,.38,0xda7222);sesame(0,.492,0,.137);
  }else if(/石斑|海蛎/.test(name)){
    oval(0,.08,0,.348,.104,.16,0xeba55a);
    for(let i=0;i<4;i++)line([[-.14+i*.105,.149,-.092],[-.19+i*.105,.189,0],[-.23+i*.105,.15,.095]],.015,china);
  }else{
    // 商场用餐的常见形状按菜名区分。
    if(/薯条/.test(name)){
      for(let j=0;j<9;j++)box((j%3-1)*.112,.045+Math.floor(j/3)*.072,.05*Math.sin(j),.085,.085,.53,0xffb532,.015,.24*Math.sin(j));
    }else if(/鸡|凤爪/.test(name)){
      for(let i=-1;i<=1;i++)oval(.145*i,.115,i%2*.079,.134,.125,.139,0xd2762a,.24*i);
      sesame(0,.225,0,.16);
    }else if(/烧肉粽/.test(name)){
      shape(new T.ConeGeometry(.245,.381,4),0,.194,0,0x547031,.7);
      for(const j of [-1,1])line([[j*.165,.011,-.1],[j*.057,.27,0],[j*.105,.011,.113]],.011,0xffcb83);
    }else if(/羊肉串/.test(name)){
      for(let j=-1;j<=1;j++){
        box(0,.075,j*.14,.925,.022,.019,gold,.009);
        for(let i=-2;i<=1;i++)box(i*.131,.081,j*.14,.134,.139,.13,i===-1?0xd78436:0x9e411e,.048,.17*j);
      }
      sesame(0,.154,0,.198);
    }else if(/虾肠|肠粉/.test(name)){
      for(let j=-1;j<=1;j++)shape(new T.CylinderGeometry(.067,.065,.49,14).rotateZ(1.57),0,.078,j*.138,china);
    }else if(/土笋冻/.test(name)){
      wheel(0,.085,0,.13,.165,0xecd3a6,.177);
      sesame(0,.17,0,.093)
    }else carve(T,{line,shape,oval},type==="steak",done||type!=="grill"&&type!=="pot");
  }
  return finish()
}

export function wares(T,type,name){
  const pot=type==='pot',grill=type==='grill',cup=type==='cup',soup=type==='soup';
  const {box,oval,wheel,lathe,ring,line,plate,leaves,sesame,finish}=sculpt(T);
  if(pot||grill){
    wheel(0,.056,0,1.214,.11,ink,1.18);ring(0,.105,0,1.202,.019,gold);
    wheel(0,.139,0,1.131,.077,0x67292b);ring(0,.182,0,1.108,.027,0xff7b1e);
    if(pot){
      lathe(0,0,0,[[.76,.16],[.982,.215],[1.045,.32],[1.08,.566],[1.05,.566],[1.013,.497],[.954,.282],[0,.235]],0xcf783c);
      for(const s of [-1,1]){
        line([[s*.984,.435,-.24],[s*1.24,.447,-.214],[s*1.24,.447,.214],[s*.984,.435,.24]],.055,gold,16);
        box(s*1.25,.451,0,.12,.123,.307,0x55271e,.048);
        for(const z of [-.149,.149])oval(s*1.03,.456,z,.04,.042,.038,0xffd27a)
      }
      ring(0,.529,0,1.079,.022,0xffdfa4);
      ring(0,.572,0,1.065,.037,0xffb948);
      wheel(0,.444,0,1.038,.104,0xffcb6c,1.021);
      ring(0,.503,0,1.024,.009,0xffefbd);
    }else{
      wheel(0,.23,0,1.1,.097,0x24232d);
      ring(0,.285,0,1.071,.062,0xcc8d59);ring(0,.315,0,1.068,.019,china);
      for(let i=0;i<44;i++){
        const a=i*2.4,r=.92*Math.sqrt(i/44);
        oval(r*Math.cos(a),.289,r*Math.sin(a),.15,.046,.135,[0x9f240d,0xff5a17,0xffad35,0x661d16][i%4],a,8);
      }
      for(let i=-13;i<=13;i++){
        const d=Math.sqrt(1.014-(i*.076)**2);
        box(i*.076,.35,0,.038,.024,2*d,0x544446);
        box(0,.331,i*.076,2*d,.018,.028,0x372a30);
      }
      ring(0,.352,0,1.022,.029,0xffd78f);
    }
  }else if(cup){
    const c=/葡萄|芋/.test(name)?0x916c9a:/莓/.test(name)?0xe26274:/绿|茉莉|青/.test(name)?0x80a351:0x9e4522;
    lathe(0,.077,0,[[0,0],[.4,0],[.46,.039],[.553,.238],[.609,.652],[.606,.73],[.55,.73],[.519,.45],[0,.45]],jade);
    ring(0,.807,0,.582,.033,china);ring(0,.766,0,.61,.014,gold);
    wheel(0,.667,0,.555,.182,c);
    line([[.53,.71,0],[.884,.675,0],[.89,.462,0],[.5,.281,0]],.062,jade,17);
    for(let i=0;i<21;i++)ring(Math.cos(i)*.4,.76,Math.sin(i)*.4,.012+(i%4)*.006,.004,0xffbc72,tau,0)
  }else if(soup){
    plate(0,0,0,1.153);
    lathe(0,.08,0,[[0,0],[.48,0],[.565,.078],[.787,.336],[.88,.59],[.807,.59],[.72,.364],[0,.21]],china);
    ring(0,.67,0,.861,.019,jade);
    if(/四果汤|花生汤/.test(name)){
      const fruit=name.includes('四果');
      wheel(0,.459,0,.79,.29,fruit?0xffc66d:0xfbd8ad,.61);
      for(let i=0;i<(fruit?29:46);i++){
        const r=.683*Math.sqrt((i+.5)/(fruit?29:46)),a=i*2.4,x=r*Math.cos(a),z=r*Math.sin(a);
        if(fruit){
          const c=[0xec4649,0x9fcb51,0xff8d26,0x8d4c35,0xfff8d2][i%5];
          if(i%3)oval(x,.61,z,.104,.076,.104,c,a,10);else box(x,.617,z,.161,.123,.156,c,.028,a)
        }else{
          oval(x,.606,z,.085,.038,.046,i%3?0xffe2a6:0xd59656,a,9);
          oval(x+.064*Math.cos(a),.609,z-.064*Math.sin(a),.066,.037,.049,0xffe2b4,a,9)
        }
      }
      return finish()
    }
    wheel(0,.459,0,.79,.29,/面|汤/.test(name)?0xbf5d24:0xffe6bb,.61);
    if(/面|糊/.test(name))for(let i=0;i<24;i++)ring(-.14+.136*Math.sin(i),.603+.014*Math.cos(i),.14*Math.cos(i),.27+.1*Math.sin(i*.67),.023,0xffdb87,4.76,i);
    for(let i=0;i<5;i++)oval(.36*Math.sin(i),.59,.43*Math.cos(i),.14,.108,.134,0xffdfb4);
    leaves(.085,.66,-.29,.32,6);sesame(-.1,.64,.094,.25);
  }else{
    plate(0,0,0,1.185,type==='steak'||type==='sushi'?0x284855:china);
    if(type!=='cake')leaves(-.54,.087,-.354,.33,7);
    for(let i=0;type!=='cake'&&i<3;i++){
      oval(-.6+i*.14,.196,-.38+.096*Math.sin(i*2.5),.105,.104,.093,0xe73617);
      oval(-.635+i*.14,.269,-.353+.096*Math.sin(i*2.5),.031,.016,.024,0xffcb91)
    }
    if(type==='steak')for(let i=0;i<4;i++)box(.638+i*.048,.14,-.22+i*.085,.12,.121,.55,0xe99b27,.03,i*.21);
    if(type==='sushi')oval(.53,.148,-.45,.128,.086,.11,0x97be50);
  }
  return finish()
}

export function broth(T,red){
  const {wheel,shape,line,ring,oval,finish}=sculpt(T);
  if(red){
    const g=new T.CircleGeometry(1.033,56,Math.PI*.5,Math.PI).rotateX(-Math.PI/2);
    shape(g,0,.501,0,0xce300d);
    line([[0,.515,-1.05],[0,.515,-.65],[0,.515,0],[0,.515,.64],[0,.515,1.06]],.031,gold);
  }
  for(let i=0;i<51;i++){
    const a=i*2.4+.196*Math.sin(i),r=.903*Math.sqrt((i+1)/52),x=r*Math.cos(a),z=r*Math.sin(a);
    const spicy=x<0&&red;
    if(i%5===0)ring(x,.511,z,.052,.016,spicy?0xff7819:0x6aa54c,tau,0);
    else if(i%5===1)oval(x,.512,z,.036,.014,.036,0xffd177,a,8);
    else if(i%5===2)oval(x,.511,z,.051,.016,.018,spicy?0x761709:0x449251,a,9);
    else if(i%5===3){
      oval(x,.514,z,.1,.041,.095,0x955332);
      for(const k of [-1,1])line([[x-.04,.548,z+k*.032],[x,.558,z],[x+.04,.548,z-k*.032]],.009,0xffdfa8,5)
    }else line([[x-.06,.513,z-.05],[x,.54,z],[x+.077,.51,z+.012]],.028,spicy?0xf1260b:0x8cb339)
  }
  for(let i=0;i<129;i++){
    const a=i*2.399,r=.951*Math.sqrt((i+.1)/129),x=r*Math.cos(a),z=r*Math.sin(a);
    const c=red&&x<0?[0xf9a020,0xff6713,0xa7230d]:[0xffdd7b,0xffecaa,0xe69c32];
    oval(x,.504,z,.006+.009*(i%4),.003,.008+.008*(i%4),c[i%3],a,7);
  }
  return finish()
}

export function accents(T,type){
  const {wheel,oval,ring,line,leaves,box,plate,lathe,finish}=sculpt(T);
  for(const s of [-1,1]){
    const x=1.42*s,z=-1.44;
    plate(x,.01,z,.439,jade);
    for(let i=0;i<8;i++){
      const a=i*2.41;
      if(s===1)oval(x+.18*Math.sin(a),.099+i*.009,z+.16*Math.cos(a),.107,.042,.076,i%2?0xff9b21:0xffd644,a,9);
      else box(x+.17*Math.sin(a),.116,z+.145*Math.cos(a),.141,.159,.139,i%3?0xf49453:china,.034,a);
    }
    for(let i=0;i<2;i++){
      const bx=(2.9+i*.086)*s;
      box(bx,.076,0,.045,.044,1.69,0x3e231e,.019);
      box(bx,.076,.535,.047,.046,.06,gold);
    }
    box(s*2.942,.03,-.525,.392,.062,.124,jade,.023);
    box(s*2.942,.03,.52,.392,.062,.124,jade,.023);
    for(const e of [-1,1]){
      const dx=2.465*s,dz=e*1.67;
      lathe(dx,0,dz,[[0,0],[.143,.014],[.212,.33],[.2,.371],[.17,.354],[.16,.272],[0,.225]],china);
      ring(dx,.37,dz,.197,.013,jade);
      wheel(dx,.301,dz,.179,.055,0x993d11);
      ring(dx,.33,dz,.168,.008,0xf4b647);
    }
  }
  const x=0,z=-1.808;
  plate(x,.015,z,.423);
  if(type==='cup'||type==='cake'){
    for(let i=-1;i<=1;i++)oval(i*.149,.166,z,.131,.109,.156,[0xe77f8c,0x9dc161,0xf1ac4a][i+1]);
  }else leaves(x,.077,z,.36,10);
  return finish()
}

export function textureTable(T){
  const cv=document.createElement('canvas');cv.width=1024;cv.height=1024;
  const g=cv.getContext('2d');
  let seed=432;
  function rnd(){seed=(seed*16807)%2147483647;return seed/2147483647}
  for(let i=0;i<8;i++){
    const y=i*128;
    g.fillStyle=['#9d5836','#a66140','#b67044','#ad623c'][i%4];g.fillRect(0,y,1024,128);
    for(let j=0;j<89;j++){
      const y0=y+rnd()*128,u=rnd()*12;
      g.lineWidth=.3+rnd()*1.7;g.strokeStyle=rnd()>.38?'#55170d22':'#ffcd9d32';
      g.beginPath();g.moveTo(0,y0);g.bezierCurveTo(349,y0+u,775,y0-u,1024,y0);g.stroke();
    }
    g.fillStyle='#38191577';g.fillRect(0,y,1024,1);g.fillStyle='#ffce9766';g.fillRect(0,y+1,1024,1);
  }
  const tex=new T.CanvasTexture(cv);tex.colorSpace=T.SRGBColorSpace;tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.repeat.set(1.6,2);
  const top=new T.Mesh(new T.PlaneGeometry(14,14).rotateX(-Math.PI/2),new T.MeshBasicMaterial({map:tex,toneMapped:false}));
  top.position.y=-.01;return top;
}
