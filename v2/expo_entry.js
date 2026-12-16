// 中央飞碟仍为原有 Blender 主体，按同一底标高补真实入口节奏和夜景。
// 采光带贴在环形玻璃鼓座外侧，灯带贴着退台外缘。
const cream='#fff7e3',blue='#174968',aluminium='#d2dfe1',sand='#b69b77';
const tau=Math.PI*2;
function rondel(q,r,y,h,c,g,n=80){
  const p=(j,Y)=>[Math.sin(j*tau/n)*r,Y,4+Math.cos(j*tau/n)*r];
  for(let j=0;j<n;j++)q.face([p(j,y),p(j+1,y),p(j+1,y+h),p(j,y+h)],c,g);
}
function lightbox(sign,x,y,red){
  // 两侧幕墙外的展讯灯箱。海、岸和飞鸟用矢量绘制，底板与门牌共用图集。
  const title=red?'鹭岛风物':'山海之间';
  sign(x,y+3.731,75.075,6.851,2.518,title,'',red?'#ac4429':'#193e61',cream,0,(g,w,h)=>{
    const colors=red?['#e56131','#b0392b','#682933','#ffda85']:['#408fa9','#206077','#18405f','#74cdc3'];
    g.fillStyle=colors[1];g.fillRect(0,0,w,h);
    g.fillStyle=colors[3];g.beginPath();g.arc(w*.787,h*.366,h*.307,0,tau);g.fill();
    for(let n=0;n<3;n++){
      g.beginPath();g.moveTo(0,h);
      for(let j=0;j<=20;j++)g.lineTo(w*j/20,h*(.421+.181*n+.104*Math.sin(j*.57+n)));
      g.lineTo(w,h);g.closePath();g.fillStyle=colors[n];g.fill();
    }
    g.strokeStyle=cream;g.lineWidth=2;g.strokeRect(7,7,w-14,h-14);
    g.fillStyle=cream;g.font='bold 47px "Microsoft YaHei",sans-serif';
    g.fillText(title,28,61,252);
    g.font='bold 24px "Microsoft YaHei",sans-serif';g.fillText('厦门城市影像展',31,102,238);
    g.lineWidth=4;
    for(let i=0;i<3;i++){
      const x=286+i*52,y=36+Math.sin(i*2)*16;
      g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x+13,y-5,x+20,y+6);g.quadraticCurveTo(x+30,y-3,x+41,y-2);g.stroke();
    }
  });
}
function lobby(k,y){
  const {q,fine:f,sign,stop}=k;
  q.at(0,y,0);f.at(0,y,0);
  rondel(q,77.41,44.62,1.41,'#e7eee9','#ffd688');
  rondel(q,77.321,46.328,.23,cream,1.43);
  rondel(q,36.93,23.7,.34,cream,'#fad991');
  rondel(q,36.93,28.47,.29,cream,'#f6c990');
  for(let j=0;j<72;j++){
    const a=j*tau/72,c=Math.cos(a),s=Math.sin(a);
    f.beam([60.9*s,38.867,4+60.9*c],[76.684*s,43.525,4+76.684*c],.152,aluminium,j%4===0?'#ffd598':'#aa926f');
  }
  // 主厅十二个开间，中央五樘门与原 Blender 门套的 9.5 米柱距对齐。
  for(let j=0;j<12;j++){
    const x=-53.25+j*9.5;
    if(j>=4&&j<=8){
      q.box(x,2.22,75.141,6.15,4.44,.36,aluminium,.28);
      q.box(x,4.753,75.515,6.72,.76,1.257,blue,.42);
      f.box(x,4.397,76.075,6.38,.093,.151,'#ffe5ac',1.29);
      for(let i=-1;i<=1;i++){
        const u=x+i*1.944;
        q.panel(u,2.207,75.344,1.864,4.142,'#194665',i?'#815e3f':'#705440');
        f.box(u,1.827,75.363,.05,3.442,.062,aluminium,.4);
        f.box(u,3.518,75.367,1.928,.091,.083,aluminium,.39);
        f.panel(u,1.342,75.377,1.889,.145,'#accece',.38);
        for(const d of [-1,1])f.box(u+d*.144,1.116,75.427,.054,.844,.088,'#eecc95',.63);
      }
      f.box(x,.128,75.555,6.13,.091,.57,'#9aa4ac',.15);
      sign(x,y+4.738,76.164,5.95,.611,'C3   中央大厅   '+(j-3)+'号门','',blue,cream,0);
    }else{
      // 门旁蓝色通高分格玻璃与嵌入式海报窗
      q.panel(x,3.737,74.789,6.9,7.306,j%2?'#275476':'#316792','#4d6064');
      for(let t=0;t<4;t++)f.box(x+(t-1.5)*1.775,3.732,74.841,.068,7.258,.091,aluminium,.31);
      for(let t=1;t<=3;t++)f.box(x,t*1.871,74.873,6.871,.075,.097,aluminium,.3);
      if(j===2||j===10){
        q.box(x,3.731,74.95,7.168,2.847,.218,cream,.465);
        lightbox(sign,x,y,j===2);
      }
    }
    stop(x-4.75,75.4,1.62,1.62,y-.43,y+21);
  }
  stop(56,75.4,1.62,1.62,y-.4,y+21);
  // 屋名在原檐口后方立体支架上，红底衬黄铜描边，透明底可见天空和屋盖。
  const title='厦门国际会议展览中心';
  for(const h of [24.345,26.321])q.box(0,h,74.78,63.07,.206,.197,'#5f7b88',.11);
  for(let j=0;j<11;j++)q.box((j-5)*6.15,24.739,74.896,.215,3.501,.257,'#5a7382',.17);
  for(const [ink,z,dx,dy] of [['#77251d',75.21,.12,-.13],['#e23e20',75.265,0,0]]){
    sign(dx,y+25.57+dy,z,64.178,5.746,title,'',null,ink,0,(g,w,h)=>{
      g.textAlign='center';g.textBaseline='middle';g.font='900 99px "Microsoft YaHei","SimHei",sans-serif';
      g.lineJoin='round';g.strokeStyle='#ffe3ac';g.lineWidth=4;g.fillStyle=ink;
      Array.from(title).forEach((ch,i)=>{
        const x=w*(i+.5)/title.length;
        g.strokeText(ch,x,h*.506,w/title.length*.835);g.fillText(ch,x,h*.506,w/title.length*.835);
      });
    });
  }
  // 原门棚中心有一根柱，导览点对准右侧门洞，在伞廊与主厅之间留出转身空间。
  q.box(0,11.927,88.735,96.253,.49,.549,'#e0cbad','#efbf83');
  q.box(0,11.557,88.625,96.358,.149,.334,'#fff3c9',1.42);
  for(let j=-4;j<=4;j++){
    const x=j*11;
    stop(x,87.4,.441,.441,y-.51,y+12);
    q.pole(x,.504,87.4,.456,1.074,'#728a99',.23,12);
    q.pole(x,.97,87.4,.467,.103,cream,.86,12);
    q.box(x,12.161,81.03,.495,.341,13.57,'#8ca6ae',.26);
    for(const v of [78.5,83.266])f.pole(x,11.941,v,.311,.117,'#ffecb1',1.61,12);
    if(j===4)continue;
    f.box(x+5.5,12.002,83.266,9.4,.108,.17,'#ffe6ab',1.29);
    f.box(x+5.5,12,79,9.4,.137,.163,'#ffe6ab',1.19);
    f.beam([x,9.343,87.4],[x+2.78,11.802,87.4],.28,aluminium,.31);
    f.beam([x+11,9.343,87.4],[x+8.22,11.802,87.4],.28,aluminium,.31);
  }
  for(const x of [-36,36]){
    q.box(x,7.24,87.124,10.22,2.206,.43,blue,.22);
    for(const s of [-1,1])q.box(x+s*3.79,9.978,87.124,.097,3.38,.107,'#536d7c',.22);
    const t=x<0?'←  B 馆   ·   C5':'C1   ·   A 馆  →';
    sign(x,y+7.26,87.36,9.96,2.008,t,'',blue,cream,0);
  }
  q.at();f.at();
}
function wing(k,y,side){
  const {q,fine:f,sign,stop}=k;
  q.at(0,y,0);f.at(0,y,0);
  for(let j=0;j<3;j++){
    const front=58-[6,12.5,19][j]+1.31,outer=211-[6,12.5,19][j]*.6;
    const a=62,b=outer+1.18;
    q.box(side*(a+b)/2,18.833+j*5,front,b-a,.246,.27,cream,'#fdd18b');
    q.box(side*(a+b)/2,18.833+j*5,front-139.99+2*[6,12.5,19][j]-2.62,b-a,.244,.27,cream,'#e3bc89');
    q.box(side*(b+.143),18.833+j*5,-12,.247,.23,front*2+24,cream,'#e6bf8b');
  }
  for(const v of [58,-82]){
    const front=v===58,sg=front?1:-1;
    q.box(side*136.5,10.645,v+sg*8.739,145.44,.177,.291,cream,'#ffc576');
    q.box(side*136.5,13.988,v+sg*2.27,147.82,.232,.327,cream,'#f9d293');
    for(let j=0;j<12;j++){
      const x=side*(68+j*12);
      // 侧翼沿街廊柱，原主楼正负两翼柱脚相差 5 米。
      const shaft=side===1?x:x-5;
      stop(shaft,v+sg*1.4,1.3,1.3,y-.37,y+14);
      q.pole(shaft,.546,v+sg*1.4,.788,1.155,shadowBlue,.23,10);
      if(!front)continue;
      for(let t=1;t<6;t++)f.box(x,t*2.124,v+.036,12,.082,.107,aluminium,.35);
      f.box(x,10.815,62.796,9.542,.184,.157,'#fff4c8',1.37);
      if(j!==2&&j!==8)continue;
      const u=shaft+5,ID=side>0?(j===2?'C2':'C1'):(j===2?'C4':'C5');
      q.box(u,3.261,58.429,9.389,6.468,.392,aluminium,.31);
      for(let b=0;b<5;b++){
        const c=u+(b-2)*1.772;
        q.panel(c,3.126,58.645,1.713,5.899,'#1c4161','#685143');
        f.box(c,3.273,58.703,1.749,.082,.11,aluminium,.23);
        f.box(c,1.745,58.695,.071,3.39,.112,aluminium,.27);
        for(const a of [-.131,.131])f.box(c+a,1.212,58.829,.061,.831,.092,sand,.42);
      }
      q.box(u,7.26,58.396,4.94,1.379,.553,shadowBlue,.2);
      sign(u,y+7.26,58.692,4.753,1.235,ID+' 展厅','','#bc4124',cream,0);
    }
  }
  q.at();f.at();
}
const shadowBlue='#537285';
export function expoEntry(k,y){
  lobby(k,y);wing(k,y,1);wing(k,y,-1);
}
