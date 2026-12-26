// 雪晶峰贴着攀岩馆的侧墙搭建。抓点、绳索和屏幕中间的路线提示全部沿用原位置。
import {sin,cos,PI,TAU,hash,navy,gold,mint,ice,pearl} from './wonder_kit.js?v=1012';
import {light,badge,clouds,festoon} from './wonder_trim.js?v=1012';

function peak(b,x,z,r,H,side,variant){
  const high=(i,h)=>h*(1+.029*cos(i*7.47));
  const verts=(i,d,h,Y=.241)=>{
    const a=i*PI/5,radius=r*d*(1+.114*sin(3*a));
    return [x+sin(a)*radius+.571*side*h,high(i,h)*H+Y,z+cos(a)*radius*.874]
  };
  const colors=['#2c6aab','#3b8db3','#4b81a6','#70b1cb'];
  for(let j=0;j<10;j++){
    const lo=i=>verts(i,1.16,0,0),mid=i=>verts(i,.966,.318),ridge=i=>verts(i,.47,.67+.107*(i%2));
    const snow=i=>verts(i,.26,.856+.022*sin(i)),top=[x+.561*side,H,z];
    const u=j+1,C=colors[(j+variant)%4];
    b.panel([lo(j),lo(u),mid(u),mid(j)],C,.721);
    b.panel([mid(j),mid(u),ridge(j)],C,.918);
    b.panel([mid(u),ridge(u),ridge(j)],colors[(j+variant+1)%4]);
    b.panel([ridge(j),ridge(u),snow(u),snow(j)],j%2?ice:'#afddff',.89+.09*cos(j),.27);
    b.panel([snow(j),snow(u),top],j%2?'#e4ffff':pearl,1,.57);
  }
}
function iceCluster(b,s){
  b.lod(53);
  for(let j=0;j<8;j++){
    const a=j*2.365,r=j===0?0:1.323,u=sin(a),v=cos(a)*.88;
    const h=j===0?3.391:1.324+hash(j*2.33)*1.561;
    const c=j%2?'#619eee':'#35c9d9';
    b.turn(u*r,0,v*r,[
      [.411,.021,navy],[.464,.226,c],[.352,h*.78,c,1.16,u*.339,v*.48],
      [.301,h*.82,ice,1,u*.37,v*.51],[0,h,'#ecfcff',1,u*.692,v*.63]
    ],5,1,.44);
    if(j===0)b.glow(0,h*.913,0,4.74,ice,.81)
  }
  badge(b,-.396*s,2.51,1.611,.27,ice,4)
}
function snowFir(b){
  b.lod(51);
  b.tube(0,0,0,.188,1.467,'#824845',8);
  for(let j=0;j<3;j++){
    const y=j*.838+.831,r=1.428-.257*j;
    b.turn(0,y,0,[[0,0,navy],[r,0,'#17645e'],[r*.81,.277,'#1c9072'],
      [r*.832,.311,ice],[r*.54,.68,'#acedd9'],[0,1.899,'#6bdcb7']],9,1,.146);
    for(let i=0;i<7;i++)b.ball(sin(i*TAU/7)*r,y+.087,cos(i*TAU/7)*r,.091,i%2?gold:ice,6,1.17)
  }
  badge(b,0,4.493,0,.317,gold)
}

export function summit(kit,block,pads){
  const {p,draw,stamp}=kit;
  draw('攀云崖 · 雪岭晨星',b=>{
    for(const s of [-1,1]){
      for(const [d,z,r,h] of [[8.77,-22.7,2.793,12.47],[12.198,-22.433,2.376,8.213],[8.347,-19.766,1.604,6.311]]){
        if(s<0&&d>11)continue;
        const x=56+s*d+(s<0?1.022:0);
        const R=s<0?r*.79:r;
        peak(b,x,z,R,h,s,s+1);
        block(x,z,R*1.912,R*1.693,h*.817)
      }
      const x=56+s*8.46+(s<0?1.022:0);
      b.tube(x,8.912,-22.714,.066,5.263,navy,6);
      b.panel([[x,14.107,-22.71],[x+1.532*s,13.583,-22.336],[x,12.879,-22.71]],p[0],1,.324);
      badge(b,x,14.226,-22.71,.477,gold);
      clouds(b,56+s*7.683,11.089,-19.514,1.782);
      for(let j=0;j<5;j++){
        const y=2.361+j*2.611,x=56+s*5.771;
        badge(b,x,y,-17.927,.39,j%2?gold:ice,4);
      }
      // 背墙的金边长旗从屋檐落下，双面都留有图案。
      for(let j=0;j<3;j++){
        const x=56+s*(1.13+2.244*j);
        const h=3.682+.65*j;
        b.relief(x,14.838,-23.745,[[-.92,0],[.92,0],[.92,-h+.74],[0,-h],[-.92,-h+.74]],.111,j===1?p[0]:mint,.22);
        b.at(x,13.37,-23.898,PI,1,()=>badge(b,0,0,0,.66,gold));
      }
    }
    b.box(56,14.817,-23.99,13.927,.256,.281,gold,0,.72);
    for(let j=0;j<11;j++)b.box(49.577+j*1.283,15.38,-21,1.076,.57,4.896,p[1]);
    // 保护垫上的织边和几何雪花，正面不画在抓点上。
    for(let s of [-1,1]){
      b.box(56+s*6.637,.241,-12.969,.108,.007,9.761,ice,0,.37);
      for(let j=0;j<6;j++)b.box(56+s*5.93,.241,-9.02-j*1.549,.592,.008,.592,p[j%2?2:1],PI*.25,.141)
    }
  });
  for(let s of [-1,1]){
    for(const [dx,z,h] of [[12.24,-18.588,1.422],[8.69,-10.332,.94]]){
      if(s<0&&dx>11)continue;
      const x=56+s*dx;
      stamp('松枝霜花',snowFir,x,.011,z,.369*s,h);block(x,z,.726,.728,4*h)
    }
    const x=56+s*8.489;
    stamp('蓝水晶 '+s,b=>iceCluster(b,s),x,0,-15.284,.491*s,.922);
    block(x,-15.284,2.37,2.163,2.35);
  }
  roofGarden(kit,pads)
}

