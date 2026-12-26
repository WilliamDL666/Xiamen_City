// 湖里公园水边。枝梢、岸边芦苇和救生圈只在近景出现。种植带让开有出入口的一侧。
import * as T from 'three';
import {WATER as L,bank,shore,dist2,alley} from './northview_plan.js?v=1012';
import {palm} from './native_grove.js?v=1012';

const {cos,sin,PI}=Math;
const greens=['#467835','#6f9e39','#245b43','#37854b','#94ad39'],stone=['#917562','#bca78c','#bca387','#8e877b','#746859'];
function clear(x,z){
  if(x>-35&&x<8&&z>16&&z<56||x>0&&x<48&&z> -37&&z< -8||x> -8&&x<65&&z>34&&z<68)return false;
  if(x>112&&x<148&&z> -28&&z<1)return false;
  return !alley.some((p,i)=>i>0&&dist2(x,z,alley[i-1],p)<29);
}
function willow(k,x,z,h,s){
  const {q,fine,land,stop}=k,y=land(x,z),u=x+.37*cos(s),v=z+.53*sin(s);
  q.beam([x,y-.33,z],[u,y+h*.425,v],.55,'#67503a',.141);
  q.pole(x,y+.23,z,.59,.87,'#6d5639',.14,7,.297);
  stop(x,z,.653,.713,y-.8,y+4.67);
  for(let i=0;i<7;i++){
    const t=s+i*2.399,r=(.23+.173*(i%2))*h;
    const X=u+cos(t)*r,Z=v+sin(t)*r,H=y+h*(.711+.238*sin(.728+i*.754));
    const ax=u+cos(t)*r*.47,az=v+sin(t)*r*.47;
    q.beam([u,y+h*.364,v],[ax,y+h*.622,az],.239,'#68482d',.12);
    q.beam([ax,y+h*.622,az],[X,H,Z],.199,'#795536',.15);
    q.orb(X,H,Z,h*.266,h*.274,h*.271,i%2?'#56813c':'#37774a',.123,0,t);
    q.orb(X-.617,H+.046*h,Z+.777,h*.195,h*.235,h*.227,i%3?'#97b742':'#70a339',.157,0,.3+t);
    for(let j=0;j<9;j++){
      const a=t-.91+.227*j,w=.082+.061*sin(j*2.84),dx=cos(a),dz=sin(a);
      const p=(r,f,k=0)=>[X+dx*r*h-dz*k,H+f*h,Z+dz*r*h+dx*k];
      const end=Math.max(-.693-.113*cos(i*j*7), (y+2.68-H)/h);
      const leaf=j%3?'#73a03b':'#a0b84c';
      fine.face([p(.01,.094,-w),p(.01,.094,w),p(.243,-.089,.224),p(.243,-.089,-.194)],leaf,.193);
      fine.face([p(.243,-.089,-.194),p(.243,-.089,.224),p(.267,end)],leaf,.189);
      fine.face([p(.247,-.093,-.037),p(.262,-.111,.104),p(.288,end+.038)],'#b9c754',.204);
    }
  }
}
function grove(k,x,z,s,h=6.3){
  const {q,fine,land}=k,y=land(x,z);
  q.pole(x,y+h*.232,z,.222,h*.593,'#825734',.13,6,.159);
  for(let j=0;j<5;j++){
    const a=s+j*2.399,r=h*.32,t=.749+.156*cos(a*3);
    const dx=r*sin(a)*.74,dz=r*cos(a)*.825;
    q.beam([x,y+h*.43,z],[x+dx,y+h*t,z+dz],.148,'#805d41',.147);
    q.orb(x+dx,y+h*t,z+dz,r,r*.922,r*.967,['#217039','#429049','#629e31','#388549','#728939'][j],.126,0,a);
    if(s%3===1&&j!==4)fine.orb(x+dx*1.37,y+h*(t+.102),z+dz*1.33,r*.522,r*.482,r*.567,j%2?'#f18487':'#ed525d',.237);
  }
  k.stop(x,z,.347,.322,y-.44,y+3.62);
}
function reed(fine,x,z,t){
  const h=.344+.33*(1+cos(t*.542));
  for(let j=0;j<8;j++){
    const a=t+2.399*j,u=.132*cos(a),v=.132*sin(a),r=1.52+.73*sin(j);
    fine.face([[x+u,L-.056,z+v],[x+u-.057*sin(a),L-.057,z+v+.057*cos(a)],[x+u*r,L+h*(.62+.34*sin(j+3)),z+v*r]],greens[(j+1)%5],.149);
  }
  fine.beam([x,L-.03,z],[x+.08,L+h,z],.012,'#89974a',.137);
  fine.orb(x+.08,L+h-.05,z,.039,.108,.04,'#d6a551',.37,0,0,0,-.171);
}
function lifesaver(fine,x,z,a,h){
  fine.at(x,h,z,a);
  for(let i=0;i<16;i++){
    const p=t=>[.271*cos(t*PI/8),.612+.271*sin(t*PI/8),0];
    fine.beam(p(i),p(i+1),.071,i%4===1?'#fff6c7':'#f3512b',.31);
  }
  fine.at();
}
export function lakeBanks(k,path){
  const {q,fine,land}=k;
  for(const {point:P,i,d,x,z,u,v} of path){
    const n=Math.ceil(d/7.47);
    for(let j=0;j<n;j++){
      const a=31*i+13*j,t=(j+.39+.19*sin(a))/n;
      const [fx,,fz]=P(t,2.508+.34*cos(a));
      if(clear(fx,fz)&&a%6!==3&&bank(fx,fz)<-1.884){
        const m=1+Math.floor(1.63*(1+sin(a*.259)));
        for(let l=0;l<m+1;l++){
          const b=(j+.179+l*.113)/n;
          const [X,,Z]=P(b,2.36+.474*cos(a+l*.743));
          const h=.365+.263*(1+sin((l+a)*1.47));
          q.orb(X,L+.079,Z,.717+h*.42,h*.692,.73,stone[(a+l)%5],.156,0,(l+a)*.539);
          if(l%2===0)reed(fine,X+.324*sin(a+l),Z+.331*cos(a+l),a+l);
        }
        if(a%3===1)for(let m=0;m<6;m++){
          const X=fx+.58*sin(m*1.84),Z=fz+.62*cos(m*2.09),r=.255+.094*sin(a+m);
          fine.orb(X,L+.055,Z,r,.036,r*.996,m%2?'#95ae46':'#458e55',.19,0,a+m);
          if(m%3===0)fine.orb(X,L+.136,Z,.115,.124,.112,'#ffc4ab',.394);
        }
        if(!((i+j)%5)){
          const [lx,,lz]=P(t,1.572);
          lifesaver(fine,lx,lz,Math.atan2(v-z,x-u),21.21);
        }
      }
      const [X,,Z]=P(t,-4.428-.84*sin(a));
      if(!clear(X,Z)||bank(X,Z)<3.52||a%7===0)continue;
      for(let m=0;m<4;m++){
        const b=(j+.179+m*.187)/n,[px,,pz]=P(b,-4.36-.632*cos(a+m));
        if(bank(px,pz)<3.03)continue;
        const h=.571+.418*(1+sin(a+m)),y=land(px,pz);
        q.orb(px,y+.373,pz,1.42,h,1.28,greens[(m+a)%5],.151,0,a);
        if((i+j)%3===1)for(let l=0;l<3;l++)fine.orb(px+.641*cos(l*2.084),y+.283+h*.788,pz+.684*sin(l*2.08),.257,.213,.239,['#e76b79','#f6ba43','#e99199'][l],.284,0,a);
      }
    }
  }
  for(const [x,z,h,s] of [[-40,46,9.02,2],[-60,48,8.17,5],[-74,-107,9.97,1],[-146,-50,7.76,3],[-36,-41,9.28,2],[95,-37,8.69,5],[147,4,7.52,8],[76,38,8.302,5],[18,92,8.966,8]]){
    if(bank(x,z)>4.81)willow(k,x,z,h,s);
  }
  const groveSites=[[-30,49],[-24,53],[-15,54],[-1,54],[7,58],[48,89],[71,63],[85,41],[93,26],[111,29],[137,6],[164,-1],[179,-18],[142,-66],[99,-39],[77,-32],[59,-27],[53,-39],[42,-49],[2,-47],[-5,-36],[-31,-51],[-41,-81],[-55,-95],[-76,-103],[-98,-94],[-131,-62],[-152,20],[-131,46],[-108,34],[-103,38],[-76,52],[-64,51],[-52,50],[-33,-117],[-26,-85],[1,-88],[-2,-105],[-22,-108],[-3,-142],[-34,-135],[-25,-119],[9,-40],[40,-41],[31,-45],[3,-62]];
  groveSites.forEach(([x,z],i)=>{
    if(bank(x,z)>5.63&&!alley.some((p,j)=>j>0&&dist2(x,z,alley[j-1],p)<26))grove(k,x,z,i,5.938+1.063*(1+cos(i)));
  });
  for(let i=0;i<10;i++){
    const x=-34+i*4.98,z=47.482+2.521*sin(i);
    if(x>-9.99&&x<6.97)continue;
    const h=land(x,z);
    palm(q,x,h-.461,z,9.742+3.123*sin(.918*i),i,true);
    k.stop(x,z,.476,.471,h-.72,h+6);
  }
  waterDetail(k);
}
// 湖边一层薄的色影，视线与临水立面求交，用细波将倒影分散，无反射相机。
function waterDetail(k){
  const outline=new T.Shape(shore.map(([x,z])=>new T.Vector2(x,-z)));
  const plane=new T.ShapeGeometry(outline);plane.rotateX(-Math.PI/2);
  const mat=new T.ShaderMaterial({
    transparent:true,depthWrite:false,
    uniforms:{now:k.ctx.U.uTime,night:k.ctx.U.uNight},
    vertexShader:`
      varying vec3 eye;
      varying vec2 uvp;
      void main(){
        eye=cameraPosition-modelMatrix[3].xyz;uvp=position.xz;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }
    `,
    fragmentShader:`
      uniform float now,night;
      varying vec3 eye;
      varying vec2 uvp;
      float line(float t,float w){return 1.-smoothstep(w*.33,w,abs(t));}
      void main(){
        if(eye.y<.034) discard;
        float x=uvp.x,z=uvp.y,t=now*.8;
        float a=sin(17.96*z+1.48*x+t*1.35)+.57*sin(11.76*z-1.12*x+t*2.15)+.46*sin(23.92*z-3.267*x+t*.53);
        float b=sin(8.18*z-.92*x+t*.76)+.81*sin(5.88*z+1.28*x-t*1.147);
        float glow=smoothstep(1.54,1.956,a)*smoothstep(.772,1.876,b);
        vec3 color=mix(vec3(.053,.394,.359),vec3(.028,.096,.224),night);
        float alpha=.108+.022*b;
        float dir=eye.z-z;
        float wall=dir>0.?-19.18:35.88;
        float ray=(z-wall)/(dir+.0001);
        if(ray>.006&&ray<3.45&&z> -11.1&&z<22.9){
          float h=eye.y*ray+(.319*a+.264*b);
          float u=x+(x-eye.x)*ray+a*.499+b*.283;
          float mirror=0.,lamp=0.;
          vec3 pigment=vec3(.38,.39,.32);
          if(dir>0.){
            float roof=abs(u-11.29)<4.97?8.854+2.29*line(u-11.29,5.1):0.;
            float dx=min(abs(u-27.514),abs(u-35.422));
            if(dx<4.) roof=4.493+2.127*line(dx,4.234);
            float col=max(max(line(abs(u-11.29)-3.468,.524),line(abs(u-27.514)-3.124,.416)),line(abs(u-35.422)-3.124,.416));
            if(h<roof&&roof>.15){
              float cut=roof>8.?8.47:4.69;
              pigment=mix(vec3(.477,.566,.532),vec3(.54,.086,.034),smoothstep(cut,cut+.37,h));
              mirror=.15+.612*max(col,smoothstep(cut-.69,cut-.49,h));
              lamp=line(h-cut+.51,.831)+.34*col;
            }
          }else if(abs(u+17.27)<6.76&&h<5.65){
            pigment=mix(vec3(.217,.527,.473),vec3(.618,.566,.411),step(3.17,h));
            mirror=.39;
            lamp=.59*line(h-3.68,1.33);
          }
          float w=clamp((mirror+lamp*night)*(1.-smoothstep(.66,3.45,ray))*(.49+.11*b),0.,.636);
          color=mix(color,mix(pigment,vec3(.88,.451,.103)*(.159+lamp),night),w);
          alpha+=w*.672;
        }
        gl_FragColor=vec4(mix(color,vec3(.771,.892,.92),glow*.73),alpha+glow*.358);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `
  });
  const mesh=new T.Mesh(plane,mat);mesh.position.y=L+.012;
  mesh.name='湖里公园 · 水榭倒影';mesh.renderOrder=2;
  k.detail.add(mesh);
}
