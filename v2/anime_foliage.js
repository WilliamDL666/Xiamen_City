import {plazaTree} from './xmu_grounds.js?v=1012';
// 城市绿地的中远景树丛。只在现有绿地内补树冠，不修改任何道路、地块或碰撞。
// 所有街区共用一次实例绘制。按街区闲时取样，原始数据卸载后缓存可一并释放。
export function cityGroves(ctx, leaves) {
  const {THREE:T,scene,camera,city,ground}=ctx;
  if(!city?.CK) return;
  const span=ctx.W.chunk, capacity=1560, resolution=128;
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=resolution;
  const g=canvas.getContext('2d',{willReadFrequently:true});
  const cache=new WeakMap();

  function seedChunk({i,j,d}) /* 绿地不进铺装区 */ {
    const ok=[], x0=i*span, z0=j*span, k=resolution/span;
    let seed=1+Math.abs(i*8097+j*21319);
    const rand=()=>((seed=seed*16807%2147483647)/2147483647);
    g.setTransform(k,0,0,k,-x0*k,-z0*k);
    g.fillStyle='black';g.fillRect(x0,z0,span,span);
    g.lineWidth=9;g.lineJoin='round';g.strokeStyle='#000';
    function paint(areas,color='#000') {
      g.fillStyle=color;
      for(const rings of areas||[]) {
        g.beginPath();
        for(const ring of rings) {
          for(let n=0;n<ring.length;n++) {
            if(n) g.lineTo(ring[n][0],ring[n][1]);
            else g.moveTo(ring[n][0],ring[n][1]);
          }
          g.closePath();
        }
        g.fill('evenodd');
        if(color==='#000') g.stroke();
      }
    }
    const green=d.green;
    paint(green.open,'#aa0000');
    paint(green.grass,'#900000');
    paint(green.park,'#ed0000');
    paint(green.wood,'#f00');
    for(const pl of ctx.plazas) {
      const b=pl.bb;
      if(b[0]>x0+span || b[1]>z0+span || b[2]<x0 || b[3]<z0) continue;
      paint([pl.rings],pl.ch==='grass'?'#920000':'#000');
    }
    for(const mask of [green.track,green.pitch,green.sand,d.water?.map(([,rings])=>rings),d.car,d.side,d.foot]) paint(mask);
    paint((d.b||[]).map(b=>[b.p]));
    g.fillStyle='#000';
    for(const t of d.t||[]) g.fillRect(t[0]-3,t[1]-3,6,6);
    const pix=g.getImageData(0,0,resolution,resolution).data;
    for(let v=5;v<span-4;v+=8) for(let u=5;u<span-4;u+=8) {
      const dx=u+(rand()-.5)*5,dz=v+(rand()-.5)*5;
      const mark=pix[4*(Math.floor(dx*k)+resolution*Math.floor(dz*k))];
      if(!mark || rand()>mark/260) continue;
      const x=x0+dx,z=z0+dz,scale=.74+rand()*.51;
      if(plazaTree(x,z)||ctx.noTree?.(x,z,scale*1.4)||ctx.mall4Clear?.(x,z)) continue;   // 四座商场外壳、下沉花园里不长树丛
      const y=ground(x,z);
      if(!Number.isFinite(y)||y<.7) continue;
      ok.push([x,y-.13,z,scale,rand()*6.283]);
    }
    cache.set(d,ok);
  }

  // 三簇交错的叶冠加短树干，法线参与当前时段的日照。模型、材质只生成一次。
  const positions=[], normals=[];
  const sphere=new T.IcosahedronGeometry(1,0);
  function part(geometry,x,y,z,r,h) {
    const a=geometry.attributes.position,b=geometry.attributes.normal;
    for(let n=0;n<a.count;n++) {
      positions.push(x+r*a.getX(n),y+h*a.getY(n),z+r*a.getZ(n));
      normals.push(b.getX(n),b.getY(n),b.getZ(n));
    }
  }
  part(sphere,0,5.64,0,3.36,3.08);
  part(sphere,1.82,4.7,.89,2.49,2.28);
  part(sphere,-1.69,4.12,-1.07,2.33,1.96);
  const trunk=new T.CylinderGeometry(.13,.25,4,4,1,true).toNonIndexed();
  part(trunk,0,1.96,0,1,1);sphere.dispose();trunk.dispose();
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  geo.setAttribute('normal',new T.Float32BufferAttribute(normals,3));
  const material=new T.ShaderMaterial({
    uniforms:{sunLight:{value:1},sun:{value:ctx.look.sunDir},night:ctx.U.uNight,leaves},
    vertexShader:`
      uniform vec3 sun;
      varying vec3 vG;
      varying vec2 stamp;
      void main(){
        vec3 center=instanceMatrix[3].xyz;
        float dist=distance(cameraPosition,center);
        float amount=smoothstep(67.,129.,dist)*(1.-smoothstep(538.,715.,dist));
        float light=dot(normalize(mat3(instanceMatrix)*normal),sun);
        vec3 p=position;
        stamp=(p.xz+p.y*vec2(.54,-.73))*.135+fract(center.xz*.72);
        float tone=fract(dot(center.xz,vec2(.112,.214)));
        vG=vec3(light+.045*normal.y+.31*(tone-.5),position.y,step(.33,length(position.xz)));
        gl_Position=projectionMatrix*viewMatrix*instanceMatrix*vec4(p*amount,1.);
      }`,
    fragmentShader:`
      varying vec3 vG;
      varying vec2 stamp;
      uniform float night,sunLight;
      uniform sampler2D leaves;
      void main(){
        vec2 d=texture2D(leaves,stamp).rg;
        float lum=vG.x+.38*(d.x-.5);
        vec3 jade=mix(vec3(.009,.064,.058),vec3(.035,.217,.071),smoothstep(.03,.21,lum));
        jade=mix(jade,vec3(.265,.527,.064),smoothstep(.56,.97,lum));
        jade*=(.34+.96*d.y)*mix(.46,1.04,smoothstep(1.7,7.3,vG.y));
        vec3 c=mix(vec3(.125,.059,.022),jade,vG.z);
        c*=mix(vec3(.39+.61*sunLight),vec3(.077,.116,.20),night);
        gl_FragColor=vec4(c,1.);
      }`
  });
  const mesh=new T.InstancedMesh(geo,material,capacity), o=new T.Object3D();
  mesh.count=0;mesh.name='绿地树丛';mesh.userData.noFarCull=true;
  mesh.frustumCulled=false;mesh.visible=false;scene.add(mesh);
  let last=-1e5, high=false, queue=[], needsFill=false, waiting=false;
  function sample() {
    waiting=false;
    const c=queue.find(c=>c.d && !cache.has(c.d));
    if(!c) return;
    seedChunk(c);needsFill=true;
    schedule();
  }
  function schedule() {
    if(waiting) return;
    waiting=true;
    if(window.requestIdleCallback) window.requestIdleCallback(sample,{timeout:160});
    else setTimeout(sample,24);
  }
  return (on,light)=>{
    material.uniforms.sunLight.value=light;
    if(!on || ctx.shadowIn || camera.position.y < 0) {mesh.visible=false;return;}
    const pos=camera.position, now=performance.now();
    if(now-last>300) {
      last=now;
      const i=Math.floor(pos.x/span), j=Math.floor(pos.z/span), candidates=[];
      for(let z=j-3;z<=j+3;z++) for(let x=i-3;x<=i+3;x++) {
        const c=city.CK.get(x+','+z);
        if(c?.d && Math.hypot(c.cx-pos.x,c.cz-pos.z)<715+span*.708) candidates.push(c);
      }
      const distance=c=>(c.cx-pos.x)**2+(c.cz-pos.z)**2;
      candidates.sort((a,b)=>distance(a)-distance(b));
      if(candidates.length!==queue.length || candidates.some((c,n)=>c!==queue[n])) needsFill=true;
      const above=pos.y-ground(pos.x,pos.z)>42;
      if(above!==high) {high=above;needsFill=true;}
      queue=candidates;
      if(queue.some(c=>!cache.has(c.d))) schedule();
    }
    if(needsFill) {
      let n=0;
      // 地面视角只保留眼前的几个街区，俯瞰时再扩大。近距离自动缩进地面。
      const cap=high ? capacity : 720;
      for(const c of queue) {
        if(n>=cap) break;
        for(const [x,y,z,s,a] of cache.get(c.d)||[]) {
          if(n>=cap) break;
          o.position.set(x,y,z);o.rotation.y=a;o.scale.setScalar(s);o.updateMatrix();
          mesh.setMatrixAt(n++,o.matrix);
        }
      }
      mesh.count=n;mesh.instanceMatrix.needsUpdate=true;
      needsFill=false;
    }
    mesh.visible=mesh.count>0;
  };
}
