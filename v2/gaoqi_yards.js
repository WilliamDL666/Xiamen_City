// 岛北航空工业与港区仓储，位置取本版工业楼基长边卷帘门，见 tools/v2/gaoqi_yards.py。
import {fitout} from './arcade_kit.js?v=1012';

export async function yardKit(ctx,{b}){
  if(!b.length)return;
  const res=await fetch('data/gaoqi_yards.json?v=1012');
  if(!res.ok)throw new Error('装卸作业区数据不可用 '+res.status);
  const rows=await res.json(),cells=new Map(),step=310;
  for(const [i,[x,z,a]] of rows.entries()){
    const u=Math.floor(x/step),v=Math.floor(z/step),key=u*1000+v;
    if(!cells.has(key))cells.set(key,{x:(u+.5)*step,z:(v+.5)*step,items:[]});
    cells.get(key).items.push([x,z,a,i]);
    const p=[[-1.12,3.1],[1.12,3.1],[1.12,11.7],[-1.12,11.7]].map(([u,v])=>[x+u*Math.cos(a)+v*Math.sin(a),z-u*Math.sin(a)+v*Math.cos(a)]);
    const xs=p.map(q=>q[0]),zs=p.map(q=>q[1]);
    const col={p,bb:[Math.min(...xs),Math.min(...zs),Math.max(...xs),Math.max(...zs)],y0:2,y1:5.55};
    if(ctx.addColl)ctx.addColl(col);else ctx.colliders.push(col);
  }
  function build(cell){
    const k=fitout(ctx.THREE,ctx.scene,'高崎 · 货运装卸平台');
    for(const [x,z,a,i] of cell.items){
      const c=Math.cos(a),s=Math.sin(a),y=2.095;
      const pos=(u,h,v)=>[x+c*u+s*v,y+h,z-s*u+c*v];
      const box=(u,h,v,w,H,d,col,ang=0)=>k.box(...pos(u,h,v),w,H,d,col,a+ang);
      const white='#fff1cc',orange='#f7b23d',navy='#22455b',iron='#414b56',rubber='#222937';
      const color=['#0c94a4','#fa7340','#4687b8','#e2b341','#fbf6ea'][i%5];
      box(0,-.16,12.5,16.85,.16,19.52,i%2?'#888f93':'#848a85');
      for(const x of [-6,-2,2,6])box(x,.004,8.27,.12,.014,10.68,white);
      for(const x of [-4,0,4])box(x,.004,3.01,4,.014,.13,white);
      box(0,.008,14.29,15.84,.018,.13,orange);
      for(let j=-6;j<=6;j++)box(j*1.056,.006,15.3,.35,.015,1.93,orange,-.43);
      for(let j=-3;j<=3;j++)box(j*2,.006,20.3,1.15,.014,.15,white);
      box(0,.007,18.21,3.78,.015,.25,white);
      for(const side of [-1,1])box(1.57,.007,18.21+.378*side,.262,.021,1.36,white,-side*.96);
      // 厢式货车。车尾朝向卷帘门，蓝灰挡风玻璃、示廓灯、后视镜、侧防护栏和三轴轮组。
      box(0,.019,7.4,2.94,.004,9.09,'#70767b');
      box(0,.024,7.4,2.43,.004,8.66,'#50595f');
      box(0,.47,7.37,2.04,.42,8.42,iron);
      box(0,.91,6.18,2.36,2.71,6.31,'#eaf0e9');
      box(0,.94,6.18,2.4,.24,6.38,color);
      box(0,3.55,6.18,2.4,.12,6.39,'#bac9cc');
      box(0,.68,10.63,2.37,.95,2.16,color);
      box(0,1.58,10.59,2.29,1.16,1.96,'#23405a');
      box(0,2.72,10.58,2.37,.26,2.1,color);
      box(0,2.97,10.17,2.23,.29,1.1,color);
      box(0,.48,11.71,2.43,.28,.18,'#596878');
      box(0,.82,11.73,1.41,.65,.074,navy);
      for(let j=0;j<4;j++)box(0,.88+j*.15,11.78,1.31,.043,.06,'#aab8bd');
      box(0,.51,11.82,.57,.2,.04,'#ffc53c');
      for(const side of [-1,1]){
        box(side*.932,.86,11.73,.39,.26,.11,'#fff8bd');
        box(side*1.16,1.58,11.46,.081,1.17,.145,color);
        box(side*1.144,1.45,9.89,.1,1.36,.45,color);
        box(side*1.34,2.12,11.11,.34,.082,.1,rubber);
        box(side*1.48,1.96,11.11,.13,.55,.25,iron);
        box(side*1.197,1.45,6.16,.023,.48,6.12,color);
        for(let j=0;j<10;j++)box(side*1.195,1.99,3.36+j*.62,.05,1.45,.051,'#c4d4d8');
        const band=x>2000?'#136a97':'#127e83';
        box(side*1.222,2.26,6.24,.041,.92,5.68,band);
        k.sign(...pos(side*1.252,2.28,6.24),5.58,.86,x>2000?'鹭 岛 空 运':'鹭 江 物 流',band,white,a+side*Math.PI/2,x>2000?'XIAMEN   AIR   CARGO':'XIAMEN   MARINE   LOGISTICS');
        for(let j=0;j<4;j++)box(side*1.217,1.01,3.58+j*1.72,.041,.088,.44,orange);
        box(side*1.201,1.28,10.23,.04,.074,.29,navy);
        box(side*1.207,.27,10.99,.087,.128,.51,'#556066');
        for(let j=0;j<2;j++)box(side*1.133,.34+j*.22,7.89,.07,.09,3.45,'#b0c0ca');
        for(const d of [4.13,5.45,10.43]){
          k.oval(...pos(side*1.066,.477,d),.23,.5,.5,rubber,9);
          k.oval(...pos(side*1.25,.477,d),.069,.29,.29,'#c3cacc',8);
          k.oval(...pos(side*1.303,.477,d),.036,.149,.149,iron,6);
        }
      }
      // 货盘与捆带、周转箱、隔离锥、花池，在车道两侧留出进出空间。
      const side=i%2?1:-1;
      // 另一侧是待入库的板货和手动液压叉车。
      const bay=-side*4.22;
      box(bay,.02,9.35,2.24,.086,2.88,iron);
      for(const dir of [-1,1])box(bay+dir*.62,.1,9.69,.23,.14,2.39,orange);
      box(bay,.22,9.3,2.09,.12,1.82,'#b58550');
      for(let j=0;j<2+i%2;j++)for(const dir of [-1,1]){
        const u=bay+dir*.502;
        box(u,.35+j*.51,9.31,.983,.487,1.7,j===1?'#b7854d':'#d1a16a');
        box(u,.35+j*.51,9.31,.14,.496,1.72,'#efcb93');
        box(u+.27,.52+j*.51,10.174,.24,.124,.011,white);
      }
      box(bay,.09,10.89,1.23,.43,.4,orange);
      box(bay,.41,10.89,.105,.84,.101,iron);
      box(bay,1.21,10.89,.8,.074,.09,rubber);
      for(const d of [-1,1])k.oval(...pos(bay+d*.38,.169,10.97),.107,.153,.147,rubber,6);
      for(let j=0;j<3;j++){
        const x=side*4,z=4.32+j*2.27;
        box(x,.02,z,1.91,.21,1.7,'#955d39');
        for(let n=0;n<2+(i+j)%2;n++){
          box(x,.24+n*.56,z,1.82,.546,1.62,j===1?'#5586a2':'#c39761');
          for(const s of [-1,1])box(x+s*.58,.24+n*.56,z,.062,.56,1.65,white);
        }
        k.turn(...pos(-side*2.32,.03,z),[[.25,0,iron],[.19,.06,'#f84e18'],[.13,.31,white],[.085,.44,'#f84e18'],[.031,.67,'#f84e18']],7);
      }
      for(const s of [-1,1]){
        const x=7.16*s;
        box(x,0,7.18,1.46,.5,7.75,'#c9c2ad');
        for(let j=0;j<6;j++)k.oval(...pos(x,.72,4.03+j*1.26),.73,.58,.81,j%3?'#518e4e':'#79aa46',6);
      }
      const u=-side*4.4;
      k.tube(...pos(u,0,3.73),.082,2.7,iron,7);
      box(u,1.78,3.73,2.53,1.12,.14,navy);
      k.sign(...pos(u,1.81,3.81),2.48,1.05,x>2000?'航空货运':'港区仓储',navy,white,a,'LOADING  /  '+String(i+1).padStart(3,'0'));
    }
    cell.root=k.flush();
  }
  const list=[...cells.values()];
  let px=Infinity,pz=Infinity,py=Infinity;
  const queue=[];
  function update(){
    const {x,y,z}=ctx.camera.position,n=ctx.U.uNight.value;
    if(Math.abs(x-px)+Math.abs(z-pz)+Math.abs(y-py)>39){
      px=x;pz=z;py=y;queue.length=0;
      for(const cell of list){
        cell.d=Math.hypot(cell.x-x,cell.z-z,y);
        if(cell.root)cell.root.visible=cell.d<875;
        else if(cell.d<875)queue.push(cell);
      }
      queue.sort((a,b)=>b.d-a.d);
    }
    if(queue.length)build(queue.pop());
    for(const cell of list)if(cell.root?.visible)cell.root.children[0].material.color.setRGB(1-.72*n,1-.74*n,1-.62*n);
  }
  ctx.onFrame.push(update);
  update();
}
