// 世茂 A 座 · 靠海落客门。装饰只占商场外侧 1.6 米人行道，
// 车道上方仅悬挑檐口。角度与门童、门内电梯厅及塔楼坐标一致。
import {fitout} from './arcade_kit.js?v=1012';
const dark='#182838',brass='#d3a365',glint='#fbdda1',sand='#b37f56',pale='#eadcc6',
      wine='#82263b',umber='#543929',blue='#3a6071',warm='#fff2bb';
export function conradGate(ctx,th,gy){
  if(ctx.conradGate)return;
  const T=ctx.THREE,G=new T.Group();
  G.name='康莱德 · 海侧 3 号门';G.position.set(-692,gy,534);G.rotation.y=th;
  const k=fitout(T,G,'双帆迎宾门廊'),l=fitout(T,G,'迎宾檐灯'),{box:b,beam,tube:t,panel,oval:o,sign}=k;
  // 两色石材镶边，原有地毯留在正中，不遮礼宾台和行李车。
  for(const q of [-1,1]){
    const X=n=>n*q;
    b(X(5.1),-.148,.8,10.2,.131,1.6,dark);
    for(let i=0;i<12;i++)for(let j=0;j<2;j++){
      b(X(.425+i*.85),-.016,.4+j*.8,.843,.014,.792,(i+j)%5?pale:'#dccbb3');
    }
    b(X(5.1),-.001,1.552,10.2,.005,.09,brass);
    b(X(1.651),0,.79,.071,.006,1.58,umber);
    b(X(1.721),0,.79,.037,.006,1.58,brass);
    for(let i=0;i<6;i++)t(X(1.716),.009,.174+.255*i,.043,.007,warm,8);
    // 柱背薄石墙与上方朝海的竖向窗扇，侧翼高低错落
    b(X(6.22),0,.057,7.96,5.77,.041,dark);
    for(let j=0;j<5;j++){
      const x=X(4.65+j*1.24),h=12.85-j*1.94;
      b(x,.32,.197,1.175,h,.112,j%2?blue:'#254457');
      b(x,.25,.269,.065,h,.074,brass);
      for(const y of [2.74,5.52,8.3,11.08])if(y<h)b(x,y,.292,1.23,.074,.108,pale);
      if(j%2===0)l.box(x+.283,3.07,.283,.421,1.91,.014,warm);
      b(x,h+.26,.267,1.23,.073,.332,glint);
      b(x+.611,.03,.284,.071,h+.311,.36,sand);
    }
    for(const x of [X(4.18),X(7.2)]){
      b(x,.024,.392,.76,5.714,.641,umber);
      for(let i=-3;i<=3;i++)b(x+i*.106,.29,.743,.061,5.14,.128,i%2?brass:sand);
      for(const y of [.061,.225,5.25,5.46])b(x,y,.458,.85,.127,.84,brass);
      b(x,.356,.831,.31,4.86,.044,dark);
      b(x,.951,.876,.166,3.64,.078,warm);
      l.box(x,.961,.917,.142,3.62,.043,warm);
      for(const y of [.91,1.36,4.18,4.59])b(x,y,.935,.241,.043,.112,brass);
    }
    // 异形花窗与青铜礼宾服务牌
    const x=X(5.68);
    b(x,.31,.395,2.12,3.27,.19,brass);
    b(x,.397,.502,1.94,3.09,.054,dark);
    for(let j=0;j<3;j++){
      const rx=.833-j*.167,ry=1.43-j*.222;
      for(let i=0;i<4;i++){
        const p=n=>[x+rx*Math.sin(n*Math.PI/2),1.94+ry*Math.cos(n*Math.PI/2),.562];
        beam(...p(i),...p(i+1),.029,j%2?glint:sand);
      }
    }
    b(x,1.55,.579,2.04,.823,.112,sand);
    sign(x,1.59,.638,1.956,.747,q===1?'海景套房':'空中大堂',dark,glint,0,q===1?'45F  ·  SUITES':'37F  ·  LOBBY');
    // 柱脚花池
    b(X(8.946),.015,.63,2.53,.372,.772,umber);
    b(X(8.946),.412,.632,2.632,.087,.812,brass);
    b(X(8.946),.497,.632,2.389,.035,.66,'#5b5242');
    for(let i=-4;i<=4;i++){
      const u=X(8.949)+i*.234,z=.645+.123*Math.sin(i*3.84);
      o(u,.656,z,.233,.39+.16*Math.cos(i*3.8),.214,i%2?'#458370':'#4b8361',7);
      for(let j=0;j<3;j++)o(u+.081*Math.cos(j*2),.718+.099*Math.sin(j*7+i),z+.174+.114*Math.sin(j*2),.072,.069,.067,j%2?'#e88176':'#f4d5a0',6);
    }
    // 梭形门楣，腰线承接两片帆形塔冠
    b(X(2.234),.012,.276,.189,2.818,.181,brass);
    b(X(2.243),.334,.393,.048,2.241,.081,warm);
    b(X(3.132),2.951,.91,1.61,1.541,1.192,dark);
    for(let i=0;i<5;i++)b(X(3.08+i*.191),3.08,1.53,.078,1.334,.102,brass);
    for(let i=0;i<13;i++){
      const u=X(.355+.273*i),h=2.96+7.63*Math.cos((i+.6)*.11);
      b(u,5.06,.268,.237,h,.343,i%4?blue:dark);
      b(u,5.07,.49,.044,h,.14,brass);
      b(u,5.06+h,.31,.276,.182,.442,pale);
      if(!(i%3))l.box(u,5.12,.58,.048,h-.21,.05,warm);
    }
    for(let j=0;j<6;j++){
      const p=i=>[X(.288+i*.545),15.842-7.85*(1-Math.cos(i*.21)),.48];
      beam(...p(j),...p(j+1),.113,glint);
    }
  }
  b(0,2.674,.284,4.64,.209,.255,brass);
  b(0,2.71,.43,4.423,.072,.09,dark);
  // 悬挑雨棚利用短边折面包铜，底板留出入口净空。
  for(let i=-12;i<12;i++){
    const pt=(n,y)=>[n*.47,y,2.945-.00923*n*n];
    const a=pt(i,3.044),c=pt(i+1,3.044);
    panel([[i*.47,3.044,0],a,c,[(i+1)*.47,3.044,0]],i%2?umber:'#624531');
    panel([a,c,pt(i+1,3.424),pt(i,3.424)],dark);
    panel([[i*.47,3.424,0],pt(i,3.424),pt(i+1,3.424),[(i+1)*.47,3.424,0]],blue);
    for(const h of [3.063,3.346])beam(...pt(i,h),...pt(i+1,h),.044,brass,6);
    l.beam(...pt(i,3.164),...pt(i+1,3.164),.029,warm,6);
    if(i%2===0)for(const z of [.63,1.402]){
      t(i*.47,2.998,z,.132,.048,sand,10);
      l.turn(i*.47,2.979,z,[[0,0,warm],[.093,0,warm],[.093,.024,warm]],10);
    }
  }
  b(0,3.375,2.347,8.42,1.69,.318,dark);
  for(const y of [3.434,4.913])b(0,y,2.531,8.385,.068,.101,brass);
  sign(0,3.541,2.519,8.18,1.33,'厦门康莱德酒店',dark,glint,0,'C O N R A D     X I A M E N');
  b(0,2.921,2.77,4.32,.45,.147,brass);
  sign(0,2.947,2.858,4.24,.391,'A 座 · 3 号门    |    37F 空中大堂',dark,pale);
  for(const q of [-1,1]){
    b(q*3.856,3.304,1.203,.113,.72,2.398,brass);
    b(q*4.239,3.24,2.354,.114,1.913,.44,brass);
  }
  // 不重复注册电梯触发。门扇和侧框随现有步行进门事件滑开。
  const glass=new T.MeshBasicMaterial({color:'#9cdff2',transparent:true,opacity:.16,depthWrite:false,side:T.DoubleSide});
  glass.userData.noToy=true;
  const doors=[-1,1].map(q=>{
    const leaf=fitout(T,G,q===1?'右侧门':'左侧门');
    for(const u of [.032,2.075])leaf.box(q*u,.018,.301,.065,2.649,.061,glint);
    for(const y of [.026,.243,2.55])leaf.box(q*1.046,y,.298,2.1,.056,.069,brass);
    leaf.box(q*1.046,1.161,.305,2.064,.048,.048,glint);
    leaf.tube(q*.151,.779,.393,.036,.92,brass,10);
    const grp=leaf.flush(),pane=new T.Mesh(new T.PlaneGeometry(2.085,2.61),glass);
    pane.position.set(q*1.046,1.335,.28);grp.add(pane);return grp;
  });
  const site=k.flush(),lights=l.flush();
  ctx.scene.add(G);ctx.conradGate=G;
  let open=0;
  ctx.onFrame.push(dt=>{
    const p=ctx.camera.position,n=ctx.U.uNight.value;
    G.visible=Math.hypot(p.x+692,p.z-534,p.y-gy)<359;
    if(!G.visible)return;
    const P=ctx.__P;
    const aim=P&&Math.abs(P.y-gy)<2.5&&Math.hypot(P.x+692,P.z-534)<3.26?1:0;
    open+=Math.sign(aim-open)*Math.min(Math.abs(aim-open),Math.max(0,dt||0)*2.35);
    doors[0].position.x=-open*2.083;doors[1].position.x=open*2.083;
    lights.visible=n>.11;
    site.children[0].material.color.setRGB(1-.58*n,1-.547*n,1-.456*n);
  });
}
