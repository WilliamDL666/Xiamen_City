import {jobCover} from './ui_icons.js?v=1012';
// 厦门·山海之间 | 网页端原有中文手机。沿用奶油白与海岛橙、城市音量设置及现有角色。
const pics=['司机','商超','礼宾','旅拍','宠物','供货','地勤','船长','咖啡','搬家','演奏','店主'];
export const picture=(i,cls='')=>'<span class="shift-art '+cls+'" role="img" aria-label="'+pics[i]+'" style="--x:'+(i%4*100/3)+'%;--y:'+Math.floor(i/4)*50+'%"></span>';
const e=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const price=n=>'¥'+Math.round(n).toLocaleString('zh-CN');
const dist=m=>m<1000?Math.round(m)+' 米':(m/1000).toFixed(1)+' 公里';
const cats=[['全部'],['餐饮','milktea','brew','stall','cook','waiter'],['服务','stock','ground','bell','courier','haul'],['体验','lens','live','care','tour','sail','catch']];
const ad=(o)=>o.art!=null?picture(o.art):`<img class="shift-art" src="${jobCover(o.role)||jobCover("waiter")}" alt="">`;
const tab=(k,name,on)=>`<button data-xw="${k}" aria-pressed="${on}">${name}</button>`;
const day=c=>Math.floor(c.game.clock()/1440);
const payouts=c=>c.game.S.log.filter(l=>l.d===day(c)&&l.amt>0&&/^(打工 · |兼职奖励 · |网约车 · |外卖 · |卖鱼 · |我的店 · )/.test(l.text));
function journal(c,S){
 const ledger=S.ledger||[],d=day(c),b=payouts(c),n=b.reduce((n,l)=>n+l.amt,0);
 const jobs=Object.values(S.j).filter(o=>o.shifts>0);
 const a=jobs.reduce((n,l)=>n+l.earned,0),shifts=jobs.reduce((n,l)=>n+l.shifts,0);
 const row=(t,desc,v)=>`<div class="sh-receipt"><div><b>${e(t)}</b><small>${e(desc)}</small></div><strong>+${price(v)}</strong></div>`;
 return `<div class="sh-stats"><div>今日入账<b>${price(n)}</b></div><div>历次班薪<b>${price(a)}</b></div><div>总班次<b>${shifts}</b></div></div>
 <h4>今日收入 · 钱包最近 60 笔</h4>${b.map(l=>row(l.text,l.t,l.amt)).join('')||'<p>今天还没开工，去附近挑一份工作吧。</p>'}
 <h4>班次记录</h4>${ledger.map(l=>row(l.name+' · '+l.job,(d===l.d?'今天':'第 '+(l.d+1)+' 天')+' '+l.t+'　'+(l.quit?'提前下班':'★'.repeat(l.stars))+'　'+l.served+l.unit,l.total)).join('')||'<p>下班后可查看最近 60 班的评价和实收工资。</p>'}`;
}
function extras(c,S,A){
 const card=(art,n,d,ev,reward,page,action)=>`<button class="sh-contract" data-xw="app:${page}">${picture(art)}<span><b>${n}</b><small>${d}</small><em>${S.awards?.[ev]===day(c)?'今日已领取':reward}　·　${action} ›</em></span></button>`;
 return card(0,'鹭约车司机','开车上线，接到乘客后送至目的地。','taxi_done','首单 +¥8','job','去接单')+
 card(1,'同城外卖','骑电动车上线，取餐后按时送达。','food_done','首单 +¥6','job','去接单')+
 card(11,'经营自己的店','买下店面、升级装修、招聘员工，次日结算。','biz_buy','当天首家新店 +¥60','biz','我的店')+
 '<h4>限时加薪</h4>'+ (A.filter(o=>o.extra[0]&&o.open&&!o.locked).map(cardFor).join('')||'<p>当前没有额外补贴，饭点和夜间再来看看。</p>');
}
function cardFor(o){
 const [bonus,name]=o.extra;
 return `<button class="sh-listing${o.open?'':' closed'}" data-xw="open:${o.id}">
 ${ad(o)}<span class="sh-label"><b>${e(o.title)}<i>${o.locked?'暂缓':!o.open?'打烊':bonus?'+'+bonus+' 元':o.distance}</i></b>
 <small>${e(o.where)} · ${e(o.shop)}</small><span class="sh-rate">${o.pay.base?'¥'+o.pay.base+' + ':''}¥${o.pay.per}/${e(o.pay.unit)}<small>${o.cut?'六折':bonus&&o.open?name:o.open?'Lv.'+o.lv:Math.floor(o.hours[0]/60)+':'+String(o.hours[0]%60).padStart(2,'0')+' 开'}</small></span></span></button>`;
}
export function board(c,A,view,cat,sort,cur){
 const P=c.getMode()==='drive'?c.drive.S:c.__P,S=c.work.state();
 A.forEach(o=>{o.d=Math.hypot(o.at.x-P.x,o.at.z-P.z);o.distance=o.park?'专线':dist(o.d)});
 const available=A.filter(o=>o.open&&!o.locked),cj=A.find(o=>o.id===cur);
 let h=`<div class="shift-board"><header><span>${cj?'当班中':'岛上招募　/　'+new Set(A.map(o=>o.role)).size+' 种职业'}</span><strong>${cj?e(cj.shop):available.length+' 个岗位营业中'}</strong><small>${cj?e(cj.title)+' · 完工自动结算':'共 '+A.length+' 个岗位　·　体力 '+Math.floor(c.game.S.st)}</small></header>
 <div class="sh-tabs">${['附近','全城','临时单','收入'].map((n,i)=>tab('view:'+i,n,i===view)).join('')}</div>`;
 if(view===3)return h+journal(c,S)+'</div>';
 if(view===2)return h+extras(c,S,A)+'</div>';
 const pay=o=>((o.pay.base+o.pay.per*({live:16,catch:2,lens:3,haul:3,sail:3,stall:12,tour:5,courier:6}[o.role]||4)+(o.extra[0]||0))*(o.cut?.6:1));
 const items=(view?A:available).filter(o=>!cat||cats[cat].includes(o.role)).sort((a,b)=>
 Number(b.id===cur)-Number(a.id===cur)||Number(!b.locked&&b.open)-Number(!a.locked&&a.open)||
 (sort===1?pay(b)-pay(a):sort===2?a.st-b.st:0)||a.d-b.d);
 const rows=view?items:items.slice(0,8);
 return h+`<div class="sh-filters">${cats.map(([n],i)=>tab('cat:'+i,n,cat===i)).join('')}</div>
 <div class="sh-sort">${view?items.length+' 个岗位':rows.length+' 个就近岗位'}<button data-xw="sort">${['距离最近','预计班薪高','体力消耗低'][sort]} ⇅</button></div>
 ${sort===1?'<small>按一班底薪、预计提成与补贴排序，不含小费。</small>':''}
 ${rows.map(cardFor).join('')||'<p>这类岗位暂时休息中，可在全城查看开门时间。</p>'}
 ${!view?'<button class="sh-more" data-xw="view:1">查看全城岗位 ›</button>':''}</div>`;
}
