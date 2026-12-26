import {iconURL} from './ui_icons.js?v=1012';
// 城市地图只标真实可达的入口。独立校园和三园的地图在各自的步行场景内绘制。
import {HOTEL_SITES} from './kempinski_sites.js?v=1012';
import {workDestinations} from './work_lounges.js?v=1012';
export function outings(ctx,walkAt){
  const school=ctx.atlas?.sites.find(s=>s.id==='one'),parks=ctx.parks;
  const station=ctx.metro?.stations.find(s=>s.name==='镇海路')||ctx.metro?.stations[0];
  const exit=station?.ENTS.find(e=>e.ref==='1')||station?.ENTS[0];
  const choices=[];
  if(ctx.hospital){
    const [x,z,yaw]=ctx.hospital.site.go;
    choices.push({id:'hospital',name:'厦门大学附属中山医院',short:'中山医院',tag:'医',cat:'医疗',color:'#097874',
      x,z,landing:{x,z,yaw},art:'zs_hospital',action:'前往医院正门',via:'中山医院',
      aliases:['厦门中山医院','厦大附属中山医院','门诊','医院','急诊','生病','看病','受伤','住院','感冒','挂号','湖滨南路209号'],
      info:'湖滨南路 209 号。沿地面引导走进门诊大厅。感冒看内科，摔伤看骨科，撞伤去急诊外科。完成最后一个项目时统一结算。',
      hint:'沿指引直接走入门诊大厅，查看导诊。'});
    for(const d of ctx.hospital.destinations||[])choices.push({...d,art:'venue999_'+d.id});
  }
  const venues=[...HOTEL_SITES,...workDestinations(),
    {id:'conrad',name:'厦门康莱德酒店',short:'康莱德',x:-693.35,z:535.35,yaw:2.356,
     aliases:['康莱德','双子塔酒店','康莱德大堂','A塔'],info:'向前走到 A 塔 3 号入口，选 37F 到空中大堂。客梯可直达 38 号码头及海景泳池，办理入住后可上 45F 海景套房。'}];
  for(const s of venues){
    const net=s.id==='island_net',office=s.id==='hai_office';
    const [cat,tag,color]=net?['网咖','玩','#7651ae']:office?['办公','办','#236492']:['酒店','宿','#975427'];
    const {id,x,z,yaw}=s;
    const hint=(net||office)?s.info:s.info+(id==='conrad'?' 37F 礼宾处可去行政层。':' 前台或客梯可去行政层。');
    choices.push({...s,info:cat==='酒店'?hint+'\n行政层可调制饮品、制作城市礼物和集章。':hint,cat,tag,color,walkIn:true,landing:{x,z,yaw},art:(office?'venue998_':'venue999_')+id,action:'前往正门',via:s.short,hint});
  }
  if(ctx.north)for(const [hub,x,z] of [['T3',3756,-10387.3],['T4',5381.9,-11452]]){
    choices.push({id:'gaoqi'+hub,hub,name:'厦门高崎国际机场 · '+hub+' 航站楼',short:'高崎'+hub,tag:'机',cat:'交通',color:'#17638b',
      x,z,landing:{x,z,yaw:-2.480},art:'gaoqi_'+hub,action:'前往'+hub+'出发层',via:'高崎机场 · '+hub,
      aliases:['高崎机场','厦门机场','机场','航站楼','飞机',hub.toLowerCase()],
      info:'湖里区 · '+hub+' 航站楼。沿出发标识前往值机柜台。两座航站楼之间可搭乘免费摆渡车。',
      hint:'进入'+hub+' 后沿出发标识去值机，换楼可乘摆渡车。'});
  }
  if(ctx.wetland)for(const [id,name,short,tag,color,x,z,yaw,art,via,hint,aliases] of [
    ['wetland','五缘湾湿地公园 · 水上迷宫','湿地公园','湿','#297761',7873.59,-8092.21,Math.atan2(13.22,-17.55),'wy_wetland','迷宫西门','从西门踏上木栈道，沿水面寻找迷宫出口。',['五缘湾公园','湿地迷宫','木栈道']],
    ['swan','五缘湾湿地公园 · 天鹅湖','天鹅湖','湖','#287374',8402.15,-8249.02,Math.atan2(-4.15,-18.98),'wy_lake','观鸟平台','沿湖边慢行道观鸟，走上栈桥看天鹅。',['黑天鹅','观鸟']],
    ['yacht','五缘湾 · 国际游艇汇','游艇港','艇','#1a5d84',8762.3,-10004.98,-1.2795,'wy_yacht','游艇港主栈桥','沿浮桥从船尾登艇，进舱可用餐、休息和看海。',['五缘湾游艇港','五缘湾游艇码头','游艇会','帆船港']]
  ])choices.push({id,name,short,tag,cat:'休闲',color,x,z,landing:{x,z,yaw},waterfront:true,art,via,hint,aliases,action:'前往'+via,info:hint});
  if(school&&ctx.firstSchool){
    const {x,z}=school.land;
    choices.push({id:'school',name:'厦门一中 · 思明校区',short:'厦门一中',tag:'中',cat:'校园',color:'#196c69',
      x,z,landing:school.land,art:'wy_campus',action:'去文园路校门',via:'文园路校门',
      aliases:['福建省厦门第一中学','厦门市第一中学','厦门第一中学','一中','厦门1中','文园路一中','文园路校门'],
      info:'从文园路校门进入。沿街可分别进入初中部和高中部，进校后打开地图可以选教学楼、食堂和田径场。',
      hint:'沿人行道走过校门，直接进入厦门一中。'});
  }
  if(parks&&exit&&ctx.metroRide){
    const via=station.name+'站 '+exit.ref+' 号口';
    choices.push({id:'park',name:'厦门方特 · 三园',short:'方特三园',tag:'园',cat:'游戏专线',color:'#944477',
      x:exit.x,z:exit.z,landing:{x:exit.stand[0],z:exit.stand[1],yaw:exit.yaw},art:'ft_parks',
      action:'乘专线去方特',via,
      aliases:['厦门方特旅游区','方特乐园','方特专线','方特站','方特游乐园','同安方特','中洲岛','东方神话','水世界','游乐场',...parks.names.map(n=>'厦门方特'+n)],
      info:'梦幻王国、东方神画、水上乐园都在中洲岛。地图标的是'+via+'，也可以在任一地铁闸机选「方特 · 三园」。',
      hint:'进入地铁站，到闸机按 F 选「方特 · 三园」。'});
  }
  function enter(o,k=-1){
    if(!o)return false;
    if(parks?.modal()){ctx.toast('请先结束当前行程或项目');return false;}
    if(choices.some(d=>d.via===ctx.quests?.nav?.n))ctx.quests.navTo(null);
    if(o.id==='park'&&parks.active()){
      parks.go(k);
      return true;
    }
    if(o.id==='school'&&ctx.firstSchool.active){
      ctx.firstSchool.leave();
      return true;
    }
    const {x,z,yaw}=o.landing;
    if(ctx.metroRide?.R.aboard)ctx.metroRide.leave();
    walkAt(x,z,yaw);
    if(o.id==='school'){

      ctx.toast('厦门一中 · 思明校区','从校门直接走进校园，按 M 查看校内地图');
    }else if(o.cat==='医疗'||o.walkIn)ctx.toast(o.short,o.hint);
    else if(o.hub||o.waterfront)ctx.toast(o.via,o.hint);
    else parks.depart(false,station,k);
    return true;
  }
  function action(o,k=-1){
    if(o.id==='school'&&ctx.firstSchool.active)return '回到校门';
    if(o.id==='park'&&parks.active())return k<0?'回三园广场':'进入'+parks.names[k];
    return o.action;
  }
  return {choices,enter,action,walkAt};
}

