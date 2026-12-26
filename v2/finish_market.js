// 商超、街市和餐饮共用实物轮廓。尺寸单位为米。按品名挑选切面、外皮、枝叶和配料。
// 正面依然读取同一个商品目录，价格不烧到包装上，支持在店内更新折扣。
import {carve,crafted} from './finish_carve.js?v=1012';
import {oil,jade,gold,amber,pearl,shell,oak,tea,bottle} from './finish_objects.js?v=1012';
const {PI,sin,cos,min}=Math;
const ivory='#fff4df',cream='#ffe7aa',tomato='#eb4833',berry='#b82e47',lemon='#ffdb36',leaf='#77b13f',sage='#47923d',stem='#408033',plum='#642e68',crust='#e9903c';
function berryFruit(k,n,i){
  const c=/蓝莓/.test(n)?'#4d4d95':/阳光/.test(n)?'#91c94e':/荔枝/.test(n)?'#f56852':/车厘/.test(n)?berry:plum;
  for(let j=0;j<6;j++) {
    const s=j*1.256,r=j===5?0:.079;
    k.ball(c,sin(s)*r,j===5?.118:.047,cos(s)*r,.052,.05,.05,5);
  }
  k.line(stem,[[0,.109,0],[.043,.2,0]],.011,4);
  k.ball(leaf,.074,.184,0,.051,.013,.03,5,.9);
}
export function produce(k,n,i=0){
  const {ball:o,line:l,box:b,pot:t}=k,dir=sin(2.399*i);
  if(/生菜|叶|上海青|娃娃菜|九层塔|兰花/.test(n)){
    const col=/娃娃/.test(n)?'#b9d746':/叶|兰花/.test(n)?stem:leaf;
    t('#e6e9ae',0,0,0,[[.002,.03],[.058,.078],[.14,.073]],7);
    for(let m=0;m<5;m++){
      const a=m*1.257,x=sin(a)*.082,z=cos(a)*.083;
      l(m%2?col:leaf,[[x*.33,.044,z*.35,.54],[x*.83,.126,z*.79,1.27],[x,.177+.055*cos(2*m),z,.78],[x*1.19,.217+.041*cos(m*2),z*1.11,.19]],.052,5);
    }
  }else if(/杏鲍菇|香菇|金针/.test(n)){
    for(let j=-1;j<2;j++){
      const long=n.includes('金针'),x=j*(long?.051:.069),z=j%2*.093,h=long?.151:.081;
      t('#fff0c5',x,0,z,[[0,.029],[h,.02],[h+.002,long?.035:.071,1,long?pearl:tea],[h+.034,long?.017:.042,1,long?ivory:oak]],7);
    }
  }else if(n==='葱'){
    for(let m=-1;m<=1;m++){
      l('#eff0c1',[[m*.052,.041,.131],[m*.052,.049,.014]],.035,6);
      l('#589735',[[m*.052,.045,.017,1],[m*.061,.077,-.156,.601]],.034,5);
    }
    b(amber,0,.076,.035,.163,.012,.031);
  }else if(/姜|蒜/.test(n)){
    const garlic=n==='蒜';
    for(let j=-1;j<=1;j++)o(garlic?ivory:gold,j*.061,.058,garlic?0:.058*j,.066,.065,.081,6,j*.22);
    if(garlic)l(pearl,[[0,.07,0],[0,.152,0,.41]],.023,5);
  }else if(/黄瓜|胡萝卜|白萝卜|辣椒|玉米|香蕉|茄子/.test(n)){
    const banana=n==='香蕉',corn=n.includes('玉米'),tone=banana||corn?lemon:n==='黄瓜'?stem:n.includes('胡')?'#ff8027':n.includes('白')?ivory:n.includes('辣')?tomato:plum;
    for(const j of banana?[-1,0,1]:[0]){
      const x=j*.071;
      l(tone,[[x,.074,-.142,banana?.31:.48],[x,.065,-.059,.85],[x+dir*.021,banana?.091:.079,.06,1.06],[x,banana?.155:.089,.137,.784]],banana?.042:.078,8);
      l(banana?oak:leaf,[[x,banana?.151:.083,.132,1],[x-.009,banana?.178:.112,.168,.5]],banana?.019:.032,5);
    }
    if(corn)for(let i=0;i<5;i++)l(amber,[[-.061,.11,i*.046-.099],[0,.16,i*.046-.099],[.061,.11,i*.046-.099]],.005,4);
  }else if(/葡萄|蓝莓|阳光|荔枝|车厘/.test(n))berryFruit(k,n,i);
  else if(/豆腐/.test(n)){
    b(ivory,0,.058,0,.222,.107,.221,.01);
    b(pearl,0,.113,0,.006,.005,.204);
  }else if(/西瓜|南瓜|青椰|冬瓜/.test(n)){
    const c=n.includes('南')?'#588233':n==='青椰'?'#a4b84b':'#74c157';
    o(c,0,.138,0,.142,.145,.145,9);
    if(n!=='青椰')for(let j=0;j<6;j++){
      const a=PI*j/3,x=.142*cos(a),z=.142*sin(a);
      l(stem,[[.66*x,.041,.66*z,.534],[x,.126,z,1],[.882*x,.209,.882*z,.877],[x*.23,.281,z*.23,.375]],.012,4);
    }else t(cream,0,.25,0,[[0,.087],[.042,.042]],8);
  }else if(n.includes('榴莲')){
    o('#b89a37',0,.119,0,.113,.117,.152,7);
    for(let j=0;j<11;j++){
      const y=.064+.014*j,r=.11-.009*Math.abs(j-5),x=sin(j*2.4)*r,z=cos(j*2.4)*r;
      l('#ecd26e',[[x*.79,y,z,.92],[x*1.24,y+.039,z*1.33,.03]],.038,4);
    }
    l(oak,[[0,.201,0],[.037,.294,0]],.02,5);
  }else if(n.includes('草莓')){
    for(let j=-1;j<=1;j++){
      const x=j*.067,z=j%2*.111;
      t(tomato,x,0,z,[[.003,.017],[.078,.072],[.134,.058],[.145,.03,1,leaf]],7);
      o(stem,x,.14,z,.053,.016,.022,5);
      for(let q of [-1,1])o(cream,x+.028*q,.077,z+.061,.006,.008,.005,4);
    }
  }else{
    const pear=/梨|牛油果/.test(n),c=/番茄|苹果/.test(n)?tomato:/猕猴桃|土豆/.test(n)?'#b98b51':/茄|洋葱/.test(n)?plum:/牛油果|椒/.test(n)?sage:/桃/.test(n)?'#ef907a':/橘|橙|芒/.test(n)?'#ff9425':/柠檬/.test(n)?lemon:'#edc065';
    const h=pear?.293:.226;
    t(c,0,0,0,[[.002,.056,.64],[.036,.104,.795],[.094,.127],[.162,.119,1.03],[h*.91,pear?.051:.096,1.18],[h,.039,1.1],[h*.93,.018,.69]],9,1.04,.052*dir);
    if(!/土豆|猕猴桃/.test(n)){
      l(oak,[[0,h-.019,0],[.027,h+.044,.01,.689]],.011,5);
      o(leaf,.068,h+.028,.015,.053,.016,.032,6,.693);
    }
  }
}
export function meat(k,n,t){
  const {pot,box:b,line,ball}=k;
  const color=/鸡|排骨|鸭腿/.test(n)?'#eca282':/牛|羊/.test(n)?'#bd3934':'#e26657';
  b('#e9d8bc',0,.015,0,.286,.029,.264,.02);
  b('#fff7e9',0,.033,0,.264,.011,.242,.01);
  if(/卷|香肠/.test(n)){
    for(let j=-1;j<=1;j++){
      const x=j*.078;
      line(color,[[x,.071,-.093],[x,.071,.097]],.039,8);
      line(ivory,[[x,.111,-.091],[x-.022,.108,.006],[x+.013,.108,.083]],.005,4);
      line(pearl,[[x,.071,.097],[x,.071,.1]],.023,7);
    }
  }else if(/腿|翅/.test(n)){
    for(let j of [-1,1]){
      line(ivory,[[j*.062,.065,-.109],[j*.062,.079,.09]],.026,5);
      ball(color,.057*j,.083,.03,.057,.056,.087,7,.18);
    }
  }else if(/排|舌|胸|雪花/.test(n)){
    pot(color,0,.039,0,[[0,.109],[.012,.121],[.056,.114,1.1],[.06,.098,.95]],10,.846);
    for(let j=-1;j<=1;j++)line('#ffd4ae',[[j*.051,.1,-.062],[j*.034-.016,.1,.022],[j*.042,.101,.069]],.004,4);
  }else{
    for(let j=-1;j<=1;j++){
      b(color,.005,.061,j*.069,.214,.042,.061,.009,.022*j);
      b('#ffebd7',0,.082,j*.069+.014,.214,.003,.014,0,.023*j);
    }
  }
  b(shell,.095,.049,.083,.052,.006,.048);
}
export function bun(k,n,i=0){
  const {pot,ball,box:b,line,disk,ring}=k;
  if(/法棍|可颂|罗宋|麻薯|司康|菠萝/.test(n)){
    const curl=n==='可颂',thin=n==='法棍';
    if(thin)line(crust,[[0,.086,-.156,.52],[0,.087,-.103,1],[.012,.089,.107,1],[0,.086,.161,.44]],.069,8);
    else if(curl)for(let j=-2;j<=2;j++)ball(j%2?amber:crust,j*.051,.068,.017*j*j,.038,.067-.01*Math.abs(j),.093-.014*Math.abs(j),7,-j*.31);
    else ball('#e49c49',0,.075,0,.123,.085,.114,10);
    for(let l=-1;l<=1;l++)if(!curl)
      line(cream,[[-.047,.139,l*.064-.003],[.044,.151,l*.064+.028]],.006,5);
  }else if(/甜甜|贝果|碱水/.test(n)){
    ring(n.includes('巧克力')?tea:'#d68642',0,.049,0,.083,.081,.045,0,12);
    for(let j=0;j<8;j++)b(j%3?cream:ivory,sin(j*.785)*.083,.095,cos(j*.785)*.081,.027,.009,.009,0,j);
  }else if(/吐司/.test(n)){
    for(let j=0;j<5;j++){
      b(crust,0,.106,(j-2)*.052,.203,.207,.049,.016);
      b(cream,0,.111,(j-2)*.052+.025,.17,.172,.004,.002);
    }
  }else if(/蛋糕|千层|肉松|乳酪卷/.test(n)){
    b('#bd6c39',0,.025,0,.192,.045,.205,.009);
    for(let j=0;j<3;j++){
      b(ivory,0,.056+j*.038,0,.189,.023,.204);
      b(j===2?ivory:amber,0,.076+j*.038,0,.188,.017,.204);
    }
    ball(berry,0,.173,0,.045,.052,.044,7);
    ball(leaf,.045,.191,0,.032,.009,.017,6);
  }else if(n.includes('曲奇')){
    for(let j=0;j<3;j++){
      disk(gold,0,.016+j*.031,0,.117,.029,10);
      if(j===2)for(let l=0;l<6;l++)ball(tea,.083*sin(l*1.047),.094,.083*cos(l*1.047),.012,.007,.014,4);
    }
  }else{
    const fruit=/水果|泡芙|小贝/.test(n);
    pot(crust,0,0,0,[[0,.081],[.045,.125],[.066,.122,1.14],[.057,.099,.92,fruit?ivory:'#ffbc42']],12);
    if(fruit||n.includes('披萨')){
      for(let j=0;j<5;j++){
        const x=sin(j*1.257)*.063,z=cos(j*1.257)*.062;
        ball([amber,'#f25b3d',leaf,berry,fruit?plum:cream][j],x,.081,z,.031,.028,.038,6);
      }
    }else for(let j=0;j<3;j++)ball(oak,(j-1)*.041,.06,j%2*.043-.017,.016,.006,.014,5);
  }
}

