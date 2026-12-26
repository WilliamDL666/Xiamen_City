import {trimFigures,daypack,outfitter,hairInk,roadHelmet} from './figure_atelier.js?v=1012';
import {followMotion,accessories} from './figure_breeze.js?v=1012';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {wander, plume} from './isle.js?v=1012';
import {boots} from './isle_boots.js?v=1012';
import {craft,roleFit} from './island_cast.js?v=1012';
import {tailor} from './tailor.js?v=1012';
import {faceProfile} from './figure_profiles.js?v=1012';
import { collectible, portrait } from './figure_portrait.js?v=1012';
import { softFigure, bodyHeight, stretch, shoulder, locks, mitten } from './figure_finish.js?v=1012';
// 玩家手办，单位米，朝 +Z。服饰仍从捏脸目录取款式和颜色，不更改存档格式。
const materials = new WeakMap();
const PI = Math.PI,
  sin = Math.sin,
  cos = Math.cos;
export const oldAvatar = new URLSearchParams(globalThis.location?.search).has('oldavatar');

export function bindFigure(T, source, parts, look) {
  const skin = softFigure ? new T.Color(look.skin).lerp(new T.Color('#ff9b88'), 0.076) : look.skin;
  const { hairColor: hair, topColor: shirt, bottomColor: pants } = look;
  const { head: oldHead, inner, arms: oldArms, legs: oldLegs } = source.userData;
  const g = new T.Group(),
    bones = [],
    arms = [],
    legs = [],
    elbows = [],
    knees = [],
    feet = [],
    hands = [];
  function joint(parent, name, x, y, z = 0) {
    const b = new T.Bone();
    b.name = name;
    b.position.set(x, parent ? y * stretch : y, z);
    bones.push(b);
    parent?.add(b);
    return b;
  }
  const hips = joint(null, 'hips', 0, bodyHeight(0.665)),
    spine = joint(hips, 'spine', 0, 0.112),
    head = joint(spine, 'head', 0, 0.413);
  const side = [-1, 1];
  for (const s of side) {
    const tag = s < 0 ? 'L' : 'R',
      a = joint(spine, 'arm.' + tag, s * shoulder, 0.319),
      l = joint(hips, 'thigh.' + tag, s * (softFigure ? 0.091 : 0.084), 0);
    arms.push(a);
    legs.push(l);
    const e = joint(a, 'elbow.' + tag, 0, -0.214),
      k = joint(l, 'knee.' + tag, 0, -0.285);
    elbows.push(e);
    knees.push(k);
    hands.push(joint(e, 'hand.' + tag, 0, -0.18));
    feet.push(joint(k, 'ankle.' + tag, 0, -0.274));
  }
  const expressive=collectible&&!new URLSearchParams(globalThis.location?.search).has('classicLook');
  const adult=expressive && !look.child;
  const traveler=look.top==='wander', lady=look.top==='blazer';
  const softFace=look.face==='round'||look.face==='bun';
  const headW=traveler?.821:adult ? (softFace?.806:look.face==='sculpt'?.748:.78) : 1.07;
  const headH=traveler?.823:adult ? (softFace?.83:look.face==='sculpt'?.776:.793) : 1.04;
  const lift=traveler?.022:.004;
  const eyelids=expressive?joint(head,'blink',0,(.184*headH+lift)/stretch):null;
  const fringe=expressive?joint(head,'fringe',0,.29,.018):null;
  const sways=['long','isle','bob','ponytail','twinbun'].includes(look.hairStyle);
  const fabric=expressive?joint(hips,'fabric',0,.15,0):null;
  const smileJoint=expressive?joint(head,'smile',0,(.111*headH+lift)/stretch):null;
  let lipPart=false;
  const tail=fringe&&sways?joint(head,'locks',0,.135,-.106):null;
  // 弯曲超过直角时，两端直接混合会把肘膝压扁。中间环改跟随半角，保持截面。
  const supports = new Map(), chest=roleFit(look.top);
  if(expressive)for(const pivot of [...elbows,...knees]){
    const bend=joint(pivot,pivot.name+'.curve',0,0);
    // 路人与球员复用同一套骨骼的克隆，保留弯曲补偿且始终读取克隆自身的父骨骼。
    bend.clone=function(){const copy=T.Bone.prototype.clone.call(this);copy.updateMatrix=this.updateMatrix;copy.clone=this.clone;return copy;};
    const identity=new T.Quaternion();
    bend.updateMatrix=function(){
      this.quaternion.slerpQuaternions(identity,this.parent.quaternion,.5).invert();
      T.Bone.prototype.updateMatrix.call(this);
    };
    supports.set(pivot,bones.indexOf(bend));
  }
  const enriched=trimFigures&&expressive;
  // 仅头盔骑手增加指节，四指环抱橡胶握把。其余路人继续沿用原骨骼数量。
  const fingers=look.helmet&&softFigure?hands.map((h,i)=>joint(h,'grip.'+(i?'R':'L'),0,-.076)):null;
  const pack=enriched&&!traveler&&look.bag==='backpack'?joint(spine,'daypack',0,.14,-.15):null;
  let eyePart=false, hairPart=false;
  // 一次绘制，关节附近的顶点在上下两根骨骼间渐变。所有位置为绑定姿势下的模型坐标。
  const pos = [],
    color = [],
    normal = [],
    joints = [],
    weights = [],
    index = [];
  const v = new T.Vector3(),
    n = new T.Vector3();
  const tint = (c, k) => new T.Color(c).multiplyScalar(k);
  function add(geo, c, b, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1, rx = 0, ry = 0, rz = 0, blend = null) {
    const a = geo.attributes,
      offset = pos.length / 3,
      rgb = new T.Color(c),
      bi = bones.indexOf(lipPart&&smileJoint?smileJoint:eyePart && eyelids ? eyelids : hairPart && fringe ? fringe : b);
    const mat = new T.Matrix4().compose(
      new T.Vector3(x, y, z),
      new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz)),
      new T.Vector3(sx, sy, sz),
    );
    const nm = new T.Matrix3().getNormalMatrix(mat);
    const hx = expressive ? headW : collectible ? 0.895 : 0.794,
      hy = expressive ? headH : collectible ? 0.862 : 0.766,
      hz = expressive ? headW : collectible ? 0.865 : 0.792;
    for (let i = 0; i < a.position.count; i++) {
      v.fromBufferAttribute(a.position, i).applyMatrix4(mat);
      n.fromBufferAttribute(a.normal, i).applyMatrix3(nm).normalize();
      if (softFigure && b === head) {
        pos.push(v.x * hx, bodyHeight(1.19) + (v.y - 1.19) * hy + lift, v.z * hz);
        n.set(n.x / hx, n.y / hy, n.z / hz).normalize();
      } else if (softFigure) {
        const limb = arms.includes(b) || elbows.includes(b) || hands.includes(b);
        const off = limb ? Math.sign(x) * 0.196 : 0;
        const width = limb ? (traveler ? .89 : collectible ? 0.956 : 0.9) : 1;
        let X=((off*shoulder)/.196+(v.x-off)*width)*(1+(chest-1)*T.MathUtils.smoothstep(v.y,.718,1.09)),Z=v.z*width;
        if (traveler) {
          if (limb){const s=b.parent===spine?Math.sign(b.position.x):Math.sign((hands.includes(b)?b.parent.parent:b.parent).position.x);X=.168*s+(v.x-s*.196)*.89}
        } else {
          const leg=legs.includes(b)||feet.includes(b)||knees.includes(b), handsAndFeet=hands.includes(b)||feet.includes(b);
          const tight=look.top==='suit'||lady;
          if(leg){
            const center=(b.name.endsWith('.L')?-1:1)*.091;
            const footwear=look.shoe==='boots'||look.shoe==='hightop';
            const taper=footwear?.79+.25*T.MathUtils.smoothstep(v.y,.227,.323):tight?.89:1;
            X=center+(X-center)*(handsAndFeet?(footwear?.94:.816):taper);
            Z*=handsAndFeet?.9:taper;
          }
          if(hands.includes(b)){const anchor=b.name.endsWith('.L')?-.178:.178;X=anchor+(X-anchor)*.84;Z*=.86}
          if(tight&&!limb&&!leg){
            const n=.09*Math.exp(-((v.y-.82)**2)/.018);
            X*=1-n;Z*=1-n;
          }
          if(lady){X*=.91;Z*=.9;}
        }
        pos.push(X,bodyHeight(v.y),Z);
        n.set(n.x / width, n.y / (v.y > 0.106 ? stretch : 1), n.z / width).normalize();
      } else pos.push(v.x, v.y, v.z);
      normal.push(n.x, n.y, n.z);
      if (collectible && a.color) color.push(a.color.getX(i), a.color.getY(i), a.color.getZ(i));
      else color.push(rgb.r, rgb.g, rgb.b);
      if(enriched&&hairPart){
        const a=Math.atan2(v.x,v.z),shade=color.length-3;
        const h=v.y-1.397, glint=h-.105-.044*Math.cos(a*2.5)-.013*Math.sin(a*13);
        const band=Math.exp(-((glint/.034)**2))*(.43+.41*Math.cos(a*31+h*11)**2);
        const rolloff=(.88+.21*Math.sin(a*21+v.y*9)+.24*Math.max(0,n.y))*(1+.48*band);
        color[shade]=color[shade]*rolloff+.081*band;
        color[shade+1]=color[shade+1]*rolloff+.052*band;
        color[shade+2]=color[shade+2]*rolloff+.041*band+.008*(1-Math.max(0,n.y));
      }
      if(enriched&&geo.type==='LatheGeometry'&&c!==skin){
        const idx=color.length-3;
        const u=v.y,q=Math.atan2(v.x-x,v.z);
        const k=(.946+.084*Math.max(0,n.y)+.038*Math.sin(q*6+u*22))*
          (1-.18*Math.exp(-(((u-.786-.018*Math.sin(3*q))/.034)**2))-.13*Math.exp(-(((u-.184)/.028)**2)));
        color[idx]*=k;color[idx+1]*=k;color[idx+2]*=k;
      }
      let second = bi,
        t = 0;
      if(!traveler && ['suit','blazer','site','block'].includes(look.top) && (b===hips||b===spine)&&v.y<.738 && v.z>.02 && Math.abs(v.x)>.002){
        second=bones.indexOf(legs[v.x<0?0:1]);
        t=.86*T.MathUtils.smoothstep(.738-v.y,.006,.13)*T.MathUtils.smoothstep(Math.abs(v.x),.002,.058);
      }else if(geo.userData.cloth){
        second=bones.indexOf(legs[v.x<0?0:1]);
        t=.79*T.MathUtils.smoothstep(.68-v.y,0,.23)*T.MathUtils.smoothstep(Math.abs(v.x),.002,.09);
      }else if (blend) {
        second = bones.indexOf(blend[0]);
        t = T.MathUtils.smoothstep(blend[1] - v.y, -blend[2], blend[2]);
      }
      if(fingers&&(b===hands[0]||b===hands[1])&&v.y<.652){
        second=bones.indexOf(fingers[b===hands[0]?0:1]);
        t=1-T.MathUtils.smoothstep(v.y,.606,.652);
      }
      if(tail&&hairPart&&v.z<.018&&v.y<1.52){
        second=bones.indexOf(tail);
        t=T.MathUtils.smoothstep(1.52-v.y,0,.36);
      }
      const mid=blend && supports.get(blend[0]);
      const overlap=mid ? Math.min(1-t,t)*1.68 : 0;
      let cloth=0;
      if(fabric&&look.top!=='bare'&&(b===spine||b===hips)&&v.y<.86&&v.y>.44&&c!==skin&&(geo.userData.cloth||v.y>=.665)){
        cloth=(1-T.MathUtils.smoothstep(v.y,.665,.86))*(geo.userData.cloth?.44:.6);
      }
      joints.push(bi,second,mid||0,cloth?bones.indexOf(fabric):0);
      weights.push((1-t-overlap*.5)*(1-cloth),(t-overlap*.5)*(1-cloth),overlap*(1-cloth),cloth);
    }
    const idx = geo.index?.array;
    for (let i = 0; i < (idx?.length ?? a.position.count); i++) index.push(offset + (idx ? idx[i] : i));
    geo.dispose();
  }
  const oval = (b, c, x, y, z, w, h, d, roll = 0, yaw = 0, pitch = 0) =>
    add(
      new T.SphereGeometry(
        1,
        collectible && w <= 0.018 ? 8 : expressive && b===head ? 18 : softFigure ? 12 : 16,
        collectible && w <= 0.018 ? 6 : expressive && b===head ? 12 : softFigure ? 9 : 12,
      ),
      c,
      b,
      x,
      y,
      z,
      w,
      h,
      d,
      pitch,
      yaw,
      roll,
    );
  function tube(b, c, pts, r) {
    const path = new T.CatmullRomCurve3(pts.map((p) => new T.Vector3(...p)));
    add(new T.TubeGeometry(path, softFigure ? 8 : 10, r, softFigure ? 6 : 7, false), c, b);
  }
  // 椭圆截面的连续曲面，衣摆、袖口和膝部保留独立环线。
  function form(b, c, x, z, profile, blend = null) {
    const geo = new T.LatheGeometry(
      profile.map(([y, r]) => new T.Vector2(r, y)),
      softFigure ? (b === head ? 32 : b === spine || b === hips ? 20 : 16) : 24,
    );
    const p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const [, r, d = r, q = 0] = profile[i % profile.length];
      p.setZ(i, (p.getZ(i) * d) / (r || 1) + q);
      if (collectible && arms.includes(b) && p.getY(i) > 1.04) {
        const t = T.MathUtils.smoothstep(p.getY(i), 1.04, 1.14);
        p.setX(i, p.getX(i) - Math.sign(x) * 0.04 * t);
        p.setY(i, p.getY(i) - 0.005 * t);
      }
      if (softFigure && legs.includes(b) && c === pants && r > 0.05) {
        const y = p.getY(i),
          u = p.getX(i) / r,
          w = T.MathUtils.smoothstep(y, 0.49, 0.64);
        const inner = Math.max(0, -u * Math.sign(x));
        p.setX(i, p.getX(i) - Math.sign(x) * w * inner * 0.019);
        p.setZ(i, p.getZ(i) * (1 + 0.23 * w + 0.65 * inner ** 3 * w));
      }
      if(!traveler&&b===spine&&c===skin&&p.getY(i)>1.13){p.setX(i,p.getX(i)*.84)}
      if(legs.includes(b)&&look.bottom==='cargo'&&!traveler){
        const y=p.getY(i),a=Math.atan2(p.getX(i),p.getZ(i));
        const bunch=.005*Math.sin(92*y+sin(2*a))*Math.exp(-(((y-.314)/.12)**2));
        p.setX(i,p.getX(i)+bunch*sin(a));p.setZ(i,p.getZ(i)+bunch*cos(a));
      }
      if (softFigure && c !== skin && b !== head && r > 0.045) {
        const y = p.getY(i),
          a = Math.atan2(p.getX(i), p.getZ(i));
        const fold =
          (b === spine ? .0034+.0041*Math.exp(-(((y-.78)/.14)**2)) : 0.0026) * Math.sin(3 * a + 9 * y) * Math.sin(37 * y + Math.sin(a) * 1.2);
        p.setX(i, p.getX(i) + Math.sin(a) * fold);
        p.setZ(i, p.getZ(i) + Math.cos(a) * fold);
      }
    }
    geo.computeVertexNormals();
    if (collectible) {
      // 车缝线在正面，首尾两列同位置的法线也必须连续。
      const n = geo.attributes.normal,
        end = n.count - profile.length;
      for (let j = 0; j < profile.length; j++) {
        const a = new T.Vector3()
          .fromBufferAttribute(n, j)
          .add(new T.Vector3().fromBufferAttribute(n, end + j))
          .normalize();
        n.setXYZ(j, a.x, a.y, a.z);
        n.setXYZ(end + j, a.x, a.y, a.z);
      }
    }
    add(geo, c, b, x, 0, z, 1, 1, 1, 0, 0, 0, blend);
  }
  const bare = look.top === 'bare',
    base = bare ? skin : look.top === 'stripe' ? '#fffaf3' : shirt;
  const trunk = look.bottom === 'trunks',
    shorts = ['shorts', 'sportshorts'].includes(look.bottom);
  const pant = ['wide', 'pants', 'jeans', 'overalls','cargo','jog'].includes(look.bottom),
    wide = look.bottom === 'wide';
  const sleeveless = bare || ['tank', 'jersey', 'swim','coast'].includes(look.top),
    tee = ['tee', 'polo'].includes(look.top);
  const hem = tint(base, collectible ? 0.82 : softFigure ? 0.74 : 0.81);
  if (traveler) {
    boots({T,look,hips,legs,knees,feet,form,oval,tube,tint,add});
    wander({T,look,skin,hips,spine,arms,hands,elbows,form,oval,tube,tint,add,mitten});
  } else {
  if (softFigure && pant) {
    oval(hips, pants, 0, 0.665, 0, 0.137, 0.036, 0.054);
  } else if (softFigure && (trunk || shorts)) {
    form(hips, pants, 0, 0, [
      [0.599, 0],
      [0.606, 0.108, 0.063],
      [0.63, 0.157, 0.085],
      [0.666, 0.171, 0.09],
      [0.693, 0.163, 0.085],
      [0.704, 0],
    ]);
  } else oval(hips, pants, 0, 0.681, 0, 0.158, 0.084, 0.088);
  form(spine, skin, 0, 0, [
    [1.1, 0.064],
    [1.16, softFigure ? 0.065 : 0.06],
    [1.232, 0.065],
    [1.24, 0],
  ]);
  form(
    spine,
    base,
    0,
    0,
    [
      [0.665, 0],
      [0.667, 0.157, 0.109],
      [0.679, collectible ? 0.18 : 0.175, 0.125],
      [0.709, 0.177, 0.125],
      ...(softFigure
        ? [
            [0.727, 0.173, 0.122],
            [0.744, 0.174, 0.121],
            [0.751, 0.17, 0.123],
          ]
        : []),
      [0.76, 0.166, 0.119],
      [0.775,.168,.121],[.794,.167,.12],[.817,.164,.118],
      [0.84, collectible ? 0.164 : 0.159, 0.119],
      [0.98, 0.168, 0.126],
      [1.06, softFigure ? 0.191 : 0.176, 0.116],
      [1.106, collectible ? 0.177 : softFigure ? 0.171 : 0.165, 0.098],
      [1.132, collectible ? 0.147 : softFigure ? 0.14 : 0.13, 0.086],
      [1.15, softFigure ? 0.079 : 0.074, 0.069],
      [softFigure ? 1.138 : 1.15, 0],
    ],
    [hips, 0.754, 0.091],
  );
  if (!bare) {
    form(spine, hem, 0, 0, [
      [1.133, softFigure ? 0.108 : 0.099, softFigure ? 0.09 : 0.083],
      [1.144, softFigure ? 0.099 : 0.091, softFigure ? 0.089 : 0.081],
      [1.152, softFigure ? 0.086 : 0.078, softFigure ? 0.08 : 0.073],
      [softFigure ? 1.16 : 1.154, 0.061, 0.061],
    ]);
    form(hips, hem, 0, 0, [
      [0.674, collectible ? 0.178 : 0.172, 0.123],
      [0.681, collectible ? 0.181 : 0.177, 0.127],
      [0.689, collectible ? 0.181 : 0.178, 0.127],
    ]);
  }
  if (collectible && look.top === 'tee') {
    // 小幅海上日出刺绣。与上衣共用骨骼和材质。
    const cream = '#fff3d8';
    oval(spine, '#ffb651', 0.073, 1.015, 0.113, 0.012, 0.012, 0.003, 0, 0.29);
    for (let row = 0; row < 2; row++) {
      const path = [];
      for (let j = 0; j <= 6; j++) {
        const x = 0.046 + 0.009 * j;
        path.push([
          x,
          1.002 - 0.009 * row + 0.003 * Math.sin(j * 1.73),
          0.125 * Math.sqrt(1 - (x / 0.18) ** 2) + 0.004,
        ]);
      }
      tube(spine, cream, path, 0.0024);
    }
  }
  for (const [i, s] of side.entries()) {
    const x = s * (softFigure ? 0.091 : 0.084),
      a = s * 0.196,
      l = legs[i],
      k = knees[i],
      f = feet[i],
      arm = arms[i],
      el = elbows[i],
      hand = hands[i];
    const cuff = wide ? 0.098 : pant ? (collectible ? 0.076 : 0.072) : 0.054;
    form(
      l,
      pant ? pants : skin,
      x,
      0,
      [
        [0.099, 0],
        [0.114, cuff],
        [0.162, cuff],
        ...(softFigure && pant
          ? [
              [0.18, cuff + 0.002],
              [0.201, cuff],
            ]
          : []),
        [0.244, wide ? 0.096 : 0.072],
        [0.315, softFigure && pant ? cuff : 0.071],
        [0.35, softFigure && pant ? cuff : 0.071],
        [.366,pant?cuff:.071],[.381,pant?cuff+.003:.073],[.399,pant?cuff+.002:.074],
        [0.42, wide?.088:.076],
        [0.49, wide?.089:.08],
        [0.59, softFigure && !pant ? 0.07 : 0.087],
        [0.661, softFigure && !pant ? 0.069 : 0.084],
        [0.7, softFigure && !pant ? 0.06 : 0.073],
        [0.712, 0],
      ],
      [k, 0.38, 0.09],
    );
    if (pant)
      form(k, tint(pants, look.bottom === 'jeans' ? 1.38 : 0.86), x, 0, [
        [0.129, cuff + 0.002],
        [0.138, cuff + 0.004],
        [0.157, cuff + 0.003],
        [0.163, cuff],
      ]);
    if (shorts || trunk)
      form(l, pants, x, 0, [
        [trunk ? 0.572 : 0.446, 0.068],
        [trunk ? 0.575 : 0.45, 0.087],
        [0.61, 0.087],
        ...(softFigure ? [[0.66, 0.084]] : []),
        [0.695, 0.077],
      ]);
    if (look.bottom === 'sportshorts')
      tube(
        l,
        '#fff7ea',
        [
          [x + s * 0.084, 0.46, 0],
          [x + s * 0.086, 0.56, 0],
          [x + s * 0.08, 0.67, 0],
        ],
        0.006,
      );
    if (collectible) oval(spine, base, s * 0.127, 1.07, 0, 0.072, 0.059, 0.067, -s * 0.29);
    else if (softFigure) oval(spine, base, s * 0.137, 1.075, 0, 0.072, 0.056, 0.068, -s * 0.4);
    else oval(arm, base, a * 0.91, 1.077, 0, 0.075, 0.057, 0.068);
    const armColor =  sleeveless || tee ? skin : base;
    form(
      arm,
      armColor,
      a,
      0,
      [
        [0.684, 0],
        [0.69, 0.044],
        [0.725, 0.044],
        [0.786, 0.05],
        [0.835, 0.055],
        [0.856,.054],[0.873,.055],[.882,.056],[.901,.055],
        [0.93, 0.054],
        ...(softFigure && tee
          ? collectible
            ? [
                [0.986, 0.057],
                [1.032, 0.047],
                [1.045, 0],
              ]
            : [[1.018, 0]]
          : [
              [1.022, 0.059],
              [1.101, 0.059],
              [softFigure ? 1.126 : 1.135, 0.04],
              [softFigure ? 1.132 : 1.148, 0],
            ]),
      ],
      [el, 0.882, 0.08],
    );
    if (!sleeveless && tee) {
      const low = collectible ? 0.967 : tee ? 0.955 : 0.945;
      form(arm, base, a, 0, [
        [low, 0.057],
        [low + 0.002, collectible ? 0.076 : 0.071],
        [1.008, collectible ? 0.078 : 0.072],
        [1.086, collectible ? 0.077 : 0.071],
        [1.114, 0.064],
        [softFigure ? 1.126 : 1.136, 0.046],
        [softFigure ? 1.135 : 1.149, 0.018],
        [softFigure ? 1.138 : 1.15, 0],
      ]);
      form(arm, hem, a, 0, [
        [low, collectible ? 0.077 : 0.072],
        [low + 0.013, collectible ? 0.077 : 0.072],
      ]);
    } else if (!sleeveless) {
      form(el, hem, a, 0, [
        [0.708, 0.05],
        [0.746, 0.051],
      ]);
      if (look.top === 'stripe')
        for (const y of [0.78, 0.885, 0.99])
          form(y < 0.87 ? el : arm, shirt, a, 0, [
            [y, 0.059],
            [y + 0.029, 0.059],
          ]);
    }
    if (softFigure) mitten(hand, a, s, skin, form, oval, tint);
    else {
      oval(hand, skin, a, 0.653, 0.006, 0.052, 0.079, 0.057);
      oval(hand, skin, a - s * 0.029, 0.671, 0.05, 0.027, 0.042, 0.025, -s * 0.32);
    }
    // 旧鞋款、手表、手提包在新的踝关节和腕关节上随动。
    const copy = (m, b, x, y, z, sx, sy, sz) =>
      add(
        m.geometry,
        m.material.color,
        b,
        x,
        y,
        z,
        m.scale.x * sx,
        m.scale.y * sy,
        m.scale.z * sz,
        m.rotation.x,
        m.rotation.y,
        m.rotation.z,
      );
    if (softFigure && ['sneaker','hightop','canvas','loafer','boots'].includes(look.shoe)) {
      const formal=look.shoe==='loafer'||look.shoe==='boots';
      form(f, formal?'#2c2122':'#efece7', x, 0.035, [
        [0.002, 0],
        [0.004, 0.068, 0.131],
        [0.012, 0.078, 0.143],
        [0.036, 0.079, 0.144],
        [0.044, 0.077, 0.143],
        [0.045, 0.069, 0.133],
      ]);
      if (collectible) {
        form(f, formal?'#694632':'#d7cdbd', x, 0.035, [
          [0.017, 0.0795, 0.1445],
          [0.022, 0.0795, 0.1445],
        ]);
        oval(f, tint(look.shoeColor || '#fff', 0.83), x, 0.111, 0.092, 0.055, 0.018, 0.062, 0, 0, 0.44);
        for (const sign of [-1, 1])
          tube(
            f,
            tint(look.shoeColor || '#fff', 0.73),
            [
              [x + 0.063 * sign, 0.078, 0.092],
              [x + 0.075 * sign, 0.064, 0.026],
              [x + 0.058 * sign, 0.104, -0.05],
            ],
            0.0035,
          );
      }
      form(f, look.shoeColor || '#fff', x, 0.034, [
        [0.039, 0.076, 0.141],
        [0.062, 0.076, 0.139],
        [0.086, 0.073, 0.134],
        [0.105, 0.07, 0.115, -0.013],
        [0.128, 0.069, 0.094, -0.031],
        [0.15, 0.064, 0.076, -0.037],
        [0.154, 0.053, 0.062, -0.037],
        [0.15, 0],
      ]);
    } else
      for (const m of oldLegs[i].children.slice(parts.shoes[i])) {
        const p = m.position;
        copy(m, f, x + p.x * 0.91, (p.y + 0.53) * 1.02, p.z * 0.93, 0.91, 1.02, 0.93);
      }
    if(look.bottom==='cargo'){
      const patch=tint(pants,1.12),flap=tint(pants,1.49),cloth=tint(pants,.63);
      const tab=(c,y,w,h,z)=>add(new RoundedBoxGeometry(w,h,.02,2,.005),c,l,x+s*.033,y,z,1,1,1,0,s*.42,.033*s);
      tab(cloth,.505,.099,.111,.069);tab(patch,.505,.091,.102,.072);tab(flap,.547,.099,.032,.079);
      for(let d of [-1,1])oval(l,'#bea175',x+s*.033+d*.026,.551,.091-d*s*.012,.006,.006,.004);
      tube(l,cloth,[[x-s*.043,.483,.073],[x,.483,.09],[x+s*.038,.482,.079]],.002);
    }
    if (look.shoe==='boots'){
      const leather=look.shoeColor||'#59382c';
      form(f,leather,x,-.002,[[.077,.078,.10],[.138,.085,.089],[.211,.087,.089],[.228,.089,.09],[.237,.06,.06]]);
      form(f,tint(leather,.47),x,0,[[.215,.092,.094],[.235,.092,.095],[.237,.087,.085]]);
      for(let j=0;j<4;j++){
        const y=.128+j*.023,z=.084-Math.abs(.15-y)*.08;
        for(const side of [-1,1]){
          oval(f,'#d9a059',x+side*.038,y,z,.009,.009,.009);
          tube(f,'#30211d',[[x+side*.038,y,z],[x,y+.008,z+.016],[x-side*.038,y+.02,z]],.004);
        }
      }
    }else if(look.shoe==='loafer'){
      tube(f,tint(look.shoeColor,.6),[[x-.063,.082,.094],[x,.129,.081],[x+.063,.082,.094]],.013);
      tube(f,'#cf995c',[[x-.027,.129,.079],[x,.138,.082],[x+.027,.129,.079]],.004);
    }
    if (['sneaker', 'hightop', 'canvas'].includes(look.shoe)) {
      for (let j = 0; j < 3; j++)
        tube(
          f,
          '#fdfbf5',
          [
            [x - 0.046, 0.126 - j * 0.007, 0.075 + j * 0.02],
            [x, 0.139 - j * 0.007, 0.075 + j * 0.02],
            [x + 0.046, 0.126 - j * 0.007, 0.075 + j * 0.02],
          ],
          collectible ? 0.006 : 0.005,
        );
    }
    for (const m of oldArms[i].children.slice(parts.wrist[i])) {
      const p = m.position;
      copy(m, p.y < -0.36 ? hand : el, a + p.x, 0.697 + (p.y + 0.265) * 1.19, p.z * 0.78, 0.82, 0.9, 0.82);
    }
  }
  if (expressive) craft({T,look,head,spine,arms,elbows,hips,base,form,oval,tube,tint,add,cy:1.397});
  if (expressive) tailor({T,look,skin,base,hips,spine,legs,arms,feet,elbows,form,oval,tube,tint,add});
  if(enriched)outfitter(T,look,spine,arms,feet,legs,add,tint);
  if(pack)daypack(T,look,pack,add,tint);
  for (const m of inner.children) {
    if(pack&&parts.pack?.includes(m))continue;
    if(enriched&&look.top==='hoodie'&&m.position.y===.93&&m.position.z===.155)continue;
    if(expressive && ['jersey','tank','swim'].includes(look.top)&&parts.front.includes(m))continue;
    if(expressive && look.bag==='backpack' && m.position.z===.155 && Math.abs(m.position.x)===.12)continue;
    if (expressive && ['pleated','skirt','longskirt'].includes(look.bottom) && m.geometry?.type==='CylinderGeometry' && m.position.y<=.52 && m.position.z===0) continue;
    if (
      !m.isMesh ||
      m === parts.torso ||
      (look.top === 'tee' && m.geometry.type === 'TorusGeometry' && m.position.z === 0.1)
    )
      continue;
    if (
      softFigure &&
      ['shorts', 'sportshorts', 'trunks'].includes(look.bottom) &&
      m.position.y === 0.55 &&
      m.position.z === 0
    )
      continue;
    const p = m.position,
      b = p.y < 0.61 ? hips : spine;
    add(
      m.geometry,
      m.material.color,
      b,
      p.x * 0.74,
      p.y * 1.13,
      p.z * 0.86,
      m.scale.x * 0.74,
      m.scale.y * 1.13,
      m.scale.z * 0.86,
      m.rotation.x,
      m.rotation.y,
      m.rotation.z,
    );
  }
  }
  const cy = 1.397,
    face = look.face,
    fw = faceProfile(face).width;
  if (collectible) portrait(T, head, look, skin, hair, cy, fw, add, oval, tube, tint, inside => {eyePart=inside;},inside=>{lipPart=inside;});
  else {
    const chin = face === 'heart' ? 0.068 : face === 'square' ? 0.121 : 0.092;
    form(
      head,
      skin,
      0,
      0,
      softFigure
        ? [
            [1.196, 0],
            [1.201, chin * 0.42, 0.056, 0.013],
            [1.216, chin * 0.84, 0.097, 0.017],
            [1.239, fw * 0.126, 0.132, 0.018],
            [1.267, fw * 0.159, 0.154, 0.013],
            [1.304, fw * 0.181, 0.174, 0.006],
            [1.349, fw * 0.194, 0.186],
            [1.397, fw * 0.197, 0.19],
            [1.445, fw * 0.194, 0.187],
            [1.495, fw * 0.177, 0.172],
            [1.541, fw * 0.144, 0.143],
            [1.578, fw * 0.099, 0.098],
            [1.599, fw * 0.049, 0.055],
            [1.605, 0],
          ]
        : [
            [1.196, 0],
            [1.203, chin * 0.57, 0.067, 0.016],
            [1.22, chin, 0.112, 0.018],
            [1.25, fw * 0.15, 0.145, 0.014],
            [1.282, fw * 0.177, 0.168, 0.008],
            [1.33, fw * 0.192, 0.184],
            [1.398, fw * 0.199, 0.19],
            [1.47, fw * 0.19, 0.18],
            [1.535, 0.152, 0.147],
            [1.582, 0.092, 0.096],
            [1.604, 0],
          ],
    );
    const front = (x, y) => 0.19 * Math.sqrt(Math.max(0.05, 1 - (x / (0.2 * fw)) ** 2 - ((y - cy) / 0.224) ** 2));
    const ink = '#291f20',
      lip = '#773d35',
      eye = look.eyes,
      br = look.brows;
    for (const s of side) {
      oval(
        head,
        skin,
        s * (softFigure ? 0.201 : 0.192) * fw,
        cy - 0.032,
        softFigure ? 0.077 : -0.004,
        0.036,
        0.052,
        0.036,
      );
      oval(
        head,
        tint(skin, softFigure ? 0.88 : 0.78),
        s * (softFigure ? 0.214 : 0.204) * fw,
        cy - 0.034,
        softFigure ? 0.107 : 0.023,
        0.015,
        0.025,
        0.009,
      );
      const x = s * 0.072 * fw,
        y = cy - 0.021,
        z = front(x, y) + 0.004;
      const stroke = (c, y, w, h, tilt, r) =>
        tube(
          head,
          c,
          [-1, -0.5, 0, 0.5, 1].map((t) => {
            const u = x + s * t * w,
              v = y + h * (1 - t * t) + tilt * t;
            return [u, v, front(u, v) + 0.004];
          }),
          r,
        );
      if (eye === 'sleepy' || eye === 'smile')
        stroke(ink, y - 0.006, 0.024, eye === 'smile' ? 0.014 : 0, -0.002, 0.005);
      else {
        const big = eye === 'big' || eye === 'round',
          h = big ? 0.033 : 0.023;
        if (eye === 'round') oval(head, '#fff9ec', x, y, z, 0.035, 0.036, 0.013, 0, s * 0.35);
        oval(
          head,
          ink,
          x,
          y,
          z + 0.006,
          big ? 0.024 : 0.017,
          h,
          0.011,
          eye === 'cat' ? s * 0.48 : eye === 'droop' ? -s * 0.45 : 0,
          s * 0.34,
        );
        oval(head, '#fff', x - 0.004, y + h * 0.38, z + 0.017, 0.0055, 0.0055, 0.004);
        if (eye === 'lash') stroke(ink, y + 0.016, 0.023, 0.005, 0.006, 0.0038);
      }
      if (br !== 'none')
        stroke(
          hair,
          cy + 0.034,
          br === 'short' ? 0.022 : 0.03,
          br === 'arch' ? 0.013 : 0.005,
          br === 'sharp' ? 0.012 : br === 'worried' ? -0.012 : -0.002,
          br === 'thick' ? 0.009 : softFigure ? 0.0075 : 0.005,
        );
      if (look.blush)
        oval(
          head,
          '#f3aa94',
          s * 0.111 * fw,
          cy - 0.065,
          softFigure ? 0.145 : 0.146,
          0.029,
          0.012,
          0.005,
          0,
          s * 0.65,
          0.27,
        );
      if (look.freckles)
        for (const [u, h] of [
          [0.105, 0.052],
          [0.125, 0.05],
          [0.118, 0.064],
        ])
          oval(head, '#ad674a', s * u * fw, cy - h, front(u * fw, cy - h) + 0.003, 0.0038, 0.0038, 0.004);
    }
    oval(head, skin, 0, cy - 0.057, 0.183, 0.014, 0.012, 0.014);
    const mouth = look.mouth,
      my = cy - 0.098;
    if (['grin', 'o', 'tongue'].includes(mouth)) {
      oval(head, lip, 0, my, 0.174, mouth === 'o' ? 0.014 : 0.032, 0.019, 0.008, 0, 0, 0.4);
      if (mouth === 'grin') oval(head, '#fffefa', 0, my + 0.008, 0.182, 0.026, 0.008, 0.004);
      if (mouth === 'tongue') oval(head, '#f98081', 0, my - 0.013, 0.18, 0.018, 0.012, 0.005);
    } else {
      tube(
        head,
        lip,
        [-1, -0.5, 0, 0.5, 1].map((t) => [
          t * 0.035,
          my + (mouth === 'flat' ? 0 : mouth === 'cat' ? Math.abs((2 * t) % 2) * -0.009 : t * t * 0.012),
          0.177,
        ]),
        0.004,
      );
    }
  }
  // 发际线随方位向耳后下落，后脑的体积和刘海独立，帽子压低头顶的发束。
  const hs = look.hairStyle,
    bob = ['long', 'bob'].includes(hs),
    buzz = ['buzz', 'elder'].includes(hs);
  const cap = parts.covered,
    dome = new T.SphereGeometry(
      1,
      softFigure ? 32 : 40,
      softFigure ? 14 : 18,
      0,
      2 * PI,
      0,
      softFigure ? PI * 0.999 : PI,
    ),
    p = dome.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const a = Math.atan2(p.getX(i), p.getZ(i)),
      t = Math.acos(Math.min(1, p.getY(i))) / (softFigure ? PI * 0.999 : PI);
    const angle =
      t *
      ((cap ? 1.29 : softFigure && bob ? 0.895 : 1.03) +
        1.31 * (1 - T.MathUtils.smoothstep(cos(a), -0.62, 0.83)));
    const w = cap || buzz ? 0.205 : 0.218;
    const radius = w * (1 - 0.28 * T.MathUtils.smoothstep(angle, 1.87, 2.39));
    p.setXYZ(
      i,
      sin(angle) * sin(a) * radius * (1 + (Math.min(1,fw)-1)*T.MathUtils.smoothstep(angle, .75, 1.7)),
      cos(angle) * (cap || buzz ? 0.209 : 0.233),
      sin(angle) * cos(a) * radius - 0.012,
    );
  }
  dome.computeVertexNormals();
  add(dome, hair, head, 0, cy, 0);
  hairPart=true;
  if (softFigure) {if(hs==='isle'&&!cap)plume(T,head,hair,cy,add,oval,tube,tint);else locks(T, head, enriched&&look.helmet?'buzz':hs, hair, cy, cap, add, oval, tint);
    if(enriched&&!cap)hairInk(T,look,head,cy,add,tint);
    hairPart=false;}
  else {
    for (const s of side) {
      if (bob) {
        const h = hs === 'long' ? 0.22 : 0.151;
        oval(head, hair, s * 0.166, cy - 0.068, -0.066, 0.059, h, 0.131, -s * 0.09);
        oval(head, tint(hair, 1.09), s * 0.176, cy - 0.049, 0.058, 0.036, h * 0.9, 0.062, s * 0.1);
      } else if (!buzz) oval(head, hair, s * 0.18, cy + 0.046, 0.044, 0.029, 0.069, 0.06, -s * 0.17);
    }
    if (bob)
      oval(
        head,
        hair,
        0,
        cy - (hs === 'long' ? 0.131 : 0.051),
        -0.139,
        0.196,
        hs === 'long' ? 0.248 : 0.171,
        0.096,
      );
    if (!cap && !buzz) {
      if (hs === 'twinbun')
        for (const s of side) oval(head, hair, s * 0.164, cy + 0.183, -0.044, 0.08, 0.083, 0.08);
      if (hs === 'mid' || bob) {
        for (const s of side)
          oval(head, tint(hair, 1.06), s * 0.093, cy + 0.143, 0.106, 0.127, 0.062, 0.088, -s * 0.62);
      } else if (!['curly', 'spiky', 'twinbun', 'bun', 'pony', 'twin', 'braid'].includes(hs)) {
        const slope = hs === 'side' ? 0.59 : 0.29;
        oval(head, hair, 0.034, cy + 0.164, 0.105, 0.17, 0.069, 0.09, slope);
        oval(head, tint(hair, 1.1), -0.048, cy + 0.159, 0.129, 0.126, 0.052, 0.066, slope + 0.16);
        oval(head, hair, -0.128, cy + 0.115, 0.085, 0.067, 0.077, 0.066, -0.42);
        if (hs === 'short') oval(head, tint(hair, 1.07), 0.051, cy + 0.211, 0.036, 0.104, 0.04, 0.066, 0.33);
      }
    }
  }
  if (softFigure && look.hat === 'cap' && !look.helmet) {
    const color = look.hatColor || '#2b3a55';
    form(head, color, 0, -0.008, [
      [cy + 0.044, 0.206, 0.205],
      [cy + 0.05, 0.223, 0.223],
      [cy + 0.104, 0.218, 0.221],
      [cy + 0.14, 0.195, 0.198],
      [cy + 0.176, 0.15, 0.156],
      [cy + 0.208, 0.094, 0.098],
      [cy + 0.22, 0],
    ]);
    oval(head, color, 0, cy + 0.057, 0.202, 0.184, 0.017, 0.111, 0, 0, 0.14);
    oval(head, color, 0, cy + 0.216, 0, 0.019, 0.013, 0.019);
    tube(
      head,
      tint(color, 1.34),
      [
        [-0.076, cy + 0.09, 0.195],
        [0, cy + 0.102, 0.211],
        [0.076, cy + 0.09, 0.195],
      ],
      0.004,
    );
  }
  if(expressive)accessories(T,look,head,spine,elbows[0],cy,add,oval,tube);
  if(enriched&&look.helmet)roadHelmet(T,look,head,cy,add,tint);
  for (const m of parts.headwear) {
    if(enriched&&look.helmet&&!parts.glasses.includes(m))continue;
    if (softFigure && look.hat === 'cap' && !look.helmet && parts.capPieces?.includes(m)) continue;
    const p = m.position,
      isGlasses = parts.glasses.includes(m),
      sc = isGlasses ? 0.71 : cap ? 0.72 : 0.68;
    add(
      m.geometry,
      m.material.color,
      head,
      p.x * sc,
      cy + p.y * sc + (isGlasses ? -0.02 : 0.005),
      p.z * sc,
      m.scale.x * sc,
      m.scale.y * sc,
      m.scale.z * sc,
      m.rotation.x,
      m.rotation.y,
      m.rotation.z,
    );
  }
  const geo = new T.BufferGeometry();
  for (const [name, data, size] of [
    ['position', pos, 3],
    ['normal', normal, 3],
    ['color', color, 3],
    ['skinWeight', weights, 4],
  ])
    geo.setAttribute(name, new T.Float32BufferAttribute(data, size));
  geo.setAttribute('skinIndex', new T.Uint16BufferAttribute(joints, 4));
  geo.setIndex(index);
  if (!materials.has(T)) {
    const m = new T.MeshStandardMaterial({ vertexColors: true, roughness: softFigure ? 0.85 : 0.66 });
    m.userData.toy = true;
    materials.set(T, m);
  }
  const mesh = new T.SkinnedMesh(geo, materials.get(T));
  mesh.name = '鹭岛手办';
  mesh.castShadow = mesh.receiveShadow = true;
  mesh.add(hips);
  g.add(mesh);
  mesh.updateMatrixWorld(true);
  mesh.bind(new T.Skeleton(bones));
  mesh.frustumCulled = false;
  const phone = new T.Mesh(
    new T.BoxGeometry(0.082, 0.157, 0.014),
    new T.MeshStandardMaterial({ color: '#253747' }),
  );
  phone.visible = false;
  phone.position.set(-0.03, -0.092, -0.047);
  phone.rotation.x = 2.49;
  hands[1].add(phone);
  const rig = { style:look.top, pack, eyelids, fringe, tail, hips, spine, head, arms, legs, elbows, knees, hands, fingers, feet, phone };
  g.userData = {
    av: true, rig,
    look,
    arms,
    legs,
    head,
    inner: mesh,
    pose: (name, t, steer, gait) => pose(rig, name, t, steer, gait),
    grip: gripControls(T, rig, mesh),
    disposeRig() {
      mesh.skeleton.dispose();
      geo.dispose();
      phone.geometry.dispose();
      phone.material.dispose();
    },
  };
  pose(rig, look.sit ? (look.helmet ? 'bike' : 'sit') : 'idle', 0);
  return g;
}

