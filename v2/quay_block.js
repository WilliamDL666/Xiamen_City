import {loggia,roofs,pierLights} from './quay_night.js?v=1012';
// 避风坞东岸。主轮廓、骑楼细部、室外陈列分别绘制，街后大学路也有完整立面。
// 竹栈道参考 2024 年思明区升级报道 https://news.xmnn.cn/xmxw/202411/t20241126_282011.html
import * as T from 'three';
import {masonry} from './coast_batch.js?v=1012';
import {prints} from './local_prints.js?v=1012';
import {edge,length,blocks,alleys} from './harbour_plan.js?v=1012';

const white=0xffedcc,cream=0xffdc9a,iron=0x294556,wood=0x8b4926,brass=0xd38c47,pi=Math.PI;
const colors=[
  [0xe68c68,0x286060,'#284e43'],[0xf6d89a,0x236880,'#8e3023'],[0x96c8bb,0x27596f,'#2f556e'],
  [0xeec8ab,0x883936,'#9b5730'],[0xf4e2bc,0x548373,'#355e53'],[0xd3ab8a,0x384861,'#843d30']
];
const tau=pi*2;
function pot(q,x,y,z,n){
  q.pole(x,y+.122,z,.148,.266,0xb45d3e,.18,7,.216);
  q.pole(x,y+.258,z,.223,.052,white,.147,7);
  for(let j=0;j<5;j++){
    const a=j*1.855+n,r=.137;
    q.orb(x+r*Math.cos(a),y+.433+Math.cos(j)*.104,z+r*Math.sin(a),.154,.2,.168,j%2?0x387559:0x75a33c,.16);
    if(j%2)q.orb(x+r*Math.cos(a),y+.63,z+r*Math.sin(a),.104,.091,.104,n%2?0xdb3668:0xff9239,.34);
  }
}

// 在定宽窗洞内做券石和后退的窗扇，玻璃反光来自第二条斜面。
function windowBay(q,f,x,y,z,w,t,intensity,round,shutter){
  const h=1.776,r=w/2;
  const glass=intensity>0?0x4898ac:0x307699,night=intensity>0?'#ffbf69':'#143759';
  const bottom=y-h/2,top=y+h/2-(round?r:0);
  q.box(x,(bottom+top)*.5,z,w,top-bottom,.093,glass,night);
  if(round){
    for(let j=0;j<8;j++){
      const p=d=>[x+r*Math.cos(d*pi/8),top+r*Math.sin(d*pi/8),z+.047];
      q.face([[x,top-.008,z+.047],p(j),p(j+1)],glass,night);
      q.beam(p(j),p(j+1),.109,white,.166);
      if(j===1||j===3||j===5)f.beam([x,top,z+.07],p(j),.034,t,.13);
    }
  }
  for(const s of [-1,1]){
    q.box(x+s*r,(top+bottom)*.5,z+.061,.113,top-bottom+.025,.148,white,.17);
    if(shutter){
      const H=top-bottom,xx=x+s*(r+.253);
      q.box(xx,top-H*.5,z+.049,.362,H,.12,t,.152);
      for(let j=0;j<6;j++)f.box(xx,top-H*(j+1)/7,z+.126,.308,.061,.044,0x73a497,.123);
    }
  }
  q.box(x,y,z+.081,.048,h,.061,t,.16);
  q.box(x,top,z+.082,w,.058,.076,t,.15);
  q.box(x,y+.054,z+.081,w,.052,.052,t,.14);
  q.box(x,bottom,z+.145,w+.364,.117,.302,white,.168);
  if(!round)q.box(x,top+.147,z+.121,w+.244,.129,.281,white,.163);
  f.box(x-r+.107,(bottom+top)*.5,z+.086,.064,top-bottom-.057,.029,0xc2ecdc,.27);
}

