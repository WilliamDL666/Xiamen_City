// 同一套服装、体型和职业在角色创建与街坊池中共用，不写入或改写玩家姓名。
import {heroine} from './isle.js?v=1012';
export const signature={
  suit:{n:'双排扣西装',c:['#202d45','#453941','#526078','#d3c4ad']},
  block:{n:'街头拼色外套',c:['#22314b','#8f3720','#087f79','#483979']},
  site:{n:'反光工装',c:['#ef762b','#dfbc34','#11746a','#bd4f24']},
  sailor:{n:'海员制服',c:['#f3edf0','#16335d','#42689b']},
  blazer:{n:'短款西服',c:['#e6cfb5','#f0dbd7','#5e707c','#214133']},
  smock:{n:'花房围裙',c:['#56794e','#ba6954','#a68e57']},
};
const clean={jewel:null,stubble:false,lining:null,hat:null,hatColor:null,bag:null,bagColor:null,acc:null,accColor:null,glasses:null,glassesColor:null,blush:false,freckles:false};
function outfit(label,job,face,hairStyle,hairColor,top,topColor,bottom,bottomColor,shoe,shoeColor,k,w,extra={}){
  return {label,job,look:{...clean,face,hairStyle,hairColor,top,topColor,bottom,bottomColor,shoe,shoeColor,k,w,av:1,skin:'#f6d2b8',eyes:'cat',brows:'sharp',mouth:'smile',...extra}};
}
export const cast=[
  outfit('鹭江总裁','企业负责人','sculpt','slick','#211d27','suit','#202d45','pants','#222d42','loafer','#2a2026',1.09,1.01,{jewel:'leader',acc:'watch',accColor:'#dcaa55',eyes:'calm',mouth:'flat'}),
  outfit('街头潮男','舞者','oval','wave','#41312f','block','#22314b','cargo','#484d50','hightop','#e76428',1.04,.99,{jewel:'dancer',brows:'thick'}),
  outfit('海港工人','港区工人','square','buzz','#2c2430','site','#ef762b','cargo','#30465d','boots','#764636',1,1.08,{jewel:'worker',hat:'hardhat',hatColor:'#fcb924',stubble:true,skin:'#d29971',brows:'thick',eyes:'calm'}),
  outfit('画廊主理人','画廊主理人','heart','long','#402420','blazer','#e6cfb5','wide','#fff2db','loafer','#6b382d',1.06,.93,{jewel:'gallery',eyes:'lash',acc:'earrings',accColor:'#eeab4b',blush:true}),
  {label:'鹭岛旅行者',job:'旅行作家',look:{...clean,...heroine}},
  outfit('白鹭船长','客轮船长','long','side','#514644','sailor','#f3edf0','pants','#1c354f','loafer','#2b262a',1.04,1.02,{stubble:true,eyes:'calm',glasses:'gold',glassesColor:'#d59d58'}),
  outfit('花房店主','园艺师','pear','bun','#614130','smock','#56794e','wide','#ddc7a1','canvas','#bb6237',.97,.98,{eyes:'smile',freckles:true,acc:'flower',accColor:'#ef8a6b',brows:'arch'}),
  outfit('日落球手','篮球教练','soft','wave','#352628','varsity','#db5128','jeans','#425483','hightop','#c54632',1.07,1.02,{brows:'thick',skin:'#e6ab82'}),
  outfit('文创店员','文创店员','oval','bob','#512f21','cable','#d98a80','pleated','#384760','canvas','#f9f1e4',.97,.94,{eyes:'lash',blush:true,brows:'arch',bag:'tote',bagColor:'#f4d7a2'}),
  outfit('环岛车手','赛车手','kite','spiky','#422927','circuit','#9e242a','jog','#282738','hightop','#efe3d7',1.05,1.01,{brows:'thick'}),
  outfit('咖啡师','咖啡师','long','mid','#583e37','apron','#74513b','pants','#353957','sneaker','#f0efe1',1.03,.98,{glasses:'round',glassesColor:'#4c383b',eyes:'droop',brows:'arch'}),
  outfit('海岸摄影师','摄影师','heart','pony','#412726','pilot','#176269','shorts','#f7e2c6','canvas','#234565',1,.98,{eyes:'lash',hat:'cap',hatColor:'#ebc58a',bag:'backpack',bagColor:'#e79739',blush:true}),
  outfit('鹭岛跑者','运动教练','square','short','#201823','jersey','#dc5432','sportshorts','#33465c','hightop','#edb244',1.06,1.04,{skin:'#db986f',brows:'thick'}),
];
export const roleFit=t=>({suit:1.1,site:1.12,block:1.06,blazer:1.02,sailor:1.09})[t]||1;

