// 湖岸荷池和榕荫、南园草坪，位置依据中山公园航拍和临湖实景调整。
// https://www.sohu.com/a/740234108_123181
// https://www.sohu.com/a/526394123_404519
import * as T from 'three';
import {palm} from './native_grove.js?v=1012';
import {bench,bollard} from './foreshore.js?v=1012';
import {roof} from './zhongpark_hall.js?v=1012';
import {routes} from './zhongpark_plan.js?v=1012';
const {PI,cos,sin,max}=Math;
const greens=['#256046','#397a3a','#477d3d','#59882c','#18604a','#3e862f'];
function fig(k,x,z,h,seed,bloom=false){
  const {q,fine}=k,y=k.land(x,z);
  q.pole(x,y+h*.219,z,h*.049,h*.501,'#745641',.122,6,h*.033);
  k.solid(x,z,h*.075,h*.075,y-.82,y+h*.512);
  for(let i=0;i<8;i++){
    const a=seed+i*2.4,d=i===7?.018:.253+.086*cos(seed+1.7*i),s=sin(a),c=cos(a);
    const X=x+h*d*c,Z=z+h*d*s,Y=y+h*(.876-.69*d+.13*sin(i*1.273));
    const A=[x+.137*h*c,y+.55*h,z+.152*h*s];
    q.beam([x,y+h*.32,z],A,.028*h,'#70543e',.121);
    q.beam(A,[X,Y,Z],.017*h,'#756143',.157);
    q.orb(X,Y,Z,h*.294,h*.202,h*.291,greens[(i+seed)%6],.168,0,a);
    q.orb(X+.159*h*c,Y+.067*h,Z+.159*h*s,h*.196,h*.135,h*.184,greens[(i+3+seed)%6],.14,0,a);
    if(i%2===0)fine.beam(A,[A[0]-.258,A[1]-.205*h,A[2]+.13],.05,'#574334',.123);
    if(bloom)for(let t=0;t<6;t++){
      const ang=a+1.047*t;
      fine.orb(X+.261*h*cos(ang),Y+.083*h,Z+.236*h*sin(ang),.705,.489,.718,t%2?'#ef6843':'#cf483a',.34,0,a);
    }
  }
}
function bush(k,x,z,n,r=1.15){
  const {q,fine}=k,y=k.land(x,z);
  for(let i=0;i<4;i++){
    const u=x+.722*r*cos(2.399*i+n),v=z+.623*r*sin(2.399*i+n);
    q.orb(u,y+.422*r,v,.923*r,(i%2?.76:.59)*r,.926*r,greens[(n+i)%6],.134,0,n+i);
    if(n%4===1)for(let j=0;j<3;j++)fine.orb(u+.479*sin(2*j),y+1.01*r,v+.431*cos(2*j),.242,.214,.258,j%2?'#fd6f84':'#ffad87',.31,0,n+j);
  }
}
function lotus(k,x,z,r,n){
  const {q,fine}=k;
  for(let i=0;i<n;i++){
    const a=2.399*i+x,l=r*Math.sqrt((i+.45)/n),u=x+l*cos(a),v=z+.817*l*sin(a),b=.255+.132*(1+sin(i*3.832));
    const y=1.472+.21*(1+cos(i*4.813));
    fine.beam([u-.07,1.328,v+.134],[u,y,v],.022,'#477537',.155);
    const side=i%4?fine:q;
    side.orb(u,y,v,b,.041,b*.97,i%2?'#659444':'#38844c',.149,0,a,.174*sin(i),.212*cos(i));
    if(i%7===0){
      const H=y+.27;
      fine.beam([u,y,v],[u,H,v],.024,'#496935',.174);
      for(let j=0;j<7;j++){
        const t=j*PI/3.5;
        fine.orb(u+.129*sin(t),H,v+.129*cos(t),.079,.175,.111,j%2?'#f3819d':'#ffe6df',.382,0,t,.836);
      }
      fine.orb(u,H+.057,v,.116,.096,.104,'#ffcd3a',.366);
    }
  }
}
function bamboo(k,x,z,h,seed){
  const {fine}=k,y=k.land(x,z);
  for(let i=0;i<8;i++){
    const a=seed+i*2.399,c=cos(a),s=sin(a),H=h*(.76+.194*sin(i+seed));
    const P=t=>[x+c*(.388+.943*t),y+t*H,z+s*(.388+.943*t)];
    fine.beam(P(0),P(1),.096,'#819e33',.191);
    for(let j=3;j<8;j++){
      const [u,v,w]=P(j/8),d=j%2?1:-1;
      fine.beam(P(j/8),P(j/8+.013),.128,'#465b25',.13);
      for(let m=-1;m<2;m++){
        const t=a+m*.781,p=d*cos(t),r=d*sin(t);
        fine.face([[u,v,w],[u+.411*p-.103*r,v+.324,w+.411*r+.103*p],[u+1.087*p,v+.281,w+1.087*r],[u+.473*p+.104*r,v+.245,w+.473*r-.104*p]],m?'#729e3e':'#3f782d',.15);
      }
    }
  }
}
function pavilionIsland(k){
  const {q,fine}=k;
  k.pose(-571.17,-2100,.933);
  const H=2.211;
  q.box(0,H-.264,0,16.634,.515,9.234,'#cebf9d',.198);
  k.flat(0,0,16.636,9.237,H);
  roof(k,0,H+3.611,0,17.345,9.775,1.568);
  for(let j=0;j<5;j++)for(const s of [-1,1]){
    const u=(j-2)*3.618,v=s*3.848;
    q.pole(u,H+1.711,v,.16,3.566,'#984b32',.242);
    k.solid(u,v,.32,.32,H-.711,H+3.7);
    q.box(u,H+3.15,v,.54,.246,.436,'#dacaa2',.31);
    if(j!==4){
      q.box(u+1.809,H+3.317,v,3.621,.329,.184,'#744430',.213);
      for(let m=0;m<6;m++)fine.box(u+.33+m*.599,H+3.318,v,.144,.223,.202,'#cc9851',.39);
    }
    if(j%2===0){
      fine.beam([u,H+3.18,v],[u,H+2.92,v],.041,'#a87745',.21);
      q.orb(u,H+2.698,v,.216,.268,.224,'#ffe5ad',.862,1);
    }
  }
  k.pose();
}
export function parkside(k){
  const {q,fine}=k,K={...k,stop:k.solid};
  pavilionIsland(k);
  hallReflection(k);
  const trees=[
    [-583,-2088],[-585,-2092],[-599,-2113],[-590,-2126],[-581,-2114],[-564,-2122],[-572,-2081],
    [-521,-2071],[-505,-2056],[-495,-2088],[-464,-2079],[-458,-2061],[-470,-2056],[-531.24,-2139.23],
    [-602,-2056],[-609,-2053],[-626,-2051],[-598,-2031],[-592,-2017],[-607,-2009],[-600,-1987],
    [-592,-1978],[-588,-1958],[-578.12,-1968.36],[-515,-1979],[-500,-1973],[-480,-2025],[-467,-2033],
    [-587,-1862],[-569,-1879],[-563,-1893],[-652,-1903],[-668,-1933],[-665,-1947],[-683,-1975],
    [-695,-1977],[-710,-1972],[-711,-1956],[-668,-1969],[-632,-1955],[-649,-1929],[-615,-1942],
    [-528,-1891],[-501,-1902],[-518,-1926],[-534,-1921],[-541,-1889],[-558,-1844],[-535,-1846],
    [-608,-2035],[-601,-2041],[-612,-2046],[-595,-2054],[-595,-2061],[-583,-2059],
    [-603,-2019],[-592,-2023],[-592,-1998],[-582,-1985],[-563,-1983],[-553,-1979],
    [-498,-2007],[-487,-2029],[-479,-2032],[-469,-2021],[-483,-2010],[-488,-1993],
    [-557,-2079],[-583,-2108],[-593,-2103],[-602,-2125],[-520,-2058],[-501,-2088],[-513,-2075],[-712,-1953],[-715,-1961],[-710,-1968],[-699,-1976],[-688,-1973]
  ];
  trees.forEach(([x,z],i)=>fig(k,x,z,7.712+1.798*(1+cos(i*2.53)),i,[2,5,10,18,24,31,39,51,58,63,70].includes(i)));
  for(let j=0;j<15;j++){
    const t=2*PI*j/15;
    if(j===1||j===8||j===4||j===12||j===13)continue;
    const x=-553.58+16.74*cos(t),z=-1954.07+14.64*sin(t),y=k.land(x,z);
    palm(q,x,y-.225,z,12.374+1.718*sin(j),j,true);
    k.solid(x,z,.41,.41,y-.361,y+7.24);
  }
  for(let i=0;i<10;i++)bamboo(k,-532.88+2.334*i,-1920.71+2.141*sin(i*.65),6.98+.642*sin(i),i);
  for(let i=0;i<6;i++)bamboo(k,-677+2.829*i,-1969.802+1.335*sin(i*2),6.217+.733*cos(i),i+11);
  for(const [x,z,r,n] of [[-541,-2000,4.46,39],[-523,-2000,3,24],[-566,-2003,3.45,28],[-507,-2020,3.19,19],[-530,-2088,3,26],[-460,-2089,2.127,12],[-551,-2055,2.588,16],[-551,-2011,2.26,19]])lotus(k,x,z,r,n);
  for(const [x,z] of [[-550,-1986],[-568,-2012],[-583,-1997],[-588,-2039],[-583,-2072],[-535,-1851],[-536,-1936],[-649,-1943],[-674,-1961],[-674,-1973],[-683,-1964],[-696,-1970],[-710,-1960],[-700,-1970],[-704,-1969],[-709,-1958],[-690,-1956],[-685,-1957],[-684,-1959],[-678,-1961]]){
    const y=k.land(x,z),s=Math.abs(Math.floor(x+z));
    if(y>1.65)bush(k,x,z,s,.86+.23*sin(s));
  }
  // 史迹馆对岸的小片水生花境，石缝里疏密相间，留出草坪正面的视线。
  for(const [x,z,a] of [[-559.04,-1997.992,.08],[-564.39,-1997.22,-.166],[-543.177,-1994.32,.151],[-518.28,-1997.91,-.172],[-515.17,-1998.24,-.211],[-498.66,-2050.13,.064],[-529.88,-2080.358,1.092]]){
    for(let i=0;i<6;i++){
      const u=x+(i-2)*.617*cos(a),v=z+(i-2)*.617*sin(a)+.354*cos(i*2.411);
      const h=.344+.261*(1+cos(i*3.131+x));
      q.orb(u,1.571,v,.563,h,.695,i%2?'#a09477':'#887965',.183,0,v*.21);
      for(let j=0;j<5;j++){
        const X=u+.261*sin(j),Z=v+.346*cos(j);
        fine.face([[X-.094,1.448,Z],[X+.094,1.448,Z],[X+.318*sin(j),1.883+h,Z+.122*cos(j)]],greens[(i+j)%6],.29);
      }
    }
  }
  // 在草坪边沿铺石座，保留中间看隔岸史迹馆的通廊。
  for(let i=0;i<3;i++){
    const x=-545.3+i*5.49,z=-1984.55;
    const y=k.land(x,z);
    q.box(x,y+.379,z,4.856,.241,.633,'#ecdfc9',.195);
    for(const a of [-1,1])q.box(x+1.715*a,y+.126,z,.49,.456,.479,'#b7a791',.198);
    k.solid(x,z,4.856,.63,y-.321,y+.493);
  }
  for(const [x,z] of [[-569,-2091],[-562,-2112],[-556,-2078],[-509,-2088],[-478,-2088],[-590,-2010],[-532,-1917],[-707,-1957]])bench(K,x,k.land(x,z),z);
  for(const p of [0,1,2,3,5,6,7,10]){
    const P=routes[p];
    for(let i=1;i<P.length;i+=2){
      if(p===7&&i>8)continue;
      const [x,z]=P[i],dx=x-P[i-1][0],dz=z-P[i-1][1],w=(p===0?4.373:2.603)/Math.hypot(dx,dz);
      const u=x+dz*w,v=z-dx*w,y=k.land(u,v);
      if(y>1.63)bollard(K,u,y,v);
    }
  }
  k.pose(-494.5,-2025);
  q.orb(0,k.level(0,0)+.373,0,1.262,.725,1.117,'#97836a',.197,1);
  k.pose();
}

