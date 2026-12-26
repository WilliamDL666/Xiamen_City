import {freePix} from './freepix.js?v=1012';
import {classicHarbour,neighbourhood,quietHours} from './harbour_lights.js?v=1012';
// 临街建筑近景。沿用建筑端点、地台高度、商铺标记和既有碰撞。
// 每种构件一批实例，整座岛共用一张小图集。行走时只移动实例，不重建模型。
function townAtlas(ctx) {
  const [canvas,g]=ctx.cv(1536,1536), W=384;
  const rect=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h)};
  const oval=(x,y,a,b,c,r=0)=>{g.fillStyle=c;g.beginPath();g.ellipse(x,y,a,b,r,0,2*Math.PI);g.fill()};
  function wash(x,y,w,h,a,b) {
    const gr=g.createLinearGradient(x,y,x,y+h);gr.addColorStop(0,a);gr.addColorStop(1,b);rect(x,y,w,h,gr);
  }
  let s=49;
  const rand=()=>((s=s*16807%2147483647)/2147483647);
  for(let i=0;i<16;i++){
    g.save();g.translate(i%4*W,Math.floor(i/4)*W);
    g.beginPath();g.rect(0,0,W,W);g.clip();
    const blue=i<2;
    if(i<8){
      // 玻璃后有百叶、书墙、盆景和灯罩。预留亮暗两组，随机错开列和楼层。
      wash(0,0,W,W,blue?'#052048':'#653340',blue?'#6193b4':'#ffc265');
      wash(31,53,324,268,blue?'#144873':'#d7783c',blue?'#8ecadc':'#fff2ab');
      if(i>=4||i%2) {
        const x=i%2?184:24;
        rect(x,82,173,212,blue?'#1f3c65':'#63342f');
        for(let j=0;j<4;j++){
          const y=133+49*j;
          for(let k=0;k<13;k++){
            const h=11+rand()*32;
            rect(x+6+k*12.5,y-h,10,h,blue?'#356486':['#d88b46','#fdf1be','#4d877f','#823931','#c34d29'][Math.floor(5*rand())]);
          }
          rect(x+2,y,171,6,blue?'#152648':'#e9a151');
        }
      }
      if(i<4){
        for(const sd of [-1,1]){
          const w=26+rand()*71;
          for(let k=0;k<w;k+=6)rect(sd<0?k:377-k,5,7,320,blue?(k%4?'#9cb5d3a1':'#647995b3'):(k%4?'#fff0bde0':'#dbad86eb'));
        }
      }
      for(let k=0;k<(i<4?1:3);k++){
        const x=i<4?125+rand()*148:63+122*k,y=60+rand()*55;
        rect(x-2,0,4,y,'#361f2d');oval(x,y,23,17,blue?'#334060':'#713234');
        oval(x,y+10,23,8,blue?'#8096b7':'#fffbd5');
        if(!blue){const a=g.createRadialGradient(x,y,3,x,y,74);a.addColorStop(0,'#fff5bbcc');a.addColorStop(1,'#ffe08300');rect(x-74,y-74,148,148,a)}
      }
      const x=i%2?97:287;
      rect(19,286,343,72,blue?'#233d61':'#8b5037');rect(16,283,348,10,blue?'#96bcd0':'#ffe8a1');
      for(let k=0;k<15;k++)oval(x+rand()*62-31,241-rand()*48,9,32,blue?'#12415c':k%3?'#25634c':'#548345',rand()*3);
      rect(x-26,244,52,40,blue?'#436182':'#dc9d65');
      if(i>3){
        for(let j=0;j<8;j++){
          let a=25+41*j;rect(a,271,19,11,'#fff2cb');oval(a+10,270,9,4,'#ffdb85');
        }
        rect(15,323,350,8,'#572e33');rect(0,354,384,30,'#352032');
      }
      if(i<4&&!classicHarbour){
        // 玻璃保留室内的暗部，外侧加细窗梃、半垂竹帘与二层浅色天空反光。
        wash(0,0,W,173,blue?'#c4e4eb93':'#d7effa82','#abcede08');
        for(const a of (i%2?[103,281]:[162])){
          rect(a,0,9,362,'#293d46ce');rect(a+1,0,3,362,'#e6dbbdaf');
        }
        if(i===0||i===3){
          for(let a=3;a<88;a+=10){rect(10,a,364,5,'#ebdfc5a0');rect(10,a+5,364,2,'#453c3754');}
          rect(13,89,354,5,'#635951ab');
        }
        rect(0,332,384,22,'#3d393653');rect(0,355,384,4,'#f8e8bc8c');
        const sky=g.createLinearGradient(34,159,289,39);
        sky.addColorStop(0,'#b4e0f504');sky.addColorStop(.71,'#e6f9f750');sky.addColorStop(.76,'#dafff72a');sky.addColorStop(1,'#b5d6e712');rect(0,0,384,355,sky);
      }
      g.fillStyle=blue?'#cbefff34':'#e3f5ff24';
      g.beginPath();g.moveTo(0,210);g.lineTo(354,0);g.lineTo(383,39);g.lineTo(0,307);g.fill();
    } else if(i<12){
      for(let line=0;line<3;line++){
      g.save();g.translate(0,line*128);g.scale(1,1/3);
      const index=i-8+line*4;
      const sign=['南 音 茶 社','时 光 书 局','海 岸 咖 啡','闽 南 糕 饼','鹭 岛 花 房','林 家 面 线','海 风 照 相 馆','鼓 浪 琴 行','古 早 味','岛 上 甜 汤','海 湾 旅 舍','花 砖 小 铺'][index];
      rect(0,0,384,384,['#135b57','#743b35','#183952','#923a2a','#963960','#6f4523','#215b75','#224146','#a14e37','#853e49','#345282','#207169'][index]);
      g.strokeStyle='#f3cb86';g.lineWidth=5;g.strokeRect(15,30,354,324);
      g.fillStyle='#fff2c8';g.font='bold 53px Microsoft YaHei, sans-serif';g.textAlign='center';g.textBaseline='middle';
      g.save();g.scale(1,3.6);g.fillText(sign,192,53,333);g.restore();g.restore();
      }
    } else if(i===12) {
      rect(0,0,W,W,'#ffffff');
    } else if(i===13) {
      wash(0,0,W,W,'#bbecff','#3777a4');
      for(let x=0;x<384;x+=96)rect(x,0,4,W,'#e7ffff');
      rect(0,22,W,12,'#e5fbff');
    } else if(i===14) {
      // 窗式空调冷凝器的扇格。
      rect(0,0,W,W,'#eee9dd');oval(150,191,121,159,'#25385a');
      for(let y=31;y<352;y+=14)rect(24,y,250,6,'#889599');
      for(let x=300;x<361;x+=8)rect(x,31,4,319,'#9aa5ae');
    } else {
      // 三角梅沿花箱向两端垂落。三枚苞片围住一粒小白花，保留枝叶间的透空。
      const sprigs=[];
      for(let j=0;j<23;j++){
        const x=24+j*15.1;
        const dy=36+Math.pow(Math.abs(x-196)/185,2)*149+Math.sin(x*.083)*34;
        g.beginPath();g.moveTo(x,198);
        for(let k=0;k<8;k++){
          const u=x+Math.sin(k*.82+j)*11,v=200+(dy-125)*k/7+rand()*22;
          g.lineTo(u,v);sprigs.push([u,v,k]);
        }
        g.strokeStyle='#45652f';g.lineWidth=4;g.stroke();
      }
      for(const [x,y,k] of sprigs){
        for(const d of [-1,1]){
          oval(x+d*7,y,7,18,['#104b43','#20704a','#439847','#799e3f'][k%4],d*.72);
          oval(x+d*8,y-4,1.6,12,'#b7d66c94',d*.72);
        }
      }
      const pink=['#bc0e54','#f01968','#ff6089','#ff98ab'];
      for(const [x,y,k] of sprigs){
        if(k<3 || rand()<.27)continue;
        const a=rand()*6.28,j=rand()<.53?0:1;
        for(let i=0;i<3;i++){
          const r=a+i*2.094;
          oval(x+6*Math.cos(r),y-16+12*Math.sin(r),10.5,10,pink[i+j],r);
        }
        oval(x,y-16,3,4.9,'#ffeed4');
      }
    }
    g.restore();
  }
  const tex=ctx.ctex(canvas,false);tex.anisotropy=4;return freePix(tex,'街道细节');
}

