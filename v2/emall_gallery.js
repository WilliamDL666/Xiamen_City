import { kitchen } from './retail_food.js?v=1012';
import { inlay } from './interior_inlay.js?v=1012';

// 世茂的楼板 UV 每 4 米重复一次。浅色石英砖、细分缝和晶脉共用一张图。
export function stoneTile({cv,ctex}){
  const [c,q]=cv(768,768);
  let seed=346;
  function rnd(){seed=seed*16807%2147483647;return seed/2147483647}
  for(let i=0;i<4;i++)for(let j=0;j<4;j++){
    q.save();q.translate(i*192,j*192);
    q.beginPath();q.rect(0,0,192,192);q.clip();
    const tone=['#dad9d3','#dedad3','#d3d5d3','#e2dfda'][Math.floor(rnd()*4)];
    q.fillStyle=tone;q.fillRect(0,0,192,192);
    for(let n=0;n<8;n++){
      let x=rnd()*300-122;
      q.beginPath();q.moveTo(x,0);
      for(let y=2;y<=194;y+=3){x+=rnd()*6-.65;q.lineTo(x,y)}
      q.strokeStyle=n%2?'#faf9f461':'#73706730';q.lineWidth=rnd()*2.8;q.stroke();
    }
    q.strokeStyle='#6b747985';q.lineWidth=2.43;q.strokeRect(0,0,192,192);q.restore();
  }
  const tex=ctex(c);tex.anisotropy=4;return tex;
}