function deli(k,n,i){
  const {box:b,pot,ball,line}=k;
  if(n.includes('烤鸡')||n.includes('烤鸭')){
    ball('#b74921',0,.088,0,.11,.093,.132,9);
    for(let s of [-1,1]){
      line(cream,[[.096*s,.049,.034],[.098*s,.057,.143]],.021);
      ball('#e58438',.084*s,.061,.075,.047,.045,.06,7);
    }
  }else if(/三文鱼|肠粉|饭团/.test(n)){
    for(let s of [-1,1]){
      ball(ivory,.061*s,.048,0,.058,.049,.091,7);
      if(n.includes('饭团'))b(stem,.061*s,.049,0,.064,.093,.169);
      else ball(n.includes('肠粉')?pearl:'#ff9364',.061*s,.092,0,.065,.026,.095,6);
    }
  }else{
    pot(oil,0,0,0,[[0,.093],[.056,.133],[.059,.127,1,gold],[.051,.114,1,pearl]],10);
    for(let j=0;j<6;j++){
      const a=j*2.4,r=.032+j*.01,fish=n.includes('沙拉');
      ball(j===1?tomato:j===3||fish?leaf:j%2?amber:oak,sin(a)*r,.088,cos(a)*r,.048,.037,.046,6);
    }
  }
}
function seafood(k,n){
  const {box:b,ball,line}=k;
  if(/活虾|龙虾|蟹/.test(n)){
    const grab=n.endsWith('蟹');
    ball('#d6593e',0,.057,0,.093,.056,grab?.073:.113,8);
    if(!grab)for(let j=0;j<3;j++)ball('#f69459',0,.056,-.045*j,.082-.015*j,.046,.043,7);
    for(const s of [-1,1]){
      if(grab||n.includes('龙虾')){
        line('#d86238',[[s*.065,.035,.025],[s*.118,.058,.086],[s*.093,.082,.109,1.5],[s*.117,.116,.148,.09]],.021,6);
      }
      for(let i=-1;i<=1;i++)line('#da583c',[[s*.068,.038,i*.043],[s*.12,.046,i*.053],[s*.143,.008,i*.064,.46]],.008,4);
      ball(oil,s*.043,.083,.048,.01,.011,.012,4);
    }
  }else if(/贝|蛤|蛎|鲍|丸|小管|虾滑/.test(n)){
    for(let j=0;j<4;j++){
      const x=j%2*.139-.072,z=j>1?.071:-.07;
      ball(n.includes('丸')?ivory:oil,x,.034,z,.059,.039,.067,7);
      ball(/蛤|贝|蛎/.test(n)?'#ecb57f':shell,x,.058,z,.041,.027,.046,6);
    }
  }else if(n.includes('三文鱼')){
    b('#ee805f',0,.04,0,.192,.073,.257,.015);
    for(let i=-1;i<=1;i++)line(cream,[[-.086,.078,i*.069-.02],[.02,.078,i*.069+.02],[.092,.078,i*.069]],.006);
  }else{
    const gold=n.includes('黄'),tone=gold?'#ebad40':'#6692a9';
    line(tone,[[0,.041,-.161,.31],[0,.058,-.049,1],[0,.067,.073,1.26],[0,.049,.156,.308]],.054,7);
    for(let s of [-1,1]){
      line(tone,[[0,.043,-.098],[s*.056,.048,-.155,.43]],.028,5);
      line(cream,[[.018*s,.081,-.08],[.026*s,.126,.052]],.005,4);
      ball(oil,.037*s,.103,.093,.012,.01,.012,5);
    }
  }
}
export function displayAt(k,p){
  const n=p.n,dept=p.dept;
  if(dept==='meat')meat(k,n);
  else if(dept==='seafood')seafood(k,n);
  else if(dept==='bakery')bun(k,n);
  else if(dept==='deli')deli(k,n);
  else produce(k,n,p.i||0);
}
export function freshCounter(root,s,zone){
  if(!crafted||![0,1,2,3,8,9].includes(zone.dept))return;
  const {x,z,w,d,goods,dept,bg}=zone,produce=dept<2,fish=dept===3,meat=dept===2;
  const length=Math.ceil(goods.length*.5),sx=w/length,deep=d*.48;
  carve(root,zone.title+' · 当日鲜品',k=>{
    const {box:b,at,sign}=k;
    goods.forEach((p,i)=>{
      const f=i<length?1:-1,dx=(i%length-(length-1)*.5)*sx;
      at(dx,1.057,f*d*.25,f===1?0:PI,1,()=>{
        const cols=sx>=1.045?3:2,rows=deep>1.24?4:3;
        const base=produce?'#916344':fish?'#85adb3':meat?'#ffdaa7':'#c79765';
        const scale=min(sx/cols/.317,(deep-.081)/rows/.336,1.24);
        // 外沿、分隔板和内衬。高低两层错位便于从走道看清后排。
        const rise=produce?.034:.026;
        for(const s of [-1,1]){
          b(base,s*(sx*.5-.035),.039,0,.036,.144,deep-.064);
          b(base,0,.018,s*(deep*.5-.045),sx-.053,.114,.03);
        }
        for(let v=0;v<rows;v++){
          const a=(.5-(v+.5)/rows)*(deep-.084);
          if(v>0)b(base,0,rise*v*.5-.001,a,sx-.098,rise*v,(deep-.083)/rows);
          for(let u=0;u<cols;u++){
            if(i%length===length-1&&v===rows-1&&sx<1.8&&(f>0?u===cols-1:u===0))continue;
            const seed=u*7+v*16+i*.37,t=(u-(cols-1)/2)*(sx-.072)/cols;
            at(t,v*rise,a,produce?.38*sin(seed):.061*cos(seed),scale*(produce?.937+.052*cos(seed):.971),()=>displayAt(k,p));
          }
        }
        if(produce&&sx>1.16&&/苹果|脐橙|番茄|贝贝南瓜|雪梨|水蜜桃|砂糖橘|西瓜/.test(p.n)){
          for(let i=0;i<2;i++)at((i-.5)*.363,.244,.013,.77*i,.879,()=>displayAt(k,p));
        }
        // 粗编条和不锈钢压边。
        b(produce?gold:'#cdd3c5',0,.078,deep*.5-.037,sx-.055,.012,.045);
        for(let j of [-1,1])b(produce?tea:oil,j*sx*.351,.012,deep*.5-.026,.067,.035,.014);
      });
    });
    // 端头侧招，避免遮挡既有价格牌。
    for(const s of [-1,1]){
      at(s*(w*.5+.016),.599,0,s*PI/2,1,()=>{
        b(oil,0,0,0,d*.79,.526,.034);
        sign(0,0,.02,d*.751,.461,zone.title,zone.code+'    /    鹭岛精选',bg,ivory);
      });
    }
  },{x,z});
}

