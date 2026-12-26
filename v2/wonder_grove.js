// 愿望树。树干向光弯曲，枝梢悬有星铃或纸灯，树根留出矮小的花菇。
// 树冠和树荫沿道路边缘展开，枝下通行净高大于角色身高。
import {TAU,PI,cos,sin,hash,navy,gold,pearl,ice,loop} from './wonder_kit.js?v=1012';
import {lamp,badge,petals,light} from './wonder_trim.js?v=1012';

const leaves=[
  ['#bd467f','#ea6686','#ff99a0','#ffb297','#ffe2a6'],
  ['#145d70','#128584','#22a191','#59bd91','#bfe684'],
  ['#b4595b','#ff855b','#ffad5a','#ffd576','#ffedc8']
];

function toadstool(b,hue){
  b.turn(0,0,0,[[.148,0,pearl],[.196,.13,pearl],[.124,.56,pearl],[.342,.47,pearl],
    [.462,.546,'#ffd281'],[.49,.634,hue],[.427,.778,hue],[.269,.894,hue],[0,.933,hue,1.24]],10,1,.123);
  b.ball(-.113,.91,.097,.087,light,7,.58);
  for(let j=0;j<6;j++)b.orb(.414*sin(j*PI/3),.741,.414*cos(j*PI/3),.066,.072,.076,pearl,6,.79);
  for(let s of [-1,1])b.orb(s*.069,.273,.147,.029,.063,.029,navy,6)
}

function tree(b,type,park){
  b.lod(53);
  const hues=leaves[type],base=type===1?'#664154':'#904638',side=type===1?'#815366':'#b86a45';
  b.turn(0,0,0,[[.78,0,base],[.657,.65,base],[.551,1.13,side,.99,-.09],
    [.391,2.702,base,.94,.22,.079],[.341,3.62,side,1,.147,.166],[.24,4.421,base,1,-.314,.177],[.136,6.119,base,1,-.243]],10);
  b.disk(0,.032,0,1.74,'#579765',16,.825);
  const head=(x,h,z,r,hue,i)=>{
    const v=.16*sin(i*1.66);
    b.orb(x,h,z,r,r*.747,r*.911,hue,b.far?10:12,.042,v,.124);
    if(b.far)return;
    for(let j=0;j<4;j++){
      const a=j*2.402+i*.318,u=.74*r*cos(a),w=.681*r*sin(a);
      b.orb(x+u,h+(.195+hash(9*j+i)*.17)*r,z+w,.532*r,.435*r,.57*r,hues[1+(j+i)%3],8,.07,u*.124,w*.147);
      if(j%2){
        b.ball(x+u*1.57,h+.491*r,z+w*1.54,r*.099,hues[4],6,.32)
      }else{
        b.at(x+u*1.595,h+.415*r,z+w*1.6,PI*.5-a,1,()=>{
          petals(b,0,0,0,.232,park===1?'#f9917d':hues[4])
        })
      }
    }
  };
  head(-.216,7.312,-.17,2.287,hues[2],1);
  for(let j=0;j<7;j++){
    const a=TAU*j/7+type*.437,u=sin(a),w=cos(a),h=5.27+1.036*hash(j*2.742+.787);
    const r=1.541+.287*hash(j+1),d=2.487+.68*hash(j+2);
    b.path([[.04,2.46+.492*(j%3),.014],[.463+.776*u,3.347+.361*(j%2),.974*w],[1.739*u,h-.924,1.739*w],[d*u,h,d*w]],[.32,.253,.169,.092],j%2?side:base,7);
    head(d*u,h,d*w,r,hues[j%3],j+1);
    const L=2.774+hash(j+29)*.721,U=(d+.72)*u,V=(d+.72)*w;
    if(j%3!==2){
      b.bar([U,L+.157,V],[U,h,V],.019,gold,4,.61);
      if(park===1)lamp(b,U,L,V,.272,j%3?'#ff5542':'#f99c61');
      else b.at(U,L,V,a*.68,1,()=>badge(b,0,0,0,.35,j%3?gold:ice,4));
    }
    if(b.far)continue;
    b.path([[0,.791,0],[.737*u,.134,.737*w],[1.485*u,.024,1.485*w]],[.257,.216,.034],base,7);
    b.orb(1.32*u,.248,1.192*w,.632,.501,.536,j%2?'#269469':'#5caf61',8);
    b.at(1.534*u,.59,1.521*w,a,1,()=>petals(b,0,0,0,.264,j%2?hues[4]:'#ff9469'));
    if(j===0||j===6)b.at(1.42*u,0,1.697*w,a*.4,j?.734:1.011,()=>toadstool(b,type===0?'#e54449':'#f39838'))
  }
  if(!b.far){
    for(let j=0;j<2;j++)b.path(loop(-.057,1.371+.121*j,.023,.534,.525,16),.047,j?gold:hues[2],5,.44);
    b.at(-.02,1.361,.511,0,1,()=>badge(b,0,0,0,.214,gold,5))
  }
}
export function wishTree(kit,x,z,a,s,type){
  kit.stamp('愿望树 · '+['绯樱','青碧','琥珀'][type],b=>tree(b,type,kit.n),x,0,z,a,s)
}

// 同一只蝴蝶的两翼共用一条飞行曲线，各自绕靠近身体的翼根扇动。
export function butterflies(kit,x,z,angle,seed){
  const hue=seed%3?kit.p[3]:gold;
  for(const s of [-1,1]){
    kit.stamp('寻花蝶 '+seed%3+' '+s,b=>{
      const wing=[[0,0],[.11,.182],[.309,.281],[.346,.269],[.324,.142],[.201,.061],
        [.225,-.011],[.188,-.087],[.084,-.1],[0,-.036]].map(([u,v])=>[s*u,v]);
      b.relief(0,0,0,wing,.018,navy,.37);
      b.relief(.019*s,.012,.012,wing.map(([u,v])=>[.795*u,v*.803]),.013,hue,.59);
      b.orb(.188*s,.12,.026,.041,.039,.013,light,7,.85);
      if(s<0)b.orb(0,.006,.006,.024,.146,.025,navy,7,.33);
    },x,1.607,z,angle,.84,(o,t)=>{
      const a=t*(.67+.18*hash(seed))+seed*3.437;
      o.position.x+=sin(a)*1.427;
      o.position.y+=.262*sin(a*2.4)+.12*cos(a*3.12);
      o.position.z+=.59*cos(a);
      o.rotation.y+=sin(a)*.97+s*(.846+.631*cos(17.21*t+seed));
      o.rotation.x-=.923;o.rotation.z+=sin(a*2.33)*.379;
    });
  }
}
