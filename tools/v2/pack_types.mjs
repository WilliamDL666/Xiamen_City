// node tools/v2/pack_types.mjs
// 从第二批 Blender GLB 提取原始索引网格。三档各一次读取，省去运行时逐材质合并。
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {gzipSync} from 'node:zlib';
import assert from 'node:assert/strict';
const root=fileURLToPath(new URL('../../', import.meta.url));
const read=p=>JSON.parse(fs.readFileSync(path.join(root,p),'utf8'));
const out=path.join(root,'v2/data/typed');
fs.mkdirSync(out,{recursive:true});
const classes=Object.assign({},...['A','B','C'].map(g=>read('docs/img/建筑分类/第二批/'+g+'.json')));
// 窄而高的商场单独按五层出图，不能把三层门头拉伸到二十五米。
classes.mall.push({key:'t_mall_01_5f',eave:24.5,width_depth_height:[[51.92,38.24,26.51]],
  bytes:[821184,121452,28476],tris:[15368,2048,380]});
const map=read('v2/data/map.json');
const meta={catalog:{},shore:map.land.filter(p=>p[0].length>40).map(p=>p[0])};
for(const [kind,rows] of Object.entries(classes)){
  meta.catalog[kind]=rows.map(row=>({v:row.key,eave:row.eave,dim:row.width_depth_height[0]}));
}
for(const [tier,suffix] of ['','_lo','_lo2'].entries()){
  const header=[],pieces=[];
  let bytes=0;
  function append(a){
    const b=Buffer.from(a.buffer,a.byteOffset,a.byteLength);
    const pad=(-b.length)&3;
    pieces.push(b,Buffer.alloc(pad));bytes+=b.length+pad;
  }
  for(const rows of Object.values(classes))for(const row of rows){
    const f=fs.readFileSync(path.join(root,'assets/bld/'+row.key+suffix+'.glb'));
    const n=f.readUInt32LE(12),g=JSON.parse(f.toString('utf8',20,20+n));
    assert.equal(f.length,row.bytes[tier]);
    assert(g.nodes.every(x=>!x.matrix&&!x.rotation&&!x.scale&&!x.translation));
    const stream=(i,k)=>{
      const a=g.accessors[i],b=g.bufferViews[a.bufferView];
      assert(!b.byteStride&&!a.sparse&&!(b.buffer>0));
      const T=({5126:Float32Array,5121:Uint8Array,5123:Uint16Array,5125:Uint32Array})[a.componentType];
      return new T(f.buffer,f.byteOffset+28+n+(a.byteOffset||0)+(b.byteOffset||0),a.count*k);
    };
    const parts=g.meshes.flatMap(m=>m.primitives);
    const nv=parts.reduce((s,p)=>s+g.accessors[p.attributes.POSITION].count,0);
    const pos=new Float32Array(nv*3),norm=new Int8Array(nv*3),col=new Uint8Array(nv*3),lit=new Uint8Array(nv);
    const ix=new (nv>65535?Uint32Array:Uint16Array)(row.tris[tier]*3);
    let v=0,k=0;
    for(const p of parts){
      const P=stream(p.attributes.POSITION,3),N=stream(p.attributes.NORMAL,3),I=stream(p.indices,1);
      const m=g.materials[p.material],rgb=(m.pbrMetallicRoughness.baseColorFactor||[1,1,1,1]).slice(0,3).map(c=>Math.round(255*c));
      const tag=m.extras.glass?85:m.extras.lit?255:0;
      pos.set(P,3*v);
      for(let i=0;i<N.length;i++){assert(Number.isFinite(P[i])&&Number.isFinite(N[i]));norm[3*v+i]=Math.round(N[i]*127);col[3*v+i]=rgb[i%3];}
      lit.fill(tag,v,v+P.length/3);
      for(const x of I){assert(x<P.length/3);ix[k++]=v+x;}
      v+=P.length/3;
    }
    assert.equal(k,ix.length);assert.equal(v,nv);
    header.push([row.key,nv,k,bytes]);
    for(const a of [pos,norm,col,lit,ix])append(a);
  }
  const h=Buffer.from(JSON.stringify(header)), head=Buffer.alloc(4+((h.length+3)&~3),32);
  head.writeUInt32LE(h.length);h.copy(head,4);
  const packed=gzipSync(Buffer.concat([head,...pieces]),{level:7});
  console.log(tier,bytes,packed.length);
  fs.writeFileSync(path.join(out,['hi','lo','far'][tier]+'.bin'),packed);
}
fs.writeFileSync(path.join(out,'catalog.json'),JSON.stringify(meta));
