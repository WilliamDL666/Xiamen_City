// 近景造型。新零件直接写进原来的一张蒙皮网格，和步态、换装、试衣及人群烘焙共用。
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
export const trimFigures=!new URLSearchParams(globalThis.location?.search).has('oldmodel1010');

const sand='#fff1ce', navy='#22324d', amber='#e69740', steel='#9bb6bf';
const {PI,sin,cos}=Math;
function tools(T,add,b){
  const cord=(color,pts,r,n=6,sides=5)=>add(new T.TubeGeometry(
    new T.CatmullRomCurve3(pts.map(p=>new T.Vector3(...p))),n,r,sides,false),color,b);
  const tile=(c,x,y,z,w,h,d,roll=0,r=0,tilt=0,spin=0)=>{
    const g=r?new RoundedBoxGeometry(w,h,d,1,r):new T.BoxGeometry(w,h,d);
    add(g,c,b,x,y,z,1,1,1,tilt,spin,roll);
  };
  const ball=(c,x,y,z,w,h,d,rz=0,ry=0)=>add(new T.SphereGeometry(1,8,5),c,b,x,y,z,w,h,d,0,ry,rz);
  const ring=(c,x,y,z,w,d,r)=>add(new T.TorusGeometry(1,r,4,18),c,b,x,y,z,w,d,w,PI/2);
  return {cord,tile,ball,ring};
}

export function daypack(T,L,pack,add,tint){
  const {cord,tile,ball}=tools(T,add,pack),body=L.bagColor||'#ed9d40';
  const web=new T.Color(body).lerp(new T.Color(navy),.69),trim=tint(body,.58);
  const edge=new T.Color(body).lerp(new T.Color(sand),.54);
  // 圆角肩带，包底加固，正袋双向拉链，扣环和止口。
  tile(body,0,.924,-.198,.266,.421,.145,0,.056);
  tile(web,0,.751,-.204,.27,.084,.148,0,.033);
  tile(body,0,.804,-.279,.215,.144,.062,0,.026);
  tile(trim,0,.833,-.308,.192,.014,.009);
  tile(sand,0,.836,-.314,.187,.004,.005);
  cord(trim,[[-.128,.78,-.228],[-.132,.987,-.228],[-.11,1.103,-.215],[0,1.137,-.214],[.11,1.103,-.215],[.132,.987,-.228],[.128,.78,-.228]],.006,15);
  cord(web,[[-.045,1.119,-.177],[-.038,1.171,-.178],[.038,1.171,-.178],[.045,1.119,-.177]],.009,7);
  for(const s of [-1,1]){
    const band=[[s*.099,1.028,-.196],[s*.147,1.105,-.085],[s*.144,1.138,.052],[s*.134,1.016,.121],[s*.134,.849,.112],[s*.166,.77,.048],[s*.12,.742,-.153]];
    cord(web,band,.021,14);
    cord(body,band.map(([x,y,z])=>[x,y+.006,z+.006]),.018,14);
    tile(navy,s*.132,.92,.128,.046,.054,.012,0,.005,0,s*.43);
    tile(steel,s*.135,.92,.135,.037,.029,.011,0,0,0,s*.43);
    tile(web,s*.136,.92,.139,.023,.014,.01,0,0,0,s*.43);
    tile(sand,s*.137,1.013,.14,.024,.008,.007,0,0,0,s*.45);
    for(let i=0;i<5;i++)tile(edge,s*(.011+i*.017),.776,-.311,.009,.003,.004);
    tile(steel,.043+s*.013,.829,-.316,.014,.02,.007,.15*s);
    tile(web,.043+s*.016,.81,-.319,.012,.029,.007,.2*s);
  }
  // 一只青瓷色保温瓶和松紧侧袋。海面与日出徽章呼应厦门海岸。
  const can=(color,x,y,z,rt,rb,h)=>add(new T.CylinderGeometry(rt,rb,h,10),color,pack,x,y,z);
  can('#389598',.154,.868,-.21,.036,.036,.174);
  can('#92e7d6',.154,.965,-.21,.026,.036,.02);
  can(steel,.154,.982,-.21,.029,.028,.018);
  can(navy,.154,1.0,-.21,.03,.031,.024);
  can(web,.154,.815,-.21,.04,.033,.12);
  can(edge,.154,.875,-.21,.041,.041,.012);
  ball(navy,0,.975,-.271,.068,.055,.009);
  ball(sand,0,.975,-.276,.064,.05,.009);
  ball('#f98736',-.009,.985,-.285,.019,.019,.003);
  for(const [j,col] of ['#107887','#31668a'].entries())
    cord(col,[[-.05,.965-j*.013,-.282],[-.018,.97-j*.013,-.286],[.018,.962-j*.013,-.286],[.046,.968-j*.013,-.282]],.004,6);
  cord(navy,[[.01,.997,-.284],[.022,.991,-.286],[.033,.998,-.284]],.0027,4);
  tile(amber,-.121,.887,-.251,.029,.056,.021,-.18,.005);
  ball(sand,-.123,.895,-.265,.012,.012,.003);
}

