// v2/data/street.json 的有向车道序号与采样范围。桥面取自本局 viaductCore 最终定高的折线。
// 跨越同一道路多段车道的接缝，按路程重采样，避免图块切换和合流处的方向跳变。
export const events=[
  {id:'bridge',name:'演武大桥夜赛',area:'白城西侧 → 世茂双子塔 → 鹭江道',tone:'#1d597d',width:4.5,segments:['d69','d360','d117','d358','d9']},
  {id:'beach',name:'环岛路海风长跑',area:'白城沙滩 → 曾厝垵 → 椰风寨',tone:'#087674',width:3.4,segments:[[3481,71],2741,[2241,0,482]]},
  {id:'town',name:'双子塔街道赛',area:'大学路 → 沙坡尾 → 民族路',tone:'#ad5831',width:2.73,segments:[[1483,31],3086,3087,2967,2219]},
  {id:'lake',name:'筼筜湖环湖赛',area:'湖滨南路 → 东路 → 北路 → 西路',tone:'#355eb0',width:3.28,segments:[2583,2103,3078,2212,'d39',695,2409,2548,922,2907,2905,27,2407,2401,2404,[3718,0,84]]},
  {id:'expo',name:'会展中心滨海冲刺',area:'椰风寨 → 海峡大剧院 → 会展北',tone:'#1c717e',width:3.39,segments:[[2241,486],2625,'expo',[327,0,429]]},
  {id:'hill',name:'文曾山路计时',area:'文屏路 → 山间连续弯 → 珍珠湾',tone:'#557640',width:2.8,solo:true,segments:[846,3701]}
];
export const clamp=(a,b,v)=>Math.min(b,Math.max(a,v));
export const angle=a=>Math.atan2(Math.sin(a),Math.cos(a));
export const timeText=t=>t==null?'暂无纪录':Math.floor(Math.round(t*100)/6000)+':'+String((Math.round(t*100)%6000/100).toFixed(2)).padStart(5,'0');
function points(ctx,e){
  let path=[];
  const lanes=ctx.street.ST.lanes;
  for(const s of e.segments){
    let list;
    if(s==='expo'){
      // 会展主路在车流数据内有缺口，沿环岛东路中心线接回下一段。
      const a=path.at(-1),b=lanes[327].p[0];
      list=ctx.W.names.find(([n,p])=>n==='环岛东路'&&p[0][0]===5938)?.[1].filter(p=>p[1]<a[1]&&p[1]>b[1])||[];
      if(!list.length)list=lanes[3777].p.filter(p=>p[1]<a[1]&&p[1]>b[1]).map(([x,z])=>[x-15,z-10]);
    }else if(typeof s==='string'){
      const row=ctx._deckWays?.find(q=>q.di===Number(s.slice(1)));
      if(!row)throw Error('缺少比赛桥面');
      list=row.pts.map(p=>[p.x,p.z,p.y]);
    }else{
      const [k,i=0,j]=Array.isArray(s)?s:[s];list=lanes[k].p.slice(i,j);
    }
    for(const [x,z,y]of list){
      const g=y??ctx.ground(x,z);
      path.push([x,z,g]);
    }
  }
  return path;
}
export function track(ctx,event){
  const path=points(ctx,event),rows=[],bin=new Set();
  let last=path[0],s=0,next=0;
  for(const p of path){
    const len=Math.hypot(p[0]-last[0],p[1]-last[1]);
    if(len>.001)for(;next<=s+len;next+=2){
      const f=(next-s)/len;rows.push(p.map((v,i)=>last[i]+(v-last[i])*f));
    }
    last=p;s+=len;
  }
  if(rows.length<20)throw Error('车道不足');
  const data=rows.map(([x,z,y],i)=>{
    // 平缓接缝，陡弯保留方向。按路段分桶关闭普通交通。
    let px=0,pz=0,h=0;
    for(let d=-4;d<=4;d++){
      const a=rows[clamp(0,rows.length-1,i+d)];
      px+=a[0];pz+=a[1];h+=a[2];
    }
    if(i%3===0)for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++)bin.add((Math.floor(x/10)+a)*10000+Math.floor(z/10)+b);
    return {x:px/9,z:pz/9,y:h/9};
  });
  let length=0;
  data.forEach((q,i)=>{
    const p=data[Math.max(0,i-1)],a=data[Math.max(0,i-2)],b=data[Math.min(data.length-1,i+2)];
    length+=Math.hypot(q.x-p.x,q.y-p.y,q.z-p.z);
    q.s=length;q.yaw=Math.atan2(b.x-a.x,b.z-a.z);
    q.pitch=-Math.atan2(b.y-a.y,Math.hypot(b.x-a.x,b.z-a.z));
  });
  function at(d,side=0){
    let start=0,end=data.length-1;
    while(end-start>1){const i=(start+end)>>1;if(data[i].s<d)start=i;else end=i}
    const a=data[start],b=data[end],t=(d-a.s)/Math.max(.001,b.s-a.s);
    const yaw=a.yaw+angle(b.yaw-a.yaw)*clamp(0,1,t);
    return {x:a.x+(b.x-a.x)*t+side*Math.cos(yaw),z:a.z+(b.z-a.z)*t-side*Math.sin(yaw),y:a.y+(b.y-a.y)*t+.046,
      yaw,pitch:a.pitch+(b.pitch-a.pitch)*clamp(0,1,t)};
  }
  const count=Math.ceil(length/215);
  // 先算比例，终点与里程上限完全相等，避免乘除浮点误差错失最后一门。
  const gates=Array.from({length:count},(_,i)=>((i+1)/count)*length);
  return {data,length,at,gates,event,closed:(x,z)=>bin.has(Math.floor(x/10)*10000+Math.floor(z/10))};
}
export function mapPath(route){
  const x=route.data.map(p=>p.x),z=route.data.map(p=>p.z);
  const left=Math.min(...x),top=Math.min(...z),width=Math.max(...x)-left,height=Math.max(...z)-top;
  const k=Math.min(118/width,59/height);
  return route.data.filter((p,i)=>i%6===0).map(p=>((p.x-left-width/2)*k+69).toFixed(1)+','+((p.z-top-height/2)*k+39).toFixed(1)).join(' ');
}

