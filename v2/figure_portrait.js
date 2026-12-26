import {trimFigures} from './figure_atelier.js?v=1012';
// 搪胶头像。把肤色渐变、眼睛反光和发束的颜色烘入顶点，无独立透明贴片。
import {faceProfile} from './figure_profiles.js?v=1012';
export const collectible = !/[?&](figure803|figure812)\b/.test(globalThis.location?.search || '');
const { sin, cos, PI, exp, sqrt, abs } = Math;
export function portrait(T, head, L, skin, hair, cy, fw, add, oval, tube, tint, eyeBand = () => {},lipBand = () => {}) {
  const ink = '#30212a',
    lip = '#963c36',
    black = '#231821',
    blush = new T.Color('#ff7d75');
  const profile=faceProfile(L.face),{spacing,width}=profile,height=profile.height+.02*(L.chin||0);
  function radii(v){
    const r=profile.radii(v),q=Math.max(0,-sin(v));
    r[0]*=1+(.15*(L.jaw||0)-.046)*q*q;return r;
  }
  fw=width;
  const isle=L.face==='isle';
  const role=['isle','worker','leader','dancer','gallery'].includes(L.jewel)?L.jewel:null;
  const artist=role==='gallery',worker=role==='worker',man=role&&!isle&&!artist;
  function nose(x,y){

    const tip=exp(-((x/(man?.024:.019))**2+((y+.077)/.017)**2));
    const bridge=exp(-((x/.016)**2+((y+.044)/.053)**2));
    const brow=exp(-(((abs(x)-.066)/.051)**2+((y-.022)/.018)**2));
    return (man?.016:.009)*tip+(man?.011:.0035)*bridge+(man?.005:.002)*brow;
  }
  const lobes = (x, y) => exp(-((abs(x) - .111*width) ** 2 / 0.0018 + (y + 0.077) ** 2 / 0.00032));
  function front(x, y) {
    const [rx, rz, offset] = radii(Math.asin(T.MathUtils.clamp(y / (y<0?height:.197), -1, 1)));
    return offset + nose(x,y) + rz * sqrt(Math.max(0.01, 1 - (x / rx) ** 2));
  }
  // 纬线在脸颊加密，鼻尖和眉弓保留柔和过渡。
  const geo = new T.BufferGeometry(),
    xyz = [],
    rgb = [],
    idx = [],
    N = role?64:44,
    rows = role?36:28;
  const warmth=new T.Color('#ffb47d'),flush=new T.Color('#ff7161'),noseTone=new T.Color('#cd7857');
  const color = new T.Color(), whiskers=new T.Color(hair);
  for (let i = 0; i <= rows; i++) {
    const r = i / rows - 0.5,
      v = PI * (0.68 * r + 1.28 * r * r * r),
      y = (v<0?height:.197) * sin(v),
      [rx, rz, off] = radii(v);
    for (let j = 0; j < N; j++) {
      const u = (j / N) * PI * 2,
        x = rx * sin(u),
        z = off + rz * cos(u)+(cos(u)>0?nose(x,y):0);
      xyz.push(x, cy + y, z);
      const cheek = cos(u) > 0 ? lobes(x, y) : 0;
      color.copy(skin).multiplyScalar(0.938 + 0.063 * cos(u) + 0.041 * sin(v));
      if(role&&cos(u)>0){
        const pink=exp(-(((abs(x)-.115)/.052)**2+((y+.094)/.033)**2));
        color.lerp(warmth,worker?.04:.14).lerp(flush,(man?.23:artist?.42:.53)*pink);
        if (abs(x)<.039&&y<0){
          const wings=exp(-(((abs(x)-.019)/.012)**2+((y+.081)/.019)**2));
          color.lerp(noseTone,wings*(man?.23:.094));
        }
      }else if(cos(u)>0){
        const soft=exp(-(((abs(x)-.103)/.052)**2+((y+.075)/.034)**2));
        color.lerp(blush,L.blush?.35*soft+.36*cheek:0);
        color.lerp(noseTone,.17*exp(-((x/.019)**2+((y+.077)/.016)**2)));
      }
      if(trimFigures&&cos(u)>0){
        const light=exp(-((x/.081)**2+((y+.036)/.106)**2));
        const eyelid=exp(-(((abs(x)-.077)/.039)**2+((y-.008)/.024)**2));
        const tip=exp(-((x/.016)**2+((y+.066)/.013)**2));
        const shadow=exp(-((x/.016)**2+((y+.078)/.006)**2));
        color.multiplyScalar(1+.087*light-.17*eyelid-.13*shadow);
        color.r+=.068*tip;color.g+=.032*tip;
        color.b+=.014*light;
      }
      if(L.stubble&&z>-.035){
        const boundary=.145-.123*Math.pow(Math.min(1,Math.abs(x)/.19),3)+.011*Math.cos(27*x);
        const beard=T.MathUtils.smoothstep(-y-boundary,-.013,.015);
        color.lerp(whiskers,beard*(.5+.21*Math.abs(x)/.2));
      }
      if (z > 0)
        color.multiplyScalar(1 - 0.085 * exp(-((abs(x) - 0.073) ** 2 / 0.00077 + (y + 0.024) ** 2 / 0.00081)));
      rgb.push(color.r, color.g, color.b);
      const a = i * N + j,
        b = i * N + ((j + 1) % N);
      if (i < rows) idx.push(a, b, a + N, b, b + N, a + N);
    }
  }
  geo.setAttribute('position', new T.Float32BufferAttribute(xyz, 3));
  geo.setAttribute('color', new T.Float32BufferAttribute(rgb, 3));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  add(geo, skin, head);
  // 弧形笔触两端收尖，顺着脸部曲率贴合。眼角、眉峰分别使用独立斜率。
  const line = (c, path, r) => {
    const pts = path.map(([x, y, z = 0]) => new T.Vector3(x, cy + y, front(x, y) + 0.0026 + z));
    const arc = new T.CatmullRomCurve3(pts),
      g = new T.TubeGeometry(arc, 10, r, 6, false),
      p = g.attributes.position;
    for (let i = 0; i <= 10; i++) {
      const pt = arc.getPointAt(i / 10),
        f = Math.min(1, sqrt(Math.max(0, sin((i * PI) / 10))) * 1.25);
      for (let j = 0; j <= 6; j++) {
        const k = i * 7 + j;
        p.setXYZ(k, pt.x + (p.getX(k) - pt.x) * f, pt.y + (p.getY(k) - pt.y) * f, pt.z + (p.getZ(k) - pt.z) * f);
      }
    }
    g.computeVertexNormals();
    add(g, c, head);
  };
  if(role&&!L.iris&&!L.eyeGap&&!L.eyeSize&&!L.eyeTilt&&!L.browY&&!L.smile){
    jewelFace(T,head,cy,front,add,oval,line,eyeBand,skin,role);
    return;
  }
  const eye = L.eyes,
    br = L.brows;
  for (const s of [-1, 1]) {
    const factor=1+(L.eyeSize||0)*.188;
    const x = s * (0.073 * spacing+.011*(L.eyeGap||0)),
      y = -0.024,
      z = front(x, y),
      yaw = s * 0.375;
    const ear = s * radii(Math.asin(-.043/height))[0] * .985;
    oval(head, skin, ear, cy - 0.043, 0.056, 0.035, 0.047, 0.036, -s * 0.12);
    oval(
      head,
      new T.Color(skin).lerp(blush, 0.34),
      ear + s * 0.009,
      cy - 0.045,
      0.084,
      0.016,
      0.025,
      0.009,
      0,
      s * 0.26,
    );
    const curve = (v, w, h, slant = 0, dz = 0) =>
      [-1, -0.5, 0, 0.5, 1].map((t) => [x + s * w * t, v + h * (1 - t * t) + slant * t, dz]);
    eyeBand(true);
    if (eye === 'smile' || eye === 'sleepy') {
      line(black, curve(y - 0.004, 0.03, eye === 'smile' ? 0.017 : -0.007, -0.002), 0.0054);
    } else {
      const big = ['round', 'big'].includes(eye),
        lash = eye === 'lash',
        rx = factor*(eye==='calm'?.037:big ? 0.036 : lash ? 0.034 : 0.0325),
        ry = factor*(eye==='calm'?.021:big ? 0.037 : lash ? 0.033 : eye==='cat'?.026:.0305);
      const roll = (L.eyeTilt||0)*.26*s+(eye==='calm'?.03*s:eye === 'cat' ? 0.18 * s : eye === 'droop' ? -0.27 * s : 0);
      // 虹膜分层贴在弧形眼白上，外眼角和发梢一样收尖，避开突出的球状眼球。
      const shape = new T.BufferGeometry(), pos=[], rgb=[], faces=[];
      const bands=trimFigures?[[0,'#1f1726'],[.43,'#271727'],[.465,'#4d2630'],[.73,'#83452a'],[.792,'#37212d'],[.831,'#30202b'],[.862,'#efded9'],[1,'#fffcf7']]:[[.0,'#261627'],[.54,'#231729'],[.55,'#4d2630'],[.79,'#83452a'],[.87,'#37212d'],[.92,'#30202b'],[.94,'#fff0da'],[1,'#fffaf4']];
      const rimTone=new T.Color(L.iris||(eye==='calm'?'#cf6746':'#c97132'));
      const light=rimTone.clone().lerp(new T.Color('#fff1ba'),.24);
      for (let row=0;row<bands.length;row++){
        const [r,hex]=bands[row];
        for(let j=0;j<24;j++){
          const a=j*PI/12, u=cos(a)*r, v=sin(a)*r;
          const px=x+u*rx*1.14, py=y+v*ry+roll*u*.028+0.004*u*s;
          const cl=new T.Color(hex);
          if(row===2||row===3){
             cl.copy(rimTone).multiplyScalar((row===2?.24:.58)+.3*Math.cos(a*13.)**2*.44);
             cl.lerp(new T.Color('#28192b'),Math.max(0,v)*.89);
             cl.lerp(light,Math.max(0,-v)*.88);
           }
           if(row===4)cl.lerp(rimTone,.22);
           if(trimFigures){
             if(row===2||row===3){
               const fiber=Math.pow(cos(a*9),2);
               cl.lerp(rimTone,.33+.23*fiber).multiplyScalar(.89-.62*v+.28*fiber);
             }
             if(row===3&&v<0)cl.lerp(light,-v*.44);
             if(row>=6)cl.lerp(new T.Color('#bd9ca0'),Math.max(0,v)*.76);
           }
          pos.push(px,cy+py,front(px,py)+.005+.007*(1-r*r));rgb.push(cl.r,cl.g,cl.b);
          if(row){const k=row*24+j,b=row*24+(j+1)%24;faces.push(k-24,k,b,b,b-24,k-24)}
        }
      }
      shape.setAttribute('position',new T.Float32BufferAttribute(pos,3));shape.setAttribute('color',new T.Float32BufferAttribute(rgb,3));shape.setIndex(faces);shape.computeVertexNormals();add(shape,ink,head);
      for(const [u,h,r] of (trimFigures?[[ -.011,.013,.0095],[.012,-.01,.0038],[.002,.019,.0031]]:[[-.012,.014,.008],[.012,-.012,.0035],[.002,.02,.003]])){
        oval(head,'#fffef5',x+u,cy+y+h*.81,front(x+u,y+h*.81)+.013,r*.83,r*.79,.003,0,yaw);
      }
      if(trimFigures){
        const e=rx*.23;
        line(light,[-.46,-.24,.08,.35].map(k=>[x+rx*k,y-ry*(.66-.7*k*k)+roll*k*.024,.011]),.00175);
        if(eye!=='calm')line(ink,[[x+s*rx*.87,y+ry*.61,.01],[x+s*(rx+e),y+ry*.86,.008],[x+s*(rx+1.27*e),y+ry*1.04,.004]],.0024);
      }
      line(ink,[-1,-.82,-.52,0,.5,.86,1.19].map(t=>[x+rx*t*s*1.12,y+ry*sqrt(Math.max(0,1-.91*t*t))+.004*t+roll*t*s*.026+(t>1?.016:0),.005]),lash?.006:.0045);
      line(tint(ink,1.3),[.36,.62,.8,.92,1.02].map(t=>[x+rx*t*s*1.12,y-ry*sqrt(Math.max(0,1-.95*t*t))+.004*t+roll*t*s*.026,.005]),.002);
      line(ink,[[x+s*rx*.84,y+ry*.72+roll*.018*s,.006],[x+s*rx*1.08,y+ry*.65+roll*.023*s,.006],[x+s*rx*1.34,y+ry*.78+roll*.027*s,.002]],.0031);
      if (lash || eye === 'cat') {
        line(ink, curve(y + 0.014, rx + 0.006, 0.013, 0.004, 0.006), 0.0047);
        line(
          ink,
          [
            [x + s * 0.017, y + 0.024, 0.006],
            [x + s * 0.028, y + 0.021, 0.004],
            [x + s * 0.038, y + 0.028, 0],
          ],
          0.004,
        );
      }
    }
    eyeBand(false);
    if (br !== 'none') {
      const tone = new T.Color(hair).lerp(new T.Color('#3d2520'), 0.52);
      line(
        tone,
        curve(
          0.035+(L.browY||0)*.012,
          br === 'short' ? 0.027 : 0.035,
          br === 'arch' ? 0.012 : 0.007,
          br === 'sharp' ? 0.012 : br === 'worried' ? -0.011 : -0.003,
        ),
        br === 'thick' ? 0.0103 : br === 'arch' ? 0.0052 : 0.0078,
      );
    }
    if (L.freckles)
      for (const [u, v] of [
        [0.099, -0.06],
        [0.121, -0.054],
        [0.115, -0.073],
        [0.134, -0.067],
      ]) {
        const px = s * u * fw;
        oval(head, '#b96e51', px, cy + v, front(px, v) + 0.001, 0.0036, 0.0036, 0.0036);
      }
  }
  oval(
    head,
    new T.Color(skin).lerp(blush, 0.13),
    0,
    cy - 0.059,
    front(0, -0.059) - 0.001,
    0.012,
    0.009,
    0.007,
  );
  lipBand(true);
  const m = L.mouth;
  if (['grin', 'tongue', 'o'].includes(m)) {
    const z = front(0, -0.096);
    oval(head, '#84352f', 0, cy - 0.096, z + 0.001, m === 'o' ? 0.014 : 0.031, 0.019, 0.007, 0, 0, 0.43);
    if (m === 'tongue') oval(head, '#f58081', 0, cy - 0.105, z + 0.005, 0.019, 0.011, 0.004, 0, 0, 0.48);
    if (m === 'grin') oval(head, '#fff9ea', 0, cy - 0.09, z + 0.008, 0.027, 0.009, 0.004, 0, 0, 0.45);
  } else {
    line(
      lip,
      [-1, -0.5, 0, 0.5, 1].map((t) => [
        t * 0.036,
        -0.097 + ((L.smile||0)*.021*t*t+(m === 'flat' ? 0 : m === 'cat' ? -sin(PI * abs(t)) * 0.009 : 0.011 * t * t)),
      ]),
      0.0037,
    );
    line(tint(skin,1.15),[[-.015,-.106,.003],[0,-.108,.004],[.014,-.106,.003]],.0021);
  }
  lipBand(false);
}

