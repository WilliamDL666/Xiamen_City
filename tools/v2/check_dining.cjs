// 在仓库根目录启动 8765 后用 Edge 实测九类堂食。
const {chromium}=require(process.cwd()+'/raw/qa1212/node_modules/playwright-core');
(async()=>{const b=await chromium.launch({channel:'msedge',args:['--mute-audio','--enable-gpu','--use-angle=d3d11','--enable-unsafe-swiftshader']});try{
const p=await b.newPage({viewport:{width:1456,height:820}});const errors=[];p.on('pageerror',e=>errors.push(e.stack));p.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,150))});p.setDefaultTimeout(4500);await p.goto('http://dinner971.localhost:8765/v2/test_bbq.html');
const ev=fn=>p.evaluate(fn);
await ev(async()=>{
 let i=document.createElement('script');i.type="importmap";i.textContent=JSON.stringify({imports:{three:'/raw/qa1212/node_modules/three/build/three.module.js','three/addons/':'/raw/qa1212/node_modules/three/examples/jsm/'}});document.head.append(i);
 const T=window.T=await import('three');document.body.innerHTML='<div id="app"></div>';document.body.style.margin=0;document.querySelector('style').remove();
 const r=window.r=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});r.setSize(innerWidth,innerHeight);document.querySelector('#app').append(r.domElement);
 window.ctx={THREE:T,renderer:r};
 window.dine=(await import('./dining.js')).dine;
 window.calls=0;
 window.run=(kind,n)=>{ctx.dining?.close();dine(ctx,{name:'海滨餐厅 · 二期',kind},kind,{n,p:58,st:22,dish:kind==='bbq'?'meat':kind},()=>{calls++;return {ok:true,gain:22}});advance(.01)};
 window.advance=t=>{for(let i=0;i<Math.ceil(t*30);i++)ctx.cutscene?.(1/30);ctx.cutscene?.diningView(r)};
 window.doStep=(k=0,t=1.3)=>{document.querySelector('#xmDinner').shadowRoot.querySelectorAll('.act button')[k].click();advance(t)}
});
const checks=await ev(()=>{
 const result=[],root=()=>document.querySelector('#xmDinner').shadowRoot;
 const assert=(q,msg)=>{if(!q)throw Error(msg)};
 for(const [k,n,type] of [['hotpot','鲜毛肚','pot'],['bbq','五花肉','grill'],['food','厚切牛排','steak'],['food','三文鱼寿司','sushi'],['cafe','美式','cup'],['cafe','芒果蛋糕','cake'],['food','沙茶面','soup'],['burger','鸡腿堡','burger'],['food','海蛎煎','shared']]){
   run(k,n); const old=calls,m=ctx.dining;
   assert(m.type===type,n+' 分类');
   root().querySelector('.guest').click();
   for(let i=0;i<9&&!m.done;i++){
     if(m.next.wait){
       doStep(0,.01);assert(!m.move && (!m.cooked||m.flipped),'火候保护');
       advance(m.next.wait+.05)
     }
     doStep(0,.04);doStep(0,1.22);
   }
   assert(calls===old+1&&m.done&&m.settled&&m.guest,n+' 完成');
   assert(!m.over,n+' 正常火候');
   m.close();m.close();assert(!ctx.dining&&!ctx.cutscene&&!document.querySelector('#xmDinner'),n+' 清理');
   result.push(type)
 }
 const c=calls;run('hotpot','肥牛');doStep();ctx.dining.close();assert(calls===c,'中止不能扣款');
 let cancel=0;
 dine(ctx,{name:'预付'},'drink',{n:'咖啡',p:0,st:10},()=>{throw Error('重复收款')},{prepaid:true,cancel:()=>cancel++});
 ctx.dining.close();assert(cancel===1,'留单');
 run('bbq','五花肉');doStep();doStep(0,4.9);doStep();assert(ctx.dining.over,'过火');ctx.dining.close();
 return {result,calls,cancel,materials:r.info.memory};
});console.log(checks);
await ev(()=>{run('hotpot','鲜毛肚');doStep();doStep(2);doStep(0);advance(.03)});
const src=await ev(()=>ctx.dining.target);
await p.mouse.move(src.x,src.y);await p.mouse.down();await p.mouse.move(1456/2-99,409,{steps:9});await p.mouse.up();

if(!await ev(()=>{advance(.8);return ctx.dining.index===4}))throw Error('拖拽入锅失败');
await p.keyboard.press('Escape');if(!await ev(()=>!ctx.dining&&calls===9))throw Error('退出不扣费');
console.log('拖拽、取消和退出通过');
if(errors.length)throw Error(errors.join('\n'));
}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1})