// 游戏的半日潮。以游戏存档分钟推进，绝不用于现实潮时预报。
// 采样原点在沙滩外缘，角度把 x 正方向沿沙滩切线，z 正方向指向海。
export const shores=[
 ['白城西',736.1,962.8,-.24],
 ['白城东',918.6,1050.6,-.535],
 ['黄厝海滨',6634.9,-89.2,.585],
 ['黄厝礁滩',6452.5,34.6,.56],
 ['椰风寨东',7659.2,-829.3,.557],
 ['椰风寨西',7422.1,-669.1,.534],
 ['会展海岸',9361,-2718.5,1.186],
 ['观音山北',10690.8,-6520.1,1.813],
 ['观音山南',10690.3,-6316.8,1.563],
 ['港仔后',-2833.3,140.5,.203],
 ['大德记',-2047.9,184.3,1.27],
 ['大德记东',-1987.9,35.2,.943]
];
export function tideHeight(minutes){
  const a=2*Math.PI*(minutes-110)/745;
  const amplitude=.276+.064*Math.cos(2*Math.PI*minutes/(1440*14.7));
  return .831+Math.cos(a)*amplitude;
}
export function coastPoint(site,u,v){
  const [,x,z,r]=site,s=Math.sin(r),c=Math.cos(r);
  return [x+u*c+v*s,z-u*s+v*c];
}
const sm=x=>x<0?0:x>1?1:x*x*(3-2*x);
// 向海飞出，再绕回原位。两端接在同一落脚点，影子随高度收小。
export function flight(t,sign,span=1){
  const u=Math.min(1,Math.max(0,t)),a=u*Math.PI*2,r=span*(1-Math.cos(a));
  return {x:sign*span*3.65*Math.sin(a),z:7.65*r,y:3.8*sm(u*5)*sm((1-u)*5)+.67*r,
    yaw:Math.atan2(-7.65*Math.sin(a),sign*3.65*Math.cos(a)),
    fold:sm(u*16)*sm((1-u)*16)};
}

// 与 terrainGeo 近档的 4 米三角形一致。贴着坡放贝壳时不能直接取 DEM，海边的插值差能有半米。
export function sandLevel(ground,x,z,size=4){
  const X=Math.floor(x/size)*size,Z=Math.floor(z/size)*size,u=(x-X)/size,v=(z-Z)/size;
  const B=ground(X+size,Z),C=ground(X,Z+size);
  if(u+v<=1)return (1-u-v)*ground(X,Z)+u*B+v*C;
  return (u+v-1)*ground(X+size,Z+size)+(1-v)*B+(1-u)*C;
}

// 沙滩数据在最后一排网格后直接跳到水下五米。只把相邻的水下顶点提到海面下，
// 修掉岸边的直立暗带。绝不抬高航道、水面或碰撞地面。块边同样用世界坐标检查。
export function softShore(x,z){
  return x>346 && z>820 || x>4650 && z> -1780 || x>8070 && z> -3970 ||
    x>10200 && z> -7520 || x< -1800 && x> -3590 && z> -233;
}
export function rampSand(p,ground,n,step){
  const width=n+1;
  const near=(y)=>y>.015&&y<1.49;
  const sides=[-1,0,1];
  for(let k=0;k<p.count;k++){
    if(p.getY(k)>=-.15)continue;
    const x=p.getX(k),z=p.getZ(k);
    if(!softShore(x,z))continue;
    const l=k%width,r=Math.floor(k/width);
    // 内部全部从已生成的顶点读取。边缘取同一格距，避免相邻块露缝。
    check:for(const j of sides)for(const i of sides){
      if(!i&&!j)continue;
      const h=(l+i<0||l+i>n||r+j<0||r+j>n)?ground(x+i*step,z+j*step):p.getY(k+j*width+i);
      if(near(h)){p.setY(k,-.171);break check;}
    }
  }
}
export const tidalSand=`
 float wetBeach=0.,shoreFroth=0.;
 float coastalArea=max(max(step(346.,p.x)*step(820.,p.y),step(4650.,p.x)*step(-1780.,p.y)),
   max(max(step(8070.,p.x)*step(-3970.,p.y),step(10200.,p.x)*step(-7520.,p.y)),
           step(p.x,-1800.)*step(-3590.,p.x)*step(-233.,p.y)));
 // 地表图层在陆地边缘已有渐退。临海不足一米高的斜面延续湿沙颜色，避免露出下面的城区砖纹。
 sa=max(sa,coastalArea*(1.-smoothstep(.51,1.08,vW.y))*step(-.19,vW.y)*(1.-a)*(1.-fo)*(1.-sw));
 if(sa>.002){
   vec3 grain=T(t_sand,p*.137);
   float scatter=clamp(.45*grain.r+.35*grain.g+.2*grain.b,0.,1.);
   float ripple=sin(1.43*p.x+2.39*p.y+13.5*big+6.*grain.g);
   vec3 dry=mix(vec3(.655,.402,.212),vec3(.984,.782,.485),clamp(.81*scatter+.29*big,0.,1.));
   dry*=.904+.178*big+.028*ripple;
   float coast=(1.-smoothstep(1.46,1.9,vW.y))*sa*coastalArea;
   if(coast>.001){
     float t=uShoreClock;
     vec2 w=mat2(.751,.66,-.66,.751)*p;
     float v=n2(w*vec2(.262,.52)+t*.13);
     vec2 eddy=mat2(.908,-.418,.418,.908)*w+vec2(v,-v)*1.79;
     float detail=.64*n2(eddy*vec2(1.44,2.98)-t*.17)+.36*n2(w*vec2(5.9,7.12)+t*.44);
     float wash=.046*sin(1.44*t+.137*p.x+.152*p.y+big*5.1)+.029*sin(t*.79-p.y*.315)+.102*(v-.5)+.053*(grain.r-.41);
     float band=vW.y-uSwash-wash;
     float ebb=1.-smoothstep(-.05,.37,band);
     float film=1.-smoothstep(-.185,.046,band);
     wetBeach=(.39*ebb+.61*film)*coast;
     vec3 moist=vec3(.428,.296,.159)*(.795+.374*scatter+.058*ripple);
     float wavelet=sin(band*61.+wash*17.+big*21.+1.26*t+grain.g*6.);
     vec3 shallows=mix(vec3(.508,.628,.445),vec3(.037,.655,.704),smoothstep(.03,.646,-band));
     float brightness=.743+.23*detail+.24*v+wavelet*.068;
     dry=mix(dry,moist,ebb*.88);
     dry=mix(dry,shallows*brightness,film*.965);
     // 斜长浪尖和间断小泡沫，靠海一侧再加一线碎浪，留出透沙的水边。
     float lace=1.-smoothstep(.003,.027,abs(band+.022+.048*(detail-.5)));
     float mist=(1.-smoothstep(.02,.142,abs(band+.108)))*smoothstep(.634,.84,detail+.178*v);
     float echo=(1.-smoothstep(.003,.041,abs(band+.167-.093*v)))*smoothstep(.48,.82,detail);
     float curl=(1.-smoothstep(.015,.155,abs(vW.y-.11+.31*v-.39*detail)))*.27*smoothstep(.52,.81,detail);
     dry=mix(dry,vec3(.008,.562,.612)*(.936+.115*v),1.-smoothstep(.03,.33,vW.y));
     shoreFroth=coast*clamp(.94*lace*(.41+.69*detail)+.45*mist+.58*echo+curl,0.,1.);
     dry=mix(dry,vec3(.92,.984,.957),.94*shoreFroth);
   }
   c=mix(c,dry,sa);
 }`;
