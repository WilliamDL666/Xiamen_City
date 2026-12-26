// 环岛沙滩。小物按真实地形三角面摆放，一批网格循环使用。记录本局找到的品种。
import {kitchen} from './retail_food.js?v=1012';
import {coastPoint,sandLevel} from './tide_plan.js?v=1012';
const {sin,cos,abs,PI,hypot}=Math;
function collectible(T,kind){
  const k=kitchen(T), star=kind===2;
  const ground='#ad825d',edge='#ffeec4';
  k.oval(0,.004,0,.166,.009,.133,ground,16);
  if(star){
    for(let j=0;j<5;j++){
      const a=j*PI*.4;
      const pt=(d,u=0,h=0)=>[d*cos(a)+u*sin(a),h,d*sin(a)-u*cos(a)];
      for(const s of [-1,1]){
        k.panel([pt(0,0,.067),pt(.068,.044*s,.015),pt(.208,0,.01),pt(.16,0,.033)],s===1?'#f57e44':'#ffac59');
        k.panel([pt(0,0,.067),pt(.067,.044*s,.016),pt(.04,.068*s,.019),pt(0,0,.067)],'#ff9850');
      }
      for(let i=0;i<5;i++)k.oval(...pt(i*.033,0,.068-i*.0074),.01,.009,.01,edge,5);
    }
  }else if(kind===0){
    for(let i=0;i<24;i++){
      function fan(j,d){
        const a=j*.092-1.105,t=d*(.275-.0065*(j%2));
        return [sin(a)*t,.017+.075*sin(d*2.76)*cos(a)+j%2*.009,cos(a)*t-.134];
      }
      for(let n=0;n<5;n++)k.panel([fan(i,n*.2),fan(i+1,n*.2),fan(i+1,n*.2+.2),fan(i,n*.2+.2)],
        n===4?edge:n===3?'#e8a77d':i%2?'#ffcab2':'#eb8068',i%2?1.17:.91);
    }
    k.oval(0,.019,-.126,.031,.014,.022,edge);
  }else{
    k.turn(0,.013,0,[[.115,0,'#e89864'],[.149,.051,edge],[.122,.102,'#d7875e'],[.099,.115,edge],[.082,.132,'#bb6956'],[.066,.156,edge],[.034,.167,'#efae74'],[0,.186,edge]],18,.87,.058);
    for(let i=0;i<16;i++){
      const a=.393*i;k.oval(.133*sin(a),.08,.114*cos(a),.014,.015,.014,'#d47b4e',5);
    }
    k.oval(0,.056,.095,.072,.054,.092,edge);
    k.oval(0,.054,.132,.059,.043,.06,'#a8553d');
  }
  return k.mesh(true);
}
export function beachLife(ctx,root){
  const T=ctx.THREE, names=['扇贝壳','花纹海螺','橘色海星','沙蟹'];
  const collection=new Set(), mats=[],d=new T.Object3D();
  let chosen=null,hint=null;
  function seed(shore){
    const list=shore.treasure=[];
    // 现有潮间带仅在最窄的浅水带有蟹。往干沙延伸，让走近的人能观察横移。
    for(let i=0;i<57;i++){
      const u=(i*19.73+3)%95-47.5,v=-3-(i*7.131+shore.id*8)%22;
      const [x,z]=coastPoint(shore.site,u,v);
      const y=sandLevel(ctx.ground,x,z);
      if(y<.67||y>2.025||Math.abs(y-ctx.ground(x,z))>.23)continue;
      const nx=sandLevel(ctx.ground,x+.17,z)-y,nz=sandLevel(ctx.ground,x,z+.17)-y;
      if(abs(nx)+abs(nz)>.103)continue;
      if(i%4===0){
        const left=sandLevel(ctx.ground,...coastPoint(shore.site,u-.97,v));
        const right=sandLevel(ctx.ground,...coastPoint(shore.site,u+.97,v));
        if(abs(left-y)+abs(right-y)<.18)shore.crabs.push({u,v,h:y,left,right,phase:i*3.1,s:1.14+i*.003,alert:0});
      }else list.push({x,y,z,nx,nz,kind:i%3,scale:.85+.34*cos(i*5),i});
    }
  }
  function look(p,item){
    const distance=hypot(item.x-p.x,item.z-p.z);
    if(abs(p.y-item.y)<1&&distance<2.21&&(!chosen||distance<chosen.distance))chosen={distance,item};
  }
  function begin(){
    chosen=null;
    if(!mats.length)for(let i=0;i<3;i++){
      const src=collectible(T,i),o=new T.InstancedMesh(src.geometry,src.material,120);
      o.frustumCulled=false;o.name='潮间带 · '+names[i];root.add(o);mats.push(o);
    }
    mats.forEach(o=>o.count=0);
  }
  function render(shore,p,time){
    if(!shore.treasure)seed(shore);
    for(const item of shore.treasure){
      if(item.until>time)continue;
      const {x,y,z,kind,nx,nz,i,scale}=item;
      const o=mats[kind];
      if(o.count>=120)continue;
      d.position.set(x,y+.009,z);d.rotation.set(-Math.atan2(nz,.17),i*2.399,Math.atan2(nx,.17),'XZY');
      d.scale.setScalar(scale);d.updateMatrix();o.setMatrixAt(o.count++,d.matrix);
      if(!(item.rest>time))look(p,item);item.time=time;
    }
  }
  function end(){
    for(const m of mats){
      m.visible=m.count>0;m.instanceMatrix.needsUpdate=true;
      const n=ctx.U.uNight.value;m.material.color.setRGB(1-.52*n,1-.6*n,1-.54*n);
    }
    if(ctx.getMode?.()!=='walk'||ctx.seaSwim?.active||ctx.sharedBike?.active||ctx.avatar?.busy()||ctx.phoneUI?.open)chosen=null;
    if(!chosen){if(hint)hint.style.display='none';return}
    if(!hint){
      hint=document.createElement('div');hint.className='panel xprompt';
      hint.innerHTML='<kbd>F</kbd><div><span></span><small></small></div>';
      document.body.appendChild(hint);
    }
    const i=chosen.item.kind;
    hint.style.display='flex';hint.querySelector('span').textContent=(i===3?'捧起':i===2?'观察':'拾起')+names[i];
    hint.querySelector('small').textContent='赶海图鉴 · 本次探索 '+collection.size+' / 4';
  }
  addEventListener('keydown',e=>{
    if(!chosen||e.repeat||e.code!=='KeyF'||ctx.getMode?.()!=='walk'||ctx.avatar?.busy()||ctx.phoneUI?.open||e.target.closest?.('input,textarea,[contenteditable]'))return;
    e.preventDefault();e.stopImmediatePropagation();
    const {item}=chosen;collection.add(item.kind);ctx.emit?.('beach_pick',{id:item.kind});if(item.kind===2)item.rest=item.time+5;else item.until=item.time+120;
    if(item.crab)item.crab.release=item.time+9;
    ctx.toast?.(names[item.kind]+' · '+collection.size+' / 4',['拾到一枚扇贝壳','收下一枚花纹海螺','观察完海星，留在浅滩','沙蟹在掌心动了动，你把它放回潮沟'][item.kind]);
    chosen=null;hint.style.display='none';
  },true);
  ctx.intertidal.collection=collection;
  return {begin,render,end,look};
}
