// 近距离才出现的随身物件、设备和铭牌。相同柜台共享一套网格和图集，各自随原楼层显示。
import * as T from 'three';
import {carve,crafted} from './finish_carve.js?v=1012';
import {oil,blue,amber,gold,red,pearl,shell,jade,tea,oak,cup,book,posy,penCup} from './finish_objects.js?v=1012';
import {bun} from './finish_market.js?v=1012';

const PI=Math.PI, silver='#b5c6ca',glass='#3d798b',mint='#6cedbc',lemon='#ffcb5d',slate='#203f58',rose='#a43d36',white='#fff9ee';
const samples=new Map();
export function repeatDetail(root,name,x,y,z,yaw,range,draw){
  if(!crafted||!root)return;
  let template=samples.get(name);
  if(!template){
    template=carve(new T.Group(),name,draw);samples.set(name,template);
  }
  if(!template)return;
  const holder=new T.LOD();
  holder.position.set(x,y,z);holder.rotation.y=yaw;holder.name=name;
  holder.addLevel(template.clone(),0);holder.addLevel(new T.Group(),range,.072);root.add(holder);return holder;
}

function till(k,x,y,z,s=1){
  k.at(x,y,z,0,s,()=>{
    k.box(oil,0,.035,0,.31,.07,.213,.025);
    k.box(silver,0,.144,0,.082,.222,.067,.02);
    k.box(oil,0,.283,0,.423,.294,.065,.036);
    k.sign(0,.292,.034,.374,.215,'扫码支付','PAY HERE',jade,white);
    k.box(mint,.134,.167,.036,.081,.009,.009,.004,0,.39);
    for(let i=0;i<3;i++)for(let j=-1;j<=1;j++)k.box(i===2&&j===1?amber:silver,j*.041,.074,.048+.022*i,.033,.012,.017,.005);
    k.line(oil,[[.138,.035,0],[.207,.018,-.133],[.28,.02,-.132],[.315,.01,-.21]],.01);
  });
}

function platter(k,x,y,z,c){
  k.shade(x,y+.002,z,.684,.44,.39);
  k.box(c,x,y+.015,z,.63,.026,.426,.05);
  k.box(tea,x,y+.026,z,.595,.021,.393,.035);
  k.box(shell,x,y+.038,z,.559,.013,.361,.031);
}

export function servingBowl(k,x,y,z,v=0){
  k.at(x,y,z,.04*(v-1),1,()=>{
    const c=[blue,jade,rose][v%3];
    platter(k,0,0,0,c);
    k.pot(white,0,.046,0,[[0,.067],[.015,.066,.86,c],[.058,.13],[.105,.166],[.121,.169,1,c],[.13,.17],[.13,.152,1,c],[.113,.15,1,tea]],19);
    for(let i=0;i<13;i++){
      const a=i*1.93,r=i%3===0?.049:.098;
      k.ball([red,'#ffdd94','#97b955','#f1bf88','#d69268'][i%5],Math.cos(a)*r,.165+i%2*.005,Math.sin(a)*r,.039,.017,.024,7);
    }
    k.ring('#ffe08a',.02,.172,-.003,.065,.052,.007,0,12);
    k.ball(white,-.091,.173,.034,.038,.015,.039,9);k.disk(amber,-.091,.189,.034,.023,.009,9);
    for(const s of [-1,1])k.line(oak,[[.207+s*.009,.051,.166,.71],[.25+s*.009,.051,-.154,1]],.007);
    k.line(silver,[[-.079,.177,-.022],[-.221,.281,-.114]],.012,5);
    k.pot(c,-.221,.045,.091,[[0,.037],[.046,.05],[.048,.041,1,red]],9);
  });
}

