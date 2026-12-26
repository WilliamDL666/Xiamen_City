import {blocks,edge} from './harbour_plan.js?v=1012';
// 避风坞夜市的临水一侧，参考 https://www.cta.org.cn/html/a/cont/19125
// 24 个街屋里挑出两处山花露台与几处后加梯、晒衣架；仍是外景。浅色阳台能接住檐下暖光。
import * as T from 'three';
const ivory=0xffedce,steel=0x355159,amber=0xd79342,tile=0xc8a983;
const pi=Math.PI;
export function loggia(q,c,f,b){
  const {i,x,w,top:y,front:z,floors}=b;
  if(i!==8&&i!==16)return false;
  const pale=i===8?ivory:0xe6c698;
  for(let l=0;l<floors-1;l++){
    const u=6.24+3.13*l,d=[1.713,1.01,.82][l],v=z+d;
    const h=3.12;
    q.box(x,u,v-d/2,w,.226,d+.127,pale,.235);
    q.box(x,u+.152,v,w+.158,.104,.215,tile,.224);
    c.box(x,u-.134,v-.128,w-.249,.054,.091,ivory,.812);
    c.box(x,u+.861,v,w,.128,.126,pale,.28);
    for(let j=0;j<=24;j++){
      const X=x+(j/24-.5)*(w-.34);
      c.pole(X,u+.505,v,.059,.636,ivory,.226,6,.048);
      f.pole(X,u+.626,v,.088,.127,pale,.237,7,.073);
    }
    for(let j=0;j<3;j++){
      const dx=w*(j-1)/3,r=w/6-.214;
      const X=x+dx;
      q.box(X,u+1.45,z+.051,r*1.998,2.695,.128,0x638695,l===1&&j===2?'#896c51':'#ffcd83');
      for(let s of [-1,1])c.box(X+s*r*.65,u+1.46,z+.136,.051,2.706,.063,steel,.155);
      c.box(X,u+2.247,z+.145,r*2,.058,.064,steel,.21);
      if(l===1||j===0&&l===0){
        for(let k=0;k<10;k++){
          const p=a=>[X+r*Math.cos(pi*a/10),u+1.695+r*Math.sin(pi*a/10),v-.047];
          const a=p(k),b=p(k+1);
          c.face([a,b,[b[0],u+h,v-.047],[a[0],u+h,v-.047]],pale,.209);
          c.beam(a,b,.132,ivory,.25);
        }
      }
      if(j===1&&l!==1){
        c.pole(X,u+2.634,z+.486,.019,.659,steel,.24,6);
        c.orb(X,u+2.278,z+.486,.215,.176,.209,ivory,1.235,1);
      }
    }
    for(let j=0;j<4;j++){
      const X=x+w*(j/3-.5)+(j===0?.135:j===3?-.135:0);
      q.box(X,u+1.564,v-.081,.272,3.136,.271,pale,.244);
      c.box(X,u+2.755,v-.081,.385,.133,.371,ivory,.278);
      f.box(X,u+2.86,v-.081,.433,.094,.421,ivory,.268);
    }
    for(let s of [-1,1]){
      q.box(x+s*w*.488,u+1.501,v-d/2,.168,3.058,d,ivory,.228);
      q.box(x+s*w*.449,u+.81,v-.40,.337,.313,.372,0xc87a45,.224);
      f.orb(x+s*w*.449,u+1.165,v-.278,.308,.329,.302,0x35684e,.216,1);
    }
  }
  const v=z+.979,H=y+.315;
  q.box(x,H-.25,z+.49,w+.286,.403,1.309,ivory,.266);
  for(let j=0;j<21;j++){
    c.box(x+(j-10)*.407*w/8.67,H+.369,v-.097,.094,.783,.098,ivory,.226);
  }
  q.box(x,H+.756,v-.097,w,.154,.214,ivory,.25);
  const half=w*.377,cl=x-w*.048;
  for(let s of [-1,1]){
    const p=j=>[cl+s*half*j/10,H+.226+1.87*(.5+.5*Math.cos(pi*j/10)),v+.064];
    for(let j=0;j<10;j++){
      const a=p(j),b=p(j+1);
      q.face([[a[0],H-.021,a[2]],a,b,[b[0],H-.021,b[2]]],pale,.244);
      c.beam(a,b,.132,ivory,.251);
      f.beam([a[0],a[1]-.15,a[2]+.021],[b[0],b[1]-.15,b[2]+.021],.044,tile,.207);
    }
  }
  c.pole(cl,H+1.068,v+.121,.413,.125,tile,.227,12,.413,pi/2);
  c.pole(cl,H+1.068,v+.198,.325,.072,ivory,.254,12,.325,pi/2);
  for(let j=0;j<6;j++){
    let a=j*pi/3;
    f.orb(cl+.179*Math.cos(a),H+1.068+.179*Math.sin(a),v+.256,.087,.069,.064,0x7e9987,.174);
  }
  return true;
}

