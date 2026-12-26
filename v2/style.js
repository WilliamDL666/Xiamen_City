// ---------- 画风试验：整个画面最后过一道后处理 ----------
// pixel：先按 270 行的低分辨率画，再放大成方块像素；颜色压成少量色阶 + 4×4 抖动；物体轮廓描一圈深色像素边
// toon ：全分辨率；明暗压成几档（像赛璐璐/绘本），按深度找轮廓描深棕色线
// hd：环境光遮蔽（墙角、家具底下、人脚下压暗）+ 对比、饱和度提一点 + 暗角
// anime（默认）：晴空动画，?style=hd 回到原来的三维画面。也可用 __v2.style('anime') 切换。
import {crafted} from './finish_carve.js?v=1012';
import {cityPaint, inkGrade} from './anime.js?v=1012';
import {tideLens,tideShader} from './tide_lens.js?v=1012';
export function makeStyle(THREE, renderer, scene, camera,ctx) {
  const lens=tideLens(THREE,ctx,camera);
  let mode = 'none', rt = null;
  const paint = cityPaint(scene);
  const mat = new THREE.ShaderMaterial({
    uniforms: {...lens.uniforms,uInk: paint?.uniforms?.uInk || {value:new THREE.Vector4()}, tCol: {value: null}, tDep: {value: null}, res: {value: new THREE.Vector2(1, 1)}, near: {value: .1}, far: {value: 1000}, md: {value: 1}, fy: {value: 1}},
    vertexShader: 'varying vec2 vUv; void main(){vUv=uv; gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader: `uniform sampler2D tCol,tDep; uniform vec2 res; uniform float near,far,md,fy; varying vec2 vUv;
      uniform vec4 uInk;
      ${inkGrade}
      float lin(float d){return near*far/(far-d*(far-near));}
      ${tideShader}
      float b2(vec2 a){a=floor(a);return fract(dot(a,vec2(.5,a.y*.75)));}
      float b4(vec2 a){return b2(.5*a)*.25+b2(a);}
      void main(){
        vec2 uv=vUv; if(md<1.5) uv=(floor(vUv*res)+.5)/res;
        vec2 px=1./res; vec4 captured=texture2D(tCol,uv);vec3 c=captured.rgb; float z=lin(texture2D(tDep,uv).r);${crafted ? `
        // 由邻近的深度恢复小平面，剔除沿斜面本身的落差。采样成对且固定，镜头不动时没有网纹游动。
        float zl=lin(texture2D(tDep,uv-vec2(px.x,0.)).r),zr=lin(texture2D(tDep,uv+vec2(px.x,0.)).r);
        float zb=lin(texture2D(tDep,uv-vec2(0.,px.y)).r),zt=lin(texture2D(tDep,uv+vec2(0.,px.y)).r);
        float zn=max(max(zl,zr),max(zb,zt));
        float edge=smoothstep(.035,.09,(zn-z)/z)*step(z,far*.6);
        if(md>2.5 && z<62.){
          float meter=max(.00005,2.*z*fy/res.y);
          vec2 dz=vec2(abs(z-zl)<abs(zr-z)?z-zl:zr-z,abs(z-zb)<abs(zt-z)?z-zb:zt-z);
          vec3 N=normalize(vec3(clamp(dz/meter,vec2(-16.),vec2(16.)),1.));
          float occ=0.,total=0.,rad=clamp(.264/meter,4.,25.);
          for(int i=0;i<6;i++){
            float angle=float(i)*1.19998+.355;
            float k=(float(i)+.34)/5.65;
            vec2 o=floor(vec2(cos(angle),sin(angle))*(1.75+rad*k*k)+.5);
            vec2 delta=o*meter;
            float w=1.17-.35*k;
            for(int s=-1;s<=1;s+=2){
              float depth=z-lin(texture2D(tDep,uv+px*o*float(s)).r);
              vec3 v=vec3(delta*float(s),depth);
              float dist=length(v);
              float cosine=(dot(v,N)-.0007-.117*meter)/max(dist,.00012);
              occ+=w*max(cosine-.073,0.)*(1.-smoothstep(.053,.37+min(.18,z*.004),dist));
            }
            total+=w*2.;
          }
          float contact=clamp(occ/total*1.67,0.,.48)*(1.-smoothstep(24.,62.,z));
          c*=vec3(1.)-contact*vec3(.989,1.,.936);
        }` : `
        float zn=max(max(lin(texture2D(tDep,uv-vec2(px.x,0.)).r),lin(texture2D(tDep,uv+vec2(px.x,0.)).r)),max(lin(texture2D(tDep,uv-vec2(0.,px.y)).r),lin(texture2D(tDep,uv+vec2(0.,px.y)).r)));
        float edge=smoothstep(.035,.09,(zn-z)/z)*step(z,far*.6);
        if(md>2.5){                                                          // 精修：深度做的环境光遮蔽（墙角、家具底下、人脚下压暗一点）
          float occ=0.; float rad=clamp(.6*res.y/(2.*z*fy),2.,60.);
          float samples=md>3.5 && uInk.x>.5 ? 8. : 16.;
          for(int i=0;i<16;i++){if(float(i)>=samples) break;float a=float(i)*2.39996+b4(gl_FragCoord.xy)*6.283; float r=rad*(float(i)+.5)/samples; vec2 o=vec2(cos(a),sin(a))*r*px;
            float zs=lin(texture2D(tDep,uv+o).r); float dz=z-zs; occ+=clamp(dz/(.25+z*.02),0.,1.)*(1.-smoothstep(.12,.5,dz));}   // 只算贴近的接触阴影：落差超过半米（橱窗图在玻璃框后 0.45 米、门洞、栏杆后面）不算，不然抖动采样在大片平面上起细网纹
          c*=1.-clamp(occ/samples*1.25,0.,.6);
        }`}
        if(md>2.5){
          c=harbourReflection(c,uv,z,captured.a);
          c=sunShafts(c,uv,z);
        }
        gl_FragColor=vec4(c,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        vec3 d=gl_FragColor.rgb; float l=dot(d,vec3(.299,.587,.114));
        if(md<1.5){
          d=mix(vec3(l),d,1.18);                                             // 颜色稍微艳一点
          float lv=7.; d=floor(d*lv+b4(floor(vUv*res))*.9)/lv;                // 色阶 + 抖动
          d=mix(d,d*.32,edge);                                               // 轮廓
        } else if(md>3.5 && uInk.x>.5){
          d=inkGrade(d,l,z,edge,uInk);
        } else if(md>2.5){
          d=mix(vec3(l),d,1.12); d=(d-.5)*1.08+.5; d=pow(max(d,0.),vec3(1.06));   // 对比、饱和度提一点
          vec2 q2=vUv-.5; d*=1.-dot(q2,q2)*.35;                                  // 暗角
        } else {
          float q=floor(l*4.+.5)/4.; d*=mix(1.,(q+.06)/max(l,.02),.65);        // 明暗压成几档
          d=mix(d,vec3(.17,.12,.1),edge*.85);                                // 深棕描边
        }
        gl_FragColor.rgb=clamp(d,0.,1.);
      }`,
    depthTest: false, depthWrite: false,
  });
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat); quad.frustumCulled = false;
  const pScene = new THREE.Scene(); pScene.add(quad); const pCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  function size() {
    if (mode === 'none') return; const v = new THREE.Vector2(); renderer.getDrawingBufferSize(v);
    const w = mode === 'pixel' ? Math.round(v.x * 270 / v.y) : v.x, h = mode === 'pixel' ? 270 : v.y;
    if (rt && rt.width === w && rt.height === h) return; if (rt) rt.dispose();
    const f = mode === 'pixel' ? THREE.NearestFilter : THREE.LinearFilter;
    rt = new THREE.WebGLRenderTarget(w, h, {type: THREE.HalfFloatType, minFilter: f, magFilter: f, samples: mode === 'pixel'||window.xmBudget?.safe ? 0 : 2});
    rt.depthTexture = new THREE.DepthTexture(w, h); rt.depthTexture.type = THREE.UnsignedIntType;
    mat.uniforms.tCol.value = rt.texture; mat.uniforms.tDep.value = rt.depthTexture; mat.uniforms.res.value.set(w, h);
  }
  function set(m) {
    mode = m || 'none';
    if (mode === 'anime' && !paint?.set) mode = 'hd';
    paint?.set?.(mode === 'anime');
    mat.uniforms.md.value = mode === 'pixel' ? 1 : mode === 'toon' ? 2 : mode === 'anime' ? 4 : 3;
    size();
    return mode;
  }
  function render() {
    if (mode === 'none') return false; size();
    if (mode === 'anime') paint.update();
    lens.update();
    mat.uniforms.near.value = camera.near; mat.uniforms.far.value = camera.far; mat.uniforms.fy.value = Math.tan(camera.fov * Math.PI / 360);
    renderer.setRenderTarget(rt); renderer.render(scene, camera); renderer.setRenderTarget(null); renderer.render(pScene, pCam); return true;
  }
  addEventListener('resize', size);
  const q = /[?&]style=(pixel|toon|hd|none|anime)(?:&|$)/.exec(location.search);
  set(q ? q[1] : 'anime');
  return {set, render, get mode() {return mode;}};
}
