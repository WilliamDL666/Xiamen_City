// 岛东会展片区。原主楼、街道和海峡大剧院不动，A、B 馆原地替换。
// ?oldexpo 回看住宅外观的旧展馆及原广场。
import {streetscape} from './foreshore.js?v=1012';
import {prints} from './local_prints.js?v=1012';
import {masonry} from './coast_batch.js?v=1012';
import {exhibitionHalls,expoFootprints} from './expo_halls.js?v=1012';
import {exhibitionCoast} from './expo_sea.js?v=1012';
import {expoEntry} from './expo_entry.js?v=1012';
import {expoPlaza} from './expo_plaza.js?v=1012';


// 远景只铺两栋展馆壳体。接近时把门面、花境和小件分帧合并。
// 独立记录两级构件，仍然共用 masonry 材质和同一份夜景参数。
function builtInSteps(k){
  const stack=[],visibility=[];
  const {ctx,detail}=k;
  let cursor=0;
  function group(label,shadow=false,far=0){
    const ops=[],bin=masonry(ctx,detail,label);
    let i=0;
    const out={};
    for(const key of ['at','box','beam','orb','panel','pole','face']){
      out[key]=(...args)=>ops.push([key,args]);
    }
    stack.push(()=>{
      const end=Math.min(ops.length,i+412);
      for(;i<end;i++){
        const [key,args]=ops[i];
        bin[key](...args);
      }
      if(i<ops.length)return false;
      const model=bin.finish({shadow});
      if(far&&model)visibility.push([model,far*far]);
      ops.length=0;
      return true;
    });
    return out;
  }
  function atlas(n){
    const pages=[];
    let i=0,ink;
    stack.push(()=>{
      ink??=prints(detail,4,Math.ceil(n/4));
      const end=Math.min(pages.length,i+28);
      for(;i<end;i++)ink.plaque(...pages[i]);
      if(i<pages.length)return false;
      ink.finish();pages.length=0;
      return true;
    });
    return (...args)=>pages.push(args);
  }
  function draw(d){
    if(cursor<stack.length){
      const deadline=performance.now()+2.3;
      do{
        if(stack[cursor]())cursor++;
      }while(cursor<stack.length&&performance.now()<deadline);
      if(cursor===stack.length)stack.length=0;
    }
    for(const [mesh,r] of visibility)mesh.visible=d<r;
  }
  return {group,atlas,draw};
}

function hallSite(k,h){
  const {ctx}=k;
  const y=Math.max(...[[-210,-82],[210,-82],[-210,82],[210,82],[0,0]].map(p=>ctx.ground(...k.world(...p))));
  const batch=builtInSteps(k);
  const q=batch.group('会展中心 · 檐廊与庭园',true),sign=batch.atlas(36);
  const windows=batch.group('会展中心 · 幕墙与门窗',false,464);
  const flower=batch.group('会展中心 · 花境与棕榈',false,464);
  const scene={...k,q,fine:windows,sign};
  exhibitionHalls({...k,fine:windows,sign},q);
  expoEntry(scene,y);
  expoPlaza({...scene,fine:flower});
  k.update.push(()=>{
    const p=ctx.camera.position;
    const d=(p.x-h.c[0])**2+(p.z-h.c[1])**2;
    if(d<1600**2)batch.draw(d);
  });
}

export function makeExpo(ctx){
  const h=ctx.W.lmk?.huizhan;
  if(!h||/oldexpo/.test(location.search)||ctx.streetscapes?.expo)return;
  const zone=streetscape(ctx,{id:'expo',title:'会展中心 · 中央广场',at:[...h.c,h.face],
    radius:415,near:365,horizon:4540,labels:0,build:k=>hallSite(k,h)});
  expoFootprints(ctx,zone);
  // 用同一块铺装遮罩让城市场景自动种树跳过馆舍、中轴和门前。
  const ring=[[-212,-85],[214,-85],[214,130],[230,221],[211,273],[53,274],[53,281],[-53,281],[-53,274],[-209,274],[-235,232],[-232,159],[-212,144]].map(p=>zone.world(...p));
  const xx=ring.map(p=>p[0]),zz=ring.map(p=>p[1]);
  ctx.plazas.push({rings:[ring],ch:'foot',clear:true,bb:[Math.min(...xx),Math.min(...zz),Math.max(...xx),Math.max(...zz)]});
  exhibitionCoast(ctx,builtInSteps);
  return zone;
}
