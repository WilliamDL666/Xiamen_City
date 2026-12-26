import {invincible} from './protection.js?v=1012';
// 单机游戏内虚构的科室、项目和费用，不作医疗指引。按实际执行的项目结算。
const key='xm.zs.care1';
const services={
  doctor:  ['clinic','02 内科诊室','内科就诊',5,'今天先去门诊药房拿药。'],
  bone:    ['clinic','01 骨科诊室','骨科就诊',8,'去急诊影像区拍一张片，报告会回传。'],
  triage:  ['er','急诊外科','急诊就诊',10,'先去中间的影像室拍片，再到右边输液区。'],
  scan:    ['er','急诊影像室','拍片',20,'拍片完成后，报告会自动送回医生处。'],
  observe: ['er','输液区','输液',15,'护士已备好座位，输液后结束本次就诊。'],
  pharmacy:['hall','门诊药房','取药',8,'取药后结束本次就诊。'],
  checkin: ['exam','体检接待','体检登记',0,'登记后在一般检查台完成测量。'],
  measure: ['exam','一般检查台','基础体检',20,'完成测量后可以打印报告。'],
  report:  ['exam','报告打印机','打印报告',0,'领取本次游戏内体检报告。'],
  nurse:   ['ward','护士站','入院登记',0,'病房已准备好，去床旁休息。'],
  rest:    ['ward','病床','病房休息',10,'休息 90 分钟后自动出院。']
};
const plans={
  cold:['doctor','pharmacy'],fall:['bone','scan'],crash:['triage','scan','observe'],
  exam:['checkin','measure','report'],stay:['nurse','rest']
};
const labels={cold:'感冒 · 内科',fall:'摔伤 · 骨科',crash:'撞伤 · 急诊外科',exam:'体检',stay:'住院休息'};
const sum=items=>items.reduce((n,id)=>n+services[id][3],0);
const list=items=>items.filter(id=>services[id][3]).map(id=>services[id][2]+'  ¥'+services[id][3]).join('　');
export function makeCare(ctx){
  let data;
  try {data=JSON.parse(localStorage.getItem(key));}catch{}
  const s={kind:'well',step:'checkin',plan:'',escort:false,arrived:false,visits:0,helped:0,cool:0,paid:0,lastBill:''};
  function start(plan){
    s.plan=plan;s.step=plans[plan][0];s.paid=0;
    s.kind=plan==='cold'?'cold':plan==='fall'||plan==='crash'?'hurt':'exam';
  }
  if(data&&typeof data==='object'){
    for(const k of ['escort','arrived','visits','helped','cool','lastBill'])if(typeof data[k]===typeof s[k])s[k]=data[k];
    if(Object.hasOwn(plans,data.plan)&&plans[data.plan].includes(data.step)){
      start(data.plan);s.step=data.step;s.paid=Math.max(0,Number(data.paid)||0);
    }else if(data.kind==='cold'||data.kind==='hurt'||data.kind==='exam'){
      // 旧版已收款项抵扣，取药或床旁出院不会再次扣款。
      const old=data.step;
      if(data.kind==='cold'){
        start('cold');
        if(['lab','pay','pharmacy'].includes(old))s.step='pharmacy';
        s.paid=old==='register'?0:old==='pharmacy'?25:5;
      }else if(data.kind==='hurt'){
        start(['rest','nurse'].includes(old)?'stay':'crash');
        s.step=old==='treat'?'observe':plans[s.plan].includes(old)?old:s.step;
        s.paid=old==='rest'?45:0;
      }else{
        start('exam');
        s.step=['report','pay'].includes(old)?'report':'measure';
        s.paid=['measure','report'].includes(old)?20:5;
      }
    }
  }
  function save(){
    try{localStorage.setItem(key,JSON.stringify(s));}catch{ctx.toast?.('当前进度仅本次有效','浏览器存档空间不足');}
  }
  const clock=()=>ctx.game?.clock()||0;
  let exposure=0,sample=0;
  let immune=invincible();
  function protect(on){
    immune=!!on;exposure=0;
    if(immune&&(s.kind==='hurt'||s.kind==='cold')){
      // 解除本人的限制，不中断护送或自愿体检，也不动历史账单。
      Object.assign(s,{kind:'well',plan:'',step:'checkin',paid:0});save();
    }
  }
  protect(immune);
  globalThis.addEventListener?.('xm-protection',e=>protect(e.detail));
  function ill(kind,reason){
    if(immune)return;
    if(s.kind==='hurt'||(kind==='cold'&&s.kind!=='well'))return;
    start(kind==='hurt'?(reason==='crash'?'crash':'fall'):'cold');exposure=0;
    if(ctx.game&&!ctx.infStamina?.on()){
      ctx.game.S.st=Math.max(0,ctx.game.S.st-(kind==='hurt'?24:12));ctx.game.save();
    }
    save();
    ctx.toast?.(labels[s.plan]+' · '+services[s.step][1],'点左侧就医卡，导航到中山医院');
  }
  function tick(dt){
    if(immune)return;
    sample+=Math.min(dt,.2);if(sample<1)return;
    const t=sample;sample=0;
    if(s.kind!=='well'||s.cool>clock()||!ctx.game||ctx.getMode()!=='walk'||ctx.cutscene||ctx.indoor?.state().on||ctx.atlas.panel.open)return;
    const p=ctx.__P;
    if(!p||p.y>ctx.ground(p.x,p.z)+3||ctx.metro?.inside(p))return;
    // 只累计户外活动时长，不按帧数抽签。避免短暂切天气就生病。
    const wet=ctx.weather?.rain>.25||ctx.seaSwim?.active;
    const tired=ctx.game.S.st<16;
    exposure=Math.max(0,exposure+t*((wet?1:0)+(tired?.8:0)-(!wet&&!tired?.6:0)));
    if(exposure>90){
      exposure=45;
      if(Math.random()<.32)ill('cold');
    }
  }
  function bill(){
    if(!s.plan)return s.lastBill;
    const items=plans[s.plan];
    return list(items)+'\n'+(s.paid?'已付 ¥'+s.paid+'　':'')+'应付 ¥'+Math.max(0,sum(items)-s.paid);
  }
  function target(){
    if(s.escort)return {id:'triage',room:'er',place:'急诊分诊台',desc:'陪同伤者'};
    if(!s.plan)return {id:'help',room:'hall',place:'导诊台',desc:'健康'};
    const [room,place,action]=services[s.step];
    return {id:s.step,room,place,action,desc:labels[s.plan]};
  }
  function escort(){
    if(s.escort)return;
    s.escort=true;s.arrived=false;save();
  }
  function arrive(){if(s.escort&&!s.arrived){s.arrived=true;save();}}
  function handoff(){
    if(!s.escort||!s.arrived)return;
    s.escort=false;s.arrived=false;s.helped++;save();
    ctx.toast('急诊已接收伤者','本次陪送完成 · 累计送医 '+s.helped+' 次');
  }
  function rescue(){
    s.escort=false;s.arrived=false;save();ctx.toast('已联系救援','救援人员已接手，感谢你的帮助');
  }
  function visit(id,show){
    if(s.escort){
      if(id==='triage'&&s.arrived)return show('急诊 · 交接','分诊护士已就位。请确认本次陪送。',[['将伤者交给急诊护士',handoff]]);
      return show('优先护送伤者',s.arrived?'请到急诊分诊台交接。':'请先到急诊落客带停车，或让救援人员接手。');
    }
    if(id==='kiosk'||id==='register'||id==='pay'||id==='lab'||id==='treat')id='info';
    if(!s.plan&&['nurse','checkin'].includes(id)){
      const plan=id==='nurse'?'stay':'exam',next=services[plans[plan][1]][1];
      return show(services[id][1],services[id][4]+'\n'+list(plans[plan]),[['登记 · 前往'+next,()=>{
        if(s.plan||s.escort)return;
        start(plan);s.step=plans[plan][1];save();ctx.toast('登记完成','下一站 · '+next);
      }]]);
    }
    if(!s.plan)return show('院内服务',(ctx.hospital?.inside()?.branch?'目前健康，可到体检接待登记或去住院区休息。':'目前健康。可在 3 号楼做体检，或到 1 号楼休息。')+(s.lastBill?'\n上次结算　'+s.lastBill:''));
    const {step,plan}=s,order=plans[plan],i=order.indexOf(step),next=order[i+1];
    const [,place,action,,message]=services[step];
    if(id!==step)return show(labels[plan],'请前往'+place+'。\n'+bill());
    const amount=Math.max(0,sum(order)-s.paid);
    const valid=()=>!s.escort&&s.plan===plan&&s.step===step;
    if(next){
      const to=services[next][1];
      return show(place,(ctx.hospital?.inside()?.branch&&id==='triage'?'去左侧影像检查室拍片，再到旁边的输液区。':message)+'\n\n本次项目　'+bill(),[[action+' · 下一站 '+to,()=>{
        if(!valid())return;
        s.step=next;save();ctx.toast(action+'完成','按医嘱前往'+to);
      }]]);
    }
    function finish(aid=false){
      if(!valid())return;
      if(!aid&&amount&&!ctx.wallet.spend(amount,(ctx.hospital?.inside()?.branch?.short||'中山医院')+' · '+labels[plan])){
        show('余额不足','还差 '+(amount-ctx.wallet.money)+' 元。可稍后结算或申请游戏援助。',[
          ['申请援助 · 免付本次余额',()=>finish(true)]
        ]);return;
      }
      s.lastBill=list(order)+'\n实付 ¥'+(s.paid+(aid?0:amount))+(aid?'　援助 ¥'+amount:'');
      s.kind='well';s.step='checkin';s.plan='';s.paid=0;s.visits++;s.cool=clock()+480;
      if(plan!=='exam'){
        ctx.game.advance(plan==='stay'?90:plan==='crash'?30:15);
        ctx.game.S.st=ctx.game.stCap();ctx.game.save();
      }
      save();ctx.toast(plan==='exam'?'体检完成':'本次就诊结束',aid?'已减免费用':'已结算 ¥'+amount+' · 左侧导诊卡可查账单');
    }
    show(place+' · 费用明细',message+'\n\n'+bill(),[[action+(amount?'并支付 ¥'+amount:' · 已付清'),()=>finish()]]);
  }
  return {s,tick,target,bill,visit,escort,arrive,rescue,injure:reason=>ill('hurt',reason)};
}
