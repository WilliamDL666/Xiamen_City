// 岛屿电竞网咖。入口为原点，宽 28 米、进深 21 米。楼座与商务中心共用实例化工具。
const cream=0xf5ebd7, plaster=0xfff7eb, lamp=0xffe6b3, oak=0xd59a62, walnut=0x84553a,
 bark=0x5c3c2e, brass=0xc99750, emerald=0x194f49, moss=0x33756c, clay=0xc26742,
 charcoal=0x242829, carbon=0x10181b, felt=0x586266, ivory=0xfffbed, rust=0xe07d48;
const fonts='"Microsoft YaHei","PingFang SC",Arial,sans-serif';
function txt(g,s,x,y,n,c,align='left'){
 g.textAlign=align;g.textBaseline='middle';g.fillStyle=c;g.font='bold '+n+'px '+fonts;g.fillText(s,x,y);
}
function disc(g,x,y,r,c){g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fill()}
function shape(g,c,...pts){
 g.beginPath();g.moveTo(...pts[0]);for(const pt of pts.slice(1))g.lineTo(...pt);g.closePath();g.fillStyle=c;g.fill();
}
// 日出、双帆与海浪。外招与内墙沿用同一套图形。
function wordmark(k,x,y,z,w,h){
 k.image('island-brand'+w,x,y,z,w,h,(g,W,H)=>{
  g.fillStyle='#153e37';g.fillRect(0,0,W,H);
  const u=H*.48;
  disc(g,1.21*u,H*.48,.735*u,'#e4964d');
  shape(g,'#fff0d2',[u*.45,u*1.27],[u*1.17,u*.32],[u*1.15,u*1.27]);
  shape(g,'#fff0d2',[u*1.25,u*1.24],[u*1.31,u*.57],[u*1.91,u*1.24]);
  shape(g,'#153e37',[u*.22,u*1.46],[u*.92,u*1.33],[u*1.56,u*1.43],[u*2.09,u*1.31],[u*2.09,u*2],[u*.22,u*2]);
  g.strokeStyle='#f3ce8c';g.lineWidth=H*.029;g.beginPath();g.moveTo(u*.61,u*1.55);g.bezierCurveTo(u*1.31,u*1.36,u*1.07,u*1.84,u*1.87,u*1.54);g.stroke();
  const mid=(W+H*.86)/2;
  txt(g,'岛 屿 电 竞 网 咖',mid,H*.4,Math.min(H*.48,W*.086),'#fff4d6','center');
  txt(g,'I S L A N D    •    G A M I N G   &   C O F F E E',mid,H*.785,Math.min(H*.142,W*.026),'#edc683','center');
 });
}
export function cafeShell(k){
 const {box:b,badge,plant}=k;
 // 上部保留沿街楼高。竖向木格栅、深檐和带阴影的楼窗代替原霓虹幕墙。
 b(0,7.32,-10.5,28,4.08,21,cream);
 b(0,9.385,-10.5,28.3,.228,21.49,emerald);b(0,9.182,.31,28.22,.098,.53,brass);
 b(0,5.19,.193,28.09,.326,.79,walnut);
 for(let i=-6;i<=6;i++){
  const x=i*2.11;
  b(x,7.22,.091,1.934,3.349,.235,bark);
  b(x,7.21,.223,1.703,3.146,.074,i%3?0x6f999b:0x568281);
  b(x,6.286,.267,1.705,.051,.056,oak);
  b(x,7.264,.271,.056,3.157,.06,walnut);
  b(x,5.544,.298,2.04,.157,.621,oak);
  if(Math.abs(i)>3)for(let j=-2;j<=2;j++)b(x+.324*j,7.224,.389,.096,3.508,.242,oak,'n',0,-.27);
 }
 for(const s of [-1,1]){
  // 透明侧窗贯穿座区，玻璃下方的矮墙与实木窗台遮住机箱走线。
  b(s*13.9,.493,-10.5,.193,.986,21,cream);
  b(s*13.842,1.006,-10.5,.312,.108,21,walnut);
  b(s*13.917,2.698,-10.5,.061,3.37,20.98,0xc2dccd,'g');
  b(s*13.901,4.788,-10.5,.206,.84,21,cream);
  for(let j=0;j<=10;j++){
   const z=-.093-j*2.081;
   b(s*13.88,2.641,z,.2,3.36,.1,emerald);
   if(j%2===0)b(s*13.704,2.622,z,.333,5.239,.286,oak);
  }
  b(s*13.859,3.658,-10.5,.184,.083,20.98,emerald);
  b(s*13.929,7.297,-10.5,.217,2.606,19.65,0x658686);
  for(let j=0;j<=9;j++)b(s*14.01,7.315,-1.012-j*2.09,.14,2.658,.138,woodTone(j));
  b(s*13.73,5.233,-10.5,.643,.246,21,walnut);
  // 铺面两翼是咖啡馆遮阳蓬。
  for(let j=0;j<12;j++){
   const x=s*(5.52+j*.72),shade=j%2?cream:emerald;
   b(x,3.774,.716,.72,.113,1.468,shade,'n',.22);
   b(x,3.511,1.415,.719,.236,.068,shade);
  }
  for(let j=0;j<4;j++)b(s*(4.779+j*.206),1.851,.316,.116,3.618,.322,oak);
  badge(s>0?'24h   营业':'现 磨 咖 啡',s*6.847,2.032,.246,2.14,.717,'#fff1ce','#814d38');
 }
 b(0,6.463,.641,14.213,3.027,.603,walnut);
 b(0,6.471,.957,14.012,2.862,.098,brass);
 wordmark(k,0,6.47,1.019,13.855,2.709);
 for(let i=-2;i<=2;i++){
  b(i*3,8.216,.755,.069,.078,1.154,charcoal);
  b(i*3,8.083,1.329,.498,.201,.227,emerald,'n',-.22);
  b(i*3,7.977,1.312,.438,.024,.186,lamp,'e',-.22);
 }
}
const woodTone=i=>[0xb5794a,0xc08757,0xcd945e,0xc48c54][Math.abs(i)%4];
function gameArt(k,x,y,z,id,w=1.071){
 // 四种真实可玩的游戏，分别使用环岛公路、白鹭飞行、快送与音乐的屏保。
 const styles=[['环岛路狂飙','COAST DRIVE','#e19470','#ffeac5'],['白鹭飞飞','EGRET','#299a9d','#d6efc4'],
  ['沙茶面快送','EXPRESS','#72b6c6','#f8ddaf'],['鼓浪屿琴键','MELODY','#48585f','#cd9272']];
 const [title,en,sky,horizon]=styles[id];
 k.image('island-pc'+id,x,y,z,w,w*.5625,(g,W,H)=>{
  const grad=g.createLinearGradient(0,0,0,H*.74);
  grad.addColorStop(0,sky);grad.addColorStop(1,horizon);g.fillStyle=grad;g.fillRect(0,0,W,H);
  disc(g,W*.715,H*.321,H*.142,'#fff0c4');
  for(let j=0;j<3;j++){
   g.beginPath();g.moveTo(0,H*.8);
   for(let i=0;i<=50;i++)g.lineTo(i*W/50,H*(.46+j*.099+.077*Math.sin(i*.51+j*2)+.048*Math.cos(i*.86+j)));
   g.lineTo(W,H);g.lineTo(0,H);g.fillStyle=['#457e8559','#22666588','#214d51'][j];g.fill();
  }
  g.fillStyle=id===3?'#1a3337':'#427f83';g.fillRect(0,H*.684,W,H*.34);
  if(id===0||id===2){
   for(let i=0;i<13;i++){
    const x=665+i*24,top=H*(.45+.101*Math.sin(i*3.62));
    g.fillStyle=i%2?'#c7855a':'#f3cca2';g.fillRect(x,top,29,H*.665-top);
    g.fillStyle='#3e5956';for(let j=0;j<4;j++)g.fillRect(x+5,top+7+j*11,14,5);
   }
   shape(g,'#293c43',[154,H],[629,363],[698,363],[1030,H]);
   shape(g,'#f3c865',[309,H],[641,363],[645,363],[330,H]);
   shape(g,'#f3c865',[871,H],[687,363],[691,363],[889,H]);
   shape(g,id===2?'#f1d9a4':'#bf593d',[491,527],[512,456],[544,439],[661,439],[706,484],[707,527]);
   shape(g,'#233a3d',[531,469],[549,446],[649,446],[666,469]);
   for(const u of [516,643]){g.fillStyle='#ffcb85';g.fillRect(u,486,39,12)}
  }else if(id===1){
   for(const [dx,dy,size] of [[665,253,77],[825,124,41],[858,299,48]]){
    g.fillStyle='#fffdf3';g.beginPath();g.moveTo(dx-size,dy-size*.48);g.quadraticCurveTo(dx-size*.4,dy-size*.54,dx,dy-size*.13);g.quadraticCurveTo(dx+size*.4,dy-size*.58,dx+size,dy-size*.54);g.lineTo(dx,dy+size*.11);g.fill();
   }
  }else{
   for(let i=0;i<29;i++){
    g.fillStyle='#fff4dd';g.fillRect(i*36,416,34,160);
    if(i%7!==2&&i%7!==5){g.fillStyle='#101e22';g.fillRect(i*36-10,416,19,92)}
   }
  }
  g.fillStyle='#112e31cc';g.fillRect(0,0,423,576);
  txt(g,'ISLAND   /   GAME',43,73,29,'#d8ad73');
  txt(g,title,41,216,67,'#fffbe9');txt(g,en,47,281,24,'#d8eac9');
  g.fillStyle='#ed9d52';g.fillRect(45,376,209,66);txt(g,'开始游戏',81,410,32,'#142e2f');
  txt(g,'01    02    03    04',43,517,24,'#bdd8cd');
 });
}
function drink(k,x,y,z,c,straw=true){
 const {cyl,put}=k;
 put('v',x,y+.111,z,.149,.221,.149,c);cyl(x,y+.119,z,.139,.07,cream);
 cyl(x,y+.227,z,.157,.023,ivory);
 if(straw)cyl(x+.019,y+.296,z,.011,.136,emerald,'n',0,0,-.19);
 else cyl(x,y+.246,z,.127,.016,charcoal);
}
function gamingDesk(k,x,z,n,seatNo){
 const {box:b,put,ball,cyl,block,spot,ring}=k;
 const row=Math.floor(n/10),booth=row>=2;
 const upholstery=row===3?0x875040:row===2?emerald:row===1?0x716a5b:0x3d504c;
 const accent=booth?0xdda065:0xaad1b3;
 // 厚木桌面、圆角双层封边和带理线孔的背板。
 b(x,.778,z,2.069,.089,1.073,woodTone(n));b(x,.722,z,2.028,.036,1.048,bark);
 b(x,.758,z+.542,2.064,.039,.017,oak);
 for(const s of [-1,1]){
  b(x+s*.942,.362,z,.06,.727,.837,charcoal);
  b(x+s*.943,.064,z,.127,.066,.919,carbon);
 }
 b(x,.501,z-.419,1.896,.329,.062,walnut);b(x,.635,z-.335,1.766,.063,.162,charcoal);
 cyl(x+.28,.826,z-.38,.108,.014,carbon);
 // 线缆藏入集线槽，显示器悬臂、音响、两侧机箱。
 b(x-.124,.844,z-.224,.482,.036,.239,charcoal);
 b(x-.163,1.012,z-.343,.072,.419,.078,charcoal);
 b(x-.134,1.31,z-.277,.107,.364,.119,charcoal,'n',-.243);
 b(x-.123,1.343,z-.204,1.14,.658,.067,carbon);
 b(x-.123,1.024,z-.165,1.139,.022,.012,felt);
 gameArt(k,x-.123,1.35,z-.164,n%4);
 b(x+.393,1.022,z-.154,.032,.008,.011,accent,'e');
 b(x-.124,1.69,z-.184,.938,.036,.052,charcoal);b(x-.124,1.669,z-.163,.904,.008,.025,lamp,'e');
 // 迷你主机，前部双扇、排孔、背部接线。
 b(x+.752,1.132,z-.193,.326,.606,.563,n%3?charcoal:cream);
 b(x+.752,1.127,z+.098,.306,.575,.028,carbon);
 for(const y of [1.013,1.244]){
  cyl(x+.752,y,z+.119,.203,.017,felt,'n',Math.PI/2);
  ring(x+.752,y,z+.135,.204,accent);
  for(let i=0;i<4;i++)b(x+.752,y,z+.131,.151,.022,.013,charcoal,'n',0,0,i*Math.PI/4);
  cyl(x+.752,y,z+.149,.056,.023,carbon,'n',Math.PI/2);
 }
 b(x+.752,.88,z+.121,.172,.017,.017,brass);
 for(let j=0;j<6;j++)b(x+.629+j*.047,1.437,z-.25,.018,.014,.32,felt);
 // 耳机挂架、话筒、带腕托的键盘和鼠标垫。
 b(x-.819,.842,z-.162,.194,.032,.194,walnut);
 cyl(x-.819,1.061,z-.16,.024,.436,charcoal);
 ring(x-.814,1.189,z-.095,.258,charcoal);
 for(const s of [-1,1]){
  ball(x-.814+s*.119,1.115,z-.093,.082,.176,.148,carbon);
  b(x-.814+s*.121,1.112,z-.026,.052,.082,.018,brass);
 }
 b(x-.732,1.072,z-.004,.029,.023,.174,charcoal,'n',.18,-.172);
 b(x-.114,.829,z+.24,1.209,.012,.477,0x283d37);
 b(x-.136,.859,z+.238,.661,.043,.245,carbon);
 for(let i=0;i<5;i++)for(let j=0;j<13;j++){
  if(i===4&&j>3&&j<9)continue;
  b(x-.435+j*.05,.884,z+.148+i*.044,.044,.012,.036,i===4&&j===3?0xebdfbd:(j===0||j===12)&&i===0?rust:(n%2?0xaaa69b:0x596761));
 }
 b(x-.131,.884,z+.324,.277,.012,.036,0x989785);
 b(x-.138,.854,z+.42,.667,.038,.078,carbon);
 ball(x+.358,.863,z+.268,.115,.065,.171,carbon);
 b(x+.358,.896,z+.238,.012,.008,.035,brass);
 for(let j=0;j<2;j++){
  const dx=j?.363:-.129,dz=j?.101:.024;
  b(x+dx,.84,z+dz,.011,.009,.162,charcoal);
  b(x+dx*.856,.84,z-.045,.012,.01,.136,charcoal,'n',0,j?.667:-.081);
 }
 if(n%4===1)drink(k,x-.842,.824,z+.327,clay,n%3===0);
 // 座椅沿实木桌面留出腿部空间。椅背用护翼及分段软包塑形。
 const az=z+1.036;
 cyl(x,.288,az,.076,.398,felt);cyl(x,.198,az,.114,.214,carbon);
 for(let i=0;i<5;i++){
  const a=i*Math.PI*.4,dx=Math.sin(a),dz=Math.cos(a);
  b(x+.172*dx,.108,az+.172*dz,.052,.051,.341,charcoal,'n',0,a);
  cyl(x+.342*dx,.066,az+.342*dz,.107,.076,carbon,'n',Math.PI/2,a);
 }
 b(x,.465,az,.616,.078,.582,carbon);
 put('pad',x,.55,az,.652,.163,.593,upholstery);
 put('pad',x,.97,az+.245,.616,.887,.142,upholstery,'n',.151);
 put('pad',x,.811,az+.134,.509,.214,.161,upholstery);
 put('pad',x,1.435,az+.339,.462,.208,.182,upholstery,'n',.087);
 for(const s of [-1,1]){
  put('pad',x+s*.273,1.04,az+.209,.108,.682,.165,upholstery,'n',.179,s*.33,.053*s);
  b(x+s*.351,.633,az,.048,.259,.076,charcoal);
  put('pad',x+s*.351,.768,az,.098,.062,.328,charcoal);
  b(x+s*.224,1.044,az+.346,.029,.592,.036,charcoal,'n',.143);
 }
 b(x,1.31,az+.398,.468,.045,.032,brass);
 seatNo(b,x,1.076,az+.373,n+1,lamp);
 block(x,z+.419,2.051,1.913);
 const zone=booth?(n%5<2?'双人卡座':'三人卡座'):'散座区';
 spot('pc',x,z+1.975,zone+' · '+String(n+1).padStart(2,'0')+' 号机',n+1,1.325);
}