export function outfitter(T,L,spine,arms,feet,legs,add,tint){
  const {cord,ring,tile,ball}=tools(T,add,spine);
  const primary=L.topColor||navy;
  const rim=new T.Color(primary).lerp(new T.Color(sand),.48);
  const shade=tint(primary,.57);
  const tee=L.top==='tee'||L.top==='polo',hood=L.top==='hoodie', sporty=['tee','polo','hoodie','varsity','pilot','jersey'].includes(L.top);
  if(tee){
    ring(shade,0,1.142,0,.102,.091,.07);
    ring(sand,0,1.151,0,.089,.082,.041);
    ring(shade,0,.69,0,.18,.129,.021);
    ring(rim,0,.701,0,.178,.127,.012);
    // 胸前斜插贴袋与小织标。
    const cx=-.061;
    const pocket=(x,y)=>[x,y,.129*Math.sqrt(Math.max(0,1-(x/.182)**2))+.006];
    cord(shade,[pocket(-.102,.985),pocket(-.097,.927),pocket(cx,.914),pocket(-.026,.926),pocket(-.023,.985)],.0026,10,4);
    cord(rim,[pocket(-.103,.99),pocket(cx,.992),pocket(-.022,.99)],.004);
    tile(navy,-.055,.976,.131,.036,.02,.006,0,0,0,-.22);
    tile(sand,-.059,.978,.135,.017,.004,.004,0,0,0,-.22);
    for(const [i,s] of [-1,1].entries()){
      const arm=tools(T,add,arms[i]);
      arm.ring(shade,.196*s,.974,0,.078,.079,.055);
      arm.ring(sand,.196*s,.985,0,.079,.079,.042);
      arm.ring(rim,.196*s,.996,0,.079,.079,.02);
      cord(rim,[[s*.086,1.14,.064],[s*.122,1.118,.063],[s*.173,1.082,.057]],.0036);
    }
  }
  if(hood){
    for(const s of [-1,1]){
      ball(navy,s*.057,1.085,.15,.013,.013,.008);
      cord(sand,[[s*.057,1.085,.155],[s*.048,.999,.147],[s*.067,.915+s*.012,.154]],.0058);
      tile(amber,s*.067,.91+s*.012,.154,.013,.024,.013,.14*s);
    }
    cord(shade,[[-.146,.73,.114],[0,.717,.16],[.146,.73,.114]],.0035);
  }
  if(sporty&&['sneaker','hightop','canvas'].includes(L.shoe)){
    for(const [i,s] of [-1,1].entries()){
      const x=.091*s,shoe=tools(T,add,feet[i]);
      shoe.ring(navy,x,.022,.035,.08,.146,.023);
      shoe.cord(shade,[[x+s*.073,.062,-.018],[x+s*.08,.083,.027],[x+s*.073,.066,.094],[x+s*.048,.055,.138]],.008);
      shoe.tile(primary,x,.086,-.084,.041,.059,.022,0,.006);
      shoe.tile(navy,x,.096,-.096,.027,.012,.007);
      for(let j=0;j<2;j++)shoe.cord(steel,[[x-.031,.139-.01*j,.076+.027*j],[x,.149-.01*j,.078+.027*j],[x+.031,.139-.01*j,.076+.027*j]],.0037,4,4);
    }
  }
  if(['jeans','pants','cargo'].includes(L.bottom)){
    for(const [i,s] of [-1,1].entries()){
      const {cord,ball}=tools(T,add,legs[i]),x=s*.091;
      const edge=new T.Color(L.bottomColor||navy).lerp(new T.Color('#d2a881'),L.bottom==='jeans'?.28:.082);
      cord(edge,[[x+s*.061,.644,.049],[x+s*.074,.575,.051],[x+s*.085,.499,.024],[x+s*.08,.415,.01]],.0026);
      if(L.bottom==='jeans')ball(amber,x+s*.054,.587,.067,.006,.006,.005);
    }
  }
}

