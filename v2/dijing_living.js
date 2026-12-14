// 帝景苑双层住宅。窗景机位、屏幕、座椅、交互和碰撞共用基准点。
// 细部沿用每层已有的索引网格与图集，不引入额外灯光、渲染通道或远景贴图。
export const skyHome = typeof location==='undefined'||!new URLSearchParams(location.search).has('oldskyhome');
const pi=Math.PI,half=pi/2;
const ink='#172938',onyx='#111924',brass='#ca9559',gold='#f4c788',haloWhite='#fff3ce',porcelain='#eee4cc';
const linen='#d4b596',oak='#845039',walnut='#4c2f2a',sea='#295d64',blue='#547b91',aqua='#95dccc';
const rose='#d06d63',silver='#a6b6c5',slate='#405267';

export function stations(hs){
  return [7.92,10.04,12.16,14.28].map(x=>({x,z:2.68-hs}));
}

export function studio(plan,H){
  const {k,hs,ht,R,rug,p,frame}=plan;
  const {box:b,turn:v,oval:o,tube:c}=k;
  const row=stations(hs),z0=row[0].z;
  rug(4,11.1,z0+.719,8.64,2.77);
  // 从窗框向内收，细铜沿转过东北角。在玻璃前保留近两米看台。
  const cx=ht-R,cz=R-hs;
  const sill=[[6.68,-hs+.36]];
  for(let i=0;i<=12;i++){
    const a=i*pi/24;
    sill.push([cx+(R-.36)*Math.sin(a),cz-(R-.36)*Math.cos(a)]);
  }
  sill.push([ht-.36,-8.31]);
  for(let j=1;j<sill.length;j++){
    const [x,z]=sill[j-1],[u,w]=sill[j],a=Math.atan2(z-w,u-x),len=Math.hypot(x-u,z-w);
    for(const [y,h,d,color] of [[.126,.137,.21,ink],[.259,.024,.22,gold],[H-.596,.158,.17,walnut],[H-.603,.024,.177,haloWhite]])
      b((x+u)/2,y,(z+w)/2,len+.005,h,d,color,a);
    if(j===1||j===sill.length-1){
      for(let t=0;t<7;t++)c(x+(j===1?.057*t:0),.22,z+(j===1?0:-.057*t),.053,H-.69,t%2?blue:sea,7,1.52);
    }
  }
  // 西墙改为吸音板和半高背光木格，避开投篮机与座位。
  for(let j=0;j<4;j++){
    const z=-10.6-j*2.3;
    p(14,6.642,1.23,z,2.275,2.423,half);
    p(9,6.642,3.53,z,2.27,1.37,half);
    b(6.688,.055,z+1.12,.065,4.2,.046,oak);
    b(6.726,.18,z+1.12,.013,4.04,.02,j%2?gold:aqua);
    for(let a=0;a<15;a++)b(6.685,.08,z-.998+.141*a,.06,.4+.32*Math.sin(a*.76+j),.066,walnut);
  }
  for(let j=0;j<2;j++)frame(j?10:1,6.726,1.591,-10.22-j*2.04,1.46,1.21,half);
  for(let [j,{x,z}] of row.entries()){
    const color=['#75e7f5','#ffbe88','#baa9ff','#83edd4'][j];
    const leather=j%2?sea:ink;
    // 岩板桌、线槽、金属框架和柔光防眩罩。
    b(x,.718,z,2.011,.063,.886,walnut);
    b(x,.778,z,2.017,.018,.89,slate);
    b(x,.741,z+.444,1.998,.022,.007,gold);
    b(x,.652,z-.363,1.826,.085,.087,ink);
    b(x,.708,z+.398,1.91,.012,.022,color);
    b(x-.008,.796,z+.153,1.169,.006,.511,ink);
    for(const s of [-1,1]){
      b(x+s*.867,.052,z,.088,.67,.498,onyx);
      b(x+s*.867,.057,z+.252,.034,.656,.013,brass);
      b(x+s*.867,.026,z,.13,.06,.734,ink);
      for(const h of [.136,.51]){
        b(x+s*.867,h,z-.248,.093,.068,.028,slate);
      }
    }
    // 动态画布在 penthouse_up 中使用原生桌面，框架上沿低于坐姿视线。
    const mx=x-.084;
    b(mx,.807,z-.266,.792,.466,.048,onyx);
    b(mx,.812,z-.239,.774,.45,.004,ink);
    b(mx,.82,z-.236,.11,.004,.002,silver);
    b(mx,.795,z-.277,.238,.012,.136,slate);
    b(mx,.8,z-.322,.048,.332,.053,ink);
    b(mx,.85,z-.357,.019,.238,.011,color);
    for(let s of [-1,1]){
      const dx=mx+.473*s;
      b(dx,.8,z-.241,.124,.223,.127,onyx);
      for(const [h,r] of [[.866,.046],[.971,.021]]){
        o(dx,h,z-.177,r,r,.009,silver,10);
        o(dx,h,z-.17,r*.82,r*.82,.01,ink,10);
        o(dx,h,z-.162,r*.39,r*.39,.008,color);
      }
    }
    // 微型主机，双涡轮、散热网、前置接口，每席单独配色。
    const tower=x+.739;
    b(tower,.795,z-.047,.247,.456,.432,onyx);
    b(tower,.804,z+.171,.224,.425,.011,slate);
    for(let t=0;t<2;t++){
      const y=.913+t*.188;
      o(tower,y,z+.178,.093,.095,.009,color,18);
      o(tower,y,z+.185,.076,.077,.009,ink,16);
      for(let n=0;n<8;n++){
        const a=n*pi/4;
        o(tower+.046*Math.cos(a),y+.046*Math.sin(a),z+.191,.018,.017,.004,blue,5);
      }
      o(tower,y,z+.195,.017,.017,.004,color);
    }
    for(let t=0;t<5;t++)b(tower-.075+t*.039,1.197,z+.18,.022,.012,.004,t===4?color:ink);
    for(let a=0;a<8;a++)b(tower-.091+a*.026,1.251,z-.078,.011,.003,.294,slate);
    // 键帽、空格、滚轮、高度错开的耳机架。
    b(mx,.802,z+.142,.503,.014,.198,slate);
    for(let t=0;t<5;t++)for(let m=0;m<14;m++){
      if(t===4&&m>2&&m<10)continue;
      b(mx-.229+.035*m,.817,z+.069+t*.036,.031,.012,.031,
        !t||m===13||m===0?color:(t===1&&m===2)||(t===2&&m>=1&&m<=3)?porcelain:ink);
    }
    b(mx-.021,.817,z+.213,.238,.012,.031,porcelain);
    o(x+.34,.819,z+.149,.046,.032,.074,slate,12);
    b(x+.34,.848,z+.129,.009,.004,.032,color);
    const ex=x-.765;
    c(ex,.796,z+.105,.096,.019,onyx);
    c(ex,.814,z+.105,.011,.271,brass,6);
    for(let m=0;m<=10;m++){
      const a=m*pi/10,u=ex+Math.cos(a)*.094,y=1.001+Math.sin(a)*.114;
      o(u,y,z+.127,.021,.021,.029,ink);
    }
    for(const s of [-1,1]){
      o(ex+s*.09,.963,z+.127,.035,.072,.061,onyx);
      o(ex+s*.105,.967,z+.14,.023,.052,.052,color);
    }
    // 升降椅、五星脚、包边与腰靠。靠背在视点之后，不遮挡屏幕。
    const f=z+1.044;
    c(x,.142,f,.049,.305,silver,9);
    for(let n=0;n<5;n++){
      const a=n*pi*.4,sn=Math.sin(a),cs=Math.cos(a);
      b(x+sn*.155,.116,f+cs*.155,.048,.036,.34,onyx,a);
      o(x+sn*.298,.084,f+cs*.298,.047,.047,.045,ink,7);
    }
    b(x,.43,f,.607,.079,.59,ink);
    o(x,.509,f,.327,.082,.33,leather,17);
    b(x,.54,f+.313,.541,.832,.087,leather);
    o(x,.717,f+.282,.231,.116,.066,slate,10);
    o(x,1.34,f+.322,.23,.117,.075,leather,12);
    b(x,1.275,f+.366,.193,.024,.027,color);
    for(const s of [-1,1]){
      b(x+.273*s,.565,f+.313,.049,.751,.129,slate);
      b(x+.273*s,.618,f+.385,.018,.676,.017,color);
      b(x+.326*s,.461,f,.037,.22,.083,silver);
      b(x+.326*s,.674,f,.083,.048,.33,leather);
    }
    b(x,H-.094,z+.036,1.929,.08,.132,ink);
    b(x,H-.108,z+.036,1.842,.019,.079,color);
  }
}