export function emall({ctx,BASE,inner,LV,DECO,E,WALK,LIFT,ATC,ATX,ATZ}){
  const T=ctx.THREE;
  const group=new T.Group();group.name='世茂 · 鹭岛中庭';
  group.matrixAutoUpdate=false;group.matrix.copy(BASE);inner.add(group);
  const {panel,flush}=inlay(T,({tile,grad,fill,circle,goldline})=>{
    for(let i=0;i<4;i++)tile(12+i,q=>{
      grad(...[['#154257','#347a82','#92cebd'],['#40395b','#a35269','#efa16f'],['#652533','#bb503d','#e89d57'],['#192e42','#274960','#46738b']][i]);
      circle(376,116,62,'#ffd788');
      for(let j=0;j<5;j++){
        q.beginPath();q.moveTo(0,512);
        for(let x=0;x<=512;x+=4)q.lineTo(x,210+j*40+Math.sin(x*.014+j*.67)*38);
        q.lineTo(512,512);q.fillStyle=j%2?'#2f565773':'#09364b8a';q.fill();
        q.strokeStyle='#fddcb5';q.lineWidth=2;q.stroke();
      }
      q.beginPath();q.moveTo(62,194);q.bezierCurveTo(172,172,170,51,230,44);
      q.quadraticCurveTo(180,98,182,193);q.fillStyle='#fff4c8';q.fill();
      q.beginPath();q.moveTo(205,188);q.quadraticCurveTo(197,108,234,71);q.quadraticCurveTo(235,144,302,173);q.fill();
      q.fillStyle='#fff6e3';q.textAlign='center';q.font='bold 41px "Microsoft YaHei",sans-serif';
      q.fillText(['鹭岛生活','海风市集','厦门风味','世茂广场'][i],256,360);
      q.font='bold 23px Arial';q.fillStyle='#ffdb94';
      q.fillText(['01   /   LIFE','02   /   STYLE','03   /   DINING','XIAMEN    EMALL'][i],256,418);
      goldline(18,18,476,476,'#ffdc9f',3);
      fill('#ffdc9f',227,276,58,3);
    });
  });
  const half=Math.PI/2,tau=2*Math.PI,ink='#143447',sea='#246473',brass='#ce9059',gold='#ebba74',lit='#fff0b8',shell='#f3dfc7',oak='#82452f',salmon='#b75e48';
  const base=LV[0],k=kitchen(T),{box:b,turn:v,tube:c,oval:o}=k;
  const color=[sea,'#654458','#704538'],stone=[6,5,7];
  function lamp(x,y,z,drop,r,col){
    c(x,y-drop+.17,z,.009,drop-.17,brass,5);
    v(x,y-drop,z,[[0,.04,lit],[r,.02,lit],[r,.09,gold],[r*.4,.26,col,1.4],[r*.21,.29,brass],[0,.29,brass]],14);
    o(x,y-drop,z,.61*r,.094,.61*r,lit,9);
  }
  // 绿化带叶片由叶柄到叶尖错位收尖，花盆骨架、冠层和花瓣同批。
  function planter(x,y,z,s,n=12){
    v(x,y,z,[[.37*s,0,ink],[.41*s,.086*s,brass],[.485*s,.61*s,shell],[.49*s,.68*s,gold],[.42*s,.70*s,lit],[0,.682*s,oak]],14);
    for(let j=0;j<n;j++){
      const a=2.4*j,h=s*(.43+(j%5)*.131),r=s*(.62-(j%5)*.068);
      const dx=Math.sin(a)*r,dz=Math.cos(a)*r;
      v(x,y+.66*s,z,[[.052*s,0,sea],[.086*s,h*.63,sea,1,dx*.49,dz*.49],[.127*s,h*.94,j%2?'#69a76c':'#2c866b',1,dx*.77,dz*.77],[0,h*.94,'#9ec86c',1,dx,dz]],5);
      if(j%4===0)o(x+dx*.58,y+s*1.21,z+dz*.54,.078*s,.085*s,.078*s,j%8?'#f09074':'#ffe5c6',6);
    }
  }
  function belt(y,rx,rz,w,col){
    v(0,y,ATC,[[rx-w,0,col],[rx,.001,col]],96,rz/rx);
  }
  // 礼宾门厅
  for(let s of [-1,1]){
    const x=5+s*7.74,a=-s*half;
    panel(7,x,base+2.56,-45.28,8,5.1,a);
    for(let j=0;j<3;j++){
      const z=-47.73+j*2.419;
      b(x-s*.09,base+.76,z,.16,3.45,2.24,brass);
      panel(12+j,x-s*.184,base+2.5,z,2.156,3.334,a);
      b(x-s*.227,base+4.233,z,.129,.056,2.21,lit);
    }
    b(x-s*.13,base+.255,-45.36,.15,.053,7.85,lit);
    b(x-s*.11,base+4.7,-45.36,.26,.16,7.86,ink);
    for(let t of [6.42,6.67]){
      b(5+s*t,base+.022,-45.172,t>6.5?.081:.176,.014,7.93,t>6.5?brass:ink);
    }
    for(let z of [-48.52,-42.21])planter(x-s*.898,base+.014,z,1.28);
  }
  for(let i=0;i<13;i++){
    const z=-48.95+i*.606;
    b(5,base+5.039,z,15.43,.28,.241,oak);
    b(5,base+5.017,z,15.362,.031,.056,i%3?gold:lit);
  }
  for(let n of [-1,1])for(let t of [1.89,2.05])
    b(5+n*t,base+.013,-31.9,.091,.011,18.59,t>2?gold:sea);

  b(5,base+.017,-22.57,4.16,.018,.09,brass);
  // 中庭保留白鹭主体。蓝金地面拼花和瓷白雕塑之间用花池消化高差。
  for(const [s,w,col] of [[.905,.044,ink],[.86,.065,sea],[.835,.033,brass],[.805,.34,ink],[.77,.08,gold],[.684,.19,sea],[.545,.085,gold],[.47,.14,ink]])
    belt(base+.031,ATX*s,ATZ*s,w,col);
  for(let i=0;i<48;i++){
    const a=i*tau/48,x=Math.cos(a),z=Math.sin(a);
    b(x*9.55,base+.039,ATC+z*14.324,.161,.007,.103,i%3?gold:lit,-a+Math.PI*.25);
    if(i%6===0){
      const bx=x*9,bz=ATC+z*14;
      b(bx,base+.454,bz,2.201,.086,.71,i%12?sea:oak,-a);
      for(let s of [-1,1])b(bx+s*x*.8,base+.54,bz+s*z*.8,.03,.007,.71,gold,-a);
      planter(x*5.9,base,ATC+z*8.4,1.196);
    }
    const u=x*4.56,t=ATC+z*4.56;
    o(u,base+.82+.072*(i%3),t,.37,.254,.367,i%2?'#3f9475':'#30735e',6);
    for(let n of [0,1])o(u+.153*n,base+1.083,t+n*.091,.122,.102,.123,i%3?'#ef8383':'#fce6b0',6);
  }
  v(0,base,ATC,[[3.435,.117,ink],[3.435,.181,gold],[3.354,.551,sea],[3.33,.624,gold],[3.165,.644,lit]],72);
  for(let s of [-1,1])o(s*.303,base+6.632,ATC-2.45,.074,.071,.071,ink);
  // 将白鹭羽翼延伸成金边的层叠飞羽。局部坐标与原有白鹭共用基座。
  for(let s of [-1,1])for(let j=0;j<9;j++){
    const u=.81+j*.496,h=.44+j*.347;
    v(s*u,base+2.991+h,ATC-.246-j*.17,[[.104,0,brass],[.18,.58,'#b7d9d7',1,.15*s,-.08],[.126,.98,shell,1,.458*s,-.189],[0,1.44+j*.042,lit,1,.776*s,-.361]],7,.59);
  }
  // 分层弧形栏板与上缘扶手。竖档保持通透，保留俯瞰视线。
  for(let [index,y] of [...LV.slice(1),...DECO].entries()){
    const beam=(r,y0,y1,col)=>v(0,y0,ATC,[[r,0,col],[r,y1-y0,col]],96,ATZ/ATX);
    beam(11.927,y-.981,y-.135,index%2?sea:ink);
    for(let dy of [-1.017,-.168])beam(11.906,y+dy,y+dy+.066,gold);
    beam(11.947,y-.57,y-.49,lit);
    for(let j=0;j<64;j++){
      const a=tau*j/64;
      c(12.041*Math.cos(a),y,ATC+18.05*Math.sin(a),.033,1.07,brass,5);
      if(j%4===0)c(11.875*Math.cos(a),y-.914,ATC+17.814*Math.sin(a),.042,.691,lit,5);
    }
  }
  // 两段扶梯：斜腹板沿坡度切分，落点与原来可移动踏板保持一致。
  for(let e of E){
    const cx=(e.x0+e.x1)/2;
    for(let x of [e.x0-.032,e.x1+.032]){
      for(let j=0;j<24;j++){
        const t=(j+.5)/24,z=e.z0+(e.z1-e.z0)*t,y=e.y0+(e.y1-e.y0)*t;
        b(x,y-.35,z,.086,.4,(e.z1-e.z0)/24+.008,ink);
        b(x,y-.052,z,.096,.071,(e.z1-e.z0)/24+.01,gold);
        if(j%3===1)b(x,y-.031,z,.055,.99,.061,brass);
      }
    }
    for(let s of [-1,1]){
      const y=s<0?e.y0:e.y1,z=(s<0?e.z0:e.z1)+s*.46;
      b(cx,y+.016,z,3.339,.008,.662,'#58606c');
      for(let i=0;i<10;i++)b(cx,y+.03,z+(i-4.5)*.054,3.249,.004,.014,i===0?gold:'#96a4ab');
    }
  }

  // 三层走廊的导视带避开中庭挑空、A 塔电梯和原商铺门口。
  for(let f=0;f<3;f++){
    const y=LV[f],ceil=(LV[f+1]??DECO[0])-.45,col=color[f];
    for(let side of [-1,1]){
      const z=side>0?35.2:-41.2;
      for(let x0 of [-76,17]){
        const width=59,westWell=side>0&&x0<0;
        function strip(h,zw,height,depth,tint){
          const split=westWell && Math.abs(zw-29)<3.25;
          for (const [a,bx] of (split?[[-76,-48.1],[-41.9,-17]]:[[x0,x0+width]]))
            b((a+bx)/2,h,zw,bx-a,height,depth,tint);
        }
        for(let [a,w,hue] of [[1.147,.11,brass],[1.49,.39,col],[1.92,.044,gold],[8.7,.126,col],[8.94,.043,brass]]){
          strip(y+.012,z-side*a,.01,w,hue);
        }
        for(let t of [2.16,7.99]){
          strip(ceil-.118,z-side*t,.1,.36,col);
          strip(ceil-.129,z-side*t,.018,.073,lit);
        }
        for(let j=0;j<9;j++){
          const x=x0+3+j*6.55;
          b(x,y+.023,z-side*1.5,.251,.01,.251,gold,Math.PI*.25);
          if(westWell&&Math.abs(x+45)<4.3)continue;
          for(let u of [-1.03,0,1.03])b(x+u,ceil-.093,z-side*4.98,.213,.093,5.45,oak);
          for(let u of [-1,1])lamp(x,ceil,z-side*(5.13+u*.795),.86,.275,col);
        }
      }
    }
    for(let x of [-1,1])for(let d of [1.55,1.97,7.54]){
      b((87.2-d)*x,y+.012,-3,d===1.55?.221:.067,.01,49,d===1.97?brass:col);
      b((87.2-d)*x,ceil-.131,-3,.163,.131,49,col);
    }
    // 可达的十一间店，每店使用自己的开口、层高与后墙深度；其余门面不做假入口。
    for(let shop of WALK){
      if(shop.k!==f)continue;
      const {mx,mz,nz,hw,D,dh,spec,yg,y0,y1}=shop;
      // 这批铺面分列两条直廊。u 沿面向店铺时的右手，d 由玻璃向里。
      const X=u=>mx+nz*u,Z=d=>mz-nz*d,h=y1-y0,lintel=yg-y0,angle=nz<0?Math.PI:0;
      const kind=spec.kind;
      const hue=({toy:'#a35069',tea:'#305c54',book:oak,cvs:'#225c93',cloth:'#714957',shacha:'#9f432e',teadiy:sea,yakiniku:'#573c34',hotpot:'#9a3431',chuanr:'#54352c'})[kind]||col;
      const box=(u,d,off,w,t,l,c)=>b(X(u),y+off,Z(d),w,t,l,c);
      const art=(id,u,d,off,w,t)=>panel(id,X(u),y+off,Z(d),w,t,angle);
      const fascia=Math.min(lintel-.07,4.28);
      box(0,-.29,fascia-.02,2*hw-.39,.13,.631,hue);
      box(0,-.598,fascia,2*hw-.485,.039,.058,lit);
      for(let s of [-1,1]){
        const x=s*(hw-.51);
        box(x,-.172,.014,.652,fascia+.51,.286,hue);
        box(x,-.335,.02,.644,.143,.147,brass);
        for(let j=-1;j<=1;j++)box(x+j*.181,-.343,.212,.044,fascia-.327,.078,j===0?lit:brass);
        const jamb=s*(dh+.174);
        box(jamb,-.107,.015,.176,fascia,.22,hue);
        box(jamb,-.232,.015,.048,fascia,.071,brass);
        const cx=s*(dh+hw-.614)/2,span=hw-dh-1.1;
        box(cx,-.079,.022,span,.172,.24,hue);box(cx,-.194,.177,span,.03,.051,gold);
        box(cx,-.09,fascia-.346,span,.299,.163,hue);
        for(let i=0;i<8;i++)box(cx+(i-3.5)*span/8,-.18,fascia-.321,.047,.272,.043,gold);
        // 夹层上方的通长回风口和暖光边，吊灯高度按净高限制。
        box((hw-.38)*s,3.85,h-.44,.377,.384,7.46,hue);
        box((hw-.561)*s,3.85,h-.457,.045,.043,7.29,lit);
        for(let j=0;j<3;j++)lamp(X(2.657*s),ceil,Z(1.438+j*2.117),Math.min(1.676,h-2.785),.221,hue);
      }
      box(0,.01,fascia-.18,2*dh+.25,.11,.165,brass);
      panel(stone[f],mx,y+.034,Z(-.531),2*dh+.646,.931,angle,true);
      box(0,.377,h-.23,2*hw-.64,.141,.252,hue);
      box(0,D-.26,h-.487,2*hw-.47,.377,.391,hue);
      box(0,D-.473,h-.487,2*hw-.631,.034,.048,lit);
      if(f!==2){
        const top=kind==='cvs'?2.32:kind==='cloth'?2.04:2.849;
        const ah=h-top-.534;
        for(let j=-1;j<=1;j++)art(kind==='cloth'?j===0?13:5:kind==='toy'?j===0?12:1:kind==='tea'?8:kind==='book'?7:6,
          j*2.35,D-.29,top+ah*.5,2.311,ah);
        for(let s of [-1,1]){
          box(s*.89,3.85,.039,.031,.005,6.83,brass);
          // 高处灯箱以下沿店铺的主色分区，保留收银台、试衣间和陈列柜。
          for(let j=0;j<3;j++){
            const d=1.967+j*2.08;
            panel(kind==='toy'?12+j:kind==='cloth'?5:kind==='book'?7:6,X(s*(hw-.226)),y+top+.52,Z(d),1.906,.917,angle-s*half);
          }
        }
      }else{
        // 现有餐桌能点单，壁灯与花砖腰线仅贴墙，桌面与互动点不动。
        for(let s of [-1,1])for(let j=0;j<3;j++){
          const d=1.382+j*2.31;
          box(s*(hw-.302),d,1.242,.079,.053,2.275,gold);
          box(s*(hw-.315),d,.233,.092,.131,2.26,hue);
          box(s*(hw-.313),d,3.029,.136,.164,2.276,hue);
          box(s*(hw-.34),d,2.991,.138,.033,2.281,lit);
        }
        for(let j=0;j<9;j++)box((j-4)*.706,3.86,h-.189,.086,.092,6.619,hue);
      }
      if(kind==='toy'){
        for(let j=0;j<7;j++){
          // 中岛盲盒上方的小海鸥样品
          const x=X(-.75+.25*j),z=Z(3.15);
          o(x,y+1.213,z,.083,.106,.078,shell);
          o(x,y+1.314,z,.084,.081,.082,'#fff4db');
          o(x,y+1.292,z+nz*.079,.04,.024,.046,brass);
          for(let s of [-1,1]){
            o(x+s*.043,y+1.331,z+.071*nz,.012,.013,.016,ink);
            o(x+s*.084,y+1.215,z,.027,.063,.052,j%2?sea:salmon);
          }
        }
        for(let s of [-1,1])for(let t=0;t<=5;t++)
          box(s*(hw-.683),3.95,.436+t*.42,.07,.032,4.832,t===5?gold:hue);
      }
      if(kind==='book'){
        for(let j=0;j<9;j++)box((j-4)*.794,D-.654,.05,.043,2.643,.091,oak);
        for(let j=0;j<5;j++)box(0,D-.673,.536+j*.519,7.164,.022,.097,gold);
      }
      if(kind==='cloth'){
        for(let s of [-1,1]){
          box(3.263*s,3.58,2.004,.581,.086,4.749,hue);
          box(3.063*s,3.58,1.973,.055,.024,4.693,lit);
          for(let j=0;j<5;j++){
            const d=1.842+j*.88,x=3.201*s;
            box(x,d,2.101,.22,.244,.42,j%2?oak:sea);
            box(x,d,2.279,.24,.04,.423,brass);
            for(let w of [-.106,.106])box(x,d+w,2.34,.023,.089,.018,gold);
            box(x,d,2.415,.022,.021,.228,gold);
          }
        }
      }
      if(kind==='tea'){
        for(let i=0;i<27;i++)box((i-13)*.237,D-1.399,.062,.078,.91,.044,oak);
        box(0,D-1.43,.934,6.64,.033,.039,lit);
        for(let i=0;i<4;i++)k.tea(X(.92+i*.304),y+1.055,Z(D-1.126),i%3);
      }
      if(kind==='cvs'){
        for(let j=-3;j<=3;j++){
          box(j*1.02,D-.877,.16,.05,2.086,.085,ink);
          box(j*1.02+.078,D-.895,.908,.032,.336,.069,brass);
        }
      }
    }
  }
  // 挑空边缘两道弧形嵌条，沿原扶梯开口让出通道。
  for(let [idx,y] of LV.slice(1).entries()){
    const e=E[idx];
    for(let i=0;i<132;i++){
      const a=tau*i/132,cs=Math.cos(a),sn=Math.sin(a);
      const yaw=Math.atan2(-19*cs,-13*sn);
      for(let t of [.45,.62,1.015]){
        const x=(ATX+t)*cs,z=ATC+(ATZ+t)*sn;
        if(x>e.x0-.55&&x<e.x1+.55&&z>e.z0-.51&&z<e.z1+.53)continue;
        b(x,y+.012,z,Math.hypot((ATX+t)*sn,(ATZ+t)*cs)*tau/132+.016,.011,t===.62?.185:.051,t===.62?color[idx+1]:brass,yaw);
      }
    }
  }
  // 导视牌的背板与固定件
  b(0,LV[2]-1.236,ATC-ATZ-.113,6.979,.855,.13,ink);
  for(let s of [-1,1])b(s*2.84,LV[2]-1.068,ATC-ATZ+.238,.082,.343,.752,brass);
  for(let y of [LV[2]-1.226,LV[2]-.405])b(0,y,ATC-ATZ-.164,6.914,.03,.052,gold);
  // A 塔电梯外包边。门洞与原有控制面板留空。
  if(LIFT){
    const {x,z,nx,nz}=LIFT,a=Math.atan2(nx,nz);
    for(let s of [-1,1])for(let j=0;j<3;j++){
      const d=s*(2.53+j*.111);
      b(x+d*nz+nx*.127,base,z-d*nx+nz*.127,.084,4.64,.194,j===1?lit:brass,a);
    }
  }
  group.add(k.mesh(true));flush(group);
  const origin=new T.Vector3().setFromMatrixPosition(BASE);
  (ctx.onFrame ||= []).push(()=>{
    const p=ctx.camera.position;
    group.visible=inner.visible&&p.y<origin.y+31&&Math.hypot(p.x-origin.x,p.z-origin.z)<143;
  });
}

