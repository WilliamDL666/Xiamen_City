// 观光布局为 2+2，机身、门槛、舷窗和廊桥使用原坐标。
// 只保留旧金属件中的前后隔间，座椅和行李架附件另作合批。
import {flightService} from './finish_flight.js?v=1012';
import {crafted} from './finish_carve.js?v=1012';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {fitout,bounce} from './arcade_kit.js?v=1012';
export function regional(T,cabin,L){
  cabin.traverse(o=>{
    if(!o.isMesh)return;
    const name=o.material.name;
    if(name==='cab_seat'||name==='cab_headrest')o.visible=false;
    if(name==='cab_frame'){
      const g=o.geometry,idx=g.index?.array,ids=[],p=g.attributes.position;
      for(let i=0;i<(idx?.length||p.count);i+=3){
        const j=idx?idx[i]:i;
        if(p.getZ(j)>16||p.getZ(j)<-3.92)ids.push(j,idx?idx[i+1]:i+1,idx?idx[i+2]:i+2);
      }
      g.setIndex(ids);
    }
    if(name==='cab_carpet')o.material.color.set('#3b526c');
  });
  const q=fitout(T,cabin,'海峡观光舱'),{box:b,tube:t,sign}=q;
  const deep='#214163',blue='#386996',aqua='#408890',trim='#dfa46a',seat='#246397',white='#fff1dc',metal='#bacada';
  // 曲面靠枕、坐垫、两侧支撑共用几何，避免为每张座椅单独绘制。
  function rounded(w,h,d,r,c,make){
    const list=[];
    for(let j=0;j<L.ROWS;j++)for(const x of L.X)make((y,z,a=0,dx=0)=>list.push([x+dx,L.FL+y,-L.ROW1-j*L.PITCH+z,a]),x,j);
    const mat=new T.MeshStandardMaterial({color:c,roughness:.82});mat.userData.noToy=true;bounce(mat,.69);
    const mesh=new T.InstancedMesh(new RoundedBoxGeometry(w,h,d,2,r),mat,list.length);
    const m=new T.Matrix4();
    list.forEach(([x,y,z,a],i)=>mesh.setMatrixAt(i,m.makeRotationX(a).setPosition(x,y,z)));
    q.root.add(mesh);
  }
  rounded(.55,.143,.55,.06,blue,add=>add(.36,.021));
  rounded(.56,.85,.162,.076,deep,add=>add(.765,-.27,-.109));
  rounded(.46,.55,.112,.05,seat,add=>add(.745,-.2,-.11));
  rounded(.49,.24,.16,.078,aqua,add=>add(1.143,-.275,-.11));
  rounded(.32,.205,.022,.009,white,add=>add(1.153,-.19,-.11));
  rounded(.075,.059,.49,.028,metal,add=>{for(const s of [-1,1])add(.64,0,0,s*.276);});
  for(let j=0;j<L.ROWS;j++){
    const z=-L.ROW1-j*L.PITCH;
    for(const x of L.X){
      const a=L.FL;
      b(x,a,z,.33,.31,.35,deep);
      b(x,a+.44,z-.335,.37,.112,.058,'#3b719b');
      b(x,a+.501,z-.345,.22,.12,.016,j%3?trim:white);
      b(x,a+.63,z-.398,.46,.32,.045,metal);
      b(x,a+.654,z-.43,.43,.269,.018,'#d4e2e5');
      b(x,a+.892,z-.449,.091,.042,.017,deep);
      if(!crafted){b(x,a+1.044,z-.414,.315,.18,.024,white);
      sign(x,a+1.067,z-.432,.294,.121,'鹭岛  ✈',deep,white,Math.PI);}
      for(const s of [-1,1])b(x+s*.264,a+.29,z-.047,.032,.32,.057,deep);
    }
    for(const s of [-1,1]){
      const x=s*.86;
      b(x,4.54,z,.32,.043,.69,'#f5f8f4');
      for(const dz of [-.21,.21]){
        t(x,4.517,z+dz,.063,.034,'#81919f',9);t(x,4.512,z+dz,.042,.015,'#fff6ce',9);
      }
      b(s*.74,4.73,z,.093,.22,.29,deep);
      sign(s*.689,4.743,z,.246,.19,String(j+1),deep,white,-s*Math.PI/2);
      b(s*1.18,4.99,z,.4,.061,.031,metal);
    }
  }
  for(const s of [-1,1]){
    b(s*.347,2.806,5.67,.036,.006,19.85,trim);
    b(s*.322,2.807,5.67,.011,.006,19.85,white);
    b(s*.41,5.043,5.7,.046,.044,19.78,'#ffedca');
    for(let j=0;j<3;j++){
      b(s*1.12,3.08+j*.49,17.275,.68,.39,.045,metal);
      b(s*1.12,3.3+j*.49,17.24,.19,.04,.024,deep);
    }
    b(s*1.14,3.79,-4.045,.52,.49,.07,deep);
    sign(s*1.14,3.83,-3.999,.47,.39,'洗手间',deep,white);
  }
  b(0,4.64,17.2,1.84,.36,.08,deep);sign(0,4.67,17.15,1.73,.28,'欢迎乘坐鹭岛观光航班',deep,white,Math.PI);
  for(let i=-5;i<=5;i++)for(let j=0;j<64;j++)b(i*.05,2.807,-4+j*.31,.023,.004,.041,(i+j)%2?'#6c889b':'#456784',.48);
  q.flush();
  flightService(cabin,L);
}