export function roadHelmet(T,L,head,cy,add,tint){
  const {cord,ball}=tools(T,add,head), shell=L.helmet===true?'#ffb32e':L.helmet;
  const at=(a,t,k=1)=>{
    const c=cos(a),v=t*(2.13-.98*T.MathUtils.smoothstep(c,.25,.82));
    return [.26*k*sin(a)*sin(v),cy+.009+.262*k*cos(v),-.014+.267*k*c*sin(v)];
  };
  const g=new T.SphereGeometry(1,32,12);
  const p=g.attributes.position;
  for(let i=0;i<=12;i++)for(let j=0;j<=32;j++){
    const [x,y,z]=at(j*PI/16,i/12);p.setXYZ(i*33+j,x,y,z);
  }
  g.computeVertexNormals();add(g,shell,head);
  const border=Array.from({length:41},(_,j)=>at(j*PI/20,1));
  cord(navy,border,.012,40,6);
  for(const s of [-1,1]){
    ball(navy,s*.248,cy+.035,.04,.02,.049,.049);
    ball(steel,s*.264,cy+.035,.04,.014,.033,.033);
    ball(sand,s*.274,cy+.035,.04,.009,.019,.019);
    cord(navy,[[s*.221,cy,.079],[s*.177,cy-.097,.086],[s*.103,cy-.177,.055],[0,cy-.202,.06]],.011,10);
    for(const d of [0,.046])cord('#374659',[[s*(.082+d),cy+.242,.052],[s*(.083+d),cy+.237,.008],[s*(.085+d),cy+.226,-.047]],.01,5);
    cord(sand,Array.from({length:13},(_,i)=>at(s*(.98+i*.174),.72,1.006)),.009,14);
  }
  cord(navy,Array.from({length:19},(_,i)=>{const a=(i-9)*.084,[x,y,z]=at(a,1);return [x,y-.006,z+.045*cos(a*2)]}),.014,20);
  cord(tint(shell,.87),Array.from({length:19},(_,i)=>{const a=(i-9)*.084,[x,y,z]=at(a,1);return [x,y+.004,z+.029*cos(a*2)]}),.021,20);
}

// 发丝随原有的前发骨、后发骨摆动。轮廓用不规则长短的收梢发片，发顶和鬓角留两道断开的高光。
export function hairInk(T,L,head,cy,add,tint){
  const hs=L.hairStyle;
  if(['buzz','elder','bald','slick'].includes(hs))return;
  const base=new T.Color(L.hairColor);
  const long=['long','bob','isle','wave'].includes(hs), bob=hs==='bob';
  const glow=base.clone().lerp(new T.Color('#ffba76'),.21);
  const shine=base.clone().lerp(new T.Color('#ffd9b2'),.095);
  function lock(pts,r,color){
    const path=new T.CatmullRomCurve3(pts.map(([x,y,z])=>new T.Vector3(x,y+cy,z)));
    const g=new T.TubeGeometry(path,8,1,5),p=g.attributes.position;
    for(let j=0;j<=8;j++){
      const t=j/8,q=path.getPointAt(t),f=r*Math.pow(Math.max(0,sin(PI*t)),.59)*(1.21-.44*t);
      for(let k=0;k<6;k++){
        const i=j*6+k;
        p.setXYZ(i,q.x+(p.getX(i)-q.x)*f,q.y+(p.getY(i)-q.y)*f,q.z+(p.getZ(i)-q.z)*f*.76);
      }
    }
    g.computeVertexNormals();add(g,color,head);
  }
  for(const s of [-1,1]){
    const y=long?-.127:-.056;
    lock([[s*.096,.179,.101],[s*.152,.118,.144],[s*.176,.031,.12],[s*.16,y*.58,.129],[s*.178,y,.104]],.014,tint(base,1.28));
    lock([[s*.141,.124,.142],[s*.171,.068,.134],[s*.17,.012,.137],[s*.159,y*.65,.135]],.0037,shine);
    lock([[s*.132,.146,.038],[s*.193,.113,.059],[s*.22,.056,.04],[s*.247,.025,.027],[s*.256,.045,.013]],.009,tint(base,1.4));
    if(bob||hs==='long'){
      const q=bob?-.238:-.322;
      lock([[s*.151,.168,.033],[s*.216,.063,.069],[s*.223,-.076,.096],[s*.184,q+.061,.109],[s*.237,q,.065]],.022,tint(base,1.46));
      lock([[s*.182,.151,.006],[s*.226,.037,.024],[s*.245,-.089,.022],[s*.209,q+.04,.061],[s*.228,q+.005,.038]],.012,tint(base,1.29));
      lock([[s*.196,.094,.114],[s*.216,.044,.11],[s*.216,-.02,.109],[s*.202,-.095,.112]],.004,shine);
    }
  }
  if(!['isle','spiky','wave'].includes(hs)){
    const s=hs==='side'?-1:1;
    lock([[.067*s,.197,.09],[.034*s,.164,.166],[-.012*s,.114,.207],[-.067*s,.071,.201],[-.092*s,.063,.166]],.018,tint(base,1.42));
    lock([[.039*s,.154,.174],[.014*s,.133,.207],[-.017*s,.106,.218],[-.046*s,.091,.216]],.0037,glow);
    lock([[.086*s,.205,-.024],[.127*s,.253,.014],[.089*s,.274,.032],[.051*s,.25,.032]],.009,tint(base,1.18));
    lock([[.068*s,.218,.005],[.095*s,.249,.03],[.048*s,.259,.059],[-.01*s,.199,.123]],.007,tint(base,1.58));
  }
}
