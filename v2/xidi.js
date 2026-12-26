import {cabinet} from './xidi_counter.js?v=1012';
import {masonry} from './coast_batch.js?v=1012';
// 筼筜路湖畔。现有沿街楼块首点、横向两端、后沿、前沿、层数、外观族与游戏店牌。
// 参考 https://www.sohu.com/a/936280617_121106994 以及 https://news.xmnn.cn/xmxw/202210/t20221027_45926.html
// 街道按原底图。用橱柜、楼上百叶和种植池做出深度，无额外室内入口。
import {streetscape} from './foreshore.js?v=1012';
import {cafeTable,planter,cafeMonument} from './xidi_terrace.js?v=1012';
import {makeFolk} from './toyfolk.js?v=1012';
import {lots} from './xidi_plan.js?v=1012';
const cream='#f3e5cd', chalk='#fff4d9', stone='#c9ba9d', iron='#253f4b', yellow='#f5bd5a', terra='#b65439', brass='#b17e48';
const swatch=[
  ['#eacb98','#36786b','#875d45','#744034'],
  ['#e4b4aa','#3d617d','#624342','#93513c'],
  ['#f5e7cf','#ad5843','#805037','#cc694f'],
  ['#ebeae1','#846653','#6c4736','#a04f3b'],
  ['#d3e1d9','#26796f','#213e49','#7b482e'],
  ['#dd986f','#263943','#6a3928','#463737']
];
const {PI,sin,cos}=Math;
const zero=-214;
export function xidi(ctx){
  const a=.049;
  return streetscape(ctx,{id:'xidi',title:'筼筜路 · 西堤咖啡街',at:[-1140+zero*cos(a),-3779-zero*sin(a),a],radius:155,near:111,horizon:2310,labels:24,build});
}
function build(k){
  const {ctx,q,fine:f,land,stop,sign,world,detail}=k,guests=[];
  // 街长约 250 米。近景分段剔除，橱窗、花箱不用在街道另一端绘制。
  const groups=Array.from({length:5},(_,i)=>masonry(ctx,detail,'西堤 · 沿街陈列 '+(i+1)));
  const bay=u=>groups[Math.min(groups.length-1,Math.max(0,Math.floor((u+128)/51)))];
  const home=(x=0,y=0,z=0,a=0)=>{q.at(x,y,z,a);f.at(x,y,z,a);};
  function windowGlass(u,y,z,w,h,lamp,j,c,shutters,arch){
    const shade=['#4a7982','#769aa1','#3c657b','#6895a5'][j%4];
    const l=lamp?['#ebb67d','#ffa966','#efc698'][j%3]:'#234556';
    const top=y+h*.5,low=y-h*.5;
    q.box(u,y,z,w+.216,h+.206,.122,cream,.14);
    q.box(u,y,z+.066,w,h,.074,iron,.12);
    q.panel(u,y,z+.109,w-.108,h-.104,shade,l);
    q.box(u,low-.066,z+.105,w+.344,.136,.362,chalk,.19);
    q.panel(u,y,z+.117,.064,h,iron,.17);
    f.panel(u,top-.431,z+.128,w,.053,iron,.17);
    if(arch){
      for(let i=0;i<9;i++){
        const p=(a,r,d)=>[u+cos(a*PI/9)*r,top-.018+sin(a*PI/9)*w*.281*r/(w*.5),z+d];
        q.face([[u,top-.03,z+.082],p(i,w*.49,.082),p(i+1,w*.49,.082)],shade,l);
        q.face([p(i,w*.49,.113),p(i,w*.5+.136,.113),p(i+1,w*.5+.136,.113),p(i+1,w*.49,.113)],chalk,.15);
        if(i%2===0)f.beam([u,top-.02,z+.126],p(i,w*.49,.117),.027,iron,.18);
      }
      q.box(u,top,z+.089,w+.158,.096,.141,cream,.19);
    }else q.box(u,top+.041,z+.099,w+.302,.172,.324,chalk,.15);
    if(shutters){
      for(const a of [-1,1]){
        const b=u+a*(w*.5+.265);
        q.box(b,y,z+.073,.287,h+.012,.113,c,.15);
        for(let i=0;i<8;i++)f.panel(b,low+.14+h*i/8,z+.137,.227,.022,'#213d3d',.19);
      }
    }else{
      f.panel(u+.235*w,y-.147,z+.12,w*.231,h-.483,'#57778a',lamp?'#dc9154':'#26404c');
    }
  }
  function roof(x,y,z,w,depth,hue,m){
    if(m===3||m===5){
      q.box(x,y+.11,z,w+.361,.232,depth+.379,cream,.19);
      q.box(x,y+.32,z,w-.418,.298,depth-.449,stone,.12);
      q.box(x+w*.185,y+.965,z-depth*.24,w*.361,1.382,depth*.243,m===5?'#a05842':'#c7c5ba',.16);
      f.box(x+w*.185,y+1.686,z-depth*.24,w*.401,.176,depth*.257,iron,.22);
      for(const s of [-1,1])q.box(x+s*w*.481,y+.423,z,.147,.486,depth,cream,.14);
      return;
    }
    const a=w*.5+.319,b=depth*.5+.346,h=Math.min(2.17,w*.167),flat=m===1||m===4;
    const top=(s,d)=>[x+s*(flat?a*.38:0),y+h,z+d*(flat?b*.36:b*.472)],lo=(s,d)=>[x+s*a,y,z+d*b];
    q.box(x,y-.113,z,w+.612,.24,depth+.661,cream,.18);
    for(const s of [-1,1]){
      const p=lo(s,1),l=lo(s,-1);
      q.face([p,l,top(s,-1),top(s,1)],hue,.13);
      q.face([lo(-1,s),lo(1,s),top(1,s),top(-1,s)],hue,.19);
      for(const d of [-1,1])q.beam(lo(s,d),top(s,d),.144,terra,.17);
      q.box(x+s*a,y-.046,z,.132,.154,depth+.923,terra,.22);
      q.box(x,y-.046,z+s*b,w+.798,.145,.168,terra,.19);
      if(flat)q.beam(top(s,-1),top(s,1),.152,terra,.2);
      for(let j=1;j<=9;j++){
        const u=j/10,pos=(k,d)=>lo(k,d).map((r,i)=>r*(1-u)+u*top(k,d)[i]);
        f.beam(pos(-1,s),pos(1,s),.039,'#843e32',.19);
        f.beam(pos(s,-1),pos(s,1),.039,'#8d4539',.18);
      }
    }
    if(flat)q.face([top(1,-1),top(1,1),top(-1,1),top(-1,-1)],'#984e3c',.17);
    else q.beam(top(1,-1),top(1,1),.18,terra,.2);
  }
  for(let row=0;row<lots.length;row++){
    const [,a,b,back,Z,n,m,title,sub]=lots[row],x=(a+b)*.5-zero,w=b-a-.321,d=Z-back-.127,g=land(x,Z);
    const small=bay(x),tableKit={...k,fine:small};
    const [tone,tint,wood,roofC]=swatch[m],h=3.943+(n-1)*3.268,span=w*.5,mod=m===3||m===5;
    home();
    const r=Z-d*.5;
    q.box(x,g+h*.5-.118,r,w,h+.236,d,tone,.133);
    stop(x,r,w,d,g-.51,g+h+1.47);
    q.box(x,g+.387,r,w+.076,.762,d+.041,stone,.16);
    q.box(x,g+3.663,r,w+.325,.326,d+.386,cream,.18);
    q.box(x,g+3.867,r,w+.211,.074,d+.257,brass,.15);
    roof(x,g+h,r,w,d,roofC,m);
    const nc=Math.max(2,Math.floor(w/2.529)),pane=(w-.55)/nc;
    for(let i=0;i<n-1;i++){
      const y=g+5.365+i*3.211;
      if(i)q.box(x,y-1.626,r,w+.153,.126,d+.215,cream,.17);
      // 正面门窗及侧墙在院缝中也能见到。
      for(let j=0;j<nc;j++){
        const u=x+pane*(j-(nc-1)*.5);
        windowGlass(u,y,Z,Math.min(pane*(mod?.873:.576),mod?3.221:1.718),mod?2.285:1.786,(j+row*4+3*i)%5!==0,j+row*4+3*i,tint,m===0||m===2,!mod&&(m===1||m===4||j===1));
        q.panel(u,y,Z-d-.015,pane*.497,1.689,iron,(j+row)%4===0?'#ca9668':'#243b4a',PI);
      }
      for(const s of [-1,1]){
        home(x+s*span,g,r,s*PI/2);
        for(let j=0;j<3;j++){
          q.panel((j-1)*d*.278,y-g,.012,1.582,1.779,cream,.14);
          q.panel((j-1)*d*.278,y-g,.023,1.405,1.61,iron,(row+i+j)%3===0?'#c19465':'#2e5463');
          f.panel((j-1)*d*.278,y-g,.028,.046,1.683,stone,.18);
        }
        home();
      }
      if(mod||((i+row)%3!==2)){
        const u=x+(mod?0:row%2===1?-.113:.113)*w,bw=w*(mod?.967:.51),bh=y-1.382;
        q.box(u,bh,Z+.442,bw,.169,1.127,cream,.191);
        q.box(u,bh+.873,Z+.927,bw,.05,.061,iron,.21);
        q.box(u,bh+.149,Z+.927,bw,.036,.049,wood,.17);
        const limit=Math.ceil(bw/(mod?1.091:.203));
        for(let i=0;i<=limit;i++)f.box(u+(i/limit-.5)*bw,bh+.489,Z+.929,.034,.771,.035,iron,.19);
        for(const a of [-1,1])q.box(u+a*bw*.5,bh+.489,Z+.524,.054,.801,.055,iron,.18);
        if(mod){
          for(let j=0;j<limit;j++)f.panel(u+((j+.5)/limit-.5)*bw,bh+.328,Z+.921,bw/limit-.034,.394,'#668586','#3f5966');
        }
        if(i===0||row%2===0){
          const xx=u-.27*bw;
          f.box(xx,bh+.447,Z+.949,bw*.291,.214,.293,wood,.16);
          for(let j=0;j<12;j++){
            const u1=xx+bw*(j-5.5)*.025;
            f.orb(u1,bh+.62+sin(j)*.065,Z+1.081,.231,.177,.144,j%3?'#458245':'#296847',.25);
            f.orb(u1,bh+.544+.23*sin(j),Z+1.176,.144,.117,.097,j%2?'#f3577d':'#cf3361',.227);
          }
        }
      }
    }
    // 相邻两进院落之间保留原通道，侧墙做窗洞和沿墙窄花池。
    for(const s of [-1,1]){
      const peer=lots[row+s],gap=!peer?6:s>0?peer[1]-b:a-peer[2];
      if(gap<1.54)continue;
      home(x+s*span,g,r,s*PI/2);
      const count=Math.max(2,Math.floor(d/2.61)),cell=d/count;
      for(let j=0;j<count;j++){
        const u=cell*(j-(count-1)*.5);
        windowGlass(u,1.833,0,Math.min(1.465,cell*.66),1.762,j%3!==row%3,j+row,tint,false,false);
        if(j%2===0)f.panel(u,2.49,.165,cell*.586,.209,tint,.37);
      }
      home();
      if(gap>3.32){
        const base=x+s*(span+.353);
        q.box(base,g+.254,r,.561,.508,d-.852,stone,.16);
        q.box(base,g+.545,r,.612,.103,d-.774,cream,.18);
        for(let i=0,n=Math.floor((d-.88)/.474);i<n;i++){
          const v=r+(i-(n-1)*.5)*.474;
          f.orb(base,g+.778+.07*sin(i),v,.323,.354,.376,i%3?'#588e4a':'#367655',.19);
          small.orb(base+.21*s,g+.964,v,.12,.126,.153,i%2?'#f47374':'#ffd3a1',.31);
        }
        stop(base,r,.571,d-.78,g-.24,g+1.21);
      }
    }
    if(m===0||m===1||m===4)for(const s of [-1,1]){
      const p=x+s*(span-.213);q.box(p,g+h*.5,Z+.06,.357,h-.095,.13,chalk,.17);
      for(let i=0;i<7;i++)f.box(p,g+4.086+i*.339,Z+.145,.413,.31,.137,cream,.142);
    }
    if(m===3||m===5){
      const u=x+span*.737;
      q.box(u,g+h*.679,Z+.327,w*.143,h*.635,.746,m===3?terra:iron,.19);
      for(let j=0;j<9;j++)f.box(u+(j-4)*.142,g+h*.679,Z+.733,.058,h*.59,.035,wood,.21);
    }
    // 橱柜、暖色窗内壁、玻璃框和门板。层架与窗格错开，门前留一路到人行道。
    home(x,g,Z);
    small.at(x,g,Z);
    const count=Math.max(3,Math.floor((w-.4)/2.162)),d0=(w-.49)/count,door=Math.floor(count/2);
    for(let j=0;j<count;j++){
      const u=(j-(count-1)*.5)*d0;
      q.box(u,1.53,.111,d0-.073,2.927,.287,wood,.19);
      if(j===door){
        for(const s of [-1,1]){
          q.panel(u+s*d0*.225,1.601,.262,d0*.432,2.342,'#346074','#bd8053');
          f.box(u+s*.083,1.113,.317,.046,.62,.055,yellow,.29);
          f.panel(u+s*d0*.225,1.716,.277,d0*.42,.061,cream,.26);
        }
        q.box(u,.067,.368,d0,.124,.635,stone,.18);
        continue;
      }
      q.panel(u,1.562,.261,d0-.168,2.399,['#855341','#d6ab74','#8c7654','#9b715a'][row%4],'#a05a34');
      for(const s of [-1,1])f.box(u+s*d0*.416,1.647,.306,.046,2.41,.048,wood,.36);
      f.box(u,2.073,.353,d0-.132,.039,.195,brass,.46);
      f.panel(u,2.043,.449,d0-.162,.018,'#f6dc9b','#ffce80');
      q.box(u,.415,.445,d0-.174,.635,.44,wood,.36);
      f.panel(u,.386,.681,d0-.346,.446,tint,.36);
      cabinet(small,u,d0,row,j,tint);
      f.beam([u,2.892,.39],[u,2.495,.39],.022,iron,.2);
      f.pole(u,2.426,.39,.19,.17,iron,.22,12,.074);
      f.orb(u,2.314,.39,.113,.099,.102,'#ffd677','#ffecab',1);
      for(const s of [-1,1])q.box(u+s*(d0*.5-.025),1.524,.595,.079,2.873,.139,iron,.27);
      q.box(u,2.219,.58,d0,.069,.114,wood,.33);
      f.panel(u-.491,1.837,.661,.061,1.36,cream,.46,0,0,-.124);
    }
    const logo=m===3||m===1?chalk:tint,ink=m===3||m===1?iron:chalk;
    q.box(0,3.146,.364,w-.183,.782,.678,logo,.31);
    sign(x,g+3.126,Z+.714,Math.min(w*.874,4.49),.685,title,sub,logo,ink,0,(g,w,h)=>{
      g.textBaseline='middle';g.textAlign='center';g.fillStyle=ink;
      g.font='bold 62px "Microsoft YaHei",sans-serif';g.fillText(title,w/2,h*.368,w*.823);
      g.font='bold 24px Georgia';g.fillText(sub.split('').join(' '),w/2,h*.803,w*.787);
      g.fillRect(14,h*.784,84,2);g.fillRect(w-98,h*.784,84,2);
    });
    if(mod){
      for(const s of [-1,1])f.beam([s*span*.8,3.671,.28],[s*span*.8,2.75,1.768],.047,iron,.17);
      q.box(0,2.737,.992,w-.239,.121,1.649,cream,.22);
      f.box(0,2.672,1.791,w-.32,.036,.032,yellow,'#fcbb60');
    }else{
      const segments=2*Math.floor(w/.966)+1;
      for(let j=0;j<segments;j++){
        const u=(j-(segments-1)*.5)*(w-.326)/segments,paint=m===2||j%2?tint:cream;
        f.box(u,2.628,1.039,(w-.307)/segments,.055,1.033,paint,.2,0,.393);
        f.panel(u,2.329,1.521,(w-.307)/segments,.229,paint,.234);
      }
    }
    home();
    small.at();
    const front=Z+.99,space=-6.36-front;
    const porch=Z+Math.min(3.211,1.337+(space-1.57)*.674);
    q.box(x,g+.035,(Z-5.107)*.5,w+.097,.075,-5.107-Z,row%2===0?'#c6b59c':'#afaa99',.16);
    f.box(x,g+.082,-6.046,w,.014,.084,'#ebbc47',.25);
    for(const s of [-1,1]){
      const t=x+(s===-1?-.263:.281)*w;
      if(w>8.05||s===-1)cafeTable(tableKit,t,porch,g+.077,row+(s+1)/2,tint,porch-Z>3.07&&(row+s)%3!==1);
      if(space>2.866&&row%4!==0){
        planter(tableKit,t,-6.448,g+.079,Math.min(2.947,w*.339),row);
      }else planter(tableKit,x+s*(span-.389),Z+.916,g+.073,.671,row);
    }
    if(space>2.536&&row%2===0)guests.push({x:x-.263*w-.793,y:g+.092,z:porch-.039,ry:1.56,v:row*3+1});
    if(space>2.13){
      const u=x+pane*.328;
      f.box(u,g+.636,-6.821,.651,1.151,.104,wood,.21,0,-.128);
      f.box(u,g+.636,-6.976,.651,1.151,.092,wood,.16,0,.128);
      sign(u,g+.637,-6.665,.545,.868,'西堤餐牌','☕',iron,cream,0,(p,W,H)=>{
        p.fillStyle=cream;p.textAlign='center';p.textBaseline='middle';p.scale(5.19,1);
        p.strokeStyle=cream;p.strokeRect(6,8,86,111);
        p.font='bold 16px Georgia';p.fillText('MENU',49,29);
        p.font='10px "Microsoft YaHei",sans-serif';
        ['意式浓缩','拿铁 · 摩卡','冰柠茶','今日甜品'].forEach((e,i)=>p.fillText(e,49,50+i*17));
      });
      stop(u,-6.841,.614,.197,g-.4,g+1.27);
    }
  }
  const pax=makeFolk(ctx.THREE).crowd(detail,guests,'sit');
  for(const me of pax.ims)me.name='西堤 · 庭院喝茶';
  // 沿湖休息点的橙色折板座椅和咖啡绿雕，树位按原道路两排树池留空。
  const m=land(0,7);
  cafeMonument(k,zero*-1-234.44,8.18,m);
  const tx=zero*-1-103.556,tz=8.45;
  home(tx,m,tz,PI);
  const orange='#ef8c27';
  f.box(-1.112,.391,0,2.084,.124,.588,orange,.43);
  f.box(-1.112,.746,-.231,2.084,.583,.117,orange,.43);
  for(const u of [-2.061,-.174])f.box(u,.202,0,.118,.369,.588,orange,.4);
  for(const u of [.39,2.503])f.box(u,1.173,0,.106,2.41,.15,orange,.36);
  f.box(1.441,2.351,0,2.469,.191,1.373,orange,.44);
  for(const u of [.783,1.739]){
    f.box(u,.389,0,.808,.119,.673,orange,.42);
    f.box(u,.187,0,.211,.42,.579,orange,.4);
  }
  f.box(1.429,1.504,.07,2.227,.609,.105,iron,.26);
  sign(tx-1.429,m+1.514,tz-.138,2.13,.527,'西堤 · 咖啡街','YUNDANG   ·   XIAMEN',iron,yellow,PI);
  sign(tx+1.115,m+.771,tz+.147,1.984,.431,'COFFEE','',orange,cream,PI);
  stop(tx+.998,tz,2.4,.548,m-.32,m+1);
  stop(tx-1.49,tz,2.243,.52,m-.32,m+1.68);
  home();
  for(let j=0;j<38;j++){
    const u=-335.76-zero+j*6.49;if(Math.abs(u-tx)<4.9||Math.abs(u+20.44)<4.31)continue;
    planter({...k,fine:bay(u)},u,8.367,land(u,8.367),3.21,j);
  }
  const sections=groups.map(m=>m.finish()).filter(Boolean);
  k.update.push(()=>{
    const p=ctx.camera.position,[x,z]=k.local(p.x,p.z);
    for(const mesh of sections){
      const {center,radius}=mesh.geometry.boundingSphere;
      mesh.visible=(x-center.x)**2+(z-center.z)**2+(p.y-center.y)**2<(radius+102)**2;
    }
  });
  // 南侧原行道树的位置，外圈贴地，留出轮椅和行人的通道。
  for(const [X,Z] of [[-338,5.2],[-323,5.3],[-307.6,5.3],[-290.9,5.4],[-276.6,5.5],[-259.4,5.5],[-244.1,5.6],[-229.8,5.5],[-213.7,5.6],[-195.9,5.7],[-181.8,5.7],[-167.7,5.6],[-150.3,5.5],[-133.7,5.5],[-116.5,5.4],[-98.8,5.3]]){
    const u=X-zero,y=land(u,Z)+.061;
    for(const a of [-1,1]){
      f.box(u+a*.719,y,Z,.088,.09,1.435,'#765c44',.21);
      f.box(u,y,Z+a*.72,1.526,.09,.08,'#765c44',.21);
      f.box(u+.522*a,y-.005,Z,.361,.075,1.351,'#344145',.2);
      for(let i=-4;i<=4;i++)f.panel(u+.522*a,y+.036,Z+.15*i,.303,.036,'#ab9967',.18,0,-PI/2);
    }
  }
  // 两边沿原步道行走，给人行道和路口留空。
  const places=(pts,z)=>pts.map(u=>[...world(u-zero,z),land(u-zero,z)+.046]);
  ctx.streetRhythm?.promenade(90,places([-334,-290,-240,-196,-134,-89],6.638),.27,19,6.25,22.5);
  ctx.streetRhythm?.promenade(91,places([-336,-302,-256,-212],-5.433),.12,9,7,22);
  ctx.streetRhythm?.promenade(92,places([-184,-142,-91],-5.391),.12,7,8,21);
}
