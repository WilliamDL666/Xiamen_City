// 两套人物共用道具与按键检查。道具从骨骼读取握点，伞和纸袋保持竖直。
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {nearbyShopBusy} from './nearby_shops.js?v=1012';

export const textTarget = e => e.ctrlKey || e.altKey || e.metaKey || e.target?.closest?.('input,textarea,select,[contenteditable]');

export function unlocked(ctx) {
  return ctx.getMode?.()==='walk' && !ctx.cutscene && !ctx.sharedBike?.active && !ctx._cable?.ride && !ctx.garage?.open &&
    !ctx.avatar?.busy?.() && !nearbyShopBusy(ctx) &&
    !document.getElementById('xtitle') && !document.getElementById('load');
}

export function installPanelStyles() {
  if (document.getElementById('neighbourStyle')) return;
  const css = document.createElement('style');
  css.id = 'neighbourStyle';
  css.textContent = `
    .xneigh{--milk:var(--ui-cream,#fff9ee);--ink:var(--ui-ink,#372b27);--gold:#f69656;z-index:36;
      font:700 14px/1.5 "Microsoft YaHei",sans-serif;position:fixed;color:var(--ink);pointer-events:auto}
    .xneigh[hidden],.xneigh [hidden]{display:none!important}
    .xneigh button{display:inline-flex;align-items:center;justify-content:center;gap:6px;
      min-height:38px;padding:6px 12px;color:inherit;background:var(--milk);border:1.5px solid #cf9e6c;
      border-radius:14px;box-shadow:0 3px #b48761;cursor:pointer;white-space:nowrap;font:inherit;touch-action:manipulation}
    .xneigh button:is(:focus-visible,:hover){background:#ffe4ae;outline:2px solid #da721c;outline-offset:2px}
    .xneigh button:active{transform:translateY(2px);box-shadow:none}
    .xneigh button.accent{background:#ffab60;color:#3d1c0b;border-color:#bb652c}
    .xneigh button:disabled{color:#785b47;background:#f4e3cb;cursor:default}
    .xneigh kbd{background:#FFE5BC;border-radius:6px;padding:2px 6px;font:bold 13px system-ui}
    .xneigh .board{border:2px solid #e9b878;background:var(--milk);box-shadow:0 5px #ad7b55,0 12px 26px #1b243649;
      border-radius:20px;padding:14px;max-height:min(470px,68vh);overflow:auto;box-sizing:border-box;overscroll-behavior:contain}
    .xneigh header{display:flex;align-items:center;gap:10px;justify-content:space-between;font-size:16px}
    .xneigh header button{width:38px;font-size:20px;padding:0}
    .xneigh .choices{display:grid;grid-template-columns:1fr 1fr;gap:9px;padding:4px 1px}
    .xneigh .hint{display:block;color:#78563a;font-size:12px;font-weight:600;margin:4px 0 8px}
    .xneigh p{font-size:15px;font-weight:500;margin:8px 0;padding:11px 13px;border-radius:12px;background:#ffedcf}
    #xmPasser{left:50%;bottom:clamp(118px,15vh,168px);transform:translateX(-50%);text-align:center}
    #xmPasser .board{width:min(365px,94vw);text-align:left}
    #xmMoves{left:16px;bottom:clamp(122px,16vh,175px)}
    #xmMoves .board{width:min(338px,92vw)}
    #xmMoves .choices{grid-template-columns:repeat(3,minmax(0,1fr))}
    #xmMoves .choices button{padding-inline:3px;font-size:13px}
    @media(max-width:620px){#xmMoves{left:8px;bottom:128px}#xmPasser{bottom:182px}
     .xneigh .board{max-height:55dvh}.xneigh button{min-height:42px}}
    @media(max-height:590px){#xmMoves,#xmPasser{bottom:82px}.xneigh .board{max-height:66vh}}
  `;
  document.head.append(css);
}

