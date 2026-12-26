// 万达二层。直接复用项目内同名 Blender 成品。每店每款只交一次绘制。
// 文件不在或预览环境没有加载器时，原来的陈列仍然保留。
const asset=new Map();
if(typeof document!=='undefined'){
  try{
    const {GLTFLoader}=await import('three/addons/loaders/GLTFLoader.js');
    const {scene}=await new GLTFLoader().loadAsync('../assets/mall/wd_props.glb?v=1');
    scene.traverse(o=>{if(o.isMesh&&o.geometry.attributes.color)asset.set(o.name,o.geometry)});
  }catch(err){console.warn('万达使用基础陈列',err.message)}
}
export function props(R,T){
  const batches=new Map(),group=new T.Group(),matrices=new T.Matrix4();
  // R.mesh 是 u / v 坐标，最后由商场统一朝向。再翻转模型自身的 z，正面才朝向门口。
  R.mesh(group);
  return (name,u,y,v,rot=0,s=1,tint='#ffffff')=>{
    const source=asset.get(name);if(!source)return false;
    let obj=batches.get(name);
    if(!obj){
      const material=new T.MeshStandardMaterial({vertexColors:true,roughness:.5,metalness:/fridge|washer/.test(name)?.2:0});
      material.userData.toy=true;material.onBeforeCompile=sh=>{sh.fragmentShader=sh.fragmentShader.replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=.44*diffuseColor.rgb;')};
      material.customProgramCacheKey=()=> 'wd-props-1';
      obj=new T.InstancedMesh(source.clone(),material,16);
      // 实例本身只用正缩放，翻面交给父节点，避免单个模型背面剔除反了。
      obj.scale.z=-1;obj.count=0;obj.name='万达陈列 · '+name;
      obj.receiveShadow=true;group.add(obj);batches.set(name,obj);
    }
    if(obj.count>=16)return false;
    matrices.makeRotationY(rot);matrices.scale(new T.Vector3(s,s,s));matrices.setPosition(u,y,-v);
    obj.setMatrixAt(obj.count,matrices);obj.setColorAt(obj.count,new T.Color(tint));
    obj.count++;obj.instanceMatrix.needsUpdate=obj.instanceColor.needsUpdate=true;return true;
  };
}