function roofGarden(kit,pads){
  const {p}=kit;
  kit.draw('飞檐快递 · 彩窗与邮局小门',b=>{
    b.lod(53);
    for(const [j,{x,z,r,h}] of pads.entries()){
      if(j<2)continue;
      b.box(x,.082,z-r-.04,r*1.949,.129,.123,navy);
      const H=Math.min(h-.241,2.168);
      // 背面是小邮局的拱门，正面保留台号，跳跃面保留箭头。
      b.at(x,0,z-r-.084,PI,1,()=>{
        b.box(0,.032,0,1.37,H,.089,pearl);
        b.box(0,.033,.064,1.161,H-.103,.081,p[1]);
        b.box(0,H*.512,.117,.92,H*.319,.036,light,0,.68);
        b.box(0,H*.496,.139,.081,H*.356,.041,navy);
        b.ball(.379,.61,.166,.063,gold,7);
        if(j>3){
          for(const s of [-1,1]){
            b.box(1.083*s,.689,.039,.54,.932,.079,pearl);
            b.box(1.083*s,.78,.102,.41,.751,.058,ice,0,.89);
            b.box(1.083*s,1.625,.053,.733,.127,.262,p[0])
          }
          badge(b,0,H+.331,0,.297,gold,4)
        }
        for(let v=1;v*1.656+H<h-.28;v++){
          for(let i=-1;i<=1;i++){
            const Y=H+.313+(v-1)*1.646;
            b.box(i*.874,Y,.044,.625,.964,.104,p[1]);
            b.box(i*.874,Y+.094,.112,.449,.799,.073,j%2?light:ice,0,.73);
            b.box(i*.874,Y+.413,.174,.48,.093,.097,pearl);
            b.box(i*.874,Y-.027,.122,.724,.119,.271,pearl)
          }
        }
      });
      if(j>3)for(const s of [-1,1]){
        b.box(x+s*(r+.079),.131,z,.181,.176,2*r+.007,pearl);
        b.at(x+s*(r+.091),0,z,s*PI*.5,1,()=>{
          const H=h*.4;
          for(let k=-1;k<=1;k++){
            b.box(k*.921,H,.031,.726,.44,.092,p[1]);
            b.box(k*.921,H+.079,.083,.593,.322,.046,gold,0,.63)
          }
          if(j>5)festoon(b,0,h-1.368,.071,r*1.647,.32,gold,9)
        });
      }
    }
  })
}

// 舷窗、彩绘浪尖、系缆柱及木栈板。主题延续到掩体内侧，不改变对战碰撞箱。
export function harborTrim(kit,walls){
  const {p,stamp}=kit;
  function cabin(b){
    b.lod(49);
    b.orb(0,0,0,.695,.695,.104,navy,14);
    b.orb(0,0,.059,.521,.521,.091,'#92efff',14,.5);
    b.path(Array.from({length:25},(_,j)=>[.623*sin(j*PI/12),.623*cos(j*PI/12),.097]),.081,gold,6,.52);
    for(let j=0;j<8;j++)b.ball(.625*sin(j*PI/4),.625*cos(j*PI/4),.171,.036,pearl,6,.51);
    b.bar([-.441,-.072,.157],[.44,.29,.171],.036,pearl,6,.69)
  }
  for(const a of [-1,1])for(const z of [-26,-19,-11,-3,5]){
    stamp('船坞舷窗',cabin,-62+a*22.43,1.764,z,-a*PI*.5,.909)
  }
  for(let i=0;i<8;i++)stamp('船坞舷窗',cabin,-82.681+i*5.909,1.762,-30.354,0,1);
  kit.draw('港口突围 · 帆影栈桥',b=>{
    b.lod(51);
    for(let i=0;i<36;i++){
      b.box(-62,.089,-30.349+i*1.158,45.076,.003,.033,'#aa7764');
      for(const s of [-1,1]){
        const x=-62+s*21.728;
        b.box(x,.089,-30.29+i*1.158,1.448,.004,1.063,(i%4<2)?pearl:p[2],0,.21)
      }
    }
    for(const w of walls)if(w.d>1&&w.w>1){
      for(const s of [-1,1]){
        b.at(w.x+s*(w.w*.5+.043),0,w.z,PI*.5*s,1,()=>{
          b.box(0,.356,0,w.d-.1,.112,.093,navy);
          b.box(0,1.978,0,w.d-.1,.127,.093,pearl);
          b.orb(0,1.212,0,.637,.626,.046,p[1],11,.27);
          b.bar([0,.98,.081],[0,1.717,.081],.034,gold,5,.62);
          b.panel([[.059,1.68,.081],[.443,1.038,.082],[.064,1.038,.081]],pearl,1,.61);
          b.panel([[-.059,1.553,.081],[-.441,1.039,.081],[-.059,1.039,.081]],p[0],1,.44);
          b.box(0,.929,.079,.939,.095,.074,pearl,0,.45)
        })
      }
    }
  })
}