function shopCounter(k,kind,face){
  const {box,sign,at}=k,c=kind==='scm'?rose:kind==='tea'?jade:blue;
  const names=kind==='scm'?['花生酱','沙茶酱','虾油','辣酱','海苔']:kind==='tea'?['红茶','桂花','焙茶','乌龙','茉莉']:['鼓浪屿','凤梨酥','南普陀','乌龙茶','馅饼'];
  for(let j=0;j<3;j++)for(let i=0;i<15;i++){
    const x=(-4.07+i*.578)*face,y=.898+j*.65;
    if(kind==='tea'&&j===1){sign(x,y+.179,.643,.208,.148,names[i%5],'',c,shell);continue}
    const pal=[c,jade,rose,tea,blue][(i+j)%5];
    sign(x,y+.135,.676,.37,.183,names[(i+j)%5],'XIAMEN',pal,shell);
    box(gold,x,y+.26,.645,.338,.013,.009);
  }
  for(let j=0;j<6;j++){
    const x=(-3.35+j*1.23)*face;
    if(kind==='scm'){
      servingBowl(k,x,1.11,2,j);
      k.pot(rose,x+.389,1.11,1.836,[[0,.071],[.144,.076],[.16,.061,1,gold],[.18,.021,1,oil]],9);
      for(let t=0;t<4;t++)k.line(oak,[[x+.375+.007*t,1.276,1.844],[x+.331+.037*t,1.469,1.857-.018*t]],.007);
    }else if(kind==='tea'){
      platter(k,x,1.11,2,c);
      at(x+.131,1.158,2,-.05,.79,()=>bun(k,['可颂','草莓蛋糕','果挞','奶油泡芙','蓝莓贝果','法棍'][j]));
      cup(k,x-.129,1.156,2.005,.89,[shell,rose,amber][j%3],PI);
    }else{
      const hue=[jade,rose,tea][j%3];
      box(hue,x,1.392,2,.108,.537,.548,.01);box(hue,x,1.393,2,.683,.064,.542);
      box(hue,x,1.397,2.278,.439,.28,.012,.008);
      sign(x,1.397,2.29,.424,.253,names[j%5],['厦门礼物','手作点心','鹭岛纪念'][j%3],hue,shell);
      for(const s of [-1,1]){
        k.line(gold,[[x,1.669,2],[x+s*.087,1.745,1.97],[x+s*.17,1.719,2],[x+s*.13,1.681,2.03],[x,1.665,2]],.019,6);
        box(gold,x,1.392+s*.235,2.272,.628,.013,.014);
      }
    }
    if(kind!=='gift'){
      const name=kind==='scm'?'沙茶面   ¥25':'奶茶   ¥15';
      box(c,x,1.202,2.403,.467,.171,.037,.019);
      sign(x,1.201,2.424,.43,.134,name,'',c,shell);
    }
  }
  till(k,3.735*face,1.11,2.11);
  posy(k,-3.955*face,1.11,1.808,.63,c,-1);
  for(let j=0;j<25;j++)box(j%5===0?gold:'#815437',(j-12)*.331,.53,2.549,.024,.881,.031,.006);
  for(let j=0;j<2;j++)box(j?lemon:gold,0,.114+.887*j,2.55,8.407,.024,.028,0,0,.12);
  box(c,0,.556,2.571,2.14,.474,.043,.038);
  sign(0,.557,2.598,2.073,.393,kind==='scm'?'闽南 · 沙茶面':kind==='tea'?'茶饮 · 现制':'厦门 · 手信','',c,shell);
}

export function terminalShop(root,x,y,z,kind,face){
  repeatDetail(root,'高崎 · '+kind+' · '+face,x,y,z,face<0?PI:0,33,k=>shopCounter(k,kind,face));
}
// 服务台的证件读卡器、话筒、微型出票器。支持两侧控制台。
export function ticketReader(k,x,y,z,s=1){
  k.at(x,y,z,0,s,()=>{
    k.shade(0,.001,0,.42,.32);
    k.box(oil,0,.043,0,.352,.086,.274,.037);
    k.box(silver,0,.09,0,.324,.012,.24,.026);
    k.box(slate,0,.102,0,.248,.018,.172,.016);
    k.sign(0,.112,0,.203,.114,'证件感应','ID',slate,white,0,true);
    k.box(mint,0,.054,.138,.207,.016,.009,.004,0,.49);
    k.box(oil,0,.141,-.122,.101,.089,.043,.009);
    k.ball('#142230',0,.153,-.095,.024,.024,.012);
    k.ball(glass,.006,.158,-.083,.01,.01,.004);
  });
}
export function speaker(k,x,y,z,s=1){
  k.at(x,y,z,0,s,()=>{
    k.disk(oil,0,.023,0,.095,.048,10);
    k.disk(silver,0,.05,0,.071,.02,10);
    k.line(oil,[[0,.052,0],[0,.234,.025],[.015,.318,.111],[.049,.327,.18]],.011,6);
    k.ball(oil,.05,.331,.177,.031,.028,.05);
    k.ring(red,.0,.056,0,.067,.067,.007,.2);
  });
}
function paper(k,x,y,z){
  k.box(pearl,x,y+.065,z,.317,.131,.204,.03);
  k.box(blue,x,y+.073,z+.096,.248,.026,.022,.01);
  k.box(shell,x,y+.066,z+.163,.173,.006,.136);
  for(let j=0;j<8;j++)k.box(oil,x-.055+j*.009,y+.07,z+.213,.005,.003,.021);
  k.box(jade,x+.12,y+.132,z+.03,.033,.009,.066);
}

