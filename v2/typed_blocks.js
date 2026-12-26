// 分类绑定使用未筛选的原始楼序号，不能用楼的随机键。三档保持相同原点和檐高。
const fetchJSON = url => fetch(url,{cache:'no-cache'}).then(r=>{
  if(!r.ok)throw Error(url+' '+r.status);
  return r.json();
});

async function unpack(T,url) {
  const r=await fetch(url);
  if(!r.ok)throw Error(url+' '+r.status);
  const bytes=await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  const size=new DataView(bytes).getUint32(0,true),out={};
  for(const [name,n,count,start] of JSON.parse(new TextDecoder().decode(new Uint8Array(bytes,4,size)))){
    let ptr=4+((size+3)&~3)+start;
    const attribute=(type,k,normalized=false)=>{
      const a=new type(bytes,ptr,k);
      ptr+=(a.byteLength+3)&~3;
      return new T.BufferAttribute(a,k===n?1:3,normalized);
    };
    const g=new T.BufferGeometry();
    g.setAttribute('position',attribute(Float32Array,3*n));
    g.setAttribute('normal',attribute(Int8Array,3*n,true));
    g.setAttribute('color',attribute(Uint8Array,3*n,true));
    g.setAttribute('aLit',attribute(Uint8Array,n,true));
    g.setIndex(new T.BufferAttribute(new (n>65535?Uint32Array:Uint16Array)(bytes,ptr,count),1));
    out[name]={O:g};
  }
  return {models:out,bytes:bytes.byteLength};
}

export function typedBlocks(T,models) {
  if(new URLSearchParams(location.search).has('oldbldtype'))return null;
  let table,meta;
  const state={enabled:false,bytes:0,unmatched:0,variants:0};
  const mapping=Promise.all([fetchJSON('data/bld_types.json?v=1012'),fetchJSON('data/typed/catalog.json?v=1012')])
    .then(([{b,types,stats},info])=>{table={b,types};meta=info;meta.stats=stats;})
    .catch(e=>console.warn('楼型分类不可用，保留原楼',e));
  function bind(key,buildings){
    const codes=table?.b[key];
    if(!codes)return;
    if(codes.length!==buildings.length){state.unmatched++;return;}
    for(let i=0;i<codes.length;i++)if(codes[i]>=0)buildings[i].__kind=table.types[codes[i]];
  }
  async function load(){
    await mapping;
    if(!meta)return;
    try {
      const packs=await Promise.all(['data/typed/hi.bin?v=1012','data/typed/lo.bin?v=1012','data/typed/far.bin?v=1012'].map(u=>unpack(T,u)));
      const built={};
      for(const {v,dim,eave} of Object.values(meta.catalog).flat()){
        const [hi,lo,far]=packs.map(p=>p.models[v]);
        if(!hi||!lo||!far)throw Error('三档不全 '+v);
        built[v]={hi,lo,far,W:dim[0],D:dim[1],H:dim[2],eave,cx:0,cz:0};
      }
      Object.assign(models,built);
      state.bytes=packs.reduce((s,p)=>s+p.bytes,0);
      state.variants=Object.keys(built).length;
      state.enabled=true;
    }catch(e){console.warn('楼型网格不可用，保留原楼',e);}
  }
  return {state,mapping,bind,load,choose:(b,r,nx,nz,fw,dp)=>chooseType(meta,b,r,nx,nz,fw,dp)};
}

function waterSide(lines,x,z){
  let d2=Infinity,dir=null;
  for(const pts of lines){
    for(let i=0,j=pts.length-1;i<pts.length;j=i++){
      const [a,b]=pts[j],dx=pts[i][0]-a,dz=pts[i][1]-b;
      const t=Math.min(1,Math.max(0,((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz||1)));
      const X=a+t*dx-x,Z=b+t*dz-z,s=X*X+Z*Z;
      if(s<d2&&s>.0001){d2=s;dir=[X/Math.sqrt(s),Z/Math.sqrt(s)];}
    }
  }
  return dir;
}

// 功能和比例优先。临街边不合适时才用垂直的另一轴，海景住宅优先把阳台对准岸线。
export function chooseType(meta,b,R,nx,nz,fw,dp) {
  const kind=b.__kind,range=meta.stats[kind],area=R.a*R.fill;
  if(!range||area<range.area[0]||area>range.area[2]||b.h<range.h[0]||b.h>range.h[2])return null;
  const sea=kind==='seaview'?waterSide(meta.shore,R.cx,R.cz):null;
  const lo=kind==='villa'||kind==='village'||kind==='oldres' ? .50 : .57;
  let best=null;
  for(const {v,eave,dim} of meta.catalog[kind]){
    const sy=b.h/eave;
    if(sy<.7||sy>1.4)continue;
    for(let flip=0;flip<=1;flip++){
      const sx=(flip?dp:fw)/dim[0],sz=(flip?fw:dp)/dim[1];
      if(Math.min(sx,sz)<lo||Math.max(sx,sz)>1.6||Math.max(sx,sz)/Math.min(sx,sz)>1.87)continue;
      let x=flip?-nz:nx,z=flip?nx:nz;
      const dot=sea?sea[0]*x+sea[1]*z:0;
      if(dot<0){x=-x;z=-z;}
      const tie=Math.sin(((b.__row==null?R.cx*4.71+R.cz*1.713:b.__row*700)+v.charCodeAt(v.length-1))*18.37)*.107;
      const score=Math.abs(Math.log(sx))+Math.abs(Math.log(sz))+1.5*Math.abs(Math.log(sy))+
        .34*Math.abs(Math.log(sx/sz))+tie+(sea?1.6*(1-Math.abs(dot)):flip*(b.f?.length||b.__front!=null ? .45 : .15));
      if(!best||score<best.score)best={v,sx,sy,sz,nx:x,nz:z,score};
    }
  }
  return best;
}