// 只在新增落地家具处登记碰撞。座点、旋转和离座落点与两组休闲椅共用一份定义。
const chairs=[
  [{x:11.58,z:-12.72,a:half,out:[11.61,-11.54],name:'主卧 · 坐下看城景'}],
  [{x:-.94,z:14.59,a:.25,out:[-1.98,14.88],name:'客房 · 靠窗读书'},
   {x:.94,z:14.59,a:-.25,out:[1.95,14.88],name:'客房 · 坐下看海'}]
];

export function chairsAt(blk,seat,level,KX){
  if(!skyHome)return [];
  if(!level){
    blk(KX-1.88,KX+1.88,-16.63,-15.25);
    for(const s of [-1,1]){
      blk(KX+s-.33,KX+s+.33,-15.12,-14.46);
      blk(s*3.95-1.23,s*3.95+1.23,4.09,4.586);
    }
    blk(12.22,13.2,-13.28,-12.32);
    blk(12.12,14.91,-16.47,-15.95);
  }else blk(-.45,.45,15.29,16.19);
  return chairs[level].map(({x,z,a,out,name},i)=>{
    blk(x-.58,x+.58,z-.58,z+.58);
    return {id:'skyChair'+level+i,lv:level,x,z,r:1.44,label:()=>[name,'休息片刻'],
      act:()=>seat({kind:'sit',x,z,dy:-.42,face:[Math.sin(a),Math.cos(a)],pitch:-.088,out})};
  });
}