export function roofs(q,c,f,b){
  const {i,x,w,top:y,front:z,back:B,floors}=b;
  if([4,7,8,16,19].includes(i))return;
  if(i%4!==1&&i%5!==0){
    const v=z-.686,H=y+(i%2?2.156:2.973);
    for(let dx of [-.4*w,0,.4*w]){
      const X=x+dx;
      c.pole(X,(H+y)*.5,v,.043,H-y,steel,.213,7);
      f.pole(X,(H+y)*.5,v-2.707,.041,H-y,steel,.221,7);
      c.box(X,H,v-1.343,.102,.109,2.956,steel,.182);
    }
    c.box(x,H+.045,v,w*.834,.162,.107,steel,.191);
    if(i%3===0){
      f.beam([x-.4*w,H-.361,v],[x+.4*w,H-.432,v],.021,0x885d36,.141);
      for(let j=0;j<5;j++){
        const X=x+(.124*j-.273)*w;
        f.box(X,H-.75,v-.029,.51,.816+(j%3)*.13,.028,[0xffede0,0x558799,0xf7af4a,0xbd786d,0x81baad][j],.177,-.12+j*.073);
      }
    }else{
      q.box(x,H+.087,v-1.453,w*.854,.107,3.299,0x667e7d,.196,0,.053);
      for(let j=0;j<8;j++)f.box(x+(.104*j-.366)*w,H+.152,v-1.464,.057,.041,3.285,0x98aba6,.21,0,.053);
      const X=x-.277*w;
      c.box(X,y+.902,v-.367,1.443,.635,.509,0x93513f,.199);
      for(let j=0;j<7;j++)c.orb(X-.793+j*.246,y+1.136+Math.sin(j)*.157,v-.155,.324,.393,.385,j%3?0x3d7647:0x76a33e,.17);
    }
  }
  if(i===3||i===11||i===15||i===20){
    // 旧屋侧边的外挂铁梯。落在二楼挑板上，不占用商铺前方的通行面。
    const Y=6.413+(floors-2)*3.119;
    const X=x-w*.382,z0=z+.411;
    const n=14,D=4.145;
    for(let j=0;j<n;j++){
      const h=Y+3.138*(j+.5)/n,u=X+D*(j+.5)/n;
      c.box(u,h,z0,.321,.066,.927,steel,.233);
      if(j%2===0)f.box(u,h+.453,z0+.426,.042,.906,.042,steel,.223);
    }
    for(let v of [-.41,.41]){
      c.beam([X,Y-.124,z0+v],[X+D,Y+2.997,z0+v],.144,steel,.251);
      c.beam([X,Y+.861,z0+v],[X+D,Y+4.027,z0+v],.065,steel,.192);
    }
    c.box(X+D+.474,Y+3.035,z0,1.054,.117,1.052,steel,.208);
  }
}