export function craft({T,look:L,head,spine,arms,elbows,hips,base,form,oval,tube,tint,add,cy}){
  const {top,hat,hatColor}=L, milk=L.lining||'#fff8ea',ink='#202939',gold='#e7b45f';
  const suit=top==='suit'||top==='blazer', worker=top==='site',sport=top==='block',ship=top==='sailor',apron=top==='smock'||top==='apron';
  if(hat==='hardhat'){
    cy+=.025;
    const c=hatColor||'#ffc330';
    form(head,c,0,-.015,[[cy+.034,.222,.218],[cy+.038,.246,.247],[cy+.059,.244,.244],[cy+.071,.229,.232],[cy+.133,.212,.208],[cy+.21,.155,.16],[cy+.246,.082],[cy+.25,0]]);
    oval(head,tint(c,.88),0,cy+.049,.168,.224,.015,.136);
    for(const x of [-.092,0,.092])tube(head,tint(c,1.19),[[x,cy+.126,-.19],[x,cy+.234,-.065],[x,cy+.236,.042],[x,cy+.147,.175]],.014);
    oval(head,ink,0,cy+.119,.185,.04,.042,.015,0,0,.4);
    oval(head,milk,0,cy+.121,.19,.024,.026,.015,0,0,.4);
  }
  if(suit||sport||worker)return jacket({T,look:L,spine,arms,elbows,hips,form,oval,tube,tint,add});
  if(top==='jersey'){
    for(const s of [-1,1]){
      tube(spine,milk,[[s*.12,1.115,.091],[s*.095,1.084,.104],[0,1.036,.134]],.009);
      tube(spine,milk,[[s*.154,1.109,.042],[s*.143,1.016,.076],[s*.144,.941,.071]],.009);
    }
    tube(spine,milk,[[-.047,.961,.132],[.034,.961,.132],[.018,.929,.136],[-.024,.829,.13]],.014);
  }
  if(!Object.hasOwn(signature,top)&&!apron)return;
  const shade=tint(base,.57);
  // 缝合有厚度的前片，保证两侧三角面都是向外。
  function piece(c,points){
    const g=new T.BufferGeometry(),idx=[];
    for(let j=2;j<points.length;j++){
      const [x,y]=points[0],[a,b]=points[j-1],[u,v]=points[j];
      if((a-x)*(v-y)>(b-y)*(u-x))idx.push(0,j-1,j);else idx.push(0,j,j-1);
    }
    g.setAttribute('position',new T.Float32BufferAttribute(points.flat(),3));g.setIndex(idx);g.computeVertexNormals();add(g,c,spine);
  }
  function seam(c,pts,w=.004){tube(spine,c,pts,w)}

  if(!apron){
    const Y=.673;
    form(spine,base,0,0,[[Y,.165,.122],[Y+.008,.185,.135],[.694,.186,.136],[.734,.182,.133],[.82,.18,.125],[.938,.18,.136],[1.034,.201,.14],[1.076,.212,.128],[1.098,.198,.113],[1.12,.17,.102],[1.149,.097,.082],[1.15,.065,.061]],[hips,.735,.073]);
    for(let i=0;i<2;i++){
      const x=i?.196:-.196, col=base;
      form(arms[i],col,x,0,[[.69,.042],[.705,.052],[.741,.052],[.772,.061],[.825,.06],[.85,.062],[.871,.065],[.884,.064],[.905,.064],[.974,.071],[1.06,.081],[1.09,.078],[1.105,.071],[1.121,.059],[1.129,.041],[1.133,.019],[1.135,0]],[elbows[i],.882,.09]);
      form(elbows[i],milk,x,0,[[.692,.049],[.702,.054],[.716,.054]]);
      if(ship)for(const y of [.931,.97])form(arms[i],'#14263f',x,0,[[y,.073],[y+.018,.076]]);
    }
  }

  if(ship){
    // 按胸部曲线逐层裁片，不能用一个平面穿过西装中央。
    const inner=milk;
    for(const side of [-1,1]){
      const bands=[[1.156,.078,.102],[1.106,.072,.127],[1.055,.062,.144],[1.003,.046,.146],[.926,.023,.144],[.865,0,.137]];
      for(let i=1;i<bands.length;i++){
        const [u,x,a]=bands[i-1],[v,y,b]=bands[i];
        piece(inner,[[0,u,a+.003],[side*x,u,a],[side*y,v,b],[0,v,b+.003]]);
      }
    }
    seam(shade,[[0,1.15,-.084],[0,1.085,-.127],[0,1.03,-.14],[0,.94,-.136],[0,.818,-.125],[0,.737,-.133]],.002);
    {
      const c=ink;
      piece(c,[[0,.884,.15],[-.024,.994,.154],[-.009,1.089,.151],[.009,1.089,.151],[.024,.994,.154]]);
      oval(spine,c,0,1.109,.144,.024,.021,.013);
      seam(gold,[[-.021,1.013,.156],[.02,1.013,.156]],.0032);
    }
    for(const s of [-1,1]){
      {
        seam(ink,[[s*.079,1.138,.08],[s*.154,1.115,.067],[s*.191,1.099,.048]],.016);
        for(let j=0;j<3;j++)oval(spine,gold,s*(.137+j*.017),1.123-j*.006,.079,.006,.012,.005);
        seam(ink,[[s*.045,.999,.143],[s*.1,1,.125],[s*.138,1,.105]],.005);
      }
      piece('#ede9df',[[s*.081,1.155,.091],[s*.046,1.047,.149],[0,1.126,.13]]);
    }
    piece(milk,[[.069,.981,.151],[.088,1.015,.146],[.095,1,.145],[.12,1.01,.133],[.126,.982,.134]]);
    seam(ink,[[.07,.979,.15],[.124,.979,.128]],.005);
  }else{
    for (const s of [-1,1])seam('#ecc28c',[[s*.106,1.123,.072],[s*.081,1.032,.122],[s*.088,.948,.117]],.013);
    const c=L.lining||'#f6dfba';
    for(const s of [-1,1]){
      piece(c,[[0,.769,.15],[s*.098,.795,.131],[s*.098,.889,.13],[0,.889,.15]]);
      seam(shade,[[0,.875,.153],[s*.047,.875,.145],[s*.095,.875,.132]],.003);
    }
  }

}

