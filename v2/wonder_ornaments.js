import {PI,TAU,sin,cos,gold,pearl,ice,range,hash,loop,arc} from './wonder_kit.js?v=1012';
import {gilt,light,leaf,badge,lamp,lotus,clouds,festoon,shell,petals,planter,lamppost,spinner} from './wonder_trim.js?v=1012';
import {clock,moon,rabbit} from './wonder_landmarks.js?v=1012';
import {bunch,skyFish} from './wonder_sky.js?v=1012';

export function balloonStand(kit,x,y,z,a=0,s=1,i=0){
  const {p}=kit,v=i%2;
  kit.stamp('心愿彩球 '+v,b=>bunch(b,p,v),x,y,z,a,s,(o,t)=>{
    o.rotation.z=.043*sin(.91*t+x);o.rotation.x=.039*cos(.73*t+z)
  })
}
export function pinwheel(kit,x,y,z,r,a=0,v=0){
  kit.stamp('海风小风车 '+v,b=>spinner(b,kit.p,v?8:6),x,y,z,a,r,(o,t)=>{
    const gust=Math.max(0,Math.min(1,((kit.windUntil||0)-t)/6.27));
    o.rotation.z=t*(v?.97:-.86)+x+z+.081*sin(t*1.31+x)-4*PI*gust*gust*(3-2*gust)
  })
}
export function pot(kit,x,y,z,r,style=0,a=0){
  kit.stamp('蔷薇花钵 '+style,b=>planter(b,kit.p,kit.n,style),x,y,z,a,r)
}
export function streetLamp(kit,x,y,z,a,r=1,i=0){
  kit.stamp('双枝花灯 '+i,b=>lamppost(b,kit.p,kit.n,i),x,y,z,a,r)
}
function wings(b,p){
  for(let s of [-1,1]){
    for(let j=0;j<3;j++){
      const x=1.1*s,y=.251-j*.326;
      b.relief(x,y,0,[[0,0],[.78*s,.38],[s*(2.1-j*.4),1.17-j*.217],
        [s*(1.76-j*.32),.54-j*.21],[.51*s,-.07],[0,-.16]],.22,j===1?p[2]:pearl,.52,gold)
    }
    b.path([[1.1*s,.351,.12],[2.11*s,.866,.121],[3.2*s,1.451,.12]],.058,gold,6,.6)
  }
}
export function gateFinery(b,p,n){
  // 正面装饰避开横匾和角色通过的中央净空。
  b.box(0,5.54,.74,17.62,.131,.432,gilt);
  for(const s of [-1,1]){
    const x=s*9.26;
    b.tube(x,.31,0,.715,.413,p[1],12);
    b.tube(x,.705,0,.746,.147,gold,12,1,.46);
    for(let i=0;i<11;i++)b.ball(x-s*i*.763,5.595,1.367,.076,light,6,1.11);
    b.path([[x,1,1.17],[x,3.62,1.17],[x-s*1.12,4.946,1.17],[s*6.39,5.58,1.17]],.133,gold,7,.43);
    b.path([[x+s*.27,1,1.2],[x+s*.27,3.7,1.2],[x-s*1.16,5.173,1.2],[s*6.53,5.651,1.2]],.049,pearl,6,.82);
    for(let j=0;j<3;j++){
      const u=x+s*(j+.5)*4.6;
      festoon(b,u,4.33,1.74,4.58,.427,gold,9);
      if(n===1)lamp(b,u,3.4,1.56,.453);
      else badge(b,u,4.367,1.92,.426,p[0],j%2?4:5)
    }
    if(n===1){
      b.at(x,10.812,0,0,1.91,()=>lotus(b,p[3],false));
      clouds(b,x,8.25,2.01,1.651);
      festoon(b,s*5.881,8.32,2.774,6.779,.636,gold,14);
    }else{
      b.at(x,4.371,1.361,0,.653,()=>petals(b,0,0,0,1,p[0]));
      b.at(x,4.371,1.539,0,.404,()=>badge(b,0,0,0,1,gold));
      b.at(x,6.323,1.443,0,.916,()=>badge(b,0,0,0,1,gold,4));
      if(n===0){
        for(let i=0;i<12;i++){
          const a=i*PI/6;
          b.path([[x+2.432*sin(a),11.41,2.432*cos(a)],[x+.213*sin(a),16.638,.213*cos(a)]],.052,pearl,5,.43);
          b.ball(x+2.43*sin(a),11.41,2.43*cos(a),.146,light,6,1.22)
        }
        b.path(loop(x,11.143,0,2.511),.112,gold,6,.63);
        b.path(loop(x,6.83,0,2.35),.067,gold,6,.56);
        b.glow(x,10.92,2.52,3.563,gold,.49);
      }else{
        b.at(x,8.28,2.406,0,1.52,()=>shell(b,p));
        b.path(loop(x,11.79,0,2.55),.124,pearl,6,.78)
      }
    }
  }
  if(n===0){
    for(const s of [-1,1]){
      festoon(b,4.77*s,8.141,1.619,5.633,.783,gold,13);
      for(let j=0;j<3;j++)b.ball((3.221+j*1.56)*s,7.88,.65,.221,p[j+1],8,.49)
    }
    b.at(0,9.846,1.16,0,1.926,()=>{wings(b,p);clock(b,p)});
    badge(b,0,12.515,1.254,1.033,gold,5);
  }else if(n===1){
    clouds(b,-.48,8.79,.98,3.443);b.at(0,11.528,1,0,2.959,()=>moon(b));
    b.at(.416,9.21,1.935,0,1.733,()=>rabbit(b));
    for(const s of [-1,1])b.at(s*4.764,7.763,.81,0,1.612,()=>lotus(b,p[3],false))
  }else{
    for(const s of [-1,1]){
      clouds(b,s*4.4,8.081,.85,2.114);
      b.path(range(12,i=>[s*(1.5+i*.57),8.635+1.3*sin(i*.46),1.71]),.109,ice,8,.616)
    }
    b.at(0,10.873,.842,0,1.746,()=>skyFish(b,false));
    for(let i=0;i<14;i++)b.ball(-6+i*.87,8.561+hash(i)*2.28,.65,.169+i%3*.084,i%2?ice:pearl,7,.73)
  }
}