function kit(T,type) {
  const xyz=[],uv=[],color=[],dark=[],ix=[],tags=[];
  const quartz=['#fff1d5','#b5afbf'],cream=['#ffe7be','#e8b488'],shadow=['#adabaf','#53597c'],
    metal=['#1d425d','#162c48'],gold=['#c88d4e','#f6b153'],light=['#ffecb3','#fff3b8'],
    blue=['#598ec5','#2a5e90'],brick=['#ab533b','#844553'],stone=['#e6cea8','#be997e'],
    room=['#bad4ea','#fffafa'],shop=['#f8e6ca','#ffffff'],leaf=['#ffffff','#e897c7'];
  // 顶点的 tag 存放不同部件的图块编号，避免每个窗户独立材质。
  const swatches=new Map();
  function tint(a){if(!swatches.has(a))swatches.set(a,new T.Color(a).toArray());return swatches.get(a)}
  function quad(a,b,c,d,swatch,tag=12){
    const j=xyz.length/3;
    for(const pt of [a,b,c,d]){
      xyz.push(...pt);color.push(...tint(swatch[0]));dark.push(...tint(swatch[1]));tags.push(tag);
    }
    uv.push(.022,.022,.978,.022,.978,.978,.022,.978);ix.push(j,j+1,j+2,j,j+2,j+3);
  }
  function front(l,r,y,t,z,c,id){quad([l,y,z],[r,y,z],[r,t,z],[l,t,z],c,id)}
  function box(l,r,y,t,z,c,back=.03){
    front(l,r,y,t,z,c);
    quad([l,t,back],[l,t,z],[r,t,z],[r,t,back],quartz);
    quad([l,y,z],[l,y,back],[r,y,back],[r,y,z],shadow);
    for(const x of [l,r])quad([x,y,z],[x,t,z],[x,t,back],[x,y,back],shadow);
  }
  function planter(x,y,z) {
    box(x-.61,x+.61,y,y+.23,z,cream,z-.25);
    front(x-.61,x+.61,y+.056,y+.08,z+.007,brick);
    front(x-.64,x+.64,y+.174,y+.243,z+.019,gold);
    front(x-.765,x+.765,y-.08,y+.79,z+.05,leaf,15);
    // 与正面错开的花枝，侧看仍能见到叶片。
    quad([x-.62,y+.15,z-.17],[x+.62,y+.15,z-.17],
         [x+.74,y+.82,z+.127],[x-.74,y+.82,z+.127],leaf,15);
  }
  const old=type==='arc',office=type==='office';
  if(type==='store'||type==='entry'){
    front(-2,2,0,3.5,.038,stone);
    front(-1.85,1.85,.22,2.67,.086,shop,4);
    box(-2,-1.81,0,3.46,.32,quartz);box(1.81,2,0,3.46,.32,quartz);
    for(const x of [-.65,.65])box(x-.038,x+.038,.18,2.69,.128,metal,.079);
    front(-1.84,1.84,.08,.25,.17,metal);front(-1.9,1.9,2.24,2.32,.155,metal);
    box(-2,2,3.2,3.5,.39,quartz);
    if(type==='entry') {
      box(-2,2,2.64,3.27,.34,metal);
      front(-2,2,2.72,2.78,.36,gold);
      box(-1.23,1.23,.02,2.32,.26,metal);
      front(-1.13,1.13,.095,2.23,.272,room,0);
      for(const x of [-.112,.112])box(x-.036,x+.036,.83,1.55,.36,gold,.26);
    } else front(-1.83,1.83,2.65,3.28,.44,shop,8);
    for(let i=0;i<12;i++){
      const x=i/3-2,r=(i+1)/3-2,col=type==='entry'?metal:i%2?quartz:metal;
      quad([x,2.57,.33],[r,2.57,.33],[r,2.25,1.14],[x,2.25,1.14],col);
      front(x,r,2.12,2.25,1.14,col);
    }
    for(const x of [-1.85,1.85]){
      box(x-.067,x+.067,1.47,1.99,.49,light,.35);
      front(x-.096,x+.096,1.97,2.04,.505,gold);
    }
    // 吊杆与廊下灯带。窄金线镶在挑檐前口。
    front(-2,2,2.112,2.138,1.15,gold);
    for(const x of [-1.7,1.7]){
      quad([x-.025,2.234,1.11],[x+.025,2.234,1.11],[x+.025,2.93,.32],[x-.025,2.93,.32],metal);
      quad([x-.24,2.334,.83],[x+.24,2.334,.83],[x+.24,2.29,.99],[x-.24,2.29,.99],light);
    }
    planter(-1.17,.12,.37);
  } else if(type==='bay'){
    // 海景公寓三面飘窗。两侧玻璃、转角竖梃及底板构造实际窗体深度。
    front(-2,2,0,3.5,.039,stone);
    box(-2,2,3.26,3.5,.34,quartz);
    const edges=[[-1.68,.021],[-1.22,.709],[1.22,.709],[1.68,.021]];
    for(let j=0;j<3;j++){
      const [a,z]=edges[j],[b,w]=edges[j+1];
      const pane=(y,h,c,tag)=>quad([a,y,z],[b,y,w],[b,h,w],[a,h,z],c,tag);
      pane(.36,.57,quartz);pane(.57,.68,metal);pane(.68,2.87,room,0);pane(2.87,3.08,cream);
      box(a-.039,a+.039,.58,2.9,z+.047,metal,.016);
      if(j===1){
        for(const h of [.36,3.08])quad([-1.68,h,.021],[1.68,h,.021],[b,h,w],[a,h,z],h<1?shadow:quartz);
        front(a,b,.665,.708,.72,gold);front(a,b,2.44,2.51,.727,metal);
        box(-.042,.042,.69,2.88,.78,metal,.69);
      }
    }
    box(1.65,1.71,.58,2.88,.071,metal);
    for(const x of [-1.93,1.76])box(x,x+.17,.0,3.31,.182,shadow);
  } else if(type==='loggia'){
    // 挑廊两翼、砖屏风、栏杆投影，避免所有住宅一律贴通高蓝色落地窗。
    front(-2,2,0,3.5,.041,shadow);
    front(-1.76,1.76,.16,2.91,.077,metal);
    front(-1.66,1.66,.18,2.81,.094,room,0);
    for(const x of [-.744,.688])front(x,x+.069,.18,2.83,.124,metal);
    box(-2,2,0,.213,1.018,quartz);
    box(-2,-1.79,.17,3.5,.984,brick);
    box(1.81,2,.17,3.5,.303,cream);
    box(-1.78,2,3.26,3.5,.85,quartz);
    box(-1.8,1.94,.17,.65,.96,stone,.83);
    for(let i=0;i<15;i++){
      const x=i*.249-1.75;
      front(x-.023,x+.022,.63,1.18,.953,metal);
    }
    front(-1.81,1.94,1.12,1.209,.986,metal);
    for(let i=0;i<5;i++){
      const x=1.024+i*.186;
      front(x,x+.105,.68,3.31,.849,brick);
    }
    planter(-.783,.74,.997);
  } else if(type==='far'){
    front(-2,2,0,3.5,.04,quartz);
    front(-1.65,1.65,.39,3,.074,room,0);
    front(-.05,.05,.38,3.1,.091,metal);front(-2,2,3.3,3.47,.12,cream);
  } else {
    const balcony=type==='curve'||type==='rail';
    front(-2,2,0,3.5,.042,office?metal:old?stone:quartz);
    const z=office?.106:.116,w=office?1.94:old?1.22:1.64;
    front(-w,w,.28,3.18,z,metal);
    front(-w+.071,w-.071,.37,3.09,z+.02,office?blue:room,0);
    if(old){
      for(const x of [-1.71,1.28]){box(x,x+.39,.46,2.94,.23,metal);
        for(let j=0;j<9;j++)front(x+.04,x+.35,.61+.25*j,.67+.25*j,.25,blue);}
      // 闽南骑楼的拱券、扇窗和一对叠线柱头。
      for(const x of [-1.5,1.5]){
        box(x-.195,x+.195,2.34,2.44,.296,cream,.18);
        front(x-.19,x+.19,2.378,2.41,.304,gold);
      }
      for(let k=1;k<6;k++){
        const a=k*Math.PI/6;
        quad([-.011,2.44,.227],[.011,2.44,.227],
          [Math.cos(a)*1.16+.018,2.46+Math.sin(a)*.78,.227],
          [Math.cos(a)*1.16-.018,2.46+Math.sin(a)*.78,.227],gold);
      }
      for(let k=0;k<10;k++){
        const p=(j,r)=>[Math.cos(j*.314159)*r,2.46+Math.sin(j*.314159)*r*.665,.249];
        quad(p(k,1.16),p(k+1,1.16),p(k+1,1.34),p(k,1.34),cream);
      }
    }
    box(-.037,.037,.27,3.16,z+.09,metal,.11);
    front(-w,w,2.57,2.645,z+.10,metal);
    box(-2,-1.855,0,3.5,.215,office?blue:cream);
    box(-2,2,3.26,3.5,.335,old?brick:office?blue:quartz);
    front(-2,2,3.247,3.28,.342,office?blue:gold);
    if(balcony){
      const seg=type==='curve'?4:1;
      const P=(i,y,d=0)=>{let u=i/seg*2-1;return [u*1.87,y,(seg>1?.57+.55*(1-u*u):.97)+d]};
      for(let i=0;i<seg;i++){
        const line=(a,b,c,tag)=>quad(P(i,a),P(i+1,a),P(i+1,b),P(i,b),c,tag);
        const slab=y=>quad(P(i,y),P(i+1,y),[P(i+1,y)[0],y,.03],[P(i,y)[0],y,.03],y?stone:shadow);
        slab(0);slab(.19);line(.01,.18,cream);line(.18,1.02,blue,13);
        line(1.02,1.09,metal);line(0,.045,light);
      }
      for(const i of [0,seg])quad(P(i,0),P(i,1.07),[P(i,0)[0],1.07,.1],[P(i,0)[0],0,.1],blue,13);
      if(type==='curve')planter(.48,.43,1.18);
    }else if(!office){
      box(-1.47,1.47,.24,.39,.41,cream);
      if(old)planter(0,.36,.5);
      else {box(.93,1.91,.29,.94,.442,shadow);front(.94,1.9,.31,.92,.448,quartz,14);}
    }
  }
  const geo=new T.BufferGeometry();
  for(const [key,a,size] of [['position',xyz,3],['uv',uv,2],['color',color,3],['nightColor',dark,3],['tag',tags,1]])geo.setAttribute(key,new T.Float32BufferAttribute(a,size));
  geo.setIndex(ix);return geo;
}