const sky='#b2e9fa';
export function terminalCounters(root,d,H){
  if(!crafted)return;
  const {c,id}=d,tint=id==='T3'?blue:jade;
  for(const sd of [-1,1]){
    const letter=id==='T3'?(sd===1?'B':'A'):(sd===1?'L':'K');
    carve(root,id+' · 值机岛 '+letter,k=>{
      for(let i=0;i<6;i++){
        const u=-8+i*3.2;
        k.sign(u,1.513,.048,.628,.331,id+'  ·  '+letter+'0'+(i+1),'行李托运',slate,sky);
        k.box(gold,u,.859,.582,1.653,.023,.044);
        k.box('#122b3d',u,.471,.608,.913,.325,.033,.021);
        k.sign(u,.469,.628,.868,.274,'国内值机','CHECK-IN',tint,shell);
        ticketReader(k,u-.655,1.145,.29,.92);
        paper(k,u+.643,1.145,.154);speaker(k,u-.328,1.145,.211,.85);
        k.box(tint,u+1.574,.233,.836,.951,.274,.023);
        k.sign(u+1.574,.236,.853,.861,.208,'行李请放此处','',tint,white);
        for(const s of [-1,1])k.box(silver,u+1.574+s*.552,.437,-.872,.047,.067,3.448,.007);
        if(i%2===0)caseTrim(k,u+1.54,.43,-.13,.49,.59,.3);
      }
    },{x:c+sd*26,z:329,y:H,range:40});
  }
  carve(root,id+' · 到达问询',k=>{
    for(let i=-1;i<2;i++){
      const x=3*i;
      k.sign(x,1.485,.087,.862,.533,id+'     '+['接机','问询','交通'][i+1],['ARRIVALS','FLIGHT INFO','TRANSFER'][i+1],tint,white);
      speaker(k,x-.698,1.18,.178);
      penCup(k,x+.706,1.18,.119,tint);
      book(k,x+1.045,1.18,.334,.035*i,'高崎机场',red,.95);
      k.box(gold,x,.995,.777,2.993,.023,.023);
      for(let n=-6;n<=6;n++)k.box(oak,x+n*.227,.538,.781,.036,.837,.043,.006);
    }
    for(const s of [-1,1]){
      posy(k,s*4.846,1.18,.079,1.4,tint);
      k.box(rose,s*2.577,1.303,.546,.514,.241,.054,.017);
      k.sign(s*2.577,1.305,.578,.47,.211,'服务台','SERVICE',rose,white);
    }
  },{x:c+20,y:0,z:326,range:34});
}
export function departuresDetail(root,x,f,H,no){
  carve(root,'登机服务 · '+no,k=>{
    for(const s of [-1,1]){
      const a=s*1.29,r=-7.98+s*1.42;
      k.sign(r,1.702,4.274,.733,.404,'环岛   XM '+no,'BOARDING PASS',blue,sky);
      k.sign(a,1.093,2.93,.295,.299,'验票','PASS',slate,mint,0,true);
      k.box('#70fac2',a,1.068,3.123,.268,.015,.015,0,0,.49);
      k.box(gold,a,.795,3.201,.31,.044,.035);
      k.sign(a,.541,3.206,.356,.315,no,'',slate,lemon);
      ticketReader(k,r-.516,1.2,4.398);
      speaker(k,r+.545,1.2,4.454,.91);
      book(k,r+.122,1.2,4.58,s*.057,s<0?'机组':'登机',s<0?amber:jade,.81);
      k.box(gold,-7.98,.965,4.782,5.279,.042,.046);
    }
    posy(k,-7.98,1.2,4.13,.866,pearl);paper(k,-7.53,1.2,4.457);
    for(let j=0;j<4;j++){
      const u=8.32+(j-1.5)*1.45,c=[jade,rose,amber,blue][j];
      k.shade(u,.01,4,1.765,2.14);
      k.box(c,u,.546,3.772,1.31,.108,1.47,.097);
      k.pillow(white,u,1.003,4.413,1.187,.456,.313,gold,.119,.03*(j-2),2,8);
      for(const s of [-1,1]){
        k.box(c,u+s*.602,.713,3.824,.132,.239,1.38,.062);
        k.box(gold,u+s*.602,.818,3.842,.137,.029,1.26,.059);
      }
      k.pillow(j%2===0?amber:jade,u+.159,.806,4.072,.684,.423,.212,white,.216,.055,2,8);
      if(j%2===0)book(k,u-.21,.613,3.41,.143,'厦门',red,1.123);
      else k.at(u-.068,0,0,PI,1,()=>k.drape(slate,lemon,0,.796,[[.635,-3.772],[.649,-3.621],[.643,-3.21],[.632,-3.008],[.533,-2.983],[.297,-2.941]],10,true,.009));
    }
  },{x,z:f,y:H,range:30});
  repeatDetail(root,'高崎 · 饮用水',x+16.4,H,278,0,20,k=>{
    for(const side of [-1,1]){
      const u=side*1.18;
      for(const s of [-1,1]){
        const v=u+s*.36,cl=s>0?red:blue;
        k.sign(v,2.049,.897,.27,.167,s===1?'热水':'冷水','',cl,white);
        k.disk(silver,v,1.634,.979,.042,.071,10);
        k.disk(cl,v,1.592,.979,.037,.022,10);
        k.disk(oil,v,1.578,.979,.028,.018,9);
        k.box(silver,v,1.046,.993,.607,.016,.201);
        for(let j=0;j<10;j++)k.box(oil,v-.256+.056*j,1.057,.995,.022,.008,.155);
        k.box(cl,v,1.362,.909,.157,.177,.033,.015);
        k.box(mint,v,1.434,.932,.041,.009,.008,.003,0,.61);
        k.sign(v,1.351,.929,.135,.101,'接水','',cl,white);
      }
      k.sign(u,.572,.843,1.207,.365,'小心热水','HOT WATER',slate,shell);
    }
  });
}