// 检票台外包彩漆与徽章，脚下的星形拼砖在原围栏之间收口。
function queueTrim(b,p,n,v){
  const face=p[(v+1)%3],foil=p[3],shank='#293c68';
  for(const s of [-1,1]){
    const u=3.42*s;
    b.at(u,0,6.14,0,1,()=>{
      b.box(0,.135,0,.675,.146,1.018,gold,0,.31);
      b.box(0,.281,0,.653,.936,1.003,face);
      b.box(0,.456,.51,.549,.628,.046,pearl,0,.28);
      b.box(0,.509,.543,.476,.531,.045,shank,0,.16);
      badge(b,0,.78,.573,.219,n===1?foil:gold,v===1?4:5);
      b.box(0,1.203,0,.687,.065,1.03,pearl);
      b.box(0,1.349,-.023,.612,.049,.947,p[1]);
      for(const d of [-1,1]){
        b.box(d*.28,.298,.509,.031,.881,.03,gold,0,.44);
        b.box(d*.332,.491,0,.024,.438,.863,pearl);
        b.box(d*.347,.531,0,.011,.351,.782,p[1]);
        for(let j=-1;j<=1;j++)b.box(d*.355,.546,j*.263,.014,.285,.108,foil,0,.19)
      }
      b.tube(0,1.325,-.171,.058,.712,gold,8,1,.57);
      b.tube(0,1.688,-.171,.175,.118,pearl,8);
      b.orb(0,1.978,-.171,.199,.274,.197,n===1?p[0]:ice,9,1.05);
      b.glow(0,1.971,-.167,1.632,n===1?gold:ice,.83);
      b.tube(0,2.189,-.171,.105,.086,gold,7);
      b.ball(0,2.293,-.171,.063,light,6,1.04);
      b.box(0,1.409,.248,.457,.012,.061,gold,0,.76);
    });
    for(let j=0;j<8;j++){
      const z=1.237+j*.523;
      b.panel([[u,1.022,z],[u,1.022,z+.514],[u,.562,z+.25]],j%2?face:gold,1,.37);
      b.box(s*2.734,.125,z,.223,.007,.223,j%2?gold:p[1],PI*.25,.34)
    }
    for(let d of [-1,1])b.box(s*4.14+d*.252,.145,.317,.062,2.936,.071,gold,0,.437);
    for(let h of [.284,2.71])b.box(s*4.144,h,.213,.767,.099,.452,pearl,0,.19);
    b.box(s*4.14,.11,.026,.814,.191,.746,face);
    b.box(s*4.142,1.011,.291,.575,1.376,.067,p[1]);
    for(let j=0;j<5;j++){
      const x=s*(.44+.547*j);
      b.box(x,.108,6.569,.257,.013,.257,j%2?face:gold,PI*.25,.28);
    }
    b.path([[s*4.436,4.32,.141],[s*5.746,4.758,.092],[s*6.198,5.449,.034]],.09,gold,6,.29);
    badge(b,s*6.149,5.467,.032,.387,p[3],4);
    b.path([[s*4.105,3.88,.069],[s*5.111,4.041,.078],[s*5.62,4.784,.089]],.069,pearl,5,.49);
  }
  b.box(0,.126,6.996,6.173,.006,.076,p[1],0,.21);
  b.box(0,.124,7.158,6.173,.006,.079,gold,0,.42);
}
export function entryCaps(kit,sites){
  const {p,n}=kit;
  for(const d of sites){
    const {x,z,s,a,i,k}=d,arch=k==='rail'||k==='tower',v=(i%3);
    const center=(u,v)=>[x+(u*cos(a)+v*sin(a))*s,z+(v*cos(a)-u*sin(a))*s];
    const [X,Z]=center(0,17);
    kit.stamp('检票拱门 '+v+Number(arch),b=>{
      b.lod(67);
      if(!b.far)queueTrim(b,p,n,v);
      const H=arch?8.45:5.48;
      for(let side of [-1,1]){
        const u=4.24*side;
        b.tube(u,5.111,0,.291,.696,p[1],8);
        b.tube(u,5.418,0,.447,.38,p[1],8);
        if(n===1)lamp(b,u,6.226,0,.427);
        else badge(b,u,6.142,0,.524,p[v],4);
        for(const h of [1.052,2.381,4.612])b.ball(u,h,.457,.118,light,6,1.32);
        b.glow(u,4.616,.517,2.411,gold,.72);
        b.path([[side*3.425,1.243,1.067],[side*3.425,1.351,6.141]],.042,gold,5,.66);
        if(b.far)b.ball(side*3.42,1.84,6.04,.191,light,6,.96);
      }
      festoon(b,0,5.281,1.014,8.486,.455,gold,21);
      b.tube(0,H-.223,.364,.224,.647,gold,8,1,.56);
      const cap=arch?1:.867;
      b.at(0,H+.191,.38,0,cap,()=>{
        if(n===1)lotus(b,p[v===1?3:0],false);
        else if(n===2&&v===0)shell(b,p);
        else{
          badge(b,0,.57,0,.897,p[v],v===2?0:5);
          for(const s of [-1,1])b.path([[s*.76,.48,0],[s*1.34,.25,.06],[s*1.84,.573,.16]],.096,gold,6,.41)
        }
      })
    },X,0,Z,a,s);
    const [U,V]=center(4.237,17);
    if(n!==1&&i%3===0)balloonStand(kit,U,1.34*s,V,a,.85*s,i%2);
  }
}