// 斜看地面时，用已有吊顶的 2 米灯距算柔和倒影。天井内只保留石材，不绘制虚构灯点。
export function stoneLight(mat,BASE){
  mat.userData.noToy=true;
  mat.onBeforeCompile=shader=>{
    shader.uniforms.toEmall={value:BASE.clone().invert()};
    shader.vertexShader=shader.vertexShader.replace('#include <common>',`#include <common>
      uniform mat4 toEmall;
      varying vec3 slabAt;
      varying vec3 slabEye;`).replace('#include <worldpos_vertex>',`#include <worldpos_vertex>
      slabAt=(toEmall*modelMatrix*vec4(transformed,1.)).xyz;
      slabEye=(toEmall*vec4(cameraPosition,1.)).xyz;`);
    shader.fragmentShader=shader.fragmentShader.replace('#include <common>',`#include <common>
      varying vec3 slabAt;
      varying vec3 slabEye;`).replace('#include <opaque_fragment>',`
      vec3 ray=slabAt-slabEye;
      if(ray.y<-.05){
        vec2 pt=slabAt.xz;
        float above=slabAt.y<2.0?5.63:4.15;
        vec2 light=pt-ray.xz*(above/ray.y);
        float fade=1.-smoothstep(6.,23.,length(ray));
        vec2 delta=mod(light,2.)-1.;
        float spread=min(.76,.31+length(fwidth(light))*.39);
        float glow=1.-smoothstep(.0,spread,length(delta));
        float arc=length((pt-vec2(0.,-3.))/vec2(12.,18.));
        float ceiling=length((light-vec2(0.,-3.))/vec2(12.,18.));
        float rim=1.-smoothstep(0.,.25,abs(arc-1.));
        float shade=min(abs(pt.y+3.-sign(pt.y+3.)*38.2),abs(abs(pt.x)-87.2));
        float opening=step(13.,pt.x)+step(pt.x,-3.)+step(0.,pt.y)+step(2.,slabAt.y);
        outgoingLight*=1.-.24*(1.-smoothstep(0.,1.55,shade))*min(opening,1.)-.125*rim;
        outgoingLight+=fade*(.14*glow*smoothstep(1.,1.16,ceiling)*vec3(1.,.85,.62)+.08*(1.-smoothstep(.84,1.,arc))*vec3(.51,.83,1.));
      }
      #include <opaque_fragment>`);
  };
}
