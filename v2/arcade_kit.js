// 共用建筑构件。一个区域按实体和双面字牌合批。box 用底面标高；牌的朝向以 +z 为零。
import {kitchen} from './retail_food.js?v=1012';

export function fitout(T, parent, name, base) {
  const root = new T.Group(), k = kitchen(T), {box:b, tube:t, oval:o} = k;
  root.name=name; parent.add(root);
  if(base){root.matrixAutoUpdate=false;root.matrix.copy(base);}
  const labels=[];
  function sign(x,y,z,w,h,s,bg='#20495d',fg='#fff6da',a=0,sub=''){
    labels.push({x,y,z,w,h,s,bg,fg,a,sub});
  }
  function flush(){
    const m=k.mesh(true); root.add(m);m.name=name+' · 陈设';
    for(let j=0;j<labels.length;j+=128){
      const list=labels.slice(j,j+128),canvas=document.createElement('canvas');
      canvas.width=2048;canvas.height=Math.max(128,Math.ceil(list.length/4)*64);
      const g=canvas.getContext('2d'),pos=[],uv=[],idx=[];
      g.textAlign='center';g.textBaseline='middle';
      list.forEach(({x,y,z,w,h,s,bg,fg,a,sub},i)=>{
        const l=i%4*512,r=(i>>2)*64,ca=Math.cos(a),sa=Math.sin(a);
        g.fillStyle=bg;g.fillRect(l,r,512,64);g.fillStyle=fg;
        const line=(v,dy,size)=>{
          g.font='bold '+size+'px "Microsoft YaHei", sans-serif';
          const scale=Math.min(465/g.measureText(v).width,8*h/w);
          g.save();g.translate(l+256,r+dy);g.scale(scale,1);g.fillText(v,0,0);g.restore();
        };
        line(s,sub?22:33,sub?32:42);if(sub)line(sub,50,16);
        for(const [u,v] of [[0,0],[1,0],[1,1],[0,1]]){
          pos.push(x+(u-.5)*ca*w,y+v*h,z-(u-.5)*sa*w);
          uv.push((l+2+508*u)/2048,1-(r+62-60*v)/canvas.height);
        }
        const n=i*4;idx.push(n,n+1,n+2,n,n+2,n+3);
      });
      const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(idx);
      const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
      const mat=new T.MeshBasicMaterial({map,toneMapped:false});mat.userData.noToy=true;
      root.add(new T.Mesh(geo,mat));
    }
    labels.length=0;return root;
  }
  function plant(x,y,z,s=1){
    t(x,y,z,.46*s,.055*s,'#bcab9a'); t(x,y+.05*s,z,.37*s,.46*s,'#ded4be');
    t(x,y+.5*s,z,.39*s,.07*s,'#ad845b');t(x,y+.57*s,z,.35*s,.04*s,'#604333');
    for(let j=0;j<7;j++)o(x+.21*s*Math.cos(j*2.7),y+s*(.79+j*.061),z+.22*s*Math.sin(j*2.7),.17*s,s*(.28+j*.044),.15*s,['#468571','#518b52','#85b961'][j%3],6);
  }
  function bench(x,y,z,w=2,a=0,col='#bb7148'){
    for(const d of [-1,1])b(x+d*w*.38*Math.cos(a),y,z-d*w*.38*Math.sin(a),.1,.38,.52,'#394352',a);
    for(let i=-2;i<=2;i++)b(x+i*.135*Math.sin(a),y+.37,z+i*.135*Math.cos(a),w,.09,.12,col,a);
  }
  function beam(ax,ay,az,bx,by,bz,r,col,n=7) {
    const dir=new T.Vector3(bx-ax,by-ay,bz-az).normalize();
    const u=new T.Vector3(Math.abs(dir.y)>.95?1:0,Math.abs(dir.y)>.95?0:1,0).cross(dir).normalize(),v=new T.Vector3().crossVectors(dir,u);
    const ring=i=>u.clone().multiplyScalar(Math.cos(i*2*Math.PI/n)*r).addScaledVector(v,Math.sin(i*2*Math.PI/n)*r);
    for(let i=0;i<n;i++){const d=ring(i),e=ring(i+1);
      k.panel([[ax+d.x,ay+d.y,az+d.z],[bx+d.x,by+d.y,bz+d.z],[bx+e.x,by+e.y,bz+e.z],[ax+e.x,ay+e.y,az+e.z]],col,.75+.27*Math.cos(i*2*Math.PI/n));}
  }
  return {...k,root,flush,plant,bench,beam,sign};
}

// 室内漫反射补光。仅抬升暗部，保留日照与原始顶点色，不占实时光源。
export function bounce(m, level=.57){
  if(!m?.isMeshStandardMaterial||m.userData.softBounce)return;
  m.userData.softBounce=level;
  const prev=m.onBeforeCompile, key=m.customProgramCacheKey();
  m.customProgramCacheKey=()=>key+';bounce'+level;
  m.onBeforeCompile=function(shader,r){
    prev.call(this,shader,r);
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',
      'outgoingLight = max(outgoingLight, diffuseColor.rgb * '+level.toFixed(2)+' * (0.83 + normal.y*0.14 + normal.z*0.17));\n#include <opaque_fragment>');
  };m.needsUpdate=true;
}
