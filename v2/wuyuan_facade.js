// 五缘湾游艇汇。每层用同一组曲线放样幕墙、挑檐、露台压顶与洗墙灯。
const white='#fffaf0',edge='#dadfdc',gold='#c89558',ink='#204360';
function band(k,path,y,h,col,fill=false) {
  for(let i=0;i<path.length;i++){
    const [x,z]=path[i],[a,b]=path[(i+1)%path.length],d=Math.hypot(a-x,b-z);
    const l=.88+.11*(a-x)/d+.07*(b-z)/d;
    k.panel([[x,y,z],[a,y,b],[a,y+h,b],[x,y+h,z]],col,l);
    if(fill)for(const top of [0,h]){
      const t=y+top,p=[path[0][0],t,path[0][1]];
      k.panel([[x,t,z],[a,t,b],p,p],col,top?1.04:.51);
    }
  }
}
// 圆角外轮廓，面海侧退台逐层变化
function contour(x,z,w,d,r){
  const p=[];
  for(let i=0;i<4;i++){
    const t=i*Math.PI/2,X=x+(i===0||i===3?1:-1)*(w/2-r),Z=z+(i<2?1:-1)*(d/2-r);
    for(let j=0;j<=5;j++){
      const a=t+j*Math.PI/10;
      p.push([X+r*Math.cos(a),Z+r*Math.sin(a)]);
    }
  }
  return p;
}
export function shell(env,x,z,w,d,n,side=1,tower=false){
  const {stone:k,glass:g,light:l,solid}=env;
  const H=4.25,base=tower?0:4.65;
  solid(x,z,w-.32,d-.32,base+H*n,true);
  if(base){
    k.box(x,0,z,w,base,d,ink);
    k.box(x,0,z,w+.22,.45,d+.22,'#48637a');
  }
  for(let i=0;i<n;i++){
    const y=base+i*H,u=tower?Math.sin(i/n*2.97)*1.18:Math.sin(i*1.7)*.9;
    const width=w+u*1.32,depth=d+u*.57,cx=x+side*i*.15;
    const at=s=>contour(cx,z,width+2*s,depth+2*s,Math.min(5.2,d/4)+s);
    const over=tower?.55:2.15+1.27*Math.cos(i*1.44);
    const glass=at(0),rim=at(over);
    band(g,glass,y,H,tower?'#6995ba':'#68b2ca');
    band(k,rim,y,.46,white,true);
    band(k,at(over-.04),y+.46,.1,ink);
    band(l,at(over+.012),y+.02,.074,'#ffdc92');
    if(!tower){
      band(g,at(over-.25),y+.55,.86,'#8bc0d0');
      band(k,at(over-.24),y+1.41,.085,white);
      for(let j=-1;j<=1;j+=2){
        k.box(cx+j*(w/2-7),y+.59,z+depth/2+over*.45,4.8,.86,.74,'#47745c');
      }
    }
    if(i===n-1){
      band(k,at(over+.36),y+H,.72,edge,true);
      band(l,at(over+.39),y+H+.39,.1,'#fff1c8');
      band(k,at(over+.41),y+H+.64,.19,white);
      k.box(cx,y+H+.72,z,w*.52,1.8,d*.56,'#648395');
      k.box(cx,y+H+2.52,z,w*.54,.23,d*.6,white);
      for(let j=-2;j<=2;j++)k.tube(cx+j*2.32,y+H+2.77,z,.81,.32,'#a2b6c1',12);
    }
  }
  if(tower)for(const s of [-1,1]){
    for(let j=-1;j<=1;j++){
      const X=x+s*(w*.34+j*.56);
      k.box(X,0,z+d/2+.33,.36,H*n+1.8,1.46,white);
      if(j===0)l.box(X,0,z+d/2+1.07,.13,H*n+1.8,.16,'#ffc471');
    }
  }
}
// 临水门廊的双曲张拉膜；四角各有撑杆和压边索
export function sails(env,x,z,w,d,h,s){
  const {stone:k,light:l}=env,steps=13;
  const pt=(i,j)=>{
    const u=i/steps,v=j/steps;
    return [x+s*w*(u-.5+.062*Math.sin(v*Math.PI)*(1-2*u)),
      4.6+h*((1-u)*v+.45*u*(1-v))-.82*Math.sin(Math.PI*u)-.66*Math.sin(Math.PI*v),
      z+d*(v-.5+.05*Math.sin(u*Math.PI)*(1-2*v))];
  };
  for(let i=0;i<steps;i++)for(let j=0;j<steps;j++){
    k.panel([pt(i,j),pt(i+1,j),pt(i+1,j+1),pt(i,j+1)],i%4===0?'#e1edf4':'#fff8e2',.78+.2*j/steps);
  }
  for(const a of [0,steps]){
    for(let i=0;i<steps;i++){
      k.beam(...pt(i,a),...pt(i+1,a),.085,white);
      l.beam(...pt(a,i),...pt(a,i+1),.048,'#ffdb94',4);
    }
    for(const b of [0,steps]){
      const [X,y,Z]=pt(a,b);
      k.tube(X,0,Z,.144,y+.65,white,9);
      k.tube(X,.08,Z,.29,.57,ink,10);
      k.tube(X,.65,Z,.246,.12,gold,10);
      l.tube(X,y+.64,Z,.159,.33,'#ffdd92',10);
    }
  }
}
export function glazing(ctx,m){
  // 使用立面导数分辨正面和侧面；玻璃颜色随视角和昼夜改变，不为每扇窗添网格。
  m.onBeforeCompile=s=>{
    s.uniforms.uHarbour=ctx.U.uNight;
    s.vertexShader='varying vec3 vPane, vLook;\n'+s.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\n vPane=position;vLook=cameraPosition-(modelMatrix*vec4(position,1.)).xyz;');
    s.fragmentShader='varying vec3 vPane,vLook; uniform float uHarbour;\n'+s.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      vec3 N=normalize(cross(dFdx(vPane),dFdy(vPane)));
      vec2 p=vec2(abs(N.x)>.72?vPane.z:vPane.x,vPane.y);
      vec2 st=(p-vec2(0.,.27))/vec2(1.74,4.25),cell=fract(st);
      vec2 aa=min(fwidth(st),vec2(.4));
      vec2 frame=1.-smoothstep(vec2(.013,.024)-aa,vec2(.013,.024)+aa,abs(cell-.5));
      float rnd=fract(dot(fract(floor(st)*vec2(.1031,.1012)),vec2(18.11,13.91)));
      float occ=smoothstep(.12,.24,cell.y)*(1.-smoothstep(.85,1.,cell.y));
      vec3 R=normalize(vLook);
      float sky=.54+.36*cos(6.*R.y-.73)+.08*sin(11.*R.x+26.*R.y);
      vec3 day=diffuseColor.rgb*(.28+sky*.96)*(.72+.31*rnd+.32*cell.y);
      vec3 night=vec3(.009,.037,.105)+sky*vec3(.018,.055,.108);
      night=mix(night,mix(vec3(1.,.55,.21),vec3(1.,.87,.63),rnd),step(.56,rnd)*occ*(.31+.49*cell.y));
      diffuseColor.rgb=mix(day,night,uHarbour)*(.53+occ*.47);
      vec2 mull=1.-smoothstep(vec2(.02,.019)-aa,vec2(.02,.019)+aa,.5-abs(cell-.5));
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.24,.39,.48)*(.91-.61*uHarbour),max(mull.x,mull.y)*.85+frame.x*.075);
    `);
  };
}
