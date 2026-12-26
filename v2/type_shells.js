// 体块与分级模型共用地图分类。仅在启动时给现有立面纹理指定按米计算的重复周期，
// 不增加纹理层、材质、顶点属性或绘制批次。配色取自分类模型的主墙和屋面。
// 第一组数值为开间，第二组为层高。每类以固定种子选择一款，切换远近时不重抽。
const types = {
  oldres: [
    ['low',0,3.45,2.9,0xc8baa5,0x979587],
    ['low',3,3.15,2.9,0xe1d9c6,0xafa799],
    ['mid',3,3.10,3.0,0xcfa78d,0xa2998c],
  ],
  res: [
    ['mid',0,3.5,3.05,0xe6e0d3,0xb7b4aa],
    ['res',0,3.4,3.0,0xd6c4ac,0xadaaa5],
    ['res',2,3.2,3.0,0xdedcd4,0xbab7b1],
  ],
  better: [
    ['mid',2,3.85,3.15,0xe9e1d2,0xb5b3af],
    ['res',1,3.95,3.25,0xc9bca6,0xa8afb4],
    ['res',3,3.65,3.15,0xd2ccc1,0xb8b1a4],
  ],
  lux: [
    ['res',1,4.60,3.5,0xbaa380,0x918980],
    ['office',2,2.12,3.6,0xead9bb,0x9b9488],
    ['mid',2,4.35,3.5,0xd2b792,0xb3a799],
  ],
  seaview: [
    ['office',3,2.36,3.55,0xe8eeeb,0xb3c5ca],
    ['res',1,5.15,3.5,0xe4e7e4,0xa7b9bf],
    ['office',3,2.78,3.65,0xc9d9df,0x91aeb7],
  ],
  villa: [
    ['villa',1,3.7,3.8,0xf1e5cc,0xb37455],
    ['villa',2,3.4,3.45,0xb86c51,0xad5d44],
    ['villa',0,3.65,3.6,0xd5ae87,0x975644],
  ],
  village: [
    ['low',1,3.05,2.95,0xc8b298,0x919698],
    ['low',2,2.90,3.0,0xd7c9b9,0x8f9da3],
    ['low',1,3.35,3.0,0xb9755f,0x947b6f],
  ],
  office: [
    ['office',0,1.42,3.65,0xbccad1,0x8697a3],
    ['office',1,1.70,3.75,0xcbdbdf,0x96a9b1],
    ['office',0,1.95,3.9,0x9fb4c5,0x8295a4],
  ],
  mall: [
    ['mid',1,7.50,4.9,0xd5c7aa,0xd3cab8],
    ['mid',1,9.20,5.2,0xeae1cf,0xd5cec0],
    ['office',3,3.8,5.2,0xcebda4,0xcac2b3],
  ],
  market: [
    ['shop',0,6.5,4.2,0xbfd4c6,0x98a9a2],
    ['shop',1,7.0,4.25,0xe3d2c5,0xd7c7ae],
    ['shop',2,6.0,5.4,0xe6d3b3,0xba694f],
  ],
  factory: [
    ['office',2,3.65,6.9,0xc7d1d8,0x7292a9],
    ['office',2,4.80,8.3,0xb3c2c8,0x89a5ad],
    ['office',2,2.70,4.5,0xd6dcda,0x92a5b5],
    ['mid',1,5.45,4.3,0xc3cace,0x98a5ac],
  ],
};

export function makeTypeShells(THREE, materials, shops) {
  const variants=Object.create(null);
  for(const [kind,rows] of Object.entries(types)){
    variants[kind]=rows.map(([family,index,bay,floor,color,roof])=>{
      const mat=family==='shop'?shops[index]:materials[family][index];
      const [columns,levels]=mat.userData.F.cells;
      return {
        mat,tw:columns*bay,th:levels*floor,color,roof:new THREE.Color(roof).toArray(),
        // 不让仓库、商场和写字楼被街景补上住宅阳台、晾衣架或坡顶。
        flat:kind==='factory'||kind==='mall'||kind==='market'||kind==='office',
        storefront:kind==='mall',
        shop:family==='shop',
      };
    });
  }
  return bd=>{
    const options=variants[bd.__kind];
    if(!options)return null;
    // 同为厂房，单层大跨和楼层式研发楼采用不同的窗带密度。
    const i=Math.floor((bd.__row??bd.k)*997);
    if(bd.__kind==='factory')return options[(bd.h>=14?2:0)+i%2];
    return options[i%options.length];
  };
}
