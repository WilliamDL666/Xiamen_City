// 按园区编排烟花。每个火星的弹道、尾迹、余烬与升空焰芯在显卡上求值。
// 只复用一批点，白天或离开园区时不发射、不重复创建对象。
import {PI,TAU,sin,cos,hash} from './wonder_kit.js?v=1012';

const vert=`
uniform float uShow,uNight,uScreen,uSalute;
attribute vec4 seq,burst,flight;
varying vec4 light;
varying float core;
void main(){
  float cycle=seq.x,offset=seq.y,seed=seq.z;
  float play=uShow+offset;
  float roundN=floor(play/cycle);
  float age=mod(play,cycle);
  float lag=seq.w;
  bool rocket=lag<0.;
  float t=age-(rocket?-lag*.38:1.25+lag);
  float life=rocket?1.27:flight.w;
  if(t<0. || t>life){
    gl_PointSize=1.;gl_Position=vec4(3.,3.,3.,1.);return;
  }
  float k=t/life;
  float rad=burst.w;
  vec3 shake=fract(sin(vec3(seed,seed+4.7,seed+8.4)+roundN*vec3(8.,13.,22.))*2047.)-.5;
  vec3 origin=burst.xyz+shake*(1.-.84*uSalute)*rad*vec3(.9,.72,.45);
  vec3 p;
  float gain,size;
  float hot=0.;
  if(rocket){
    float rise=1.-(1.-k)*(1.-k);
    p=vec3(origin.x+rad*(.36*shake.z*(1.-rise)+.044*sin(5.*k+seed)*(1.-k)),
           mix(3.,origin.y,rise),origin.z);
    gain=pow(max(0.,1.+lag),1.3);
    size=.085+.21*gain;
    hot=gain;
  }else{
    float expand=1.-exp(-2.05*t);
    p=origin+flight.xyz*rad*expand;
    p.y-=rad*.125*t*t;
    p.x+=.07*rad*t*t;
    float flicker=.67+.33*sin(t*18.+flight.x*23.+flight.y*9.);
    gain=pow(max(0.,1.-lag*2.45),1.55)*smoothstep(0.,.035,t)*pow(1.-k,.7)*mix(1.,flicker,smoothstep(.11,.5,k));
    hot=exp(-7.*t);
    size=(.107+.127*gain+.28*hot)*(lag>.01?.83:1.);
  }
  vec4 mv=modelViewMatrix*vec4(p,1.);
  gl_Position=projectionMatrix*mv;
  float scale=uScreen*projectionMatrix[1][1]/max(1.,-mv.z);
  float d=max(3.2+2.6*gain,scale*size*rad*.238)*(1.+.393*uSalute);
  gl_PointSize=clamp(d,1.,34.);
  vec3 shade=mix(color,color.gbr,.37*step(.5,fract(roundN*.53+seed)));
  shade=mix(shade,pow(shade,vec3(1.9)),uSalute);
  light=vec4(mix(shade,vec3(1.,.85,.48),hot*.66),gain*(1.+uSalute*.531)*smoothstep(.45,.93,uNight)*(1.-smoothstep(422.,814.,-mv.z)));
  core=lag<.005?1.:0.;
}`;
const frag=`
varying vec4 light;
varying float core;
void main(){
  vec2 p=gl_PointCoord*2.-1.;
  float r=dot(p,p);
  float a=exp(-2.8*r)*max(0.,1.-r);
  float w=core*exp(-17.*r);
  gl_FragColor=vec4(light.rgb+vec3(.57,.38,.19)*w,(a*1.83+.62*w)*light.w);
  #include <colorspace_fragment>
}`;
const colors=[
  ['#ff6581','#ffbb56','#fff7b2'],['#6de4ff','#7c88ff','#fffac7'],
  ['#ffb347','#fe6549','#fff9b0'],['#ff68a6','#d996ff','#ffce78'],
  ['#26e7d3','#96fcff','#ffe79b'],['#ffc05b','#ffe69a','#fffde6']
];
// 高度留出第一人称画面顶部。每个编组横向展开，烟花落在园心或入口的远后方。
const plots=[
  [[0,65,-142,33],[-126,58,-116,25],[125,62,-115,27],[-47,57,80,24],[51,55,78,22],[-152,57,148,26],[140,54,163,22],[2,69,220,30]],
  [[0,63,-139,33],[-117,59,-131,24],[115,70,-122,28],[-46,59,71,24],[46,52,71,23],[-144,60,128,26],[136,55,142,24],[12,62,204,29]],
  [[4,61,-137,30],[-105,56,-104,26],[121,59,-96,26],[-48,54,58,23],[44,48,55,22],[-124,60,121,26],[112,57,126,24],[4,64,187,25]],
  [[0,64,-97,28],[-68,43,-68,18],[64,43,-68,19],[-36,31,-56,12],[37,34,-59,13],[-133,55,18,19],[124,54,18,19],[21,45,160,20]],
  [[14,44,-92,19],[-54,36,-78,16],[69,45,-89,18],[-22,31,-67,11],[44,33,-62,13],[-118,40,-15,17],[130,42,-31,20],[-57,51,82,22]]
];