export function caseTrim(k,x,y,z,w,h,d){
  k.shade(x,y+.004,z,w*1.53,d*1.89);
  for(const s of [-1,1]){
    k.box(oil,x+s*(w*.5-.016),y+h*.568,z,.037,h+.018,d+.004,.014);
    k.box(silver,x,y+(s===1?h+.043:.059),z,w+.009,.032,d+.017,.012);
    for(let i=-2;i<=2;i++)k.box(silver,x+i*w*.135,y+h*.559,z+s*d*.496,.013,h*.776,.016,.004);
  }
  k.box(rose,x+w*.132,y+h*.66,z-d*.503,.19,.087,.018,.015);
  k.box(lemon,x+w*.132,y+h*.66,z-d*.574,.121,.013,.018,.004);
}
export function concourseSeats(root,x,z,n,h,variant){
  if(!crafted)return;
  repeatDetail(root,'高崎 · 候机排椅 '+n+(variant%2?'A':'B'),x,h,z,0,13.5,k=>{
    for(let i=0;i<n;i++){
      const u=.81*(i-(n-1)*.5),rim=variant%2?'#669dab':'#6aa496';
      k.box(rim,u,.514,-.305,.735,.023,.031);
      k.box(rim,u,1.065,.199,.704,.024,.036);
      for(const s of [-1,1])k.box(rim,u+s*.327,.81,.207,.018,.501,.021);
      k.box(silver,u-.395,.63,-.01,.058,.043,.594,.014);
      k.box(silver,u-.394,.734,-.197,.11,.064,.107,.022);
      k.box(oil,u-.394,.768,-.197,.077,.009,.03);
      k.box(amber,u-.394,.773,-.197,.053,.005,.013);
    }
    k.shade(0,.04,0,.91*n,.972,.18);
  });
}

export function railWait(root,bands){
  if(!crafted)return;
  for(const [f,g] of bands)for(let z=f+1.2;z<g-1.4;z+=3.6)for(const side of [-1,1]){
    const left=side<0?-48.5:12;
    for(let x=left;x<(side<0?-14:46.5);x+=8.4){
      const w=Math.min(x+7.6,side<0?-12:48.5)-x;
      const bag=Math.abs(Math.round(x*4+z))%3===0;
      repeatDetail(root,'厦门站 · 排椅 '+w.toFixed(1)+(bag?'行李':''),x,10,z,0,15.5,k=>{
        if(bag)caseTrim(k,.53,-.017,-.82,.43,.71,.255);
        for(let p=.62,i=0;p+.54<w;p+=1.24,i++){
          for(const s of [-1,1]){
            const a=.45+s*.19;
            k.box(blue,p,.748,a,1.179,.503,.053,.02);
            k.box(silver,p,.977,a+s*.022,1.163,.038,.04);
            k.box(silver,p-.514,.732,a+s*.02,.021,.453,.033);
            k.box(amber,p,.89,a+s*.056,.132,.061,.012,.005);
            k.box(oil,p,.341,a+s*.018,.915,.102,.048);
            for(let j=0;j<2;j++)k.box(j===0?mint:pearl,p-.053+.102*j,.348,a+s*.05,.053,.018,.016);
            k.box(silver,p-.615,.462,a+s*.513,.058,.447,.07);
            k.box(glass,p,.493,.45+s*.47,1.147,.042,.51,.044);
          }
        }
      });
    }
  }
}