function jewelFace(T,head,cy,front,add,oval,line,eyeBand,skin,role){
  const isle=role==='isle',gallery=role==='gallery',worker=role==='worker',leader=role==='leader',dancer=role==='dancer',woman=gallery||isle;
  const [offset,dx,dy,tilt,topTone,deep,light,bright,iris,brows]={
    isle:[.087,1,.9,.004,'#0d1931','#086582','#03d0c1','#22dfc0','#025474','#8a3926'],
    gallery:[.079,.995,.871,.005,'#32182b','#802e42','#bd5a36','#ffae54','#522033','#68292b'],
    leader:[.078,1.01,.732,.005,'#171831','#254369','#3573aa','#7dbee0','#202f4c','#201b26'],
    dancer:[.079,1.024,.829,.002,'#211534','#733d1f','#d67b1b','#ffbe41','#774028','#402829'],
    worker:[.083,1.043,.729,.001,'#22172c','#683729','#b26028','#faba42','#58221d','#2c2027']
  }[role];
  const warm=new T.Color(skin).lerp(new T.Color('#f68762'),.32);
  for(const side of [-1,1]){
    oval(head,skin,side*(leader||dancer?.174:.186),cy-.046,.033,.034,.053,.025,side*-.13);
    oval(head,warm,side*(leader||dancer?.18:.192),cy-.046,.052,.019,.035,.008,0,side*.29);
    const cx=offset*side,y=-.026;
    eyeBand(true);
    const bands=[
      [0,topTone,'#0c1833'],[.42,'#081529','#182036'],[.46,topTone,deep],
      [.68,topTone,light],[.75,'#172137',bright],[.83,'#201727',light],
      [.863,'#281c21',iris],[.891,'#dac0b9','#fff4df'],[1,'#fff0e5','#fff9ed']
    ];
    const pos=[],rgb=[],idx=[];
    const n=36;
    for (let i=0;i<bands.length;i++){
      const [r,top,bottom]=bands[i];
      for(let j=0;j<n;j++){
        const a=2*PI*j/n,u=cos(a)*r,v=sin(a)*r;
        const corner=i>6?Math.pow(abs(u),3)*(woman?.009:.011):0;
        const x=cx+dx*(u*(.036+corner)+(i>6?side*.002:0));
        const py=y+v*.043*dy+u*side*tilt;
        const t=T.MathUtils.smoothstep(-v,-.31,.73);
        const col=new T.Color(top).lerp(new T.Color(bottom),t);
        pos.push(x,cy+py,front(x,py)+.004+.009*(1-r*r));rgb.push(col.r,col.g,col.b);
        if(i){const k=i*n+j,b=i*n+(j+1)%n;idx.push(k-n,k,b,b,b-n,k-n);}
      }
    }
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
    g.setIndex(idx);g.computeVertexNormals();add(g,skin,head);
    for(const [dx,dy,r] of [[-.012,.015,.0075],[.011,.009,.0036],[.009,-.021,.0025]]){
      const x=cx+dx,py=y+dy*(woman?.91:.76);
      oval(head,'#fffef2',x,cy+py,front(x,py)+.014,r,r,.0025,0,side*.37);
    }
    const stroke=(c,points,r,z=.004)=>line(c,points.map(([u,v,d=0])=>[cx+side*u*dx,y+(v-u*.1)*dy+u*tilt/.042,z+d]),r);
    stroke('#431f22',[[-.041,.001],[-.027,.029],[-.007,.041],[.014,.04],[.034,.032],[.045,.017],[.052,.011]],.0051);
    if(woman)stroke('#532329',[[.019,.039],[.032,.036],[.044,.031],[.055,.035]],.0039);
    if(woman)stroke('#442024',[[.029,.033],[.04,.025],[.054,.021],[.064,.027]],.004);
    eyeBand(false);
    const brow=leader?[[ -.05,.049],[-.03,.057],[-.008,.063],[.017,.069],[.047,.066]]:
      worker?[[-.052,.062],[-.03,.073],[0,.075],[.023,.069],[.049,.058]]:
      dancer?[[-.048,.062],[-.027,.07],[0,.073],[.026,.068],[.048,.059]]:
      gallery?[[-.047,.064],[-.029,.073],[0,.081],[.022,.08],[.046,.071]]:
      [[-.05,.072],[-.032,.082],[-.006,.086],[.013,.086],[.034,.081],[.046,.071]];
    line(brows,brow.map(([u,v])=>[cx+side*u,y+v+(dancer&&side===1?.008:0)]),worker?.0104:woman?.0065:.008);
  }
  if(!isle){
    for(const side of [-1,1]){
      line(gallery?'#ce8064':'#b16a4c',[[side*.009,-.085],[side*.015,-.083],[side*.021,-.084]],gallery?.0012:.0014);
    }
    if(leader){
      line('#7a3c33',[[-.05,-.129],[-.025,-.128],[0,-.129],[.028,-.128],[.048,-.121]],.0031);
      line('#cf8974',[[-.027,-.136],[0,-.138],[.022,-.135]],.0027);
    }else if(gallery){
      line('#9d3739',[[-.048,-.121],[-.024,-.124],[-.009,-.122],[0,-.123],[.01,-.121],[.025,-.123],[.05,-.115]],.0044);
      line('#e0675d',[[-.039,-.126],[-.018,-.131],[0,-.133],[.019,-.13],[.041,-.122]],.005);
      line('#713335',[[-.043,-.123],[-.021,-.127],[0,-.127],[.025,-.126],[.047,-.117]],.0019,.002);
    }else{
      // 贴合下颌曲线的笑口和牙列，两侧嘴角随角色性格轻微偏转。
      const smile=(color,inset,back,top,bottom)=>{
        const n=24,idx=[],pos=[];
        for(let j=0;j<=n;j++){
          const u=(j/n*2-1)*inset,x=u*(worker?.061:.053);
          const lip=-.116+u*u*(worker?.006:.004)+u*(dancer?.004:-.001);
          for(const f of [bottom,top]){
            const y=lip+Math.pow(Math.max(0,1-u*u),.74)*f;
            pos.push(x,cy+y,front(x,y)+back);
          }
          const k=j*2;
          if(j<n)idx.push(k,k+2,k+1,k+1,k+2,k+3);
        }
        const g=new T.BufferGeometry();
        g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals();add(g,color,head);
      };
      smile(worker?'#612a24':'#8b3734',1,.003,.005,-.023);
      smile('#fff6d9',.87,.005,.002,-.012);
      smile('#e56654',.44,.005,-.015,-.02);
    }
    return;
  }
  line('#c1765c',[[-.013,-.081],[-.003,-.085],[.006,-.084]],.0012,.0006);
  line('#853b34',[[-.048,-.124],[-.03,-.13],[-.002,-.131],[.029,-.129],[.047,-.122]],.0024);
  line('#ea9b7b',[[-.024,-.137],[0,-.139],[.022,-.136]],.0021,.001);
}
