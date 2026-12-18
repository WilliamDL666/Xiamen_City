// 保留机场本地坐标，跑道、滑行道、停机坪共享材质程序，日夜色温仍取场地的顶点色。
// 线缝宽度随像素足迹限幅，降低低空侧视时的闪烁。雨天高光不需要额外的反射渲染。
export function airfieldSurface(ctx,mat,concrete){
  mat.customProgramCacheKey=()=> 'gaoqi-paving-'+Number(concrete);
  mat.onBeforeCompile=shader=>{
    shader.uniforms.apRain=ctx.scenery?.uni?.uRainSky??{value:0};
    shader.uniforms.apNight=ctx.U?.uNight??{value:0};
    shader.vertexShader='varying vec3 apPos; varying float apEye;\n'+shader.vertexShader.replace('#include <project_vertex>',`
      #include <project_vertex>
      apPos=position;
      apEye=abs((modelMatrix*vec4(position,1.)).y-cameraPosition.y)/max(length(mvPosition.xyz),.1);`);
    shader.fragmentShader=`
      varying vec3 apPos;
      varying float apEye;
      uniform float apRain;
      uniform float apNight;
      float apHash(vec2 p){
        vec3 h=fract(vec3(p.xyx)*vec3(.21649,.38109,.9173));
        h+=dot(h,h.zxy+37.71);
        return fract((h.x+h.y)*h.z);
      }
      float apNoise(vec2 p){
        vec2 a=floor(p),b=fract(p);b=b*b*(3.-2.*b);
        return mix(mix(apHash(a),apHash(a+vec2(1.,0.)),b.x),mix(apHash(a+vec2(0.,1.)),apHash(a+1.),b.x),b.y);
      }
      float apGroove(float dist,float span,float aa){
        return (1.-smoothstep(max(0.,span-aa),span+aa,dist))*min(1.,span/max(.0001,aa));
      }
    `+shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      vec2 fp=apPos.xz;
      vec2 fw=max(fwidth(fp),vec2(.0002));
      float md=max(fw.x,fw.y);
      float grain=(apHash(floor(fp*53.))-.5)*(1.-smoothstep(.013,.13,md));
      float dust=apNoise(fp*vec2(.052,.088));
      float fleck=apNoise(fp*.57)*(1.-smoothstep(.45,3.8,md));
      float tone=.942+.23*(dust-.5)+.14*fleck+.33*grain;
      ${concrete?`
      vec2 chunk=fp/vec2(5.7,5.4);
      vec2 joints=abs(fract(chunk+.5)-.5)*vec2(5.7,5.4);
      float crack=max(apGroove(joints.x,.027,fw.x),apGroove(joints.y,.027,fw.y));
      float stain=max(apGroove(joints.x,.14,fw.x),apGroove(joints.y,.14,fw.y));
      float slabs=apHash(floor(chunk))-.5;
      tone+=.225*slabs*(1.-smoothstep(1.,5.,md))-.38*crack-.127*stain;
      tone-=.075*apGroove(abs(fract(fp.y*1.28+.5)-.5),.02,fw.y);
      diffuseColor.rgb*=vec3(1.019,.991,.948);
      `:`
      float course=abs(fract(fp.y/3.75+.5)-.5)*3.75;
      tone-=.22*apGroove(course,.024,fw.y);
      if(apPos.y>.049){
        float impact=1.-smoothstep(120.,585.,abs(abs(fp.x)-1264.));
        float track=abs(abs(fp.y)-3.57);
        float rubber=apNoise(fp*vec2(.009,2.11));
        float streak=(1.-smoothstep(.3,2.5,track))*(.15+rubber*.59);
        streak+=.15*apGroove(abs(track-.39),.17,fw.y);
        tone-=impact*streak;
        tone-=.14*apGroove(abs(fract(fp.x*7.)-.5),.145,7.*fw.x);
      }else{
        tone+=.11*apNoise(fp*.018);
      }
      `}
      float grazing=1.-clamp(apEye,0.,1.);
      float wet=clamp(apRain*(.42+dust),0.,1.);
      diffuseColor.rgb*=max(.14,tone)*(1.-.32*wet);
      diffuseColor.rgb+=wet*grazing*grazing*(1.-apNight*.66)*vec3(.042,.08,.14);
    `);
  };
}
export function airfieldMarkings({ctx,root,area,paint,glow,q,taxiways,hub}){
  const T=ctx.THREE,white='#f6f5ea',amber='#ffca45',blue='#57bcff',red='#b35046';
  const rect=(x,z,w,d,col,y=.076)=>area(paint,y,x-w/2,x+w/2,z-d/2,z+d/2,col);
  // 单个柔光网格，蓝色滑行道边灯，绿色中线与白色边灯。按相机视距调整，不放成百上千个点光源。
  const pos=[],rgb=[],idx=[];
  function light(x,z,col,r=.28,s=1){
    glow.box(x,.084,z,r,.095,r,col);
    const i=pos.length/3,l=new T.Color(col),d=3.6*s;
    for(const [u,v] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
      pos.push(x+d*u,.102,z+d*v);rgb.push(l.r,l.g,l.b,u,v);
    }
    idx.push(i,i+1,i+2,i,i+2,i+3);
  }
  for(let x=-1665;x<=1665;x+=15){
    light(x,0,Math.abs(x)>1410?'#ff9a6d':white,.21,.62);
    if(x%60===0)for(const z of [-23.44,23.44])light(x,z,white,.35,1.43);
  }
  // 滑行道灯按照地图折线等距铺设，不在横向穿越的跑道上重复布灯。
  const occupied=new Set();
  for(const line of taxiways){
    let next=7;
    for(let i=1;i<line.length;i++){
      const [x1,z1]=line[i-1],[x2,z2]=line[i],d=Math.hypot(x2-x1,z2-z1);
      if(d<.01)continue;
      const dx=(x2-x1)/d,dz=(z2-z1)/d;
      for(;next<d;next+=31){
        const x=x1+next*dx,z=z1+next*dz;
        const cell=Math.round(x/10)*8192+Math.round(z/10);
        if(Math.abs(z)<38||occupied.has(cell))continue;
        occupied.add(cell);
        light(x,z,'#78efb5',.23,.64);
        for(const s of [-1,1])light(x+s*dz*11.59,z-s*dx*11.59,blue,.28,1.03);
      }
      next-=d;
    }
  }
  const geo=new T.BufferGeometry(),attribute=new T.InterleavedBuffer(new Float32Array(rgb),5);
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  geo.setAttribute('lamp',new T.InterleavedBufferAttribute(attribute,3,0));
  geo.setAttribute('corner',new T.InterleavedBufferAttribute(attribute,2,3));geo.setIndex(idx);
  const mat=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,
    uniforms:{night:ctx.U?.uNight??{value:0}},
    vertexShader:`attribute vec3 lamp;attribute vec2 corner;varying vec3 lit;varying vec2 dist;
    void main(){lit=lamp;dist=corner;gl_Position=projectionMatrix*(modelViewMatrix*vec4(position,1.));}`,
    fragmentShader:`uniform float night;varying vec3 lit;varying vec2 dist;
    void main(){float r=dot(dist,dist);float f=exp(-r*5.)*.25+exp(-r*34.)*.48;
      gl_FragColor=vec4(lit,night*f);
      #include <colorspace_fragment>
    }`});
  mat.forceSinglePass=true;mat.userData.noToy=true;
  const mesh=new T.Mesh(geo,mat);mesh.name='高崎 · 跑滑助航灯光晕';root.add(mesh);
  (ctx.onTod=ctx.onTod||[]).push(({night})=>mesh.visible=night>.02);
  mesh.visible=mat.uniforms.night.value>.02;
  if(!hub)return;
  // 机坪服务车道和机位隔离线，远处留出活动廊桥和客机滑行空间。
  for(const [a,b,z] of [[-961,-223,383],[1311,1602,551]]){
    for(const s of [-1,1])rect((a+b)/2,z+s*3.61,b-a,.24,white);
    for(let x=a+2;x<b-2;x+=7)rect(x,z,3.8,.193,white);
    for(let x=a+18;x<b-8;x+=92)for(let j=-4;j<=4;j++)rect(x+j*.63,z,.29,6.82,white);
  }
  const stands=[[-930,431],[-877,431],[-815,431],[-764,431],[-708,431],[-442,431],[-386,431],[-331,431],[-271,431],[-217,431],[-168,431],[-615,473],[-567,473],[-519,473],[1345,626],[1393,626]];
  for(const [i,[x,z]] of stands.entries()){
    const offset=i<11?10:0,start=z-54+offset;
    rect(x,z-21,42,.16,red);
    if(i<11)rect(x,(z+start)/2,.38,z-start,amber);
    rect(x,z-1,5,.28,amber);
    for(const s of [-1,1]){
      rect(x+s*21.4,z-17,.25,42,red);
      rect(x+s*17.77,z-10,.17,17,white);
      for(let j=0;j<6;j++)rect(x+s*19.66,z-16+j*2.4,3.26,.19,white);
      for(let j=0;j<3;j++)rect(x+s*1.22,z-5-j*3,2.16,.21,amber);
    }
    if(i%2===0){
      // 行李牵引车和三节拖斗。
      const u=x+19.1,v=z-17;
      for(let j=0;j<4;j++){
        const p=v+3.04*j;
        q.box(u,.29,p,1.52,.37,2.46,white);
        q.box(u,.57,p,1.54,.12,2.51,amber);
        if(!j){
          q.box(u,.64,p+.17,1.42,1.27,1.27,white);
          q.box(u,1.02,p+.17,1.46,.72,1.31,'#385f72');
          q.box(u,1.91,p+.17,1.61,.11,1.46,amber);
        }else{
          q.box(u,.39,p-1.53,.15,.12,.66,'#445468');
          for(const s of [-1,1])q.box(u+s*.725,.66,p,.062,.61,2.32,'#36729e');
          for(let a=0;a<4;a++)q.box(u,.67,p-.82+a*.54,1.18,.46+.18*(a%3),.47,['#576376','#b18257','#35435e','#86959e'][a]);
        }
        for(const s of [-1,1])for(const n of [-1,1])q.beam(u+s*.69,.282,p+n*.8,u+s*.81,.282,p+n*.8,.268,'#293442',8);
      }
    }
  }
}