export function button(label, fn, accent=false) {
  const b = document.createElement('button');
  b.type='button'; b.textContent=label; b.onclick=fn;
  if(accent) b.className='accent';
  return b;
}

const models=new WeakMap();
export function handProp(T, type) {
  if(!models.has(T)) models.set(T,new Map());
  const all=models.get(T);
  if(all.has(type)) return all.get(type).clone();
  const parts=[];
  function paint(g,col,x=0,y=0,z=0) {
    g.translate(x,y,z);
    if(g.index)g=g.toNonIndexed();
    g.deleteAttribute('uv');
    const tint=new T.Color(col), colors=new Float32Array(g.attributes.position.count*3);
    for(let i=0;i<colors.length;i+=3)tint.toArray(colors,i);
    g.setAttribute('color',new T.BufferAttribute(colors,3));parts.push(g);
  }
  const box=(x,y,z,w,h,d,c)=>paint(new T.BoxGeometry(w,h,d),c,x,y,z);
  const shaft=(x,y,z,r,h,c)=>paint(new T.CylinderGeometry(r,r,h,10),c,x,y,z);
  if(type==='sun'||type==='sea') {
    shaft(0,.494,0,.009,1.25,'#70462a');
    shaft(0,-.046,0,.019,.19,'#b96b25');
    for(let i=0;i<10;i++){
      const a=Math.PI*i/5,b=Math.PI/5;
      const g=new T.SphereGeometry(.698,4,6,a,b,0,1.35).scale(1,.447,1);
      paint(g,i%2?'#fff3d6':type==='sun'?'#ef7939':'#277e90',0,.774);
      shaft(-.68*Math.cos(a),.843,.68*Math.sin(a),.012,.04,'#d39f56');
    }
    shaft(0,1.092,0,.027,.075,'#8c5528');
  } else if(type==='bag'){
    paint(new T.TorusGeometry(.069,.008,5,14,Math.PI),'#664435',0,-.062);
    box(0,-.199,0,.184,.272,.134,'#d5853f');
    box(0,-.18,.068,.12,.071,.005,'#ffe8ad');
    box(0,-.08,0,.192,.04,.144,'#f1ac5d');
  } else if(type==='tea') {
    paint(new T.CylinderGeometry(.062,.044,.171,14),'#e7a864',0,.012);
    shaft(0,.095,0,.067,.02,'#fff2db');
    shaft(.016,.14,0,.008,.101,'#3c2d23');
    shaft(0,-.048,0,.051,.032,'#53372b');
  } else if(type==='snack') {
    paint(new T.SphereGeometry(.084,12,8).scale(1,.8,1),'#f1b958',0,.079);
    shaft(0,.031,0,.076,.031,'#c94d30');
    shaft(0,.009,0,.073,.02,'#549855');
    shaft(0,-.015,0,.071,.03,'#f0b354');
  }
  const m=new T.Mesh(mergeGeometries(parts),new T.MeshStandardMaterial({vertexColors:true,roughness:.7,side:T.DoubleSide}));
  m.name='随身物件 · '+type;
  m.material.userData.toy=true;
  all.set(type,m);
  return m.clone();
}

// 手臂在肩膀上抬、肘部弯曲。道具作为人物根的子节点，不随肘关节倒转。
export function placeProp(root,prop,arm) {
  const fore=arm.children[0], hand=fore.children[0];
  const v=prop.position.set(0,-.04,.018);
  for(let o=hand;o && o!==root;o=o.parent) {
    o.updateMatrix();v.applyMatrix4(o.matrix);
  }
}
export function holdUmbrella(root,prop) {
  const u=root.userData, arm=u.arms[1];
  arm.rotation.set(.05,0,.21);arm.children[0].rotation.set(-1.73,0,0);
  placeProp(root,prop,arm);
  prop.rotation.z=.219;
  prop.rotation.x=-.17;
}
