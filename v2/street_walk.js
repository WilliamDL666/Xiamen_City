// 批量路人的走路动作（生图建模 2026-12-18，任务书_1218_路人动作.md）。不加骨骼、不加绘制次数：全在顶点着色器里摆
// 做法：先定脚落在哪（踩地时相对身子匀速往后，正好抵消往前走的路程，所以不打滑），再由脚反推胯和膝盖弯多少；手反着摆、手肘微弯、肩胯反着转、身子起伏换重心
// 每个人两份实例数据：aPhase 步子走到哪（0～2π，右脚跟落地是 0，按走过的路程累加）；aGait = (走动程度 0 站～1 走，负数是坐下的程度；半步长；样子号 + 份量 × 0.9；每人不同的种子)，穿长裙的样子号加 8
// 样子：0 平常 1 老人 2 小孩 3 看手机 4 挎包 5 / 6 边走边跟左 / 右边的人说话 7 赶时间；夸张程度 uFar：中档、远档把摆手和抬脚放大一点
// ?oldwalk 退回原来的直腿摆动
import {sharedFaces} from './street_twin.js?v=1012';
const Q = new URLSearchParams(globalThis.location?.search);
export const newWalk = sharedFaces && !['oldwalk', 'oldpeople', 'oldavatar'].some(k => Q.has(k));
export const DUTY = .57, STYLE = {plain: 0, elder: 1, kid: 2, phone: 3, bag: 4, talkL: 5, talkR: 6, hurry: 7};

// 一个人的步子：big = 实际身高倍数，v = 米 / 秒。cyc 一个完整迈步周期走多远（米），half 半步长（模型尺寸）
// skirt：穿裙子、长外套的步子小一点
// 步长以近处骨骼人为准（street_people.js 走路 gait .159：相位 = 路程 ÷ (gait × 身高缩放)），一个来回两步 = 2π × .159 ≈ 1 米 × 身高；远近切换才接得上
export const RIG_GAIT = .159;
export function gaitOf(big, v, style = 0) {const cyc = RIG_GAIT * Math.PI * 2; return {cyc: cyc * big, half: cyc * DUTY / 2, style};}
export const ridePhase = (p, big) => {const t = Math.PI * 2, a = (p.s * p.dir + (p.phx || 0)) / (RIG_GAIT * big) + Math.PI * DUTY; return ((a % t) + t) % t;};   // 骨骼的 0 是右脚撑在身子正下方 = 这里的 DUTY 一半
// 每帧推一下：走了 ds 米。停下来就把走动程度收回 0（站姿），不会停在迈腿的半路
export function stepGait(o, g, ds, dt) {
  o.ph = ((o.ph || 0) + Math.abs(ds) / g.cyc * Math.PI * 2) % (Math.PI * 2);
  const want = dt > 0 ? Math.min(1, Math.abs(ds) / dt / .45) : o.move || 0; o.move = (o.move ?? want) + (want - (o.move ?? want)) * (1 - Math.exp(-dt * 7)); return o;
}
export function walkAttributes(T, geo, n) {
  if (!geo.attributes.aPhase) geo.setAttribute('aPhase', new T.InstancedBufferAttribute(new Float32Array(n), 1));
  geo.setAttribute('aGait', new T.InstancedBufferAttribute(new Float32Array(n * 4), 4)); return geo;
}

