// 海上地铁。窗洞跟随原列车的 16 扇塞拉门，运动和停车仍由 metro_ride 控制。
import * as T from 'three';
import {carve} from './finish_carve.js?v=1012';

const steel='#a3bbc9',navy='#1a334a',rubber='#283341',ice='#edf3ef',amber='#ffaf2d';
const quarter=Math.PI/2;

function leaf(k){
  // 高 1.95 米的半扇门，独立上横档和下裙板。玻璃前后都能看到对面。
  const box=(c,y,z,h,w,x=0,d=.044)=>k.box(c,x,y,z,d,h,w);
  box(ice,-.47,0,1.01,.65);
  box(ice,.882,0,.186,.65);
  for(const i of [-1,1]){
    box(ice,.412,i*.256,.754,.138);
    box(rubber,0,i*.316,1.95,.018,0,.054);
    box(steel,.412,i*.207,.806,.043,0,.055);
    box(navy,.412,i*.195,.784,.026,0,.06);
    // 下沿有防踢饰条，边缘收一条反光线。
    box(steel,-.888,0,.118,.609,i*.024,.006);
    box(navy,-.841,0,.008,.608,i*.028,.004);
    box(amber,-.063,0,.014,.608,i*.026,.004);
  }
  for(const y of [.026,.798]){
    box(steel,y,0,.046,.443,0,.055);
    box(navy,y,0,.03,.395,0,.061);
  }
  for(const a of [-1,1])for(const b of [-1,1]){
    box(navy,.412+b*.349,a*.178,.041,.021,0,.057);
  }
  box('#236b94',-.209,0,.161,.612,.026,.006);
  box('#15a8c1',-.308,0,.018,.612,.026,.006);
  box('#29648b',-.14,0,.098,.51,-.024,.006);
  k.sign(-.031,-.14,0,.488,.086,'请勿倚靠','KEEP CLEAR','#215073','#ffffff',-quarter);
  box(steel,.878,0,.036,.205,-.025,.006);
  box(navy,.878,0,.015,.169,-.03,.006);
}

function pocket(k,x,y,z,s=1){
  k.at(x,y,z,0,s,()=>{
    k.box('#dc7044',0,.158,0,.293,.306,.126,.023);
    k.box('#f4bb75',0,.164,.052,.245,.228,.062,.012);
    k.box('#fff0be',0,.219,.086,.196,.019,.01);
    for(const a of [-1,1]){
      const i=a*.042;
      k.line('#8c402e',[[-.073,.29,i],[-.068,.386,i],[-.046,.418,i],[.044,.418,i],[.068,.388,i],[.073,.29,i]],.008,5);
    }
    k.sign(0,.155,.086,.126,.065,'鹭 岛','XIAMEN','#f4bb75','#82402b');
    k.shade(0,.006,0,.36,.19,.31);
  });
}

function tube(k,x,y,z){
  k.disk('#205472',x,y+.102,z,.036,.199,10);
  k.disk('#8bced4',x,y+.083,z,.0363,.076,10);
  k.disk('#edf5e8',x,y+.201,z,.038,.022,10);
  k.disk('#bbc4ca',x,y+.185,z,.0367,.014,10);
}

function mobile(k,p){
  k.box('#1a2d47',p.x,p.y,p.z,.087,.144,.017,.005);
  k.box('#7dbabe',p.x,p.y,p.z+.007,.082,.14,.009,.004);
  k.box('#c8f1ed',p.x,p.y,p.z-.009,.077,.125,.004,0,0,.46);
  k.box('#385271',p.x-.021,p.y+.042,p.z+.013,.032,.041,.004);
  for(const y of [-.033,.004,.033])k.box(y<0?amber:'#238cbc',p.x,p.y+y,p.z-.012,.058,.015,.002);
}

function append(parts,kind,fn){
  const g=carve(new T.Group(),'跨海列车 · '+kind,fn);
  for(const o of g?.children||[])parts.push({kind,geo:o.geometry,mat:o.material});
}

