// 帝景苑休闲层，一张共用细节图集。键帽逐颗落位，座舱按腰背曲线收分。
// 玻璃反光只绘在机箱侧板，城市夜景仍由窗外实景提供。
const pi=Math.PI,half=pi/2;
const dark='#111a2a',navy='#25384e',lit='#fff1c7',gold='#dba46a',wood='#653c30',milk='#eee1c8';
function atlas(T){
  const size=1024,cv=document.createElement('canvas');cv.width=cv.height=size;
  const q=cv.getContext('2d');
  const rect=(x,y,w,h,c)=>{q.fillStyle=c;q.fillRect(x,y,w,h)};
  const disk=(x,y,r,c)=>{q.fillStyle=c;q.beginPath();q.arc(x,y,r,0,2*pi);q.fill()};
  const grad=(x,y,w,h,...colors)=>{
    const g=q.createLinearGradient(x,y,x+w,y+h);
    colors.forEach((c,i)=>g.addColorStop(i/(colors.length-1),c));
    return g;
  };
  const text=(s,x,y,px,c)=>{q.textAlign='center';q.textBaseline='middle';q.font='bold '+px+'px Arial';q.fillStyle=c;q.fillText(s,x,y)};
  const line=(x,y,u,v,c,w=1)=>{q.lineWidth=w;q.strokeStyle=c;q.beginPath();q.moveTo(x,y);q.lineTo(u,v);q.stroke()};
  rect(0,0,size,size,dark);
  // 0..560,0..240 机械键盘键帽。单独印字、背光和倒角，键缝保留实际深度。
  const keys=['ESC 1 2 3 4 5 6 7 8 9 0 - + ←','TAB Q W E R T Y U I O P [ ] |','CAP A S D F G H J K L : " ↵ ↑','⇧ Z X C V B N M < > ? ← ↓ →','CTL ◇ ALT — · · · · · · FN ALT ◆ CTL'];
  keys.forEach((row,j)=>row.split(' ').forEach((s,i)=>{
    const x=i*40,y=j*48,w=s==='—'?280:40;
    if(s==='·')return;
    const blue='WASD'.split('').includes(s),light=blue||(j===4&&i===3)||!i;
    rect(x,y,w,48,grad(x,y,0,48,...(blue?['#adfbfe','#50c6ca']:light?['#fff6e1','#edb375']:['#728193','#2f4158'])));
    text(s,x+w/2,y+23,s.length>1?15:27,light?'#163245':'#f7fcff');
  }));
  function fan(x,y,r){
    q.save();q.translate(x,y);q.scale(r/100,r/100);
    disk(0,0,101,'#101a2e');
    disk(0,0,97,grad(-67,-79,142,137,'#ffcd71','#fa759f','#a56dff','#77ebff','#c3fdff'));
    disk(0,0,91,lit);disk(0,0,88,'#172b43');
    for(let i=0;i<9;i++){
      q.rotate(pi*2/9);
      q.beginPath();q.moveTo(14,-10);q.quadraticCurveTo(44,-61,72,-47);
      q.lineTo(86,-12);q.quadraticCurveTo(54,-28,20,8);q.closePath();
      q.fillStyle=grad(20,0,57,-28,'#1f4163','#577ba6','#8cdfff');q.fill();
    }
    disk(0,0,23,'#8fa8c4');disk(0,0,20,'#1c2b48');text('✧',0,0,31,lit);
    q.restore();
  }
  // 侧透板、铜管冷排、内存、显卡和线束。前置双风扇与台式音箱复用同一组 UV。
  rect(0,256,512,512,grad(0,256,430,512,'#102338','#060c18','#373e60','#090e1f'));
  for(let i=0;i<24;i++){
    rect(110+i*11,291,5,121,'#324762');
    rect(109+i*11,292,2,110,'#5e6980');
  }
  for(let i=0;i<4;i++)rect(264+i*21,338,11,158,grad(0,338,0,158,'#f8c76a','#fd71b2','#7ff9ff'));
  fan(72,367,59);fan(408,377,73);fan(408,543,73);
  for(let i=0;i<2;i++){
    q.beginPath();q.moveTo(99,283+i*17);q.bezierCurveTo(246,290+i*25,218,450,171,430+i*21);
    q.strokeStyle='#0f1729';q.lineWidth=17;q.stroke();
    q.strokeStyle='#6287b6';q.lineWidth=4;q.stroke();
  }
  disk(170,448,59,'#182434');disk(170,448,47,'#8acbea');disk(170,448,39,dark);text('36°',170,448,28,'#f4edd9');
  rect(20,523,297,77,'#455877');rect(24,527,288,68,dark);rect(25,534,284,6,'#60afff');
  text('A U R O R A   /   08',165,565,18,milk);
  for(let i=0;i<18;i++)rect(27+i*18,629,9,84,'#3c506d');
  rect(26,704,449,7,'#b381fb');
  for(let i=0;i<2;i++)line(50+i*84,753,409+i*84,260,'#c7faff19',i?18:105);
  fan(658,129,116);
  for(let r=110;r>0;r-=5)disk(902,127,r,grad(819,49,166,156,r%10?'#283c58':'#19232e','#0a101b'));
  disk(902,127,49,grad(884,80,35,89,'#f1e2c5','#946b35','#ffcf82'));
  // 真皮打孔与双线菱格，边缘加滚边暗部。
  rect(512,256,512,512,grad(512,256,512,0,'#091627','#3b5571','#203c57','#284964','#071123'));
  for(let i=-7;i<=8;i++)for(let s of [-1,1]){
    const u=512+i*82;
    q.save();q.beginPath();q.rect(512,256,512,512);q.clip();
    line(u,256,u+410*s,768,'#071327a0',8);
    line(u+3,256,u+410*s+3,768,'#7c9ab9',2);q.restore();
  }
  for(let x=520;x<1024;x+=9)for(let y=260;y<768;y+=9)rect(x,y,2,2,'#04081670');
  for(let x of [533,1001])for(let y=268;y<759;y+=11)rect(x,y,3,6,'#ffdb9f');
  rect(0,768,1024,256,grad(0,768,0,256,'#233344','#121a2f','#263c51'));
  for(let x=4;x<1024;x+=12)for(let y=771;y<1024;y+=11)rect(x,y,6,6,'#0a1422');
  for(let i=0;i<4;i++){
    const x=128+256*i;
    text('0'+(i+1),x,874,141,'#fdf0d4');text('L  U  Y  U    /    P  C',x,987,19,gold);
    rect(x-67,950,134,3,'#79d3e0');
  }
  const verts=[],uv=[],ix=[];
  // xy 为图集左上角。正面向 +z，水平面向 +y。
  function face([u,v,w,h],x,y,z,a,b,angle=0,flat=false){
    const cs=Math.cos(angle),sn=Math.sin(angle),n=verts.length/3;
    for(const [i,j] of [[0,0],[1,0],[1,1],[0,1]]){
      const dx=(i-.5)*a,dy=(j-.5)*b;
      verts.push(x+dx*cs-(flat?dy*sn:0),y+(flat?0:dy),z-dx*sn-(flat?dy*cs:0));
      uv.push((u+i*w)/size,1-(v+(1-j)*h)/size);
    }
    ix.push(n,n+1,n+2,n,n+2,n+3);
  }
  function mesh(){
    const tex=new T.CanvasTexture(cv);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(verts,3));
    geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(ix);
    const m=new T.MeshBasicMaterial({map:tex,side:T.DoubleSide,toneMapped:false});
    m.userData.noToy=true;
    const detail=new T.Mesh(geo,m);detail.name='帝景苑 · 休闲层细节';return detail;
  }
  return {face,mesh};
}

