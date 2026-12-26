import {contacts} from './bay_sport.js?v=1012';
import {newKit} from './football_kit.js?v=1012';
import {scoreFlash} from './score_flash.js?v=1012';
import {matchAudio} from './football_audio.js?v=1012';
import {squads} from './football_players.js?v=1012';
import {venue} from './football_pitch.js?v=1012';
import { match,footballResult } from './football_rules.js?v=1012';
// 城市里的比赛只在开赛时建模，退出时销毁整组资源。
function teamView(ctx, t, m) {
  const T = ctx.THREE,
    root = new T.Group(),
    tmp = new T.Object3D(),
    color = new T.Color();
  root.position.set(t.cx, t.y + 0.09, t.cz);
  root.rotation.y = -Math.atan2(t.az, t.ax);
  if(t.length&&t.width)root.scale.set(t.length/105,1,t.width/68);
  ctx.scene.add(root);
  const teams=squads(ctx,root,m),disposePitch=venue(T,root,t.id==='tyzx');
  function batch(g, n, mat) {
    const o = new T.InstancedMesh(g, mat, n);
    o.frustumCulled = false;
    root.add(o);
    o.count = 0;
    return o;
  }
  const click=contacts(T,root);
  const dashes=batch(new T.PlaneGeometry(.12,.54).rotateX(-Math.PI/2),72,new T.MeshBasicMaterial());
  const dark = '#18253b',
    white = '#fffff3',
    gold = '#ffc22a';
  const flat = batch(
    new T.CircleGeometry(1, 18).rotateX(-Math.PI / 2),
    55,
    new T.MeshBasicMaterial({ transparent: true, opacity: 0.24, depthWrite: false }),
  );
  const ring = batch(new T.RingGeometry(0.65, 0.73, 48).rotateX(-Math.PI / 2), 2, new T.MeshBasicMaterial());
  const mark = batch(new T.ConeGeometry(0.19, 0.285, 6).rotateZ(Math.PI), 1, ring.material);
  const ball = new T.Mesh(new T.SphereGeometry(0.22, 24, 18), newKit?
    new T.MeshStandardMaterial({color:white,roughness:.48,emissive:'#25252d'}):new T.MeshBasicMaterial({color:white}));
  if(newKit)ball.scale.setScalar(.69);
  root.add(ball);
  // 以二十面体的顶点为中心生成十二片五边形，三等分棱连接六角白片。
  const ico=new T.IcosahedronGeometry(1,0),verts=[],edges=new Map();
  const edge=(a,b)=>{
    const key=a+'_'+b;
    if(!edges.has(key))edges.set(key,verts[a].clone().lerp(verts[b],1/3).normalize());
    return edges.get(key);
  };
  const outline=[],patches=[],inks=[],darkInk=new T.Color(dark),blueInk=new T.Color(0x08647a);
  const line=(a,b)=>{
    for(let j=0;j<=3;j++)for(let k=0;k<=1;k++)outline.push(...a.clone().lerp(b,(j+k)/4).setLength(.223).toArray());
  };
  for(let i=0;i<60;i+=3){
    const ids=[0,1,2].map(k=>{
      const v=new T.Vector3().fromBufferAttribute(ico.attributes.position,i+k);
      const j=verts.findIndex(a=>a.distanceToSquared(v)<.0001);
      return j>=0?j:verts.push(v)-1;
    });
    for(let k=0;k<3;k++){
      const a=ids[k],b=ids[(k+1)%3],c=ids[(k+2)%3],x=edge(a,b),y=edge(a,c);
      if(a<b)line(x,edge(b,a));
      line(x,y);
      const mid=x.clone().add(y).normalize();
      for(const pt of [x,y])for(const n of [verts[a],pt,mid]){
        patches.push(...n.clone().multiplyScalar(n===verts[a]?.232:.224).toArray());
        inks.push(...(a%3?darkInk:blueInk).toArray());
      }
    }
  }
  ico.dispose();
  const panels=new T.BufferGeometry(),thread=new T.BufferGeometry();
  panels.setAttribute('position',new T.Float32BufferAttribute(patches,3));
  panels.setAttribute('color',new T.Float32BufferAttribute(inks,3));
  thread.setAttribute('position',new T.Float32BufferAttribute(outline,3));
  ball.add(new T.Mesh(panels,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})),
    new T.LineSegments(thread,new T.LineBasicMaterial({color:0x173956,transparent:true,opacity:.54})));
  function part(o, c, x, y, z, w, h, l, yaw = 0, swing = 0) {
    tmp.position.set(x, y, z);
    tmp.scale.set(w, h, l);
    tmp.rotation.set(swing, yaw, 0, 'YXZ');
    tmp.updateMatrix();
    o.setMatrixAt(o.count, tmp.matrix);
    o.setColorAt(o.count++, color.set(c));
  }
  const meshes = [flat,ring,mark,dashes],
    eye = new T.Vector3(),
    target = new T.Vector3();
  const camera=ctx.camera, fov=camera.fov;
  let cx = 0,cz = 0,zoom=1;
  function draw(dt,input,wide,charge) {
    for (let o of meshes) o.count = 0;
    const scene=m.celebration, list=scene?.players||m.players, b=scene?.ball||m.ball;
    const hero=scene?.players[scene.index];
    const tight=camera.aspect<1;
    const scale=(tight?1.48:1)*(wide===2?1.84:1);
    const follow=1-Math.exp(-dt*8.1);
    const focusX=hero?.x??Math.max(-51,Math.min(51,b.x+b.vx*.18));
    const focusZ=hero?.z??Math.max(-32,Math.min(32,b.z+b.vz*.12));
    if(Math.hypot(cx-focusX,cz-focusZ)>24){cx=focusX;cz=focusZ}
    cx+=(focusX-cx)*follow;
    cz+=(focusZ-cz)*follow;
    zoom+=((hero?.47:scale)-zoom)*follow;
    const sign=m.half===1?1:-1;
    eye.set(cx-(hero?1:5)*sign*zoom,(hero?5.8:7.1)*zoom,cz+12.5*zoom);
    target.set(cx+(hero?0:1.5)*sign,hero?1:.86,cz-(hero?0:2.1));
    if(wide===1&&!scene){
      // 贴近持球者的底线机位。快速传射时后拉，镜头保持朝向进攻端。
      const pace=Math.min(1,Math.hypot(b.vx||0,b.vz||0)/22);
      const pull=(tight?1.48:1)*(1+pace*.66);
      eye.set(cx-5.65*sign*pull,2.34*pull+.75,cz+.81*sign);
      target.set(cx+4.75*sign,.94,cz);
    }
    m.charge=charge==null?0:Math.min(1,.2+(m.time-charge)*1.3);
    // 先跟进扑救与网面回弹，再切到进球队员，避免进球瞬间丢掉足球。
    if(scene && m.time-scene.start<.54){
      const end=Math.sign(b.x),near=b.z>=0?1:-1;
      const span=tight?1.48:1;
      eye.set(end*(53-7.2*span),2.47*span,near*4.6*span);
      target.set(end*52.9,1.01,b.z*.54);
    }
    teams.draw(eye);disposePitch.update(m);
    root.localToWorld(eye);
    root.localToWorld(target);
    camera.position.copy(eye);camera.lookAt(target);
    const desired=tight?68:wide===1&&!scene?59:53;
    if(camera.fov!==desired){camera.fov=desired;camera.updateProjectionMatrix()}

    if(!scene&&m.restart?.kind==='界外球')ball.position.set(m.owner.x,2.11,m.owner.z);
    else ball.position.set(b.x,b.h+(newKit?.155:.225),b.z);
    ball.rotation.x+=(b.vz||m.owner?.vz||0)*dt*4;
    ball.rotation.z-=(b.vx||m.owner?.vx||0)*dt*4;
    const ct=m.contact;
    click.update(dt,ct&&m.time-ct.t<.31?ct:null,ct?.x,ct?.y,ct?.z,ct?.spin?0x53e8f4:0xffbf53);
    ball.rotation.y+=(b.spin||0)*dt;
    part(flat,dark,b.x,.015,b.z,newKit?.16:.22,1,newKit?.16:.22);
    for(const p of list){
      if(p.red)continue;
      part(flat,dark,p.x,.008,p.z,.44,1,.285,p.yaw);
      if(p===m.selected){
        part(ring,'#64fffc',p.x,.022,p.z,1,1,1);
        part(mark,'#4affff',p.x,2.36+.055*Math.sin(m.time*5),p.z,1,1,1);
      }
    }
    if(m.owner?.team===0&&!scene&&!m.owner.dive){
      const shooting=charge!=null||m.restart?.kind==='点球';
      const aim=shooting?
        {x:52.5*sign,z:input.z?Math.sign(input.z)*2.92:Math.sin(m.time*4)*2.55}:
        m.passAim(input.x,input.z);
      const dx=aim.x-b.x,dz=aim.z-b.z,dist=Math.hypot(dx,dz),yaw=Math.atan2(dx,dz);
      const curve=shooting&&m.restart?.kind!=='点球'?-m.bend*5*(.6+m.charge*.4)*Math.min(1.05,dist/(19+m.charge*15))**2:0;
      const tint=curve?'#21edff':shooting?'#ff872a':'#ffe48a';
      for(let k=1;k<Math.min(56,dist-.72);k+=.86){
        const f=k/dist;
        part(dashes,tint,b.x+f*dx,.045,b.z+f*dz+curve*f*(1-f),1,1,1,curve?Math.atan2(dx,dz+curve*(1-2*f)):yaw);
      }
      part(ring,tint,aim.x,.034,aim.z,.87,1,.87);
    }
    for(const o of meshes){
      o.instanceMatrix.needsUpdate=true;
      if(o.instanceColor)o.instanceColor.needsUpdate=true;
    }
  }
  return {
    draw,
    close() {
      camera.fov=fov;camera.updateProjectionMatrix();
      click.close();teams.close();disposePitch();
      ctx.scene.remove(root);
      root.traverse((o) => {
        o.geometry?.dispose();
        o.material?.dispose();
        if(o.isInstancedMesh)o.dispose();
      });
    },
  };
}
const layout = `<style>
:host{--ink:#232c43;--yellow:#ffaf59;--yellow-d:#ec7939;--bw:2px;--r-btn:16px;--lip:5px;--lift:2px;--glide:ease-out;--t-fast:120ms;--f-display:"Microsoft YaHei",sans-serif;--cream:#fff8e7;--cream-d:#eacaa1;position:fixed;inset:0;z-index:8000;color:var(--ink);font:700 14px var(--f-display);touch-action:none;user-select:none}
.btn,.rbtn,.choice,.tog{
  position:relative;border:var(--bw) solid var(--ink);
  transition:transform var(--t-fast) var(--glide),box-shadow var(--t-fast) var(--glide),filter var(--t-fast);
  user-select:none;-webkit-user-select:none;
}

/* Nút chữ */
.btn{
  --c:var(--yellow);--cd:var(--yellow-d);
  display:inline-flex;align-items:center;justify-content:center;gap:8px;
  min-height:44px;padding:8px 18px 11px;border-radius:var(--r-btn);
  background:var(--c);color:var(--ink);
  box-shadow:inset 0 calc(var(--lip)*-1) 0 var(--cd),0 var(--lift) 0 var(--ink);
  font-family:var(--f-display);font-weight:900;font-size:1rem;text-transform:uppercase;letter-spacing:.04em;
  overflow:hidden;
}
.btn::before,.rbtn::before{content:"";position:absolute;left:12%;right:12%;top:3px;height:30%;
  border-radius:99px;background:rgba(255,255,255,.4);pointer-events:none}
.btn>*,.rbtn>*{position:relative}
.btn:active:not(:disabled),.btn.is-down{
  transform:translateY(var(--lift));
  box-shadow:inset 0 calc(var(--lip)*-.5) 0 var(--cd),0 0 0 var(--ink)}

button{cursor:pointer;touch-action:none} .bar,.stat,.help,.call,.result,canvas{position:absolute;border:2px solid var(--ink);border-radius:17px;background:var(--cream);box-shadow:0 3px 0 #18253b90}
.bar{left:3%;top:3%;display:flex;align-items:center;overflow:hidden;gap:10px;padding:0 12px;height:46px}
b{font-size:18px} strong{background:var(--ink);color:white;padding:14px;font-size:19px} .home{color:#1263d0}.away{color:#c5302a}
.exit{position:absolute;right:3%;top:3%;--c:var(--cream);--cd:var(--cream-d)}
.stat{bottom:4%;left:3%;padding:9px 14px}i{display:block;height:5px;background:#18896f;border-radius:4px;margin-top:4px}
.help,.call,.result{left:50%;transform:translateX(-50%);padding:10px 16px;text-align:center}
.help{bottom:4%;max-width:56%;line-height:1.8;background:#18253be6;color:white}
.call{top:14%;background:var(--yellow);font-size:17px}.call:empty,[hidden]{display:none!important}
canvas{bottom:4%;right:3%;background:#183834ba}.result{top:36%;min-width:245px;line-height:2.2;padding:22px}.result b{font-size:27px}
.pad,.actions{display:none}
@media(pointer:coarse),(max-width:920px){
 .bar{font-size:12px;gap:5px;padding:0 6px}.bar b{font-size:13px}strong{font-size:16px;padding:14px 7px}
 .exit{padding-inline:11px;font-size:14px}
 .pad,.actions{display:flex;position:absolute;bottom:max(5%,env(safe-area-inset-bottom))}
 .pad{width:116px;height:116px;border:2px solid white;background:#172d4a65;border-radius:50%;left:4%;align-items:center;justify-content:center}.pad div{background:var(--cream);width:46px;height:46px;border:3px solid var(--ink);border-radius:50%;pointer-events:none}
 .actions{right:4%;gap:8px;display:grid;grid-template-columns:repeat(2,1fr)}.actions button{font-size:15px;padding-inline:12px;min-width:66px}
 .stat{bottom:auto;top:calc(3% + 56px);font-size:12px;padding:4px 9px}
 .help{display:none}canvas{right:50%;transform:translateX(50%);width:110px}.call{top:25%;font-size:14px;padding:6px 10px}
}
@media(max-width:550px){canvas{right:3%;top:calc(3% + 56px);transform:none;width:85px}.bar{left:2%}.exit{right:2%}}
.bar{gap:0;height:48px;background:#132942ee;padding:0 12px 0 0;color:#fff6df;border:0;border-radius:12px}
.bar b{line-height:48px;padding-inline:15px}
.bar .home{background:#ff6525;color:#fffaf0}.bar .away{background:#fff4d9;color:#18253b;margin-right:11px}
strong{background:#122840;font-size:21px;letter-spacing:1px}
.stat,canvas{background:#122745c9;border:1px solid #fff5de80;color:#fff8e9;border-radius:12px}
.stat i{background:#49ded1}.stat.charging i{background:#ffbc41}
.help{bottom:5%;background:#132942df;font-size:13px;border-radius:12px}
.call{top:9%;font-size:16px;background:#ffbd50}
.camera{right:calc(3% + 90px);top:3%;position:absolute;--c:#ffcc77;--cd:#ed8b49}
@media(min-width:921px){canvas{bottom:4%;left:50%;transform:translateX(-50%)}.help{bottom:4%;right:3%;left:auto;transform:none}}
@media(max-width:920px){.bar{height:37px;font-size:11px;padding-right:7px}.bar b{padding-inline:7px}.bar strong{font-size:15px}.call{top:22%}.camera{right:calc(3% + 67px);padding-inline:9px;font-size:13px}}
@media(max-width:560px){.camera{right:3%;top:calc(3% + 122px)}.exit{padding-inline:6px}}
.swerve{position:absolute;right:3%;top:calc(3% + 53px);font-size:14px;--c:#75e9dc;--cd:#3bb6a9}
@media(max-width:560px){.swerve{right:3%;top:calc(3% + 171px);font-size:11px;padding:6px}}
@media(min-width:551px){:host(.shoulder) canvas{left:3%;right:auto;bottom:auto;top:calc(3% + 68px);transform:none}}
</style><button class="btn swerve">直射 C</button><div class="bar"><b class="home">鹭岛</b><strong></strong><b class="away">海风</b><span></span></div>
<button class="camera btn">球员 V</button><button class="exit btn">退出</button>
<div class="call"></div><div class="stat"><span></span><i></i></div>
<div class="help">WASD 移动　Shift 冲刺　J 传球 / 抢断　K 蓄力射门<br>C 切换弧线　I 直塞　Q 切人　K 逼抢　Z 换人</div>
<canvas width="154" height="100"></canvas><div class="pad"><div></div></div>
<div class="actions"><button class="btn" data-k="KeyQ">切人</button><button class="btn" data-k="ShiftLeft">冲刺</button><button class="btn" data-k="KeyJ">传球</button><button class="btn" data-k="KeyK">射门</button><button class="btn" data-k="KeyI">直塞</button><button class="btn" data-k="KeyZ">换人</button></div><div hidden class="result"></div>`;
export function football(ctx, pitch, done, onResult) {
  const sound=matchAudio(ctx),m = match(),
    view = teamView(ctx, pitch, m),
    host = document.createElement('div'),
    r = host.attachShadow({ mode: 'open' });
  host.id = 'xm-match';
  r.innerHTML = layout;
  const points = scoreFlash(r);
  const hide=document.createElement('style');
  hide.textContent='body.xsport #toast{visibility:hidden!important}';
  document.head.append(hide);
  document.body.append(host);
  const find = (s) => r.querySelector(s),
    radar = find('canvas').getContext('2d'),
    keys = new Set(),
    abort = new AbortController();
  const input = { x: 0, z: 0 },
    stick = { x: 0, z: 0 };
  let charge = null,
    wide = 0,
    closed = false,
    hudAt = -1;
  function read() {
    input.x =
      stick.x +
      Number(keys.has('KeyD') || keys.has('ArrowRight')) -
      Number(keys.has('KeyA') || keys.has('ArrowLeft'));
    input.z =
      stick.z +
      Number(keys.has('KeyS') || keys.has('ArrowDown')) -
      Number(keys.has('KeyW') || keys.has('ArrowUp'));
    if(wide===1){
      const sign=m.half===1?1:-1,across=input.x;
      input.x=-input.z*sign;input.z=across*sign;
    }
    input.press = keys.has('KeyK');
    input.sprint = keys.has('ShiftLeft') || keys.has('ShiftRight');
  }
  function press(k, on) {
    if (k === 'Escape' && on) {
      exit();
      return;
    }
    if (m.end) return;
    if (on) keys.add(k);
    else keys.delete(k);
    read();
    if(k==='KeyC'&&on){
      m.bend=m.bend===0?-1:m.bend===-1?1:0;
      find('.swerve').textContent=(m.bend<0?'内旋 ↶':m.bend?'外旋 ↷':'直射')+' C';
    }
    if(k==='KeyV'&&on){wide=(wide+1)%3;host.classList.toggle('shoulder',wide===1);read();find('.camera').textContent=['球员 V','全景 V','跟随 V'][wide]}
    if (k === 'KeyZ' && on) m.requestSub();
    if (k === 'KeyQ' && on) m.switchPlayer();
    if (k === 'KeyK') {
      if (on && m.owner?.team === 0) charge = m.time;
      if (!on && charge != null) {
        if (m.owner?.team === 0) m.kick('shot', input.x, input.z, Math.min(1, 0.2 + (m.time - charge) * 1.3));
        charge = null;
      }
    }
    if (on && (k === 'KeyJ' || k === 'KeyI')) {
      if (m.owner?.team === 0) m.kick(k === 'KeyJ' ? 'pass' : 'through', input.x, input.z);
      else m.tackle(m.selected);
    }
  }
  for (const ev of ['keydown', 'keyup'])
    window.addEventListener(
      ev,
      (e) => {
        if (e.ctrlKey || e.metaKey || e.altKey) return;
        if (ev === 'keydown' || keys.has(e.code)) {
          e.stopImmediatePropagation();
          e.preventDefault();
        }
        if (!e.repeat) press(e.code, ev === 'keydown');
      },
      { capture: true, signal: abort.signal },
    );
  window.addEventListener(
    'blur',
    () => {
      keys.clear();
      charge = null;
      stick.x = stick.z = 0;
      read();
    },
    { signal: abort.signal },
  );
  const pad = find('.pad');
  function move(e) {
    if (!pad.hasPointerCapture(e.pointerId)) return;
    const b = pad.getBoundingClientRect(),
      x = e.clientX - b.x - b.width / 2,
      z = e.clientY - b.y - b.height / 2,
      n = Math.max(32, Math.hypot(x, z));
    stick.x = x / n;
    stick.z = z / n;
    read();
    pad.firstChild.style.transform = 'translate(' + 32 * stick.x + 'px,' + 32 * stick.z + 'px)';
  }
  pad.onpointerdown = (e) => {
    pad.setPointerCapture(e.pointerId);
    move(e);
  };
  pad.onpointermove = move;
  pad.onlostpointercapture = () => {
    stick.x = stick.z = 0;
    read();
    pad.firstChild.style.transform = 'none';
  };
  for (const b of r.querySelectorAll('[data-k]')) {
    b.onpointerdown = (e) => {
      b.setPointerCapture(e.pointerId);
      press(b.dataset.k, true);
    };
    b.onlostpointercapture = () => press(b.dataset.k, false);
  }
  function exit() {
    if (closed) return;
    closed = true;
    abort.abort();
    points.close();
    view.close();
    host.remove();hide.remove();
    ctx.cutscene = null;
    delete ctx.sports.match;
    done(m);
  }
  find('.exit').onclick = exit;
  find('.swerve').onclick=()=>{press('KeyC',true);press('KeyC',false)};
  find('.camera').onclick=()=>{press('KeyV',true);press('KeyV',false)};
  function update() {
    const player = m.selected,
      secs = Math.max(0, Math.ceil(150 * m.half - m.time)),
      attack = m.owner?.team === 0;
    const label = (s, v) => {
      const el = find(s);
      if (el.textContent !== v) el.textContent = v;
    };
    label('strong', m.goals.join(' : '));
    find('.stat').hidden=!!m.celebration||m.end;
    find('.actions').hidden=find('.pad').hidden=!!m.celebration||m.end;
    find('.stat').classList.toggle('charging',charge!=null);
    find('.help').hidden=m.time>8||!!m.celebration;
    label(
      '.bar span',
      (wide===1?(m.half===1?'上半场 ↑ ':'下半场 ↑ '):(m.half === 1 ? '上半场 → ' : '下半场 ← ')) +
        Math.floor(secs / 60) +
        ':' +
        String(secs % 60).padStart(2, '0'),
    );
    label(
      '.stat span',
      player.no + (player.yellow ? ' 号 🟨 · ' : ' 号 · ') + (charge != null ? '蓄力' : attack ? '进攻' : !m.owner&&m.lastTeam===0 ? '接应' : '防守'),
    );
    find('i').style.width =
      100 * (charge != null ? Math.min(1, 0.2 + (m.time - charge) * 1.3) : player.energy) + '%';
    const shot=m.contact,showShot=shot?.shoot&&m.time-shot.t<1.1&&!m.celebration&&!m.restart;
    label('.call',showShot?(shot.spin?'弧线球':'射门')+'　'+shot.speed+' km/h':m.until>m.time?m.notice:'');
    label('[data-k=KeyJ]', attack ? '传球' : '抢断');
    label('[data-k=KeyK]', attack ? '射门' : '逼抢');
    radar.clearRect(0, 0, 154, 100);
    radar.strokeStyle = '#ffffffa0';
    radar.strokeRect(4, 4, 146, 92);
    radar.strokeRect(77, 4, 0, 92);
    radar.strokeRect(4,23,22,54);radar.strokeRect(128,23,22,54);
    radar.beginPath();radar.arc(77,50,12.3,0,Math.PI*2);radar.stroke();
    for (const p of [...(m.celebration?.players||m.players), m.celebration?.ball||m.ball]) {
      if (p.red) continue;
      radar.fillStyle = p === player ? '#5afff5' : p === m.ball ? '#ffd452' : p.team ? '#fffce1' : '#ff702c';
      radar.beginPath();
      radar.arc(77 + p.x * 1.37, 50 + p.z * 1.33, p === player ? 3.7 : 2.55, 0, 7);
      radar.fill();
    }
  }
  document.exitPointerLock?.();
  ctx.sports.match = m;
  ctx.cutscene = delta => {
    if (m.end) return;
    let dt = Math.min(delta, .1);
    while (dt > 0 && !m.end) {
      const h = Math.min(dt, 1 / 60);
      const half=m.half;m.step(h, input);if(half!==m.half)read();
      dt -= h;
    }
    if(m.owner?.team!==0||m.celebration)charge=null;
    sound.step(m);
    points.update(m);
    view.draw(Math.min(delta, 0.2),input,wide,charge);
    if (m.time < hudAt || m.time - hudAt > 0.075 || m.end) {
      update();
      hudAt = m.time;
    }
    if (m.end) {
      const panel = find('.result');
      panel.hidden = false;
      panel.innerHTML =
        '<b>全场结束</b><br>鹭岛　' +
        m.goals.join(' : ') +
        '　海风<br>最快射门 '+m.fastest+' km/h　弧线球 '+m.benders+' 次<br>射门　' +
        m.shots.join(' / ') +
        '　　黄牌　' +
        m.cards.join(' / ') +
        '　红牌　' +
        m.reds.join(' / ') +
        '<br><button class="btn">返回球场</button>';
      find('.result button').onclick = exit;
      // 终场哨响即结算。退出只做清理，中途离场不报分。
      onResult?.(footballResult(m,pitch.id));
    }
  };
  ctx.cutscene.focusCamera=true;
  view.draw(1,input,wide,charge);
  // 从远处快速到场后，立即恢复球门和边线的远景裁剪层。
  if(newKit)ctx.farCull?.update(2);
  update();
}