// 尺寸和近处骨骼（avatar_rig.js）一致：胯 .736、膝 .4205、踝 .117、肩 1.118、肘 .881、头 1.317
const GLSL = `
attribute vec2 aPart;attribute float aPhase;attribute vec4 aGait;uniform float uT;uniform float uFar;
void wkRot(inout vec3 p,inout vec3 n,float y0,float a){float c=cos(a),s=sin(a),y=p.y-y0;p.yz=vec2(y0+y*c-p.z*s,y*s+p.z*c);n.yz=vec2(n.y*c-n.z*s,n.y*s+n.z*c);}
void wkYaw(inout vec3 p,inout vec3 n,float a){float c=cos(a),s=sin(a);p.xz=vec2(p.x*c+p.z*s,p.z*c-p.x*s);n.xz=vec2(n.x*c+n.z*s,n.z*c-n.x*s);}
void wkRoll(inout vec3 p,inout vec3 n,float y0,float a){float c=cos(a),s=sin(a),y=p.y-y0;p.xy=vec2(p.x*c-y*s,y0+p.x*s+y*c);n.xy=vec2(n.x*c-n.y*s,n.x*s+n.y*c);}
void walkPose(inout vec3 p,inout vec3 n){
  float part=floor(aPart.x*10.+.001),m=max(aGait.x,0.),sit=max(-aGait.x,0.),code=floor(aGait.z+.01),wt=min(1.,(aGait.z-code)/.9),skirt=step(7.5,code),style=code-8.*skirt,seed=aGait.w,y0=p.y;
  float elder=style==1.?wt:0.,kid=style==2.?wt:0.,phone=style==3.?wt:0.,bag=style==4.?wt:0.,talk=style==5.?wt:style==6.?-wt:0.,rush=style==7.?wt:0.;
  float rest=1.-m,sw=sin(aPhase),cw=cos(aPhase);
  // 身子：双脚着地时最低、单脚撑地时最高；重心移到撑地的那只脚
  float bob=-m*(.018+.019*cos(2.*aPhase-.45)+.010*kid*(1.+cos(2.*aPhase-.45))+.012*elder)-rest*.004-sit*.185;
  float sway=m*.024*sw*(1.+.4*elder)+(rest-sit)*.020*sin(uT*.55+seed*5.);
  float hipYaw=-.13*cw*m*(1.-.4*elder),topYaw=.17*cw*m*(1.+.3*uFar)*(1.-.4*elder);
  if(part>.5&&part<2.5){
    float side=part<1.5?1.:-1.,u=fract(aPhase/6.2831853+(side>0.?0.:.5)),D=${DUTY.toFixed(2)},A=aGait.y*m,F,z,lift;
    if(u<D){
      float a=u/D;F=(-.30*(1.-smoothstep(0.,.2,a))+.50*smoothstep(.62,1.,a))*m;
      z=A*(1.-2.*a);float s=sin(F),c=cos(F);
      // 脚跟先着地、脚尖最后离地：绕着贴地的那一头转
      if(F<0.){lift=-.092*s+.117*c-.117;z+=-.092+.117*s+.092*c;}else{lift=.184*s+.117*c-.117;z+=.184+.117*s-.184*c;}
    }else{
      float b=(u-D)/(1.-D),e=b*b*(3.-2.*b);F=mix(.50,-.30,smoothstep(0.,.8,b))*m;
      z=mix(-A+.079*m,A-.037*m,e);lift=m*(mix(.074,.022,b)+sin(3.1416*b)*(.030+.03*uFar+.03*kid-.015*elder));
    }
    float dz=z+side*.086*hipYaw,dy=.619+bob-lift,r=min(sqrt(dy*dy+dz*dz),.6184);
    float k=acos(clamp((r*r-.19135)/.19119,-1.,1.)),h=atan(-dz,dy)-atan(.303*sin(k),.3155+.303*cos(k));
    if(skirt>.5){float w=smoothstep(.22,.34,y0);p.z*=1.-.82*w;p.x=mix(p.x,side*.07,.45*w);}     // 长裙里的大腿收细，不从裙子里穿出来
    if(sit>0.){h=mix(h,-1.5,sit);k=mix(k,1.46,sit);F=mix(F,0.,sit);}
    wkRot(p,n,.117,(F-h-k)*smoothstep(.185,.10,y0));
    wkRot(p,n,.4205,k*smoothstep(.485,.355,y0));
    wkRot(p,n,.736,h);
    p.z-=side*.086*hipYaw;p.y+=bob;p.x+=sway*clamp(y0/.736,0.,1.);
    return;
  }
  if(part>2.5){
    if(part>4.5&&phone<.5){p=vec3(0.,.9,0.);return;}     // 手机：只有看手机的人手里才有
    float side=part<3.5||part>4.5?1.:-1.,q=cw*side,amp=(.45+.17*uFar+.14*rush)*(1.-.35*elder+.15*kid);
    float a=m*(q*amp-.10)+rest*.03*sin(uT*1.1+seed),e=-(.12+m*(.07+.13*max(0.,-q)+.62*rush))-.22*elder*m;a-=.26*elder;
    if(phone>0.&&side>0.){a=mix(a,-.62+.03*sw*m,phone);e=mix(e,-1.62,phone);}
    if(bag>0.&&side<0.){a=mix(a,.08*q*m-.05,bag);e=mix(e,-.55,bag);}
    if(sit>0.){a=mix(a,-.42,sit);e=mix(e,-.85,sit);}
    if(talk*side>0.){float g=.5+.5*sin(uT*2.3+seed)*sin(uT*.9+seed*3.),w=abs(talk)*(.5+.5*g);a=mix(a,-.55-.25*g,w);e=mix(e,-1.25+.3*sin(uT*3.1),w);}
    wkRot(p,n,.881,e*smoothstep(.945,.817,y0));
    wkRot(p,n,1.118,a);
  }
  // 上身：胯和肩反着转，腰间过渡；头尽量朝前看
  float top=part>2.5?1.:smoothstep(.82,1.08,y0),head=part>2.5?0.:smoothstep(1.265,1.345,y0);
  if(part<.5){
    if(sit>0.&&y0<.74)wkRot(p,n,.736,-1.36*sit*smoothstep(.74,.64,y0));     // 坐下：裙摆搭在腿上
    if(y0<.72){float o=m*min(.62+.16*skirt,(.72-y0)*(2.4+.8*skirt));p.z=p.z*(1.+o)+o*(.04+.04*kid);}     // 裙摆、大衣下摆跟着步子撑开，腿不穿出来
    float look=rest*.55*sin(uT*.43+seed*7.)*smoothstep(-.2,.5,sin(uT*.21+seed*3.))+talk*.5*(.6+.4*sin(uT*.6+seed))+m*.10*sin(uT*.37+seed*4.)*(1.-phone);
    if(head>0.){wkRot(p,n,1.317,head*(phone*.34-.05*m-elder*.22+.03*m*sin(2.*aPhase)));wkYaw(p,n,head*look);wkRoll(p,n,1.317,head*(-.035*sw*m));}
  }
  p.y+=part<.5?rest*.006*sin(uT*1.7+seed)*smoothstep(.85,1.15,y0):0.;
  wkYaw(p,n,mix(hipYaw,topYaw,top)*(1.-.85*head));
  wkRot(p,n,.80,top*(.055*m+.25*elder+.09*rush*m+.05*phone));
  if(elder>0.)wkRot(p,n,1.02,.13*elder*(part>2.5?1.:smoothstep(1.,1.16,y0)));     // 老人：腰往前倾，上背再弯一点
  wkRoll(p,n,.80,top*(-.032*sw*m-rest*.02*sin(uT*.55+seed*5.)));
  p.y+=bob;p.x+=sway;
}
`;
// 给小人右手添一部手机（部位号 5，跟着右手走）。tinted：中档网格，按 aTint 上色
export function addPhone(T, geo, tinted = false) {
  const A = geo.attributes, P = A.position; let x = 0, y = 0, z = 0, n = 0; for (let i = 0; i < P.count; i++) if (Math.abs(A.aPart.getX(i) - .3) < .01 && P.getY(i) < .68) {x += P.getX(i); y += P.getY(i); z += P.getZ(i); n++;}
  if (!n) return geo; const b = new T.BoxGeometry(.088, .155, .018).translate(x / n, y / n - .055, z / n + .062), m = b.attributes.position.count, out = new T.BufferGeometry();
  const put = (k, size, f) => {const a = new Float32Array((P.count + m) * size); a.set(A[k].array.subarray(0, P.count * size)); for (let i = 0; i < m; i++) a.set(f(i), (P.count + i) * size); out.setAttribute(k, new T.BufferAttribute(a, size));}, get = k => i => [b.attributes[k].getX(i), b.attributes[k].getY(i), b.attributes[k].getZ(i)];
  put('position', 3, get('position')); put('normal', 3, get('normal')); put('color', 3, () => tinted ? [1, 1, 1] : [.02, .024, .035]); put('aPart', 2, () => [.5, 1.118]); if (A.aTint) put('aTint', 1, () => [5]);
  out.setIndex([...geo.index.array, ...[...b.index.array].map(i => i + P.count)]); out.boundingSphere = geo.boundingSphere; b.dispose(); return out;
}
// 顶点着色器换上新动作；far 0 近处 1 中远档（放大动作）。fill / palette 仍由 street_twin.js 的 crowdShader 接着改
export function walkShader(sh, {time, tint = false, far = 0}) {
  sh.uniforms.uT = time; sh.uniforms.uFar = {value: far};
  sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\n' + GLSL + (tint ? 'attribute float aTint;' : ''))
    .replace('#include <begin_vertex>', `vec3 transformed=vec3(position);
    vec3 wkN=vec3(normal);walkPose(transformed,wkN);
    #if !defined(FLAT_SHADED)&&defined(USE_INSTANCING)&&!defined(WK_DEPTH)
      vNormal=normalize(normalMatrix*(mat3(instanceMatrix)*wkN));
    #endif`);
  if (tint) sh.vertexShader = sh.vertexShader.replace('#include <color_vertex>', 'vColor = vec3(1.0); vColor *= color; vColor = mix(vColor, vColor * instanceColor.xyz, aTint);');
}
// 影子跟着迈腿（换掉默认的深度材质，不多画一次）
export function walkDepth(T, time, far = 0) {
  const m = new T.MeshDepthMaterial({depthPacking: T.RGBADepthPacking}); m.defines = {WK_DEPTH: 1};
  m.onBeforeCompile = sh => {walkShader(sh, {time, far});}; m.customProgramCacheKey = () => 'walk-depth' + far; return m;
}
// 原来的直腿摆动（从 street.js 的 pedWalk 原样抄来，给 ?oldwalk 和对比页用）
export function oldWalkShader(sh, {time, tint = false}) {
  sh.uniforms.uT = time;
  sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 aPart;attribute float aPhase;uniform float uT;' + (tint ? 'attribute float aTint;' : ''))
    .replace('#include <begin_vertex>', `vec3 transformed=vec3(position);
    float part=floor(aPart.x*10.+.001),piv=aPart.y,ph=uT*5.2+aPhase,sw=sin(ph),an=0.;
    if(part==1.)an=sw*.32;else if(part==2.)an=-sw*.32;else if(part==3.)an=-sw*.26;else if(part==4.)an=sw*.26;
    if(part>.5){float y=transformed.y-piv,z=transformed.z,c=cos(an),s=sin(an);transformed.y=piv+y*c-z*s;transformed.z=y*s+z*c;}
    transformed.y+=abs(sin(ph))*.03;`);
  if (tint) sh.vertexShader = sh.vertexShader.replace('#include <color_vertex>', 'vColor = vec3(1.0); vColor *= color; vColor = mix(vColor, vColor * instanceColor.xyz, aTint);');
}
