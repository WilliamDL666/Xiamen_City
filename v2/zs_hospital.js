import {finishMedical} from './finish_clinic.js?v=1012';
// 厦门单机 · Three.js / 原生中文界面，键鼠与触屏，沿用奶油白橙色、游戏静音设置及原角色。
// 门牌和现场机构分区参考公开资料。诊疗和费用仅用于游戏，内部为可游玩的比例。
import {buildHospitalSite,hospitalClears,hospitalSite as site} from './zs_site.js?v=1012';
import {addBranches,branchClears,branchTile} from './zs_branches.js?v=1012';
import {buildHall} from './zs_hall.js?v=1012';
import {buildEmergency} from './zs_emergency.js?v=1012';
import {buildMedical} from './zs_medical.js?v=1012';
import {buildExam} from './zs_exam.js?v=1012';
import {buildAnnex} from './zs_annex.js?v=1012';
import {makeCare} from './zs_care.js?v=1012';
import {bounce} from './arcade_kit.js?v=1012';
import {makeFolk} from './toyfolk.js?v=1012';

const rooms=[
  ['hall','门诊大厅','out',20,15,buildHall],
  ['clinic','诊区与检验','out',18,12,buildHall],
  ['er','急诊中心','er',15,11,buildEmergency],
  ['ward','1 号楼 · 外科病区','ward',15,11,buildEmergency],
  ['medical','2 号楼 · 内科病区','medical',15,11,buildMedical],
  ['exam','3 号楼 · 体检中心','exam',15,11,buildExam],
  ['service','4 号楼 · 便民服务','service',15,11,buildAnnex],
  ['history','5 号楼 · 振河楼','history',15,11,buildAnnex]
];
const waypoints=Object.fromEntries(rooms.map(([id,,door])=>[id,site[door]]));
const aidName='中山医院 · 急诊落客区';
const dist=(p,a)=>Math.hypot(p.x-a[0],p.z-a[1]);
const clearGround=(x,z)=>hospitalClears(x,z)||branchClears(x,z);
function replaced(p){
  if(!p?.length)return false;
  const [x,z]=p[0];
  if((x<0||x>570||z< -3760||z> -3160)&&!(x>=-700&&x<=-600&&z>=-1200&&z<=-1100)&&!(x>4480&&x<4700&&z>=-6720&&z<=-6550))return false;
  let x0=x,x1=x,z0=z,z1=z;
  for(const [u,v] of p){x0=Math.min(x0,u);z0=Math.min(z0,v);x1=Math.max(x1,u);z1=Math.max(z1,v);}
  return clearGround((x0+x1)/2,(z0+z1)/2);
}
function clearTile(d,i,j){
  if(!branchTile(i,j)&&(i< -1||i>2||j< -16||j> -12))return;
  d.b=d.b.filter(b=>!replaced(b.p));
  for(const k of ['t','l','fu'])if(d[k])d[k]=d[k].filter(([x,z])=>!clearGround(x,z));
}
export function openZhongshan(ctx){
  const {grounds:G,atlas:A}=ctx,care=makeCare(ctx),s=care.s,world=buildHospitalSite(ctx);
  const floors={},extra=addBranches(ctx,world.buildings,use);
  // 导诊卡可在任意位置打开，避免系统在远离交互点时把它关掉。
  const keep=A.keep;
  A.keep=()=>A.panel.dataset.zs==='true'||keep?.();
  // 只响应朝门内迈出的一步。横穿落客区、从外墙经过、原地转身都不会切换楼层。
  function cross(p,dx,dz){
    if(A.panel.open||ctx.cutscene||ctx.getMode?.()!=='walk')return false;
    const r=inside();
    if(!r){
      if(!hospitalClears(p.x,p.z)||Math.abs(p.y-ctx.ground(p.x,p.z))>=1.45)return false;
      for(const [id,,key] of rooms){
        if(id==='clinic')continue;
        const [x,z,a]=site[key],sn=Math.sin(a),cs=Math.cos(a),u=p.x-x,v=p.z-z;
        const front=u*sn+v*cs,step=dx*sn+dz*cs,side=(u+dx)*cs-(v+dz)*sn;
        if(front>.63||front+step<-.06||step<=.25*Math.hypot(dx,dz))continue;
        const triple=key==='out'||key==='er'||key==='ward';
        if(Math.abs(side)<(triple?1.26:1.57)||triple&&Math.abs(Math.abs(side)-4)<1.21){
          enter(id);return true;
        }
      }
      return false;
    }
    if(r.branch||dz<=0||Math.abs(p.x+dx-r.X)>1.55||p.z+dz-r.Z<r.d-1.55)return false;
    if(r.key==='clinic'){enter('hall');p.yaw=0;}
    else {
      const yaw=p.yaw+waypoints[r.key][2]-Math.PI;
      leave();p.yaw=yaw;
    }
    return true;
  }
  const inside=()=>{
    const p=ctx.__P;if(!p||ctx.getMode?.()!=='walk')return null;
    if(p.y<490)return extra.inside();
    const r=floors[rooms[Math.round((p.y-520)/125)]?.[0]];
    return r?.root&&Math.abs(p.y-r.Y)<9&&Math.abs(p.x-r.X)<r.w+1&&Math.abs(p.z-r.Z)<r.d+1?r:null;
  };
  const show=(title,msg,items=[])=>{
    A.menu(title,msg,items);
    const dlg=A.panel;
    dlg.dataset.zs='true';
    dlg.addEventListener('close',()=>{if(!dlg.open)delete dlg.dataset.zs;},{once:true});
    dlg.querySelector('button:last-child').textContent='关闭';
  };
  function leave(){
    const r=inside();if(!r)return;
    if(r.branch){
      const {x,z,yaw}=r.landing;
      return G.place(x,ctx.ground(x,z)+.06,z,yaw-Math.PI);
    }
    const [x,z,a]=waypoints[r.key];
    r.active=false;r.root.visible=false;
    const u=x-Math.sin(a)*1.37,v=z-Math.cos(a)*1.37;
    G.place(u,ctx.ground(u,v)+.06,v,a+Math.PI);
  }
  function enter(id){
    const r=floors[id],prev=inside();
    if(prev&&!prev.branch&&prev!==r){prev.active=false;prev.root.visible=false;}
    r.open(...(r.layout?.spawn||[0,id==='hall'?10:8,Math.PI]));
    r.goto(...r.layout.spawn);
    if(!r.lit){
      r.root.traverse(o=>{if(o.material&&!Array.isArray(o.material))bounce(o.material,.62);});
      r.lit=true;
    }
    ctx.toast?.(r.title,'点击左侧导诊卡看路线 · 靠近服务点按 F');
  }
  function guideToPoint(){
    const t=care.target();
    const room=inside();
    if(!room?.branch&&room?.key!==t.room)enter(t.room);
    const r=inside(),a=r&&goal(r);
    if(a)r.goto(a.x,a.z,a.id==='stairs'?(r.level===2?0:Math.PI*.5):Math.PI);
  }
  function directions(){
    const t=care.target(),healthy=s.kind==='well'&&!s.escort;
    const r=inside();
    if(r?.branch){
      const go=id=>()=>{const dst=r.layout.points.some(p=>p.id===id)?r:r.groundLevel||r.upper;
        const a=dst?.layout.points.find(p=>p.id===id);if(a)dst.goto(a.x,a.z,id==='stairs'?(r.level===2?0:Math.PI*.5):Math.PI);};
      return show(r.branch.short+' · 院内导诊',healthy?'一楼左侧为体检、急诊、影像与输液，右侧为内科、骨科和药房。右侧楼梯通往'+(r.upper||r).caption+'。'+(s.lastBill?'\n上次结算　'+s.lastBill:''):t.desc+' · 下一站 '+t.place+'\n'+care.bill(),
        [...(healthy?[['体检接待',go('checkin')],['住院登记',go('nurse')]]:[['前往'+t.place,guideToPoint]]),[r.level===2?'下楼去门诊':'前往二楼楼梯',go('stairs')],['查询账单',()=>use('pay')]]);
    }
    show('中山医院 · 院内导诊',healthy?'感冒去 02 内科，摔伤去 01 骨科，撞伤去急诊外科。可自选体检或住院休息。':
      t.desc+' · 下一站 '+t.place+'\n'+(s.escort?'请在分诊台移交伤者。':care.bill()),
      [healthy?['前往体检中心',()=>enter('exam')]:['带我去'+t.place,guideToPoint],['查看各楼层',lift]]);
  }
  function lift(){
    const r=inside(),t=care.target();
    show('中山医院 · 电梯','当前在'+(r?.caption||'院区')+'，请选择目的地。',[
      ...rooms.filter(([key])=>key!==r?.key).map(([id,n])=>[n+(t.room===id&&s.kind!=='well'?' · 下一站':''),()=>enter(id)]),
      ['返回院外',leave]]);
  }
  function use(id){
    if(id==='exit')return leave();
    if(id==='lift')return lift();
    if(id==='escalator')return enter('clinic');
    if(['help','register','kiosk','lab','treat'].includes(id))return directions();
    if(id==='herbs')return show('本草标本柜','拉开木抽屉，瓶签上写着白芍、菊花、陈皮、薄荷。药房师傅将样品一一归位，招手示意取药窗口在右边。',[['查看导诊',directions]]);
    if(id==='stairs')return inside()?.level===2?show('返回门诊','沿东侧平台转向身后，贴着扶手走下楼梯，即可回到药房和门诊大厅。'):show('病区楼梯','沿台阶上楼后向左转，可进入二楼病房和综合治疗区。');
    if(id==='pay')return show('费用明细',care.bill()||'暂无账单。完成最后一项医嘱时一并支付。',[['查看导诊',directions]]);
    const rest=(n,st,mins)=>()=>{
      const result=ctx.game.consume({n,st,mins,cd:60,key:'zsRest',where:inside()?.branch?.short||'中山医院'});
      ctx.toast(result.ok?n+' · 体力 +'+result.gain:result.msg);
    };
    if(id==='tea')return show('调剂工坊 · 煮茶','药师邀请你体验闽南茶礼，挑选一只陶壶，静待茶汤出色。',[['一起煮茶 · 10 分钟',rest('煮茶',6,10)]]);
    if(id==='garden'||id==='lounge')return show('院内休息区','放下背包，坐下来休息一会儿。',[['休息 15 分钟',rest('休息',10,15)]]);
    if(id==='consult')return show('内科 · 护士站','走廊一侧是阳光花园，另一侧可以体验康复训练。病房内请保持安静。',[['查看导诊',directions]]);
    if(id==='visit')return show('病房探视','一位长辈正在看窗外的风景。',[
      ['陪他聊聊厦门',()=>{ctx.game.advance(10);ctx.toast('聊起筼筜湖的白鹭','他说，等出院想去湖边走走。');}]]);
    if(id==='rehab')return show('病区训练室','完成一组游戏内康复训练。',[['体验训练 · 20 分钟',rest('康复训练',15,20)]]);
    if(id==='insurance')return show('便民服务 · 就诊记录','当前状态 · '+care.target().desc+'\n已完成就诊 '+s.visits+' 次，陪送 '+s.helped+' 次。\n'+care.bill(),[['查看导诊',directions]]);
    if(id==='history')return show('中山印记 · 院区沙盘','沿着墙上的时间线，从 1928 年读起。沙盘上可以找到临湖的病房楼和沿湖滨南路展开的门急诊楼。',[['去大厅看一看',()=>enter('hall')]]);
    if(id==='wash')return ctx.toast('已洗手','病房就在洗漱间旁边');
    if(id==='scan'&&!s.escort){
      const demo=()=>{ctx.hospital.scanUntil=performance.now()+5500;};
      if(!s.plan)return show('CT 影像室','当前没有拍片医嘱。可观看模拟设备运行，不计费，也不生成检查结果。',[
        ['观看演示',()=>{demo();ctx.toast('CT 模拟运行','注意观察扫描架内圈的指示灯');}],['查看导诊',directions]]);
      if(s.step==='scan')demo();
    }
    care.visit(id,show);
  }
  for(const [i,[id,caption,entry,w,d,build]] of rooms.entries()){
    const [x,z]=site[entry];
    const r=G.site('zs_'+id,'中山医院 · '+caption,x,z,w,d,I=>{
      r.layout=build(ctx,I,id);
      finishMedical(I.root,id);
      for(const a of r.layout.points){
        if(a.id==='exit')continue;
        if(a.id==='triage')a.label='急诊外科 · 就诊 / 交接';
        if(a.id==='pay')a.label='查询账单';
        if(a.id==='register'||a.id==='kiosk')a.label='科室导诊';
        I.act(a.x,a.z,a.label,a.take||(()=>use(a.id)),a.r||1.8);
      }
      if(id==='er'){
        const group=new ctx.THREE.Group();I.root.add(group);
        makeFolk(ctx.THREE).crowd(group,[{x:1.71,z:5.48,y:0,ry:Math.PI,v:3}]);
        group.visible=s.escort&&s.arrived;
        I.tick(()=>group.visible=s.escort&&s.arrived);
      }
    },520+125*i);
    Object.assign(r,{enclosed:true,caption,key:id});floors[id]=r;

  }
  const hud=careCard(panel);
  function navigate(){
    const t=care.target(),ride=s.escort&&!s.arrived;
    const [x,z]=ride?site.drop:waypoints[t.room],n=ride?aidName:'中山医院 · '+floors[t.room].caption;
    ctx.quests.navTo({x,z,n,r:ride?6:3,d:ride?'沿红色导视前往急诊，停稳后下车':'沿门前箭头直接步入'});
    ctx.toast('导航到'+n,'直接走进自动门，点导诊卡可前往科室');
  }
  function escort(p){
    if(s.escort)return;
    if(p)p.transferred=true;
    care.escort();navigate();
  }
  function rescue(){
    if(ctx.quests?.nav?.n===aidName)ctx.quests.navTo(null);
    care.rescue();
  }
  function panel(){
    const r=inside(),t=care.target();
    if(!r)return show('中山医院 · '+t.desc,s.escort?(s.arrived?'已到落客区，下车后走进急诊，到分诊台移交伤者。':'送往急诊落客区，停车后陪同伤者到分诊台。'):'下一站 · '+t.place,
      [['开始导航',navigate],...(s.escort?[['请救援人员接手',rescue]]:[])]);
    if(s.escort&&!s.arrived)return show('伤者还在途中','先将车停在急诊落客区，或请救援人员接手。',[['返回院外',leave],['交给救援人员',rescue]]);
    if(r.branch)return directions();
    if(s.kind==='well'&&!s.escort)return show(r.title,'感冒去内科，摔伤去骨科，撞伤去急诊外科。'+(s.lastBill?'\n上次结算　'+s.lastBill:''),
      [['查看导诊',directions],['楼层导览',lift],['返回院外',leave]]);
    show(r.title,'下一站 · '+t.place+'\n'+(s.escort?'正在陪同伤者':care.bill()),[
      ['带我去'+t.place,guideToPoint],
      ['楼层导览',lift],['返回院外',leave]]);
  }
  function goal(r){
    const t=care.target(),p=ctx.__P,id=r.branch?(r.layout.points.some(a=>a.id===t.id)?t.id:'stairs'):s.kind==='well'&&!s.escort?({exam:'checkin',ward:'nurse',medical:'consult',service:'insurance',history:'history'}[r.key]||'help'):t.room===r.key?t.id:'lift';
    const [u,v]=r.local?r.local(p.x,p.z):[p.x-r.X,p.z-r.Z];
    let best=null,d=Infinity;
    for(const a of r.layout.points){
      if(a.id!==id)continue;
      const f=Math.hypot(u-a.x,v-a.z);if(f<d){best=a;d=f;}
    }
    return best;
  }
  let clock=0;
  ctx.onFrame.push(dt=>{
    if(!ctx.__P||!ctx.getMode)return;
    care.tick(dt);
    clock-=dt;if(clock>0)return;clock=.12;
    const r=inside(),mode=ctx.getMode(),p=mode==='drive'?ctx.drive.S:ctx.__P;
    const branch=!r&&extra.near(p);
    const near=!r&&(branch||hospitalClears(p.x,p.z));
    if(s.escort&&!s.arrived&&!r&&mode==='drive'&&Math.abs(p.v)<.85&&dist(p,site.drop)<12){
      care.arrive();ctx.toast('急诊落客区','停稳按 F 下车，陪同伤者到分诊台');
    }
    if(mode==='fly'||ctx.cutscene||A.panel.open||ctx.phoneUI?.open||(!r&&!near&&!s.escort&&s.kind==='well')){hud.hide();return;}
    const t=care.target();
    if(r){
      const a=goal(r);
      if(a)hud.update(p,r.at?r.at(a.x,a.z):[r.X+a.x,r.Z+a.z],a.id==='lift'?'乘电梯 · '+t.place:a.id==='stairs'?'下楼 · '+t.place:a.label,a.r||1.8,t.desc);else hud.hide();
    }else if(branch&&!s.escort){
      hud.update(p,branch.at(0,11),branch.branch.short+' · 门诊',2,t.desc);
    }else {
      const ride=s.escort&&!s.arrived;
      hud.update(p,ride?site.drop:waypoints[t.room],ride?'急诊落客区':s.escort&&mode==='drive'?'停车后按 F 下车':floors[t.room].caption,ride?12:3.75,t.desc);
    }
  });
  // 院内小地图直接取各层的墙、柜台和导诊点，和步行碰撞共用尺寸。
  function drawFloor(r,g,width,height,dpr){
    const p=ctx.__P,scale=Math.min((width-20*dpr)/(2*r.w),(height-26*dpr)/(2*r.d));
    const x=a=>width/2+a*scale,z=a=>height/2-4*dpr+a*scale;
    g.save();g.fillStyle='#e6efed';g.fillRect(0,0,width,height);
    g.fillStyle='#fff9eb';g.fillRect(x(-r.w),z(-r.d),2*r.w*scale,2*r.d*scale);
    g.fillStyle='#92b5bb';
    for(const [u,v,w,d] of r.obs)g.fillRect(x(u-w),z(v-d),2*w*scale,2*d*scale);
    const a=goal(r);
    for(const spot of r.layout.points){
      g.beginPath();g.arc(x(spot.x),z(spot.z),dpr*(spot===a?6:3),0,Math.PI*2);
      g.fillStyle=spot===a?'#eb622d':spot.id==='exit'?'#285887':'#187572';g.fill();
      g.lineWidth=dpr;g.strokeStyle='white';g.stroke();
    }
    const [u,v]=r.local?r.local(p.x,p.z):[p.x-r.X,p.z-r.Z];
    g.translate(x(u),z(v));g.rotate(Math.PI-p.yaw+(r.a||0));g.scale(dpr,dpr);
    g.beginPath();g.moveTo(0,-8);g.lineTo(6,6);g.lineTo(0,3);g.lineTo(-6,6);g.closePath();
    g.fillStyle='#133c59';g.fill();g.lineWidth=1.7;g.strokeStyle='white';g.stroke();g.restore();
  }
  ctx.hospital={clearGround,...world,branches:extra.branches,destinations:extra.destinations,site,floors,inside,leave,enter,care,clearTile,replaced,escort,rescue,cross,drawFloor,injure:care.injure,get hurt(){return s.kind==='hurt';}};
}
function careCard(click){
  const style=document.createElement('style');
  style.textContent=`
    #zs-card{position:fixed;left:max(12px,env(safe-area-inset-left));top:clamp(72px,14vh,135px);z-index:15;
    color:var(--ui-ink,#49362d);border:2px solid var(--ui-rim,#f3cf9f);background:var(--ui-hi,#fff9ed);
    padding:7px 12px 7px 7px;border-radius:18px;box-shadow:0 3px var(--ui-rim2,#bc8961),0 7px 16px #31273d33;
    font:bold 14px/1.45 var(--ui-font,system-ui);cursor:pointer;text-align:left;max-width:min(232px,52vw)}
    dialog[data-zs]{margin:auto;inset:0;overscroll-behavior:contain}
    dialog[data-zs]::backdrop{background:#09244150}
    dialog[data-zs] strong{color:#14665e!important}
    dialog[data-zs] button{min-height:44px}
    dialog[data-zs] button:focus-visible{outline:3px solid #14665e;outline-offset:1px}
    dialog[data-zs] button:first-of-type:not(:last-child){background:var(--ui-orange,#ff8748)!important;color:#392516!important;box-shadow:0 3px #b0522c}
    #zs-card:not([hidden]){display:flex;align-items:center;gap:9px}
    #zs-card i{flex:none;display:grid;place-items:center;width:34px;height:34px;border-radius:50%;
    background:#14766f;color:white;font:900 22px/1 system-ui}
    #zs-card small{display:block;color:#95501f;font-size:12px}
    #zs-card:active{transform:translateY(2px)} #zs-card:focus-visible{outline:3px solid #087067}
    @media (max-width:600px),(max-height:480px){#zs-card{left:7px;top:61px;padding:4px 8px;font-size:12px;gap:5px}#zs-card i{width:27px;height:27px;font-size:18px}}
    body:has(#bigmap[style*="display: flex"]) #zs-card{visibility:hidden}
  `;
  const b=document.createElement('button');b.id='zs-card';b.type='button';b.hidden=true;b.title='就医进度与导诊';
  b.innerHTML='<i aria-hidden="true">↑</i><span><strong></strong><small></small></span>';
  document.head.append(style);document.body.append(b);b.onclick=click;
  let last='';
  return {hide(){b.hidden=true;},update(p,a,name,r,kind){
    const d=dist(p,a),close=d<r;
    const info=(kind==='健康'?'院内导诊':kind)+' · '+(close?'已到达':d>999?(d/1000).toFixed(1)+' 公里':Math.ceil(d)+' 米');
    if(last!==name+info){b.querySelector('strong').textContent=name;b.querySelector('small').textContent=info;last=name+info;}
    b.firstChild.style.transform='rotate('+(p.yaw-Math.atan2(a[0]-p.x,a[1]-p.z))+'rad)';
    b.hidden=false;
  }};
}