// 货架副食品的离地高度和 UV 由原有价签系统提供。保留两面陈列及扫码识别位置。
export function aislePack(k,o,X,y,Z,wd,rh,f,c,bg,tickets){
  if(!crafted)return false;
  const {box:b,tube:t}=k,d=o.dept,bag=d==='snack'||d==='staple'||d==='frozen'||d==='meal'||d==='pet'||d==='local';
  if(bag&& !/油|罐头|机|用品|器|碗|锅|项圈/.test(o.n)){
    // 直立袋裤脚、热封顶边和软折角。
    const h=rh+.056;
    const p=(s,t,w,l)=>[X+s*wd*.5*w,y+t*h,Z+.13*l];
    const q=(a,b,c,d,tone)=>k.panel([a,b,c,d],tone);
    for(let s of [-1,1]){
      q(p(-1,0,.814,s*.51),p(1,0,.814,s*.51),p(1,.163,1,s),p(-1,.163,1,s),bg);
      q(p(-1,.163,1,s),p(1,.163,1,s),p(1,.813,.966,s*.99),p(-1,.813,.966,s*.99),c);
      q(p(-1,.813,.966,s*.99),p(1,.813,.966,s*.99),p(1,.951,.876,s*.09),p(-1,.951,.876,s*.09),c);
      for(const [a,m,u,v,l,n]of [[0,.163,.814,1,.51,1],[.163,.813,1,.966,1,.99],[.813,.951,.966,.876,.99,.09]])
        q(p(s,a,u,l),p(s,a,u,-l),p(s,m,v,-n),p(s,m,v,n),bg);
    }
    b(X,y+h*.95,Z,wd*.87,.017,.025,bg);
    tickets.pack(o,X,y+h*.177,Z+f*.132,min(wd*.851,.356),h*.628,f);
    return true;
  }
  if(d==='daily'||d==='home'||d==='digital'||d==='dairy'){
    const width=wd*.955;
    b(X,y,Z,width,rh,.26,c);
    b(X,y+.014,Z+f*.132,width*.97,.019,.008,bg);
    if(d==='dairy'){
      for(let a of [-1,1])k.panel([[X-width*.5,y+rh,Z+a*.13],[X+width*.5,y+rh,Z+a*.13],[X+width*.5,y+rh+.054,Z],[X-width*.5,y+rh+.054,Z]],ivory);
      b(X,y+rh+.054,Z,width,.025,.02,bg);
      t(X-width*.205,y+rh+.029,Z+f*.057,.028,.019,shell,6);
    }else if(d==='digital'){
      b(X,y+rh,Z,width*.81,.017,.092,oil);
      b(X,y+rh+.014,Z,width*.391,.034,.023,oil);
    }else{
      b(X,y+rh-.047,Z+f*.133,width*.846,.04,.011,bg);
      if(d==='daily'&&/纸巾/.test(o.n))b(X,y+rh,Z,width*.296,.053,.015,shell);
    }
    tickets.pack(o,X,y+.043,Z+f*.141,min(width*.883,.366),rh-.071,f);
    return true;
  }
  return false;
}

