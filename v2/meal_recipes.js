// 桌边上菜。下列几类使用自己的器皿、切法和配料。托盘的盘沿半径 18.3 厘米。
const {sin,cos,PI,sqrt}=Math,tau=2*PI;
const white=0xfff4d8,gold=0xf0b23e,leaf=0x5e9230,ink=0x302943,jade=0x22726e;
const red=0xc9321d,crust=0xe39632,dark=0x62271c,duck=0xad4924,cream=0xffe6af;
const names=[
  [/粥/,'congee'],
  [/烤生蚝|烤牡蛎/,'grilledShell'],[/可颂|牛角包/,'croissant'],[/蛋挞/,'tart'],[/芒果冰$|芒果刨冰/,'mangoIce'],
  [/花生汤|四果汤|烧仙草|芋圆|双皮奶|冰粉|红豆汤/,'sweetSoup'],
  [/麻糍|麻薯/,'mochi'],
  [/海蛎煎|蚝仔煎|蚵仔煎/,'oyster'],
  [/鸳鸯锅|菌汤锅|锅底|火锅/,'hotpot'],
  [/清蒸|石斑|烤鱼|煎三文鱼|鳕鱼/,'fish'],
  [/姜母鸭|凤爪|鸭腿|烤鸭|煎鸡|炸鸡|鸡翅|牛大骨/,'braise'],
  [/五花肉|牛肉|牛舌|肥牛|嫩牛|烤肉|羊排|毛肚|腐竹|鸭血|冬瓜|猪排/,'roast'],
  [/肠粉|虾滑|烧卖|虾饺|莜面窝窝|灌汤包|蒸点/,'bamboo'],
  [/韭菜盒|馅饼|葱油饼|酥饼|烫面饼|肉松小贝|凤梨酥/,'bakery'],
  [/黑森林|慕斯|提拉米苏|芝士塔|奶油卷|草莓千层|莓果|巧克力蛋糕/,'patisserie'],
  [/披萨|比萨/,'pizza'],
  [/土笋冻|笋冻/,'jelly'],
  [/热狗|火腿包/,'hotdog'],
  [/关东煮/,'oden'],
  [/糖画/,'candy'],[/炸五香|五香卷/,'roll']
];
export function specialty(n){return names.find(([re])=>re.test(n))?.[1]}
export const dessert=k=>['sweetSoup','mochi','bakery','patisserie','candy','tart','croissant','mangoIce'].includes(k);
const bowl=(b,color=white,r=.126)=>{
  b.lathe(0,0,0,[[0,0],[.058,0],[.066,.018],[r*.937,.07],[r,.111],[r*.96,.115],[r*.83,.073],[.058,.026],[0,.022]],color);
  b.ring(0,.109,0,r,.002,gold);b.ring(0,.079,0,r*.953,.002,color===white?jade:gold)
};
function dots(b,x,h,z,r,n,colors,size=.006){
  for(let j=0;j<n;j++){
    const a=j*2.403,d=r*sqrt((j+.56)/n);
    b.oval(x+sin(a)*d,h,z+cos(a)*d,size,size*.39,size*.61,colors[j%colors.length],a,6)
  }
}
function congee(b){
  bowl(b);
  b.wheel(0,.102,0,.116,.007,0xffecc5);
  dots(b,0,.106,0,.11,b.counter?25:88,[white,cream,0xf8ddaf,white],.0074);
  for(let i=0;i<12;i++){
    const a=i*2.41,r=.021+.056*((i*13)%11)/11;
    b.oval(sin(a)*r,.107,cos(a)*r,.016,.009,.008,i%3?0xce8156:0xe69057,-a,7)
  }
  b.leaves(-.057,.108,.055,.039,4);
  dots(b,.04,.114,-.024,.043,17,[leaf,0x79b337,0x25682d],.0049);
  b.line([[.022,.109,.066],[.035,.127,.119],[.057,.17,.18]],.009,jade,8);
  b.oval(.05,.159,.163,.014,.008,.027,jade,-.28,9)
}
function sweetSoup(b,n){
  bowl(b);
  const nut=n.includes('花生'),herb=/仙草|冰粉/.test(n),fruit=n.includes('四果');
  b.wheel(0,.092,0,.119,.01,nut?0xf3cf94:herb?(n.includes('冰粉')?0xac4722:0x502f35):fruit?0xffcf96:white);
  if(nut){
    for(let i=0;i<48;i++){
      const a=i*2.399,d=.104*sqrt((i+.65)/48),x=d*sin(a),z=d*cos(a);
      b.oval(x,.099,z,.016,.007,.009,i%2?0xffdf9b:0xfab775,a,9);
      b.oval(x+.002,.105,z,.011,.002,.002,white,a,6)
    }
    return
  }
  const colors=fruit?[0xff4c48,0xffb635,0x84b645,white]:[0xefa749,0xb07bd5,0xe3ad52,0x7e1f29];
  for(let j=0;j<12;j++){
    const a=tau*j/12;
    b.oval(.085*cos(a),.101,.085*sin(a),.022,.02,.022,colors[j%4],a,9)
  }
  if(herb)for(let j=-1;j<=1;j++)b.box(.031*j,.109,.007*j,.031,.03,.062,ink,.005,.128);
  else dots(b,0,.1,0,.049,21,[0x922d34,0x6d2128,0xb8343e],.011);
  b.leaves(.023,.13,.022,.035,3)
}
function splitPot(b,n){
  const plain=/菌汤/.test(n);
  bowl(b,0x647a86,.133);
  for(let s of [-1,1])b.line([[s*.114,.078,.043],[s*.16,.096,.048],[s*.164,.096,-.048],[s*.114,.078,-.043]],.007,ink);
  b.wheel(0,.097,0,.126,.011,0xffda9b);
  if(!plain){
    // 两色汤分区，分隔板顺着弧线连接到锅沿。
    const path=[];
    for(let i=0;i<=28;i++){
      const z=(i-14)*.0086,w=sqrt(.126**2-z*z),x=.025*sin(z*26);
      b.box((x-w)*.5,.104,z,x+w,.005,.009,0xc73514);
      path.push([x,.111,z])
    }
    b.line(path,.004,0xbec3c4,26)
  }
  for(let i=0;i<4;i++){
    const x=(i%2)*.035+.035,z=Math.floor(i/2)*.079-.041;
    b.oval(x,.109,z,.024,.019,.026,0x96572c);
    for(let v of [-1,1])b.box(x,.127,z,.006,.002,.034,white,.001,v*.673)
  }
  for(let i=0;i<5;i++){
    const x=-.053-.026*sin(i*1.671),z=-.068+i*.033;
    b.line([[x-.015,.109,z],[x,.11,z+.007],[x+.019,.107,z-.002]],.006,plain?0xd99b68:red,4);
    b.oval(x-.017,.114,z,.005,.004,.005,gold)
  }
  b.leaves(-.012,.109,.056,.049,4)
}
function oyster(b){
  b.wheel(0,.021,0,.137,.029,crust,.128);
  for(let i=0;i<14;i++){
    const a=i*2.414,r=.114*sqrt((i+.23)/14),x=r*sin(a),z=r*cos(a);
    b.oval(x,.034,z,.045,.012,.029,i%2?0xffce54:0xf88d23,a,10);
    if(i%2){
      b.oval(x,.041,z,.024,.011,.015,0x6a544c,a,10);
      b.oval(x,.049,z,.017,.007,.011,cream,a,8)
    }
  }
  for(let s of [-1,0,1])b.line([[-.09,.057,.044*s],[-.045,.058,.044*s+.017],[.024,.057,.044*s-.019],[.099,.058,.044*s]],.004,0xdf4119,13);
  dots(b,0,.059,0,.112,23,[leaf,0x217844,cream])
}
function fish(b,n){
  const salmon=n.includes('三文鱼'),col=salmon?0xf18c5b:0x8aa49b;
  b.wheel(0,.012,0,.14,.006,0x98391d);
  b.oval(-.013,.038,0,.127,.039,.066,col);
  for(let s of [-1,1])b.oval(.107,.043,.023*s,.047,.014,.028,col,-s*.673);
  b.oval(-.115,.062,.003,.014,.01,.014,white);
  b.oval(-.115,.07,.003,.008,.004,.008,ink);
  for(let i=-2;i<=2;i++){
    const x=i*.028;
    b.line([[x-.017,.052,-.048],[x,.079,-.016],[x+.012,.077,.017],[x+.019,.055,.044]],.005,salmon?0xffc48b:white)
  }
  for(let i=0;i<9;i++)b.box(.019*sin(i),.086,.019*cos(i),.108,.005,.005,[0x1e7331,leaf,red][i%3],.002,i*.376);
  for(let s of [-1,1])b.oval(-.022,.016,s*.092,.076,.011,.017,leaf,s*.231)
}
function sear(b,n){
  const rolled=/肥牛|舌/.test(n),pork=n.includes('五花'),puff=/冬瓜|腐竹|鸭血|毛肚/.test(n);
  b.wheel(0,.015,0,.126,.009,dark);
  for(let i=0;i<5;i++){
    const x=(i-2)*.046,z=.021*sin(i+.2);
    if(rolled){
      b.oval(x,.042,z,.037,.019,.076,0xba5842,.19);
      for(let s of [-1,1])b.line([[x-.018,.047,z+.055*s],[x,.061,z+.044*s],[x+.018,.048,z+.021*s]],.003,0xe9ac86,5);
    }else if(puff){
      const c=/冬瓜/.test(n)?0xc0cb67:/腐竹/.test(n)?0xf0bb75:/毛肚/.test(n)?0x6e5650:0x723122;
      b.box(x,.048,z,.042,.054,.118,c,.005,.1);
      if(!n.includes('冬瓜'))for(let j=-3;j<=3;j++)b.box(x,.075,z+j*.014,.041,.004,.003,dark,.001,.1)
    }else{
      b.box(x,.041,z,.042,.041,.148,0x984226,.009,.175);
      if(pork)b.box(x-.002,.059,z,.011,.006,.142,0xffcd8c,.002,.175);
      for(let s=-2;s<=2;s++)b.box(x+s*.005,.061,z+s*.026,.039,.002,.006,dark,.001,.218)
    }
  }
  for(const s of [-1,1]){
    b.oval(s*.041,.022,-.103,.029,.022,.027,red);
    b.leaves(.054*s,.034,.101,.045,4)
  }
  dots(b,0,.077,0,.072,17,[white,leaf])
}
function braise(b,n){
  b.wheel(0,.012,0,.139,.006,0x712519);
  const bone=/骨|鸡腿/.test(n);
  if(bone){
    b.line([[-.145,.039,0],[.01,.04,.006],[.145,.039,0]],.018,cream);
    for(let i=-1;i<=1;i++)b.oval(.041*i,.055,0,.046,.047,.086,i===0?dark:duck,.074);
    for(let s of [-1,1])b.oval(.147*s,.04,0,.024,.028,.039,cream);
  }else for(let i=0;i<12;i++){
    const a=i*2.423,r=.108*sqrt(i/12),x=r*cos(a),z=r*sin(a),h=.065-.25*r;
    if(n.includes('凤爪')){
      if(i>=5)break;
      const u=cos(i*tau/5),v=sin(i*tau/5),color=0xac3d21;
      b.line([[.013*u,.037,.013*v],[.073*u,.047,.073*v],[.09*u,.036,.09*v]],.021,color);
      for(let j=-1;j<=1;j++)b.line([[.085*u,.036,.085*v],[.11*u+.026*j*v,.049,.11*v-.026*j*u],[.128*u+.029*j*v,.033,.128*v-.029*j*u]],.009,color);
      continue
    }
    b.box(x,h,z,.057,.041,.053,[duck,0xbc5327,0x8a301b][i%3],.011,a);
    b.oval(x,h+.022,z,.031,.006,.024,i%2?duck:0xdf7d27,a,10);
    if(i%2)b.box(x+.014,h+.029,z,.063,.005,.011,0xf4af50,.002,a)
  }
  b.leaves(.087,.061,-.059,.047,5);
  dots(b,0,.089,0,.053,9,[white,leaf])
}
function bamboo(b,n){
  b.wheel(0,.037,0,.134,.062,0xd68c41,.13);
  for(let i=0;i<3;i++)b.ring(0,.029+i*.025,0,.131,.008,i===1?0xc07935:0xffc370);
  b.wheel(0,.066,0,.126,.008,cream);
  if(n.includes('窝窝')){
    for(let row=-2;row<=2;row++)for(let j=-2;j<=2;j++){
      const x=.039*j+.008*(row%2),z=row*.039;
      if(x*x+z*z>.0113)continue;
      const h=.13+.003*cos(row+j);
      b.wheel(x,.096,z,.019,h-.065,0xdfa34b,.018,12);
      b.wheel(x,h-.001,z,.015,.003,0x963833,.014,12);b.ring(x,h,z,.017,.002,cream)
    }
  }else if(n.includes('肠粉')){
    for(let i=-1;i<=1;i++){
      b.box(.055*i,.089,0,.052,.039,.157,white,.016);
      for(let s of [-1,1])b.oval(.055*i,.088,.075*s,.016,.013,.007,0xfd8646)
    }
    for(let s of [-1,1])b.line([[-.078,.108,.029*s],[0,.113,.045*s],[.078,.11,.019*s]],.003,dark)
  }else for(let i=0;i<4;i++){
    const a=PI*i/2+.26,x=.071*cos(a),z=.071*sin(a);
    const shrimp=n.includes('虾');
    b.oval(x,.09,z,.05,.026,.045,shrimp?0xffcd9e:0xffbf4d,a,11);
    for(let j=0;j<9;j++){
      const u=.027*cos(j*tau/9),v=.027*sin(j*tau/9);
      b.oval(x+u,.105,z+v,shrimp?.013:.018,.023,.017,shrimp?white:0xffd368,a+j*.31,7)
    }
    b.oval(x,.118,z,.017,.012,.018,shrimp?0xff995c:0xd75121)
  }
  dots(b,0,.13,0,.076,11,[leaf,cream])
}
function pastry(b,n,kind){
  if(kind==='mochi'){
    const black=n.includes('芝麻');
    for(let i=0;i<7;i++){
      const a=i*tau/6,r=i?.091:0,x=r*cos(a),z=r*sin(a);
      b.oval(x,.042,z,.043,.037,.043,black?ink:crust);
      dots(b,x,.076,z,.025,10,black?[0x272434,0x786963,ink]:[gold,cream,0xc06416],.004)
    }
    return
  }
  if(kind==='patisserie'){
    const darkCake=/黑森林|慕斯|提拉米苏|巧克力/.test(n),color=darkCake?0x52231c:0xf8b147;
    for(let i=0;i<7;i++)b.box(0,.011+i*.019,0,.172,.021,.135,i%2?cream:color,.007);
    if(darkCake)for(let i=0;i<40;i++){
      b.box(.071*cos(i*3.11),.141,.052*sin(i*1.711),.026,.013,.011,i%2?dark:0x371b1c,.003,i*.184)
    }
    for(let i=-1;i<=1;i++){
      b.oval(i*.052,.147,.026,.029,.024,.026,white);
      b.oval(i*.052,.172,.026,.017,.016,.017,red)
    }
    b.leaves(-.052,.163,.013,.029,3);return
  }
  for(let i=0;i<3;i++){
    const a=2.094*i,x=.07*cos(a),z=.07*sin(a);
    b.wheel(x,.043,z,.054,.049,0xce6e25,.054,24);
    b.oval(x,.065,z,.054,.017,.054,crust,a,16);
    b.ring(x,.077,z,.034,.003,0xc56a1c);
    dots(b,x,.084,z,.025,8,[cream,gold,leaf],.0038)
  }
}
function snack(b,kind){
  if(kind==='hotdog'){
    for(const dz of [-.032,.032])b.oval(0,.044,dz,.137,.044,.038,crust);
    b.oval(0,.067,0,.149,.029,.027,red);
    b.line(Array.from({length:14},(_,j)=>[j*.018-.12,.098,.018*(j%2?1:-1)]),.004,gold,25)
  }else if(kind==='pizza'){
    b.wheel(0,.022,0,.146,.023,0xffaf31);b.ring(0,.034,0,.141,.013,crust);
    for(let i=0;i<9;i++){
      const a=tau*i/9,x=.084*sin(a),z=.084*cos(a);
      b.wheel(x,.035,z,.026,.006,red,.027,14);
      b.box(.62*x,.038,.62*z,.023,.004,.01,leaf,.002,a)
    }
    for(let i=0;i<4;i++)b.box(0,.041,0,.265,.005,.003,0xc36f22,0,PI*i/4)
  }else if(kind==='oden'){
    bowl(b,0xad3e24);
    b.wheel(0,.09,0,.121,.012,0xc47227);
    for(let i=-1;i<=1;i++){
      for(let j=-1;j<=1;j++)b.oval(i*.054,.103,j*.054,.029,.029,.031,[white,0xffc180,cream][1+j]);
      b.line([[i*.054,.108,0],[i*.067,.145,.05],[i*.078,.219,.115]],.003,crust)
    }
  }else{
    for(let i=0;i<7;i++){
      const a=tau*i/6,x=i?.086*cos(a):0,z=i?.086*sin(a):0;
      b.wheel(x,.029,z,.029,.042,cream,.039,16);b.oval(x,.051,z,.027,.004,.026,0xeaa648);
      b.oval(x,.054,z,.016,.004,.008,0xb67236,a)
    }
    b.leaves(0,.058,0,.04,4)
  }
}
// 以麦芽糖拉丝画出跃出浪花的小海豚。
function sugar(b){
  b.line([[0,.027,-.16],[0,.032,.107]],.0044,0xffcf7b,7);
  const path=(p,width=.005,tone=0xd77910)=>b.line(p.map(([x,z])=>[x,.041,z]),width,tone,Math.max(4,p.length*4));
  path([[-.12,-.008],[-.111,.002],[-.089,.009],[-.067,.054],[-.023,.077],[.011,.077],[.031,.102],[.064,.109],[.048,.068],[.084,.038],[.094,.005],[.139,-.008],[.104,-.021],[.083,-.063],[.074,-.025],[.036,.008],[.003,.013],[-.015,-.013],[-.046,-.033],[-.037,.017],[-.067,.004],[-.099,-.012],[-.12,-.008]],.0061);
  for(let i=-4;i<=4;i++){
    const x=i*.013;
    path([[x,.026],[x+.019,.064]],.0039,i%2?0xfdac2c:0xf38f12)
  }
  b.oval(-.066,.043,.031,.0068,.006,.0068,0x632909);
  b.oval(-.068,.049,.033,.0024,.001,.002,white);
  path([[-.09,.009],[-.068,.008],[-.055,.014]],.0027,0x904211);
  path([[-.07,.059],[-.078,.082],[-.093,.087]],.0039,0xe5800e);
  b.oval(-.106,.043,.079,.004,.005,.006,0xffac19);
  path([[.074,.035],[.088,.024],[.094,.005]],.0031,0xffb51d);
  for(let i=0;i<2;i++)path(Array.from({length:19},(_,j)=>[j*.011-.098,-.057+.013*sin(j*.92)-i*.019]),.0032,0xec931d);
}
function friedRoll(b){
  for(let a of [-1,0,1])for(let i=-1;i<=1;i++){
    const x=a*.074,z=i*.063;
    if(Math.abs(x)+Math.abs(z)>.13&&a*i<0)continue;
    b.wheel(x,.026,z,.037,.048,0xb34d21,.035,14);
    b.wheel(x,.052,z,.029,.006,0xffbe79,.029,14);
    dots(b,x,.057,z,.022,7,[white,0x894737,leaf,0xff823f],.005)
  }
}
// 市集柜台和玩家手上的一份餐点用同一组轮廓。
function coastalSnack(b,kind){
  if(kind==='grilledShell'){
    for(let j=0;j<3;j++){
      const a=j*tau/3+.35,dx=cos(a),dz=sin(a),x=dx*.07,z=dz*.07;
      b.oval(x,.023,z,.093,.023,.055,0x6c695d,-a);
      // 扇贝边缘的波纹和高低不同的蒜粒
      for(let i=0;i<20;i++){
        const u=cos(i*tau/20)*.077,v=sin(i*tau/20)*(.045+.153*u);
        b.oval(x+dx*u-dz*v,.032,z+dz*u+dx*v,.018,.012+(i%3)*.002,.011,i%2?0xa5a695:0xcac4ac,-a-i*tau/20,7)
      }
      b.oval(x,.042,z,.079,.014,.046,white,-a);
      b.oval(x+dx*.008,.054,z+dz*.008,.065,.014,.037,0xa96128,-a);
      b.oval(x+dx*.012,.061,z+dz*.012,.05,.014,.033,0xf0b45e,-a+.18);
      for(let i=0;i<24;i++){
        const r=sqrt((i+.2)/24),u=r*.056*cos(i*2.4),v=r*.031*sin(i*2.4);
        b.box(x+dx*u-dz*v,.075-.01*r*r,z+dz*u+dx*v,.008,.006,.007,[leaf,white,gold,cream,red,cream][i%6],.001,i*1.5)
      }
    }
  }else if(kind==='tart'){
    for(let j=0;j<3;j++){
      const x=.081*cos(j*tau/3),z=.081*sin(j*tau/3);
      b.lathe(x,.003,z,[[0,0],[.046,0],[.064,.037],[.061,.042],[.052,.041],[.038,.015],[0,.01]],crust);
      b.wheel(x,.033,z,.054,.011,0xffc03a,.048,24);
      for(let i=0;i<17;i++)b.oval(x+.059*cos(i*tau/17),.041,z+.059*sin(i*tau/17),.006,.005,.013,i%3?0xed9c3b:0xc15d20,-i*tau/17,7);
      for(let i=0;i<8;i++)b.oval(x+.04*cos(i*4.5)*i/8,.039,z+.037*sin(i*4.5)*i/8,.004+i*.001,.001,.004,i%2?0xbc551c:0xfdda73,i,7)
    }
  }else if(kind==='croissant'){
    for(const sign of [-1,1])for(let j=-4;j<=4;j++){
      const t=j/4,k=1-.72*t*t,x=.112*t,z=sign*(.087-.049*t*t),a=Math.atan(.84*t*sign);
      b.oval(x,.038*k,z,.023*k+.019,.037*k,.059*k,j%2?crust:0xdb7222,a,12);
      b.oval(x-.012*k,.066*k,z,.008*k,.01*k,.036*k,0xfbbf60,a,9);
      b.oval(x+.004*k,.075*k,z,.003,.002,.005,white,-a,6)
    }
  }else{
    bowl(b);
    b.oval(0,.106,0,.117,.088,.117,cream,0,24);
    for(let j=0;j<30;j++){
      const d=.102*sqrt((j+.2)/30);
      b.box(cos(j*2.39)*d,.193-5.1*d*d,sin(j*2.39)*d,.033,.03,.036,j%4?0xffb113:0xe77a0e,.004,j*.91);
    }
    b.oval(.022,.208,0,.043,.041,.041,white);
    for(const s of [-1,1])b.oval(-.024,.218,s*.016,.03,.005,.014,leaf,.5*s);
    b.line([[-.068,.132,.018],[-.126,.259,.034]],.006,ink)
  }
}
export function serveSpecial(b,kind,n){
  switch(kind){
    case 'grilledShell':case 'croissant':case 'tart':case 'mangoIce':return coastalSnack(b,kind);
    case 'candy':return sugar(b);
  case 'roll':return friedRoll(b);
  case 'sweetSoup':return sweetSoup(b,n);
    case 'congee':return congee(b);
    case 'hotpot':return splitPot(b,n);
    case 'oyster':return oyster(b);
    case 'fish':return fish(b,n);
    case 'roast':return sear(b,n);
    case 'braise':return braise(b,n);
    case 'bamboo':return bamboo(b,n);
    case 'mochi':case 'patisserie':case 'bakery':return pastry(b,n,kind);
    case 'hotdog':case 'pizza':case 'jelly':case 'oden':return snack(b,kind);
    default:return false
  }
}