export function nightShow(kit,special=false){
  const {T,n,uniforms,root}=kit;
  const xyz=[],seq=[],burst=[],flight=[],rgb=[],col=new T.Color();
  // 乘客的五发礼花沿按下快门时的地平线展开，使用另一只时钟，不重置园区的演出。
  const local=[[0,17,-56,16.4],[-20,11,-51,10.8],[20,11,-51,9.8],[-41,16,-60,14.5],[41,17,-60,15]];
  const schedule=special?[[0,.51,1,3,42],[1,.27,4,5,42],[2,.29,2,4,42],[3,.07,0,1,42],[4,-.04,3,0,42]]:[
    // 炮位、相位、形状 (菊、心、星瀑、重环、柳)、颜色、复现间隔
    [0,1.68,0,0,8.9],[1,1.81,3,1,8.9],[2,1.69,4,5,8.9],
    [3,1.57,2,5,7.4],[4,1.69,0,3,7.4],[0,5.55,1,3,8.9],
    [1,6.32,4,5,8.9],[2,6.02,0,4,8.9],[3,4.07,0,4,7.4],[4,4.54,3,5,7.4],
    [3,6.46,4,5,7.4],[4,6.87,1,0,7.4],[5,2.37,0,4,6.9],[6,.77,3,0,7.3],[7,4.6,2,5,6.9],[7,1.18,0,3,6.9],
    [5,5.74,2,5,6.9],[6,4.37,4,5,7.3]
  ];
  for(const [j,[place,phase,shape,tone,period]] of schedule.entries()){
    const center=(special?local:plots[n])[place],seed=hash(173*j+n*11)*9.91;
    function spark(x,y,z,ttl,lag,tint){
      xyz.push(0,0,0);seq.push(period,phase,seed,lag);burst.push(...center);
      flight.push(x,y,z,ttl);col.set(tint);rgb.push(col.r,col.g,col.b);
    }
    for(let i=0;i<39;i++)spark(0,0,0,1.27,-(i+.25)/39,i<4?'#fff1c5':'#ff9e4a');
    const N=special?(shape===4?108:184):shape===4?86:122;
    for(let i=0;i<N;i++){
      const id=(j+1)*1343+i*2.11,dev=hash(id),a=i*2.39996;
      let x,y,z,fill=1,spread=dev*.28+.76;
      if(shape===0||shape===4){
        const off=i*2/N-1,f=Math.sqrt(1-off*off);
        if(i%5===0)spread*=.52;
        x=f*sin(a)*spread;y=off*spread;z=f*cos(a)*spread;
        if(shape===4){y=y*.69+.3;z*=.78}
      }else{
        const th=i/N*TAU;
        z=(dev-.5)*.25;
        if(shape===1){x=sin(th)**3;y=(13*cos(th)-5*cos(2*th)-2*cos(3*th)-cos(4*th)+2)/16}
        if(shape===2){
          const k=i/N*10,u=Math.floor(k),f=k-u;
          const tip=m=>[sin(m*PI/5)*(m%2?.49:1),cos(m*PI/5)*(m%2?.49:1)];
          const p=tip(u),q=tip(u+1);x=(1-f)*p[0]+f*q[0];y=(1-f)*p[1]+f*q[1];
        }
        if(shape===3){x=sin(th);y=cos(th);if(i%2===0){y*=.35;z=.85*cos(th);y+=.32*x}}
        if(i%4===0)fill=.46;
        x*=fill;y*=fill;
      }
      const ttl=(shape===4?2.06:1.46)+hash(id+.22)*.57;
      const tint=colors[tone][fill<.6||i%9===1?2:dev>.58?1:0];
      const trails=shape===4?13:7;
      for(let k=0;k<trails;k++)spark(x,y,z,ttl,k===0?0:.008*k+.0015*k*k,tint);
    }
  }
  const geo=new T.BufferGeometry();
  for(const [name,data,k] of [['position',xyz,3],['seq',seq,4],['burst',burst,4],['flight',flight,4],['color',rgb,3]])
    geo.setAttribute(name,new T.Float32BufferAttribute(data,k));
  const clock={value:0};
  const shader=new T.ShaderMaterial({uniforms:{...uniforms,uShow:clock,uSalute:{value:special?1:0}},vertexShader:vert,fragmentShader:frag,vertexColors:true,
    transparent:true,blending:T.AdditiveBlending,depthWrite:false,toneMapped:false});
  shader.userData.noToy=true;
  const show=new T.Points(geo,shader);show.name='星屑夜场 · 礼花与尾焰';show.renderOrder=5;
  show.frustumCulled=false;show.visible=false;root.add(show);
  if(special){
    show.name='乘客礼花 · 心愿五重奏';
    let elapsed=10;
    return {
      shoot(x,y,z,a){
        // 模型的礼花沿负 Z 轴展开。
        show.position.set(x,y,z);show.rotation.y=a+PI;
        elapsed=0;clock.value=0;show.visible=true;
      },
      tick(dt){elapsed+=dt;show.visible=elapsed<4.66;clock.value=elapsed},
      stop(){elapsed=10;show.visible=false}
    }
  }
  let start;
  kit.animate((t,night)=>{
    show.visible=night>.45;
    if(!show.visible){start=undefined;return}
    start??=t;clock.value=t-start;
  });
}