// 花丛外沿留出拾级高度，经过时能看见两层花叶、矮篱和灯串。
export function borderFlowers(b,p,variant){
  b.lod(34);
  for(let j=0;j<9;j++){
    const x=(j-4)*.649,z=.24*cos(3.76*j),h=.43+hash(j+variant)*.367;
    if(b.far){
      b.orb(x,.374,z,.713,h,.814,j%2?leaf:'#38875a',7);
      b.ball(x,h+.353,z+.237,.291,[p[variant],pearl,p[3],gold][(j+variant)%4],6,.32);
      continue;
    }
    b.orb(x,.37,z,.648,h,.635,j%2?leaf:'#38875a',7);
    b.orb(x,.65,z+.56,.34,h*.451,.286,j%3?'#63ac53':'#49a27c',6);
    for(let i=0;i<3;i++)b.ball(x-.28+i*.281,h+.247+hash(i+2*j)*.171,z+.181+i%2*.141,.135+.09*hash(i+j),[p[variant],pearl,p[3],gold][(i+j)%4],6,.31);
    if(j%3===1)petals(b,x,.871,z+.624,.235,j===4?gold:p[0]);
  }
}
export function sunshade(b,p,n,k=0){
  b.lod(56);
  const [a,c,w]=p;
  // 童话花亭、琉璃灯阁和海边风帆篷共享底座。
  b.tube(0,0,0,3.57,.119,gilt,20);
  b.tube(0,.119,0,3.43,.083,pearl,20);
  b.tube(0,.206,0,3.04,.041,n===1?'#bb765b':'#e89983',20);
  for(let i=0;i<6;i++){
    const u=sin(PI*i/3),v=cos(PI*i/3),x=u*2.66,z=v*2.66;
    b.tube(x,.167,z,.127,3.995,c,8);b.tube(x,.167,z,.241,.74,pearl,8);
    b.tube(x,.857,z,.267,.146,gold,8,1,.51);
    b.ball(x,3.638,z,.278,light,8,1.23);b.glow(x,3.656,z,2.108,gold,1.12);
    if(i===0||i===3)continue;
    b.at(x*.74,.21,z*.74,i*PI/3,1,()=>{
      b.box(0,.42,0,1.79,.135,.611,pearl);
      b.box(0,.531,.291,1.78,.421,.086,a);
      for(const s of [-1,1])b.box(s*.714,0,0,.114,.448,.57,c);
    });
  }
  for(let i=0;i<24;i++){
    const A=TAU*i/24,U=A+TAU/24,cl=n===1?i%2?c:w:i%2?pearl:p[k?2:0];
    const pt=(a,r,h)=>[sin(a)*r,h+(n===1?.44*r/3.67*Math.cos(6*a)**2:0),cos(a)*r];
    b.panel([pt(A,3.75,4),pt(U,3.75,4),pt(U,2.04,4.64),pt(A,2.04,4.64)],cl,.97,.23);
    b.panel([pt(A,2.04,4.64),pt(U,2.04,4.64),pt(U,.43,5.92),pt(A,.43,5.92)],cl,1.11,.27);
    b.path([pt(A,3.79,4),pt(A,2.05,4.654),pt(A,.416,5.98)],.029,gold,5,.58);
    b.path([pt(A,3.789,4),pt(U,3.789,4)],.069,gold,6,.65);
    if(n===1&&i%3===0)lamp(b,...pt(A,3.619,3.42),.318);
    else{
      b.orb(...pt(A+.128,3.656,3.932),.521,.294,.517,cl,8,.25);
      b.ball(...pt(A+.128,3.744,3.633),.099,light,6,.97)
    }
  }
  b.turn(0,0,0,[[.46,5.746,c],[.46,5.99,gold],[.234,6.09,c],[0,6.38,gold]],12,1,.367);
  if(n===1)b.at(0,6.07,0,0,.829,()=>lotus(b,p[3],false));
  else{b.tube(0,6.138,0,.058,1.04,gold,6);badge(b,0,7.106,0,.616,gold)}
}

