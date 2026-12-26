import {trimFigures} from './figure_atelier.js?v=1012';
// 海边球社 / 骑楼咖啡馆。所有部件在绑定时并入人物，运动过程中不再重建几何体。
export const collection={
  varsity:{n:'海风棒球服',c:['#ee642c','#294369','#8f3346','#126358']},
  pilot:{n:'航海夹克',c:['#16616a','#243458','#985232','#948471']},
  cable:{n:'针织开衫',c:['#d98a80','#aeaf89','#efc989','#9397c9']},
  circuit:{n:'赛道外套',c:['#213154','#9e242a','#087a70','#453756']},
  apron:{n:'咖啡师围裙',c:['#74513b','#2a625c','#396689','#a34934']},
  coast:{n:'海湾泳装',c:['#1b9eaf','#304381','#db5347','#266698']},
};
export function tailor({T,look:L,skin,base,hips,spine,legs,arms,feet,elbows,form,oval,tube,tint,add}){
  const {top,bottom,bottomColor:denim,shoe,shoeColor}=L;
  const cream=L.lining||'#fff4db', navy='#1d2d46', yellow='#ffbd50',rim=tint(base,.54),piping=tint(base,1.27);
  const sports=top==='jersey'||top==='coast', varsity=top==='varsity', cord=top==='cable', flight=top==='pilot',racer=top==='circuit';
  const coat=varsity||cord||flight||racer;
  const band=(b,c,x,h,r,d,w)=>form(b,c,x,0,[[h,r,d],[h+w,r,d]]);
  if(coat){
    form(spine,base,0,0,[[.663,.147,.108],[.676,.184,.134],[.71,.184,.135],[.736,.193,.141],[.746,.192,.14],[.765,.181,.132],[.817,.182,.134],[.91,.18,.133],[1.02,.196,.14],[1.073,.21,.134],[1.117,.177,.108],[1.146,.092,.089],[1.15,.073,.07]],[hips,.754,.091]);
    form(spine,cord?cream:rim,0,0,[[1.118,.127,.102],[1.157,.106,.091],[1.175,.094,.082],[1.174,.073,.058]]);
    for (const y of [.676,.693]) band(hips,varsity?cream:rim,0,y,.186,.139,.008);
    if(varsity||racer)for(const y of [1.139,1.154])band(spine,cream,0,y,(1.36-y)*.542,.099,.007);
    const V=cord?.106:flight?.063:.023;
    // 内搭与外衣用同一条缝线收边，避免方块贯穿开襟。
    const stops=[[.699,.009,.14],[.777,.01,.138],[.93,V*.44,.139],[1.024,V*.8,.144],[1.119,V,.116],[1.15,V*.69,.099]];
    const g=new T.BufferGeometry(),v=[],idx=[];
    for(const [y,w,z] of stops){let k=v.length/3;v.push(-w,y,z,0,y,z+.006,w,y,z);if(k)for(let i=k;i<k+2;i++)idx.push(i-3,i-2,i,i,i-2,i+1)}
    g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setIndex(idx);g.computeVertexNormals();add(g,cord||flight?cream:rim,spine);
    for(const s of [-1,1]){
      tube(spine,cord?cream:varsity?rim:piping,stops.map(([y,w,z])=>[w*s,y,z+.004]),cord?.011:.006);
      tube(spine,rim,[[s*.086,.764,.124],[s*.116,.795,.11],[s*.142,.842,.091]],.01);
      tube(spine,varsity||cord?cream:piping,[[s*.086,.768,.131],[s*.116,.799,.117],[s*.142,.845,.097]],.005);
      if(flight||racer){
        tube(spine,racer?yellow:cream,[[s*.036,.993,.142],[s*.102,1,.123],[s*.18,1.045,.067]],.01);
        tube(spine,rim,[[s*.037,.96,.141],[s*.093,.946,.127],[s*.147,.963,.091]],.004);
      }
      if(cord)for(let j=0;j<3;j++){
        const x=.081+j*.022;
        tube(spine,piping,Array.from({length:13},(_,i)=>[s*(x+.005*Math.sin(i*2.5)),.84+i*.018,(.136+.004*i/12)*Math.sqrt(1-(x/.19)**2)]),.0036);
      }
    }
    for(let j=0;j<(cord?3:6);j++)oval(spine,flight||racer?navy:cream,0,.743+j*.066,.15,.008,.008,.004);
    if(flight||racer)oval(spine,yellow,.043,.98,.147,.008,.018,.005,-.14);
    if(!cord){
      if(L.bag!=='backpack'){
        for(const s of [-1,1]){
          tube(spine,cream,[[0,.971,-.141],[s*.045,1.013,-.139],[s*.09,1.018,-.128],[s*.143,1.003,-.102]],.007);
          tube(spine,varsity?cream:yellow,[[0,.91,-.136],[s*.035,.943,-.137],[s*.088,.941,-.117]],.005);
        }
      }
      oval(spine,navy,.091,1.041,.125,.038,.04,.009,0,.38);
      oval(spine,cream,.091,1.041,.132,.033,.035,.009,0,.38);
      tube(spine,base,[[.069,1.051,.152],[.091,1.034,.144],[.115,1.053,.133]],.006);
    }
  }
  if(L.bag==='backpack'&&!trimFigures){
    for(const s of [-1,1]){
      const curve=[[s*.135,.82,-.12],[s*.17,1.112,-.079],[s*.152,1.136,.052],[s*.143,1.013,.115],[s*.136,.847,.106],[s*.173,.762,.045],[s*.162,.74,-.115]];
      tube(spine,tint(L.bagColor,.68),curve,.02);
      tube(spine,L.bagColor,curve.map(([x,y,z])=>[x,y+.004,z+.007]),.018);
      oval(spine,navy,s*.138,.906,.125,.021,.023,.009,0,s*.4);
      oval(spine,yellow,s*.14,.906,.131,.014,.015,.006,0,s*.4);
    }
    tube(spine,navy,[[-.103,.795,-.275],[0,.794,-.293],[.103,.795,-.275]],.005);
    oval(spine,cream,0,.915,-.274,.056,.037,.01);
    tube(spine,navy,[[-.033,.922,-.285],[0,.904,-.288],[.033,.922,-.285]],.006);
  }
  if(sports){
    band(spine,cream,0,1.133,.109,.096,.01);
    for(const s of [-1,1])tube(spine,cream,[[s*.134,1.084,.086],[s*.137,.974,.083],[s*.145,.768,.069],[s*.157,.694,.064]],.009);
  }
  for(let i=0;i<2;i++){
    const s=i?1:-1,x=s*.196,l=s*.091;
    if(coat){
      let fabric=varsity||top==='apron'?cream:base;
      form(arms[i],fabric,x,0,[[.692,.039],[.714,.051],[.737,.052],[.753,.064],[.763,.069],[.776,.061],[.813,.064],[.867,.069],[.89,.067],[.94,.073],[1.03,.082],[1.081,.081],[1.123,.065],[1.139,.042],[1.145,0]],[elbows[i],.882,.087]);
      for(const h of [.701,.718])band(elbows[i],varsity?base:rim,x,h,.055,.055,.009);
      for(const h of [.992,1.018])if(!cord)band(arms[i],varsity?base:racer?yellow:piping,x,h,.084,.084,.012);
    }
    if(['sneaker','canvas','hightop'].includes(shoe)){
      const accent=shoeColor||navy;
      if(shoe==='hightop'){
        form(feet[i],accent,l,-.004,[[.058,.077,.099],[.14,.079,.1],[.188,.081,.089],[.198,.072,.079]]);
        for(const y of [.16,.177])band(feet[i],cream,l,y,.083,.095,.008);
      }
      tube(feet[i],cream,[[l+s*.06,.066,.124],[l+s*.078,.075,.049],[l+s*.063,.115,-.041]],.009);
      oval(feet[i],cream,l,.079,.139,.059,.023,.035,0,0,.19);
      band(feet[i],navy,l,.015,.079,.114,.005);
    }
    if(['pants','jeans','wide','cargo','jog'].includes(bottom)){
      tube(legs[i],tint(denim,1.65),[[l+s*.076,.43,.005],[l+s*.082,.529,.01],[l+s*.085,.65,.01]],.0027);
      if(bottom==='cargo'){
        oval(legs[i],tint(denim,.77),s*.166,.491,0,.033,.079,.067);
        oval(legs[i],tint(denim,1.24),s*.178,.545,0,.024,.024,.065);
      }
      if(bottom==='jog')band(legs[i],cream,l,.48,.081,.081,.012);
    }
  }
  if(['pleated','skirt','longskirt'].includes(bottom)){
    // 前后分片收出裙褶，腰口跟胯，裙边按所在侧随大腿摆动。
    const h=bottom==='longskirt'?.22:.405, n=80, layers=[[h,.252,.194],[h+.02,.25,.193],[h+.054,.244,.184],[.601,.208,.15],[.659,.186,.13],[.695,.17,.123],[.703,.151,.106]];
    const verts=[],idx=[],cols=[],fold=bottom==='pleated';
    layers.forEach(([y,w,d],j)=>{
      for(let i=0;i<n;i++){
        const a=i*2*Math.PI/n,f=fold?[1.035,1.02,1,.953,.945][i%5]:1;
        verts.push(Math.sin(a)*w*f,y,Math.cos(a)*d*f);
        const c=j===1&&fold?new T.Color('#8194b5'):tint(denim,f<.97?.66:1);
        cols.push(c.r,c.g,c.b);
        if(j){const k=j*n+i,b=j*n+(i+1)%n;idx.push(k-n,b-n,k,k,b-n,b)}
      }
    });
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(verts,3));g.setAttribute('color',new T.Float32BufferAttribute(cols,3));g.setIndex(idx);g.computeVertexNormals();g.userData.cloth=true;add(g,denim,hips);
  }
}
