// 站点只用既有数据找可驶入空地，不移动楼房或修改路网。红白雨棚/白绿充电柱照实景资料简化。
import {planStation} from './vehicle_station_plan.js?v=1012';
import {STATION_SITES} from './vehicle_station_sites.js?v=1012';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
export function makeFuelStations(ctx,energy){
  const T=ctx.THREE;energy.stations=STATION_SITES.map(s=>({...s,ready:false}));const groups=[];let started=false;
  const M=(c)=>{const m=new T.MeshStandardMaterial({color:c,roughness:.8});m.userData.toy=true;return m;},white=M('#e7e6de'),concrete=M('#a7aaa5'),black=M('#273b40'),yellow=M('#e3c04b'),red=M('#c83b35'),green=M('#328e69');
  function build(s){const root=new T.Group();root.name='补能站_'+s.id;root.position.set(s.x,s.y,s.z);root.rotation.y=s.yaw;ctx.scene.add(root);const bins=new Map(),obs=[];
    const box=(m,x,y,z,w,h,d,coll=false)=>{const g=new T.BoxGeometry(w,h,d);g.translate(x,y,z);(bins.get(m)||bins.set(m,[]).get(m)).push(g);if(coll)obs.push([x-w/2,x+w/2,z-d/2,z+d/2,y-h/2,y+h/2]);};
    const accent=s.type==='fuel'?red:green;box(concrete,0,.025,0,8,.05,12);box(accent,0,.055,0,3.5,.02,7);for(const sg of [-1,1])box(yellow,sg*1.9,.07,0,.07,.025,7);
    if(s.type==='fuel'){box(white,0,4.8,0,8.5,.3,10);box(red,0,4.95,-4.9,8.5,.25,.2);for(const sg of [-1,1])for(const z of [-3.5,3.5])box(white,sg*3.6,2.4,z,.22,4.8,.22,true);}
    for(const z of [-2.5,2.5]){box(white,2.9,.9,z,.7,1.8,.65,true);box(accent,2.9,1.55,z,.73,.42,.68);box(black,2.9,1.15,z-.34,.45,.28,.025);box(yellow,2.2,.45,z,.08,.9,.08,true);
      const path=new T.CatmullRomCurve3([new T.Vector3(2.55,1.4,z),new T.Vector3(2.1,.5,z),new T.Vector3(2.05,.3,z+.2),new T.Vector3(2.5,1.1,z+.2)]),g=new T.TubeGeometry(path,lowSeg(),.025,5,false);(bins.get(black)||bins.set(black,[]).get(black)).push(g);}
    box(white,-3,1.45,-3,.14,2.9,.14,true);box(accent,-3,2.8,-3,1.5,1,.12);
    // 共用补能车位，工具车、扳手板和检修坑线均留在原有设备边界内。
    box(black,-3,.47,-2.27,.84,.86,.64,true);box(red,-3,.88,-2.27,.91,.09,.7);
    for(let i=0;i<4;i++){box(red,-3,.2+i*.17,-1.945,.78,.145,.034);box(white,-3,.244+i*.17,-1.914,.54,.025,.032)}
    for(const x of [-3.35,-2.65])box(black,x,.1,-2.27,.12,.18,.5);
    for(let i=0;i<4;i++)box(white,-3.26+i*.17,.98,-2.29,.083,.105,.26);
    for(const x of [-1.5,1.5])for(const z of [-3.21,3.21])box(white,x,.07,z,.71,.013,.12);
    for(const[m,gs]of bins){const o=new T.Mesh(mergeGeometries(gs),m);o.castShadow=o.receiveShadow=true;root.add(o);for(const g of gs)g.dispose();}
    const cv=document.createElement('canvas');cv.width=512;cv.height=128;const q=cv.getContext('2d');q.fillStyle=s.type==='fuel'?'#b82e2e':'#227754';q.fillRect(0,0,512,128);q.fillStyle='#fff';q.textAlign='center';q.font='bold 44px Microsoft YaHei';q.fillText(s.type==='fuel'?'加油 · 维修':'充电 · 维修',256,53);q.font='23px Microsoft YaHei';q.fillText('E 补能     U 检修',256,103);const tex=new T.CanvasTexture(cv);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=8;const sign=new T.Mesh(new T.PlaneGeometry(1.5,.66),new T.MeshBasicMaterial({map:tex,side:T.DoubleSide}));sign.position.set(-3,2.8,-3.071);sign.rotation.y=Math.PI;root.add(sign);
    const W=(u,v)=>[s.x+u*Math.cos(s.yaw)+v*Math.sin(s.yaw),s.z-u*Math.sin(s.yaw)+v*Math.cos(s.yaw)];
    (ctx.blockers=ctx.blockers||[]).push((x,z,y)=>{if(Math.abs(x-s.x)>12||Math.abs(z-s.z)>12)return false;const dx=x-s.x,dz=z-s.z,u=dx*Math.cos(s.yaw)-dz*Math.sin(s.yaw),v=dx*Math.sin(s.yaw)+dz*Math.cos(s.yaw);return obs.some(([a,b,c,d,lo,hi])=>u>a-.22&&u<b+.22&&v>c-.22&&v<d+.22&&y<s.y+hi&&y+1.7>s.y+lo);});
    groups.push({root,site:s});s.ready=true;
  }
  function lowSeg(){return 10;}
  async function prepare(s){const buildings=[],CH=ctx.W.chunk;
    for(let i=Math.floor((s.x-105)/CH);i<=Math.floor((s.x+105)/CH);i++)for(let j=Math.floor((s.z-105)/CH);j<=Math.floor((s.z+105)/CH);j++){const c=ctx.city.CK.get(i+','+j);if(c){const d=await ctx.city.fetchChunk(c);buildings.push(...(d.b||[]));}}
    const p=planStation(ctx,s,buildings);if(!p)throw Error(s.name+'附近未找到可驶入车位');s.origin={x:s.x,z:s.z};Object.assign(s,p);build(s);
  }
  (ctx.onFrame=ctx.onFrame||[]).push(()=>{if(!started&&ctx.getMode&&ctx.addColl){started=true;energy.ready=Promise.all(energy.stations.map(s=>prepare(s).catch(e=>{s.error=String(e);console.error('补能站',e);})));}
    const p=ctx.camera.position;for(const{root,site:s}of groups)root.visible=Math.hypot(p.x-s.x,p.z-s.z)<500;});
}
