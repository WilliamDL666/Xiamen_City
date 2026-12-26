// 厦门 · 车机。地图和网约车共用车道图。私人导航独立存放，订单始终优先。
import {illustrated} from './vehicle_ink.js?v=1012';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
export function makeDisplay(ctx) {
  const T=ctx.THREE;
  if(new URLSearchParams(location.search).has('oldcabin'))return;
  const canvas=document.createElement('canvas');canvas.width=640;canvas.height=324;
  const c=canvas.getContext('2d'),tex=new T.CanvasTexture(canvas);
  tex.colorSpace=T.SRGBColorSpace;tex.generateMipmaps=false;tex.minFilter=T.LinearFilter;
  const screen=new T.MeshBasicMaterial({map:tex,toneMapped:false});
  const profiles=[
    ['#513429','#dca875','#85efe5'],['#201f30','#c2b6aa','#ff7652'],
    ['#243545','#b6d1dc','#5ae6fc'],['#49372d','#f1cc93','#ffe7b0']
  ];
  let time=0,cache='',oldLine,target,route,refresh=0,roads=[],tile='',active;
  const rigs=new WeakMap();
  function bind(m,lift,shift) {
    if(!m.interior||m._rider)return;
    const id=m.vehicleId;
    const [wood,metal,glow]=profiles[/benz|exec|mpv/.test(id)?0:/sport|lambo|wedge|hothatch/.test(id)?1:/^ev|police|suv|sedan/.test(id)?2:3];
    const g=new T.Group();g.name='鹭岛 · 中控台';
    const parts=[];
    function trim(x,y,z,w,h,d,color,r=.002){
      const b=new RoundedBoxGeometry(w,h,d,1,Math.min(w/2,h/2,d/2,r)).translate(x,y,z);
      const a=new Float32Array(b.attributes.position.count*3),t=new T.Color(color);
      for(let i=0;i<a.length;i+=3)t.toArray(a,i);
      b.setAttribute('color',new T.BufferAttribute(a,3));parts.push(b);
    }
    // 面向驾驶员的悬浮屏有实体后壳、金属边、底座和下方出风口。
    trim(0,0,-.025,.332,.177,.038,metal,.011);
    trim(0,0,-.005,.328,.173,.009,'#0f1420',.004);
    trim(0,-.13,-.06,.35,.11,.128,wood,.014);
    trim(0,-.098,.005,.32,.009,.005,glow);
    trim(0,-.132,.006,.308,.047,.006,'#171d29');
    for(let i=-1;i<=1;i++)trim(0,-.132+i*.011,.011,.30,.003,.004,metal);
    for(let side of [-1,1]){
      trim(side*.075,-.132,.015,.039,.011,.009,metal);
      trim(side*.101,-.164,.01,.103,.003,.006,metal);
    }
    if(illustrated){
      // 软包缝线、枪灰色双侧扶边与装饰旋钮共用中控原有的顶点色批次。
      for(const side of [-1,1]){
        trim(side*.17,-.045,-.016,.012,.245,.03,metal,.004);
        trim(side*.175,-.045,-.019,.009,.234,.016,glow,.002);
        for(let i=0;i<13;i++)trim(side*(.013+i*.011),.091,-.013,.006,.002,.002,'#ffe6c7');
        const x=side*.128;
        trim(x,-.131,.022,.041,.041,.02,metal,.009);
        trim(x,-.131,.033,.031,.031,.008,'#171d29',.006);
        trim(x,-.119,.038,.002,.006,.002,glow);
      }
    }
    const finish=new T.MeshBasicMaterial({vertexColors:true});
    g.add(new T.Mesh(mergeGeometries(parts),finish));parts.forEach(b=>b.dispose());
    const face=new T.Mesh(new T.PlaneGeometry(.31,.157),screen);face.position.z=.0003;g.add(face);
    const eye=m.group.worldToLocal(m.eye.getWorldPosition(new T.Vector3()));
    const base=new T.Vector3(eye.x,eye.y+lift,eye.z+shift);
    const shifted=/retro|wedge|lambo|hothatch|sport/.test(id);
    g.position.copy(base).add(new T.Vector3(shifted?-.238:-.206,shifted?-.122:-.132,.363));
    if(id==='lambo')g.position.y+=.044; // 避开低位方向盘一侧的仪表罩
    g.scale.setScalar(shifted?.56:.625);
    g.rotation.order='YXZ';g.rotation.set(-.10,Math.PI-.23,0);
    const shelf=new T.Group(),start=new T.Vector3(-.288,-.176,.435);
    shelf.position.copy(base).add(start);
    parts.length=0;
    trim(0,0,0,.356,.032,.017,wood);
    trim(0,.017,0,.356,.004,.018,metal);
    trim(0,-.018,0,.356,.003,.018,glow);
    for(let i=-11;i<11;i++)trim(i*.015,-.007,-.009,.009,.0015,.001,metal);
    shelf.add(new T.Mesh(mergeGeometries(parts),finish));parts.forEach(b=>b.dispose());
    const unit=new T.Group();unit.name="实时车载导航";unit.add(g,shelf);m.group.add(unit);
    m.interior.traverse(o=>{if(o.material?.name==='i_screen')o.visible=false;});
    rigs.set(m,unit);return unit;
  }
  function hide(){if(active)active.visible=false;active=null;cache='';}
  // 只在切换目的地或驶离路线时重新寻路，车道底图按街区缓存。
  function navigate(S) {
    const nav=ctx.nav?.route,goal=ctx.quests?.nav;
    if(nav?.length>1){target=null;route=null;return [nav,'订单路线'];}
    if(!goal){route=target=null;return [null,'环岛漫游'];}
    const remaining=Math.hypot(goal.x-S.x,goal.z-S.z);
    if(remaining<30){target=null;route=null;return [null,'已到附近'];}
    if(target!==goal||refresh<=0) {
      const old=target;target=goal;refresh=2;
      if(!route||old!==goal||!route.some(([x,z])=>Math.hypot(x-S.x,z-S.z)<32))
        route=ctx.roadGuide?.findRoute(S.x,S.z,S.yaw,goal.x,goal.z)?.pts;
    }
    return [route,goal.n];
  }
  function paint(S,points,name) {
    const {x,z,yaw}=S,cs=Math.cos(yaw),sn=Math.sin(yaw);
    const area=Math.floor(x/145)+'/'+Math.floor(z/145);
    if(area!==tile){
      tile=area;roads=[];
      for(const l of ctx.roadGuide.LN)if(l.p.some(p=>Math.abs(p[0]-x)<420&&Math.abs(p[1]-z)<420))roads.push(l.p);
    }
    const day=illustrated&&(ctx.U.uNight.value||0)<.45;
    c.fillStyle=day?'#a8dacd':'#112639';c.fillRect(0,0,640,324);
    c.save();c.beginPath();c.rect(228,0,412,324);c.clip();c.translate(430,212);c.scale(1.75,1.75);
    c.lineJoin=c.lineCap='round';
    function path(ps){
      c.beginPath();for(const [a,b] of ps)c.lineTo((x-a)*cs+(b-z)*sn,(x-a)*sn+(z-b)*cs);
    }
    function stroke(col,w){c.lineWidth=w;c.strokeStyle=col;c.stroke();}
    for(const p of roads){path(p);stroke(day?'#e3e9cc':'#354e63',6);stroke(day?'#fffbee':'#537085',1);}
    let dist=0;
    if(points?.length>1){
      path(points);stroke('#053444',10);stroke(day?'#1874ae':'#53e4db',6);
      let i=0,d=Infinity;
      for(let k=0;k<points.length;k++){const r=Math.hypot(points[k][0]-x,points[k][1]-z);if(r<d){d=r;i=k;}}
      dist=d;for(let j=i+1;j<points.length;j++)dist+=Math.hypot(points[j][0]-points[j-1][0],points[j][1]-points[j-1][1]);
    }
    c.beginPath();c.moveTo(0,-17);c.lineTo(-12,12);c.lineTo(0,7);c.lineTo(12,12);c.closePath();
    c.fillStyle='#ff8547';c.fill();stroke('#fff7ed',2.4);c.restore();
    c.fillStyle='#091827';c.fillRect(0,0,226,324);
    function label(y,str,s,col){c.fillStyle=col;c.font='bold '+s+'px "Microsoft YaHei",sans-serif';c.fillText(str,19,y,187);}
    if(illustrated){
      // 当前道路与行车速度跟随实车，导航路线优先保留在右半屏。
      const speed=Math.round(Math.abs(S.v)*3.6);
      c.fillStyle=day?'#15374b':'#0b233a';
      c.beginPath();c.roundRect(238,14,126,60,18);c.fill();
      c.fillStyle='#f5fff4';c.font='900 36px Arial';c.fillText(String(speed),250,56);
      c.font='bold 18px Arial';c.fillStyle='#86f7dc';c.fillText('km/h',310,55);
      c.save();c.translate(586,52);c.rotate(S.yaw+Math.PI);
      c.beginPath();c.arc(0,0,34,0,Math.PI*2);c.fillStyle='#10273b';c.fill();
      for(const side of [-1,1]){
        c.beginPath();c.moveTo(-13,0);c.lineTo(0,side*26);c.lineTo(13,0);
        c.fillStyle=side<0?'#ff704b':'#effbf8';c.fill();
      }
      c.restore();c.fillStyle='#438493';c.fillRect(20,225,175,2);
    }
    label(52,'鹭岛   /   导航',27,'#7befe1');label(124,name.slice(0,8),41,'#ffffff');
    label(188,dist?(dist<1000?Math.round(dist)+' m':(dist/1000).toFixed(1)+' km'):name==='已到附近'?'请停靠':target?'靠近道路':'厦门',38,'#ffc386');
    label(282,'M   选择目的地',25,'#b6d5e1');
    tex.needsUpdate=true;
  }
  function update(m,S,dt,lift,shift){
    if(!m.interior||m._rider||!ctx.roadGuide)return;
    const unit=rigs.get(m)||bind(m,lift,shift);
    if(active!==unit){hide();active=unit;unit.visible=true;time=0;}
    time-=dt;refresh-=dt;
    if(time>0)return;time=.18;
    m.saloon?.speed(S.v);
    const [pts,title]=navigate(S),key=[Math.round(S.x),Math.round(S.z),Math.round(S.yaw*65),illustrated&&Math.round(S.v*3.6),illustrated&&ctx.U.uNight.value>.45,title].join('-');
    if(cache===key&&pts===oldLine)return;
    cache=key;oldLine=pts;paint(S,pts,title);
  }
  return {update,hide};
}