export function cottage(b,p,n,v){
  b.lod(65);
  // 小木屋的正反面均有门窗，林间小路只看见侧面时也保留烟囱、老虎窗和屋脊。
  const wall=n===1?'#f9e2bb':v?pearl:'#ffc696',hue=p[v?1:0],cap=n===1?p[1]:p[v?0:1];
  b.tube(0,0,0,4.36,.24,'#d69271',20,.85);
  b.box(0,.168,0,6.48,4.134,4.32,wall);b.box(0,.174,0,6.62,.39,4.51,hue);
  for(let s of [-1,1]){
    b.at(0,0,0,s<0?PI:0,1,()=>{
      b.relief(0,4.24,0,[[-3.21,0],[0,2.96],[3.21,0]],4.26,wall);
      for(let k of [-1,1]){
        b.box(k*3,.3,2.181,.201,3.91,.19,cap);
        b.box(k*1.881,1.43,2.189,1.217,1.83,.147,hue);
        b.box(k*1.881,1.56,2.278,1.034,1.548,.065,light,0,.92);
        b.box(k*1.881,1.56,2.351,.088,1.55,.067,cap);
        b.box(k*1.881,2.362,2.351,1,.089,.065,cap);
        b.box(k*1.881,1.207,2.314,1.442,.306,.572,hue);
        for(let u=-2;u<=2;u++)b.ball(k*1.881+.26*u,1.594,2.54,.173,u%2?gold:p[3],6,.34);
        b.glow(k*1.881,2.181,2.44,2.59,gold,.76)
      }
      b.box(0,.221,2.163,1.26,2.74,.146,cap);
      b.box(0,.41,2.253,1.01,2.439,.066,hue);
      b.box(0,1.789,2.309,.77,.771,.045,light,0,.78);
      b.ball(.329,1.34,2.392,.062,gold,8,.61);
      b.path(arc(0,4.731,2.273,.461,.46,0,TAU,14),.102,cap,6);
      b.orb(0,4.74,2.219,.397,.396,.167,light,9,.83);
      festoon(b,0,4.005,2.551,5.901,.483,gold,14)
    });
    for(let i=0;i<12;i++){
      const x=s*(3.56-i*.311),y=4+i*.281;
      b.box(x,y,0,.59,.37,5.49,i%3?cap:hue,0,.18);
      b.bar([x,y+.018,2.801],[x-s*.32,y+.304,2.801],.134,pearl,6,.43);
      b.bar([x,y+.018,-2.801],[x-s*.32,y+.304,-2.801],.134,pearl,6,.43);
    }
    b.box(3.288*s,1.55,0,.12,1.76,2.63,cap);
    for(let i=-1;i<=1;i++)b.box(3.371*s,1.691,.822*i,.09,1.48,.635,light,0,.91)
  }
  b.box(1.768,5.35,1.06,.88,2.056,.81,hue);
  b.box(1.768,7.241,1.06,1.104,.274,.962,cap);
  if(n===1){
    for(let i=-1;i<=1;i++)lamp(b,i*2.473,3.41,2.798,.339);
    b.box(0,7.12,0,.61,.4,5.883,gold);
  }else if(n===2)b.at(0,6.206,2.869,0,.77,()=>shell(b,p));
  else badge(b,0,6.736,2.806,.793,gold,v?0:5)
}
