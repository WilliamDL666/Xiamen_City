// 玻璃后景与招牌共用图集。只用于外观楼，室内玩法仍由对应的独立场景管理。
export function entryViews(g){
  const rect=(c,...a)=>{g.fillStyle=c;g.fillRect(...a)};
  function poly(c,...p){
    g.fillStyle=c;g.beginPath();for(let i=0;i<p.length;i+=2)g.lineTo(p[i],p[i+1]);g.closePath();g.fill();
  }
  const disc=(x,y,a,b,c)=>{g.fillStyle=c;g.beginPath();g.ellipse(x,y,a,b,0,0,Math.PI*2);g.fill()};
  const grad=(a,b,y=0,t=384)=>{const q=g.createLinearGradient(0,y,0,t);q.addColorStop(0,a);q.addColorStop(1,b);return q};
  for(let j=0;j<8;j++){
    const fine=j===2||j===3,biz=j===5,shop=j>=6,cream='#fff0c3';
    const [top,base,wall,wood]=[
      ['#6b4a39','#bb8960','#ba9b78','#56342a'],['#557280','#c1cbc3','#9db9b8','#414447'],
      ['#61413c','#e5c498','#896357','#3b2927'],['#746053','#f7e5bf','#bea586','#655349'],
      ['#784936','#e5c49c','#b07d59','#78372b'],['#38546c','#b4c8cc','#7092a3','#26445e'],
      ['#6a4541','#ffdfbc','#c98264','#7b362b'],['#4b7374','#e4edd5','#95bba1','#325147']
    ][j];
    g.save();g.translate((j%2)*512,448+384*(j>>1));g.beginPath();g.rect(0,0,512,384);g.clip();
    rect(grad(top,wall,30,255),0,0,512,384);
    poly(grad(base,top,245,384),0,384,0,357,144,245,368,245,512,357,512,384);
    poly(grad(top,wall,0,96),0,0,512,0,368,96,144,96);
    for(let k=0;k<9;k++)poly('#241a1d40',144+k*28,245,145+k*28,245,-26+k*71,384,-28+k*71,384);
    for(const y of [252,270,303,354])rect('#241a1d44',0,y,512,2);
    for(const side of [0,1]){
      g.save();if(side){g.translate(512,0);g.scale(-1,1)}
      poly(grad(wall,top,130,332),0,0,144,96,144,245,0,357);
      for(const x of [12,64,104,137]){
        rect(wood,x,x*.66,9,354-1.44*x);rect('#ffde91',x+1,x*.66+14,1.75,290-1.18*x);
        disc(x+70,x*.54+8,13-x*.052,5-x*.017,cream);
      }
      g.restore();
    }
    if(shop){
      const goods=['#cc4939','#ff8e38','#f4cf73','#79ba77','#63bdd5','#d1714e','#fce7d0'];
      if(j===6){
        rect(wood,139,89,234,165);rect('#f8c995',144,96,224,145);
        for(let i=0;i<6;i++){
          const x=162+37*i,h=142+14*(i%3);
          rect('#3c2928',x-1,99,2,h-99);
          disc(x,h,13,7,cream);disc(x,h+20,7,14,['#ce6247','#fea842','#eba05c'][i%3]);
        }
        rect(wood,120,205,272,45);rect(cream,118,205,276,4);
      }
      for(const s of j===7?[0,1,2]:[0,2]){
        const x=[5,149,367][s],w=s===1?214:140,y=s===1?122:93,dy=s===1?33:56;
        rect(wood,x,y,w,dy*4);
        for(let i=0;i<4;i++){
          const v=y+dy*i;rect('#ffdfa3',x,v,w,4);
          for(let k=0;k<12;k++){
            const u=x+6+k*(w-10)/12,ht=(.42+.25*Math.cos(i*27+k*33)**2)*dy;
            rect(goods[(i+Math.floor(k/2)+s)%7],u,v+dy-ht-3,w*.067,ht);rect(cream,u,v+dy-ht*.6,w*.067,ht*.22);
          }
        }
      }
    }else if(fine||biz){
      rect(wood,144,96,224,150);
      for(let i=0;i<20;i++)rect('#ffc78848',148+i*11,98,3,140);
      rect(wall,201,99,110,117);
      for(let i=0;i<5;i++)rect(cream,216+i*16,137+Math.abs(i-2)*4,12,29-Math.abs(i-2)*7);
      rect(top,193,199,143,61);rect(base,204,205,119,50);
      rect(cream,188,196,154,6);rect(wood,217,180,24,16);
      if(biz)for(let k=0;k<3;k++){rect('#88989c',144+k*82,217,20,73);rect('#63ded2',144+k*82,219,20,6)}
      else for(const x of [76,363]){rect('#96634c',x,221,82,64);rect('#edb687',x+6,226,70,38);rect('#ffd495',x,265,82,13)}
    }else if(j===4){
      for(let k=0;k<2;k++){
        const x=142+k*114;rect(wood,x,92,112,171);
        rect('#b6653a',x+10,104,88,146);
        for(const y of [112,211])rect('#7d3924',x+19,y,70,y<200?89:31);
        disc(x+(k?22:91),190,5,8,cream);
      }
    }else{
      rect(wood,144,90,224,161);rect(wall,162,99,181,119);
      for(let i=0;i<10;i++){
        rect(top,207-7*i,147+11*i,115,12);rect(base,207-7*i,147+11*i,115,4);
      }
      poly(wood,250,247,321,142,321,124,250,229);
      for(const x of [176,304])rect(cream,x,110,9,28);
    }
    if(!shop)for(const x of [115,394]){
      poly(wood,x-19,229,x+20,229,x+13,281,x-14,281);
      for(let i=0;i<7;i++){
        const v=Math.sin(i*2.4)*32;
        poly(i%2?'#4a9264':'#255840',x,233,x+v-14,201,x+v,142+Math.abs(v),x+v+7,192);
      }
    }
    rect(grad('#6abcff4a','#26476344'),0,0,512,384);
    for(const [x,w] of [[119,41],[168,8],[429,74],[513,13]])poly('#ddfaff26',x,0,x+w,0,x+w-172,384,x-172,384);
    rect('#ffffff42',0,220,512,8);rect('#ffffff80',0,231,512,2);
    g.restore();
  }
}