// 四套样衣都接到同一副骨骼。裁片沿躯干弧线放样，翻领和开衩有自己的边线。
function jacket({T,look,spine,arms,elbows,hips,form,oval,tube,tint,add}){
 const {PI,sin,cos,sqrt,max,abs}=Math;
 const {top}=look,man=top==='suit',lady=top==='blazer',sport=top==='block',work=top==='site';
 const gold='#e5ab56', cream='#fff5db', navy='#22203a', leather='#30252a', ivory='#fff1dd', graphite='#30404a';
 const shell=look.topColor,shadow=tint(shell,.59),light=tint(shell,1.38);
 const fore='#ee681f',shirt=look.lining||(man?'#f4dbc7':lady?'#412a2c':sport?'#fff0dc':graphite);
 const body=[
   [man||lady?.597:.65,.172,.123],[man||lady?.606:.66,.189,.139],[.683,.19,.14],
   [.73,sport?.203:.187,.137],[.808,sport?.204:work?.19:.171,.13],[.903,sport?.203:.182,.138],
   [.986,sport?.218:.199,.145],[1.038,sport?.219:.213,.143],[1.078,.214,.128],[1.108,.189,.114],[1.121,.172,.106],[1.144,.115,.09],[1.15,.07,.078]
 ];
 const blend=[hips,.734,.09];
 form(spine,shell,0,0,body,blend);
 function depth(x,y){
   let i=1;while(i<body.length-1&&body[i][0]<y)i++;
   const [bottom,w1,d1]=body[i-1],[peak,w2,d2]=body[i],t=T.MathUtils.clamp((y-bottom)/(peak-bottom),0,1);
   return (d1+(d2-d1)*t)*sqrt(max(.01,1-(x/(w1+(w2-w1)*t))**2));
 }
 const pt=(x,y,h=0)=>[x,y,depth(x,y)+h];
 const line=(bone,c,pts,r=.0026)=>tube(bone,c,pts,r);
 const seam=(c,pts,r=.0026)=>line(spine,c,pts.map(t=>pt(...t)),r);
 const box=(b,c,x,y,z,w,h,d,rx=0,ry=0,rz=0)=>add(new T.BoxGeometry(w,h,d),c,b,x,y,z,1,1,1,rx,ry,rz);
 // 每一行的两个端点可以独立设置离衣服表面的浮起高度。
 function panel(c,rows,h=.004,anchor=spine,steps=6){
    const g=new T.BufferGeometry(),p=[],idx=[];
    for(let j=0;j<rows.length;j++){
      const [y,a,b,v=0,r=0]=rows[j];
      for(let k=0;k<=steps;k++){
        const t=k/steps,x=a+(b-a)*t;
        p.push(...pt(x,y,h+v+(r-v)*t));
        if(j&&k){
          const i=p.length/3-1,q=i-(steps+1);
          if((rows[j-1][1]+a-rows[j-1][2]-b)*(rows[j-1][0]-y)>0)idx.push(q-1,q,i-1,i-1,q,i);
          else idx.push(q-1,i-1,q,i-1,i,q);
        }
      }
    }
    g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(idx);g.computeVertexNormals();
    add(g,c,anchor,0,0,0,1,1,1,0,0,0,anchor===spine?blend:null);
 }
 function button(x,y,z,r=.008,b=spine){
   oval(b,'#614330',x,y,z,r*1.13,r*1.17,.004);
   oval(b,gold,x,y+.001,z+.002,r,r,.005);
   oval(b,'#ffebbd',x-r*.2,y+r*.34,z+.006,r*.53,r*.29,.0016);
 }
 for(let i=0;i<2;i++){
   const s=i?1:-1,a=arms[i],e=elbows[i],x=s*.196;
   const sleeve=work?graphite:sport?fore:shell;
   const pattern=sport?
     [[.692,.045],[.713,.054],[.736,.062],[.749,.077],[.771,.078],[.787,.069],[.801,.073],[.83,.075],[.856,.071],[.882,.074],[.905,.079],[.918,.085],[.936,.08],[.971,.09],[1.03,.09],[1.072,.089],[1.101,.08],[1.12,.063],[1.135,.04],[1.14,0]]:
     [[.695,.046],[.713,.053],[.738,.054],[.782,.056],[.835,.063],[.853,.062],[.861,.065],[.875,.064],[.884,.068],[.901,.066],[.954,.07],[1.035,.075],[1.069,.08],[1.095,.077],[1.114,.071],[1.127,.056],[1.135,.037],[1.139,0]];
   form(a,sleeve,x,0,pattern,[e,.882,.09]);
   if(sport){
     form(e,navy,x,0,[[.686,.044],[.691,.056],[.708,.058],[.736,.064],[.743,.067]]);
     for(const y of [.699,.72])form(e,cream,x,0,[[y,y===.699?.058:.063],[y+.009,y===.699?.06:.065]]);
     for(const [c,y,w,h,rad] of [[navy,.91,.084,.055,.094],[cream,.945,.095,.011,.096]]){
       form(a,c,x,0,[[y,w],[y+.004,w+.003],[y+h,rad]],[e,.882,.09]);
     }
   }else if(work){
     // 翻起深色衬衣袖口，前臂沿原肘骨绑定。
     form(e,look.skin||'#d29971',x,0,[[.66,.031],[.683,.042],[.705,.054],[.714,.056],[.75,.056],[.79,.059],[.83,.065],[.852,.064]]);
     form(e,'#482e26',x,0,[[.686,.042],[.689,.05],[.703,.055],[.71,.056]]);
     form(e,'#d09b57',x,0,[[.697,.055],[.701,.056]]);
     form(a,'#595d5c',x,0,[[.826,.059],[.83,.069],[.844,.073],[.859,.073],[.872,.067],[.881,.074],[.894,.072],[.9,.065]],[e,.882,.09]);
     form(a,'#776e65',x,0,[[.852,.074],[.86,.076],[.867,.072]],[e,.882,.09]);
   }else{
     form(e,man?ivory:shell,x,0,[[.682,.044],[.686,.049],[.705,.05]]);
     form(e,shadow,x,0,[[.703,.054],[.706,.055],[.71,.054]]);
     for(let j=0;j<3;j++)button(x+s*.035,.725+.018*j,.042,.006,e);
     if(man){
       for(const offset of [-.036,0,.036]){
         const path=[[.717,.054],[.81,.061],[.886,.068],[.969,.071],[1.04,.076],[1.075,.08],[1.107,.074]];
         const pts=path.map(([y,r])=>[x+offset-s*max(0,y-1.036)*.38,y,sqrt(max(0,r*r-offset*offset))+.001]);
         for(const [b,p] of [[e,pts.slice(0,3)],[a,pts.slice(2)]])line(b,'#594c56',p,.00115);
       }
     }
   }
 }
 if(man||lady){
   if(man)for(const s of [-1,1]){
     for(let i=0;i<5;i++){
       const u=.018+.034*i;
       panel('#514658',body.slice(1,-2).filter(([y,w])=>w>u).map(([y,w])=>[y,s*(u-.00095)*w/.19,s*(u+.00095)*w/.19]),.0023,spine,1);
     }
   }
   const front=man?[[1.151,-.071,.071],[1.137,-.074,.074],[1.126,-.073,.073],[1.075,-.064,.064],[1.017,-.049,.049],[.96,-.032,.032],[.9,-.012,.012],[.875,0,0]]:
   [[1.151,-.07,.07],[1.119,-.07,.07],[1.066,-.075,.075],[.995,-.078,.078],[.916,-.074,.074],[.838,-.066,.066],[.806,-.065,.065]];
   panel(shirt,front,.01);
   if(man){
     panel('#802338',[[1.111,-.011,.011],[1.022,-.024,.024],[.988,-.024,.024],[.907,-.009,.009],[.89,0,0]],.015);
     panel('#ab3143',[[1.126,-.021,.021],[1.117,-.022,.022],[1.094,-.012,.012]],.022);
     seam(gold,[[-.023,1.008,.019],[0,1.009,.02],[.023,1.01,.019]],.0031);
     for(const s of [-1,1]){
       panel('#d1b7a9',[[1.149,.007*s,.067*s],[1.121,.013*s,.069*s],[1.074,.036*s,.057*s],[1.056,.05*s,.05*s]],.021);
       panel('#fffdf6',[[1.151,.001*s,.065*s],[1.126,.013*s,.069*s],[1.079,.036*s,.057*s],[1.061,.049*s,.049*s]],.023);
     }
     panel(cream,[[1.015,.115,.122],[1.006,.083,.126],[.992,.068,.127],[.983,.07,.13]],.012);
     seam(shadow,[[.07,.982,.011],[.1,.981,.009],[.131,.98,.009]],.006);
   }else{
     for(let j=0;j<4;j++)button(.002,1.003-j*.05,.153-j*.002,.004);
     panel(leather,[[.835,-.077,.077],[.798,-.073,.073]],.012);
     box(spine,gold,0,.816,.147,.058,.033,.009);
     box(spine,leather,0,.816,.152,.045,.021,.007);
     box(spine,gold,.018,.816,.158,.023,.005,.004);
     panel('#ecdbc5',[[.797,-.063,.063],[.73,-.086,.086],[.667,-.11,.11],[.61,-.133,.133],[.596,-.133,.133]],.01);
     for(const s of [-1,1]){
       seam('#cba684',[[.064*s,.789,.013],[.086*s,.733,.017],[.108*s,.666,.017],[.13*s,.61,.013]],.0021);
       panel('#ffe2c4',[[.796,.062*s,.113*s],[.738,.081*s,.141*s],[.672,.109*s,.169*s],[.612,.131*s,.143*s]],.011);
       panel('#543638',[[1.115,s*.01,s*.062],[1.086,s*.026,s*.067],[1.051,s*.046,s*.051]],.026);
     }
     seam('#a58a6f',[[.008,.788,.014],[.015,.739,.013],[.013,.684,.014]],.0016);
   }
   for(const s of [-1,1]){

     const lapel=[[1.15,.068*s,.08*s,.009],[1.116,.071*s,.108*s,.013],[1.09,.066*s,.131*s,.016],[1.069,.06*s,.093*s,.014],
       [1.062,.059*s,.129*s,.015],[1.021,(lady?.06:.046)*s,.116*s,.013],[.964,(lady?.06:.027)*s,(lady?.105:.085)*s,.012],[.889,(lady?.057:.006)*s,(lady?.09:.044)*s,.012],[.837,(lady?.056:-.012)*s,(lady?.079:.014)*s,.008],[.813,(lady?.053:-.017)*s,(lady?.053:-.015)*s,.008]];
     panel(shadow,lapel.map(([y,a,b])=>[y-.006,a,b]),.009);
     panel(man?'#35324b':'#ffe6c8',lapel,.016);
     seam(man?'#776274':'#f9dbb5',lapel.slice(1).map(([y,x,b])=>[b,y,.018]),.0016);
     seam(man?'#1b1728':'#bb916c',lapel.map(([y,x,b,d])=>[x,y,.017+d]),.002);
     seam(shadow,[[s*.068,.749,.009],[s*.103,.742,.009],[s*.148,.734,.009]],.008);
     panel(light,[[.746,.069*s,.081*s],[.738,.068*s,.135*s],[.722,.065*s,.143*s],[.709,.065*s,.142*s],[.701,.135*s,.137*s]],.008);
     if(man){
       for(const y of [.714,.791,.869])button(s*.047,y,depth(.047,y)+.007,.0098);
       seam('#161527',[[s*.105,.965,.004],[s*.092,.912,.005],[s*.079,.82,.005],[s*.084,.772,.006]],.0021);
     }else if(s<0)button(-.087,.826,.125,.011);
   }
   if(man){
     panel('#302e48',[[.819,-.014,.003],[.78,-.018,.007],[.739,-.023,.01],[.691,-.032,.015],[.664,-.029,.021],[.612,-.013,.043],[.598,-.01,.039]],.008);
     seam(shadow,[[-.014,.812,.012],[-.019,.765,.012],[-.026,.713,.011],[-.033,.668,.011]],.002);
   }else{
     // 丝巾绕过立领，在右肩结成双尾。金色包边沿斜裁边逐点缝合。
     const teal='#007572',blue='#164a55';
     form(spine,teal,0,.01,[[1.106,.062,.074],[1.112,.093,.091],[1.124,.102,.097],[1.143,.1,.091],[1.156,.078,.078]]);
     seam(teal,[[-.076,1.144,.028],[-.034,1.126,.022],[.027,1.112,.028],[.064,1.113,.035]],.024);
     seam('#e8b166',[[-.078,1.142,.053],[-.036,1.126,.049],[.011,1.116,.053],[.064,1.108,.06]],.0025);
     const ribbon=[[1.105,.039,.078],[1.068,.055,.109],[1.028,.073,.13],[.991,.088,.13],[.964,.104,.109]];
     panel(blue,ribbon,.044);panel(teal,ribbon.map(([y,a,b])=>[y,a,(a+b)*.5]),.047);
     seam(gold,ribbon.map(([y,a,b])=>[b-.004,y,.049]),.0023);
     seam(gold,[[.085,1.002,.05],[.105,.991,.05],[.127,.984,.05]],.004);
     line(spine,blue,[[.065,1.11,.157],[.112,1.091,.144],[.157,1.087,.106],[.2,1.077,.062]],.013);
     panel(teal,[[1.118,.065,.087],[1.1,.086,.135],[1.085,.121,.18],[1.069,.158,.192],[1.042,.192,.197]],.042);
     seam(gold,[[.081,1.115,.045],[.132,1.099,.045],[.176,1.085,.046],[.191,1.068,.045],[.196,1.047,.046]],.0023);

     oval(spine,teal,.059,1.107,.162,.028,.025,.022,.2);
   }
 }
 if(work){
   const yellow='#ffd7a0',reflect='#e9e5c5';
   panel(shirt,[[1.15,-.066,.066],[1.14,-.082,.082],[1.13,-.082,.082],[1.102,-.078,.078],[1.05,-.052,.052],[.987,-.013,.013],[.975,0,0]],.017);
   panel(look.skin||'#d29971',[[1.15,-.044,.044],[1.125,-.032,.032],[1.111,-.022,.022],[1.066,0,0]],.026);
   for(const s of [-1,1]){
     panel('#40505b',[[1.148,s*.034,s*.079],[1.132,s*.031,s*.09],[1.121,s*.026,s*.1],[1.108,s*.036,s*.107],[1.06,s*.076,s*.076]],.032);
     seam('#202d36',[[s*.036,1.109,.032],[s*.076,1.064,.032],[s*.105,1.105,.032]],.0023);
     const strip=[[1.136,.089*s,.118*s],[1.11,.092*s,.135*s],[1.082,.101*s,.144*s],[1.045,.106*s,.147*s],[.999,.106*s,.145*s],[.941,.099*s,.142*s],[.897,.098*s,.139*s],[.827,.096*s,.137*s]];
     panel(reflect,strip,.008);
     line(spine,reflect,strip.map(([y,a,b])=>{const [x,u,z]=pt((a+b)/2,y,.002);return [x,u,-z]}),.017);
     for(const y of [.848,.737]){
       const r=.192,d=y>.8?.138:.141;
       form(spine,reflect,0,0,[[y,r,d],[y+.042,r+.001,d+.002]],blend);
       form(spine,yellow,0,0,[[y,r+.001,d+.001],[y+.004,r+.002,d+.002]],blend);
     }
     const pocket=(y,x,w,h)=>{
       const band=(color,y0,d,H,pad=0)=>panel(color,[[y0,(x+pad)*s,(x+w-pad)*s],[y0-H*.48,(x+pad)*s,(x+w-pad)*s],[y0-H*.95,(x+pad)*s,(x+w-pad)*s],[y0-H,(x+.008+pad)*s,(x+w-.008-pad)*s]],d);
       band('#8c391d',y,.01,h);band('#ff7727',y-.003,.014,h-.008,.004);
       band('#b54419',y,.022,.043);band('#fa8028',y+.002,.026,.038);
       for(const u of [x+.015,x+w-.014])button(s*u,y-.024,depth(u,y-.024)+.028,.0045);
       seam('#ffb66c',[[s*(x+.013),y-.048,.016],[s*(x+.014),y-h+.022,.017],[s*(x+w-.013),y-h+.012,.018]],.0017);
     };
     pocket(.994,.038,.107,.1);pocket(.826,.034,.118,.115);
   }
   seam('#252427',[[0,.658,.004],[0,.715,.01],[0,.82,.009],[0,.946,.009],[0,.985,.017]],.007);
   seam('#ad947c',[[0,.68,.013],[0,.776,.019],[0,.891,.02],[0,.976,.024]],.002);
   box(spine,'#c7bea4',0,.959,.168,.012,.036,.006);
   for(const y of [1.066,1.023,.99])button(-.006,y,depth(0,y)+.014,.004);
   // 对讲机机壳、扬声器、天线、液晶和键盘。
   box(spine,'#201e22',.103,1.006,.162,.066,.102,.033,0,.16,-.087);
   box(spine,'#474145',.106,1.007,.177,.057,.092,.011,0,.16,-.087);
   box(spine,'#95beaa',.107,1.033,.185,.042,.013,.006,0,.16,-.087);
   for(let j=0;j<4;j++)box(spine,'#171820',.108,1.017-j*.006,.186,.039,.0026,.004,0,.16,-.087);
   for(let j=0;j<3;j++)for(let k=0;k<2;k++)box(spine,j===0&&!k?'#d65d2d':'#b3aaa0',.095+j*.013,.984-k*.011,.187,.008,.006,.003,0,.16,-.087);
   line(spine,'#2d2524',[[.124,1.043,.154],[.131,1.097,.154],[.134,1.149,.154]],.0045);
   oval(spine,'#454045',.134,1.15,.154,.006,.006,.006);
   box(spine,'#332b28',.095,1.061,.163,.015,.019,.019);
 }
 if(sport){
   form(hips,shirt,0,0,[[.604,.181,.129],[.609,.202,.151],[.624,.202,.152],[.641,.201,.149],[.65,.189,.134],[.679,.19,.138]]);
   form(hips,navy,0,0,[[.638,.18,.128],[.642,.205,.154],[.681,.206,.151],[.693,.198,.141]]);
   for(const y of [.647,.666])form(hips,ivory,0,0,[[y,.207,.155],[y+.009,.207,.155]]);
   const opening=[[1.15,.066],[1.133,.07],[1.123,.073],[1.073,.049],[1.022,.033],[.973,.031],[.895,.036],[.809,.043],[.724,.054],[.68,.061],[.641,.068]];
   panel(shirt,opening.map(([y,r])=>[y,-r,r]),.014);
   for(const s of [-1,1]){
     panel(shadow,opening.map(([y,r])=>[y,s*r,s*(r+.017)]),.015);
     seam('#d6975b',opening.slice(0,-1).map(([y,r])=>[s*r,y,.02]),.0029);
     for(const [y,r] of opening.slice(2,-1))button(s*(r+.012),y,depth(r+.01,y)+.019,.0038);
     seam(cream,[[s*.077,1.145,.027],[s*.084,1.099,.024],[s*.045,1.024,.023]],.0055);
     seam(cream,[[s*.097,1.133,.019],[s*.099,1.09,.022],[s*.061,1.026,.022]],.004);
     seam('#171831',[[s*.105,.832,.003],[s*.129,.781,.009],[s*.157,.724,.009]],.011);
     seam(ivory,[[s*.11,.833,.013],[s*.134,.781,.019],[s*.16,.726,.018]],.0055);
   }
   // 海上日出绣章，左胸小章与背部大章。
   function logo(cx,cy,scale,d){
     const point=(xx,yy,r=0)=>{const [x,y,z]=pt(cx+xx*scale,cy+yy*scale,.009+r);return [x,y,z*d]};
     const sun='#ffab34';
     oval(spine,sun,...point(0,.007),.024*scale,.022*scale,.005,0,cx? .42:0);
     for(let j=0;j<=9;j++){
       const a=j*PI/9;
       line(spine,sun,[point(.031*cos(a),.007+.031*sin(a)),point(.041*cos(a),.007+.041*sin(a))],.00165*scale);
     }
     for(let j=0;j<3;j++){
       line(spine,shell,Array.from({length:11},(_,k)=>point(.009*(k-5),-.007-j*.011+.003*sin(k*1.4),.006)),.005*scale);
       line(spine,cream,Array.from({length:11},(_,k)=>point(.009*(k-5),-.007-j*.011+.003*sin(k*1.4),.012)),.0025*scale);
     }
   }
   logo(.106,.965,.98,1);logo(0,.943,2.42,-1);
   // 斜挎带与小方包做成独立曲面，避开胸章和拉链。
   const strap=[[1.138,-.146],[1.102,-.139],[1.06,-.119],[1.015,-.094],[.966,-.063],[.921,-.034],[.874,0],[.833,.037],[.793,.074],[.748,.108]];
   panel('#1b1925',strap.map(([y,x])=>[y,x-.022,x+.022]),.04);
   panel('#393643',strap.map(([y,x])=>[y,x-.014,x+.014]),.041);
   box(spine,fore,.021,.854,.19,.061,.036,.012,0,0,.62);
   box(spine,'#282631',.021,.854,.198,.047,.021,.007,0,0,.62);
   box(spine,'#28242c',.115,.769,.163,.173,.122,.076,0,.27,-.18);
   box(spine,fore,.118,.77,.169,.18,.023,.081,0,.27,-.18);
   box(spine,'#403943',.125,.765,.195,.157,.087,.033,0,.27,-.18);
   line(spine,'#cdac77',[[.053,.797,.23],[.119,.785,.218],[.196,.772,.194]],.003);
   box(spine,fore,.092,.749,.234,.015,.055,.01,0,0,-.16);
   for(const s of [-1,1]){
     line(spine,navy,[[s*.126,1.116,.111],[s*.136,1.129,.071],[s*.126,1.15,-.022],[s*.094,1.161,-.067]],.01);
     oval(spine,navy,s*.113,1.116,.129,.052,.054,.036,.35*s);
     oval(spine,'#f28c2b',s*.116,1.115,.151,.04,.04,.027,.35*s);
     oval(spine,'#282835',s*.118,1.114,.161,.032,.033,.023,.35*s);
   }
 }
}