// 预分配各组上限，随街区回收。背向相机的墙沿用已有远景网格。
export function streetDetail(ctx) {
  if(new URLSearchParams(location.search).has('oldstreets'))return;
  const T=ctx.THREE,street={stats:{}},rain={value:0},slots={};
  const map=townAtlas(ctx);
  const material=new T.MeshBasicMaterial({map,vertexColors:true,side:T.DoubleSide,alphaTest:.41,toneMapped:false});
  material.userData.noToy=true;
  material.customProgramCacheKey=()=> 'street-facade-2';
  material.onBeforeCompile=s=>{
    s.uniforms.streetTime=ctx.U.uNight;s.uniforms.rainLevel=rain;s.uniforms.streetLate=quietHours;
    s.vertexShader='attribute vec4 lot;attribute vec3 nightColor;attribute float tag;uniform float streetTime,rainLevel,streetLate;\n'+s.vertexShader
      .replace('#include <color_vertex>',`
        float seed=lot.z;
        float row=lot.x;
        float k=floor(seed*3.99);
        if(tag>=4. && tag<12.)k=mod(lot.y,4.);
        float area=lot.w;
        if(area>=0.&&tag==0.&&streetTime>.89){
          float lit=step(seed,.27+row*.318-streetLate*.214);
          k=2.*lit+step(.5,fract(seed*33.45));
        }
        float tile=tag<12.?tag+k:tag;
        vec3 hue=mix(vec3(.89,.947,1.),vec3(1.,.885,.741),row);
        float lamp=max(streetTime,.49*rainLevel);
        vec3 shade=mix(color*hue*(1.-rainLevel*.32),nightColor,lamp);
        if(tag==0.||tag==4.)shade*=mix(vec3(.52,.722,.96),vec3(1.),max(lamp,tag*.17));
        if(tag==12.&&color.r>.77)shade*=mix(vec3(.67,.743,.90),vec3(1.,.91,.84),smoothstep(.06,.69,row));
        if(tag==12.&&color.b>color.r&&position.y>2.1)shade*=mix(vec3(1.25,.81,.53),vec3(.71,1.29,1.15),row);
        if(tag==0.&&k<1.5)shade*=mix(vec3(1.),vec3(.31,.44,.65),lamp);
        if(tag==8.)shade*=vec3(1.36,1.15,1.02);
        if(tag==12.&&color.r>.68)shade*=mix(.91,1.09,seed);
        if(tag==12.&&color.r>.67)shade*=row<.18?vec3(.85,.98,1.12):row>.81?vec3(1.12,.72,.54):vec3(1.);
        if(tag==13.)shade*=row<.25?vec3(.65,1.28,.96):row>.69?vec3(1.65,1.11,.72):vec3(1.);
        if(tag==12.&&color.r<.04&&position.z>.29)shade*=row<.33?vec3(2.,1.74,.99):row>.65?vec3(8.5,.71,.61):vec3(1.);
        // 阴台下沿压暗，暖光留在窗内。使用立面自身朝向，远近转向不改变配色。
        float facing=clamp(.57*instanceMatrix[2].x-.42*instanceMatrix[2].z,-.78,.78);
        if(tag==12.||tag==13.){
          float shadeBand=mix(.82,1.,smoothstep(.11,1.15,position.y));
          shade*=shadeBand*mix(1.+.14*facing,1.,lamp);
          if(position.z>.5&&position.y>1.)shade+=vec3(.066,.042,.018)*(1.-lamp);
        }
        if(tag==0.||tag==4.){
          shade*=mix(vec3(1.02,1.03,1.06),vec3(1.,.945,.875),lamp);
          shade+=vec3(.022,.059,.105)*smoothstep(.48,3.1,position.y)*(1.-streetTime);
        }
        if(area>=0.){
          if(tag==0.){
            float depth=fract(seed*36.711);
            vec3 sky=mix(vec3(.951,1.101,1.014),vec3(1.081,1.029,.945),depth);
            shade=mix(shade,shade*sky+vec3(.051,.081,.069),1.-lamp);
          }
          if(tag==0.&&k>1.5){
            float cool=step(.63,fract(seed*17.))*(area==1.||area==2.?.3:1.);
            shade*=mix(vec3(1.),mix(vec3(1.05,.874,.679),vec3(.54,.87,1.51),cool),lamp);
          }
          if(tag==12.&&color.r>.21){
            vec3 wall=area==1.||area==2.?vec3(1.17,.799,.64):
              (area==5.||area==6.?vec3(.794,.987,1.04):vec3(1.));
            shade*=mix(wall,vec3(1.),.27);
            shade*=mix(vec3(1.),mix(vec3(.635,.667,.873),vec3(.92,.709,.549),row),lamp);
          }
          if(tag==8.||tag==4.){
            vec3 tint=area==4.?mix(vec3(1.16,.657,.89),vec3(.68,1.12,1.27),step(.48,row)):
              (area==5.||area==6.?vec3(.806,1.069,1.23):vec3(1.064,.893,.757));
            shade*=mix(vec3(1.),tint,lamp);
          }
        }
        // 花枝冷暖随街段变化。廊下暖光只照亮窗内和遮棚下沿。
        if(tag==15.){
          vec3 petals=row<.22?vec3(1.23,.94,.51):row>.76?vec3(.86,.94,1.33):vec3(1.);
          shade*=petals*mix(1.25,.59,streetTime);
        }
        if(tag==4.){
          float spill=smoothstep(.65,2.3,position.y);
          shade+=vec3(.46,.23,.101)*lamp*spill;
          shade*=1.+.14*rainLevel;
        }
        if(tag==12.&&position.z>.8&&position.y>2.1&&position.y<2.35)
          shade+=vec3(.26,.127,.044)*lamp;
        vColor=vec3(shade);
        vec2 cell=uv;
        if(tag==8.)cell.y=(2.-floor(lot.y*.25)+cell.y)/3.;
        vMapUv=(vec2(mod(tile,4.),3.-floor(tile*.25))+cell)*.25;
      `);
  };
  const m=new T.Matrix4(),candidates=[];
  let quality=0;
  let x0=Infinity,z0=Infinity,y0=Infinity,revision=1,old=0;
  const groups={entry:155,store:240,arc:310,curve:360,rail:470,office:790,flat:650,far:1550};
  // 把一部分普通窗组替换为凸窗和挑廊，保持总实例数上限。
  if(!classicHarbour)Object.assign(groups,{bay:211,loggia:194,flat:425,rail:365,curve:285});
  for(const [kind,count] of Object.entries(groups)){
    const mesh=new T.InstancedMesh(kit(T,kind),material,count);
    mesh.geometry.setAttribute('lot',new T.InstancedBufferAttribute(new Float32Array(count*4),4).setUsage(T.DynamicDrawUsage));
    mesh.name='临街构件 · '+kind;mesh.count=0;mesh.visible=false;
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);mesh.frustumCulled=false;
    mesh.userData.noFarCull=true;
    slots[kind]=mesh;ctx.scene.add(mesh);
  }
  street.changed=()=>revision++;
  // 分块本身负责销毁记录。仅收录当前实际绘制的楼，不另做一份地块列表。
  street.record=(faces,p,g,h,style,shops,seed)=>{
    if(!faces||h<5.6||style==='xmu'||style==='temple')return false;
    const n=p.length,zone=classicHarbour?-1:neighbourhood(p[0][0],p[0][1]);
    let area=0;
    for(let i=0;i<n;i++){
      const [x,z]=p[i],[a,b]=p[(i+1)%n];area+=x*b-a*z;
    }
    let count=0;
    for(let i=0;i<n;i++){
      const [x,z]=p[i],[a,b]=p[(i+1)%n],len=Math.hypot(a-x,b-z);
      if(len<3.2)continue;
      const k=(area>0?1:-1)/len;
      faces.push({x:(x+a)/2,z:(z+b)/2,nx:(b-z)*k,nz:(x-a)*k,
        len,g,h,style,zone,retail:shops.has(i)&&h>6.5,seed:Math.round(seed*997)});
      count++;
    }
    return count>0;
  };
  let palette,sign,hash,areaCode;
  function put(kind,x,y,z,nx,nz,w,h) {
    if((kind==='bay'||kind==='loggia')&&slots[kind].count>=groups[kind])kind='flat';
    const batch=slots[kind];if(batch.count>=groups[kind])return;
    m.set(nz*w/4,0,nx,x, 0,h/3.5,0,y, -nx*w/4,0,nz,z, 0,0,0,1);
    hash=Math.imul(hash,1664525)+1013904223|0;
    batch.geometry.attributes.lot.setXYZW(batch.count,palette,sign,(hash>>>0)/4294967296,areaCode);
    batch.setMatrixAt(batch.count++,m);
  }
  street.update=(pos,chunks,force)=>{
    rain.value=ctx.weather?.rain||0;
    const {x,z,y}=pos;
    // 沿用引擎检测到持续低帧时的降档。先收远处细节，近身门面和阳台仍然保留。
    const pr=ctx.fx?.autoRes?.pr??1, tier=pr<=.65?2:pr<.84?1:0;
    if(!force&&old===revision&&quality===tier&&(x0-x)**2+(z0-z)**2+(y0-y)**2<7)return;
    quality=tier;
    const reach=tier===2?66:tier===1?90:122, facade=tier===2?39:tier===1?53:76;
    const radius=reach*reach;
    x0=x;z0=z;y0=y;old=revision;
    candidates.length=0;
    for(const c of chunks) {
      if(!c.streetFaces||Math.abs(c.cx-x)>ctx.W.chunk+176||Math.abs(c.cz-z)>ctx.W.chunk+176)continue;
      for(const f of c.streetFaces){
        const dx=x-f.x,dz=z-f.z,perp=dx*f.nx+dz*f.nz;
        if(perp<-.8||perp>reach+4)continue;
        const along=Math.max(0,Math.abs(dx*f.nz-dz*f.nx)-f.len*.5);
        const d=perp*perp+along*along+Math.max(0,y-f.g-f.h)**2;
        if(d<(reach+4)**2){f.d=d;candidates.push(f);}
      }
    }
    candidates.sort((a,b)=>a.d-b.d);
    for(const b of Object.values(slots))b.count=0;
    for(const f of candidates) {
      const {nx,nz,len,g,h,style,seed,retail}=f;
      // 同一栋楼沿用同一套外墙颜色，店名按铺面排，每层的灯光与窗饰固定。
      palette=(seed%31)/30;areaCode=f.zone;
      const cols=Math.max(1,Math.round(len/(style==='office'?5.1:4.45))),w=len/cols;
      const base=retail?Math.min(4.48,h*.56):0;
      const rows=Math.max(1,Math.round((h-base)/3.37)),dy=(h-base)/rows;
      for(let j=0;j<cols;j++){
        const t=w*(j+.5)-len*.5,X=f.x+nz*t,Z=f.z-nx*t,d2=(x-X)**2+(z-Z)**2;
        if(d2>radius)continue;
        sign=(seed+5*j)%12;
        hash=Math.imul(73*seed+19*j+1,0x7feb352d);
        if(retail&&d2<120**2)put((j+seed)%3===1?'entry':'store',X,g,Z,nx,nz,w,base);
        for(let i=0;i<rows;i++){
          const Y=g+base+i*dy,D=d2+(y-Y)**2;
          if(D>radius){if(Y>y)break;continue;}
          if(!classicHarbour)hash=Math.imul(73*seed+19*j+167*i+1,0x7feb352d);
          let type='flat';
          if(D>facade*facade)type='far';
          else if(style==='office')type='office';
          else if(style==='old'||style==='villa')type='arc';
          else if(!i&&!retail)type='flat';
          else if(!classicHarbour&&seed%5===0&&(j%3!==1||i%4===0))type='bay';
          else if(!classicHarbour&&seed%5===1&&(j%2===0||i%5===1))type='loggia';
          else if(!classicHarbour&&seed%5===2&&cols>2&&(j===0||j===cols-1))type='bay';
          else if(!classicHarbour&&seed%5===3&&i%3===0)type='loggia';
          else if((j+seed)%(seed%3===0?2:4)===0||(seed%3===1&&i%4===1))
            type=D<52**2&&(seed%3===0||j%2===0)?'curve':'rail';
          put(type,X,Y,Z,nx,nz,w,dy);
        }
      }
    }
    for(const [name,b] of Object.entries(slots)){
      street.stats[name]=b.count;b.visible=b.count>0;
      if(b.count){
        const a=b.geometry.attributes.lot;
        a.clearUpdateRanges();a.addUpdateRange(0,b.count*4);a.needsUpdate=true;
        b.instanceMatrix.clearUpdateRanges();b.instanceMatrix.addUpdateRange(0,b.count*16);b.instanceMatrix.needsUpdate=true;}
    }
  };
  return ctx.streetDetail=street;
}