function house(parts,b){
  const {shell:q,carving:c,fine:f,letter,pictures}=parts;
  const {x,w,i,front:z,back:B,top:y,p,name,sub,floors}=b;
  const [wall,trim,ink]=colors[p];
  // 临水面下层有拱廊，临街侧另做外挑的铺面与晒台
  const lo=z-.87;
  q.box(x,(y+6.14)/2,(z+B)/2,w,y-6.14,z-B,wall,.181);
  q.box(x,2.16,(lo+B)/2,w,8,lo-B,wall,.154);
  for(const s of [-1,1]){
    const front=s>0?z:B,x1=x+s*(w/2-.153);
    q.box(x,6.098,front+s*.145,w+.094,.32,.36,white,.25);
    q.box(x,y-.128,front+s*.106,w+.25,.24,.448,white,.25);
    c.box(x,y-.315,front+s*.204,w+.178,.065,.108,brass,.263);
    q.box(x1,(y+6)/2,z+.065,.229,y-6,.175,white,.184);
    c.pole(x1,4.058,z+.139,.161,4.1,trim,.16,8,.161);
    c.box(x1,2.354,z+.152,.472,.586,.463,white,.26);
    c.box(x1,5.696,z+.156,.506,.367,.414,white,.26);
  }
  const cafe=loggia(q,c,f,b);
  roofs(q,c,f,b);
  // 连续屋脊与平屋顶交替。屋面收边、檐下瓦头和抬高的山墙。
  if(i%4===1||i%5===0){
    const mid=(z+B)/2,dep=(z-B)/2,tile=i%2?0xbf5b44:0xb0442a,h=Math.min(1.629,dep*.37);
    q.box(x,y+h,mid,w+.363,.205,.232,0x9c492f,.16);
    for(let s of [-1,1]){
      const side=x+s*w/2;
      q.face([[side,y-.023,B],[side,y+h,mid],[side,y-.023,z]],wall,.17);
      q.box(x,y+h/2-.054,mid+s*dep/2,w+.125,.153,Math.hypot(dep,h)+.62,tile,.23,0,s*Math.atan2(h,dep));
      for(let k=-1;k<=1;k+=2)c.beam([side,y+h+.056,mid],[side,y+.012,mid+k*(dep+.208)],.176,white,.24);
      for(let a=x-w/2+.127;a<x+w/2;a+=.392)
        f.beam([a,y+h+.015,mid],[a,y-.016,mid+s*(dep+.233)],.094,0xe28254,.26);
    }
  }else{
    const h=i%3===1?.906:.586;
    for(const u of [-1,1])q.box(x,y+h/2,u>0?z-.067:B+.067,w,h,.155,wall,.218);
    q.box(x,y+h,z-.039,w+.04,.125,.344,white,.29);
    q.box(x-w*.198,y+.844,B+1.565,w*.315,1.688,2.736,wall,.165);
    q.box(x-w*.198,y+1.723,B+1.565,w*.315+.285,.189,2.928,white,.226);
    if(i%3===2){
      c.pole(x+w*.243,y+.553,B+2.025,.592,1.125,0x9db0af,.202,12);
      for(const yy of [.233,.925,1.116])c.pole(x+w*.243,y+yy,B+2.025,.621,.093,0xecdec8,.175,12);
    }
  }
  for(let l=0;l<floors-1;l++){
    const Y=7.645+3.12*l,round=(i%4===1||i%6===0)&&l===floors-2;
    const count=w>9.1?4:w>7.46?3:2;
    for(let j=0;j<count;j++){
      const X=x+w*((j+.5)/count-.5);
      const bright=(i*7+l*13+j)%5<3;
      if(!cafe)windowBay(c,f,X,Y,z+.052,round?1.455:i%3===1?1.214:1.421,trim,bright,round,!round&&i%3===1);
      q.box(X,Y,B-.035,1.342,1.845,.118,bright?0x418aa8:0x346180,bright?'#e3a85d':'#113152');
      c.box(X,Y,B-.122,.054,1.855,.078,white,.175);
      c.box(X,Y+.212,B-.122,1.346,.065,.078,white,.182);
      c.box(X,Y-.904,B-.158,1.623,.134,.314,white,.173);
      if(j===0&&(l+i)%2===0){
        c.box(X-.57,Y-.528,B-.345,.779,.486,.518,white,.13);
        f.pole(X-.56,Y-.528,B-.611,.207,.032,0x476070,.154,8,.207,pi/2);
      }
    }
    if(!cafe&&(l===0||((l+i)%3===2))){
      const side=i%3?1:-1,front=side>0?z:B;
      const d=i%3===0?.865:1.059,xx=w*.72;
      c.box(x,Y-1.271,front+side*d/2,xx,.173,d+.184,white,.243);
      c.box(x,Y-1.31,front+side*(d+.066),xx,.047,.043,0xffdc8c,.724);
      for(let k=0;k<3;k++)c.box(x,Y-1.06+k*.319,front+side*d,xx,.061,.058,trim,.172);
      for(let k=0;k<=14;k++)f.box(x+xx*(k/14-.5),Y-.813,front+side*d,.041,.82,.05,trim,.169);
      for(const s of [-1,1]){
        c.box(x+s*(xx/2-.049),Y-.813,front+side*d,.132,.855,.138,trim,.179);
        c.box(x+s*(xx/2-.049),Y-.391,front+side*d/2,.065,.072,d,trim,.185);
        if((l+i)%2===0)pot(f,x+s*(xx/2-.441),Y-1.186,front+side*d*.71,l+i);
      }
    }
  }
  // 进深九十厘米的沿街橱窗，收起卷闸或加格栅，木色陈列带和门楣灯。
  for(const side of [-1,1]){
    const base=side>0?lo:B,D=base+side*.076,x0=x-w*.304;
    q.box(x,3.806,D,w-.779,3.49,.167,trim,.14);
    c.box(x,3.378,D+side*.113,w-.964,2.568,.108,0x564135,'#c16c29');
    pictures(x,3.408,D+side*.187,w-1.293,2.54,'铺面'+i%6,'','#493336','#eed3a7',side>0?0:pi,picture(i%6));
    for(let j=0;j<=4;j++)c.box(x+(w-1.196)*(.25*j-.5),3.44,D+side*.24,.096,2.709,.106,trim,.138);
    c.box(x,2.246,D+side*.219,w-1.11,.455,.17,trim,.135);
    c.box(x,4.365,D+side*.219,w-.939,.078,.187,trim,.178);
    c.box(x0,3.12,D+side*.312,.052,.456,.063,cream,.239);
    q.box(x,5.414,D+side*.185,w-.647,1.005,.26,trim,.258);
    letter(x,5.416,D+side*.332,Math.min(w-.982,5.05),.912,name,sub,ink,'#ffe7bb',side>0?0:pi);
    c.box(x,4.816,D+side*.236,w-.815,.064,.213,cream,1.074);
    if((i+(side>0?0:1))%3===1){
      const n=12,width=(w-.984)/n;
      for(let j=0;j<n;j++){
        const col=j%2?white:trim,X=x+width*(j+.5-n/2);
        c.box(X,4.601,D+side*.84,width,.092,1.36,col,.22,0,side*.265);
        c.box(X,4.295,D+side*1.464,width,.248,.079,col,.22);
      }
    }else{
      for(let s of [-1,1]){
        const X=x+s*(w*.5-.821);
        f.box(X,4.86,D+side*.573,.057,.448,.047,iron);
        c.orb(X,4.417,D+side*.573,.185,.281,.185,(i+(side>0?1:0))%2?0xe85032:cream,'#ff982d',1);
        f.pole(X,4.139,D+side*.573,.056,.088,brass,.32,8);
        f.pole(X,4.061,D+side*.573,.021,.131,0xce5332,.46,6);
      }
    }
  }
  // 挑出的幌子、门牌和廊下橱窗。挂件留出 2.5 米以上净高。
  if(i%3!==2){
    const px=x-w*.364;
    f.box(px,5.873,z+.741,.062,.058,1.65,iron,.226);
    f.box(px,5.308,z+1.036,.061,1.02,.817,trim,.244);
    for(let s of [-1,1])f.pole(px,5.84,z+1.036+s*.26,.021,.22,brass,.225,6);
    const pane=(g,W,H)=>{
      g.strokeStyle='#ffd687';g.lineWidth=2;g.strokeRect(7,6,W-14,H-12);
      g.fillStyle='#fff3c9';g.textAlign='center';g.textBaseline='middle';
      g.font='bold 44px "KaiTi","Microsoft YaHei"';
      for(let j=0;j<2;j++)g.fillText(name.slice(j*2,j*2+2),W/2,H*(j*.382+.319),W*.88);
    };
    for(const s of [-1,1])parts.flags(px+s*.036,5.304,z+1.037,.807,1.003,name,'',ink,'#fff0c9',s*pi/2,pane);
  }
  // 沿水的窗台，花箱、陶瓷、藤篮和糕饼架。物件贴墙，不侵入行人路线。
  const X=x-w*.168,F=z+.116;
  if(i%4!==1){
    c.box(X,2.462,F,2.38,.815,.46,trim,.16);
    f.box(X,2.891,F,2.491,.103,.557,white,.239);
    for(let j=0;j<5;j++)f.box(X+.48*(j-2),2.481,F+.242,.044,.782,.033,brass,.26);
    if(i%4===0){
      for(let j=0;j<3;j++){
        const xx=X+(j-1)*.672;
        f.pole(xx,3.118,F,.224,.338,0xab7640,.184,9,.282);
        f.pole(xx,3.301,F,.291,.064,cream,.26,9);
        f.orb(xx,3.386,F,.253,.112,.249,0xdcb078,.31,1);
        f.pole(xx,3.488,F,.058,.107,wood,.225,7);
      }
    }else if(i%4===2)for(let j=0;j<3;j++)pot(f,X+(j-1)*.785,2.956,F,1+j);
    else for(let j=0;j<6;j++){
      const xx=X+(j-2.5)*.378,g=j%2?0xd3e9e2:0x428f9a;
      f.pole(xx,3.054,F,.127,.202,g,.293,10,.152);
      f.pole(xx,3.219,F,.152,.143,g,.267,10,.062);
      f.pole(xx,3.314,F,.063,.074,brass,.277,10);
    }
  }
  if(i%2===1){
    const X=x+w*.233,dy=6.727;
    f.box(X,dy,z+.876,1.844,.21,.378,0x97603d,.304);
    for(let j=0;j<10;j++){
      const xx=X+(j-4.5)*.19;
      f.orb(xx,dy+.161,z+.969,.186,.164,.162,j%3?0x4f904d:0x3a754b,.179);
      const hue=i%4===1?0xe83174:0xe56635;
      f.orb(xx,dy+.151+.077*Math.sin(j*7),z+1.087,.098,.102,.113,hue,.442);
    }
  }
  pot(f,x+w*.347,2.074,z+.422,i);
}

