// 透明杯、可晃动的液面和浸在茶里的独立配料。和城市共用 Three 版本，只在营业时创建。
export function milkGlass(T,recipes,extras) {
  if(!T)return null;
  const canvas=document.createElement('canvas'),gl=canvas.getContext('webgl2',{alpha:true,antialias:true,preserveDrawingBuffer:true,powerPreference:'low-power'});
  if(!gl)return null;
  const r=new T.WebGLRenderer({canvas,context:gl,alpha:true,antialias:true});
  r.setSize(288,452,false);
  const s=new T.Scene(),cam=new T.OrthographicCamera(-.74,.74,1.16,-1.16,.01,20);
  cam.position.set(0,2.2,9);cam.lookAt(0,0,0);
  s.add(new T.HemisphereLight(0xffffff,0xffb986,1.77));
  const light=new T.DirectionalLight(0xfff4ed,1.92);light.position.set(-3,7,4);s.add(light);
  const glass=new T.Group();s.add(glass);
  function mesh(geo,mat,y=0,parent=glass){
    const o=new T.Mesh(geo,mat);o.position.y=y;parent.add(o);return o;
  }
  const phong=(color,opacity=1)=>new T.MeshPhongMaterial({color,opacity,transparent:opacity<1,depthWrite:opacity>=1,specular:0xfee6ce,shininess:60});
  const wall=new T.ShaderMaterial({
    transparent:true,depthWrite:false,uniforms:{chill:{value:0},sauce:{value:new T.Color()},swipe:{value:0}},
    vertexShader:`varying vec3 N;varying vec2 st;
      void main(){N=normalMatrix*normal;st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec3 N;varying vec2 st;uniform float chill,swipe;uniform vec3 sauce;
      void main(){
        vec3 n=normalize(N);
        float edge=pow(1.-max(n.z,0.),2.);
        float strip=1.-smoothstep(.025,.078,abs(n.x+.63));
        strip+=1.-smoothstep(.004,.027,abs(n.x+.46));
        strip+=.63*(1.-smoothstep(.008,.036,abs(n.x-.74)));
        vec2 t=st*vec2(54.,25.);
        vec2 h=fract(sin(mat2(71.,67.,134.,28.)*floor(t))*3752.);
        vec2 d=fract(t)-.31-.4*h;
        float a=length(d);
        float drop=step(.51,h.x)*(1.-smoothstep(.08,.16,a))*chill;
        vec3 tint=mix(vec3(.74,.86,.94),vec3(1.),strip*.5+drop);
        gl_FragColor=vec4(tint,clamp(.064+.94*edge+.46*strip+.6*drop,.05,.94));
        float glaze=.35+.14*sin(st.x*50.+st.y*3.)+.08*sin(st.x*30.-2.*st.y);
        float smear=swipe*(1.-smoothstep(.015,.07,abs(st.y-glaze)))*.56;
        gl_FragColor=mix(gl_FragColor,vec4(sauce,.98),smear);
        #include <colorspace_fragment>
      }`});
  mesh(new T.CylinderGeometry(.52,.396,1.68,60,1,true),wall).renderOrder=10;
  const lip=phong(0xeaf9ff,.69);
  for(const [y,rad] of [[.839,.52],[-.837,.392],[-.774,.397],[.777,.512]]){
    const band=mesh(new T.TorusGeometry(rad,Math.abs(y)>.8?.021:.011,8,56),lip,y);
    band.rotation.x=Math.PI/2;band.renderOrder=11;
  }
  const u={age:{value:0},mixing:{value:0},top:{value:new T.Color()},base:{value:new T.Color()},syrup:{value:new T.Color()},smear:{value:0},sugar:{value:0},slosh:{value:0},alpha:{value:1}};
  const fluid=new T.ShaderMaterial({
    transparent:true,depthWrite:false,uniforms:u,
    vertexShader:`varying vec2 st; varying vec3 v; uniform float slosh;
      void main(){st=uv;vec3 p=position;p.y+=p.x*slosh*st.y;v=normalMatrix*normal;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
    fragmentShader:`varying vec2 st;varying vec3 v;uniform float age,mixing,smear,sugar,alpha;
      uniform vec3 top,base,syrup;
      void main(){
        float y=st.y,a=st.x*6.2831853,q=1.-mixing;
        float eddy=.11*sin(6.*a+5.*y+age)+.063*sin(8.*a-11.*y-age*.7)+.023*sin(32.*y+5.*a);
        float swirl=smoothstep(.18,.85,y+eddy*.7);
        float s=(sin(a*9.+y*3.)+sin(5.*a+y+2.1)*.62)*.22;
        vec3 col=mix(base,top,.18+.79*swirl);
        col=mix(col,syrup,sugar*q*.69*(1.-smoothstep(.11,.34,y+eddy*.56)));
        col=mix(col,syrup,smear*(.66+.27*q)*(1.-smoothstep(.012,.064,y*.64-s-.06)));
        col*=.79+.25*max(v.z,0.)-.19*v.x;
        col=mix(col,vec3(.99,.86,.66),smoothstep(.948,.986,y+.008*sin(40.*a))*.68);
        gl_FragColor=vec4(col,alpha);
        #include <colorspace_fragment>
      }`});
  const body=mesh(new T.CylinderGeometry(.505,.38,1,60,9,true),fluid);
  body.renderOrder=3;
  const surface=mesh(new T.CylinderGeometry(1,1,.027,48),phong(0xffe8bf));
  const froth=mesh(new T.TorusGeometry(1,.045,8,48),phong(0xfff2d0,.9));froth.renderOrder=4;
  const lid=mesh(new T.CylinderGeometry(.52,.52,.03,56),phong(0xffdc83,.99),.849);
  const straw=mesh(new T.CylinderGeometry(.035,.035,.284,14),phong(0xd26942),.974);
  straw.rotation.z=-.19;straw.position.x=.134;lid.renderOrder=12;
  const ball=new T.SphereGeometry(1,15,10),jelly=new T.BoxGeometry(1,1,1);
  const materials=extras.map(v=>phong(v.color));
  const pearls=Array.from({length:48},()=>mesh(ball,materials[0]));
  const crystal=phong(0xd6f6ff,.73);
  const ice=Array.from({length:9},()=>mesh(jelly,crystal));
  ice.forEach(o=>o.renderOrder=7);
  const bubbles=Array.from({length:28},()=>mesh(ball,lip));
  bubbles.forEach(o=>o.renderOrder=8);
  // 奶盖：c.cream 为真时液面上一层奶油（配茶面板用，奶茶店不传）
  const cream=mesh(new T.CylinderGeometry(1,.97,1,48),phong(0xfff3d2));cream.visible=false;cream.renderOrder=5;
  let next=0,lastX,tilt=0,prev;
  function draw(ctx,S,L,o,d){
    if(gl.isContextLost())return false;
    const c=S.cup;
    if(!c||c.inShaker){lastX=null;return true}
    const cx=c.px,cy=c.py-(S.drag?9*L.u:0),now=performance.now();
    const kind=o?.tea>=4?o.tea:c.tea,t=recipes[kind]||recipes[0],f=Math.min(1,c.fill);
    const h=d.h*1.33,w=h*.637,b=cy+h*.347,y=b-h*.675*f;
    if(now>=next||prev!==c||c.sealed!==lid.visible){
      const moving=S.pourJar>=0||S.drag||S.sealT>0;
      next=now+(moving?21:58);prev=c;
      tilt=.62*tilt+.38*Math.max(-.19,Math.min(.19,((lastX??cx)-cx)*.011));lastX=cx;
      const level=1.562*f,rad=.38+f*.1170,slosh=(S.pourJar>=0?.058*Math.sin(S.t*15):0)+tilt;
      glass.rotation.z=tilt*.52;
      u.age.value=S.t*.54;u.slosh.value=slosh;u.sugar.value=c.sugar/2;u.mixing.value=c.shake;
      u.top.value.set(t.light);u.base.value.set(t.deep).multiplyScalar(.74);
      u.syrup.value.set(t.smearColor||'#78330b');u.smear.value=c.smear;u.alpha.value=c.top.length ? .68 : .96;
      wall.uniforms.swipe.value=c.smear;wall.uniforms.sauce.value.copy(u.syrup.value);
      wall.uniforms.chill.value=c.ice?1:.18;
      body.visible=surface.visible=froth.visible=f>.004;
      body.position.y=-.77+level/2;
      body.scale.y=level;
      // 使液体半径随高度匹配杯壁锥度。
      const pos=body.geometry.attributes.position;
      for(let j=0;j<pos.count;j++){
        const phase=j%61*Math.PI/30,v=pos.getY(j)+.5;
        pos.setXYZ(j,Math.sin(phase)*(.38+.117*f*v),v-.5,Math.cos(phase)*(.38+.117*f*v));
      }
      pos.needsUpdate=true;
      surface.scale.set(rad,1,rad);surface.position.y=froth.position.y=-.77+level;
      surface.rotation.z=slosh*level;surface.material.color.set(t.light);
      cream.visible=!!c.cream&&f>.004;cream.position.y=surface.position.y+.075;cream.scale.set(rad*.99,.15,rad*.99);cream.rotation.z=slosh*level;
      froth.rotation.set(Math.PI/2,slosh*level,0);froth.scale.setScalar(rad*.965);
      pearls.forEach((m,i)=>{
        m.visible=i<c.top.length*12;
        if(!m.visible)return;
        const k=c.top[i% c.top.length],sphere=extras[k].kind===0;
        m.material=materials[k];m.geometry=sphere?ball:jelly;
        const a=i*2.4,r=.314*Math.sqrt(((i*7)%12+1)/12);
        m.position.set(r*Math.sin(a),-.692+Math.floor(i/12)*.127+.012*Math.cos(i*6),r*Math.cos(a));
        m.scale.setScalar(sphere?.068:.103);m.rotation.set(.1,a,-.09);
      });
      ice.forEach((m,i)=>{
        m.visible=i<c.ice*3;
        const a=i*2.4+tilt*2,r=.093+.084*(i%3);
        m.position.set(Math.cos(a)*r,Math.max(-.64,surface.position.y-.043+.031*Math.sin(a+S.t*3)),Math.sin(a)*r);
        m.rotation.set(.3+i*.35,a,.17+slosh);m.scale.setScalar(.161);
      });
      bubbles.forEach((m,i)=>{
        m.visible=f>.1;
        const a=i*5.2;
        m.position.set(Math.cos(a)*rad*.82,surface.position.y+.026+Math.cos(a)*rad*slosh*level*.82,Math.sin(a)*rad*.82);
        m.scale.setScalar(.017+.009*Math.sin(a*8));
      });
      lid.visible=straw.visible=c.sealed;lid.material.opacity=Math.max(.05,1-S.sealT/(S.sealDur||.5));
      r.render(s,cam);
    }
    ctx.save();
    ctx.fillStyle='#46261455';ctx.beginPath();ctx.ellipse(cx,b+h*.023,w*.33,h*.051,0,0,Math.PI*2);ctx.fill();
    if(!S.drag&&Math.abs(cx-L.mat.cx)<4){
      // 阀门后接一截鹅颈出水管，液柱从出水嘴落入杯口。
      const u=L.u,x=cx-w*.14,y=cy-h*.64,base=cx-w*.52;
      const metal=ctx.createLinearGradient(base-7*u,0,base+7*u,0);
      for(const [offset,color] of [[0,'#504f54'],[.33,'#ffefd7'],[.55,'#ddd8d3'],[1,'#4e5155']])metal.addColorStop(offset,color);
      ctx.fillStyle='#384f49';ctx.beginPath();ctx.roundRect(base-17*u,b-9*u,w+36*u,24*u,9*u);ctx.fill();
      ctx.lineCap='round';
      for(const [k,col] of [[14,'#5a4335'],[11,metal],[4,'#fff9e0a6']]){
        ctx.strokeStyle=col;ctx.lineWidth=k*u;ctx.beginPath();ctx.moveTo(base,b);ctx.lineTo(base,y+11*u);
        ctx.bezierCurveTo(base,y-22*u,x,y-24*u,x,y-10*u);ctx.stroke();
      }
      ctx.fillStyle='#354d4f';ctx.beginPath();ctx.roundRect(x-10*u,y-15*u,20*u,17*u,4);ctx.fill();
      ctx.fillStyle=S.pourJar>=0?'#99ffc7':'#eccd8f';ctx.fillRect(x-10*u,y-6*u,20*u,2*u);
    }
    if(S.pourJar>=0){
      const x0=cx-w*.14,y0=cy-h*.64,g=ctx.createLinearGradient(x0-4,0,x0+4,0);
      g.addColorStop(0,t.deep);g.addColorStop(.5,t.light);g.addColorStop(1,t.deep);
      ctx.strokeStyle=g;ctx.lineWidth=8*L.u;ctx.lineCap='round';
      ctx.beginPath();ctx.moveTo(x0,y0);ctx.lineTo(x0,y);ctx.stroke();
      ctx.fillStyle='#5b4136';ctx.beginPath();ctx.roundRect(x0-11*L.u,y0-14*L.u,22*L.u,14*L.u,4);ctx.fill();
    }
    ctx.drawImage(canvas,cx-w*.5,cy-h*.5,w,h);
    if(c.sealed){
      const my=cy+h*.065;
      ctx.fillStyle='#214947ed';ctx.beginPath();ctx.roundRect(cx-w*.2,my-12,w*.4,24,8);ctx.fill();
      ctx.fillStyle='#fff8da';ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='800 12px Microsoft YaHei';ctx.fillText(d.label||'鹭 茶',cx,my,w*.34);
    }
    if(!c.sealed&&d.guide!==false){
      const line=o?.line||.7,ty=b-h*.675*line;
      ctx.strokeStyle='#644230';ctx.lineWidth=1.7;ctx.setLineDash([4,3]);ctx.beginPath();ctx.moveTo(cx-w*.29,ty);ctx.lineTo(cx+w*.325,ty);ctx.stroke();
      ctx.font='800 '+Math.max(11,11*L.u)+'px Microsoft YaHei';ctx.textAlign='left';ctx.textBaseline='middle';ctx.fillStyle='#68371f';ctx.fillText(Math.round(line*100)+'%',cx+w*.35,ty);
    }
    ctx.restore();return true;
  }
  return {draw,dispose(){
    const geos=new Set(),mats=new Set(materials);
    s.traverse(n=>{if(n.isMesh){geos.add(n.geometry);mats.add(n.material)}});
    geos.forEach(g=>g.dispose());mats.forEach(m=>m.dispose());r.dispose();r.forceContextLoss();
  }};
}
