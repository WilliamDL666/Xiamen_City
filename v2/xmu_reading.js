// 照片 17 阅览大厅：入口在南，靠西为采光井，内院一侧排长桌，向东进书廊。
// 室内和原城市使用同一坐标。地面与书架、旋转的栏板、台阶沿用同一组尺寸。
import {masonry} from './coast_batch.js?v=1012';
import {prints} from './local_prints.js?v=1012';
import {makeFolk} from './toyfolk.js?v=1012';

const W=16,D=24,H=7.68,L=3.87,stairsX=13.47,start=21.23,end=14.19,n=23;
const rim=z=>9.29+1.28*(1-Math.cos((z-12)*.236));
const flight=z=>L*Math.ceil(n*Math.min(1,Math.max(0,(start-z)/(start-end))))/n;
const bridge=3.86,columns=[1.64,7.12,12.68,19.84];
const tables=[5.46,8.41,11.36,14.31,17.26,20.21];
function upper(x,z){return z<bridge-.21||x>rim(z)+.22;}
function flightZone(x,z){return x>stairsX&&z>=end&&z<start;}
function level(x,z,h){
  if(flightZone(x,z))return flight(z);
  if(h>L-.75&&upper(x,z))return L;
  return 0;
}
function blocked(x,z,h){
  if(x<.47||x>15.56||z<.37||z>23.65)return true;
  if(flightZone(x,z))return x<stairsX+.18;
  for(const v of columns){
    const u=v<bridge?9.97:rim(v)+.629;
    if(Math.abs(z-v)<.32&&Math.abs(x-u)<.32)return true;
  }
  if(Math.abs(x-stairsX)<.18&&z>end&&z<start+.05)return true;
  if(h>L-.75){
    if(!upper(x,z)||z>20.47)return true;
    if(z<1.36&&x<14)return true;
    if(x>14.5&&z<12.65)return true;
    if(x<10.3&&x>5.5&&z<2.72)return true;
    return false;
  }
  if(z>3.75&&z<20.68&&x>rim(z)-.32)return true;
  if(z<3.75&&x>10.3||z>20.67&&z<20.79&&x>11.47&&x<=stairsX)return true;
  if(z<1.02||x<1.36&&z>22.3||x>14.6&&z>22.48)return true;
  if(x>1.01&&x<6.92&&tables.some(c=>Math.abs(z-c)<1.17))return true;
  if(x>9.77&&x<13.01&&z>22.48)return true;
  return false;
}

export function readingHall(ctx,pocket,read){
  const R=pocket({id:'read',W,D,H,pad:.34,lightWell:3.65,
    floor:level,guard:blocked,spawn:[W/2,D-1.15,Math.PI],solids:[],build:g=>interior(ctx,g)});
  R.acts=[
    {u:[9.24,13.16],v:[20.88,22.74],t:'馆藏查询',s:'查看阅览室导引',go:()=>ctx.toast('馆藏分布','一楼弧形书墙 · 闽南、嘉庚、建筑、海洋、文学。沿右侧楼梯可到二楼阅览廊。')},
    {u:[.37,8.33],v:[4.04,21.67],t:'入座自习',s:'临窗阅览 · 一小时',go:read},
    {u:[8.38,12.95],v:[3.37,21.3],t:'查阅馆藏',s:'闽南建筑史 · 一小时',go:read},
    {u:[.47,14.4],v:[.38,3.34],t:'阅读地方文献',s:'安静阅读 · 一小时',go:read},
  ];
  return R;
}