function pendant(k,x,z,length=2.43,r=.445){
 const {cyl,ball,put}=k;
 cyl(x,5.18-length/2,z,.021,length,charcoal);
 cyl(x,5.208-length,z,.085,.176,brass);
 put('v',x,5.04-length,z,r,.26,r,emerald,'n',Math.PI);
 cyl(x,4.909-length,z,r,.03,brass);ball(x,4.89-length,z,r*.65,.153,r*.65,lamp,'e');
}
function lobby(k){
 const {box:b,put,cyl,plant,badge,block,spot,image}=k;
 for(const s of [-1,1]){
  const x=s*5.64,z=-3.204;
  // 石英台面和细竖条木饰面。
  b(x,.56,z,5.398,1.085,1.169,emerald);
  for(let i=-17;i<=17;i++)b(x+i*.149,.57,z+.596,.092,.982,.068,woodTone(i));
  put('pad',x,1.129,z,5.622,.129,1.34,cream);b(x,.119,z+.634,5.332,.034,.026,lamp,'e');
  b(x,.625,z+.671,3.166,.613,.088,brass);
  badge(s>0?'上 机  /  CHECK IN':'水 吧  /  COFFEE',x,.632,z+.722,3.096,.552,'#ffe5b4','#17473d');
  for(const j of [-1,0,1])pendant(k,x+j*1.783,z+.19,2.189,.533);
  block(x,z,5.62,1.34);spot(s>0?'front':'drink',x,z+1.457,s>0?'前台 · 上机卡':'水吧 · 饮品与点心',0,2.31);
  // 临窗休息区；顾客与机位分开，40 台机器都可使用。
  const seat=s*10.998;
  b(seat,.287,-3.654,3.41,.331,.889,walnut);
  for(let i=-1;i<=1;i++){
   put('pad',seat+i*1.072,.472,-3.592,1.044,.187,.86,s>0?emerald:clay);
   put('pad',seat+i*1.072,.88,-4.002,1.06,.801,.234,s>0?moss:clay,'n',-.084);
  }
  for(const a of [-1,1])put('pad',seat+a*1.626,.705,-3.64,.19,.537,.886,s>0?emerald:clay);
  block(seat,-3.64,3.642,1.07);
  cyl(seat,.526,-2.137,1.428,.109,oak);cyl(seat,.26,-2.137,.127,.466,bark);cyl(seat,.042,-2.137,.763,.063,walnut);
  drink(k,seat+.289,.583,-2.301,clay);drink(k,seat-.376,.583,-2.16,0xdec889,false);
  b(seat,.605,-1.85,.446,.039,.319,emerald,'n',0,-.27);
  block(seat,-2.137,1.318,1.288);
  plant(s*13.2,-3.756,1.254);
 }
 // 背吧上的菜单是与点单面板相同的四款饮料与小食。
 b(-5.65,2.894,-4.547,5.395,1.139,.194,walnut);
 image('island-menu',-5.65,2.897,-4.443,5.289,1.047,(g,W,H)=>{
  g.fillStyle='#183c31';g.fillRect(0,0,W,H);
  for(const [i,t] of ['冻柠茶   6','海盐拿铁   12','鲜橙气泡水   9','黄油可颂   8'].entries()){
   const x=(i+.5)*W/4;
   disc(g,x,60,34,['#bb843f','#b59373','#e69a4d','#d69e62'][i]);
   txt(g,t,x,146,28,'#fff2ca','center');
  }
 });
 for(const x of [-8.19,-3.101])cyl(x,4.256,-4.53,.029,1.904,bark);
 // 窄立式冷柜、现磨咖啡机、储豆罐、杯架。
 b(-7.461,1.782,-3.225,1.246,1.165,.765,emerald);
 b(-7.461,1.764,-2.823,1.112,1.02,.031,charcoal);
 for(let j=0;j<3;j++){
  b(-7.461,1.302+.321*j,-2.743,1.128,.036,.258,cream);
  for(let i=0;i<6;i++){
   const x=-7.91+i*.18,y=1.444+j*.321;
   cyl(x,y,-2.725,.136,.236,[0xe07846,0xc29c63,cream,moss][(i+j)%4]);
   cyl(x,y+.126,-2.725,.117,.017,ivory);
   cyl(x,y,-2.723,.139,.052,cream);
  }
 }
 b(-7.461,1.79,-2.599,1.144,1.117,.03,0xd4eddf,'g');
 put('pad',-4.238,1.478,-3.273,1.095,.55,.669,0x4c4943);
 b(-4.233,1.48,-2.921,.986,.481,.061,0xd8c9b7);
 for(const s of [-1,1]){
  const x=-4.237+s*.266;
  cyl(x,1.73,-3.28,.23,.113,carbon);put('v',x,1.949,-3.28,.346,.331,.346,walnut);
  cyl(x,2.131,-3.28,.348,.028,carbon);
  cyl(x,1.551,-2.825,.151,.103,felt);cyl(x,1.498,-2.791,.066,.091,carbon);
  b(x+.123,1.51,-2.779,.243,.033,.052,woodTone(1));
  cyl(x,1.287,-2.78,.144,.176,cream);
 }
 for(let i=0;i<4;i++)drink(k,-6.43+i*.275,1.2,-2.852,i%2?clay:emerald);
 // 前台双屏、扫码台、会员卡与耳机样品。
 for(const x of [4.135,6.954]){
  b(x,1.219,-3.219,.368,.039,.298,bark);b(x,1.396,-3.231,.067,.345,.059,charcoal);
  b(x,1.596,-3.2,.791,.456,.098,carbon);
  gameArt(k,x,1.596,-3.14,1,.744);
 }
 b(5.48,1.21,-2.932,.607,.036,.447,walnut);b(5.572,1.233,-2.924,.325,.018,.316,ivory);
 b(5.89,1.28,-2.836,.22,.169,.194,slateGray,'n',-.19);
 badge('¥ 6   /   次',5.89,1.415,-2.73,.643,.239,'#fff1c8','#975334');
}
const slateGray=0x484f4b;
function seats(k,seatNo){
 const {box:b,cyl,badge,block,plant}=k;
 for(let j=0;j<4;j++){
  const z=-7.62-j*3.88;
  for(const s of [-1,1]){
   const center=s*7.726;
   for(let i=0;i<5;i++)gamingDesk(k,s*(3.55+i*2.088),z,j*10+i+(s>0?5:0),seatNo);
   // 前区开敞长桌。后区每侧分为双人、三人卡座，实木腰墙以上为隔音布。
   b(center,j<2?.768:1.013,z-.58,10.428,j<2?1.502:2.013,.113,j%2?walnut:oak);
   b(center,j<2?1.54:2.031,z-.58,10.494,.068,.217,brass);
   if(j>=2){
    b(center,1.462,z-.509,10.25,1.002,.052,j===2?moss:0x984f36);
    for(const offset of [2.513,6.68,12.958]){
     const x=s*offset;
     b(x,.837,z+.295,.105,1.654,1.845,walnut);
     b(x,1.34,z+.323,.119,.605,1.73,j===2?moss:0xae5d3e);
     b(x,1.701,z+.293,.145,.066,1.871,oak);
     block(x,z+.295,.14,1.842);
    }
    for(const r of [4.61,9.817])pendant(k,s*r,z+.069,2.086,.523);
   }
   if(j===0||j===2){
    const x=s*3.715;
    b(x,3.021,z+.025,2.236,.672,.144,brass);
    badge(j===0?'A   舒适散座':'B   组队卡座',x,3.023,z+.102,2.154,.58,'#fceaca','#234e42');
    for(const v of [-.933,.933])cyl(x+v,4.231,z+.028,.024,1.745,bark);
   }
  }
 }
 // 后墙木饰面、壁灯、植物带、斜折软包和品牌图案。
 b(0,2.59,-20.87,27.8,5.2,.143,cream);
 for(let i=-52;i<=52;i++){
  b(i*.253,2.624,-20.725,.18,5.037,.148,woodTone(i));
  if(i%10===0)b(i*.253,2.733,-20.608,.04,3.016,.035,lamp,'e');
 }
 b(0,2.913,-20.434,8.036,1.832,.366,emerald);
 wordmark(k,0,2.918,-20.242,7.89,1.733);
 for(const s of [-1,1]){
  plant(s*1.305,-19.858,1.321);
  for(let j=0;j<3;j++){
   const z=-9.163-j*3.88;
   plant(s*1.986,z,.858);
  }
 }
}
function ceiling(k){
 const {box:b,cyl}=k;
 b(0,5.158,-10.5,27.856,.078,20.943,plaster);
 for(let i=-9;i<=9;i++){
  const x=i*1.443;
  if(Math.abs(i)>1){
   b(x,5.035,-10.5,.068,.154,20.962,oak);
  }else for(let k=-2;k<=2;k++)b(x+.249*k,4.956,-10.5,.112,.325,20.927,woodTone(i+k));
 }
 for(const s of [-1,1]){
  b(s*2.18,4.755,-10.48,.134,.056,20.876,lamp,'e');
  for(let j=0;j<5;j++){
   const z=-3.86-j*3.832;
   b(s*8.014,4.661,z,10.833,.287,.206,walnut);
   b(s*8.014,4.499,z,10.695,.049,.147,0xffefd0,'e');
   for(let i=0;i<4;i++){
    const x=s*(3.41+i*3.091);
    cyl(x,4.944,z,.028,.351,bark);
    cyl(x,4.403,z,.211,.175,charcoal);
    cyl(x,4.309,z,.178,.021,lamp,'e');
   }
  }
  // 柔光帘片与一侧木格窗。
  for(let j=0;j<4;j++)b(s*13.64,3.91+j*.113,-10.49,.191,.041,20.81,oak,'n',0,0,.248*s);
 }
 for(let j=0;j<5;j++)pendant(k,0,-2.5-j*4.025,1.406,.593);
}
function flooring(k){
 const {box:b}=k;
 b(0,-.049,-10.494,27.985,.116,20.98,0x948270);
 for(let i=0;i<26;i++)for(let j=0;j<20;j++){
  const x=(i-12.5)*1.064,z=-.539-j*1.045;
  b(x,.008,z,1.057,.013,1.037,Math.abs(x)<2?[0xeadcc4,0xf3e7d6][j%2]:j<5?0xe2d1ba:[0xb7916f,0xba9772,0xc19d7c][(i+j)%3]);
 }
 for(const s of [-1,1]){
  b(s*2.116,.021,-10.492,.036,.009,20.946,brass);
  b(s*7.79,.021,-12.5,10.664,.009,14.939,s>0?0x8b735b:0x88806a);
  for(let j=0;j<4;j++)b(s*7.782,.032,-6.856-3.88*j,10.442,.01,1.659,0x705844);
  b(s*10.994,.024,-3.098,4.046,.013,3.256,0xbd9670);
 }
}
export function gamingHall(T,o,k,seatNo){
 ceiling(k);flooring(k);lobby(k);seats(k,seatNo);
 if(typeof document!=='undefined'&&document.defaultView){
  o.patrons=import('./toyfolk.js?v=1012').then(({makeFolk})=>{
   const folk=makeFolk(T);
   const waiting=[[-12.07,4],[-10,9],[11.016,3],[12.068,14]].map(([x,v])=>({x,z:-3.564,y:.052,ry:x<0?.23:-.31,v}));
   folk.crowd(k.root,waiting,'sit');
   const queue=[[-5.485,-4.262,0,7],[5.491,-4.267,0,10],[-6.96,-1.772,3.039,2],[7.254,-1.74,3.36,12]];
   folk.crowd(k.root,queue.map(([x,z,ry,v])=>({x,y:.012,z,ry,v})));
   for(const [x,z] of queue)k.block(x,z,.581,.549);
  }).catch(e=>console.warn('网咖顾客未能加载',e));
 }
 return k.finish();
}