function picture(n){
  return (g,w,h)=>{
    const wall=g.createLinearGradient(0,0,0,h);
    wall.addColorStop(0,'#3c2830');wall.addColorStop(.46,['#f4c080','#ffc878','#dcb573','#f99f61','#fac557','#ecce9c'][n]);
    wall.addColorStop(1,'#6e3e2c');g.fillStyle=wall;g.fillRect(0,0,w,h);
    g.fillStyle='#4d302b';
    for(let j=0;j<4;j++){
      g.fillRect(21+j*118,62,104,100);
      for(let a=0;a<3;a++){
        g.fillStyle='#d69351';g.fillRect(21+j*118,66+a*25,104,4);
        for(let k=0;k<7;k++){
          g.fillStyle=['#df9e4e','#285364','#c25037','#f5dab2','#9caf67','#f8ba64'][(k+j*a+n)%6];
          const height=9+(k+2*a+j)%8;
          g.fillRect(28+j*118+k*13,91+a*25-height,10,height);
        }
      }
    }
    g.fillStyle='#522f32';g.fillRect(7,h*.71,w-14,h*.3);
    g.fillStyle='#c88d52';g.fillRect(7,h*.71,w-14,h*.037);
    for(let j=0;j<3;j++){
      const x=w*(.182+.331*j);
      g.fillStyle='#512d22';g.fillRect(x-1.5,0,3,25);
      g.fillStyle='#fff7c6';g.beginPath();g.ellipse(x,30,21,12,0,pi,tau);g.fill();
    }
    g.fillStyle='rgba(161,227,238,.18)';g.beginPath();g.moveTo(159,0);g.lineTo(252,0);g.lineTo(94,h);g.lineTo(1,h);g.fill();
  };
}

