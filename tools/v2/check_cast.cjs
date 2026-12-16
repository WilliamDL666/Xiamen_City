// 在仓库根目录起静态服务后运行 node tools/v2/check_cast.cjs
const {chromium}=require('../../raw/qa1212/node_modules/playwright-core');
const base=process.env.XM_BASE || 'http://127.0.0.1:8765/';
(async()=>{
 const b=await chromium.launch({channel:'msedge',args:['--mute-audio','--enable-unsafe-swiftshader']});
 try{
  const p=await b.newPage();
  await p.goto(new URL('v2/test_bbq.html',base).href);
  console.log(await p.evaluate(async()=>{
   const imp=document.createElement('script');
   imp.type='importmap';
   imp.textContent=JSON.stringify({imports:{three:'/raw/qa1212/node_modules/three/build/three.module.js','three/addons/':'/raw/qa1212/node_modules/three/examples/jsm/'}});
   document.head.append(imp);
   const T=await import('three'),{makeStage}=await import('./avatar_parts.js'),{cast}=await import('./island_cast.js');
   const st=makeStage(T,{w:240,h:280,pr:1});
   let total=0,poses=0;
   for(const {label,look} of cast){
    const a=st.setLook(look),mesh=a.userData.inner,{skinWeight:w,skinIndex:id}=mesh.geometry.attributes;
    if(mesh.skeleton.bones.length<21)throw Error(label+' 骨架不完整');
    for(let i=0;i<w.count;i++){
     let sum=0;
     for(let j=0;j<4;j++){
      const k=w.array[i*4+j],idx=id.array[i*4+j];
      if(k<0||!Number.isFinite(k)||!mesh.skeleton.bones[idx])throw Error(label+' 蒙皮索引或权重异常');
      sum+=k;
     }
     if(Math.abs(sum-1)>.0001)throw Error(label+' 权重和异常 '+sum);
    }
    total+=w.count;
    const pt=new T.Vector3();
    for(const action of ['idle','walk','run','jump','wave','phone','sit','bike','drive']){
     for(const t of [.19,.41,.72]){
      a.userData.pose(action,t);a.updateMatrixWorld(true);mesh.skeleton.update();
      if(!mesh.skeleton.boneMatrices.every(Number.isFinite))throw Error(label+' 骨骼矩阵 '+action);
      for(let n=0;n<w.count;n+=137){
       mesh.getVertexPosition(n,pt);
       if(!(pt.length()<4))throw Error(label+' 顶点异常 '+n+' '+action);
      }
     }
     poses++;
    }
   }
   st.dispose();return {looks:cast.length,vertices:total,poses};
  }));
  for(const [width,height] of [[375,780],[812,375],[1440,810]]){
   await p.setViewportSize({width,height});
   console.log(width,await p.evaluate(async()=>{
    const {scoreFlash}=await import('./score_flash.js');
    const log=[];
    for(const football of [false,true]){
     const h=document.createElement('div');document.body.replaceChildren(h);
     const r=h.attachShadow({mode:'open'});
     r.innerHTML=football?'<div class="call">比赛</div>':'<section class="live"><div class="notice">挑战</div></section>';
     const fx=scoreFlash(r),slot=r.querySelector('.xm-play');
     for(const [m,t] of football?[[{goals:[1,0],notice:'鹭岛 · 10 号进球！'},'鹭岛进球'],[{goals:[0,1]},'海风进球']]:[
      [{score:[3,0]},'三分命中'],[{score:[2,0],message:'扣篮'},'强力扣篮'],
      [{sport:'shuttle',score:[0,1],rally:12,flight:{type:'smash',a:{team:1}}},'扣杀得分']]){
      fx.update(m);
      if(slot.hidden||!slot.textContent.includes(t))throw Error('得分文案 '+slot.textContent);
      const rect=slot.getBoundingClientRect();
      if(rect.width>innerWidth-20||rect.bottom>innerHeight*.46)throw Error('得分遮挡 '+JSON.stringify(rect));
      log.push(slot.textContent);fx.close();
      if(!slot.hidden||slot.childElementCount)throw Error('提示残留');
     }
    }
    return log;
   }));
  }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
