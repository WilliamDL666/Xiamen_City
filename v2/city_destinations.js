import {siteArt} from './wave_art.js?v=1012';
import {sportsNames,sportsColors,courtMatch,playHint} from './court_places.js?v=1012';
import {southExit} from './bay_meeting.js?v=1012';
// 体验点是集合处。专线、独立存档及自定义室内不伪装成实地建筑。
export function bayStops(ctx){
 const all=ctx.outings.choices,park=all.find(o=>o.id==='park'),port=all.find(o=>o.id==='yacht');
 const rail=ctx.metro?.all?.find(s=>s.name==='高崎');
 const show=ctx.showtime?.venue('seaworld')?.stand;
 const spot=name=>ctx.spots.find(o=>o.name===name);
 return [
    ['rail','高崎站 · 日落专列',rail&&{x:southExit.x,z:southExit.z+4.76},'地铁 1 号线 · 高崎到集美学村','海上地铁 一号线 过海'],
    ['race','白城沙滩 · 环岛竞速',{x:976,z:1074},'从白城出发，选车和赛道','赛车 环岛路 改装'],
    ['life','中山路 · 300 元人生',spot('中山路'),'人生挑战使用独立存档','赚钱 打工 生存'],
    ['home','世茂广场 · 海景宅',spot('世茂广场'),'在双子塔旁体验海景房布置','豪宅 家具 装修'],
    ['park','方特 · 岛内专线',park,park?.via+'集合，搭专线去三园','游乐园 过山车 乐园'],
    ['show','海上世界 · 跨年夜',show||spot('海上世界 · 看烟花'),'跟着节拍看海岸倒数','音乐节 烟花'],
    ['reef','五缘湾 · 沉船探潜',port,'从国际游艇汇集合，出海寻宝','潜水 海底 珊瑚'],
    ['pet','海湾公园 · 毛球乐园',{x:-1994,z:-3600},'和伙伴练习飞盘、喂食与梳毛','宠物乐园 小狗 养成']
 ].filter(r=>r[2]).map(([trip,n,p,hint,tags])=>({x:p.x,z:p.z,n,trip,id:'bay-'+trip,hint,tags,kind:3}));
}
const colors=[...sportsColors,'#624b99'];
export function destinationUI(ctx,{box,frame,me,B,select,outing,fit,reset}){
 let tab='main',kind=0,selection='',list=[];
 const courts=()=>ctx.courts?.list()||[];
 const byDistance=a=>Math.hypot(a.x-me.x,a.z-me.z);
 const sorted=rows=>[...rows].sort((a,b)=>Number(!!a.practice)-Number(!!b.practice)||byDistance(a)-byDistance(b));
 const host=document.createElement('div'),nav=document.createElement('div'),body=document.createElement('section');
 host.className='mapDirectory';host.append(nav,body);
 box.insertBefore(host,box.querySelector('.outingLinks'));
 function button(text,key,active,cb){
   const b=document.createElement('button');
   b.type='button';b.dataset.point=key;b.textContent=text;b.setAttribute('aria-pressed',active);b.onclick=cb;return b;
 }
 const pages=[['main','常用'],['sports','球场'],['journey','八景'],['hotels','酒店']];
 function page(key,k=kind,center=true){
   tab=key;kind=k;selection='';host.dataset.page=key;
   host.style.setProperty('--field',key==='hotels'?'#965a27':colors[key==='journey'?3:kind]);
   nav.replaceChildren(...pages.map(([id,title])=>button(title,id,key===id,()=>page(id))));
   body.replaceChildren();body.hidden=key==='main';host.classList.remove('picked');
   if(center)reset();
   if(key==='main'){list=[];return}
   if(key==='sports'){
     const tabs=document.createElement('nav');
     tabs.append(...sportsNames.map((name,i)=>button(name,'kind'+i,i===kind,()=>page('sports',i))));
     body.append(tabs);
   }
   list=sorted(key==='sports'?courts().filter(a=>a.kind===kind):key==='hotels'?ctx.outings.choices.filter(o=>o.cat==='酒店'):bayStops(ctx));
   const rowbox=document.createElement('div');rowbox.className='fieldRows';
   for(const [i,o] of list.entries()){
     const item=button('',o.id,false,()=>o.cat==='酒店'?outing(o):select(o));
     const n=document.createElement('b'),tag=document.createElement('i'),dist=document.createElement('span');
     tag.textContent=i+1;n.textContent=o.n||o.name;if(o.practice)item.className='practice';
     const d=byDistance(o);dist.textContent=d>999?(d/1000).toFixed(1)+' km':Math.round(d)+' m';
     item.append(tag);
     const src=siteArt(o);
     if(src){const img=new Image();img.alt='';img.loading='lazy';img.src=src;item.append(img)}
     item.append(n,dist);rowbox.append(item);
   }
   const sub=document.createElement('p');sub.textContent=key==='sports'&&kind===2?'4 处羽毛球场 · 6 处加设球网的练习场':list.length+(key==='sports'?' 处球场':key==='hotels'?' 家酒店':' 处集合点')+'　·　按距离排列';
   body.append(sub,rowbox);
   if(center&&list.length)fit(list);
 }
 page('main',0,false);
 function highlight(o){
   selection=o?.id||'';
   host.classList.toggle('picked',!!selection);
   for(const b of body.querySelectorAll('.fieldRows button'))b.setAttribute('aria-pressed',b.dataset.point===selection);
 }
 function search(q){
   const places=sorted(courts().filter(a=>courtMatch(a,q)));
   const trips=bayStops(ctx).filter(o=>('鹭岛八景'+o.n+o.tags+o.hint).replaceAll(' ','').includes(q.replaceAll(' ','')));
   return [...places,...trips].map(site=>({site,n:site.n,t:site.trip?'集合点':site.practice?'练习场':sportsNames[site.kind]+' · 可玩'}));
 }
 function paint(g,proj,dpr,w,h,big,scale){
   if(!big&&scale>5)return [];
   const filter=big&&['sports','journey'].includes(tab);
   if(big&&tab==='hotels')return [];
   const rows=filter?list:courts(),hits=[];
   g.save();g.scale(dpr,dpr);g.textAlign='center';g.textBaseline='middle';
   g.font='bold '+(big?13:10)+'px "Microsoft YaHei",sans-serif';
   for(const [i,a] of rows.entries()){
     let [x,y]=proj(a.x,a.z);x/=dpr;y/=dpr;
     if(x< -100||x>w/dpr+100||y< -25||y>h/dpr+25)continue;
     const selected=big&&B.pin?.site?.id===a.id;
     const title=filter||big&&scale<1.7;
     const text=filter?i+1+'  '+(a.trip?a.n.split(' · ')[0]:a.n.replace('软件园二期羽毛球场 · ','软件园 · ')):title?a.n:['篮','足','羽'][a.kind];
     const r=big?13:9,hw=title?g.measureText(text).width/2+11:r;
     const overlapped=()=>hits.some(q=>q.x1/dpr>x-hw-4&&q.x0/dpr<x+hw+4&&q.y1/dpr>y-r-3&&q.y0/dpr<y+r+3);
     const anchor=y;
     if(filter){for(let n=0;n<5&&overlapped();n++)y+=2*r+5}
     if(overlapped()&&!selected)continue;
     if(y!==anchor){
       g.strokeStyle=colors[a.kind];g.lineWidth=2;g.beginPath();g.moveTo(x,anchor);g.lineTo(x,y);g.stroke();
     }
     g.shadowColor='#1d30474b';g.shadowBlur=5;g.shadowOffsetY=2;g.fillStyle=selected?'#163751':a.practice?'#537584':colors[a.kind];
     g.beginPath();g.roundRect(x-hw,y-r,2*hw,2*r,r);g.fill();
     g.shadowBlur=0;g.shadowOffsetY=0;g.strokeStyle='#fffdf4';g.lineWidth=2;g.stroke();
     g.fillStyle='#fff';g.fillText(text,x,y+.5);
     hits.push({it:{site:a},x0:(x-hw)*dpr,y0:(y-r)*dpr,x1:(x+hw)*dpr,y1:(y+r)*dpr});
   }
   g.restore();return hits;
 }
 return {page,highlight,paint,search,get focused(){return tab!=='main'},get tab(){return tab}};
}
export function siteHint(a){
 return a.trip?a.hint:(a.count?a.count+' 片 · ':'')+playHint(a)+'\n到场按 F 开始，也可直接开赛';
}
export const directoryStyle=`
#bigmap .mapDirectory{margin-top:8px;--field:#16796c;pointer-events:auto}
#bigmap .mapDirectory>div,#bigmap .mapDirectory nav{display:flex;gap:3px;padding:4px;background:#fff9ef;border-radius:16px;box-shadow:0 3px 12px #35435122}
#bigmap .mapDirectory button{font:700 13px/1.25 "Microsoft YaHei",sans-serif;color:#433729;cursor:pointer;background:none;border:0;border-radius:12px;min-height:32px;flex:1;padding:4px 0}
#bigmap .mapDirectory button:hover{background:#ffe7cc}
#bigmap .mapDirectory button[aria-pressed=true]{background:var(--field);color:white}
#bigmap .mapDirectory[data-page=main]>div button[aria-pressed=true]{background:#ed783d}
#bigmap .mapDirectory section{margin-top:7px;background:#fffaf2;padding:9px;border-radius:17px;box-shadow:0 4px 14px #35394427}
#bigmap .mapDirectory nav{box-shadow:none;background:#f4e6d4}
#bigmap .mapDirectory p{font:bold 11px/1.4 "Microsoft YaHei";color:#846e59;margin:9px 5px 4px}
#bigmap .fieldRows{max-height:min(42dvh,335px);overflow:auto;scrollbar-width:thin}
#bigmap .fieldRows button{display:flex;gap:8px;align-items:center;width:100%;padding:8px 6px;text-align:left}
#bigmap .fieldRows button img{width:43px;height:32px;object-fit:cover;border-radius:8px;flex:none}
#bigmap .fieldRows button b{line-height:1.32}
#bigmap .fieldRows span{margin-left:auto;opacity:.8;font-size:11px;white-space:nowrap}
#bigmap .fieldRows i{font:700 12px/21px Arial;color:white;background:var(--field);width:21px;border-radius:8px;text-align:center;flex:none}
 #bigmap .fieldRows .practice i{background:#537584}
#bigmap .fieldRows button[aria-pressed=true] i{background:white;color:var(--field)}
#bigmap .mapDirectory:not([data-page=main])~.outingLinks,#bigmap .localMap .mapDirectory,#bigmap .search:has(.res[style*="block"]) .mapDirectory{display:none}
#bigmap .card .matchNow{margin-left:6px;border:0;border-radius:10px;background:#176753;color:white;font:bold 13px/32px "Microsoft YaHei";cursor:pointer;padding:0 12px}
#bigmap .frame .card:has(.matchNow:not([hidden])){width:276px;max-width:calc(100% - 18px);z-index:4}
#bigmap .frame .card:has(.matchNow:not([hidden])) h4{font-size:15px!important;line-height:1.4;letter-spacing:0}
@media(max-width:780px),(max-height:490px){
 #bigmap .mapDirectory.picked section{display:none}
 #bigmap .mapDirectory .fieldRows{max-height:calc(100dvh - 236px)}
}
`;