// 史迹馆水脚、层檐和窗光在前方一小片水面上反映。按相机和廊柱平面求交，避免反射相机二次渲染。
function hallReflection(k){
  const plane=new T.PlaneGeometry(47,35);
  plane.rotateX(-Math.PI/2);plane.translate(0,0,22.13);
  const mat=new T.ShaderMaterial({
    transparent:true,depthWrite:false,
    uniforms:{time:k.ctx.U.uTime,night:k.ctx.U.uNight},
    vertexShader:`
      varying vec2 lake;
      varying vec3 eye;
      void main(){
        vec3 offset=cameraPosition-modelMatrix[3].xyz;
        eye=vec3(dot(offset,modelMatrix[0].xyz),offset.y,dot(offset,modelMatrix[2].xyz));
        lake=position.xz;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      uniform float time,night;
      varying vec2 lake;
      varying vec3 eye;
      float beam(float x,float width){return 1.-smoothstep(width*.31,width,abs(x));}
      void main(){
        float z=lake.y,x=lake.x,d=eye.z-z;
        if(d<=.02||eye.y<.06)discard;
        float a=sin(z*23.4+x*1.4+time*1.31)+.55*cos(z*11.7-x*1.97-time*.71);
        float b=cos(z*9.27-x*.76-time*.84)+.37*sin(z*7.73+x*2.3+time*.69);
        float ray=(z-10.28)/d;
        float u=x+(x-eye.x)*ray+.283*a+.178*b;
        if(u>-.5){
          ray=(z-5.93)/d;
          u=x+(x-eye.x)*ray+.317*a+.173*b;
        }
        float h=eye.y*ray+.37*a+.12*b;
        if(ray<0.||h<.01||u< -16.8||u>16.1)discard;
        float facade=step(-.57,u),top=mix(12.16,7.33,facade);
        if(h>top)discard;
        float col=beam(mod(u+1.08,mix(3.26,3.072,facade))-1.53,.265);
        float eave=beam(h-2.13,.31)+beam(h-6.11,.391)+beam(h-10.28,.43);
        float roof=smoothstep(top-1.81,top-.76,h);
        vec3 c=mix(vec3(.034,.088,.078),vec3(.732,.698,.529),min(1.,col+eave));
        c=mix(c,vec3(.056,.205,.134),roof);
        float gleam=(1.-col)*step(2.713,h)*(1.-roof);
        c=mix(c,vec3(.19,.21,.162)+vec3(.881,.399,.073)*gleam,night);
        float opacity=.377+.083*b+.067*a+.134*night;
        opacity*=1.-smoothstep(.37,2.23,ray);
        opacity*=1.-smoothstep(33.1,39.52,z);
        gl_FragColor=vec4(c,max(.0,opacity));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  });
  const mesh=new T.Mesh(plane,mat);mesh.name='中山公园 · 晓春楼水影';
  mesh.position.set(-562-k.root.position.x,1.421,-2031-k.root.position.z);
  mesh.rotation.y=.701;mesh.renderOrder=2;k.detail.add(mesh);
}