export function club(T,plan,H,row){
  const {face,mesh}=atlas(T);
  const {k,p,rug,frame,flask,ht,hs}=plan;
  const {box:b,oval:o,tube:c,turn:v}=k;
  const quilt=[520,263,497,496];
  for(const [i,{x,z}] of row.entries()){
    const mx=x-.084,tx=x+.739,f=z+1.044,accent=['#81eada','#fdc086','#b6abed','#7bd7e3'][i];
    face([6,262,500,498],tx-.125,1.024,z-.05,.39,.406,-half);
    for(const s of [-1,1]){
      b(tx-.127,.818,z-.05+s*.201,.014,.41,.011,navy);
      for(const y of [.818,1.226])b(tx-.13,y,z-.05+s*.198,.013,.008,.009,gold);
      const dx=mx+.473*s;
      for(const [y,w] of [[.867,.099],[.97,.047]])face([791,16,222,222],dx,y,z-.172,w,w);
      b(dx,.8,z-.174,.092,.005,.013,accent);
    }
    for(const y of [.91,1.10])face([548,19,220,220],tx,y,z+.179,.187,.187);
    b(tx-.128,.816,z-.05,.008,.006,.388,accent);
    b(tx-.128,1.228,z-.05,.008,.006,.388,accent);
    b(mx,.802,z+.142,.505,.017,.199,dark);
    b(mx,.812,z+.242,.489,.005,.004,accent);
    for(let j=0;j<5;j++)for(let t=0;t<14;t++){
      if(j===4&&t>3&&t<10)continue;
      const n=j===4&&t===3?7:1;
      const u=mx+(.5*n+t-7)*.035,d=z+.067+j*.036,h=.832+(4-j)*.0017,w=.035*n-.004;
      b(u,.819,d,w,h-.819,.031,navy);
      face([40*t+2,j*48+2,40*n-4,44],u,h+.001,d,w-.003,.029,0,true);
    }
    for(let s of [-1,1]){
      b(x+.34+s*.024,.83,z+.156,.002,.005,.072,accent);
      b(x+s*.569,.803,z+.147,.003,.001,.466,accent);
    }
    b(x-.01,.803,z+.389,1.15,.001,.004,accent);
    // 头枕、肩翼、腰托、坐垫和五星底盘。保留第一人称视点。
    v(x,.491,f+.301,[[.195,0,navy],[.235,.14,dark],[.229,.386,navy],[.314,.622,dark],[.307,.723,navy],[.172,.843,dark],[.141,.956,navy],[0,.965,dark]],18,.34);
    b(x,.641,f+.39,.357,.54,.049,dark);
    face(quilt,x,.914,f+.417,.339,.503);
    face(quilt,x,.914,f+.189,.324,.483,pi);
    b(x,1.195,f+.392,.231,.231,.023,navy);
    face([256*i+7,776,242,241],x,1.309,f+.406,.216,.214);
    o(x,1.309,f+.219,.19,.099,.068,navy,12);
    for(const s of [-1,1]){
      v(x,.548,f+.28,[[.066,0,dark,1,s*.221],[.075,.157,navy,1,s*.211],[.046,.386,dark,1,s*.205],[.075,.557,navy,1,s*.263],[.068,.642,navy,1,s*.258],[.03,.772,dark,1,s*.161]],12,1.83);
      for(let j=0;j<6;j++)b(x+s*(.209+.018*Math.abs(j-2)),.641+.078*j,f+.405,.021,.067,.009,j===0?gold:accent);
      o(x+s*.289,.545,f-.004,.066,.087,.261,navy,12);
      b(x+s*.307,.442,f,.043,.21,.082,navy);
      b(x+s*.326,.655,f,.084,.019,.311,accent);
    }
    c(x,.144,f,.076,.133,dark);
    c(x,.268,f,.078,.016,accent);
  }
  // 西墙木质声学扩散体。避免画面、机组和投篮区相互遮挡。
  for(let j=0;j<4;j++){
    const z=-18.99-j;
    for(let t=0;t<9;t++){
      const u=z-.443+t*.108;
      b(6.735,.172,u,.062+.106*Math.cos(t*3.6)**2,3.66,.086,t%3?wood:navy);
    }
    b(6.78,3.742,z,.171,.026,.94,lit);
  }
  // 客卧电视背景墙分为书架、石材和通顶壁柜。
  rug(3,-.773,19.883,5.54,3.982);
  for(const z of [14.28,15.69,17.10,18.51,19.92]){
    b(6.347,.01,z,.063,H-.14,1.408,wood);
    p(z<16?5:7,6.307,H/2,z,1.397,H-.196,-half);
    b(6.264,.06,z+.679,.066,H-.197,.025,gold);
    if(z>16){
      for(let j=0;j<5;j++){
        const y=.278+.665*j;
        b(6.164,y,z,.336,.041,1.36,wood);
        b(6.003,y,z,.021,.022,1.32,lit);
        if(j%2)for(let t=0;t<8;t++)b(6.151,y+.043,z-.466+.087*t,.262,.237+(t%3)*.037,.076,[navy,wood,gold,milk][t%4]);
        else v(6.152,y+.043,z,[[.086,0,wood],[.14,.143,navy],[.047,.294,navy],[.047,.356,gold],[0,.357,dark]]);
      }
    }
  }
  b(6.051,.511,15,.135,.119,1.546,navy);
  for(let s of [-1,1]){
    const x=s*5.51;
    b(x,1.227,hs-.726,1.127,.088,.061,gold);
    for(let j=0;j<8;j++)c(x-.434+j*.126,.073,hs-.674,.084,H-.51,j%2?'#327477':'#205059',9,1.31);
    for(let j=0;j<3;j++)c(x-s*(.551+j*.079),.061,hs-.649,.051,H-.481,j%2?milk:'#bf9d75',7,1.47);
  }
  function lounge(x,z,angle,width){
    const cs=Math.cos(angle),sn=Math.sin(angle);
    const box=(dx,y,dz,w,h,d,col)=>b(x+cs*dx+sn*dz,y,z+cs*dz-sn*dx,w,h,d,col,angle);
    box(0,.03,0,width-.07,.12,width-.082,wood);
    box(0,.13,0,width+.01,.022,width+.01,gold);
    box(0,.121,-width*.5-.022,width,.842,.056,navy);
    face(quilt,x-sn*(width*.5+.053),.598,z-cs*(width*.5+.053),width-.091,.619,pi+angle);
    for(const s of [-1,1]){
      box(s*width*.5,.133,0,.1,.477,width+.03,navy);
      box(s*width*.5,.582,0,.103,.026,width+.033,gold);
      box(s*width*.5,.608,0,.109,.069,width+.031,'#347077');
    }
    o(x,.446,z,cs?.324:.361,.082,cs?.313:.345,'#38777b',11);
  }
  for(const x of [-2.2,0])lounge(x,21.05,0,.701);
  for(const z of [-3.4,-1.4,2.6,4.6])lounge(15.6,z,half,.8);
  for(const z of [-2.4,3.6])k.latte(15.48,.546,z-.139);
  for(const z of [-4.9,6.2]){
    for(let i=0;i<10;i++)c(ht-.584,.076,z-.551+i*.13,.113,H-.637,i%2?navy:'#3b6674',8,.716);
    b(ht-.713,1.245,z,.052,.077,1.29,gold);
  }
  // 背柜沿真实置物层板加铜收边、酒标和暖白灯轨。
  for(let j=0;j<9;j++){
    b(6.446,.129,-4.364+j*.844,.046,.759,.821,j%2?wood:navy);
    b(6.481,.761,-4.364+j*.844,.023,.026,.338,gold);
    b(6.178,1,-4.504+j*.9,.341,1.926,.018,gold);
  }
  for(let h of [1.45,1.95,2.45,2.925]){
    b(6.34,h,-1,.064,.028,7.264,gold);
    b(6.329,h-.015,-1,.043,.015,7.224,lit);
    if(h<2.9)for(let i=0;i<35;i++)b(6.197,h+.089,-4.4+.2*i,.008,.084,.058,i%3?milk:gold);
  }
  return mesh();
}
