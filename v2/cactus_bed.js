import * as T from 'three';

const {sin,cos,PI,sqrt}=Math;
const pink=['#e45b61','#ff9b40','#ffeb8a','#ed627d','#f9b6aa'];
// 所有金琥共享一份球面。只在近处以表面坐标画棱、刺座和顶端的绒毛。
function barrels({detail,ctx}){
  const list=[],up=new T.Vector3(0,1,0),m=new T.Matrix4(),c=new T.Color();
  const bulb=(x,y,z,r,h,t=0,col='#76932a')=>list.push([x,y,z,r,h,t,col]);
  function finish(){
    const geo=new T.SphereGeometry(1,18,12);
    const mat=new T.MeshLambertMaterial({color:0xffffff});
    mat.userData.toy=true;
    mat.customProgramCacheKey=()=> 'golden-spine-2';
    mat.onBeforeCompile=s=>{
      s.uniforms.night=ctx.U.uNight;
      s.vertexShader='varying vec2 ribUv;\n'+s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n ribUv=uv;');
      s.fragmentShader='varying vec2 ribUv; uniform float night;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
        vec2 p=ribUv*vec2(24.,19.);
        vec2 fd=fwidth(p);
        float cap=smoothstep(.74,.903,ribUv.y);
        float fall=1.-smoothstep(.33,1.1,fd.x);
        float ridge=pow(.5+.5*cos(6.283185*p.x),2.);
        vec2 ring=(fract(p+.5)-.5);
        float d=length(ring*vec2(1.6,1.));
        float ray=cos(6.*atan(ring.y+.0001,ring.x));
        float thorn=1.-smoothstep(.105,.182+max(fd.x,fd.y)*.28,d-ray*.047);
        vec3 tone=mix(vec3(.028,.069,.012),outgoingLight+.095*diffuseColor.rgb*night,.64+fall*(ridge-.42)*.64);
        vec3 spine=vec3(1.,.786,.335)*(1.-.72*night);
        tone=mix(tone,spine,.034+.327*ridge*fall);
        tone=mix(tone,spine*1.43,thorn*fall*.96);
        outgoingLight=mix(tone,spine*1.12,cap*.93)*smoothstep(-.04,.42,ribUv.y);
        #include <opaque_fragment>`);
    };
    const o=new T.InstancedMesh(geo,mat,list.length);
    list.forEach(([x,y,z,r,h,t,col],i)=>{
      m.makeRotationAxis(up,2.86*i).multiply(new T.Matrix4().makeRotationZ(t));
      m.scale(new T.Vector3(r,h,r)).setPosition(x,y,z);
      o.setMatrixAt(i,m);o.setColorAt(i,c.set(col));
    });
    o.name='金琥与花笠丸';o.receiveShadow=true;detail.add(o);
  }
  return {bulb,finish};
}
export function cacti(k){
  const {q,fine}=k,{bulb,finish}=barrels(k);
  function flower(x,y,z,r,i){
    for(let t=0;t<7;t++){
      const a=t*2.4;
      fine.orb(x+.47*r*cos(a),y+.04*r*t,z+.47*r*sin(a),r*.436,r*.33,r*.57,pink[i%5],.29,0,1.57-a,-.58);
    }
    fine.orb(x,y+.34*r,z,r*.44,r*.285,r*.43,'#ffcf70',.35);
  }
  function stem(x,y,z,r,h,c,n=12){
    q.pole(x,y+h*.48,z,r*.85,h*.96,c,.24,n,r);
    q.orb(x,y+h*.953,z,r,Math.min(h*.14,r*1.26),r,c,.23,1);
    for(let i=0;i<n;i++){
      const t=i*PI*2/n,u=sin(t)*r,v=cos(t)*r;
      fine.beam([x+u*.82,y,z+v*.82],[x+u,y+h*.96,z+v],.069*r,i%3?'#97c077':'#77a56b',.17);
    }
  }
  function giant(x,y,z,H,R,phase=0){
    const col=['#2d7962','#429363','#317d6e','#408456'][(phase+4)%4];
    stem(x,y,z,R,H,col);
    for(let i=0;i<5;i++){
      const a=i*2.398+phase,c=cos(a),s=sin(a);
      const r=R*(.53+.077*(i%3)),off=R*(2.2+sin(a)*.55),X=x+c*off,Z=z+s*off;
      const Y=y+H*(.184+i*.084),h=H*(.625-.097*i);
      const p=[x+c*off*.76,Y+.12,Z+s*off*.76];
      q.beam([x,Y,z],p,1.54*r,col,.15);
      q.beam(p,[X,Y+.51,Z],1.76*r,col,.19);
      stem(X,Y+.37,Z,r,h,col,9);
      if((i+phase)%4===1)flower(X,Y+.37+h*.97+r,Z,.11,i);
    }
    if(H>5.75)for(let j=0;j<3;j++){
      const t=j*2.094+phase;
      fine.beam([x+cos(t)*R*3.72,y-.25,z+sin(t)*R*3.72],[x+cos(t)*R,y+H*.29,z+sin(t)*R],.076,'#906e42',.21);
    }
  }
  function rosette(x,y,z,r,I){
    const cols=[['#30786e','#6ab7a5','#c2ddaa'],['#437a34','#95be54','#cde36d'],['#755376','#bf8084','#e1bab1'],['#457879','#73a2b0','#ccdde0']];
    const cc=cols[I%4];
    for(let i=0;i<15;i++){
      const a=i*2.398+I,s=sin(a),c=cos(a);
      const h=r*(.22+i*.04),d=r*(1-.046*i),w=.209*r*(1-.021*i),b=[x,y,z],tip=[x+s*d,y+h,z+c*d];
      const L=[x+s*d*.55-c*w,y+h*.455,z+c*d*.55+s*w],R=[x+s*d*.55+c*w,y+h*.455,z+c*d*.55-s*w];
      const mid=[x+s*d*.693,y+h*.46-.071*r,z+c*d*.693],j=i>8?1:0;
      fine.face([L,b,mid],cc[0],.22);fine.face([mid,b,R],cc[j],.22);
      fine.face([L,mid,tip],cc[1],.23);fine.face([mid,R,tip],cc[2],.21);
    }
  }
  function prickly(x,y,z,h,I){
    for(let i=0;i<7;i++){
      const a=i*2.4+I,dx=h*.25*sin(a),dz=h*.25*cos(a),c=i%3?'#76ad50':'#92b952';
      q.orb(x+dx*.41,y+.27*h,z+dz*.41,.122*h,h*.316,h*.081,c,.24,1,a,-.41);
      q.orb(x+dx*1.12,y+h*(.576+.04*(i%3)),z+dz*1.12,.153*h,h*.24,h*.069,c,.29,1,a,-.56);
      if(i%3===1)flower(x+dx*1.59,y+h*(.754+.04*(i%3)),z+dz*1.59,.061*h,i+1);
    }
  }
  // 砾石坡用同一函数决定石块和植株的落点。
  function bed(X,Y,Z,A,B,H,style,seed){
    const K=24,point=(a,l)=>[X+A*cos(a)*l,Y+.17+H*(1-l*l),Z+B*sin(a)*l];
    const p=(i,l)=>point(i*PI*2/K,l);
    const top=(u,v)=>Y+.17+H*(1-(u/A)**2-(v/B)**2);
    for(let j=0;j<K;j++){
      for(let m=0;m<4;m++){
        const a=m*.25,b=a+.25;
        q.face([p(j,b),p(j+1,b),p(j+1,a),...(m?[p(j,a)]:[])],['#efc684','#ebc07f','#e5bb85','#efd09e'][(j+m)%4],.19);
      }
      const [x,y,z]=p(j,.99);
      q.orb(x,y-.098,z,.24+.064*cos(j),.255+.056*sin(j),.146*Math.max(A,B),['#be8c63','#d2a779','#e2b888','#96634e'][j%4],.19,0,-j*PI*2/K);
    }
    for(let i=0;i<56;i++){
      const a=i*2.398+seed,[x,y,z]=point(a,.957*sqrt((i+1)/56)),r=.035+.042*cos(a)**2;
      fine.orb(x,y+.014,z,r*1.36,r*.52,r,'#b98b54',.17,0,a);
    }
    if(style==='column'){
      for(const [u,v,h,r] of [[0,0,8.9,.404],[-.42,-.22,6.78,.328],[.33,-.4,4.46,.271],[.48,.13,5.2,.334],[-.28,.36,3.3,.163]]){
        giant(X+A*u,top(A*u,B*v)-.12,Z+B*v,h,r,seed++);
      }
    }
    const count=style==='gold'?64:style==='rose'?37:21;
    for(let i=0;i<count;i++){
      const a=i*2.398+seed,l=.9*sqrt((i+.75)/count),[x,y,z]=point(a,l),r=(1.28-.76*l)*(.93+.13*cos(a*3));
      if(style==='gold'||style==='flower'){
        const rr=style==='gold'?.478*r:.3*r;
        for(let p=0;p<2;p++){
          const m=rr*(p?.82:.98);
          const points=[0,1,2,3,4,5,6,7].map(j=>{
            const Xp=x+m*cos(j*PI/4),Zp=z+m*sin(j*PI/4);
            return [Xp,top(Xp-X,Zp-Z)-.036+.018*p,Zp];
          });
          fine.face(points,p?'#a77645':'#c79255',.11);
        }
      }
      if(style==='gold'){
        const w=r*.457*(1+.14*cos(i*1.81));
        bulb(x,y+w*.39,z,w,w*(1+.136*sin(a)),sin(a)*.19,i%3?'#71892b':'#7b992f');
      }else if(style==='flower'){
        bulb(x,y+.087,z,.287*r,.314*r,.18,'#4c8639');
        flower(x,y+.13+r*.29,z,.157,i);
      }else if(style==='wild'&&i%4===0){
        prickly(x,y-.12,z,1.23+r*.76,i);
      }else{
        if(style==='column'&&l<.596)continue;
        rosette(x,y,z,.49+r*.21,i+seed);
      }
    }
    // 两道内切包围盒，保留外缘的圆形通道。
    k.stop(X,Z,A*1.24,B*1.87,Y-1,Y+3);k.stop(X,Z,A*1.87,B*1.26,Y-1,Y+3);
  }
  return {giant,bed,flower,bulb,rosette,prickly,finish};
}