export function living(plan,H,upper){
  const {k,hs,ht,LZ,KX,DX,DZ,RTX,RTZ,TTX,TTZ,TBX,TBZ,px0,px1,pz0,pz1,p,rug,frame,recess,shade,flask,halo,foliage,towels}=plan;
  const {box:b,oval:o,tube:c,turn:v}=k;
  // 细边黄铜、烟熏橡木和浅色洞石，落地柜收进底座，腾出脚下暗缝。
  function consoleAt(x,z,w,h,n,tone){
    b(x,.028,z,w-.12,.167,.316,onyx);
    b(x,.159,z,w-.05,.028,.364,haloWhite);
    b(x,.185,z,w,h-.236,.408,walnut);
    for(let j=0;j<n;j++){
      const u=x+w*((j+.5)/n-.5);
      b(u,.197,z+.21,w/n-.014,h-.26,.017,tone);
      b(u,h-.182,z+.232,w/n*.286,.014,.018,brass);
    }
    b(x,h-.058,z,w+.026,.022,.423,gold);
    b(x,h-.036,z,w+.048,.036,.441,porcelain);
    rug(5,x,z,w+.04,.432,h+.001);
  }
  function book(x,y,z,col,a=0){
    b(x,y,z,.312,.043,.227,col,a);
    b(x,y+.008,z,.315,.028,.225,porcelain,a);
    b(x,y+.046,z,.122,.001,.013,gold,a);
  }
  function carvedVase(x,y,z,tone,s=1){
    v(x,y,z,[[.095*s,0,ink],[.118*s,.036*s,brass],[.117*s,.112*s,tone],[.174*s,.294*s,tone,1.29],[.164*s,.341*s,tone],[.065*s,.448*s,tone],[.064*s,.498*s,gold],[.045*s,.496*s,brass],[0,.452*s,ink]],20);
  }
  function pastryStand(x,y,z){
    c(x,y,z,.145,.013,brass,18);
    c(x,y,z,.008,.377,gold,7);
    for(let i=0;i<2;i++){
      const h=y+.075+.159*i,r=.219-.055*i;
      v(x,h,z,[[0,-.02,brass],[r,0,porcelain],[r,.012,gold],[r-.011,.013,porcelain],[0,.01,porcelain]],24);
      for(let t=0;t<(i?4:6);t++){
        const a=t*pi/(i?2:3),dx=(r-.061)*Math.cos(a),dz=(r-.061)*Math.sin(a),col=[rose,sea,linen][t%3];
        for(let j=0;j<3;j++)o(x+dx,h+.026+.015*j,z+dz,.041,.013,.041,j===1?porcelain:col,7);
      }
    }
    o(x,y+.388,z,.019,.027,.019,gold);
  }
  function luminousDrops(x,z,y,w,d,n){
    b(x,H-.081,z,w+.23,.075,d+.12,walnut);
    b(x,H-.093,z,w,.018,d,brass);
    for(let i=0;i<n;i++){
      const u=x+w*((i+.5)/n-.5),v0=z+Math.cos(i*1.87)*.37*d,h=y+.226*Math.sin(i*.64);
      c(u,h+.166,v0,.005,H-h-.236,brass,4);
      c(u,h+.086,v0,.029,.159,gold,7);
      o(u,h,v0,.048,.177,.048,haloWhite,9);
      o(u,h-.147,v0,.024,.061,.024,gold,6);
    }
  }
  function coffeeTable(x,z){
    v(x,.052,z,[[.371,0,walnut],[.372,.028,brass],[.218,.066,oak],[.187,.318,walnut],[.422,.353,brass],[.43,.398,porcelain],[.397,.402,gold],[.389,.403,porcelain],[0,.403,porcelain]],28);
    for(let i=0;i<20;i++){
      const a=i*pi/10;
      c(x+.194*Math.sin(a),.113,z+.194*Math.cos(a),.012,.258,oak,5);
    }
    book(x-.114,.46,z+.108,blue,.23);book(x-.102,.505,z+.123,rose,.37);
    k.latte(x+.16,.457,z-.101);
  }
  // 月牙形靠背分片沿椅座包裹。蓝绿色皮革与亚麻靠包适应两层不同的木地板。
  for(const [j,{x,z,a}] of chairs[+upper].entries()){
    const seat=j?sea:porcelain,trim=j?blue:linen;
    v(x,.067,z,[[.353,0,walnut],[.345,.069,brass],[.444,.112,trim],[.487,.241,seat],[.488,.263,brass],[.489,.28,seat],[.448,.411,seat],[.313,.438,seat],[0,.44,seat]],22);
    for(let t=-10;t<=10;t++){
      const r=t*.162+a,h=.62+.362*Math.cos(t*.15),u=x-.459*Math.sin(r),w=z-.459*Math.cos(r);
      b(u,.241,w,.089,h-.228,.137,trim,r);
      b(u+.043*Math.sin(r),.46,w+.043*Math.cos(r),.085,h-.479,.101,seat,r);
      o(u,h,w,.082,.048,.079,seat,6);
    }
    o(x-.256*Math.sin(a),.642,z-.256*Math.cos(a),upper?.247:.104,.19,upper?.112:.239,j?gold:sea,12);
  }
  if(!upper){
    // 玄关、会客区、餐区
    for(const s of [-1,1]){
      const x=s*3.95;
      consoleAt(x,4.343,2.4,.91,4,sea);
      carvedVase(x+s*.771,.913,4.35,blue,1.04);carvedVase(x+s*.452,.913,4.378,porcelain,.65);
      book(x-s*.64,.914,4.351,walnut);book(x-s*.61,.959,4.361,linen,.07);
      for(const a of [-1,1]){
        b(x+a*1.561,.19,4.103,.069,H-.45,.062,brass);
        b(x+a*1.561,1.181,4.141,.034,2.302,.032,haloWhite);
      }
    }
    luminousDrops(0,7.23,3.748,3.52,.666,17);
    // 内嵌铜线的天花曲面，挑空客厅沿沙发围合。
    for(let i=0;i<54;i++){
      const a=pi*(i+.5)/54,r=4.62;
      b(Math.cos(a)*r,H-.147,LZ-Math.sin(a)*r,.224,.088,.17,oak,a);
      b(Math.cos(a)*r,H-.165,LZ-Math.sin(a)*r,.218,.019,.09,i%4?brass:haloWhite,a);
    }
    for(const j of [-2.1,-.7,.7,2.1])for(const s of [-1,1]){
      const x=DX+s*1.385,z=DZ+j;
      b(x+s*.331,.478,z,.061,.54,.572,sea);
      for(const t of [-.26,.26]){
        b(x+s*.365,.46,z+t,.026,.567,.019,brass);
        b(x+s*.365,.089,z+t,.026,.37,.024,walnut);
      }
      b(x+s*.371,.913,z,.022,.032,.403,gold);
    }
    for(let j=0;j<10;j++){
      const a=j*pi/5,cs=Math.cos(a),sn=Math.sin(a);
      b(RTX+cs*2.052,.209,RTZ+sn*2.052,.042,.516,.486,oak,-a);
      b(RTX+cs*2.061,.687,RTZ+sn*2.061,.076,.074,.518,brass,-a);
    }
    for(let j=0;j<4;j++)b(TTX-1.843,.527+j*.541,TTZ,.033,.02,2.07,gold);
    // 中厨之外再做一组早餐台。台面三向水纹连续，外沿避开冰箱柜门与侧廊。
    const z=-15.91;
    rug(3,KX,z+.29,4.71,3.635,.039);
    b(KX,.048,z-.09,3.372,.829,.89,walnut);
    for(let i=0;i<8;i++){
      const x=KX-1.435+i*.41;
      b(x,.15,z+.365,.398,.667,.026,sea);
      b(x,.8,z+.384,.371,.014,.019,brass);
      b(x,.124,z-.55,.398,.681,.041,oak);
      b(x,.729,z-.579,.136,.023,.021,gold);
    }
    b(KX,.837,z+.385,3.32,.023,.029,haloWhite);
    b(KX,.876,z,3.711,.063,1.262,porcelain);
    rug(5,KX,z,3.7,1.25,.94);
    for(const s of [-1,1]){
      b(KX+s*1.793,.05,z,.117,.835,1.262,porcelain);
      p(5,KX+s*1.856,.486,z,1.248,.886,s*half);
      const x=KX+s,t=z+1.112;
      v(x,.049,t,[[.277,0,ink],[.273,.035,brass],[.039,.082,brass],[.032,.575,brass],[.26,.598,oak],[.282,.621,sea],[.265,.717,sea],[0,.72,sea]],18);
      halo(x,.311,t,.209,gold,.017);
      for(const a of [-1,1])b(x,.311,t+a*.109,.015,.017,.188,brass);
      b(x,.945,z+.274,.654,.009,.415,sea);k.latte(x+.231,.955,z+.291);
      k.pastry(x-.113,.955,z+.26);
    }
    pastryStand(KX,.945,z+.14);
    foliage(KX-1.456,.945,z-.279);
    for(let j=0;j<3;j++)flask(KX+1.196+j*.122,.945,z-.29,[rose,oak,sea][j],.24+.03*j);
    recess(KX,z,4.891,2.654,H);luminousDrops(KX,z,2.49,3.24,.61,15);
    // 北侧原咖啡柜补设石材背板和金属收口，使吊柜与地柜连成整体。
    const xa=-Math.min(ht-plan.R,10.5),xz=-hs;
    const w=-7.75-xa;
    b(xa+w/2,0,xz+.152,w,3.23,.16,walnut);
    p(5,xa+w/2,1.232,xz+.239,w,.543);
    for(let i=0;i<4;i++){
      const x=xa+w*(i+.5)/4;
      b(x,1.587,xz+.564,w/4-.013,1.578,.052,sea);
      b(x,1.644,xz+.598,.238,.021,.018,brass);
      b(x,.129,xz+.814,w/4-.013,.734,.018,oak);
    }
    // 影院与藏书间。收口避开银幕与放映光路。
    for(let s of [-1,1]){
      b(s*3.079,.689,-6.513,.048,3.478,.064,gold);
      for(const y of [.687,4.206])b(s*1.516,y,-6.511,3.044,.04,.063,brass);
      for(let i=0;i<12;i++){
        const z=-14.29+.606*i;
        b(s*4.922,.057,z,.106,.051,.584,walnut);
        b(s*4.922,.109,z,.061,.011,.466,haloWhite);
      }
    }
    for(let i=0;i<10;i++){
      const x=-4.95+1.1*i;
      b(x,.08,-hs+.665,1.077,.582,.023,sea);
      b(x,.541,-hs+.684,.189,.021,.029,gold);
      b(x-.54,.716,-hs+.607,.024,2.92,.037,brass);
      for(let y of [.731,1.451,2.171,2.891,3.611])b(x,y,-hs+.607,1.072,.021,.029,gold);
    }
    for(let y of [.908,1.818]){
      b(3.4,y,-17.4,1.029,.039,.581,brass);
    }
    // 主卧休闲椅和配套石几，墙边留出梳妆台、床和联通浴室的通道。
    rug(3,12.47,-12.79,4.413,3.747,.053);coffeeTable(12.706,-12.79);
    consoleAt(13.512,-16.23,2.61,.693,4,oak);
    carvedVase(14.295,.699,-16.27,sea);book(12.706,.7,-16.21,blue);
    for(let s of [-1,1]){
      b(10.9+s*.59,.834,-16.352,.056,1.339,.092,brass);
      b(10.9+s*.59,.852,-16.297,.029,1.301,.029,haloWhite);
    }
    b(10.9,2.147,-16.353,1.214,.037,.071,brass);
    for(let i=0;i<8;i++){
      const w=(ht-10.8)/8,x=9.6+w*(i+.5);
      b(x,.139,-9.78,w-.021,2.98,.041,i%4===0?sea:oak);
      p(i%4===0?8:7,x,1.664,-9.805,w-.172,2.671,pi);
      b(x+w*.366,.751,-9.838,.024,1.427,.059,brass);
    }
    // 石材拼花浴室，干湿分隔区与浴缸周围。
    rug(5,7.31,-hs+1.393,2.104,1.91,.069);
    for(let y of [.11,2.159])b(7.3,y,-hs+2.405,2.2,.036,.037,brass);
    for(let z of [-hs+.434,-hs+2.41])c(6.243,.061,z,.023,2.148,gold,6);
    for(let y of [.978,1.473]){
      b(6.268,y,-hs+1.395,.203,.064,1.116,brass);
      for(let i=0;i<4;i++)flask(6.285,y+.064,-hs+.981+.19*i,i%2?sea:porcelain,.162+.027*i);
    }
    recess(10.92,-18.66,5.42,3.27,H,walnut);
    // 临窗泳池沿水面高度分隔泳道边缘，每组躺椅配置托盘和遮阳枕。
    for(let j=0;j<5;j++){
      const zz=pz0+3.6+j*3;
      b(px0-1.698,.18,zz,1.948,.026,.791,brass);
      b(px0-1.955,.406,zz,.177,.012,.674,sea);
      if(j<4)k.latte(px0-1.767,.506,zz+1.568);
    }
    for(let x of [px0+.174,px1-.174])for(let j=0;j<17;j++){
      b(x,-1.293,pz0+(j+.5)*(pz1-pz0)/17,.069,.027,.82,porcelain);
    }
    return;
  }

  // 海景客卧。双人会客区、分格衣橱、缝线床旗和床尾软凳。
  coffeeTable(0,15.74);
  for(let j=0;j<4;j++){
    const z=10.575+.75*j;
    b(5.773,.074,z,.049,2.484,.728,j%2?sea:oak);
    b(5.734,.88,z+(j%2?-.31:.31),.041,.736,.024,brass);
    b(5.741,2.471,z,.022,.024,.701,gold);
  }
  for(const s of [-1,1]){
    const z=15+s*.473;
    o(-5.857,.755,z,.233,.126,.391,porcelain,12);
    o(-5.502,.723,z,.161,.248,.303,sea,14);
    o(-5.336,.658,z,.119,.143,.241,linen,10);
    b(-4.4+s*.161,.651,15,.014,.006,2.112,gold);
  }
  for(let i=-3;i<=3;i++){
    o(-3.699,.461,15+i*.267,.189,.038,.166,sea,9);
    c(-3.694,.491,15+i*.267,.019,.011,brass,5);
  }
  k.latte(3.871,.76,20.788);
  // 衣帽间托架、包扣与提手。避开原有珠宝展示盒、换鞋凳和照身镜。
  for(let j=1;j<5;j++){
    const h=.5*j;
    b(-11.943,h,-17.5,.024,.032,7,brass);
    b(-11.975,h-.019,-17.5,.034,.019,6.986,haloWhite);
    if(j===1)continue;
    for(let i=0;i<10;i++){
      const z=-20.7+i*.7;
      b(-12.038,h+.129,z,.017,.036,.053,brass);
      for(let s of [-1,1])b(-12.143,h+.246,z+.072*s,.019,.148,.015,walnut);
      b(-12.143,h+.392,z,.022,.017,.162,gold);
    }
  }
  luminousDrops(-9.6,-15,2.63,.83,2.4,7);
  // 桑拿房座面木条及背光，毛巾和洗浴备品放在两端。
  for(let i=0;i<7;i++){
    b(-14.04+i*.093,.463,-14,.081,.025,9.944,oak);
    b(-13.342+i*.093,.901,-14,.081,.025,9.944,oak);
  }
  for(let x of [-14.112,-13.407]){
    const h=x<-14?.45:.9;
    b(x,h-.096,-14,.033,.026,9.91,gold);
    b(x,h-.068,-14,.041,.019,9.91,haloWhite);
  }
  for(let i=0;i<3;i++)towels(-13.05,.93,-18.588+.362*i,i===1?sea:linen);
  for(let i=0;i<4;i++)flask(-13.128,.93,-9.36-.167*i,sea,.152+.024*i);
  // KTV 茶点与杯座，暖铜色线条聚拢灯槽。
  pastryStand(-1.989,.425,-13.796);
  for(let s of [-1,1]){
    b(-.6,.306,-13.65+s*.61,3.866,.024,.029,brass);
    b(-.6+s*1.907,.308,-13.65,.031,.021,1.198,aqua);
    b(-.6+s*1.911,.114,-13.65,.031,.019,1.198,brass);
  }
  // 桌球台铜包角、瞄点和台裙。留足袋口和母球运动空间。
  for(let s of [-1,1]){
    b(-12.6+s*.858,.724,12.9,.023,.024,2.797,brass);
    b(-12.6,.724,12.9+s*1.418,1.724,.024,.019,brass);
    for(let j=-3;j<=3;j++)if(j)c(-12.6+s*.786,.891,12.9+.315*j,.013,.004,porcelain,6);
    for(let j=-1;j<=1;j++){
      c(-12.6+.348*j,.891,12.9+s*1.358,.013,.004,porcelain,6);
      b(-12.6+s*.854,.671,12.9+1.328*j,.046,.211,.179,brass);
    }
  }
  // 健身区保留跑步机实时读数，补握把、快捷键、瑜伽砖、拉伸带和水壶。
  for(let x of [10,12.8]){
    for(let s of [-1,1]){
      b(x+s*.425,.956,18.471,.077,.089,.54,ink);
      b(x+s*.425,.969,18.238,.083,.071,.043,brass);
      for(let i=0;i<3;i++)b(x+s*.331,1.2+.064*i,18.945,.079,.028,.028,[aqua,rose,linen][i]);
    }
  }
  for(let i=0;i<3;i++){
    const x=13.6+i;
    b(x-.163,.054,15.363,.238,.111,.156,linen);
    b(x-.163,.122,15.363,.238,.014,.158,sea);
    flask(x+.189,.052,15.365,blue,.224);
  }
  for(let j=0;j<4;j++)b(6.647,.801+j*.603,-1,.044,.023,6.296,brass);
  for(let z of [-3.991,1.862])shade(8,2.226,z,H,.226,sea);
}