// t 为步态相位或动作秒数，s 为方向盘/车把转角。
export function pose(r, name, t = 0, s = 0, gait = 0) {
  const run = name === 'run',
    moving = run || name === 'walk',
    bike = name === 'bike',
    car = name === 'drive',
    sit = car || bike || name === 'sit';
  const wave = name === 'wave',
    phone = name === 'phone',
    jump = name === 'jump';
  if(r.pack)r.pack.scale.setScalar(sit?.01:1);
  r.phone.visible = phone;
  if (r.eyelids) {
    const clock = (globalThis.performance?.now() || 0)*.001 + r.eyelids.id*.725;
    const blink = Math.min(clock % 4.37, Math.abs(clock % 10.2 - 7.4));
    r.eyelids.scale.y = 1 - .94 * Math.max(0,1-Math.abs(blink-.082)/.082);
    if (r.tail===undefined) r.tail=r.head.getObjectByName('locks')||null;
    followMotion(r,clock,t,moving,run,jump,sit,wave);
  }
  r.hips.position.y = sit ? 0.55 : bodyHeight(0.665) + (moving ? Math.abs(sin(t)) * (run ? 0.044 : 0.022) : 0);
  r.spine.rotation.set(
    bike ? 0.26 : car ? -0.07 : phone ? 0.08 : run ? 0.18 : moving ? 0.05 : 0,
    moving ? 0.135 * sin(t) : sit ? s * 0.16 : 0,
    bike ? -s * 0.18 : 0,
  );
  r.head.rotation.set(
    phone ? 0.36 : bike ? -0.19 : run ? -0.12 : sit ? 0 : .058,
    sit ? s * 0.25 : wave ? 0.12 : 0,
    moving ? .03*sin(t) : 0.025 * sin(2 * t),
  );
  for (let i = 0; i < 2; i++) {
    const side = i ? 1 : -1,
      stride = sin(t) * side,
      flex = Math.max(0, -side * cos(t)); // 往前迈的那条腿才弯膝抬脚（原来反了，像太空步）
    const knee = moving
      ? 0.12 + flex * (run ? 1.38 : 0.69)
      : jump
        ? i
          ? 0.85
          : 0.38
        : sit
          ? bike
            ? 1.22
            : car
              ? 0.98
              : 1.48
          : .095;
    const hip = moving
      ? stride * (run ? 0.83 : 0.51) - knee * 0.36
      : jump
        ? i
          ? -1
          : 0.19
        : sit
          ? bike
            ? -1.36
            : car
              ? -1.37
              : -1.5
          : -.055;
    r.legs[i].rotation.set(hip, 0, bike ? side * 0.22 : 0);
    r.knees[i].rotation.x = knee;
    r.legs[i].rotation.z += !sit && !jump ? side*(moving?.035:.064) : 0;
    r.feet[i].rotation.x = sit ? -(hip + knee) * 0.65 : moving ? -stride * 0.24 : 0;
    let a = moving ? -stride * (run ? 0.83 : 0.49) + (run ? 0.56 : 0.14) : jump ? -0.35 : sit ? -0.27 : 0.05;
    let e = moving ? (run ? -1.23 : -0.32) : jump ? -0.36 : sit ? -0.95 : -0.14;
    let z = side * (jump ? 1.05 : softFigure && !sit ? (moving ? 0.19 : collectible ? 0.21 : 0.37) : 0.091),
      y = 0,
      w = 0;
    if (bike || car) {
      a = (bike ? -0.82 : -1.03) - side * s * (bike ? 0.35 : 0.74);
      e = bike ? -0.43 : -0.97 + side * s * 0.27;
      z = side * (car ? 0.02 : 0.12);
      y = (car ? -side * 0.17 : 0) - s * 0.35;
    }
    if (wave && i === 1) {
      a = -0.23;
      z = 2.23 + 0.22 * sin(t * 8);
      e = -0.37;
      w = 0.96 + 0.36 * sin(t * 8);
    }
    if (phone && i === 1) {
      a = -0.69;
      z = 0.03;
      e = -1.95;
      y = -0.16;
    }
    r.arms[i].rotation.set(a, y, z);
    r.elbows[i].rotation.set(e, 0, w);
    if (name==='idle' && r.style){
      const suit=r.style==='suit'||r.style==='blazer',cool=r.style==='block';
      r.elbows[i].rotation.x= suit?-.33:cool? (i?-.76:-.44):-.31;
      r.arms[i].rotation.x=(suit?.19:cool?(i?.275:.32):.164)+.026*sin(t*2+side);
      r.arms[i].rotation.z=side*(suit?.195:cool&&i?.36:.22);
      if(cool&&i)r.elbows[i].rotation.z=-.165;
      r.legs[i].rotation.z+=side*(cool?.101:suit?-.04:.023);
      r.spine.rotation.z=(cool?.055:suit?-.018:.009)*sin(t*.4+.9);
      r.spine.rotation.y= (suit?-.094:cool?.15:0)+.019*sin(t*1.61);
      r.head.rotation.y=-r.spine.rotation.y*.7;
    }
    if (name==='idle'&&r.style==='wander'){
      r.arms[i].rotation.set(.035,0,side*(.442+.014*sin(t*2)));
      r.elbows[i].rotation.set(-.10,0,side*.035);
      r.legs[i].rotation.z=side*.067;
      r.head.rotation.set(.023,.052*sin(t*1.5),.029);
    }
    if(r.fingers){
      r.fingers[i].rotation.z=0;
      r.hands[i].quaternion.identity();
    }
    r.hands[i].rotation.z = wave && i ? 0.19 * sin(t * 8) : 0;
  }
  if (gait && moving) groundStride(r, t, gait, run);
}