// 用真实的长边方向在底图画出场线。在球场附近放大，可以分辨相邻的两片场地。
export function drawCourtPlans(ctx,g,x,z,mpp,scale){
 if(!ctx.courts||scale>3.6)return;
 function draw(a){
   let {cx,cz,ax,az}=a;
   if(a.kind===0){
     ax=Math.sin(a.h.yaw);az=Math.cos(a.h.yaw);
     cx=a.h.x+12.425*ax;cz=a.h.z+12.425*az;
   }
   if(Math.abs(x-cx)>2100||Math.abs(z-cz)>2100)return;
   const L=[28,a.length,13.4][a.kind],W=[15,a.width,6.1][a.kind];
   g.save();g.translate(cx,cz);g.rotate(Math.atan2(az,ax));
   g.fillStyle=['#e98a57','#64b178','#4899c2'][a.kind];g.fillRect(-L/2-1,-W/2-1,L+2,W+2);
   g.strokeStyle='#fffbec';g.lineWidth=Math.max(.12,mpp*1.15);
   g.strokeRect(-L/2,-W/2,L,W);g.beginPath();g.moveTo(0,W/2);g.lineTo(0,-W/2);g.stroke();
   if(scale<1.4){
     if(a.kind!==2){g.beginPath();g.arc(0,0,a.kind===0?1.8:9.15,0,Math.PI*2);g.stroke()}
     for(const d of [-1,1]){
       if(a.kind===1)g.strokeRect(-L/2*d,-20,16.5*d,40);
       else if(a.kind===0)g.strokeRect(-14*d,-2.45,5.8*d,4.9);
       else g.strokeRect(1.98*d,-2.59,4*d,5.18);
     }
   }
   g.restore();
 }
 for(const a of ctx.courts.grounds)draw(a);
 for(const a of ctx.courts.list())if(!a.opposite&&a.kind!==2)draw(a);
}
