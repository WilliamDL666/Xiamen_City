// 同一人物从近景骨骼到批量行人，使用相同绑定姿势、服装、发型和肤色。
// ?oldstreetfaces 保留旧的人物切换及照明。
export const sharedFaces=!new URLSearchParams(globalThis.location?.search).has('oldstreetfaces');
const litMats=new WeakMap();
export function figureMaterial(ctx,source){
  if(!sharedFaces||!ctx.U?.uNight)return source;
  if(litMats.has(source))return litMats.get(source);
  const m=source.clone();
  m.customProgramCacheKey=()=> 'street-figure-fill';
  m.onBeforeCompile=sh=>fill(ctx,sh);
  litMats.set(source,m);
  return m;
}
function fill(ctx,sh){
  sh.uniforms.streetNight=ctx.U.uNight;
  sh.fragmentShader='uniform float streetNight;\n'+sh.fragmentShader.replace('#include <opaque_fragment>',`
    // 在暗部保留衣服本色，轮廓朝天空一侧稍冷，模拟路灯和环境反射。
    float st=clamp(streetNight,0.,1.);
    float rim=pow(1.-abs(normal.z),2.)*smoothstep(-.68,.16,normal.y);
    vec3 faceLight=diffuseColor.rgb*(vec3(.285,.257,.258)+max(normal.y,0.)*vec3(.136,.211,.27)+normal.y*.082+normal.x*.048);
    outgoingLight+=faceLight*st*clamp(1.-length(outgoingLight)*.68,.0,1.)+vec3(.069,.112,.173)*rim*st;
    #include <opaque_fragment>
  `);
}
// 远景维持同一身材和配色。一个网格包含可选的发束、帽檐，由实例编号选择。
// bend：腿和胳膊多分几圈点，膝盖和手肘才弯得起来（street_walk.js）
export function distantWalker(T,far,bend=false){
  const pos=[],norm=[],parts=[],tint=[],index=[];
  function piece(tag,x,y,z,w,h,d,arm=0,shape='oval'){
    const rings=bend&&arm&&h>.2?4:1,g=shape==='box'?new T.BoxGeometry(2,2,2,1,rings,1):shape==='coat'?new T.CylinderGeometry(.89,1,2,far?5:8,rings):
      new T.SphereGeometry(1,far?5:8,far?3:4);
    g.scale(w,h,d).translate(x,y,z);
    const i=pos.length/3;
    for(const j of g.index.array)index.push(i+j);
    pos.push(...g.attributes.position.array);norm.push(...g.attributes.normal.array);
    for(let j=0;j<g.attributes.position.count;j++){
      parts.push(arm*.1,arm>2?1.118:.736);tint.push(tag);
    }
    g.dispose();
  }
  piece(1,0,1.489,0,.183,.18,.169);
  piece(2,0,1.55,-.041,.199,.163,.19);
  piece(2,0,1.59,.084,.17,.061,.075);
  if(!far){
    piece(8,0,.889,.135,.107,.109,.01,0,'box');
    for(const s of [1,-1])piece(8,.087*s,1.092,.132,.023,.109,.01,0,'box');
    piece(9,0,.648,0,.21,.159,.164,0,'coat');
  }
  piece(6,0,1.616,-.183,.09,.112,.082);
  piece(7,0,1.62,.132,.185,.024,.127,0,'box');
  piece(1,0,1.298,0,.072,.123,.075);
  piece(0,0,.97,0,.18,.212,.137,0,'coat');
  piece(0,0,1.155,0,.199,.087,.125);
  piece(3,0,.75,0,.169,.107,.117);
  for(const s of [1,-1]){
    const k=s>0?1:2;
    piece(3,s*.086,.431,0,.078,.302,.087,k,far?'box':'coat');
    piece(4,s*.086,.089,.046,.082,.08,.138,k,far?'box':'oval');
    piece(0,s*.237,.921,0,.067,.256,.072,k+2,far?'box':'coat');
    piece(1,s*.261,.642,0,.06,.094,.064,k+2);
    if(!far)piece(5,s*.074,1.473,.154,.019,.024,.011);
  }
  const geo=new T.BufferGeometry();
  for(const [key,data,n] of [['position',pos,3],['normal',norm,3],['aPart',parts,2],['aTint',tint,1],['color',new Float32Array(pos.length).fill(1),3]])geo.setAttribute(key,new T.Float32BufferAttribute(data,n));
  geo.setIndex(index);
  return geo;
}
function palette(ctx,sh,looks){
  const T=ctx.THREE;
  for(const name of ['skin','hair','pants','shoes','cap']){
    sh.uniforms['walk_'+name]={value:looks.map(o=>{
      const c=new T.Color(o[name]||o.hair);
      return new T.Vector4(c.r,c.g,c.b,name==='pants'?['overalls','pleated','longskirt'].indexOf(o.distantBottom):['short','pony','bun','bob','cap','buzz'].indexOf(o.hairStyle));
    })};
  }
  const uniforms=['skin','hair','pants','shoes','cap'].map(name=>'walk_'+name+'['+looks.length+']').join(',');
  sh.vertexShader='attribute float aPerson;uniform vec4 '+uniforms+';\n'+sh.vertexShader
    .replace('vColor = mix(vColor, vColor * instanceColor.xyz, aTint);',`
      int who=int(aPerson+.5);
      float htype=walk_hair[who].w;
      vColor=aTint==0.?instanceColor.xyz:aTint==1.?walk_skin[who].rgb:(aTint==3.||aTint>=8.)?walk_pants[who].rgb:aTint==4.?walk_shoes[who].rgb:aTint==5.?vec3(.01):htype==4.?walk_cap[who].rgb:walk_hair[who].rgb;
    `)
    .replace('vec3 transformed=vec3(position);',`
      vec3 transformed=vec3(position);
      float bottomKind=walk_pants[who].w;
      if(aTint==8.&&bottomKind!=0.)transformed=vec3(0.,.89,0.);
      if(aTint==9.){
        if(bottomKind<1.)transformed=vec3(0.,.73,0.);
        else if(bottomKind==2.)transformed.y-=max(0.,.81-position.y)*.86;
      }
      if(aTint==6.){
        if(htype==1.) transformed.y-=.18;
        else if(htype==2.) transformed.y+=.07;
        else transformed=vec3(0.,1.56,0.);
      }
      if(aTint==7.&&htype!=4.) transformed=vec3(0.,1.59,0.);
      if(aTint==2.&&htype==3.)transformed.y-=max(1.55-position.y,0.)*.77;
      if(aTint==2.&&htype==5.)transformed.y-=.035;
    `);
}
export function crowdShader(ctx,sh,tint,looks){
  if(!sharedFaces)return;
  fill(ctx,sh);
  // 老路灯采样漏了实例坐标，实际取的是地图原点。
  sh.vertexShader=sh.vertexShader.replace('vLW=(modelMatrix*vec4(transformed,1.)).xyz;', 'vLW=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;');
  if(looks)palette(ctx,sh,looks);
  if(!tint||looks)sh.vertexShader=sh.vertexShader.replace('if(part==1.)an=sw*.32;else if(part==2.)an=-sw*.32;else if(part==3.)an=-sw*.26;else if(part==4.)an=sw*.26;',
    'if(part==1.)an=sw*.49;else if(part==2.)an=-sw*.49;else if(part==3.)an=-sw*.47;else if(part==4.)an=sw*.47;');
}
// 将关节、空间和主色相近的顶点聚合。先分别处理头发、衣物、四肢，避免裤腿或手指跨关节焊死。
export function streetTwin(T,src,target){
  if(!target||!sharedFaces||!src.userData.inner.isSkinnedMesh)return;
  let geo=compactFigure(T,src.userData.inner);const old=target.geometry;
  if(target.userData.twinGeo)geo=target.userData.twinGeo(geo);   // street.js：新走法要多一份步子数据、右手加手机
  if(!geo.attributes.aPhase)geo.setAttribute('aPhase',old.attributes.aPhase.clone());
  target.geometry=geo;old.dispose();target.userData.streetTwin=true;
}
export function compactFigure(T,mesh,posed=false,lod=0){
  if(posed)mesh.updateMatrixWorld(true);
  const {geometry:g,skeleton}=mesh, {position:p,skinIndex:bone,color:c,normal:n}=g.attributes;
  const positions=[],colors=[],normals=[],parts=[],count=[],mapped=new Uint32Array(p.count);
  const joint=skeleton.bones.map(b=>{
    const right=b.name.endsWith('.R');
    if(/^(thigh|ankle|knee)/.test(b.name))return [right?1:2,skeleton.bones[0].position.y];
    if(/^(arm|elbow|hand)/.test(b.name))return [right?3:4,1.118];
    return [0,0];
  });
  const groups=new Map(),v=new T.Vector3(),normal=new T.Vector3(),rot=new T.Matrix4();
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i),[k,pivot]=joint[bone.getX(i)];
    const precise=!posed&&!k&&z>.06&&Math.abs(x)<.185&&y>.679&&y<1.19;
    const density=posed?(lod===2?6:lod===1?11:y>1.24?(z>.09?96:26):23):y>1.18?(z>.124&&Math.abs(x)<.168?86:26):22;
    const channel=lod===2?0:lod===1?+(c.getX(i)>.39): (Math.min(4,Math.round(c.getX(i)*4))*5+Math.min(4,Math.round(c.getY(i)*4)))*5+Math.min(4,Math.round(c.getZ(i)*4));
    const key=precise?-i-1:(((k*125+channel)*100+Math.round(y*density))*100+Math.round(x*density))*100+Math.round(z*density);
    let j=groups.get(key);
    if(j===undefined){
      j=count.length;groups.set(key,j);count.push(0);
      positions.push(0,0,0);colors.push(0,0,0);normals.push(0,0,0);parts.push(.1*k,pivot);
    }
    mapped[i]=j;count[j]++;
    const b=j*3;
    if(posed){
      mesh.applyBoneTransform(i,v.set(x,y,z));
      normal.fromBufferAttribute(n,i).transformDirection(rot.multiplyMatrices(skeleton.bones[bone.getX(i)].matrixWorld,skeleton.boneInverses[bone.getX(i)]));
    }else{v.set(x,y,z);normal.fromBufferAttribute(n,i);}
    positions[b]+=v.x;positions[b+1]+=v.y;positions[b+2]+=v.z;
    colors[b]+=c.getX(i);colors[b+1]+=c.getY(i);colors[b+2]+=c.getZ(i);
    normals[b]+=normal.x;normals[b+1]+=normal.y;normals[b+2]+=normal.z;
  }
  for(let i=0;i<count.length;i++){
    const j=i*3,mag=Math.hypot(normals[j],normals[j+1],normals[j+2]);
    if(mag<1e-4)normals[j+1]=1;
    for(let q=j;q<j+3;q++){
      positions[q]/=count[i];colors[q]/=count[i];normals[q]/=mag<1e-4?1:mag;
    }
    if(!posed&&parts[i*2]>.2){
      positions[j]+=Math.sign(positions[j])*Math.max(0,parts[i*2+1]-positions[j+1])*.205;
    }
  }
  const ix=[],tri=g.index.array;
  for(let i=0;i<tri.length;i+=3){
    const a=mapped[tri[i]],b=mapped[tri[i+1]],v=mapped[tri[i+2]];
    if(a!==b&&a!==v&&b!==v)ix.push(a,b,v);
  }
  const geo=new T.BufferGeometry();
  for(const [tag,data,size] of [['position',positions,3],['normal',normals,3],['color',colors,3],['aPart',parts,2]])geo.setAttribute(tag,new T.Float32BufferAttribute(data,size));
  geo.setIndex(ix);
  geo.computeBoundingSphere();return geo;
}