// 只用于城市里步行、奔跑。支撑脚在角色坐标下反向走过实际位移，
// 抬脚后从脚尖蹬地过渡到脚跟落地。用两段腿长反解髋、膝、踝。
function groundStride(r,t,gait,run) {
  const A=run?.75:PI/2, span=gait*A, beat=sin(t);
  const dip=run?.076:.01, lift=run?.124:-.052*(span/.30)**2;
  const pelvis=bodyHeight(.665)-dip+lift*beat*beat;
  r.hips.position.y=pelvis;
  r.spine.rotation.z=(run?.034:.019)*cos(t);
  r.spine.rotation.y*=.66;
  r.head.rotation.y=-r.spine.rotation.y*.74;
  for(let i=0;i<2;i++) {
    const phase=t+(i?0:PI);
    const u=phase-2*PI*Math.floor((phase+PI)/(2*PI));
    const m=Math.abs(u), back=u>0;
    const p=Math.max(0,(m-A)/(PI-A)), roll=Math.min(1,m/A)**4;
    const stride=m<=A?gait*m:span*(1-p)*(1+p*(run?2.54:1.84));
    const z=back?-stride:stride;
    const swing=sin(p*PI*.5);
    const pitch=roll*(1-swing)*(back?.35:-.235)+swing*(back?.32:-.11)*(1-p);
    const h=Math.sin(Math.abs(pitch))*(back?.155:.09)+.104*cos(pitch)+
        swing*((run?.205:.065)+(1-p)*(back?(run?.26:.094):.022));
    const dy=pelvis-h,l=-r.knees[i].position.y,k=-r.feet[i].position.y;
    const knee=Math.acos(Math.max(-1,Math.min(.999,(dy*dy+z*z-l*l-k*k)/(2*l*k))));
    const hip=Math.atan2(-z,dy)-Math.atan2(k*sin(knee),l+k*cos(knee));
    r.legs[i].rotation.x=hip;
    r.knees[i].rotation.x=knee;
    r.feet[i].rotation.x=pitch-hip-knee;
    r.arms[i].rotation.z*=.77;
    if (!run)r.arms[i].rotation.x=.15+(r.arms[i].rotation.x-.14)*.68;
  }
}

