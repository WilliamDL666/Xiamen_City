// 草地上散步，人在身边会扑翼绕开，落回原来的草坪。身、头与两翼在同一批里更新。
import * as T from 'three';
import {masonry} from './coast_batch.js?v=1012';

const PI=Math.PI;
function pigeon(ctx){
  const tmp=new T.Group(),q=masonry(ctx,tmp,'鸽群'),white='#fff8e9';
  q.orb(0,.166,0,.089,.095,.164,white,.234,1,0,-.184);
  q.orb(0,.247,.093,.066,.095,.063,'#e6e8df',.235,0,0,.231);
  for(let j=0;j<4;j++){
    const x=(j-1.5)*.028;
    q.orb(x,.184,-.171,.022,.018,.114,j%2?white:'#dfded6',.239,0,-x*1.688,.172);
  }
  for(const s of [-1,1]){
    q.beam([s*.032,.127,.011],[s*.033,.016,.013],.012,'#b25243',.244);
    q.beam([s*.033,.012,.006],[s*.037,.013,.063],.012,'#c75e43',.249);
  }
  // 几何分段标在顶点属性里，翻找种子时只转动颈部。
  const neck=q.finish();
  const h=masonry(ctx,tmp,'头颈');
  h.orb(0,.311,.119,.058,.059,.068,white,.26,1);
  h.pole(0,.3,.198,.02,.072,'#e69c6b',.214,7,.002,PI/2+.125);
  for(const s of [-1,1])h.orb(s*.053,.32,.135,.011,.012,.012,'#242d32',.087,0);
  const head=h.finish(),wing=masonry(ctx,tmp,'双翼');
  for(const s of [-1,1]){
    wing.orb(s*.102,.219,-.042,.034,.061,.154,'#ebeae9',.243,0,0,-.162);
    for(let j=0;j<6;j++){
      const x=s*(.142-.003*j),z=-.176+j*.0385;
      wing.face([[s*.083,.226,z+.073],[s*.095,.204,z+.027],[x,.114,z-.131],[x,.123,z-.151],[s*.135,.153,z-.114]],j>3?'#efefdd':'#ced5d5',.154);
    }
  }
  return [neck,head,wing.finish()];
}

function flockMesh(ctx,parent,count){
  const parts=pigeon(ctx),g=new T.BufferGeometry();
  const order=[],role=[],pos=parts.map(t=>t.geometry.getAttribute('position').count);
  let offset=0;
  for(let i=0;i<parts.length;i++){
    for(const n of parts[i].geometry.index.array)order.push(n+offset);
    for(let j=0;j<pos[i];j++)role.push(i);
    offset+=pos[i];
  }
  for(const name of ['position','normal','color','nightLamps']){
    const arr=parts.flatMap(t=>Array.from(t.geometry.attributes[name].array));
    g.setAttribute(name,new T.Float32BufferAttribute(arr,3));
  }
  g.setIndex(order);g.setAttribute('part',new T.Float32BufferAttribute(role,1));
  const motion=new T.InstancedBufferAttribute(new Float32Array(count*2),2);
  g.setAttribute('motion',motion);
  const mat=parts[0].material,compile=mat.onBeforeCompile;
  mat.customProgramCacheKey=()=> 'pigeons-1';
  mat.onBeforeCompile=s=>{
    compile(s);
    s.vertexShader=`
      attribute vec2 motion;
      attribute float part;
      mat2 turn(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}
      `+s.vertexShader.replace('#include <beginnormal_vertex>',`
      #include <beginnormal_vertex>
      float side=sign(position.x);
      if(part>1.5)objectNormal.xy=turn(side*motion.y)*objectNormal.xy;
      else if(part>.5)objectNormal.yz=turn(motion.x)*objectNormal.yz;`)
      .replace('#include <begin_vertex>',`
      #include <begin_vertex>
      if(part>1.5){
        vec2 hinge=vec2(side*.079,.229);
        transformed.xy=hinge+turn(side*motion.y)*(position.xy-hinge);
        transformed.x+=side*motion.y*.025;
      }else if(part>.5){
        vec2 joint=vec2(.233,.085);
        transformed.yz=joint+turn(motion.x)*(position.yz-joint);
      }`);
  };
  for(let i=0;i<parts.length;i++){
    parts[i].geometry.dispose();
    if(i)parts[i].material.dispose();
  }
  const body=new T.InstancedMesh(g,mat,count);
  const shade=new T.InstancedMesh(new T.CircleGeometry(1,9).rotateX(-PI/2),new T.MeshBasicMaterial({color:'#283635',depthWrite:false,transparent:true,opacity:.223}),count);
  for(const o of [body,shade]){
    o.boundingSphere=new T.Sphere(new T.Vector3(4,4,-8),22);
    o.instanceMatrix.setUsage(T.DynamicDrawUsage);parent.add(o);
  }
  motion.setUsage(T.DynamicDrawUsage);
  body.name='白鸽、灰鸽和花鸽';shade.name='鸽影';
  return {body,shade,motion};
}

