// 用既有商品图烘制商品包装，预览只读本机游戏图，不加载游戏与存档。
// 项目根目录运行 node tools/v2/market_pack.cjs，先启动本地 8765 静态服务。
const {chromium}=require('../../raw/qa1212/node_modules/playwright-core');
const fs=require('node:fs');
(async()=>{
  const browser=await chromium.launch({channel:'msedge'});
  try{
    const page=await browser.newPage();
    await page.route('**/v2/market-pack-lab',r=>r.fulfill({contentType:'text/html',body:'<body></body>'}));
    await page.goto('http://127.0.0.1:8765/v2/market-pack-lab');
    const bytes=await page.evaluate(async()=>{
      const {CATALOG}=await import('./life_catalog.js');
      const w=100,h=116,c=document.createElement('canvas');c.width=20*w;c.height=18*h;
      const g=c.getContext('2d'),pal=['#186362','#af3230','#864572','#cd6128','#224e87','#3f692d','#3c5560','#116d8b'];
      g.textAlign='center';g.imageSmoothingQuality='high';
      if(CATALOG.length>360)throw Error('扩充图集行数');
      for(let j=0;j<CATALOG.length;j++){
        const item=CATALOG[j],x=j%20*w,y=Math.floor(j/20)*h,col=pal[(j*127)%8];
        const image=new Image();image.src=item.pic;await image.decode();
        g.save();g.translate(x,y);g.fillStyle='#fff6e6';g.fillRect(0,0,w,h);
        g.fillStyle=col;g.fillRect(0,0,w,25);g.fillRect(0,112,w,4);
        g.fillStyle='#fffbf5';g.font='bold 16px "Microsoft YaHei"';g.fillText('鹭岛精选',50,19,88);
        const scale=64/Math.max(image.width,image.height);
        g.drawImage(image,50-image.width*scale/2,57-image.height*scale/2,image.width*scale,image.height*scale);
        g.fillStyle=col;g.font='bold 17px "Microsoft YaHei"';g.fillText(item.n,50,107,94);
        g.restore();
      }
      return c.toDataURL('image/webp',.95).split(',')[1];
    });
    fs.writeFileSync('assets/ui/life/market_pack.webp',Buffer.from(bytes,'base64'));
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
