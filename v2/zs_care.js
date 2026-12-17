// 单机角色状态和游戏币结算。就医费用、治疗效果和时间均为游戏设定。
const key='xm.zs.care1';
const steps={
  register:['hall','挂号','挂号处'],doctor:['clinic','就诊','诊室'],lab:['clinic','检验','检验窗口'],
  checkin:['exam','登记','体检接待'],measure:['exam','检查','体检台'],report:['exam','取报告','报告打印机'],
  pay:['hall','缴费','收费处'],pharmacy:['hall','取药','药房'],
  triage:['er','分诊','急诊分诊台'],scan:['er','检查','急诊影像'],treat:['er','处置','急诊处置室'],
  observe:['er','留观','留观区'],nurse:['ward','入院','护士站'],rest:['ward','休息','病床']
};
const statuses={cold:'感冒',hurt:'受伤',exam:'健康检查',well:'健康'};
export function makeCare(ctx){
  let data;
  try {data=JSON.parse(localStorage.getItem(key));}catch{}
  const s={kind:'well',step:'register',escort:false,arrived:false,visits:0,helped:0,cool:0};
  if(data&&Object.hasOwn(statuses,data.kind)&&Object.hasOwn(steps,data.step)){
    for(const k in s)if(typeof data[k]===typeof s[k])s[k]=data[k];
  }
  function save(){
    try{localStorage.setItem(key,JSON.stringify(s));}catch{ctx.toast?.('当前进度仅本次有效','浏览器存档空间不足');}
  }
  const clock=()=>ctx.game?.clock()||0;
  let exposure=0,sample=0;
  function ill(kind){
    if(s.kind==='hurt'||(kind==='cold'&&s.kind!=='well'))return;
    s.kind=kind;s.step=kind==='hurt'?'triage':'register';exposure=0;
    if(ctx.game&&!ctx.infStamina?.on()){
      ctx.game.S.st=Math.max(0,ctx.game.S.st-(kind==='hurt'?24:12));ctx.game.save();
    }
    save();
    ctx.toast?.(kind==='hurt'?'受伤了 · 暂时无法全速冲刺':'有点感冒了','点左侧就医卡，导航到中山医院');
  }
  function tick(dt){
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
  function target(){
    const id=s.escort?'triage':s.step;
    const [room,action,place]=steps[id];
    return {id,room,action,place,desc:s.escort?'陪同伤者':statuses[s.kind]};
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
    const {step,kind}=s;
    const hurt=kind==='hurt',exam=kind==='exam';
    function next(to,msg,cost=0){
      if(s.step!==step||s.kind!==kind)return;
      if(cost&&!ctx.wallet.spend(cost,'中山医院 · '+steps[step][1])){
        show('余额不足','还需 '+(cost-ctx.wallet.money)+' 元。就诊进度会保留，也可申请游戏内援助。',[
          ['申请援助 · 免去本笔费用',()=>next(to,msg)]
        ]);return;
      }
      if((to==='doctor'||to==='measure')&&kind==='well')s.kind='exam';
      if(to){
        s.step=to;save();
        ctx.toast(msg,'下一站 · '+target().place);return;
      }
      s.kind='well';s.step='register';s.visits++;s.cool=clock()+480;
      if(!exam){
        ctx.game.advance(hurt?90:15);ctx.game.S.st=ctx.game.stCap();ctx.game.save();
      }
      save();ctx.toast(msg,exam?'检查完成，欢迎下次再来':'体力已恢复 · 就诊完成');
    }
    const action=(label,to,message,fee=0)=>[label+(fee?' · '+fee+' 元':''),()=>next(to,message,fee)];
    if(id==='kiosk')id='register';
    if(s.escort){
      if(id==='triage'&&s.arrived)return show('急诊 · 交接','分诊护士和转运床已经就位。请确认本次陪送。',[['将伤者交给急诊护士',handoff]]);
      return show('优先护送伤者',s.arrived?'请到急诊分诊台办理交接。':'请先到急诊落客带停车，或让救援人员接手。');
    }
    if(id==='checkin'&&kind==='well')return show('体检中心 · 接待','基础检查含一般检查和电子报告，费用共 20 元。',[
      action('登记基础检查','measure','已登记，前往一般检查台',20)]);
    if(id!==step)return show(steps[id]?.[2]||'导诊','当前需要前往'+target().place+'。可点左侧就医卡查看路线。');
    switch(id){
      case 'measure':return show('一般检查','身高、体重和血压数据将写入本次游戏内报告。',[
        action('完成测量','report','请去打印体检报告')]);
      case 'report':return show('体检报告','本次体检已完成。报告已归档到就诊记录。',[
        action('打印报告',null,'报告已领取')]);
      case 'register':return show('门诊 · 取号',kind==='cold'?'你有些不舒服，请挂内科号。':'你目前状态良好，可以做一次健康检查。',[
        action(kind==='cold'?'内科挂号':'预约健康检查','doctor','请到门诊诊区候诊',5)]);
      case 'doctor':return show('门诊 · 诊室','轮到你了。医生已调出你的就诊卡，请确认下一步。',[
        action(exam?'开具体检单':'描述不适，领取检验单','lab','已开单，前往检验窗口')]);
      case 'lab':return show('检验 · 采样','窗口已核对就诊信息。报告会同步给诊室。',[
        action('完成采样并查看报告','pay',exam?'检查完成，请结算':'报告已回传，请去一楼结算')]);
      case 'pay':return show('门诊 · 费用清单',exam?'健康检查 15 元':'检验 12 元  ·  药房 8 元',[
        action('确认结算',exam?null:'pharmacy',exam?'检查完成':'已结算，请到药房领药',exam?15:20)]);
      case 'pharmacy':return show('门诊药房','取药码已核对，药师正在准备药袋。',[
        action('领取药袋并休息 15 分钟',null,'感冒已恢复')]);
      case 'triage':return show('预检分诊','已登记本次意外受伤。请前往急诊影像区。',[
        action('领取急诊腕带','scan','已分诊')]);
      case 'scan':return show('急诊影像','设备已就绪，影像会传送到处置室。',[
        action('完成检查','treat','检查完成')]);
      case 'treat':return show('处置室','处置完成后，前往旁边的留观区。',[
        action('接受护理','observe','请去留观区')]);
      case 'observe':return show('急诊留观','已为你安排病床。请乘电梯去住院病区。',[
        action('确认转入病区','nurse','住院单已送达护士站')]);
      case 'nurse':return show('住院 · 护士站','急诊检查 20 元  ·  处置留观 15 元  ·  床位 10 元',[
        action('确认住院结算','rest','入院完成，请去床旁休息',45)]);
      case 'rest':return show('病房','你的床位已准备好，休息后可以办理出院。',[
        action('休息 90 分钟并出院',null,'康复出院')]);
    }
  }
  return {s,tick,target,visit,escort,arrive,rescue,injure:()=>ill('hurt')};
}