// 阅览空间不受室外月光染蓝。按窗边距、阴影和表面法线烘焙柔光。
function illuminate(ctx,mesh){
  const T=ctx.THREE,{position:p,normal:n,color:c,nightLamps:e}=mesh.geometry.attributes;
  const a=new T.Color(),b=new T.Color();
  for(let i=0;i<p.count;i++){
    const u=p.getX(i),v=p.getY(i),z=p.getZ(i),stripe=Math.sin(z*1.27+v*.77);
    const day=.786+.204*n.getY(i)-.133*n.getX(i)+.076*n.getZ(i)
      +.19*Math.max(0,1-u*.078)+.018*stripe;
    const ao=.87+.13*Math.min(1,Math.abs(v)*2.74);
    a.fromBufferAttribute(c,i).multiplyScalar(day*ao);
    b.fromBufferAttribute(e,i).multiplyScalar(.49);
    a.add(b);c.setXYZ(i,a.r,a.g,a.b);
  }
  mesh.material.dispose();
  const mat=mesh.material=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,toneMapped:false});
  mat.customProgramCacheKey=()=> 'reading-ambient-v1';
  mat.onBeforeCompile=s=>{
    s.uniforms.uStudyNight=ctx.U.uNight;
    s.vertexShader='attribute vec3 nightLamps; varying vec3 vSkyPanel;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvSkyPanel=nightLamps;');
    s.fragmentShader='uniform float uStudyNight; varying vec3 vSkyPanel;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
      float skywell=smoothstep(.6,1.4,vSkyPanel.b-vSkyPanel.r);
      outgoingLight=mix(outgoingLight,outgoingLight*mix(vec3(.855,.777,.70),vec3(.025,.054,.143),skywell),uStudyNight);
      #include <opaque_fragment>`);
  };
}