export function metroFurniture(st){
  if(!crafted)return;
  const tone=[blue,'#ae5928','#206e68','#275987'][st.no]||blue;
  for(const s of [-1,1]){
    repeatDetail(st.grp,'站厅 · 自动售票 '+st.no,-8.1,-7,s*28,s>0?PI:0,23,k=>{
      for(let i=0;i<2;i++){
        const x=i===0?-.70:.70;
        k.at(0,0,.054,0,1,()=>{
        k.box(oil,x,1.324,.374,.892,.656,.033,.028);
        k.box(sky,x,1.321,.393,.813,.562,.009);
        k.sign(x,1.509,.403,.791,.162,'单程票    /    选择线路','',tone,white);
        for(let j=0;j<3;j++){
          k.sign(x-.261+j*.26,1.349,.402,.223,.094,(j+1)+'号线','',['#b65d25',jade,blue][j],white);
          for(let z=0;z<3;z++)k.box(jade,x-.31+.248*j+.062*z,1.226,.401,.023,.027,.014,.005);
        }
        k.box('#549c9a',x,1.227,.398,.622,.011,.012);
        k.sign(x,1.131,.404,.635,.073,'厦门地铁  /  XIAMEN METRO','',slate,shell);
        k.box(tone,x,1.729,.36,1.064,.121,.027);
        k.box(oil,x,.697,.376,.924,.419,.041,.02);
        k.box(silver,x,.49,.376,.775,.037,.033);
        k.box(oil,x,.286,.363,.533,.113,.042,.012);
        k.box(mint,x,.321,.388,.419,.012,.011,.004,0,.42);
        k.box(silver,x-.201,.788,.394,.242,.056,.053,.007);
        k.box(oil,x-.201,.789,.426,.195,.019,.016);
        k.box(mint,x+.222,.759,.391,.145,.034,.023);
        k.sign(x+.204,.607,.416,.261,.088,'扫码区','',tintInk,shell);
        k.sign(x-.201,.606,.421,.283,.086,'纸币入口','',tintInk,shell);
        k.sign(x,.424,.383,.522,.083,'取票   /   找零','',blue,white);
        k.box(slate,x,.075,.347,1.07,.129,.051,.013);
        });
      }
    });
    repeatDetail(st.grp,'站厅 · 进出站提示 '+st.no+(s<0?'西':'东'),0,-7,s*23,0,22,k=>{
      for(let i=0;i<8;i++){
        const x=-5.25+1.5*i;
        for(const f of [-1,1]){
          const y=f>0?0:PI;
          k.at(x,0,0,y,1,()=>{
            k.box(oil,0,1.072,.557,.318,.015,.413,.028);
            k.sign(0,1.084,.559,.286,.356,'扫码','PASS',tintInk,mint,0,true);
            k.box(i===0?amber:mint,0,1.086,.732,.26,.012,.013,.002,0,.56);
            k.box(tone,0,.573,.889,.398,.366,.033,.013);
            k.sign(0,.562,.914,.319,.284,i===0?'宽通道':('0'+(i+1)),i===0?'WIDE':'GATE',tone,white);
            k.box(silver,0,.078,.88,.391,.117,.039);
            for(const a of [-1,1])k.box(silver,a*.192,.503,.877,.019,.754,.037);
          });
        }
      }
    });
  }
  repeatDetail(st.grp,'站厅 · 客服中心',8.2,-7,-24.016,0,22,k=>{
    for(const s of [-1,1]){
      k.box(oil,.773*s,1.402,-.17,.51,.334,.092,.02);
      k.box(silver,.773*s,1.169,-.17,.081,.255,.048);
      k.sign(.773*s,1.412,-.118,.484,.284,'厦门地铁','XIAMEN METRO',blue,white);
      speaker(k,s*.326,1.09,-.119,.87);
    }
    k.box(jade,0,.754,.034,3.472,.212,.028);
    k.sign(0,.754,.055,3.276,.184,'票卡服务    /    问询    /    失物招领','',jade,white);
  });
}
const tintInk='#193449';