// 把方向盘或车把的两处握点转到肩膀局部坐标。余弦定理求肘的位置，手背随车把转向。
function gripControls(T, rig, mesh) {
  const target = new T.Vector3(),
    down = new T.Vector3(0, -1, 0),
    axis = new T.Vector3(),
    bend = new T.Vector3(),
    elbow = new T.Vector3(),
    q = new T.Quaternion();
  return (wheel, bike, turn) => {
    if (!wheel) return;
    wheel.updateWorldMatrix(true, false);
    mesh.updateWorldMatrix(true, true);
    for (let i = 0; i < 2; i++) {
      const s = i ? 1 : -1,
        arm = rig.arms[i],
        forearm = rig.elbows[i];
      target.setFromMatrixPosition(wheel.matrixWorld);
      mesh.worldToLocal(target);
      target.x += s * (bike ? 0.292 : 0.157) * cos(turn);
      if (bike) target.z -= s * 0.29 * sin(turn);
      else target.y += s * 0.157 * sin(turn);
      mesh.localToWorld(target);
      arm.parent.worldToLocal(target);
      target.sub(arm.position);
      const len = target.length(),
        d = T.MathUtils.clamp(len, 0.09, 0.441 * stretch);
      axis.copy(target).normalize();
      bend.copy(down).addScaledVector(axis, -down.dot(axis)).normalize();
      const a = ((0.214 * stretch) ** 2 - (0.23 * stretch) ** 2 + d * d) / (2 * d);
      elbow
        .copy(axis)
        .multiplyScalar(a)
        .addScaledVector(bend, Math.sqrt(Math.max(0, (0.214 * stretch) ** 2 - a * a)));
      arm.quaternion.setFromUnitVectors(down, elbow.clone().normalize());
      forearm.quaternion.setFromUnitVectors(
        down,
        target.sub(elbow).normalize().applyQuaternion(q.copy(arm.quaternion).invert()),
      );
    }
  };
}