function quay(q,c,f){
  // 高耐竹面层与两道拦绳。面层下的地形起伏不再从水中探出。
  q.box(length/2,.628,.096,length,2.796,.346,0xa18872,.115);
  q.box(length/2,1.964,.216,length,.196,.416,0xd5c2a0,.224);
  q.box(length/2,.404,.238,length,.354,.192,0x6b7969,.123);
  q.box(length/2,2.046,-1.906,length,.057,3.806,0x986036,.176);
  for(let i=0;i<591;i++){
    const x=(i+.5)*length/591;
    c.panel(x,2.08,-1.876,length/591-.011,3.712,[0xc59965,0xc28d59,0xc79064,0xd7a16b,0xc99368][i%5],.223,0,-pi/2);
  }
  for(let i=0;i<=110;i++){
    const d=length-2.2*i;
    c.pole(d,2.605,-.25,.091,1.094,wood,.296,8);
    c.pole(d,3.152,-.25,.096,.068,brass,.35,8);
    c.pole(d,2.167,-.25,.133,.215,iron,.2,8);
    if(i%5===0)c.pole(d,2.854,-.25,.107,.148,cream,1,8);
    if(i===110)break;
    for(let h of [2.532,2.991]){
      let p=[d,h,-.25];
      for(let k=1;k<=4;k++){
        const e=[d-.55*k,h-.115*Math.sin(k*pi/4),-.25];
        c.beam(p,e,.048,0xf5dbaa,.211);p=e;
      }
    }
    for(let j=0;j<3;j++){
      c.box(d-1.172-.29*(j%2),1.69-.411*j,.282,2.178,.392,.073,[0xb79b7b,0xb5a380,0x967c66][(i+j)%3],.166);
    }
    if(i%9===3){
      q.pole(d,3.979,-.794,.064,3.822,iron,.212,8);
      q.box(d,5.811,-.637,.106,.108,.563,iron,.166);
      q.pole(d,5.586,-.473,.168,.376,cream,1.697,7,.218);
      q.pole(d,5.826,-.473,.312,.116,iron,.184,7,.13);
      f.pole(d,5.386,-.473,.209,.042,iron,.122,7);
    }
  }
}