export function matches(o,q){
  const norm=t=>t.replace(/[ ·　]/g,'');
  const key=norm(q);
  return [o.name,o.short,...o.aliases].some(n=>norm(n).includes(key));
}

// 将专线标签错开地铁口，不让站名覆盖可点击区域。
export function drawOutings(g,choices,proj,dpr,width,height,big,selected){
  const hits=[];
  g.save();
  for(const o of choices){
    const [x,y]=proj(o.x,o.z);
    if(x<0||x>width||y<0||y>height||o===selected)continue;
    const label=big?(o.id==='park'?'方特三园 · 专线':o.short):o.short;
    g.font='900 '+(big?14:11)*dpr+'px "Microsoft YaHei", sans-serif';
    const w=g.measureText(label).width+(big?37:17)*dpr,h=(big?32:21)*dpr;
    const cx=Math.max(w*.5+3*dpr,Math.min(width-w*.5-3*dpr,x));
    let cy=y+(y>h+36*dpr?-1:1)*(h*.5+(big?32:22)*dpr);
    if(hits.some(b=>b.x0<cx+w*.5&&b.x1>cx-w*.5&&b.y0<cy+h*.5&&b.y1>cy-h*.5)){
      cy=y+(y>cy?1:-1)*(h*.5+(big?32:22)*dpr);
    }
    g.lineWidth=2*dpr;g.strokeStyle=o.color;g.fillStyle=o.color;
    g.beginPath();g.moveTo(x,y);g.lineTo(cx,cy);g.stroke();
    g.beginPath();g.arc(x,y,4*dpr,0,Math.PI*2);g.fill();
    g.strokeStyle='#fff';g.stroke();
    const x0=cx-w*.5,y0=cy-h*.5;
    g.beginPath();g.roundRect(x0,y0,w,h,h*.5);g.fill();g.stroke();
    g.textBaseline='middle';g.fillStyle='white';g.textAlign='center';
    g.fillText(label,cx+(big?9:0)*dpr,cy+.6*dpr);
    if(big){
      g.beginPath();g.arc(x0+16*dpr,cy,9*dpr,0,Math.PI*2);g.fill();
      g.fillStyle=o.color;g.font='900 '+12*dpr+'px "Microsoft YaHei"';
      g.fillText(o.tag,x0+16*dpr,cy+.6*dpr);
    }
    const it={n:o.name,x:o.x,z:o.z,cat:'outing',outing:o};
    hits.push({it,x0,y0,x1:x0+w,y1:y0+h});
    if(o.id==='school')hits.push({it,x0:x-7*dpr,x1:x+7*dpr,y0:y-7*dpr,y1:y+7*dpr});
  }
  g.restore();
  return hits;
}

