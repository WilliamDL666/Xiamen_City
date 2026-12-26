// 远航路新航站楼。依据 docs/外包/邮轮中心实景 04、06、08 号街景与航拍。
// 保留游戏原来的不规则占地与三个通行口。首层按实测多边形逐段开门，
// 上部为海侧退台、陆侧玻璃悬挑、金属长窗带和白色设备屋面。
import {fitout} from './arcade_kit.js?v=1012';

export function makeTerminalSkin(ctx,{LP,g,toW,tR,DOORS,blk}){
  const T=ctx.THREE,group=new T.Group(),[cx,cz]=toW(0,0),[px,pz]=toW(1,0);
  group.position.set(cx,g,cz);group.rotation.y=Math.atan2(cz-pz,px-cx);
  group.name='厦门国际邮轮中心 · 新航站楼';ctx.scene.add(group);
  const body=fitout(T,group,'玻璃外框与白色金属裙房'),det=fitout(T,group,'格栅与设备'),
    led=fitout(T,group,'线灯和导视'),ice='#f6fafa',pearl='#d4e1e6',sea='#116386',
    steel='#7695a7',ink='#24435a',navy='#133047',gold='#ffc67a',aqua='#78e3ef',oak='#d0aa80';
  const night={value:0};
  const windows=[{pos:[],uv:[],indices:[]},{pos:[],uv:[],indices:[]}];
  // 分上下层合批。首层是通透玻璃，楼上格窗有分层的天光与室内照明。
  function glazing(points,x,y,w,h,clear=false){
    const {pos,uv,indices}=windows[+clear],n=pos.length/3;
    for(const p of points)pos.push(...p);
    uv.push(x,y,x+w,y,x+w,y+h,x,y+h);
    indices.push(n,n+1,n+2,n,n+2,n+3);
  }
  function windowBatch({pos,uv,indices},clear){
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(indices);
    const mat=new T.MeshBasicMaterial({side:T.DoubleSide,transparent:!!clear,depthWrite:!clear,toneMapped:false});
    mat.userData.noToy=true;mat.forceSinglePass=true;
    mat.customProgramCacheKey=()=>clear?'pierFront':'pierHigh';
    mat.onBeforeCompile=shader=>{
      shader.uniforms.uPierNight=night;
      shader.vertexShader='varying vec2 bay;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nbay=uv;');
      shader.fragmentShader='varying vec2 bay; uniform float uPierNight;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
        vec2 a=bay/vec2(2.03,4.0);
        vec2 cell=floor(a);
        vec2 p=fract(a);
        float rnd=fract(sin(dot(cell,vec2(7.7,2.1)))*127.9);
        float band=step(.67,fract(.036*bay.x+.064*bay.y));
        float spec=.092*band+.137*smoothstep(.68,1.,p.y)+.055*rnd;
        vec3 sky=mix(vec3(.017,.073,.153),vec3(.128,.418,.63),clamp(bay.y*.027,0.,1.));
        sky+=spec*vec3(.34,.54,.64);
        float line=smoothstep(.017,.038,min(p.x,1.-p.x))*smoothstep(.012,.022,min(p.y,1.-p.y));
        float roomLight=step(.42,rnd)*smoothstep(.13,.21,p.y)*(1.-smoothstep(.82,.961,p.y));
        vec3 inside=mix(vec3(.030,.15,.25),vec3(.92,.56,.23),step(.63,rnd))*(.56+.38*p.y);
        vec3 dusk=vec3(.008,.052,.127)+vec3(.021,.077,.265)*spec+roomLight*inside;
        vec3 pane=mix(sky,dusk,uPierNight);
        diffuseColor=vec4(mix(vec3(.018,.065,.09),pane,.41+.59*line),${clear?'.245+.19*spec': '1.'});
      `);
    };
    const mesh=new T.Mesh(geo,mat);mesh.name=clear?'通透首层':'天光幕墙';group.add(mesh);
  }
  // 局部 x 顺外墙向右，z 向室外，门楣、百叶、护栏和幕墙共享此坐标系。
  function edge(A,B){
    const x=B[0]-A[0],z=B[1]-A[1],L=Math.hypot(x,z),u=x/L,v=z/L,a=Math.atan2(-v,u);
    const pos=(s,y,t=0)=>[A[0]+s*u-t*v,y,A[1]+s*v+t*u];
    const box=(k,s,y,t,w,h,d,c)=>k.box(...pos(s,y,t),w,h,d,c,a);
    const sign=(s,y,t,w,h,text,bg=ink,fg=ice,sub='')=>led.sign(...pos(s,y,t),w,h,text,bg,fg,a,sub);
    const span=(k,y,z,h,d,c,x=L/2,w=L)=>box(k,x,y,z,w,h,d,c);
    function win(x,w,y,h,t,clear=false,tilt=0){
      glazing([pos(x,y,t),pos(x+w,y,t),pos(x+w,y+h,t+tilt),pos(x,y+h,t+tilt)],x,y,w,h,clear);
    }
    function grid(x,w,y,h,t,clear=false,pitch=2.03,tilt=0){
      win(x,w,y,h,t,clear,tilt);
      const n=Math.ceil(w/pitch);
      for(let j=0;j<=n;j++){
        const s=x+j*w/n;
        if(tilt)det.beam(...pos(s,y,t),...pos(s,y+h,t+tilt),.067,pearl,5);
        else box(det,s,y,t+.047,.094,h,.147,j%4?steel:pearl);
      }
      for(let j=4;j<h-.03;j+=4)span(det,y+j-.046,t+j/h*tilt+.03,.095,.122,pearl,x+w/2,w);
    }
    return {L,u,v,a,pos,box,sign,span,grid,win};
  }
  function deck(poly,y,d,c){
    const ring=poly.map(([x,z])=>new T.Vector2(x,z));
    for(const [a,b,e] of T.ShapeUtils.triangulateShape(ring,[])){
      const pts=[a,b,e,e].map(i=>[poly[i][0],y,poly[i][1]]);
      body.panel(pts,c);if(d)body.panel(pts.map(([x,y,z])=>[x,y-d,z]),'#9eafb6');
    }
    if(d)for(let j=0;j<poly.length;j++){
      const f=edge(poly[j],poly[(j+1)%poly.length]);
      f.span(body,y-d,0,d,.14,c);
    }
  }
  const gates=[];
  // 双扇自动门只有门扇运动。门洞净宽保持 DOORS，碰撞和旧的坐标导航完全一致。
  const pane=document.createElement('canvas');pane.width=512;pane.height=512;
  const brush=pane.getContext('2d');
  brush.fillStyle='rgba(87,167,186,.26)';brush.fillRect(0,0,512,512);
  brush.lineWidth=14;brush.strokeStyle='#6b8b9b';brush.strokeRect(0,0,512,512);
  brush.fillStyle='#bdced4';brush.fillRect(0,494,512,18);brush.fillRect(0,0,512,14);
  brush.fillStyle='#227698';brush.fillRect(0,338,512,25);brush.fillStyle='#f6fff9';
  brush.font='bold 14px "Microsoft YaHei",sans-serif';brush.textAlign='center';
  for(let i=0;i<3;i++)brush.fillText('自 动 门   ·   AUTO',88+i*168,356);
  const doorTex=new T.CanvasTexture(pane);doorTex.colorSpace=T.SRGBColorSpace;
  const leafMaterial=new T.MeshBasicMaterial({map:doorTex,transparent:true,depthWrite:false});
  leafMaterial.userData.noToy=true;
  const leafGeo=new T.PlaneGeometry(1,1);leafMaterial.side=T.DoubleSide;leafMaterial.forceSinglePass=true;
  function gate(f,num,x,w){
    const {box,sign,pos,a}=f;
    const main=num===0,W=w+2.49;
    const label=['正门','北侧门','南侧门'][num];
    const en=['MAIN ENTRANCE','NORTH ENTRANCE','SOUTH ENTRANCE'][num];
    const [sx,,tz]=pos(x,0);
    const [wx,wz]=toW(sx,tz);
    const gate={wx,wz,leaves:[],amount:0,range:Math.max(8,w*.77)};gates.push(gate);
    for(const s of [-1,1]){
      const X=x+s*(w/2+.52);
      box(body,X,0,.3,1.01,5.17,.78,pearl);
      for(let k=-3;k<=3;k++)box(det,X+.114*k,.28,.715,.062,4.55,.053,steel);
      box(body,X,.64,.774,.67,1.69,.16,ink);
      sign(X,1.42,.862,.52,.674,String(num+1),ink,ice);
      sign(X,.85,.862,.604,.383,'入口',ink,aqua);
      const leaf=new T.Mesh(leafGeo,leafMaterial);
      leaf.scale.set((w-.21)/2,3.95,.056);leaf.rotation.y=a;
      leaf.position.set(...pos(x+s*w*.25,2.014,-.15));group.add(leaf);
      gate.leaves.push({leaf,s,pos,x,w});
    }
    box(body,x,4.01,.19,W,1.637,1.21,ink);
    box(body,x,5.59,.25,W+.46,.22,1.47,ice);
    box(led,x,4.03,.804,W,.056,.031,gold);
    box(led,x,5.48,.806,W,.032,.031,aqua);
    sign(x,4.13,.808,W-.76,1.306,'厦门国际邮轮中心  ·  '+label,ink,ice,en+'    /    XIAMEN CRUISE TERMINAL');
    led.sign(...pos(x,4.15,-.43),W-.42,1.26,'出口   ·   '+label,ink,ice,a+Math.PI,'EXIT    /    TAXI    /    METRO');
    box(body,x,.023,.84,w,.027,1.672,'#587685');
    for(let i=0;i<12;i++)box(det,x,.051,i*.129+.14,w,.012,.021,'#89a3ac');
    // 翼形雨棚，挑檐下有铝合金吊顶、排水侧板和不锈钢 V 型支撑。
    const D=8.69,width=W+5.2;
    box(body,x,6.76,D*.5,width,.65,D,pearl);
    body.panel([pos(x-width/2,6.75),pos(x+width/2,6.75),pos(x+width/2,6.75,D),pos(x-width/2,6.75,D)],'#ad977f');
    for(let i=0;i<23;i++)box(det,x,6.677,.31+i*.346,width-.16,.076,.083,oak);
    for(const k of [1.21,4.09,7.47])box(led,x,6.621,k,width-.69,.052,.118,'#fff2c9');
    box(body,x,6.82,D,width,.455,.198,ink);
    box(led,x,7.17,D+.109,width,.092,.034,aqua);
    box(led,x,6.827,D+.109,width,.052,.034,gold);
    for(const s of [-1,1]){
      const u=x+s*(W/2+(num===1?-.55:1));
      const [S,,U]=pos(u,0,6.1);
      blk(S-.44,S+.44,U-.44,U+.44);
      body.tube(S,0,U,.43,.57,ink,16);body.tube(S,.43,U,.308,4.14,pearl,16);
      for(let j=0;j<5;j++)det.tube(S,.59+j*.119,U,.327,.026,steel,14);
      for(const dx of [-1,1])body.beam(S,4.04,U,...pos(u+dx*1.39,6.77,6.1),.154,pearl,9);
      body.beam(S,4.04,U,...pos(u,6.77,3.5),.117,steel,9);
      led.tube(S,3.98,U,.341,.134,gold,16);
    }
  }

  for(let j=0;j<LP.length;j++){
    const A=LP[j],B=LP[(j+1)%LP.length],f=edge(A,B);
    if(f.L<.01)continue;
    const {grid,L,span,box}=f;
    function facade(a,b){
      if(b-a<.01)return;
      grid(a,b-a,.31,7.66,0,true);
      span(body,-.55,0,.94,.28,ink,(a+b)/2,b-a);
      span(det,.383,.127,.064,.064,steel,(a+b)/2,b-a);
      span(body,3.88,.08,.158,.31,steel,(a+b)/2,b-a);
      span(det,.995,.083,.082,.027,pearl,(a+b)/2,b-a);
      for(let k=a+2.62;k<b-1.83;k+=6.32){
        box(body,k,0,-.257,.37,7.994,.74,pearl);
        box(det,k,0,.163,.251,7.994,.169,steel);
        box(led,k,1.31,.261,.045,5.89,.027,gold);
      }
    }
    let n=-1;
    if(f.u<-.001) n=DOORS.findIndex(([a,b])=>a>B[0]&&b<A[0]&&Math.abs(tR((a+b)*.5)[0]-(A[1]+((a+b)*.5-A[0])*f.v/f.u))<.12);
    if(n===-1)facade(0,L);
    else{
      const [a,b]=DOORS[n],x=((a+b)*.5-A[0])/f.u,w=(a-b)/f.u;
      facade(0,x-w/2);facade(x+w/2,L);grid(x-w/2,w,5.58,2.42,0,true);gate(f,n,x,w);
    }
    span(body,7.824,.23,.471,.999,pearl);
    span(led,7.861,.759,.057,.046,'#ffe5b0');
    if(j<=3){
      // 低层通廊，门前雨棚向外接出，删除旧版悬空玻璃。
      span(body,7.47,1.64,.438,3.61,ice);
      body.panel([f.pos(0,7.46),f.pos(L,7.46),f.pos(L,7.46,3.4),f.pos(0,7.46,3.4)],'#9bb1bc');
      span(led,7.529,3.454,.067,.048,'#fdf1c6');
      for(let k=1.2;k<L-.6;k+=3.43){
        box(det,k,7.368,1.72,.079,.149,3.37,steel);
        box(led,k+.23,7.428,2.61,.274,.062,.269,'#fff6ce');
      }
    }
  }
  deck(LP,8.22,.179,pearl);
  // 高层沿临街的折线外挑，靠海一面退出台地。第一段正对北侧门，末段是南端的玻璃端头。
  const baseS=[-163,-128.23,-47.68,52.69,139.6];
  const edgeZ=s=>tR(s)[0];
  const front=baseS.map(s=>[s,edgeZ(s)-1.9]);
  const back=[-9.67,4.1,9.65,8.68,1.38];
  const rear=baseS.map((s,i)=>[s,back[i]]);
  const inset=front.map(([x,z])=>[x,z+3.1]),deckSea=rear.map(([x,z])=>[x,z-3.2]);
  const lower=[...inset.slice().reverse(),...rear];
  const upper=[...front.slice().reverse(),...deckSea];
  function envelope(outline,lo,hi,high){
    const levels=high?[21.9,25.9,29.9]:[12.16,16.05];
    for(let j=0;j<outline.length;j++){
      const A=outline[j],B=outline[(j+1)%outline.length],f=edge(A,B);
      const {L,grid,span,box}=f,land=j<4,seaSide=j>=5&&j<=8;
      const north=high&&(j===3||j===4);
      const h=hi-lo;
      grid(0,L,lo,h,0,false,2.014,seaSide&&high?1.35:0);
      span(body,lo,.017,.361,.43,ice);
      if(!high)span(body,8.813,.14,.78,.461,pearl);
      for(const y of levels){
        const z=seaSide&&high?(y-lo)/h*1.35:0;
        span(body,y,z+.084,.173,.288,pearl);
        span(det,y-.047,z+.162,.064,.219,steel);
      }
      for(let i=1.271;i<L;i+=8.12){
        if(!high)box(body,i,lo+.15,.064,.573,h-.18,.44,ice);
        if(!seaSide)box(det,i,lo+.439,.259,.081,h-.47,.26,pearl);
      }
      if(north||j===2&&high){
        // 北翼银白幕墙上内凹的观景长窗。
        const a=j===2?.21:.32,b=j===2?.83:.85;
        for(let i=0;i<23;i++){
          const y=lo+.22+i*.69;
          if(i>=5&&i<18){
            span(body,y,.373,.661,.77,pearl,L*a*.5,L*a);
            span(body,y,.373,.661,.77,pearl,L*(1+b)*.5,L*(1-b));
          }else span(body,y,.373,.661,.77,ice);
        }
        for(const k of [a,b])box(body,L*k,lo+3.68,.423,.331,8.996,.879,steel);
        span(led,lo+12.413,.756,.095,.052,gold,(a+b)*L/2,(b-a)*L);
        if(j===2||j===3)billboard(f,(a+b)*L/2,lo+3.97,(b-a)*L-.81,8.24);
      }
      if(land&&!high&&j!==3){
        const width=L*.84;
        for(let i=0;i<15;i++){
          const y=8.31+i*.622;
          if(i>=4&&i<11){
            for(const s of [-1,1])box(body,L*.5+s*(width*.5-1.39),y,1.663,2.81,.598,3.558,pearl);
          }else span(body,y,1.663,.598,3.558,ice,L/2,width);
        }
        span(led,15.139,3.46,.073,.04,'#ffde99',L/2,width-.27);
        span(det,10.736,1.82,.067,3.52,steel,L/2,width-.04);
        if(j===1){
          const cx=((DOORS[0][0]+DOORS[0][1])*.5-A[0])/f.u;
          box(body,cx,11.132,3.177,39.11,3.756,.389,navy);
          f.sign(cx,11.22,3.389,38.7,3.573,'厦 门 国 际 邮 轮 中 心',navy,ice,'XIAMEN INTERNATIONAL CRUISE TERMINAL');
          for(const side of [-1,1])box(led,cx+side*19.48,11.12,3.392,.18,3.8,.071,gold);
        }
      }
      if(seaSide){
        if(high&&j===6){
          box(body,L*.5,22.29,1.11,42.4,4.15,1.7,ink);
          f.sign(L*.5,22.35,1.978,42.25,3.97,'厦 门 国 际 邮 轮 中 心',ink,ice,'XIAMEN INTERNATIONAL CRUISE TERMINAL');
          box(led,L*.5,22.27,1.973,42.4,.11,.04,gold);
        }
        if(!high){
          span(body,13.33,.93,.61,2.62,pearl);
          span(led,13.39,2.263,.137,.07,gold);
        }
      }
      const tip=seaSide&&high?1.35:0;
      span(body,hi-.36,tip+.137,.513,.54,ice);
      span(led,hi-.365,tip+.448,.094,.087,high?aqua:gold);
      if(high){
        span(body,hi-.09,tip+.173,.43,1.02,pearl);
        if(seaSide){
          // 斜向挑出的玻璃上沿与屋顶的接缝。
          span(body,hi-.14,.733,.215,1.62,pearl);
          for(const d of [0,L]){
            const p=f.pos(d,lo),q=f.pos(d,hi),r=f.pos(d,hi,1.35);
            body.panel([p,q,r,r],steel);
          }
        }
      }
    }
  }
  envelope(lower,8.21,17.955,false);deck(lower,17.94,.155,pearl);deck(upper,18.17,.537,pearl);
  envelope(upper,18.166,34.03,true);deck(upper,34.17,.28,'#c9d5d8');
  function billboard(f,s,y,w,h){
    const canvas=document.createElement('canvas');canvas.width=1536;canvas.height=384;
    const c=canvas.getContext('2d'),sky=c.createLinearGradient(0,0,0,384);
    sky.addColorStop(0,'#16439a');sky.addColorStop(.72,'#42beda');sky.addColorStop(1,'#065780');
    c.fillStyle=sky;c.fillRect(0,0,1536,384);
    c.fillStyle='#ffe5a7';c.beginPath();c.arc(382,181,86,0,Math.PI*2);c.fill();
    for(let i=0;i<38;i++){const t=Math.abs(Math.sin(i*5.24))*83;c.fillStyle=i%2?'#639bc2':'#4993b2';c.fillRect(19*i,258-t,18,t);}
    for(let k=0;k<2;k++){
      const x=139+119*k,y=29+k*59;c.fillStyle='#06537f';
      c.beginPath();c.moveTo(x,258);c.lineTo(x,y);c.bezierCurveTo(x+72,y+25,x+76,y+40,x+82,258);c.fill();
      c.strokeStyle='#f2ffff';c.lineWidth=5;c.stroke();
      for(let n=y+48;n<259;n+=14){c.fillStyle='#64bad4';c.fillRect(x+9,n,49,5);}
    }
    for(let k=0;k<6;k++){c.fillStyle=k%2?'#1666a0':'#63d8e7';c.fillRect(0,258+k*22,1536,22);}
    c.fillStyle='#fff6e8';c.beginPath();c.moveTo(207,246);c.lineTo(692,224);c.lineTo(641,314);c.lineTo(252,314);c.fill();
    for(let k=0;k<6;k++){
      c.fillStyle='#eaf5ee';c.fillRect(249+21*k,224-17*k,369-29*k,21);
      c.fillStyle='#14567c';c.fillRect(254+21*k,228-17*k,337-29*k,9);
    }
    c.fillStyle='#fffef0';c.font='bold 100px Microsoft YaHei,sans-serif';c.fillText('从厦门，向海洋',767,167);
    c.font='bold 37px sans-serif';c.fillText('XIAMEN   ·   CRUISE   HOME PORT',783,231);
    const texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=4;
    const mat=new T.MeshBasicMaterial({map:texture,toneMapped:false});mat.userData.noToy=true;
    const banner=new T.Mesh(new T.PlaneGeometry(w,h),mat);banner.rotation.y=f.a;
    banner.position.set(...f.pos(s,y+h/2,.509));group.add(banner);
  }

  // 海侧的露台护栏与层间悬挑玻璃长廊
  for(let j=4;j<LP.length-1;j++){
    const f=edge(LP[j],LP[j+1]);
    if(f.L<1)continue;
    f.span(body,8.214,0,.24,.233,ice);
    f.span(body,9.439,0,.098,.119,steel);
    f.span(led,9.416,.081,.071,.028,gold);
    f.win(0,f.L,8.43,.99,0,true);
    const n=Math.ceil(f.L/2.37);
    for(let k=0;k<=n;k++)f.box(det,k*f.L/n,8.44,0,.079,1.01,.084,steel);
  }
  // 设备机房、冷却风扇、女儿墙与采光顶。远景关闭小构件，主要轮廓和夜间导光带保留。
  for(const x of [-105,-70,-35,1,36,71,106]){
    const z=edgeZ(x)+17;
    body.box(x,34.173,z,26,.78,8.2,pearl);
    for(let j=-3;j<=3;j++){
      const sx=x+3.5*j;
      det.box(sx,34.961,z,3.38,.057,7.87,'#679ead');
      for(const s of [-1,1])det.box(sx+s*1.63,34.98,z,.104,.062,7.92,ice);
      det.box(sx,35,z,3.38,.056,.088,ice);
    }
    const v=z+15;
    body.box(x,34.184,v,24.6,2.34,7.79,pearl);
    det.box(x,36.49,v,24.85,.173,8.03,ice);
    for(let j=-3;j<=3;j++){
      const u=x+j*3.33;
      for(const a of [-1,1]){
        det.box(u,34.53,v+a*3.934,3.14,1.68,.149,steel);
        for(let n=0;n<8;n++)det.box(u,34.57+n*.2,v+a*4.017,3.11,.062,.061,pearl);
      }
      det.tube(u,36.64,v,1.445,.371,steel,18);
      det.tube(u,37.014,v,1.271,.031,ink,18);
      for(let a=0;a<4;a++)det.box(u,37.066,v,2.47,.103,.23,steel,a*Math.PI/4);
      det.tube(u,37.163,v,.33,.073,pearl,10);
    }
  }
  // 靠海退台，植栽与遮阳架都固定在裙楼板面。避开北侧狭窄的斜角。
  for(const s of [-73,-47,-21,5,73,99]){
    const z=11.3;
    if(tR(s-8)[1]<z+10||tR(s+8)[1]<z+10)continue;
    body.box(s,8.226,z+2.55,15.32,.796,1.76,pearl);
    body.box(s,9.026,z+2.55,14.98,.121,1.48,'#81624e');
    for(let i=-6;i<=6;i++){
      det.oval(s+i,9.47,z+2.55,.86,.747+.236*Math.cos(i*9),.782,i%3?'#418374':'#84b672',7);
      if(i%3===0)det.oval(s+i,10.089,z+2.77,.533,.447,.492,'#db76a4',7);
    }
    for(const k of [-1,1])for(const h of [-1,1])body.box(s+k*6,8.224,z+7.01+h*2.2,.19,3.61,.193,ink);
    for(const k of [-1,1])body.box(s,11.76,z+7.01+k*2.2,13.88,.22,.19,steel);
    for(let i=-10;i<=10;i++)det.box(s+i*.65,11.86,z+7.01,.29,.25,5.54,oak);
  }
  for(let i=0;i<14;i++){
    const s=-62.08+i*5.7,z=tR(s)[1]-3.69;
    if(z<16)continue;
    body.tube(s,8.216,z,1.213,.79,'#a7b9bb',12);
    body.tube(s,8.947,z,1.278,.097,ice,12);
    body.tube(s,9.018,z,.149,2.411,'#95654a',8);
    for(let k=0;k<6;k++){
      const a=2.4*k;
      det.oval(s+Math.cos(a)*.702,11.278+k*.184,z+Math.sin(a)*.777,.897,1.205,.897,['#2d7660','#62ad68','#359761'][k%3],8);
    }
  }
  // 转角外挑的下方有贯通的支撑，真实遮挡与碰撞共享落点。
  for(const [s,z] of [[-160,-15.81],[-135,-8.9],[135,-8.63],[138,-43.23]]){
    body.tube(s,-.1,z,.83,17.97,pearl,16);body.tube(s,0,z,.917,.68,steel,16);
    for(const h of [7.38,17.15])led.tube(s,h,z,.89,.17,gold,16);
    blk(s-.87,s+.87,z-.87,z+.87);
  }
  windows.forEach(windowBatch);
  body.flush();det.flush();led.flush();
  const paint=body.root.children[0].material,detail=det.root.children[0].material;
  function light(n){
    night.value=n;
    paint.color.setRGB(1-n*.823,1-n*.761,1-n*.58);
    detail.color.copy(paint.color);
    led.root.children[0].material.color.setScalar(.75+.67*n);
  }
  light(ctx.U?.uNight?.value||0);ctx.onTod?.push(t=>light(t.night));
  const p=new T.Vector3();
  let last=-1;
  ctx.onFrame.push(dt=>{
    const cam=ctx.camera.position;
    const near=Math.hypot(cam.x-cx,cam.z-cz)<535;
    if(last!==near){last=near;det.root.visible=near;for(const gate of gates)for(const entry of gate.leaves)entry.leaf.visible=near;}
    if(!near)return;
    const player=ctx.__P;
    for(const gate of gates){
      const on=player&&Math.abs(player.y-g)<5&&Math.hypot(player.x-gate.wx,player.z-gate.wz)<gate.range;
      const v=Math.min(1,Math.max(0,gate.amount+(on?1:-1)*dt*2.56));
      if(v===gate.amount)continue;
      gate.amount=v;
      for(const {leaf,s,pos,x,w} of gate.leaves){
        p.set(...pos(x+s*(w*.25+(w*.25+.06)*v*(2-v)),2.014,-.15));
        leaf.position.copy(p);
      }
    }
  });
  return {group,gates};
}
