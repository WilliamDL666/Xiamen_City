import {makeReef} from './lagoon_reef.js?v=1012';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
// 双层游艇，局部坐标以水线为原点，+Z 指向船首。所有静态构件按材质合批。
import {lagoonCabin} from './finish_ocean.js?v=1012';
export function makeLagoonYacht(T, night) {
  const modern=!new URLSearchParams(globalThis.location?.search).has('oldbeach917');
  const root=new T.Group();root.name='Lagoon 17';
  const reef=new T.Group();reef.name='舷窗外礁石';root.add(reef);
  const pi=Math.PI,V=(...p)=>new T.Vector3(...p),batches=new Map();
  const mk=(type,params)=>{const m=new T[type]({vertexColors:true,side:T.DoubleSide,...params});m.userData.toy=true;return m;};
  const paint=mk('MeshStandardMaterial',{roughness:.34,metalness:.14});
  const steel=mk('MeshStandardMaterial',{metalness:.69,roughness:.24,emissive:0x1b1a17});
  const teak=mk('MeshStandardMaterial',{roughness:.63,emissive:0x110b07});
  const glass=mk('MeshStandardMaterial',{roughness:.14,metalness:.2,opacity:.38,transparent:true,depthWrite:false});
  const outer=mk('MeshBasicMaterial',{toneMapped:false});
  const lit=mk('MeshBasicMaterial',{toneMapped:false}), sea=mk('MeshBasicMaterial',{toneMapped:false});
  const ivory='#fffaed',navy='#153b54',charcoal='#152c36',silver='#e4e9e8',gold='#dab47a',oak='#b17a4f',tan='#dab688',mint='#288f98';
  function put(g,c,m=paint){
    let b=batches.get(m);
    if(!b){b={p:[],n:[],c:[],i:[]};batches.set(m,b);}
    const p=g.getAttribute('position'),n=g.getAttribute('normal'),i=g.index,start=b.p.length/3,C=new T.Color(c);
    for(let j=0;j<p.count;j++){
      b.p.push(p.getX(j),p.getY(j),p.getZ(j));b.n.push(n.getX(j),n.getY(j),n.getZ(j));b.c.push(C.r,C.g,C.b);
    }
    for(let j=0;j<(i?i.count:p.count);j++)b.i.push(start+(i?i.getX(j):j));
    g.dispose();
  }
  function quad(a,b,c,d,col,m){
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute([...a,...b,...c,...d],3));g.setIndex([0,1,2,0,2,3]);g.computeVertexNormals();put(g,col,m);
  }
  const box=(x,y,z,w,h,d,col,m,ax=0,az=0)=>put(new T.BoxGeometry(w,h,d).rotateX(ax).rotateZ(az).translate(x,y,z),col,m);
  const oval=(x,y,z,w,h,d,col,m)=>put(new T.SphereGeometry(1,12,7).scale(w,h,d).translate(x,y,z),col,m);
  const pipe=(a,b,r,col=silver,m=steel)=>{
    const p=V(...a),q=V(...b),v=q.clone().sub(p);
    const g=new T.CylinderGeometry(r,r,v.length(),8);
    g.applyQuaternion(new T.Quaternion().setFromUnitVectors(V(0,1,0),v.normalize()));
    put(g.translate(...p.lerp(q,.5).toArray()),col,m);
  };
  if(modern){
    glass.opacity=.5;
    paint.emissive.set('#423e36');teak.emissive.set('#4b3b33');
  }
  // 舷缘、水线、龙骨截面；舱窗段留出实际开口，不叠一张图片。
  const lines=[[-7.92,2.18,1.56],[-6.62,2.69,2.26],[-5.4,2.8,2.39],[-2.93,2.89,2.43],[-1,2.9,2.43],[2.4,2.9,2.43],[3.25,2.85,2.41],[4.9,2.58,2.11],[6.23,2.07,1.51],[7.55,1.14,.75],[8.5,.05,.02]];
  for(const s of [-1,1]){
    for(let j=1;j<lines.length;j++){
      const [z,w,a]=lines[j-1],[zz,v,b]=lines[j];
      const face=(y1,y2,x1,x2,l1,l2,color,mat=paint)=>quad([x1*s,y1,z],[l1*s,y1,zz],[l2*s,y2,zz],[x2*s,y2,z],color,mat);
      face(-2.01,-1.65,0,a,0,b,navy);
      face(-1.65,-1.37,a,a,b,b,navy);
      if(!(modern&&j===5))face(-1.37,.38,a,a,b,b,j===5?'#88daec':navy,j===5?glass:paint);
      face(-1.631,.376,a+.012,a+.012,b+.012,b+.012,j===5?'#145270':'#112d48',outer);
      face(.38,.54,a,w-.07,b,v-.07,navy);
      face(.54,.81,w-.07,w-.02,v-.07,v-.02,ivory);
      face(.81,.89,w-.02,w-.01,v-.02,v-.01,navy);
      face(.89,1.06,w-.01,w,v-.01,v,ivory);
      const cut=z>=-5.4&&zz<=-1?.79:0;
      face(1.05,1.05,cut,w-.075,cut,v-.075,j%2?'#bc8d60':'#c2966b',teak);
      const rail=(h,r,col,m)=>pipe([(w-.06)*s,h,z],[(v-.06)*s,h,zz],r,col,m);
      rail(1.07,.074,silver,steel);
      if(j>1){
        rail(1.91,.039,silver,steel);rail(1.56,.024,silver,steel);
        pipe([(w-.06)*s,1.05,z],[(w-.06)*s,1.91,z],.038);
      }
      if(zz>3.25)rail(1.26,.145,ivory,paint);
      if(j<=7)rail(.91,.024,'#ffe1a2',lit);
      const min=Math.min(w,v);
      for(let l=.18;l<min-.08;l+=.18)if(l>cut)
        box(s*l,1.051,(z+zz)*.5,.009,.003,zz-z,'#734d36',teak);
    }
    // 下层观景舱的内墙、窗框和灯带。
    const X=2.315*s;
    {
      const a=-5.4,b=-1;
      box(X,-.35,(a+b)/2,.095,2.6,b-a,oak,teak);
      for(let j=a+.16;j<b;j+=.24)box(X-.056*s,-.37,j,.02,2.56,.022,'#744732',teak);
    }
    box(X,-1.52,.7,.16,.31,3.45,oak,teak);
    box(X,.68,.7,.16,.61,3.46,ivory);
    for(const y of [-1.365,.38]){
      box(2.35*s,y,.7,.22,.093,3.48,gold,steel);
      box(2.28*s,y-.07,.7,.1,.024,3.47,'#ffdb95',lit);
    }
    for(const z of modern?[-1,2.4]:[-1,.7,2.4])box(2.373*s,-.49,z,.15,1.8,.07,charcoal);
  }
  quad([-2.18,1,-7.92],[2.18,1,-7.92],[1.56,-1.65,-7.92],[-1.56,-1.65,-7.92],ivory);
  box(0,.92,-8.06,4.42,.22,.86,ivory);box(0,1.04,-8.06,4.32,.02,.85,oak,teak);
  for(const s of [-1,1]){
    pipe([s*2.08,1.06,-7.84],[s*2.6,1.82,-6.66],.053);
    box(s*2.19,1.32,-5.72,.69,.49,1.43,ivory);
    box(s*2.19,1.62,-5.72,.73,.17,1.46,tan);
    box(s*2.49,1.87,-5.72,.19,.68,1.46,ivory);
  }
  // 顶面和楼梯洞口。13 级，行进 4.20 米，落差 2.70 米。
  box(0,-1.731,-.44,4.696,.139,10.08,navy);
  box(0,-1.659,-.44,4.695,.018,10.08,oak,teak);
  for(let x=-2.18;x<=2.19;x+=.215)box(x,-1.648,-.44,.012,.004,10,'#6b462d',teak);
  box(0,-.36,4.56,4.18,2.58,.09,oak,teak);
  box(0,-.36,-5.47,4.81,2.58,.09,navy);
  box(0,.925,1.68,4.8,.13,5.6,ivory);
  for(const s of [-1,1]){
    box(s*1.59,.93,-3.25,1.6,.12,4.34,ivory);
    box(s*.846,-.3,-3.28,.115,2.7,4.23,oak,teak);
    box(s*.837,1.44,-3.28,.067,.79,4.23,'#91c7d3',glass);
    pipe([s*.84,1.88,-5.4],[s*.84,1.88,-1.16],.044,gold);
    for(let j=0;j<4;j++)pipe([s*.84,1.05,-5.37+j*1.39],[s*.84,1.88,-5.37+j*1.39],.028);
    box(s*2.09,.834,1.63,.067,.026,5.21,'#ffe3bb',lit);
  }
  for(let j=0;j<13;j++){
    const y=1.05-(j+1)*2.7/13,z=-5.4+(j+.5)*4.2/13;
    box(0,y-.103,z,1.57,.206,.325,oak,teak);
    box(0,y-.014,z+.16,1.53,.021,.026,'#ffe4a6',lit);
  }
  // 中央楼梯的前沿护栏，避开前甲板的横向通行带。
  pipe([-.84,1.88,-1.12],[.84,1.88,-1.12],.043,gold);
  box(0,1.44,-1.12,1.6,.78,.063,'#8cd3d7',glass);
  // 观海套舱。沿船首内收处另做两块衬板，海水侧保留透光窗口。
  for(const s of [-1,1]){
    const side=2.045*s;
    box(side,-.39,3.47,.071,2.54,2.15,'#82523e',teak);
    for(let i=0;i<11;i++)box(side-.04*s,-.39,2.48+i*.198,.025,2.49,.024,'#593a32',teak);
    box(side-.054*s,.717,3.47,.074,.19,2.15,oak,teak);
    box(side-.085*s,.61,3.47,.038,.024,2.14,'#ffde99',lit);
    box(side-.047*s,-1.565,3.47,.071,.16,2.14,tan,teak);
    box(side-.086*s,-1.465,3.47,.019,.027,2.14,'#ffdfb0',lit);
    for(const z of [2.395,4.43])box(side-.046*s,-.39,z,.074,2.54,.043,gold,steel);
    box(s*2.169,-.39,2.452,.31,2.54,.092,oak,teak);
    const x=s*1.32;
    for(const y of [-1.405,-1.163]){
      box(x,y,3.787,.54,.231,.035,'#cea078',teak);
      box(x,y+.025,3.753,.215,.021,.049,gold,steel);
    }
    pipe([x,-1.001,4.14],[x,-.953,4.14],.133,gold,steel);
    put(new T.CylinderGeometry(.126,.181,.21,20).translate(x,-.577,4.14),'#ffeac1',lit);
    for(const h of [-.69,-.467])pipe([x,h-.01,4.14],[x,h+.01,4.14],h<-.6?.183:.127,gold,steel);
    box(s*1.764,-.364,4.49,.044,2.44,.047,'#ffddaa',lit);
    for(const z of [-.54,1.62,3.68]){
      pipe([s*1.41,.859,z],[s*1.41,.838,z],.119,gold,steel);
      pipe([s*1.41,.839,z],[s*1.41,.831,z],.094,'#fff4d6',lit);
    }
  }
  // 包边地毯、背光木饰面、压缝软包和圆角床品。
  for(const [i,r] of [0,.056,.078,.142,.158].entries())
    box(0,-1.643+i*.004,2.835,3.44-r*2,.012,2.65-r*2,[navy,gold,mint,ivory,'#8bb5af'][i],teak);
  const pad=(x,y,z,w,h,d,r,c,tilt=0)=>{
    put(new RoundedBoxGeometry(w,h,d,2,r).rotateX(tilt).translate(x,y,z),c);
  };
  pad(0,-1.347,3.5,1.84,.309,1.97,.09,'#684633');
  box(0,-1.51,2.59,1.69,.031,.044,'#ffdda0',lit);
  pad(0,-1.092,3.49,1.88,.248,2,.098,ivory);
  pad(0,-.912,3.19,1.92,.18,1.46,.083,'#fff4dc');
  pad(0,-.806,2.884,1.947,.065,.52,.03,'#287381');
  for(const s of [-1,1]){
    pad(s*.961,-.972,2.884,.037,.29,.52,.015,'#2c7882');
    for(const x of [.715,.78])box(s*x,-.771,2.884,.015,.008,.492,gold,teak);
    pad(s*.475,-.681,4.088,.91,.604,.275,.128,ivory,.29);
    pad(s*.408,-.69,3.852,.74,.45,.227,.105,'#82c8c2',.28);
  }
  pad(0,-.702,3.665,.51,.345,.153,.074,'#16687a',.21);
  box(0,-.65,4.41,2.16,1.46,.18,'#794937',teak);
  for(let i=-4;i<=4;i++)pad(i*.236,-.443,4.308,.229,1.076,.091,.038,i%2?'#dfa97b':'#efc194');
  box(0,.12,4.329,2.24,.027,.1,'#ffdf99',lit);
  for(let i=-11;i<=11;i++)box(i*.137,.392,4.43,.102,.503,.112,i%2?tan:oak,teak);
  box(0,.671,4.37,3.14,.027,.063,'#ffebc4',lit);
  // 船尾登水梯、带缆桩、舷边软垫和斜撑遮阳篷。
  for(const s of [-1,1]){
    pipe([1.965*s,1.85,-6.62],[1.727*s,3.266,-4.91],.043,silver);
    pipe([1.89*s,3.365,-5.4],[1.829*s,3.365,-2.88],.041,ivory);
    for(const z of [-5.86,4.08]){
      const x=z>0?2.47*s:2.629*s;
      for(const d of [-.08,.08])pipe([x,1.06,z+d],[x,1.189,z+d],.026);
      pipe([x,1.17,z-.19],[x,1.17,z+.19],.031);
    }
    for(let i=0;i<5;i++)box(s*2.19,1.709,-6.25+i*.262,.699,.011,.013,ivory);
    for(const z of [-2.21,-.06,2.06]){
      pipe([s*2.82,1.91,z],[s*2.976,1.21,z],.012,ivory);
      pad(s*2.976,.934,z,.207,.68,.215,.096,ivory);
      for(const y of [.719,1.146])pipe([s*2.976,y,z],[s*2.976,y+.056,z],.11,navy,paint);
    }
    const x=1.14+s*.251;
    pipe([x,1.08,-8.27],[x,1.245,-8.56],.028);
    pipe([x,1.245,-8.56],[x,.053,-8.56],.028);
  }
  for(let i=0;i<5;i++)box(1.14,.19+i*.217,-8.56,.52,.046,.116,ivory);
  pad(0,3.348,-4.2,3.788,.09,2.48,.041,'#153f5d');
  for(let i=-4;i<=4;i++)box(i*.41,3.397,-4.2,.022,.012,2.351,'#789daa');
  pipe([-1.89,3.34,-5.413],[1.89,3.34,-5.413],.047,ivory);
  for(const x of [-1.05,1.05])box(x,3.298,-4.14,.039,.012,2.166,'#ffe1a2',lit);
  // 驾驶舱，后壁留双通道，侧面是在船舷过道以内的夹胶玻璃。
  for(const s of [-1,1]){
    box(1.71*s,1.407,.13,.13,.685,5.76,ivory);
    box(1.735*s,1.79,.11,.14,.11,5.83,navy);
    quad([s*1.73,1.84,-2.68],[s*1.73,1.84,2.94],[s*1.58,3.39,2.12],[s*1.58,3.39,-2.45],'#3f93aa',glass);
    for(const [z0,z1] of [[-2.72,-2.45],[-.65,-.86],[1.1,.5],[2.95,2.08]]){
      pipe([s*1.73,1.79,z0],[s*1.58,3.42,z1],.065,navy,paint);
    }
    pipe([s*1.73,1.09,2.97],[s*1.58,3.43,2.08],.097,ivory,paint);
    pipe([s*1.73,1.05,-2.72],[s*1.58,3.41,-2.47],.108,ivory,paint);
    box(s*1.42,3.257,-.21,.038,.028,4.9,'#ffe5ab',lit);
    oval(s*1.87,3.51,.87,.095,.083,.137,s>0?'#47e9ac':'#ff6252',lit);
    // 船首两侧窄软垫，保留中央通道。
    box(s*1.53,1.225,4.98,.8,.31,2.02,ivory);
    box(s*1.53,1.44,4.98,.84,.18,2.03,tan);
    box(s*1.53,1.625,4.19,.83,.24,.44,ivory,paint,.18);
    for(let i=0;i<5;i++)box(s*1.53,1.535,4.55+i*.28,.82,.018,.017,ivory);
  }
  box(0,1.42,2.89,3.47,.2,.74,ivory);
  quad([-1.73,1.79,2.91],[1.73,1.79,2.91],[1.58,3.43,2.1],[-1.58,3.43,2.1],'#4e95b9',glass);
  pipe([0,1.78,2.9],[0,3.43,2.1],.044,navy,paint);
  box(0,3.386,-.245,3.81,.185,5.98,navy);
  box(0,3.52,-.24,3.89,.15,6.08,ivory);
  oval(0,3.597,-.33,1.85,.18,2.93,ivory);
  box(0,3.774,-.36,1.58,.075,1.89,navy);
  for(let i=0;i<7;i++)box(0,3.818,-1.15+i*.26,1.53,.01,.019,silver);
  pipe([0,3.63,-2],[0,4.16,-2.29],.075);
  oval(0,4.19,-2.3,.45,.16,.45,ivory);
  pipe([.45,3.65,-2.2],[.45,4.52,-2.48],.021);
  // 仪表、方向盘、推杆、坐垫与扶手。
  box(.86,1.55,2.28,1.51,.96,.63,navy);
  box(.86,2.12,2.21,1.56,.39,.61,charcoal,paint,.23);
  for(const x of [.5,1.21]){
    box(x,2.144,1.895,.55,.276,.024,'#134b6c',lit,.23);
    for(const u of [-.115,.115]){
      put(new T.TorusGeometry(.084,.007,5,28).rotateX(.23).translate(x+u,2.144,1.868),'#80f9ec',lit);
      for(let j=0;j<10;j++){
        const a=j*.57-1;
        const mark=r=>[x+u+Math.cos(a)*r,2.144+Math.sin(a)*r,1.868+Math.sin(a)*r*.23];
        pipe(mark(.058),mark(.076),.003,ivory,lit);
      }
      pipe([x+u,2.144,1.863],[x+u+(x<.8?.042:-.042),2.187,1.873],.006,'#ffa440',lit);
    }
    for(let j=0;j<5;j++)box(x-.16+j*.08,2.031,1.84,.038,.012,.008,j===4?'#ffaa43':'#86bcc5',lit);
  }
  pipe([.87,1.95,2.17],[.87,1.91,1.62],.063);
  put(new T.TorusGeometry(.245,.031,7,28).rotateX(.23).translate(.87,1.91,1.61),charcoal);
  for(let i=0;i<3;i++){
    const a=i*2*pi/3;
    pipe([.87,1.91,1.61],[.87+.232*Math.cos(a),1.91+.228*Math.sin(a),1.61+.05*Math.sin(a)],.023);
  }
  pipe([1.41,1.7,1.9],[1.41,1.99,1.71],.033);
  oval(1.41,2,1.7,.063,.072,.077,charcoal);
  pipe([.87,1.05,1.04],[.87,1.59,1.04],.114);
  box(.87,1.575,1.04,.76,.18,.76,tan);
  box(.87,1.94,.68,.77,.81,.2,tan,paint,-.13);
  for(const s of [-1,1])box(.87+s*.38,1.78,1.01,.094,.14,.61,ivory);
  box(-1.26,1.29,1,.67,.46,1.66,navy);
  box(-1.26,1.6,1,.7,.16,1.76,ivory);
  box(-1.51,1.89,1,.18,.54,1.76,tan);
  if(modern){
    // 两道流线明暗带，从水线沿前甲板抬升。船艉留出登艇宽度。
    for(const hand of [-1,1]){
      for(let i=1;i<lines.length;i++){
        const [z,w,a]=lines[i-1],[zz,v,b]=lines[i];
        const high=z=>1.33+.39*Math.pow(Math.abs(z)/8.5,3);
        const rail=(d,y,t)=>[hand*(d-.056),y,t];
        const A=rail(w,1.074,z),B=rail(v,1.074,zz),C=rail(v,high(zz),zz),D=rail(w,high(z),z);
        quad(A,B,C,D,ivory);pipe(D,C,.035,gold);
        const side=(x,p,t)=>[hand*(x+.013),p,t];
        const bow=t=>.52+.17*Math.max(0,t-4)/4.5;
        const P=side(a,bow(z)-.19,z),Q=side(b,bow(zz)-.19,zz);
        pipe(P,Q,.026,'#ffc886',lit);
        if(i>1&&i<9){
          const band=(w,y,t)=>[hand*(w+.011),y,t];
          quad(band(w-.014,.91,z),band(v-.014,.91,zz),band(v,1.01,zz),band(w,1.01,z),charcoal);
        }
      }
      // 前倾立柱、舷侧后掠硬顶和斜切玻璃。两侧通道仍可通行。
      const pane=(x,y,z)=>[x*hand,y,z];
      quad(pane(1.748,1.83,-2.72),pane(1.748,1.83,2.94),pane(1.603,3.39,2.12),pane(1.603,3.39,-2.45),'#143e56',glass);
      quad(pane(1.74,1.05,-2.72),pane(1.74,1.05,-2.01),pane(1.62,3.45,-1.1),pane(1.62,3.45,-2.46),ivory);
      quad(pane(1.758,1.85,-1.95),pane(1.758,1.85,2.9),pane(1.739,2.07,2.81),pane(1.739,2.07,-1.92),charcoal);
      quad(pane(1.66,3.21,-3.23),pane(1.66,3.21,2.22),pane(1.71,3.51,2.55),pane(1.71,3.51,-3.68),navy);
      pipe(pane(1.755,2.08,-1.96),pane(1.755,2.08,2.89),.024,silver);
      pipe(pane(1.69,3.18,-3.19),pane(1.69,3.18,2.27),.018,'#fff4d6',lit);
      for(let k=0;k<6;k++)pipe(pane(1.727,2.25+k*.105,-2.52+k*.01),pane(1.727,2.25+k*.105,-1.92+k*.033),.022,navy);
      // 硬顶上的拱形天线架、卫星罩和示位灯。
      pipe(pane(1.28,3.58,-1.52),pane(.91,4.38,-2.48),.114,ivory,paint);
      pipe(pane(.91,4.38,-2.48),pane(.56,4.43,-2.49),.085,ivory,paint);
      pipe(pane(.84,3.69,-2.31),pane(.84,3.94,-2.31),.181,navy,paint);
      oval(.84*hand,3.98,-2.31,.197,.215,.197,ivory);
      for(const z of [4.07,4.86,5.65]){
        pad(hand*1.518,1.55,z,.84,.142,.753,.062,ivory);
        box(hand*1.518,1.627,z,.67,.012,.033,mint,teak);
      }
      pad(hand*2.193,1.79,-5.74,.64,.19,1.41,.077,'#fff0d2');
      pad(hand*2.25,2.025,-5.167,.49,.398,.246,.109,hand>0?mint:navy,.14);
      // 弧角船舷观景窗置于水线下，深色弹性密封圈和香槟金压条。
      const xx=2.284*hand;
      box(xx,.169,.7,.162,.459,3.4,ivory);
      for(const r of [.48,.57,.66,.75])box(xx-.085*hand,r,.7,.052,.036,3.39,tan,teak);
      for(const h of [-.068,-1.32]){
        box(xx-.025*hand,h,.7,.172,.077,3.45,navy);
        box(xx-.119*hand,h,.7,.025,.042,3.46,gold,steel);
      }
      for(const end of [-1,1]){
        const z=.7+1.611*end;
        box(xx,-.698,z,.137,1.26,.083,navy);
        box(xx-.078*hand,-.698,z,.02,1.26,.034,gold,steel);
        for(const edge of [-1,1]){
          for(let j=0;j<6;j++){
            const arc=t=>[xx-.1*hand,-.699+edge*(.42+.203*Math.cos(t)),z-end*(.2-.203*Math.sin(t))];
            const P=arc(j*Math.PI/12),Q=arc((j+1)*Math.PI/12);
            pipe(P,Q,.022,gold,steel);
            quad(P,Q,[xx-.1*hand,-.699+edge*.628,z],[xx-.1*hand,-.699+edge*.628,z],navy);
          }
        }
      }
      for(const end of [-1,1]){
        for(let j=0;j<4;j++){
          const z=.7+end*(1.527+j*.068);
          box(xx-hand*(.164+.032*(j%2)),-.456,z,.082,2.43,.08,j%2?'#c4b29b':'#f6e7c9');
          box(xx-hand*.201,-.47,z,.101,.07,.078,gold,steel);
        }
      }
      const x=hand*1.32;
      box(x,-1.303,4.14,.575,.62,.67,'#83533b',teak);
      pad(x,-.987,4.14,.587,.063,.669,.03,'#f2dfc6');
      pipe([x,-.963,4.14],[x,-.59,4.14],.027,gold,steel);
      pipe([x,-.933,4.14],[x,-.886,4.14],.111,gold,steel);
      box(x,-.943,3.862,.181,.033,.123,hand>0?navy:mint);
      box(x,-.923,3.862,.161,.014,.113,ivory);
      // 窗边藏灯和游艇读物，窗下半圆坐榻为中间通道留足宽度。
      pad(2.029*hand,-1.441,.704,.43,.4,2.99,.07,'#6e4839');
      for(const z of [-.25,.7,1.65])pad(hand*2.007,-1.216,z,.47,.153,.943,.067,ivory);
      pad(hand*2.017,-1.038,2.026,.37,.348,.24,.074,mint,-.2);
      pipe([hand*1.8,-1.483,-.727],[hand*1.8,-1.483,2.17],.009,'#ffe5a9',lit);
      for(let i=0;i<4;i++)box(hand*(.55+.042*i),-.772,2.884,.014,.014,.516,i%2?ivory:gold,teak);
    }
    // 顶棚包缝、氛围灯、海图架和床下阴影。
    for(const k of [-1,1]){
      for(let i=0;i<3;i++)box(k*(1.64+i*.1),.84,1.676,.072,.054,5.5,'#a17555',teak);
      box(k*1.566,.82,1.676,.029,.027,5.5,'#ffd491',lit);
      oval(.473*k,-1.611,3.018,.629,.012,.76,'#346066',teak);
    }
    pad(0,.826,1.6,2.32,.062,4.54,.029,'#f6ecdc');
    for(let k=0;k<6;k++)box(0,.79,-.18+k*.67,2.202,.012,.012,tan,teak);
    box(0,-1.546,3.467,1.63,.198,1.75,'#714534',teak);
    for(const [w,h,c] of [[1.366,.453,gold],[1.28,.384,ivory],[1.22,.351,navy]]){
      box(0,.391,4.186+w*.042,w,h,.024,c);
    }
    for(let i=0;i<18;i++){
      const x=-.562+i*.066;
      box(x,.321,4.214,.069,.083+.061*Math.sin(i*.62),.016,mint);
    }
    oval(.284,.448,4.208,.062,.062,.006,'#ffe1a3',lit);
    pad(0,4.385,-2.48,1.41,.087,.196,.04,ivory);
    pipe([0,4.396,-2.5],[0,4.985,-2.681],.022);
    oval(0,4.985,-2.681,.045,.059,.047,'#fff6da',lit);
    pad(.871,1.952,.665,.815,.835,.26,.12,'#e6cfa9',-.137);
    pad(.871,2.328,.637,.56,.26,.233,.094,navy,-.117);
    for(const h of [1.763,1.877,1.991,2.105]){
      box(.871,h,.51,.624,.016,.024,'#ffe8c5',teak,-.13);
    }
    for(let i=0;i<3;i++){
      pad(-1.255,1.704,.412+i*.58,.59,.207,.564,.075,ivory);
      pad(-1.457,1.965,.412+i*.58,.238,.541,.549,.068,'#b88356');
    }
    for(const z of [-1.92,-1.64,-1.36,-1.08,-.8])box(0,3.282,z,2.757,.036,.154,tan,teak);
    for(const k of [-1,1])box(k*1.277,3.257,.41,.038,.022,3.04,'#ffc983',lit);
  }
  const stat={draws:0,tris:0};
  const reefLight=modern?makeReef(T,{reef,sea,put,oval,pipe,quad,stat}):null;
  if(!modern)
  // 海景舷窗外的立体小礁，距舷窗约一米，跟随住舱显示。
  for(const s of [-1,1]){
    const x=s*4.44;
    const bg0=new T.Color('#064064'),bg1=new T.Color('#54c3cf');
    for(let j=0;j<64;j++){
      const y=-3+j*.078;
      box(x,y,.7,.05,.081,12,bg0.clone().lerp(bg1,j/64),sea);
    }
    for(let i=0;i<11;i++){
      const zz=-1.68+i*.5,xx=s*(3.52+.16*Math.cos(i*2)),yy=-1.71+.083*Math.sin(i);
      put(new T.DodecahedronGeometry(1).scale(.36,.27,.43).translate(xx,yy,zz),i%2?'#268890':'#1b6473',sea);
      const color=['#ff9366','#ec777f','#76c7a5','#ffc359'][i%4];
      for(let j=-1;j<2;j++){
        const top=yy+.52+.24*Math.sin(i*4+j);
        pipe([xx,yy,zz],[xx+.08,top,zz+j*.13],.034,color,sea);
        for(const a of [-1,1])pipe([xx+.04,top-.17,zz+j*.1],[xx+.07,top+.033,zz+j*.14+a*.095],.022,color,sea);
      }
    }
  }
  let shell;
  for(const [m,b] of batches){
    const g=new T.BufferGeometry();
    for(const [k,list] of [['position',b.p],['normal',b.n],['color',b.c]])g.setAttribute(k,new T.Float32BufferAttribute(list,3));
    g.setIndex(b.i);g.computeBoundingSphere();
    const mesh=new T.Mesh(g,m);mesh.receiveShadow=m===paint||m===teak;
    if(m===outer)shell=mesh;
    (m===sea?reef:root).add(mesh);stat.draws++;stat.tris+=b.i.length/3;
  }
  batches.clear();
  // 八边截面形成鱼背、鱼腹和收窄尾柄。鳍和体纹并入鱼身实例，尾巴独立摆动。
  function fishBody(){
    const pos=[],col=[],N=8;
    const point=([z,w,h],i)=>[Math.cos(i*2*pi/N)*w,Math.sin(i*2*pi/N)*h,z];
    function tri(a,b,c,value){
      pos.push(...a,...b,...c);
      for(let i=0;i<3;i++)col.push(value,value,value);
    }
    const cuts=[[-1,.21,.21],[-.74,.53,.59],[-.55,.72,.78],[-.33,.9,.93],[.13,1,1],[.28,.97,.93],[.62,.8,.75],[.93,.41,.41],[1,0,0]];
    for(let i=0;i<8;i++)for(let j=1;j<cuts.length;j++){
      const a=point(cuts[j-1],i),b=point(cuts[j-1],i+1),c=point(cuts[j],i+1),d=point(cuts[j],i);
      const shade=(.72+.28*Math.sin((i+.5)*pi/4))*(j===2||j===5?.38:1);
      tri(a,b,c,shade);if(j!==cuts.length-1)tri(a,c,d,shade);
    }
    for(const s of [-1,1]){
      tri([.08*s,.86,-.44],[0,1.48,-.52],[.08*s,.9,.27],.71);
      tri([s*.91,.07,.24],[s*1.69,-.41,-.32],[s*.96,-.18,-.29],.58);
      tri([s*.91,.07,.24],[s*1.69,-.41,-.32],[s*.84,-.48,.18],.91);
      tri([s*.13,-.82,.17],[s*.25,-1.29,-.11],[s*.14,-.81,-.38],.68);
    }
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('color',new T.Float32BufferAttribute(col,3));
    return g;
  }
  const count=modern?40:18, fishM=new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true,toneMapped:false});
  fishM.userData.toy=true;
  const fish=(geometry,n=count)=>{
    if(!geometry.attributes.color)geometry.setAttribute('color',new T.BufferAttribute(new Float32Array(geometry.attributes.position.count*3).fill(1),3));
    const b=new T.InstancedMesh(geometry,fishM,n);b.frustumCulled=false;reef.add(b);
    stat.draws++;stat.tris+=n*(geometry.index?.count||geometry.attributes.position.count)/3;
    return b;
  };
  const body=fish(fishBody()),tail=fish(new T.ConeGeometry(.85,1,4).rotateX(pi/2)),eyes=fish(new T.SphereGeometry(1,6,4),2*count);
  const tmp=new T.Object3D(),colors=['#ffc74d','#ff8b66','#85e0de','#f6e5a5'];
  for(let i=0;i<count;i++){
    const c=new T.Color(colors[i%4]);
    body.setColorAt(i,c);tail.setColorAt(i,c.multiplyScalar(.75));
    for(let e=0;e<2;e++)eyes.setColorAt(2*i+e,new T.Color('#133757'));
  }
  function pose(batch,i,x,y,z,w,h,d,yaw=0){
    tmp.position.set(x,y,z);tmp.scale.set(w,h,d);tmp.rotation.y=yaw;tmp.updateMatrix();batch.setMatrixAt(i,tmp.matrix);
  }
  let t=0;
  // 船尾白浪随航速展开。左右两道碎浪共用一次绘制，停船时不更新。
  const wake=new T.InstancedMesh(new T.SphereGeometry(1,7,4),
    new T.MeshBasicMaterial({color:0xd6faff,transparent:true,opacity:.56,depthWrite:false}),48);
  wake.frustumCulled=false;wake.visible=false;root.add(wake);
  let foamTime=0;
  function life(dt,inside,speed=0){
    wake.visible=!inside&&speed>.65;
    if(wake.visible){
      foamTime+=Math.min(.1,dt||0)*(.18+speed*.037);
      const strength=Math.min(1,speed/9);
      for(let i=0;i<48;i++){
        const p=(foamTime+i*.233)%1,s=i%2?1:-1,r=.11+.2*Math.sin(p*pi);
        pose(wake,i,s*(1.18+Math.cos(i*37)*.77+p*3.16),.095+.043*Math.sin(49*i+foamTime*4),
          -8.14-p*strength*12.42,r*strength,.057*strength,(1.59-p)*.93*strength,-s*.257);
      }
      wake.instanceMatrix.needsUpdate=true;
    }
    shell.visible=!inside;reef.visible=!!inside;if(!reef.visible)return;
    t+=Math.min(.12,dt||0);reefLight?.(t,night?.value);
    for(let i=0;i<count;i++){
      const s=i%2?1:-1,school=i<12?0:i<26?1:2;
      const phase=modern?t*(.133+.06*school)+school*2.56+s*1.18+.51*Math.sin(i*7.83)+i*.13:t*(.3+i%3*.043)+i*2.45;
      const k=modern?.88+.15*school+.27*Math.cos(i*4):.86+.24*Math.cos(i*4);
      const span=modern?3.38+.7*school:1.64;
      const x=s*((modern?3.5+school*1.33:3.36)+.46*Math.cos(phase));
      const y=(modern?-.72-.064*school:-.51)+.35*Math.cos(i*4.64)+.1*Math.sin(phase*4),z=.66+span*Math.sin(phase);
      const yaw=Math.atan2(-s*.46*Math.sin(phase),span*Math.cos(phase)),dx=Math.sin(yaw),dz=Math.cos(yaw);
      pose(body,i,x,y,z,.071*k,.102*k,.199*k,yaw);
      const wag=yaw+.56*Math.sin(t*13+i);
      pose(tail,i,x-k*(.173*dx+.068*Math.sin(wag)),y,z-k*(.173*dz+.068*Math.cos(wag)),.046*k,.125*k,.136*k,wag);
      for(let e=0;e<2;e++){
        const side=(e*2-1)*.054*k;
        pose(eyes,2*i+e,x+.115*k*dx+side*dz,y+.019*k,z+.115*k*dz-side*dx,.015*k,.015*k,.015*k);
      }
    }
    for(const batch of [body,tail,eyes])batch.instanceMatrix.needsUpdate=true;
  }
  reef.visible=false;
  lagoonCabin(root);
  return {root,life,reef,stat,deck:1.05,floor:-1.65,helm:{x:.87,z:1.04},stairs:{z0:-5.4,z1:-1.2,half:.74}};
}