// 试吃、厨房、烘焙、饮品和海鲜处理间共用背墙，每档的工具和桌面彼此分开。
export function marketService(root,s){
  const titles=['今日试吃','现炒热档','面包工坊','咖啡果饮','渔港冰鲜'],pal=['#255344','#9c402d','#935124','#2e555e','#16587a'];
  carve(root,s.name+' · 工坊备餐区',k=>{
    const {at,box:b,line,pot,ball,disk,sign}=k;
    const spacing=(s.w-5)/5;
    for(let j=0;j<5;j++)at((j-2)*spacing,1,0,0,1,()=>{
      const w=spacing-1,col=pal[j],sav=j===0;
      // 玻璃背板位置靠墙，灯槽和竖肋不会伸进通道。
      b(col,0,.846,-1.117,w,1.855,.187);
      for(let q=0;q<w/.36;q++)b(q%2?'#e6cda1':gold,-w*.5+(q+.5)*.351,.918,-1.014,.016,1.679,.033);
      for(const t of [.211,.854,1.552]){
        b(tea,0,t,-.829,w-.126,.089,.419);
        b(amber,0,t,-.614,w-.141,.023,.017,0,0,1.1);
      }
      for(let n=-3;n<=3;n++){
        const a=n*w*.136;
        if((n+j)%3===0){
          b(oil,a,.558,-.756,min(1.363,w*.127),.513,.069);
          sign(a,.558,-.718,min(1.328,w*.122),.492,titles[j],s.name,col,ivory);
        }else{
          for(let r=-1;r<=1;r++){
            pot(r===0?shell:col,a+r*.211,.252,-.806,[[0,.093],[.264,.095],[.278,.098,1,gold],[.317,.107,1,oak]],8);
          }
        }
        for(let i=0;i<4;i++)disk(i===2?gold:shell,a,.927+i*.039,-.803,.161,.038,10);
        bottle(k,a-.291,.899,-.793,!(j%2)?jade:amber,1.13);
      }
      for(let a=-2;a<=2;a++)at(a*w*.17,0,0,0,1,()=>{
        if(sav){
          b(col,0,.016,0,1.025,.024,.665,.035);
          for(let i=-1;i<=1;i++){
            const x=i*.326;
            pot(oak,x,.034,0,[[0,.124],[.013,.14],[.029,.151,1,ivory],[.035,.148,1,gold],[.031,.127,1,shell]],12);
            const kind=['可颂','草莓蛋糕','蓝莓贝果','奶油泡芙','鲜果挞'][a+2];
            at(x,.069,0,i*.41,.81,()=>bun(k,kind));
            line(oak,[[x,.104,-.042],[x+.041,.277,-.037]],.004,4);
            if(i===0){
              b(oil,.039,.256,-.037,.124,.066,.011);
              sign(.039,.256,-.029,.113,.056,'试吃','',col,ivory);
            }
          }
          b(oil,0,.018,.494,.532,.036,.155,.01);
          b(gold,0,.136,.508,.502,.257,.042,.012);
          const name=['黄油可颂','草莓千层','蓝莓贝果','奶油泡芙','鲜果挞'][a+2];
          sign(0,.134,.531,.482,.232,name,'今日试吃',col,ivory);
        }else if(j===1){
          for(let n=0;n<12;n++)ball(n%2?leaf:cream,.243*cos(n*2.39),.423,.213*sin(n*2.39),.041,.027,.034,6);
          line(oil,[[.002,.393,.03],[.269,.606,.182],[.314,.679,.224]],.015);
        }else if(j===2){
          for(let t=-1;t<2;t++)for(let v=-2;v<=2;v++)line(cream,[[t*.26-.046,.274,v*.112-.012],[t*.26+.057,.279,v*.112+.012]],.009,5);
        }else if(j===3){
          b(oil,0,.009,.39,.728,.018,.137);
          for(let i=0;i<10;i++)b(pearl,(i-4.5)*.063,.023,.39,.027,.006,.109);
        }else{
          for(let u of [-1,1])at(.351*u,.002,.298,-u*.28,.92,()=>seafood(k,a%2?'蟹':'三文鱼'));
        }
        if(w>11){
          for(let u of [-1,1]){
            const x=u*.86;
            if(u<0)for(let i=0;i<5;i++)disk(i===2?gold:shell,x,.02+.034*i,0,.192,.032,13);
            else{
              pot(col,x,0,0,[[0,.085],[.221,.119],[.226,.122,1,gold]],10);
              for(let i=-2;i<=2;i++)line(i%2?gold:oak,[[x,.038,0],[x+i*.039,.39,.016*i]],.011);
            }
          }
        }
      });
    });
  },{z:-s.d+1.32});
}
