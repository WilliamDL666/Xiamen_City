// 从游戏自己的商品目录烘焙包装面，商品次序必须和 hypermarket_model.shelfTickets 一致。
// 在根目录运行 node tools/v2/pack_display1010.mjs。构建只读本地游戏资产，不需要服务器。
import {readFile,writeFile} from 'node:fs/promises';
import {createRequire} from 'node:module';
import {CATALOG,productArt} from '../../v2/life_catalog.js';
const require=createRequire(import.meta.url);
const PW=process.env.PLAYWRIGHT_CORE||'../../raw/qa1212/node_modules/playwright-core';
const {chromium}=require(PW);
const out=new URL('../../assets/ui/life/market_face1010.webp',import.meta.url);
const base=new URL('../../v2/',import.meta.url);
const w=100,h=112;
if(CATALOG.length>360)throw new Error('货架图集已满，调整行列并同步 UV');
const list=await Promise.all(CATALOG.map(async item=>{
  const file=new URL(productArt(item),base);
  const bytes=await readFile(file);
  return {name:item.n,kind:item.dept,url:'data:image/jpeg;base64,'+bytes.toString('base64')};
}));
const b=await chromium.launch({channel:'msedge',args:['--disable-gpu','--mute-audio']});
try{
 const p=await b.newPage();
 const result=await p.evaluate(async({list,w,h})=>{
   const canvas=document.createElement('canvas');canvas.width=20*w;canvas.height=18*h;
   const g=canvas.getContext('2d');g.imageSmoothingQuality='high';
   const colors={veg:'#20744d',fruit:'#bf413b',meat:'#91363e',seafood:'#145576',frozen:'#306ca4',meal:'#a84735',spice:'#80233a',staple:'#765330',deli:'#a74a2a',bakery:'#714830',snack:'#be481e',drink:'#114875',local:'#a52c26',daily:'#37629b',clean:'#256b77',kitchen:'#41365c',home:'#a15746',pet:'#594c94',digital:'#252e45',dairy:'#40719e'};
   g.fillStyle='#fff5e1';g.fillRect(0,0,canvas.width,canvas.height);
   for(let t=0;t<list.length;t++){
     const {name,kind,url}=list[t],img=new Image();img.src=url;await img.decode();
     const x=t%20*w,y=Math.floor(t/20)*h,shade=colors[kind],pale=t%2?'#fff9e8':'#fffdf5';
     g.save();g.translate(x,y);g.fillStyle=shade;g.fillRect(0,0,w,h);
     g.fillStyle=pale;g.fillRect(2,2,96,108);
     // 用商品缩略图的底色延展两侧，保留商品的自然比例。
     const a=Math.min(img.naturalWidth,img.naturalHeight);
     g.drawImage(img,0,0,1,a,4,4,10,75);
     g.drawImage(img,a-1,0,1,a,86,4,10,75);
     g.drawImage(img,12,4,76,75);
     g.fillStyle=shade;g.fillRect(4,77,92,31);
     g.fillStyle=shade;g.beginPath();g.roundRect(4,4,35,12,2);g.fill();
     g.font='bold 9px Arial';g.textAlign='center';g.fillStyle=pale;g.fillText('LUYU',21.5,13);
     g.font='bold 17px Microsoft YaHei, sans-serif';g.fillText(name,50,99,87);
     g.restore();
   }
   return canvas.toDataURL('image/webp',.935).split(',')[1];
 },{list,w,h});
 const bytes=Buffer.from(result,'base64');if(bytes.toString('ascii',8,12)!=='WEBP')throw Error('编码失败');
 await writeFile(out,bytes);
 console.log(list.length+' 个包装正面 · '+20*w+' × '+18*h+' · '+bytes.length+' B');
}finally{await b.close()}
