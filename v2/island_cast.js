// 同一套服装、体型和职业在角色创建与街坊池中共用，不写入或改写玩家姓名。
export const signature={
  suit:{n:'双排扣西装',c:['#202d45','#453941','#526078','#d3c4ad']},
  block:{n:'街头拼色外套',c:['#22314b','#8f3720','#087f79','#483979']},
  site:{n:'反光工装',c:['#ef762b','#dfbc34','#11746a','#bd4f24']},
  sailor:{n:'海员制服',c:['#f3edf0','#16335d','#42689b']},
  blazer:{n:'短款西服',c:['#e6cfb5','#f0dbd7','#5e707c','#214133']},
  smock:{n:'花房围裙',c:['#56794e','#ba6954','#a68e57']},
};
const clean={stubble:false,lining:null,hat:null,hatColor:null,bag:null,bagColor:null,acc:null,accColor:null,glasses:null,glassesColor:null,blush:false,freckles:false};
function outfit(label,job,face,hairStyle,hairColor,top,topColor,bottom,bottomColor,shoe,shoeColor,k,w,extra={}){
  return {label,job,look:{...clean,face,hairStyle,hairColor,top,topColor,bottom,bottomColor,shoe,shoeColor,k,w,av:1,skin:'#f6d2b8',eyes:'cat',brows:'sharp',mouth:'smile',...extra}};
}
export const cast=[
  outfit('鹭江总裁','企业负责人','sculpt','slick','#211d27','suit','#202d45','pants','#222d42','loafer','#2a2026',1.09,1.01,{acc:'watch',accColor:'#dcaa55',eyes:'calm',mouth:'flat'}),
  outfit('街头潮男','舞者','oval','wave','#41312f','block','#22314b','cargo','#484d50','hightop','#e76428',1.04,.99,{acc:'headphones',accColor:'#ffac33',bag:'crossbody',bagColor:'#15182b',brows:'thick'}),
  outfit('海港工人','港区工人','square','buzz','#2c2430','site','#ef762b','cargo','#30465d','boots','#764636',1,1.08,{hat:'hardhat',hatColor:'#fcb924',stubble:true,skin:'#d29971',brows:'thick',eyes:'calm'}),
  outfit('画廊主理人','画廊主理人','heart','long','#402420','blazer','#e6cfb5','wide','#fff2db','loafer','#6b382d',1.06,.93,{eyes:'lash',acc:'earrings',accColor:'#eeab4b',blush:true}),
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
  const {top,hat,hatColor}=L, milk=L.lining||'#fff8ea',ink='#202939',gold='#e7b45f',orange='#ff7137';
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
  if(top==='jersey'){
    for(const s of [-1,1]){
      tube(spine,milk,[[s*.12,1.115,.091],[s*.095,1.084,.104],[0,1.036,.134]],.009);
      tube(spine,milk,[[s*.154,1.109,.042],[s*.143,1.016,.076],[s*.144,.941,.071]],.009);
    }
    tube(spine,milk,[[-.047,.961,.132],[.034,.961,.132],[.018,.929,.136],[-.024,.829,.13]],.014);
  }
  if(!Object.hasOwn(signature,top)&&!apron)return;
  if(worker){
    for(const s of [-1,1]){
      const x=s*.15;
      oval(hips,ink,x,.659,.092,.041,.052,.028);
      oval(hips,gold,x,.663,.119,.019,.015,.004);
    }
  }
  const shade=tint(base,.57),light=tint(base,1.5);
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
  const silhouette=sport?1.09:1;
  if(!apron){
    const Y=suit?.619:.673;
    form(spine,base,0,0,[[Y,.165,.122],[Y+.008,.185,.135],[.694,.186,.136],[.734,.182*silhouette,.133],[.82,(suit?.166:.18)*silhouette,.125],[.938,.18*silhouette,.136],[1.034,.201*silhouette,.14],[1.076,.212,.128],[1.098,.198,.113],[1.12,.17,.102],[1.149,.097,.082],[1.15,.065,.061]],[hips,.735,.073]);
    for(let i=0;i<2;i++){
      const x=i?.196:-.196, col=worker?ink:base;
      form(arms[i],col,x,0,[[.69,.042],[.705,.052],[.741,.052],[.772,.061],[.825,.06],[.85,.062],[.871,.065],[.884,.064],[.905,.064],[.974,sport?.09:.071],[1.06,sport?.091:.081],[1.09,.078],[1.105,.071],[1.121,.059],[1.129,.041],[1.133,.019],[1.135,0]],[elbows[i],.882,.09]);
      form(elbows[i],sport?orange:worker?'#ffb033':milk,x,0,[[.692,.049],[.702,.054],[.716,.054]]);
      if(worker||ship||sport)for(const y of [.931,.97])form(arms[i],sport?orange:ship?'#14263f':milk,x,0,[[y,sport?.089:.073],[y+.018,sport?.092:.076]]);
      if(suit)for(let j=0;j<3;j++)oval(elbows[i],gold,x+(i?.049:-.049),.737+.017*j,.018,.006,.006,.005);
    }
  }

  if(suit||ship){
    // 按胸部曲线逐层裁片，不能用一个平面穿过西装中央。
    const inner=top==='blazer'?(L.lining||ink):milk;
    for(const side of [-1,1]){
      const bands=[[1.156,.078,.102],[1.106,.072,.127],[1.055,.062,.144],[1.003,.046,.146],[.926,.023,.144],[.865,0,.137]];
      for(let i=1;i<bands.length;i++){
        const [u,x,a]=bands[i-1],[v,y,b]=bands[i];
        piece(inner,[[0,u,a+.003],[side*x,u,a],[side*y,v,b],[0,v,b+.003]]);
      }
      if(suit)seam(light,[[side*.125,1.076,-.106],[side*.101,.963,-.12],[side*.086,.827,-.112],[side*.103,.736,-.113]],.002);
    }
    seam(shade,[[0,1.15,-.084],[0,1.085,-.127],[0,1.03,-.14],[0,.94,-.136],[0,.818,-.125],[0,.737,-.133]],.002);
    if(suit)tube(hips,shade,[[0,.704,-.136],[.004,.628,-.137]],.003);
    if(top!=='blazer'){
      const c=ship?ink:'#9b3147';
      piece(c,[[0,.884,.15],[-.024,.994,.154],[-.009,1.089,.151],[.009,1.089,.151],[.024,.994,.154]]);
      oval(spine,c,0,1.109,.144,.024,.021,.013);
      seam(gold,[[-.021,1.013,.156],[.02,1.013,.156]],.0032);
    }
    for(const s of [-1,1]){
      const row=(dy=0)=>[[s*.085,1.148,.107],[s*.13,1.087,.112],[s*.094,1.066,.133],[s*.119,1.045,.122],[s*.024,.884+dy,.149],[0,.843+dy,.141]];
      if(suit){
        piece(shade,row());seam(tint(base,1.67),row().slice(1),.003);
        piece(light,[[s*.085,1.149,.106],[s*.102,1.082,.133],[0,.846,.147],[s*.046,1.057,.154]]);
        seam(shade,[[s*.055,.766,.137],[s*.114,.755,.112],[s*.137,.749,.087]],.008);
        seam(light,[[s*.055,.773,.137],[s*.114,.762,.112],[s*.137,.757,.087]],.003);
        for(const y of [.713,.791,.867])oval(spine,top==='suit'?gold:ink,s*.043,y,.135,.009,.009,.005);
      }else{
        seam(ink,[[s*.079,1.138,.08],[s*.154,1.115,.067],[s*.191,1.099,.048]],.016);
        for(let j=0;j<3;j++)oval(spine,gold,s*(.137+j*.017),1.123-j*.006,.079,.006,.012,.005);
        seam(ink,[[s*.045,.999,.143],[s*.1,1,.125],[s*.138,1,.105]],.005);
      }
      if(top!=='blazer')piece('#ede9df',[[s*.081,1.155,.091],[s*.046,1.047,.149],[0,1.126,.13]]);
    }
    piece(milk,[[.069,.981,.151],[.088,1.015,.146],[.095,1,.145],[.12,1.01,.133],[.126,.982,.134]]);
    seam(ink,[[.07,.979,.15],[.124,.979,.128]],.005);
  }else if(worker){
    for(const s of [-1,1]){
      for(const z of [1,-1])tube(spine,'#fff2ae',[[s*.118,1.116,z*.09],[s*.102,1.03,z*.119],[s*.1,.878,z*.111],[s*.099,.718,z*.112]],.019);
    }
    for(const y of [.745,.804])form(spine,'#faffdb',0,0,[[y,.187,.137],[y+.024,.187,.136]]);
    seam(ink,[[0,.68,.138],[0,1.026,.144],[0,1.145,.095]],.006);
    piece(milk,[[.033,.936,.146],[.111,.936,.13],[.111,1.005,.13],[.033,1.005,.146]]);
    seam(ink,[[.049,.973,.148],[.097,.973,.142]],.006);
  }else if(sport){
    form(spine,ink,0,-.049,[[1.07,.143,.111],[1.109,.166,.145],[1.163,.14,.14],[1.175,.1,.119],[1.166,.076,.098]]);
    for(const s of [-1,1]){
      piece(orange,[[s*.186,1.093,.096],[s*.158,1.015,.107],[s*.024,.96,.151],[s*.074,1.056,.143]]);
      seam(milk,[[s*.171,.939,.078],[s*.123,.928,.117],[s*.018,.905,.147]],.008);
      seam(milk,[[s*.049,1.135,.126],[s*.044,1.075,.146],[s*.05,.986,.154]],.004);
      oval(spine,gold,s*.05,.982,.154,.006,.014,.006);
    }
    // 背面夕阳海浪绣章
    oval(spine,orange,.012,.987,-.139,.054,.052,.006);
    for(let j=0;j<3;j++)seam(j===1?orange:milk,Array.from({length:15},(_,i)=>{
      const x=(i-7)*.017,y=.934-.024*j+.012*Math.sin(i*.58+j*.4);
      return [x,y,-.141*Math.sqrt(1-(x/.195)**2)];
    }),.006);
    form(hips,shade,0,0,[[.644,.178,.13],[.658,.196,.137],[.69,.195,.139]]);
  }else{
    for (const s of [-1,1])seam('#ecc28c',[[s*.106,1.123,.072],[s*.081,1.032,.122],[s*.088,.948,.117]],.013);
    const c=L.lining||'#f6dfba';
    for(const s of [-1,1]){
      piece(c,[[0,.769,.15],[s*.098,.795,.131],[s*.098,.889,.13],[0,.889,.15]]);
      seam(shade,[[0,.875,.153],[s*.047,.875,.145],[s*.095,.875,.132]],.003);
    }
  }

}
