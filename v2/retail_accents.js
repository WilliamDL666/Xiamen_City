// Local retail fixtures. Dimensions are in metres, positive z points into the shop.
// Bake shade, trim and labels into one static indexed mesh per store.
import {crafted} from './finish_carve.js?v=1012';
const kits=new WeakMap();
function kit(T){
  if(!kits.has(T)){
    const mat=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,toneMapped:false});
    mat.userData.toy=mat.userData.noFinish=true;
    kits.set(T,{mat,unit:[new T.BoxGeometry(),new T.CylinderGeometry(.5,.5,1,8),new T.SphereGeometry(.5,8,5),new T.OctahedronGeometry(.5),new T.TorusGeometry(.41,.09,5,12),new T.CylinderGeometry(.5,.5,1,7,1,true),new T.CylinderGeometry(.18,.5,1,7,1,true)]});
  }
  return kits.get(T);
}
export function retailAccents(o){
  const {S,F,w,D,hw,BASE,y0,host}=o,k=S.kind,T=o.T||o.H.THREE;
  if(!['market','cvs','book','toy','beauty','jewel','jewelry','home'].includes(k)||new URLSearchParams(globalThis.location?.search).has('oldmallwear'))return null;
  const {mat,unit}=kit(T),pos=[],rgb=[],ix=[],col=new T.Color();
  function put(t,x,y,z,a,b,d,c){
    const g=unit[t],p=g.attributes.position.array,n=g.attributes.normal.array,base=pos.length/3;
    col.set(c);
    for(let i=0;i<p.length;i+=3){
      pos.push(x+p[i]*a,y+p[i+1]*b,z+p[i+2]*d);
      const l=.83+.18*n[i+1]-.09*n[i+2]+.08*n[i];
      rgb.push(col.r*l,col.g*l,col.b*l);
    }
    if(g.index)for(const j of g.index.array)ix.push(base+j);
    else for(let i=0;i<p.length/3;i++)ix.push(base+i);
  }
  const b=(...a)=>put(0,...a),round=(...a)=>put(2,...a),can=(x,y,z,d,h,c)=>put(1,x,y,z,d,h,d,c);
  const gold=0xe4b368,light=0xfff1cb,ink=0x203346,iv=0xfff7e9,colors=[0xe68f68,0x62bab0,0x8daee5,0xf2be49,0xb784a1,0xe55b66];
  function label(x,y,z){
    b(x,y,z,.155,.076,.012,iv);
    b(x-.046,y,z-.007,.04,.05,.004,0xce6649);
    b(x+.02,y+.01,z-.007,.069,.012,.004,ink);
    b(x+.012,y-.01,z-.007,.05,.006,.004,ink);
  }
  function edge(x,y,z,a){
    b(x,y-.056,z,a,.094,.026,ink);
    b(x,y-.026,z-.016,a,.018,.01,light);
    b(x,y-.091,z-.016,a,.009,.01,gold);
  }
  function bottle(x,y,z,c,perf=false){
    put(5,x,y+.08,z,.118,.16,.118,c);
    put(5,x,y+.078,z,.12,.061,.12,iv);
    b(x,y+.08,z-.061,.045,.012,.005,ink);
    put(6,x,y+.175,z,.118,.03,.118,c);
    put(5,x,y+.197,z,.046,.016,.046,perf?gold:c);
    can(x,y+.221,z,perf?.083:.062,.045,perf?ink:iv);
  }
  if(k==='market'||k==='cvs'){
    const cvs=k==='cvs',ole=S.id==='mx_ole',front=cvs?2.5:ole?3.8:3.3,len=cvs?3:ole?5.2:5.4;
    for(const x of cvs?[-1.35,1.35]:ole?[-5,-1.5,2]:[-8,-4.5,-1,2.5,6]){
      if(Math.abs(x)>hw-.6)continue;
      for(let j=0;j<(cvs?3:4);j++){
        const y=(cvs?.165:.2)+j*(cvs?.44:ole?.40:.42);
        for(const s of [-1,1]){
          const u=x+s*(cvs?.456:.519);
          if(!(crafted&&cvs)){b(u,y,front+len/2,.038,.053,len,ole?0x255645:ink);
          for(let i=0;i<5;i++)b(u+s*.023,y,front+len*(i+.5)/5,.014,.043,.144,i%3?iv:gold);}
        }
        b(x,y,front-.091,.87,.035,.235,ole?0x805938:iv);
        edge(x,y+.032,front-.21,.87);
        label(x-.22,y-.031,front-.239);
        for(let i=0;i<4;i++)bottle(x+(i-1.5)*.19,y+.018,front-.105,colors[(j+Math.floor(i/2)+Math.round(Math.abs(x)))%6]);
      }
    }
    // Scanner, customer display and checkout belt on the existing counters.
    const desks=cvs?[[-hw+1.1,1.6,1.05]]:ole?[[-6,1.8,1],[-6,3.6,1]]:[[-6,1.8,.95],[-2,1.8,.95],[2,1.8,.95]];
    for(const [x,z,y] of desks){
      edge(x,y,z-(cvs?.33:.355),cvs?1.49:1.79);
      if(cvs)continue;
      b(x+.31,y+.012,z,.87,.024,.566,ink);
      b(x+.31,y+.026,z,.801,.008,.495,0x425563);
      b(x+.035,y+.034,z,.162,.01,.447,0x9ebcc8);
      b(x+.035,y+.041,z,.01,.005,.414,0xe15b4e);
      const panel=x-(ole?.4:.5);
      b(panel,y+.18,z-.153,.35,.238,.012,ink);
      for(let i=0;i<3;i++)b(panel-.026,y+.238-i*.045,z-.162,.209-i*.038,.014,.01,0x9de1c0);
      bottle(x+.54,y+.031,z,0xe5ae5e);
    }
  }else if(k==='toy'){
    edge(0,.87,2.795,1.98);
    for(let i=0;i<7;i++){
      const x=(i-3)*.25,z=3.15,c=colors[i%6];
      if(!crafted||!F){b(x,.985,z-.101,.155,.185,.006,iv);
      round(x,1.009,z-.111,.133,.116,.018,c);
      b(x,.925,z-.106,.085,.012,.007,ink);}
      if(i%2)continue;
      label(x,.806,2.759);
      round(x,1.21,z,.187,.206,.155,c);
      round(x,1.34,z,.235,.21,.208,c);
      round(x,1.195,z-.057,.113,.121,.05,iv);
      for(const s of [-1,1]){
        round(x+s*.068,1.438,z,.068,i===2?.19:.096,.062,c);
        round(x+s*.044,1.348,z-.099,.021,.035,.02,ink);
        round(x+s*.056,1.132,z-.037,.071,.048,.086,iv);
      }
      round(x,1.313,z-.102,.048,.029,.033,gold);
    }
  }else if(k==='book'){
    const book=(x,y,z,c)=>{
      b(x,y+.157,z,.213,.314,.051,c);
      b(x,y+.158,z+.021,.21,.306,.026,iv);
      b(x-.092,y+.157,z-.027,.01,.31,.005,gold);
      b(x,y+.251,z-.027,.124,.019,.005,light);
      b(x,y+.217,z-.027,.077,.008,.005,iv);
      round(x+.012,y+.115,z-.028,.114,.114,.006,gold);
      b(x,y+.011,z-.029,.228,.021,.028,ink);
    };
    if(F){
      for(let j=0;j<6;j++){
        const y=.16+j*.44;
        b(0,y-.027,D-.542,hw*2-1.4,.033,.077,gold);
        for(let i=-2;i<=2;i++)book(i*(hw-.95)/2,y-.01,D-.55,colors[(j+i+6)%6]);
      }
    }else for(const [x,z] of [[-2.2,3.6],[2.2,3.6],[0,6]]){
      edge(x,.78,z-.506,2);
      for(let i=-2;i<=2;i++)book(x+i*.377,.78,z,colors[i+2]);
      label(x+.68,.718,z-.53);
    }
  }else if(k==='beauty'){
    for(const z of [3.6,6.4]){
      edge(0,.896,z-.508,3);
      for(const s of [-1,1]){
        const x=s*1.25;
        can(x,.935,z,.413,.03,ink);
        can(x,.958,z,.385,.016,gold);
        can(x,.977,z,.371,.023,iv);
        bottle(x,.99,z,s>0?0xe7acac:0x98cdce,true);
        label(x,.825,z-.539);
      }
      for(let i=0;i<6;i++){
        const x=(i-2.5)*.16;
        can(x,.977,z,.086,.114,ink);
        can(x,1.052,z,.057,.072,gold);
        can(x,1.107,z,.045,.056,[0xca524c,0xed886e,0x952c50][i%3]);
      }
    }
  }else if(k==='jewel'||k==='jewelry'){
    const simple=k==='jewel',rear=D-(simple?2.2:1.9),width=simple?4.4:4;
    edge(0,.91,rear-.356,width);
    for(let i=-2;i<=2;i++)label(i*.76,.848,rear-.388);
    for(const s of [-1,1]){
      const x=s*(simple?2.6:hw-1),z=simple?5:4.8,len=simple?3.4:5;
      b(x-s*.357,.854,z,.02,.066,len,ink);
      b(x-s*.37,.872,z,.009,.012,len,light);
      for(const d of [-1,1])b(x+d*.334,simple?1.179:1.233,z,.015,.014,len,gold);
      if(simple)for(let i=-3;i<=3;i++){
        const v=z+i*.435;
        b(x,.971,v,.416,.041,.308,ink);
        for(const j of [-1,1]){
          const u=x+j*.095;
          put(4,u,1.066,v,.157,.157,.157,i%2?gold:iv);
          put(3,u,1.142,v,.052,.049,.053,i%2?0xb1efeb:0xe89bb4);
        }
        label(x,1.015,v-.13);
      }
    }
  }else if(k==='home'){
    // Back wall display, clear of the living-room seating.
    for(let i=0;i<3;i++){
      const x=(i-1)*.72,z=D-.096;
      b(x,1.893,z,.638,.951,.041,0x78553e);
      b(x,1.893,z-.024,.59,.895,.012,iv);
      b(x,1.893,z-.033,.51,.809,.012,[0xa7bbab,0xf3cfac,0xa9bfca][i]);
      round(x+.066,2.053,z-.042,.25,.25,.01,light);
      round(x,1.739,z-.049,.441,.34,.012,0x4d7277);
      b(x,2.405,z-.034,.475,.032,.128,gold);
      b(x,2.387,z-.054,.448,.008,.086,light);
    }
  }
  if(!ix.length)return null;
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
  g.setIndex(ix);g.computeBoundingSphere();
  const mesh=new T.Mesh(g,mat);
  mesh.name='Retail display / '+S.id;
  if(F)F.grp(0,0).add(mesh);
  else{
    const mf=new T.Matrix4().set(w.tx,0,-w.nx,w.mx,0,1,0,y0,w.tz,0,-w.nz,w.mz,0,0,0,1);
    mesh.matrixAutoUpdate=false;mesh.matrix.copy(BASE).multiply(mf);(host||o.ctx.scene).add(mesh);
    if(o.ctx?.onFrame && o.ctx.camera){
      const center=g.boundingSphere.center.clone().applyMatrix4(mesh.matrix);
      let time=0;
      const visibility=dt=>{
        if((time-=dt)>0)return;
        time=.25;
        mesh.visible=o.ctx.camera.position.distanceToSquared(center)<45*45;
      };
      visibility(0);
      o.ctx.onFrame.push(visibility);
    }
  }
  return mesh;
}