export function parkFlock({root,ctx,update,site},houseX,houseZ,roof){
  const count=61,{body,shade,motion}=flockMesh(ctx,root,count);
  const m=new T.Object3D(),birds=[],colors=['#fffdf5','#faf2dd','#9cabc3','#edf6ff','#9c7969','#fefefd','#bac4c7'];
  for(let i=0;i<count;i++){
    const r=3.21+8.433*((i*13)%49)/49,a=i*2.4;
    const perched=i>=49,x=perched?houseX+(i-54.5)*.963:r*Math.cos(a),z=perched?houseZ:-4.23+.638*r*Math.sin(a);
    birds.push({perched,x,z,a,r,size:.948+(i%5)*.074,phase:i*2.37,start:-30,dir:i%3?1:-1});
    body.setColorAt(i,new T.Color(i>=49&&i%5!==1?'#fffefa':colors[i%7]));
  }
  const data=site.flock={count,air:0,departures:0};
  let last=-1,next=-1;
  update.push((dt,time,night,u,v)=>{
    const p=ctx.camera.position,dist=(p.x+172)**2+(p.z+3671)**2;
    body.visible=dist<142**2;shade.visible=dist<61**2;
    if(!body.visible||time-last<(dist>62**2 ? .103 : .022))return;
    const apparent=Math.min(1,Math.max(.001,(142-Math.sqrt(dist))/28));
    const player=ctx.__P,near=ctx.getMode?.()==='walk'&&player&&player.y<4.961&&player.y>1.43;
    last=time;data.air=0;
    const pass=near&&time>next;
    let launch=0;
    for(let i=0;i<count;i++){
      const b=birds[i],age=time-b.start,k=time*.725+b.phase;
      const dx=b.x-u,dz=b.z-v;
      if(!b.perched&&pass&&age>6.23&&dx*dx+dz*dz<10.63){
        b.start=time+.029*(i%4);b.moved=false;
        b.dir=dx*(b.z+4.23)-dz*b.x>0?1:-1;
        data.departures++;launch++;
      }
      let x=b.x,z=b.z,y=b.perched?roof:2.028,ry=b.a+PI*.5,roll=0,tilt=0;
      const duration=2.57+(i%5)*.233,t=Math.min(1,Math.max(0,(time-b.start)/duration));
      const air=t>0&&t<1;
      if(air){
        const phi=b.a+b.dir*PI*t,arc=Math.sin(PI*t);
        const f=Math.max(0,1-t*6);
        x=b.r*Math.cos(phi)+f*(b.dx||0);z=-4.23+b.r*.638*Math.sin(phi)+f*(b.dz||0);
        y+=(1.11+.54*(i%5)+.83*Math.sin(2.17*PI*t))*arc;
        ry=Math.atan2(-Math.sin(phi)*b.dir,.638*Math.cos(phi)*b.dir);
        roll=b.dir*.173*arc;tilt=-.36*Math.cos(t*PI);
        data.air++;
      }else if(!b.perched){
        if(t===1&&b.start>0&&!b.moved){
          b.a+=b.dir*PI;b.x=-b.x;b.z=-8.46-b.z;b.moved=true;x=b.x;z=b.z;
        }
        const relax=b.moved?Math.min(1,Math.max(0,(age-duration)*3)):1;
        const target=b.a+PI*.5+b.dir*Math.cos(k)*1.174;
        const land=Math.atan2(-Math.sin(b.a)*b.dir,.638*Math.cos(b.a)*b.dir);
        ry=land+Math.atan2(Math.sin(target-land),Math.cos(target-land))*relax;
        const d=.431*Math.sin(k)*relax;
        b.dx=d*Math.sin(ry);b.dz=d*Math.cos(ry);
        x+=b.dx;z+=b.dz;y+=.009*Math.abs(Math.sin(7*k));
      }

      m.position.set(x,y,z);m.rotation.set(tilt,ry,roll,'YXZ');m.scale.setScalar(b.size*apparent);m.updateMatrix();
      body.setMatrixAt(i,m.matrix);
      motion.setXY(i,air?0:1.318*Math.pow(.5+.5*Math.cos(3.217*k),7),air?1.358+1.321*Math.sin(35*time+b.phase):.026*Math.cos(3*k));
      if(shade.visible){
        m.position.set(x,b.perched?roof+.013:2.0254,z);m.rotation.set(0,ry,0);m.scale.set(.129,.1,.192).multiplyScalar(air ? .55 : b.size);m.updateMatrix();
        shade.setMatrixAt(i,m.matrix);
      }
    }
    if(launch)next=time+.19;
    body.instanceMatrix.needsUpdate=motion.needsUpdate=true;
    if(shade.visible)shade.instanceMatrix.needsUpdate=true;
  });
}
