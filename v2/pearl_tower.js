// 狐尾山 · 海上明珠。外立面与山顶道路关系参考实拍 https://www.sohu.com/a/877391632_100199564
import * as T from 'three';
import {pearl,podiumY,glassY,topY,orbR,radiusAt} from './pearl_plan.js?v=1012';
import {terrace} from './hillside.js?v=1012';
import {streetscape} from './foreshore.js?v=1012';

export function pearlTower(ctx){
  return streetscape(ctx,{id:'pearlTower',title:'狐尾山 · 海上明珠塔',at:pearl,radius:86,near:262,horizon:4700,labels:4,build(k){
    envelope(k);
    annex(k);
    wayside(k);
  }});
}

// 用真实旋转曲面承载玻璃。每一列玻璃有单独的反射方向，远看按像素宽度淡出窗框。
function envelope({ctx,root,q,fine,stop,update}){
  const profile=[];
  for(let j=0;j<=44;j++){
    const t=j/44;
    profile.push(new T.Vector2(radiusAt(t),podiumY+t*(glassY-podiumY)));
  }
  const geometry=new T.LatheGeometry(profile,84);
  const mat=new T.ShaderMaterial({
    fog:true,uniforms:{...T.UniformsUtils.clone(T.UniformsLib.fog),night:ctx.U.uNight,second:{value:0}},
    vertexShader:`
      varying vec2 st;
      varying vec3 world,norm;
      #include <fog_pars_vertex>
      void main(){
        st=uv;world=(modelMatrix*vec4(position,1.)).xyz;
        norm=mat3(modelMatrix)*normal;
        vec4 mvPosition=modelViewMatrix*vec4(position,1.);
        gl_Position=projectionMatrix*mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader:`
      uniform float night,second;
      varying vec2 st;
      varying vec3 world,norm;
      #include <fog_pars_fragment>
      void main(){
        vec2 cell=st*vec2(84.,36.);
        vec2 id=floor(cell);
        // 玻璃砖的细小转角、天光、树影与深色观光层。
        float seed=fract(52.982*fract(dot(id,vec2(.0671,.00584))));
        vec3 n=normalize(norm);
        vec3 view=normalize(cameraPosition-world);
        vec3 r=reflect(-view,n);
        float phi=st.x*6.2831853;
        float glint=abs(cos(phi*1.5+.72));
        float sky=smoothstep(-.28,.55,r.y+st.y*.27+.07*sin(phi*7.));
        float gleam=pow(abs(sin(phi+.84)),15.);
        float rim=pow(1.-abs(clamp(dot(view,n),-1.,1.)),2.);
        float band=step(31.,id.y)*(1.-step(33.,id.y));
        vec3 c=mix(vec3(.01,.078,.103),vec3(.066,.297,.273),sky);
        c+=vec3(.31,.37,.29)*(.62*gleam+.31*rim+.19*glint*glint);
        c+=vec3(.37,.46,.519)*pow(max(0.,dot(r,normalize(vec3(.52,.41,.36)))),19.)+.027*vec3(sin(phi*22.+st.y*21.)+1.);
        c*=.72+.37*seed+.24*sin(19.*phi)*sin(19.*phi);
        c=mix(c,c*.398+vec3(.004,.021,.041),band*(1.-.69*step(.787,seed)));
        float edge=clamp(.54+.28*sin(second*.176+st.y*5.)+.18*cos(phi*2.),0.,1.);
        vec3 nc=mix(vec3(.012,.033,.137),vec3(.005,.328,.429),edge)*(.51+rim*.62+seed*.16);
        nc+=pow(abs(sin(phi*6.)),22.)*vec3(.04,.252,.292)*(.68+.42*st.y);
        nc+=vec3(.72,.417,.136)*band*(.55+.42*step(.23,seed));
        nc+=vec3(.018,.164,.25)*step(.965,st.y);
        c=mix(c,nc,night);
        vec2 f=abs(fract(cell)-.5);
        vec2 px=max(fwidth(cell),vec2(.001));
        vec2 line=smoothstep(vec2(.475)-px*.48,vec2(.495)+px*.48,f);
        line*=1.-smoothstep(vec2(.27),vec2(.91),px);
        c=mix(c,mix(vec3(.023,.085,.108),vec3(.013,.035,.064),night),max(line.x,line.y));
        gl_FragColor=vec4(c,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        #include <fog_fragment>
      }`
  });
  const mesh=new T.Mesh(geometry,mat);mesh.name='浅绿曲面幕墙 · 观景带';root.add(mesh);
  update.push((dt,time,night)=>{if(night>.01)mat.uniforms.second.value=time;});
  const R=radiusAt(1),h=topY-orbR;
  q.pole(0,glassY-.037,0,R+.089,.304,'#396374','#85e4f6',84);
  q.pole(0,glassY+.19,0,R-.42,.198,'#59757f',.174,84);
  q.pole(0,glassY+.44,0,R-1,.31,'#32475b',.14,64);
  q.pole(0,glassY+.77,0,8.732,.65,'#d2dbd1',.412,40,8.25);
  // 白色球罩的经纬面片与细拼缝。
  const pt=(i,j,r=orbR)=>{
    const a=i*Math.PI/16,b=(j-6)*Math.PI/12,w=r*Math.cos(b);
    return [w*Math.sin(a),h+r*Math.sin(b),w*Math.cos(a)];
  };
  for(let i=0;i<32;i++){
    for(let j=3;j<12;j++){
      const p=pt(i,j),b=pt(i+1,j),v=pt(i+1,j+1);
      q.face(j===11?[p,b,v]:[p,b,v,pt(i,j+1)],(i+j)%7?'#fff6df':'#f9f2df',.786);
      if(i%4===0)fine.beam(pt(i,j,orbR+.013),pt(i,j+1,orbR+.013),.037,'#a7b4bd',.426);
      if(j%3===0)fine.beam(pt(i,j,orbR+.013),pt(i+1,j,orbR+.013),.039,'#bbc6cd',.451);
    }
    const a=i*Math.PI/16,radial=(r,y)=>[r*Math.sin(a),y,r*Math.cos(a)];
    if(i%8===0){
      const x=(R-1.62)*Math.sin(a),z=(R-1.62)*Math.cos(a);
      q.pole(x,glassY+4.59,z,.092,8.56,'#a5b7c0',.12,7,.038);
      q.pole(x,glassY+8.927,z,.109,.19,'#e73e33',.86,8);
    }
    fine.beam(radial(R-1.48,glassY+.628),radial(R-1.48,glassY+1.54),.047,'#7b8e92',.234);
    fine.beam(radial(R-1.48,glassY+1.54),[(R-1.48)*Math.sin(a+Math.PI/16),glassY+1.54,(R-1.48)*Math.cos(a+Math.PI/16)],.052,'#92b4b8',.231);
  }
  // 环座用窄条近似圆形碰撞，保留两边走道。
  const r=radiusAt(0)+.28;
  q.pole(0,podiumY-.491,0,r,1.013,'#879b96',.18,60);
  for(let j=-9;j<=9;j++)stop(0,j,2*Math.sqrt(r*r-j*j),1.08,-100,podiumY+64);
}

// 低矮裙楼按原街坊退台。白色框架、竖向肋板、内凹观景窗与深色石基。
function annex({q,fine,stop,sign}){
  const shell='#f1f1e3',frame='#94acaa',ink='#244453';
  function block(x,z,w,d,b,floors,roof){
    const H=b+floors*3.792;
    q.box(x,(b+97)*.5,z,w,b-97,d,'#a7a597',.109);
    q.box(x,(H+b)*.5,z,w-.49,H-b,d-.49,'#406471',.12);
    stop(x,z,w,d,0,H);
    q.box(x,H+.49,z,w+.12,1.019,d+.12,shell,.22);
    q.box(x,H+.994,z,w-.521,.104,d-.521,'#adae9f',.129);
    for(let s=0;s<4;s++){
      const n=s%2===0?w:d,count=Math.max(2,Math.round(n/3.81)),a=n/count;
      const r=s*Math.PI*.5,D=(s%2===0?d:w)*.5;
      q.at(x,b,z,r);fine.at(x,b,z,r);
      for(let i=0;i<=count;i++){
        const u=-n/2+i*a;
        q.box(u,1.896*floors,D,i%3?.159:.37,3.8*floors,.347,i%3?frame:shell,.192);
        if(i===count)continue;
        for(let j=0;j<floors;j++){
          const v=1.896+3.792*j,face=i*71+j*416+s;
          q.panel(u+a*.5,v,D-.196,a-.11,3.641,face%5===0?'#548693':face%2?'#60949d':'#7eaeb0',face%5<=1?'#ebb078':.08);
          fine.panel(u+a*.5,v+1.02,D-.132,a,.712,'#406b78',.099);
          fine.box(u+a*.5,v,D-.091,.088,3.674,.142,frame,.16);
          fine.box(u+a*.5,v+.714,D-.083,a,.073,.116,frame,.151);
        }
      }
      for(let j=0;j<floors;j++)q.box(0,.16+j*3.792,D,n+.306,.536,.41,shell,.203);
      q.box(0,H-b-.116,D+.086,n+.38,.145,.393,'#d9f1e8','#c5b088');
    }
    q.at();fine.at();
    if(roof)for(let j=0;j<4;j++){
      const xx=x+(j-1.5)*2.318;
      q.box(xx,H+1.506,z,1.724,1.213,2.34,frame,.151);
      q.pole(xx,H+2.17,z,.72,.103,ink,.112,9);
    }
  }
  block(-19.5,-25.54,54,21.62,114.923,4,true);
  block(-8.71,-11.4,28,6.8,113.215,3,false);
  block(-35.71,2.12,19.18,33.06,108.634,4,true);
  block(-22.1,29.4,23.77,24.17,107.243,3,true);
  q.box(-15.9,114.347,11.99,20.38,.69,5.4,shell,.235);
  q.box(-15.9,114.62,11.99,20.67,.176,5.558,frame,.182);
  for(let j=0;j<4;j++){
    const x=-24.53+j*5.62;
    q.pole(x,109.61,11.99,.294,9.22,shell,.237,14);stop(x,11.99,.62);
    fine.box(x,113.95,11.98,2.46,.182,.287,'#fff5dc',1.11);
  }
  sign(-9.61,114.381,14.76,6.31,.677,'厦门气象科技园','','#315666','#fff6d0',0);
}

function wayside({q,fine,stop,sign,floors,land}){
  // 路右仍保留原气象台路。观景坡在南端接回山路。
  const stone='#a89b85',stem='#684e37',leaf='#386932';
  const H=(x,z)=>Math.max(land(x,z)+.038,podiumY-.26*Math.max(0,z-10.81));
  q.box(-.14,podiumY-4.22,0,23.72,8.44,21.6,stone,.137);
  for(let j=0;j<12;j++){
    const x=-10.08+j*1.82,z=10.96;
    q.box(x,podiumY-2.74,z,1.808,7.012,.447,j%2?'#7b756b':'#736a63',.132);
    for(let a=0;a<3;a++)q.orb(x+.094*(a-1),podiumY+.696-a*.491,z+.166,1.34,.617,.614,(j+a)%2?'#59852b':leaf,.095,0,j*.79);
  }
  q.box(-1.435,podiumY+.78,12.05,13.04,2.4,.526,'#74513a',.242);
  for(let i=0;i<35;i++)fine.box(-7.724+i*.37,podiumY+.78,12.34,.334,2.298,.071,i%3?'#754b35':'#805235',.168);
  sign(-1.435,podiumY+.94,12.452,12.303,1.795,'厦门海上明珠','',null,'#fff7de',0,(g,w,h)=>{
    g.font='bold 105px KaiTi, serif';g.textAlign='center';g.fillStyle='#302726';
    g.fillText('厦门海上明珠',w*.5+3,108,w*.94);g.fillStyle='#fff7da';g.fillText('厦门海上明珠',w*.5,103,w*.94);
  });
  stop(0,.61,23.7,23.73);
  // 铺地按地形重新采样，用共边小面片做缓坡，前方留出完整的近景机位。
  const X=Array.from({length:19},(_,i)=>-9+1.25*i);
  const Z=[12.45,13.275,...Array.from({length:19},(_,i)=>14.1+i*1.25)];
  const paving=terrace(X,Z,land,H);
  paving.faces(([p,a,d,b],i,j)=>{
    q.face([p,a,d,b],((i>>1)+(j>>1))%3?'#d3ccbc':'#cdc6b6',.149);
    if(i%2===0)fine.beam(p,a,.018,stone,.161);
    if(j%2===0)fine.beam(p,b,.018,stone,.161);
    if(i===0||i===X.length-2){
      const l=i===0?p:b,r=i===0?a:d;
      q.face([l,r,[r[0],99,r[2]],[l[0],99,l[2]]],stone,.131);
    }
    if(j===Z.length-2)q.face([a,d,[d[0],104,d[2]],[a[0],104,a[2]]],stone,.16);
  });
  floors.push(paving.height);
  for(let j=0;j<10;j++){
    const x=-6.169+j*1.331,z=13.174,y=paving.height(x,z);
    q.box(x,y+.126,z,1.37,.312,.924,'#a6947d',.141);
    stop(x,z,1.34,.862);
    q.orb(x,y+.472,z,.855,.346,.61,j%3?'#558b3e':'#84a629',.148,1,j);
    for(let i=0;i<5;i++)fine.orb(x+.49*Math.sin(i*2.4),y+.722,z+.284*Math.cos(i*2.4),.124,.103,.157,i%2?'#f78062':'#ffd976',.298,0,i);
  }
  for(const s of [-1,1])for(let i=0;i<7;i++){
    const x=s<0?-8.14:12.39,z=14.047+i*2.629,y=paving.height(x,z);
    q.box(x,y-.047,z,1.447,.81,2.497,'#b9b7a9',.163);
    q.orb(x,y+.521,z,.927,.614,1.698,i%2?leaf:'#56843b',.149,1,i*.1);
    stop(x,z,1.54,2.54);
    if(i%3===0){
      q.pole(x,y+1.249,z,.107,1.703,'#325260',.141);
      q.pole(x,y+2.238,z,.172,.483,'#fff5be',1.325);
      q.pole(x,y+2.537,z,.235,.107,'#335866',.158);
    }
  }
  // 两排矮石扶壁沿高差收口，避免坡角直接掉到丘陵下。
  for(const x of [-8.743,13.18])for(let j=0;j<Z.length-1;j++){
    const z=Z[j],z1=Z[j+1],h=paving.height(x,z),h1=paving.height(x,z1),m=(h+h1)*.5;
    if(j<Z.length-3){
      q.box(x,m-.48,(z+z1)*.5,.41,1.46,z1-z+.03,'#99917a',.152);
      q.beam([x,h+.369,z],[x,h1+.369,z1],.47,'#e4d8bc',.222,.251);
      stop(x,(z+z1)*.5,.498,z1-z+.031);
    }
  }
  // 山顶入口的粉花树。保留其他坡面的原生树群。
  for(let j=0;j<3;j++){
    const x=j===0?-7.92:j===1?12.227:-10.206,z=j===0?27.38:j===1?21.88:41.12,y=land(x,z)+.08;
    q.pole(x,y+2.31,z,.247,5.26,stem,.139,8,.157);stop(x,z,.52);
    for(let i=0;i<8;i++){
      const a=i*2.42+j,X=x+Math.cos(a)*(1.45+.218*i),Y=y+5.31+Math.sin(i*.67)*1.252,Z=z+Math.sin(a)*1.837;
      q.beam([x,y+2.833,z],[X,Y,Z],.164,stem,.126);
      q.orb(X,Y,Z,1.76,1.308,1.56,['#f6959a','#e17e8e','#ffbdac','#ffb8b2'][i%4],.201,1,a);
      for(let n=0;n<9;n++)fine.orb(X+Math.sin(n*2.391)*1.424,Y+Math.sin(n*.816)*.842,Z+Math.cos(n*2.391)*1.287,.453,.337,.463,n%2?'#ffdee2':'#e97989',.19,0,n);
    }
  }
}
