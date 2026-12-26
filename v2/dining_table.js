import {sculpt,portion,wares,accents,textureTable,broth,jade,china,ink,gold} from './dining_models.js?v=1012';
const TAU=2*Math.PI;
export function setTable(T,type,name){
  const scene=new T.Scene(),cam=new T.OrthographicCamera(-3.3,3.3,2,-2,.1,50);
  const group=()=>{const g=new T.Group();scene.add(g);return g};
  const hot=type==='pot',bbq=type==='grill',cook=hot||bbq,drink=type==='cup',soup=type==='soup';
  const fruitCup=drink&&/绿妍|莓莓|葡萄|牛乳|可乐|酸梅汤|菊普|酸奶|椰青/.test(name);
  const sweet=soup&&/四果汤|花生汤/.test(name);
  const dessert=sweet||drink||type==='cake';
  const middle=group(),left=group(),right=group(),food=group(),tool=group(),choice=group();
  scene.add(textureTable(T),accents(T,dessert?'cake':type));
  const steamCanvas=document.createElement('canvas');steamCanvas.width=steamCanvas.height=96;
  const brush=steamCanvas.getContext('2d'),grad=brush.createRadialGradient(48,48,0,48,48,48);
  grad.addColorStop(0,'#fff');grad.addColorStop(.6,'#ffffff95');grad.addColorStop(1,'#ffffff00');
  brush.fillStyle=grad;brush.fillRect(0,0,96,96);
  const mist=new T.CanvasTexture(steamCanvas);
  function shadow(g,r,x=0,z=0){
    const d=new T.Mesh(new T.PlaneGeometry(2.7*r,2.45*r).rotateX(-Math.PI/2),new T.MeshBasicMaterial({map:mist,color:0x311119,transparent:true,opacity:.89,depthWrite:false}));
    d.position.set(x+.057,.002,z+.079);g.add(d);return d
  }
  const base=group();
  for(const s of [-1,1]){
    for(const d of [-1,1])shadow(base,.248,2.46*s,d*1.67);
    shadow(base,.443,1.42*s,-1.44);
  }
  shadow(base,.435,0,-1.808);
  const steam=[];
  if(cook||soup&&!name.includes('四果')||drink&&!fruitCup)for(let i=0;i<9;i++){
    const sprite=new T.Sprite(new T.SpriteMaterial({map:mist,transparent:true,opacity:0,depthWrite:false,toneMapped:false}));
    steam.push(sprite);middle.add(sprite);
  }
  const sk=sculpt(T);
  for(const s of [-1,1]){
    sk.box(0,.022,s*1.03,6.44,.047,.052,0x673a2a,.02);
    sk.box(0,.029,s*1.079,6.44,.028,.016,gold);
    for(let j=0;j<27;j++)sk.box(-3.12+j*.24,.03,s*1.135,.078,.012,.078,j%2?0x814731:0xd28546,0,Math.PI/4);
  }
  scene.add(sk.finish());
  const crockery=wares(T,type,name);middle.add(crockery);shadow(middle,1.24);
  if(drink){
    const saucer=sculpt(T);saucer.plate(0,0,0,1);middle.add(saucer.finish())
  }
  const b1=hot?broth(T,true):null,b2=hot?broth(T,false):null;
  if(hot)middle.add(b1,b2);
  const raw=drink||soup?new T.Group():portion(T,type,name);
  const roast=cook?portion(T,type,name,true):raw.clone();
  food.add(raw,roast);
  // 给同桌留一份。取用已有餐具和食材网格，保留盘底及配菜。
  const morsel=roast.clone(),cutLeft=raw.clone();
  scene.add(morsel);middle.add(cutLeft);
  cutLeft.rotation.y=.32;cutLeft.position.set(-.288,.096,.02);
  const l=sculpt(T),r=sculpt(T);
  l.plate(0,0,0,.772);r.plate(0,0,0,.77,jade);
  if(cook||type==='sushi'||type==='steak'){
    l.leaves(0,.075,.014,.546,9);
    r.leaves(.13,.072,.113,.43,9)
  }else if(dessert){
    for(let j=0;j<3;j++){
      const x=.185*Math.cos(j*2.1),z=.192*Math.sin(j*2.1);
      l.oval(x,.14,z,.161,.088,.173,j===0?0xf3c17e:0xe99242);
      l.ring(x,.201,z,.098,.018,china);l.sesame(x,.233,z,.085,9)
    }
  }else{
    l.leaves(0,.085,0,.525);
    for(let i=0;i<6;i++)l.oval(.283*Math.cos(i),.13,.263*Math.sin(i),.09,.081,.09,0xe73918)
  }
  if(dessert)r.leaves(.19,.082,.077,.24);
  left.add(l.finish());right.add(r.finish());shadow(left,.772);shadow(right,.77);
  const sides=[];
  for(let i=0;i<2;i++){
    const m=raw.clone();m.scale.setScalar(.89);
    m.position.set(.086*(i?1:-1),.149+i*.02,(i?1:-1)*.262);
    m.rotation.y=-.19;left.add(m);sides.push(m);m.visible=cook
  }
  const dip=sculpt(T);
  dip.lathe(0,0,0,[[0,0],[.181,0],[.277,.174],[.267,.188],[.243,.17],[.19,.059],[0,.059]],china);
  dip.ring(0,.185,0,.266,.009,jade);
  const bowl=dip.finish();right.add(bowl);bowl.position.set(-.248,.058,-.255);
  const sauces=[];
  for(const base of [0x9c2815,0xca8349,0x5c2815]){
    const d=sculpt(T);d.wheel(0,.13,0,.237,.056,base,.209);d.sesame(0,.164,0,.188,24);
    for(let j=0;j<7;j++)d.ring(.127*Math.cos(j),.164,.127*Math.sin(j),.026,.011,j%3?0x85b33c:0xe33616);
    const m=d.finish();m.position.copy(bowl.position);right.add(m);sauces.push(m);
  }
  if(dessert){
    bowl.visible=false;
    const d=sculpt(T);d.wheel(0,.12,0,.322,.128,0xffd9a5);d.wheel(0,.191,0,.316,.056,0xfff1cf);
    d.oval(0,.264,0,.09,.09,.091,0xe72c29);right.add(d.finish())
  }
  const t=sculpt(T);
  if(drink||soup||type==='cake'){
    t.oval(0,0,0,.071,.036,.146,0xe8c599);t.line([[0,0,.102],[.084,.161,.517],[.114,.411,1.041]],.035,gold);
    t.box(.116,.48,1.13,.086,.126,.234,0x65362c,.03);
  }else for(const s of [-1,1]){
    t.line([[.045*s,0,0],[.066*s,.281,.528],[.13*s,.73,1.46]],bbq?.039:.024,bbq?0xffd898:0x522d23);
    t.line([[.083*s,.398,.775],[.11*s,.596,1.18],[.136*s,.753,1.52]],bbq?.056:.034,bbq?0xa83425:gold);
  }
  tool.add(t.finish());tool.rotation.y=.81;
  const spoonful=sculpt(T);
  if(soup){
    spoonful.oval(0,.027,0,.066,.018,.126,sweet?0xffc488:0xb25320);
    spoonful.ring(.012,.05,.066,.019,.007,sweet?0xaf4323:0xb1cc48);
    spoonful.oval(-.019,.056,-.039,.041,.033,.047,china);
    spoonful.line([[-.029,.052,-.073],[.036,.054,.02],[.062,.023,.05],[.075,-.086,.04]],.009,0xffcd7d);
  }
  const sample=soup?spoonful.finish():null;if(sample)tool.add(sample);
  const garnish=sculpt(T);
  if(fruitCup){
    const c=/莓/.test(name)?0xdd3b57:/葡萄/.test(name)?0x703468:/可乐|牛乳/.test(name)?0x391811:/绿妍|青/.test(name)?0x8aaf4b:0xc69539;
    for(let i=0;i<13;i++){
      const a=i*2.4,r=.438*Math.sqrt(i/13);
      if(i%3)garnish.oval(r*Math.sin(a),.782,r*Math.cos(a),.068,.06,.068,c,a,10);
      else garnish.box(r*Math.sin(a),.797,r*Math.cos(a),.123,.081,.12,china,.025,a);
    }
    if(!/可乐|牛乳/.test(name))garnish.leaves(.271,.798,.126,.16,4)
  }else if(drink){
    garnish.wheel(0,.766,0,.546,.028,0xe09453);
    for(let i=0;i<6;i++){
      const m=.093+i*.056;
      for(const s of [-1,1])garnish.line([[0,.797+i*.001,.22-i*.056],[s*m*.82,.797+i*.001,.27-i*.062],[s*m*.93,.797+i*.001,.19-i*.062],[0,.797+i*.001,.01-i*.056]],.021,china,14);
    }
    garnish.line([[0,.811,-.34],[.013,.814,0],[0,.815,.378]],.015,china,16)
  }else if(sweet){
    for(let i=0;i<19;i++)garnish.oval(.34*Math.sin(i*2.34),.722,.28*Math.cos(i*2.1),.042,.028,.025,china,i,7)
  }else if(soup){
    garnish.leaves(-.253,.653,.24,.253);
    for(let i=0;i<13;i++)garnish.ring(.434*Math.cos(i*2.4),.648,.451*Math.sin(i*2.4),.036,.014,0x76ab36);
  }else if(type==='cake'){
    const ice=/冰淇淋|冰沙|麦旋风|烧仙草/.test(name);
    const h=ice?.488:/可颂|牛角包|酥|蛋挞|曲奇/.test(name)?.224:.321;
    for(let i=-2;i<=2;i++){
      const x=i*.074;
      garnish.line([[x-.02,h-.063,-.168],[x+.014,h,-.134],[x-.017,h+.009,-.04],[x+.025,h,.082],[x,h-.006,.155],[x-.019,h-.069,.179]],.015,china,12)
    }
  }else if(bbq){
    garnish.leaves(0,-.053,0,.458,9)
  }else{
    garnish.sesame(0,.121,0,.177,18);garnish.leaves(.173,.11,-.083,.146,5);
  }
  const topping=garnish.finish();(drink||soup?middle:food).add(topping);
  const bubbles=new T.InstancedMesh(new T.SphereGeometry(.038,9,6,0,TAU,0,Math.PI/2),new T.MeshBasicMaterial({color:0xffdda0,transparent:true,opacity:.74,depthWrite:false}),48);
  bubbles.frustumCulled=false;middle.add(bubbles);const dot=new T.Object3D();
  const simmer=group();
  const heatGlints=new T.InstancedMesh(new T.TorusGeometry(.065,.006,5,15,3.7).rotateX(-Math.PI/2),
    new T.MeshBasicMaterial({color:0xfff5c1,transparent:true,opacity:.73,depthWrite:false}),22);
  heatGlints.frustumCulled=false;simmer.add(heatGlints);simmer.visible=hot||soup&&!sweet;
  const stars=[];
  for(let i=0;i<5;i++){
    const m=new T.Mesh(new T.OctahedronGeometry(.05),new T.MeshBasicMaterial({color:0xffedbd}));
    stars.push(m);scene.add(m);
  }
  const pad=new T.Mesh(new T.TorusGeometry(1,.014,5,70).rotateX(-Math.PI/2),new T.MeshBasicMaterial({color:0xffdb69,transparent:true,opacity:.9}));
  choice.add(pad);
  let portrait=false,width=0,height=0;
  function resize(){
    if(width===innerWidth&&height===innerHeight)return;
    width=innerWidth;height=innerHeight;
    const aspect=width/height;
    portrait=aspect<1.11;
    const span=portrait?Math.max(3.98,aspect*6.26):Math.max(6.66,aspect*4.11);
    cam.left=-span/2;cam.right=-cam.left;cam.top=span/aspect/2;cam.bottom=-cam.top;
    const target=portrait?.39:.104;
    cam.position.set(0,8.8,6.32+target);cam.lookAt(0,0,target);cam.updateProjectionMatrix();cam.updateMatrixWorld();
    middle.position.z=portrait?-.26:0;
    for(const [g,s] of [[left,-1],[right,1]])g.position.set(s*(portrait?.876:2.076),0,portrait?1.62:.086);
  }
  const vec=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
  function at(key,m){
    const side=m.side===1?.508:-.508;
    switch(key){
      case 'left':return left.position.clone().add(vec(0,.17));
      case 'right':return right.position.clone().add(vec(.139,.154,.114));
      case 'dip':return right.position.clone().add(vec(-.249,.192,-.254));
      case 'bite':return vec(0,1.25,portrait?4.45:3.78);
      case 'center':return middle.position.clone().add(vec(hot?side:0,hot?.452:bbq?.374:drink?.808:soup?.615:.082,0));
    }
  }
  function toScreen(p){const v=p.clone().project(cam);return {x:width*.5*(1+v.x),y:height*.5*(1-v.y)}}
  function tick(m){
    resize();
    const time=m.time,p=m.move?m.travel:0,a=m.move,mid=at('center',m),start=at(m.pos,m);
    const goal=at(a?.to||m.pos,m),lift=Math.sin(p*Math.PI);
    const point=(m.launch?.clone()||start).lerp(goal,p);point.y+=lift*(m.launch?.07:.61);
    if(m.drag)point.copy(m.drag);
    const action=a?.anim;
    if(hot){b1.visible=m.base===0;b2.visible=!b1.visible}
    if(simmer.visible){
      simmer.position.copy(middle.position);
      for(let i=0;i<22;i++){
        const t=(time*.54+i*.273)%1,a=i*2.406+Math.sin(time)*.035,r=(hot?.91:.708)*Math.sqrt(i/22);
        dot.position.set(r*Math.sin(a),hot?.509:.616,r*Math.cos(a));
        dot.rotation.y=i+.54*Math.cos(time+i);dot.scale.setScalar(Math.sin(t*Math.PI));
        dot.updateMatrix();heatGlints.setMatrixAt(i,dot.matrix)
      }
      heatGlints.instanceMatrix.needsUpdate=true;
    }
    if(drink||soup){
      const amount=drink&&action==='sip'?lift:0;
      crockery.position.z=amount*1.91;crockery.position.y=amount*.78;
      crockery.rotation.x=amount*.45;
      topping.position.copy(crockery.position);topping.rotation.copy(crockery.rotation);
      simmer.visible=!amount&&soup&&!sweet;
      const tint=sweet?[0x8a2817,0xf8c785,0xffac12]:[0xffffff,0xffdd8b,0xedd3af];
      topping.material.color.set(tint[m.flavor]);
    }
    if(sample){
      sample.visible=action==='sip'&&p>.19;
      if(action==='sip'){
        const lift=Math.max(0,(p-.19)/.81);
        point.set(.19*Math.cos(p*4),mid.y-.036+lift*1.37,mid.z+.39*Math.sin(p*3)+lift*lift*3.73)
      }
    }
    if(type==='cake')topping.material.color.set([0xff5c71,0xffbc32,0xb272ff][m.flavor]);
    if(action==='dip')point.y-=lift*.592;
    if(action==='carry'&&m.drag==null&&a.to==='center'&&hot)point.y-=.108*p*p;
    if(action==='stir'){point.x+=Math.sin(p*TAU*2)*.34;point.z+=Math.cos(p*TAU*2)*.34}
    if(action==='turn')point.y+=lift*.065;
    food.position.copy(point);food.rotation.x=action==='turn'?p*TAU:0;
    food.rotation.y=action==='cut'?-p*.28:(m.pos==='left'?-.14:0);
    let size=type==='steak'?1.63:type==='burger'?1.54:type==='cake'?1.81:type==='sushi'?1.23:1;
    const split=action==='cut'?p:m.cut?1:0;
    cutLeft.visible=split>0;
    if(split){
      cutLeft.scale.setScalar(size*split*.72);
      if(m.pos==='center')food.position.x+=.228*split*(action==='carry'?1-p:1);
    }
    const dividing=action==='dip'||action==='carry'&&type==='cake'&&a.to==='right';
    morsel.visible=!!m.guest&&!drink&&!soup&&(dividing||m.pos==='dip'||m.eaten||(m.pos==='right'&&['bite','wrap'].includes(m.next?.anim)));
    if(morsel.visible){
      const k=dividing?p:1;
      morsel.position.copy(at('right',m)).lerp(vec(0,.19,-1.808),k);
      morsel.position.y+=Math.sin(k*Math.PI)*.86;
      morsel.scale.setScalar(.68*k);
    }
    if(action==='cut')size*=1-p*.47;
    else if(m.cut)size*=.53;
    if(m.pos==='center'&&type==='sushi'&&!a)size*=1.3;
    if(action==='bite')size*=1-Math.pow(p,3);
    food.scale.setScalar(size);
    food.visible=!drink&&!soup&&!m.eaten;
    raw.visible=!cook||(!m.cooked&&m.heat<1);
    roast.visible=!raw.visible;
    if(cook){
      raw.material.color.setRGB(1,1-m.heat*.48,1-m.heat*.6);
      roast.material.color.setScalar(m.over?.46:1);
    }
    topping.visible=m.garnished||(action==='wrap'&&p>.44);
    if(drink||soup||type==='cake')topping.scale.setScalar(m.garnished?1:action==='stir'||action==='pour'?Math.max(.001,p):.001);
    if(action==='stir'||action==='pour')topping.visible=true;
    sauces.forEach((s,i)=>s.visible=bowl.visible&&i===m.sauce);
    tool.visible=(!!a||!!m.drag)&&(soup||action!=='sip');
    const end=action==='pour'?mid:point;tool.position.copy(end);tool.position.y+=drink||soup?.053:.086;
    if(action==='stir')tool.position.y=mid.y+.049;
    if(action==='pour'){tool.position.x+=.3*Math.sin(p*TAU);if(type==='cake')tool.position.y+=1.08}
    if(action==='cut')tool.position.x+=.112*Math.sin(p*TAU*3);
    bubbles.visible=hot||soup&&!sweet&&action!=='sip';
    if(bubbles.visible)for(let i=0;i<48;i++){
      const e=(time*.93+i*.317)%1,r=(hot?.784:.45)+.174*Math.sin(i*71.4);
      dot.position.set(r*Math.cos(i*2.4),(hot?.503:.604)+e*.025,r*Math.sin(i*2.4));dot.scale.setScalar(Math.sin(e*Math.PI)*(i%3?.74:1.31));dot.updateMatrix();bubbles.setMatrixAt(i,dot.matrix)
    }
    bubbles.instanceMatrix.needsUpdate=bubbles.visible;
    for(let i=0;i<steam.length;i++){
      const s=steam[i],e=(time*.6+i*.134)%1;
      s.position.set((drink?.25:.751)*Math.cos(i*2)+e*.164*Math.sin(time+i),mid.y+.133+e*.888,.376*Math.sin(i*2));
      s.scale.set(.24+e*.312,.21+e*.69,1);
      s.material.opacity=Math.sin(e*Math.PI)*.227*(bbq&&m.pos!=='center'?0:drink&&action==='sip'?1-lift:1)
    }
    stars.forEach((s,i)=>{const t=Math.min(1,(time-m.flash)/.54);s.visible=t>=0&&t<1;if(s.visible){s.position.copy(point).add(vec(.47*Math.sin(i*1.26),.28+t*.43,.363*Math.cos(i*1.26)));s.scale.setScalar(Math.sin(t*Math.PI));s.scale.y*=2}});
    const key=m.drag?m.next.to:m.pos;
    choice.visible=!a&&!m.done&&m.next?.anim!=='option';
    choice.position.copy(at(key,m));choice.position.y+=.014;
    choice.scale.setScalar((key==='center'?(hot?.376:drink?.665:.83):.609)+.019*Math.sin(time*4));
    m.target=toScreen(choice.position);
  }
  function drag(x,y){
    const p=vec(x/innerWidth*2-1,1-y/innerHeight*2,-1).unproject(cam);
    return p.addScaledVector(cam.getWorldDirection(vec()),(.89-p.y)/cam.getWorldDirection(vec()).y)
  }
  return {tick,drag,project:(key,m)=>toScreen(at(key,m)),render(renderer){renderer.render(scene,cam)},dispose(){
    const items=new Set();
    scene.traverse(o=>{if(o.geometry)items.add(o.geometry);if(o.material){items.add(o.material);if(o.material.map)items.add(o.material.map)}if(o.isInstancedMesh)o.dispose()});
    items.forEach(i=>i.dispose())
  }}
}