function interior(ctx,g){
  const q=masonry(ctx,g,'厦大图书馆 · 采光井和双层阅览廊'),{box:b,beam,panel,pole,orb}=q;
  const atlas=prints(g,2,9),sign=atlas.plaque;
  const stone='#f3eee3',oat='#ead7b7',oak='#ce8b53',light='#fffeef',wood='#9e5c32',ledge='#935537',ink='#40505b',slate='#60777a',jade='#116e64';
  const books=['#316178','#e2ac58','#a95947','#8caaa1','#e2cfab','#638482','#9e4931','#333655'];
  const pi=Math.PI;
  b(8,-.099,12,16,.194,24,'#90a6a8');
  for(let i=0;i<16;i++)for(let j=0;j<24;j++){
    const amt=(i*11+j*17)%5;
    panel(i+.5,.001,j+.5,.997,.997,['#a8bfc0','#a4bcbd','#a5bcbf','#aabfc3','#a9c1c1'][amt],0,0,-pi/2);
  }
  b(8,H-.094,12,16,.178,24,stone,.12);
  b(8,H*.5,.04,16,H,.12,stone);
  b(15.94,H*.5,12,.15,H,24,'#e1d5c2');
  for(const a of [-1,1]){
    b(8+4.68*a,H*.5,23.937,6.62,H,.14,stone);
    b(8+1.34*a,1.415,23.832,.15,2.83,.23,ink);
    b(8+1.45*a,1.41,23.27,.085,2.82,1.13,'#749396');
    b(8+1.35*a,1.04,22.78,.072,.51,.046,ink);
  }
  b(8,5.22,23.91,3.24,4.82,.18,stone);
  b(8,2.825,23.731,3.7,.52,.18,ink);
  sign(8,2.815,23.629,3.25,.468,'出口  ↑  芙蓉湖','EXIT    /    FURONG LAKE',ink,light,pi);
  for(let i=0;i<60;i++)b(8,H-.194,.21+i*.399,15.79,.17,.055,'#f8f6ef',.27);
  for(let i=0;i<7;i++)for(const x of [2.13,5.8,9.2,13.37]){
    const z=1.67+i*3.42;
    b(x,H-.316,z,2.78,.074,.19,'#aaa89e');
    b(x,H-.366,z,2.68,.04,.148,light,1.82);
  }

  // 室内侧窗有实物窗框、内院树和对楼，斜看有视差。窗井不侵占可走的室外空间。
  b(-3.53,3.82,12,.08,7.88,24,'#87b1c5','#2089ff');
  for(let j=0;j<2;j++)b(-1.77,3.78,j?23.92:.075,3.56,7.75,.13,'#b9dbec','#249fff');
  b(-1.78,-.093,12,3.55,.18,24,'#8aaf76');
  b(-1.77,7.6,12,3.57,.126,24,'#bde4fa',.41);
  for(let j=0;j<9;j++){
    const z=1.41+j*2.71;
    b(-3.394,2.46,z,.14,5.15,2.67,j%2?'#e7c3ab':'#fbf1d5',.34);
    for(const y of [1.29,3.67]){
      b(-3.279,y,z,.15,1.78,1.67,'#6496af','#2294f8');
      b(-3.2,y,z,.053,1.81,.053,stone);
      b(-3.225,y-.88,z,.21,.115,1.94,stone);
    }
    b(-3.26,5.044,z,.48,.204,2.73,'#cb5e3e');
    if(j%2===0){
      pole(-1.73,1.6,z,.093,3.25,'#99765a');
      for(let k=0;k<11;k++)orb(-1.79+.59*Math.cos(k*1.13),2.29+1.1*Math.sin(k*2.12),z+1.32*Math.sin(k),.88,.61,.82,['#639b57','#3c7968','#a3c453'][k%3],.08);
    }
  }
  b(.06,.274,12,.14,.554,24,'#f5edda');
  b(.104,.56,12,.37,.117,24,stone);
  for(let j=0;j<=20;j++)b(.048,4.09,j*1.2,.147,7.18,.081,ink);
  for(let j=0;j<6;j++)b(.087,.55+j*1.37,12,.124,.088,23.99,ink);
  for(const z of [1.12,7.16,13.06,18.96,23.47])b(.186,3.81,z,.385,7.66,.55,stone);
  for(let i=0;i<12;i++){
    const x=.693+1.23*i;
    b(x,5.91,.138,1.187,2.33,.127,'#74a6b8','#1d9cff');
    for(const y of [4.78,5.85,6.98])b(x,y,.23,1.23,.075,.09,ink);
    b(x+.593,5.89,.208,.065,2.37,.09,ink);
  }

  function rail(x,z,u,v,y){
    beam([x,y+.13,z],[u,y+.13,v],.075,stone);
    beam([x,y+1.09,z],[u,y+1.09,v],.072,wood);
    b(x,y+.54,z,.047,1.084,.045,ink);
    const d=Math.hypot(u-x,v-z),count=Math.ceil(d/.18);
    for(let i=1;i<count;i++)b(x+(u-x)*i/count,y+.58,z+(v-z)*i/count,.016,.941,.017,'#829a9c');
  }
  function stack(width,r,idx){
    b(.315,r/2,0,.49,r,width,ledge);
    b(.062,r/2,0,.044,r,width,'#864323');
    const shelves=Math.round(r/.42),dh=r/shelves;
    for(let i=0;i<shelves;i++){
      const y=i*dh;
      b(-.122,y+.023,0,.412,.046,width+.01,oak);
      if((i+3*idx)%5===3)continue;
      const count=Math.min(11,3+((i*7+idx*11)%10)),step=(width-.14)/12;
      for(let j=0;j<count;j++){
        let h=dh*(.54+.054*((j*3+i+idx*5)%5)),z=(j+.5)*step-width/2+.079;
        b(-.084,y+.05+h/2,z,.254,h,step*.926,books[(j*3+i*2+idx)%8]);
        b(-.216,y+.1,z,.012,.031,step*.81,'#ffedc5');
      }
    }
    b(-.108,r-.011,0,.46,.068,width+.04,oak);
    b(-.124,r*.5,width*.495,.432,r,.05,oak);
  }
  b(8,L-.155,bridge/2,16,.31,bridge,stone);
  b(8,L-.225,bridge,16,.14,.13,light,.31);
  b(8,L-.117,bridge+.069,16,.051,.034,'#d5aa6e');
  for(let j=0;j<9;j++)rail(.19+j*1.19,bridge-.03,.19+(j+1)*1.19,bridge-.03,L);
  sign(4.67,L-.177,bridge+.089,3.29,.345,'厦门大学图书馆','XIAMEN UNIVERSITY LIBRARY',jade,light,0);
  // 叠层书架沿曲线折成相接的独立书格，上层挑廊的边缘跟着书脊变化。
  const slices=20;
  for(let i=0;i<slices;i++){
    const z=bridge+(20.64-bridge)*i/slices,v=bridge+(20.64-bridge)*(i+1)/slices;
    const x=rim(z),u=rim(v),k=Math.hypot(x-u,z-v),a=Math.atan2(u-x,v-z);
    q.at((x+u)*.5,0,(z+v)*.5,a);
    stack(k+.017,3.47,i);
    b(0,3.54,0,.661,.182,k+.084,oak);
    b(0,L-.147,0,.73,.29,k+.074,stone);
    b(-.374,L-.26,0,.046,.068,k+.072,'#ffdb94',.97);
    q.at();
    const right=stairsX-.006,l=Math.min(x,u)+.177;
    b((right+l)*.5,L-.127,(z+v)*.5,right-l,.25,v-z+.011,stone);
    rail(x,z,u,v,L);
    if(i%4===1)sign((x+u)*.5-.358*Math.cos(a),2.16,(z+v)*.5+.36*Math.sin(a),.64,.196,
      ['文 学','海 洋','建 筑','嘉 庚','闽 南'][i>>2],'',wood,light,a-pi/2);
  }
  rail(rim(20.64),20.64,stairsX,20.64,L);
  b((16+stairsX)/2,L-.15,(bridge+end)/2,16-stairsX,.30,end-bridge,stone);
  b(13.45,L-1.984,12.19,.22,3.79,16.72,'#eee6da');
  b(12.385,1.877,20.57,2.13,3.754,.152,stone);
  b(14.77,1.85,3.83,2.43,3.714,.13,stone);
  b(11.905,1.85,3.81,3.38,3.71,.12,stone);
  b(10.31,1.81,2.2,.115,3.616,3.49,oat);
  for(let j=0;j<9;j++){
    q.at(15.59,L,1.22+j*1.29,0);
    stack(1.28,2.26,j);
  }
  q.at();
  for(const z of columns){
    const x=z<bridge?9.97:rim(z)+.629;
    b(x,3.818,z,.548,H,.55,stone);
    b(x,.11,z,.59,.21,.589,slate);
    b(x,L+.092,z,.587,.182,.59,slate);
  }
  // 直梯有留空，不在楼梯上方盖一整面夹层。
  const sw=2.32,sx=14.728;
  for(let i=0;i<n;i++){
    const z=start-(i+.5)*(start-end)/n,h=(i+1)*L/n;
    b(sx,h/2,z,sw,h,(start-end)/n+.006,i%2?'#d7c0a8':'#ddc8b1');
    b(sx,h-.014,z+.128,sw,.032,.054,'#8b6846');
    b(sx-1.16,h+.481,z,.034,.987,.041,ink);
  }
  for(const a of [-1,1])beam([sx+a*1.16,1.06,start-.05],[sx+a*1.16,L+1,end+.036],.077,wood);
  rail(stairsX-.031,end,stairsX-.031,start-.58,L);
  sign(15.826,5.39,13.88,2.12,.62,'二层阅览廊','READING GALLERY  2F',jade,stone,-pi/2);
  // 楼梯墙面的连续木扶手、壁灯和校园寄语。
  for(let i=0;i<4;i++){
    const s=(i+.5)/4,h=L*s,z=start-(start-end)*s;
    b(15.812,h+1.4,z,.078,.313,.245,wood);
    b(15.767,h+1.42,z,.041,.223,.171,'#fff4c6',.87);
    b(13.599,h+1.29,z,.064,.79,1.15,oak);
    b(13.641,h+1.29,z,.039,.743,1.09,'#ffffeb');
    sign(13.679,h+1.32,z,.961,.395,['厦门大学','自强不息','止于至善','群贤毕至'][i],'',stone,jade,pi/2);
  }
  sign(12.18,2.21,20.67,1.97,.604,'阅览廊   ↗','READING GALLERY  2F',jade,stone,0);

  const readers=[];
  function desk(cx,cy,cz,seats,group){
    let width=seats*1.29;
    q.at(cx,cy,cz,0);
    b(0,.764,0,width,.078,1.14,'#de9a5b');
    b(0,.632,0,width-.112,.177,.754,'#966446');
    b(0,.011,0,width+.104,.015,1.89,cy?'#c9c3af':'#91a9ac');
    for(let i=0;i<=seats;i++){
      const x=-width/2+Math.max(.056,Math.min(width-.056,i*1.29));
      for(const s of [-1,1])b(x,.36,s*.452,.055,.699,.055,slate);
      b(x,1.029,0,.058,.508,.072,'#f9f6ef');
    }
    b(0,.965,0,width-.124,.276,.048,'#89a5a6');
    b(0,1.29,0,width+.07,.058,.097,'#eae6d9');
    b(0,1.251,0,width,.029,.075,light,1.1);
    for(let i=0;i<seats;i++)for(const sd of [-1,1]){
      const x=(i+.5)*1.29-width/2,z=.842*sd;
      const idx=(group*13+i+sd+12)%11;
      const seated=idx===1||idx===5||idx===8;
      b(x,.457,z,.52,.072,.471,'#a2764c');
      b(x,.514,z,.49,.059,.448,idx%3?'#748c88':'#8f9da0');
      b(x,.834,z+sd*.238,.488,.32,.059,'#c68b54',0,0,sd*.096);
      b(x,.82,z+sd*.242,.452,.248,.084,'#85948b',0,0,sd*.096);
      for(const l of [-1,1]){
        for(const a of [-1,1])b(x+l*.214,.22,z+a*.178,.045,.45,.05,wood);
        beam([x+l*.217,.43,z+sd*.184],[x+l*.217,.981,z+sd*.252],.047,wood);
      }
      if(seated)readers.push({x:cx+x,y:cy+.071,z:cz+z,ry:sd===1?pi:0,s:.97,v:[1,4,6,2,9][(group+i+(sd<0?2:0))%5]});
      if(idx%4===0&&!seated)continue;
      const u=sd*.321;
      if(idx===1||idx===2||idx===8){
        b(x,.819,u,.407,.027,.277,'#9db0ad');
        b(x,.833,u,.371,.006,.185,ink);
        b(x,.957,u-sd*.128,.403,.256,.023,ink,0,0,-sd*.18);
        b(x,.96,u-sd*.115,.372,.212,.012,'#acd5da',.244,0,-sd*.18);
      }else{
        b(x,.822,u,.436,.026,.311,books[idx%8]);
        for(const f of [-1,1]){
          b(x+f*.105,.845,u,.199,.036,.292,'#ffeecb');
          for(let l=-3;l<4;l++)b(x+f*.105,.864,u+l*.032,.147,.003,.006,l===-3?wood:'#aa9c80');
        }
      }
      pole(x+.397,.911,u,.048,.215,books[(i+group)%8]);
      pole(x+.397,1.023,u,.05,.019,stone);
    }
    q.at();
  }
  for(const [i,z] of tables.entries())desk(3.98,0,z,4,i);
  desk(7.94,L,1.757,3,7);
  for(let i=0;i<7;i++){
    q.at(1.123+i*1.37,0,.361,pi/2);
    stack(1.375,2.58,i);
  }
  q.at();
  sign(4.34,2.912,.609,4.44,.516,'南洋文献   ·   闽台研究','SPECIAL COLLECTIONS',jade,stone,0);
  // 自助借还台和花盆。留出自习主通道以及楼梯落脚区。
  b(11.39,.469,23.171,2.87,.934,1.01,oak);
  b(11.39,.953,23.171,3.03,.104,1.093,light);
  for(let i=0;i<17;i++)b(10.08+i*.162,.473,22.656,.049,.892,.059,wood);
  for(const x of [10.7,12.02]){
    b(x,1.081,23.221,.078,.255,.072,ink);b(x,1.344,23.221,.603,.391,.081,ink);
    b(x,1.344,23.176,.558,.35,.01,jade);
    sign(x,1.342,23.164,.535,.231,'馆藏查询','LIBRARY',jade,stone,pi);
  }
  b(11.44,2.23,23.827,3.875,.751,.032,oak);
  sign(11.44,2.23,23.8,3.8,.68,'自助服务  ·  馆藏查询','CATALOGUE',jade,light,pi);
  for(const [x,z] of [[.832,23.06],[15.091,23.126]]){
    pole(x,.324,z,.26,.647,'#ddd3be',0,12,.361);
    for(let i=0;i<12;i++){
      const u=x+Math.sin(i*1.37)*.327,v=z+Math.cos(i*1.37)*.293,t=1.1+((i*23)%24)*.026;
      beam([x,.58,z],[u,t,v],.025,slate);
      orb(u,t,v,.111,.304,.175,i%3?'#51834d':'#8baf5e',0,0,i,0,.48);
    }
  }
  illuminate(ctx,q.finish({receive:false}));
  atlas.finish();
  makeFolk(ctx.THREE).crowd(g,readers,'sit');
}