export function shortcuts(parent,choices,choose){
  const holder=document.createElement('div');
  holder.className='outingLinks';
  const badges={医:'med',宿:'hotel',玩:'net',办:'office',机:'flight',湿:'lotus',湖:'swan',艇:'yacht',中:'edu',园:'ferris'};
  for(const o of choices){
    const b=document.createElement('button'),i=document.createElement('i');
    b.type='button';b.dataset.outing=o.id;i.style.background=o.color;i.textContent=o.tag;
    if(badges[o.tag]!=null){
      const m=new Image();m.alt='';m.src=iconURL(badges[o.tag]);i.replaceChildren(m);
    }
    b.append(i,o.short);b.onclick=()=>choose(o);holder.append(b);
  }
  if(choices.length)parent.append(holder);
}

export const outingStyle=`
.outingLinks{display:flex;flex-wrap:wrap;gap:6px;margin:9px 0 1px;align-items:center}
#guide .hd .outingLinks button{font-size:12px;padding-inline:4px;gap:3px}
#guide .hd .outingLinks i{width:19px;line-height:19px}
.outingLinks button,#bigmap .card .lead{background:var(--ui-hi,#fff8e8);border:2px solid var(--ui-rim,#f8daab);color:var(--ui-ink,#523826);box-shadow:0 2px 0 var(--ui-rim2,#cfac89);font:900 14px var(--ui-font,sans-serif);border-radius:24px;display:inline-flex;align-items:center;justify-content:center;padding:4px 12px 4px 6px;min-height:38px;gap:5px;cursor:pointer;white-space:nowrap}
.outingLinks i:has(img){background:none!important}
.outingLinks i{color:white;font:900 13px/23px var(--ui-font,sans-serif);width:23px;border-radius:50%}
.outingLinks i img{display:block;width:100%;aspect-ratio:1;border-radius:24%}
.outingLinks button:hover,#bigmap .card .lead:hover{border-color:var(--ui-orange,#ff814e)}
.outingLinks button:active{transform:translateY(2px);box-shadow:none}
#guide .hd .outingLinks{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:5px;max-height:145px;overflow-y:auto;scrollbar-width:thin;padding:0 2px 3px;scroll-snap-type:y proximity}
#guide .hd .outingLinks button[data-outing]{min-height:32px;justify-content:flex-start;padding:3px 5px;scroll-snap-align:start;font-size:12px;letter-spacing:0}
@media(max-height:710px){#guide .hd .outingLinks{max-height:108px}}
#guide .hd .outingLinks button{font-size:13px;padding-right:8px}
#bigmap .card .lead{padding:4px 12px;margin-left:7px;font-size:13px}
#bigmap .card .lead[hidden],#bigmap .card img[hidden]{display:none}
#bigmap .card .cover{width:100%;object-fit:cover;border-radius:12px;height:118px;margin:0 0 7px;display:block}
#bigmap .frame>.search{z-index:3}
#bigmap .search .res{max-height:54dvh;overflow-y:auto}
#bigmap .frame .card.feature{width:260px;z-index:2}
#bigmap .card.feature .go{padding:0 14px!important}
#bigmap .card.feature .x{background:#fff;color:#384359;box-shadow:0 1px 4px #25282f38}
#bigmap .frame .card .cover[hidden]{display:none}
#bigmap .frame .card.feature p{margin-bottom:10px}
#bigmap .frame .card.feature .go,#bigmap .card.feature .lead{min-height:40px}
#bigmap .frame .card.feature .go{font-size:14px!important}
#bigmap .frame [data-bus-map]{right:79px!important}
#bigmap .frame.localMap .tip,#bigmap .frame.localMap [data-bus-map]{display:none}
body:has(#bigmap.on) .park-directory,body:has(#guide:not(.off)) .park-directory,body:has(#gcard.trip[style*="block"]) .park-directory{display:none!important}
#bigmap .btns button[data-z="zone"]{white-space:nowrap;line-height:1.1!important;font-size:14px!important;letter-spacing:0}
#bigmap .frame.localMap .ttl{white-space:nowrap}
#bigmap .frame.localMap .outingLinks{display:none}
#bigmap .search:has(.res[style*="block"]) .outingLinks{display:none}
#gcard.trip{z-index:22;max-height:86dvh;overflow:auto;box-sizing:border-box}
#gcard.trip .bt button[data-a="next"]{display:none}
@media(max-width:960px){
 #bigmap .frame .ttl{display:none}
 #bigmap .frame>.search{width:min(302px,calc(100% - 84px))!important}
 #gcard.trip{left:50%!important;right:auto!important;top:50%!important;bottom:auto!important;transform:translate(-50%,-50%);width:min(340px,94vw)!important}
}
@media(max-height:610px){
 #bigmap .frame .card.feature .cover,#gcard.trip .pic{display:none}
 #bigmap .frame>.search{width:min(239px,calc(100% - 84px))!important}
 #bigmap .search .outingLinks{gap:4px}
 #bigmap .search .outingLinks button{font-size:12px;padding-right:7px}
}
@media(max-height:475px){
 #bigmap .frame .btns{bottom:14px!important;gap:7px!important}
 #bigmap .frame .btns button{width:44px!important;height:44px!important;line-height:38px!important}
 #bigmap .frame .card.feature{z-index:4}
 #guide:not(.off){top:6px!important;bottom:6px!important;max-height:96dvh!important}
 #bigmap .frame .tip{display:none}
}
@media(max-width:540px){
 #bigmap .frame [data-bus-map]{right:auto!important;left:16px;top:auto!important;bottom:54px}
}
@media(max-width:450px){
 #bigmap .frame .tip{display:none}
 #bigmap .frame .card.feature{width:min(258px,75vw)}
 #bigmap .frame>.search{left:10px!important}
 #bigmap .frame .outingLinks button{padding-right:8px;font-size:13px}
}
`;