export function carriage(parts,folk,passengers,doors){
  append(parts,'door',leaf);
  const windowMat=new T.MeshStandardMaterial({color:'#88c6d1',metalness:.05,roughness:.17,opacity:.13,transparent:true,depthWrite:false,side:T.DoubleSide});
  parts.push({kind:'door',geo:new T.PlaneGeometry(.382,.772).rotateY(quarter).translate(0,.412,0),mat:windowMat});

  const riders=[],items=[];
  const board=(x,z,i,a,sit)=>{
    const onPhone=i===8||i===2||i===5||i===9;
    let cell=null;
    const figure=folk.custom(i,sit,(r,s)=>{
      if(!r)return;
      if(onPhone){
        r.spine.rotation.x+=.062;
        r.head.rotation.set(.37,.115,-.035);
        r.arms[1].rotation.set(-.65,-.31,.019);
        r.elbows[1].rotation.set(-1.68,.04,-.16);
        cell=r.hands[1].localToWorld(new T.Vector3(-.024,-.064,-.024)).multiplyScalar(s);
      }else{
        r.head.rotation.set(.046+i%2*.1,i===14?.58:(i%3-1)*.35,i%3*.043);
        if(sit)r.knees[0].rotation.x+=.055;
      }
    });
    riders.push(figure.rotateY(a).translate(x,0,z));
    items.push({x,z,a,cell,i,sit});
  };
  for(const [sx,z,i] of passengers)board(1.048*sx,z,i,-sx*quarter,true);
  board(.58,-3.41,8,-.99,false);
  board(-.59,1.28,14,1.46,false);
  append(parts,'pax',k=>{
    for(const {x,z,a,cell,i,sit} of items){
      k.at(x,0,z,a,1,()=>{
        if(cell)mobile(k,cell);
        if(sit){
          for(const d of [-1,1])k.shade(d*.097,.008,.435,.191,.293,.26);
          if(i===5||i===9||i===2)pocket(k,i===9?.32:-.316,.464,.023,.86);
          if(i===3||i===4)tube(k,-.319,.462,.019);
        }else k.shade(0,.007,0,.515,.287,.26);
      });
    }
  });
  append(parts,'hi',k=>{
    for(const sx of [-1,1]){
      // 每扇门旁的小扶把、对讲按钮、门状态指示灯和凸起式地面警示。
      for(const z of doors){
        k.at(sx*1.256,0,z,-sx*quarter,1,()=>{
          k.box('#192f4b',0,1.951,0,.585,.027,.052);
          for(let i=0;i<3;i++)k.box(amber,(i-1)*.147,1.952,.027,.112,.014,.007,0,0,.72);
          for(const s of [-1,1]){
            k.line(steel,[[s*.735,.921,0],[s*.735,.961,.056],[s*.735,1.222,.056],[s*.735,1.274,0]],.014,7);
            k.box(amber,s*.735,.963,.054,.03,.044,.029);
            k.box(steel,s*.704,1.554,.007,.151,.147,.032);
            k.box(navy,s*.704,1.566,.025,.117,.088,.014);
            for(const y of [1.54,1.56,1.58])k.box('#cad4d2',s*.704,y,.034,.074,.006,.007);
            k.box('#e75537',s*.704,1.494,.027,.063,.019,.016);
          }
          k.box('#fdc641',0,.005,.279,1.23,.008,.056);
          k.sign(0,.010,.279,.674,.051,'小 心 站 台 空 隙','','#fdc641','#553507',0,true);
        });
      }
      for(const z of [-8.83,8.83]){
        k.at(sx*1.05,0,z,-sx*quarter,1,()=>{
          k.box('#f5a45a',0,.463,0,1.21,.013,.293,.005);
          k.box('#ffe1af',0,.472,0,1.16,.008,.269);
          k.box('#ee9153',0,.768,-.146,1.21,.285,.032,.012);
          k.sign(0,.76,-.128,.504,.112,'爱 心 专 座','PRIORITY SEAT','#f29b51','#633727');
        });
      }
    }
  });
  return riders;
}
