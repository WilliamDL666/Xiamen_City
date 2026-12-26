// 按座椅局部坐标握杆，车辆翻转时手、护腕和把手始终同步。
import {refreshed} from './park_tide.js?v=1012';
const {sin,cos,PI}=Math;
const ivory='#fff3ce',gold='#efa338',navy='#1a3657',red='#bd3839',jade='#248680';
export function grips(m,d,tram=false){
  if(!refreshed)return;
  const water=!tram&&['raft','slide'].includes(d.k);
  if(water&&d.i===5)return;
  const x=tram?.362:water?.586:.228,y=tram?-.478:water?.545:.88,z=tram?.603:water?.559:.917;
  const shirt=[navy,'#11756c','#2369ac'][d.park];
  for(const s of [-1,1]){
    const X=x*s;
    const start=(x+.26)*s;
    if(water)m.beam(s*.67,y,z,s*.48,y,z,.036,navy,8);
    m.beam(start,y-.54,z-.36,X+s*.052,y-.04,z-.12,.111,shirt,10);
    m.beam(X+s*.093,y-.146,z-.166,X+s*.059,y-.069,z-.127,.114,ivory,10);
    m.beam(X+s*.08,y-.112,z-.154,X+s*.065,y-.086,z-.135,.116,gold,10);
    m.beam(X+s*.056,y-.083,z-.127,X,y+.025,z-.012,.084,'#d98a55',9);
    m.oval(X,y+.035,z-.017,.111,.078,.098,'#f4b079',10);
    for(let j=0;j<4;j++){
      const a=X+s*(j-1.43)*.044;
      m.oval(a,y+.056,z+.039,.024,.044,.055,'#ffca91',8);
    }
    m.oval(X-s*.069,y-.006,z-.059,.041,.048,.092,'#ffc68c',8);
    if(!water&&!tram){
      m.box(.57*s,.794,1.17,.32,.024,.21,navy);
      for(let j=0;j<4;j++)m.box(.57*s+(j-1.5)*.062,.819,1.17,.039,.008,.134,j===3?red:gold);
    }
  }
}
export function catacomb(scene,make){
  if(!refreshed)return;
  const {box:b,tube:t,beam,oval:o}=scene;
  for(const s of [-1,1])for(let j=0;j<16;j++){
    const z=2-j*7.48;
    const p=6.68*s;
    b(p,2.1,z,.12,3.54,4.97,'#1d383c');b(p-.08*s,2.15,z,.11,3.39,4.76,'#3a6856');
    for(let i=-3;i<=3;i++){
      b(p-.145*s,2.4,z+i*.67,.14,2.91,.064,gold);
      b(s*(5+i*.18),7.54,z,.92,.19,.41,i%2?gold:'#314940');
    }
    for(let k=0;k<12;k++){
      const a=k*PI/6;
      o(p-.22*s,3.79+1.21*cos(a),z+1.21*sin(a),.134,.16,.16,gold,6);
    }
    b(0,7.81,z,14,.29,.53,'#162a2d');
    for(let i=0;i<12;i++)b(s*(.41+i*.47),7.63,z,.22,.23,.58,i%3?jade:gold);
    if(j%2)continue;
    const x=4.83*s;
    beam(x,5.91,z,x,7.84,z,.062,gold,6);
    scene.turn(x,4.77,z,[[.074,0,red],[.32,.22,gold],[.39,.71,'#ef7130'],[.32,1.19,ivory],[.48,1.22,gold],[.19,1.67,navy]],7);
  }
  // 陶俑方阵上方的旌旗随车掠过。桥段落下碎石，保留车辆净空。
  for(const s of [-1,1]){
    for(let j=0;j<7;j++){
      const z=-14-j*5.22,x=4.22*s;
      t(x,.1,z,.063,6.41,gold,6);
      b(x+.65*s,3.42,z,1.24,2.83,.062,red);
      b(x+.65*s,3.51,z+.044,1.15,.151,.041,gold);
      for(let r=-2;r<=2;r++)b(x+.65*s,4.42+.21*r,z+.044,.92-.28*Math.abs(r),.12,.04,gold);
      o(x,6.55,z,.14,.26,.14,gold,7);
    }
    make('栈桥 · 落石',a=>{
      for(let j=0;j<48;j++)a.oval(s*(3.8+2*sin(j)),3.6*cos(j*8),-52-j*.59,.13+j%3*.11,.24,.32,'#8e684a',6);
    },(r,t)=>{r.visible=t>.425&&t<.775;r.position.y=11-24*((t*11)%1)});
  }
}