export function waterfront(ctx) {
  const [X,Z,a]=edge,C=Math.cos(a),S=Math.sin(a);
  const world=(x,z)=>[X+C*x+S*z,Z-S*x+C*z],local=(x,z)=>[C*(x-X)-S*(z-Z),S*(x-X)+C*(z-Z)];
  const site=(ctx.streetscapes??={}).wharf={world,local,blocks,alleys};
  // 在碰撞网格建立前登记，保持高空相机、角色、车和街区立面一致。
  for(const {u,w,front,back,top} of blocks){
    const p=[world(u,back),world(u+w,back),world(u+w,front+.04),world(u,front+.04)];
    const x=p.map(t=>t[0]),z=p.map(t=>t[1]);
    ctx.colliders.push({p,bb:[Math.min(...x),Math.min(...z),Math.max(...x),Math.max(...z)],y0:-2,y1:top+.91});
  }
  const top=(u,v)=>v> -3.755&&v<.02&&u>=0&&u<=length?2.08:
    v>=-19.6&&v<-.02&&u>=-5&&u<=length?2.028:null;
  ctx.surfaces.push((x,z)=>{
    if(x<-834||x>-625||z<4||z>234)return null;
    return top(...local(x,z));
  });
  (ctx.blockers??=[]).push((x,z,y)=>{
    if(x<-834||x>-625||z<4||z>234||y>3.25||y<.32)return false;
    const [u,v]=local(x,z);
    if(!(u>.25&&u<length-.41))return false;
    if(v>-.485&&v<-.05)return true;
    const j=Math.round((length-u)/2.2);
    return j%9===3&&Math.abs(v+.794)<.357&&Math.abs(length-u-j*2.2)<.357;
  });
  const root=new T.Group(),arch=new T.Group(),props=new T.Group();
  root.name='沙坡尾 · 大学路水岸';root.userData.noFarCull=true;
  root.position.set(X,0,Z);root.rotation.y=a;
  site.root=root;root.add(arch);arch.add(props);
  const shell=masonry(ctx,root,'厦港老街 · 轮廓'),carving=masonry(ctx,arch,'厦港老街 · 窗廊'),fine=masonry(ctx,props,'厦港老街 · 花器');
  const h={shell,carving,fine};
  const deck=(q)=>{
    // 从木栈道到大学路之间接上巷底，包括旧地形湖面外溢的凹陷。
    q.box(119.25,1.924,-10.324,248.5,.206,18.499,0xc4b5a2,.17);
    for(let j=0;j<300;j++)carving.panel(-.25+j*.811,2.031,-4.91,.019,2.235,0xa09178,.12,0,-pi/2);
    for(let t of alleys)q.box(t,2.03,-12.46,1.903,.009,14.051,0xcab59a,.18);
  };
  deck(shell);quay(shell,carving,fine);
  let built=false;
  function dress(){
    const shop=prints(arch,4,6,384,96),window=prints(arch,2,3,512,192),flags=prints(props,4,4,128,144);
    h.flags=flags.plaque;
    h.letter=shop.plaque;h.pictures=window.plaque;
    for(const b of blocks)house(h,b);
    pierLights(arch,ctx,shell,carving,length);
    shell.finish({shadow:true});carving.finish();fine.finish();
    shop.finish();window.finish();flags.finish();h.flags=null;
    h.letter=h.pictures=null;built=true;ctx.scene.add(root);
    if(ctx.streetRhythm){
      const trail=(key,x0,x1,z,n,offset)=>ctx.streetRhythm.promenade(key,[[...world(x0,z),offset],[...world(x1,z),offset]],.454,n,6.28,22.76);
      trail(30,4.5,107,-2.654,8,2.084);trail(31,115,239,-2.597,9,2.084);
      trail(32,37,187,-4.721,10,2.041);
    }
  }
  (ctx.onFrame??=[]).push(()=>{
    const p=ctx.camera.position,d=(p.x+735)**2+(p.z-123)**2;
    if(!built&&d<3200**2)dress();
    if(!built)return;
    root.visible=d<4620**2;
    const dd=d+p.y*p.y*.61;
    arch.visible=dd<850**2;props.visible=dd<314**2;
  });
}