// 在竹板的檐下安排分段暖灯和方桩，水影随水纹变化。按避风坞岸线裁剪，没有反射相机。
export function pierLights(parent,ctx,q,c,length){
  const N=44,s=length/N;
  for(let j=0;j<N;j++){
    const x=s*(j+.5);
    q.box(x,1.958,.427,s+.017,.247,.588,0x633831,.192);
    c.box(x,1.654,.359,s-.287,.338,.152,0xc39052,'#e79a52');
    c.box(x,1.777,.48,s-.323,.048,.119,0xfcd197,1.543);
    q.box(j*s,1.06,.46,.362,2.026,.563,0x786c59,.137);
    c.box(j*s,.421,.46,.388,.454,.564,0x434849,.134);
    for(let sign of [-1,1])c.beam([j*s,.934,.502],[j*s+sign*.62,1.874,.544],.135,steel,.153);
  }
  // 用同一份街屋的开间与层高绘制一张远看用的立面。以水面为镜，
  // 逐片元把相机射线投到这排楼上。仅画避风坞水域，不重复渲染整座城。
  const cv=document.createElement('canvas');cv.width=2048;cv.height=256;
  const g=cv.getContext('2d');
  g.scale(cv.width/length,-cv.height/26);g.translate(0,-26);
  for(const b of blocks){
    const {u,w,top:y,floors,i}=b;
    g.fillStyle=['#b76e51','#b69a68','#629393','#b58c73','#c0ac87','#9f6e52'][b.p];
    g.fillRect(u,1,w,y-1);
    g.fillStyle='#786754';g.fillRect(u,0,w,2.4);
    g.fillStyle='#313f45';g.fillRect(u+.071,2,w-.14,3.813);
    g.fillStyle=i%3===0?'#ffd38e':'#ffc16e';g.fillRect(u+.52,2.499,w-1.04,2.277);
    for(let j=1;j<5;j++){
      g.fillStyle='#765739';g.fillRect(u+w*j/5,2.431,.155,2.816);
    }
    const n=w>9.1?4:w>7.46?3:2;
    for(let l=0;l<floors-1;l++){
      for(let j=0;j<n;j++){
        g.fillStyle=(i*7+l*13+j)%5<3?'#ffe3a3':'#1c435d';
        g.fillRect(u+w*(j+.5)/n-.713,6.755+3.12*l,1.45,1.785);
      }
      g.fillStyle='#d7b28a';g.fillRect(u,6.22+3.12*l,w,.167);
    }
  }
  const map=new T.CanvasTexture(cv);map.anisotropy=2;
  const loc=new T.Vector3();
  const texture=new T.ShaderMaterial({
    uniforms:{clock:ctx.U.uTime,dark:ctx.U.uNight,eye:{value:loc},printMap:{value:map},width:{value:length}},
    transparent:true,depthWrite:false,
    vertexShader:`
      varying vec2 st;
      void main(){st=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
    `,
    fragmentShader:`
      uniform float clock,dark,width;
      uniform sampler2D printMap;
      uniform vec3 eye;
      varying vec2 st;
      void main(){
        float side=eye.z-st.y;
        if(side<.04||st.y<.16||st.x<0.||st.x>width||eye.y<.21) discard;
        // 风从坞口进来，近岸横波较细，远处轮廓自然化开。
        float sway=sin(.646*st.x+clock+st.y*.25);
        float w=sin(12.1*st.y+1.68*sway+clock*1.71)+sin(19.27*st.y+sin(st.x*2.411-clock)+.734*clock);
        float r=sin(31.65*st.y+5.*sway-clock*1.1);
        float t=(st.y+6.16)/max(side,.06);
        vec2 a=vec2(st.x+(st.x-eye.x)*t,(eye.y-.26)*t+.26);
        a+=vec2(.614*w+.289*r,.799*w+.542*r)*min(3.,.41+.062*st.y);
        vec4 house=texture2D(printMap,vec2(a.x/width,a.y/26.));
        float inFrame=smoothstep(0.,3.,min(a.x,width-a.x))*(1.-smoothstep(19.,26.,a.y));
        float rim=smoothstep(.0,12.,min(st.x,width-st.x))*smoothstep(0.,20.,side);
        float f=1.-smoothstep(1.,76.,st.y);
        float bank=1.-smoothstep(1.,18.,st.y);
        float x=44.*st.x/width+.038*w+.061*sway;
        float slit=smoothstep(.0,.136,abs(fract(x+.5)-.5));
        float ripple=.27+.53*smoothstep(-.72,.64,w)+.175*smoothstep(.31,1.,r);
        float fade=clamp(1.1-(eye.y-.29)*.0031,0.,1.);
        float amber=dark*bank*bank*slit*(.46+.61*ripple);
        float sky=1.-inFrame*house.a;
        vec3 sea=mix(vec3(.035,.214,.34),vec3(.004,.028,.075),dark);
        float light=smoothstep(.38,.71,house.r-house.b*.39);
        vec3 front=house.rgb*mix(vec3(.711,.877,.966),vec3(.136,.236,.337)+light*vec3(.664,.424,.148),dark);
        vec3 fragment=mix(front*front*.764,sea,sky);
        vec3 tint=mix(sea,fragment,.41+.45*ripple)+vec3(.557,.223,.051)*amber;
        float mixA=min(.923,f*(.31+.327*dark)*(.29+.77*inFrame*house.a)+amber*.42);
        gl_FragColor=vec4(tint,mixA*rim*fade);
      }`
  });
  const R=ctx.W.lmk.shapowei.ring;
  // quay_block 的父节点坐标系和东岸一致，用岸线本身切边，截图中不会有矩形反光穿过驳岸。
  const axis=edge[2],C=Math.cos(axis),S=Math.sin(axis);
  const shape=new T.Shape(R.map(([x,z])=>{
    const a=x-edge[0],b=z-edge[1];
    return new T.Vector2(a*C-b*S,-(a*S+b*C));
  }));
  const geo=new T.ShapeGeometry(shape);geo.rotateX(-Math.PI/2);
  const reflection=new T.Mesh(geo,texture);
  reflection.name='避风坞 · 檐下水影';reflection.position.y=.26;
  reflection.onBeforeRender=(r,s,cam)=>{
    loc.setFromMatrixPosition(cam.matrixWorld);parent.worldToLocal(loc);
  };
  parent.add(reflection);
}
