// 环岛东路会展段。跑道中心取同一版 OSM 的 foot 折线，横向最靠陆的一排灯不越机动车道。
// 厦门文旅环岛路航拍 https://xm.bendibao.com/tour/2022517/72007.shtm
// 木坐台、休息设施为游戏化补充，沿原生沙坡放置，不改岸线和潮间带。
import {streetscape} from './foreshore.js?v=1012';
import {palm} from './native_grove.js?v=1012';

const A=-198,N=165,L=2.4;
const white='#fff5df',pine='#477339',ink='#175470';
export const expoSeaAt=[9308.6,-2686,-2.1868];
const breakpoints=[[-205,1.37],[-160,.46],[-11.3,-.03],[144.6,.424],[201,-1.685]];
export function trackSpine(x){
  const i=x<-160?0:x<-11.3?1:x<144.6?2:3;
  const a=breakpoints[i],b=breakpoints[i+1];
  return a[1]+(b[1]-a[1])*(x-a[0])/(b[0]-a[0]);
}
// 两侧压边、透水砖和跑道按同一组断面采样，路面与行走高度一致。
function shorelineCourse(k){
  const {q,fine:f,land,floors}=k;
  const H=Array.from({length:N+1},(_,i)=>{
    const x=A+i*L,z=trackSpine(x);
    return Math.max(land(x,z+2.184),land(x,z),land(x,z-2.184))+.066;
  });
  for(let i=1;i<N;i++)H[i]=Math.max(H[i],(H[i-1]+H[i+1])*.5);
  const grade=x=>{
    const d=Math.max(0,Math.min(N,(x-A)/L)),i=Math.min(N-1,Math.floor(d));
    return H[i]+(H[i+1]-H[i])*(d-i);
  };
  const h=(x,r)=>{
    const y=grade(x),m=Math.max(0,Math.min(1,(Math.abs(r)-2.189)/1.59));
    const surface=y+(land(x,trackSpine(x)+Math.sign(r)*3.779)+.038-y)*m;
    // 两端最后一个断面逐点落回旧步道，避免沙坡较陡时路沿形成台阶。
    const ramp=Math.max(0,1-(198-Math.abs(x))/L);
    return ramp>0?surface+(land(x,trackSpine(x)+r)+.039-surface)*ramp:surface;
  };
  const point=(x,r,b=0)=>[x,h(x,r)+b,trackSpine(x)+r];
  for(let i=0;i<N;i++){
    const x=A+i*L,b=x+L;
    const strip=(a,d,c,g=.167)=>q.face([point(x,a),point(x,d),point(b,d),point(b,a)],c,g);
    strip(-2.19,-1.855,'#886958');
    strip(-1.855,-1.737,white,.357);
    strip(-1.737,1.737,i%8===0?'#983d33':'#9e4336',.21);
    strip(1.737,1.855,white,.357);
    strip(1.855,2.19,'#9d7e60');
    strip(-3.779,-2.19,'#b0a185');
    strip(2.19,3.779,'#9e8f72');
    if(i%2===0)f.beam(point(x+.084,0,.019),point(x+1.243,0,.019),.076,white,.53,.022);
    if(i%16===6)for(const d of [-1,1]){
      const r=d*.831;
      f.face([point(x+1.19+d*.374,r,.03),point(x+1.19-d*.367,r+.31,.03),point(x+1.19-d*.056,r,.03)],white,.38);
      f.face([point(x+1.19+d*.374,r,.03),point(x+1.19-d*.367,r-.31,.03),point(x+1.19-d*.056,r,.03)],white,.38);
    }
  }
  floors.push((x,z)=>x<A||x>198||Math.abs(z-trackSpine(x))>3.779?null:h(x,z-trackSpine(x)));
  const path=[];
  for(let i=1;i<N;i+=4){
    const x=A+i*L;path.push([...k.world(x,trackSpine(x)),grade(x)+.014]);
  }
  k.ctx.streetRhythm?.promenade(64,path,.763,11,5.33,21.74);
  return grade;
}
function palms(k){
  const {q,fine:f,stop,land}=k;
  for(let j=0;j<35;j++){
    const x=-192+11.265*j,z=trackSpine(x)+(x<70?7.32:5.287)+.64*Math.sin(j*1.49),y=land(x,z);
    if(x>-2&&x<22||x>99&&x<119||x< -82&&x> -95)continue; // 支线通道和坐台入口留空。
    const h=7.84+1.19*Math.cos(2.084*j);
    palm(q,x,y-.153,z,h,1.927*j,true);
    stop(x,z,.263,.263,y-.47,y+h);
    q.pole(x,y+.012,z,1.226,.204,'#8a8172',.19,10,1.255);
    q.pole(x,y+.135,z,1.153,.088,'#72674a',.17,10);
    for(let m=0;m<6;m++){
      const a=m*1.046+1.717*j;
      f.orb(x+.762*Math.cos(a),y+.338,z+.766*Math.sin(a),.564,.33+.179*Math.sin(j+m),.542,m%3?pine:'#749536',.214,0,a);
    }
    if(j%2===0&&x<152){
      const u=x+4.386,v=trackSpine(u)+4.817,h=land(u,v);
      q.pole(u,h+2.17,v,.067,4.42,ink,.214,7,.052);
      q.pole(u,h+.36,v,.142,.792,'#60888f',.26,7,.109);
      q.beam([u,h+4.171,v],[u,h+4.779,v-1.221],.119,ink,.24);
      q.box(u,h+4.761,v-1.335,.544,.178,1.018,ink,.29);
      q.box(u,h+4.652,v-1.335,.467,.073,.912,white,1.574);
      stop(u,v,.13,.13,h-.38,h+4.85);
    }
  }
}
function deck(k,grade,x,main){
  const {q,fine:f,land,floors,stop,sign}=k;
  const z=trackSpine(x),half=main?10.465:7.33,d=main?13.702:9.069;
  let y=grade(x)+.043;
  for(const dx of [-half,0,half])y=Math.max(y,grade(x+dx)+.051);
  const front=z-d,back=z-2.158;
  // 杉木台两端都能上下沙滩，前缘收成四级木踏步，临海留坐凳。
  const bed=land(x,front-2.536),steps=Math.max(3,Math.ceil((y-bed)/.176)),stride=.383;
  q.box(x,y-.937,back-.053,half*2,1.839,.092,'#755138',.24);
  q.box(x,y-.955,front+.057,half*2,1.804,.109,'#755138',.24);
  const rise=Math.max(.04,Math.min(.182,(y-bed)/steps));
  const color=['#b97747','#bd814c','#bd8553','#cd905a'];
  q.box(x,y-.121,(front+back)/2,2*half,.226,back-front,'#594838',.18);
  const n=Math.ceil((back-front)/.246);
  for(let i=0;i<n;i++){
    const w=(back-front)/n;
    q.box(x,y-.016,back-w*(i+.5),2*half,.037,w-.012,color[i%4],.271);
  }
  for(const s of [-1,1]){
    for(let j=0;j<4;j++){
      const v=front+.479+(back-front-1)*j/3,u=x+s*(half-.526),base=land(u,v)-.308;
      q.pole(u,(y+base)/2,v,.16,y-base,'#624832',.167,8);
    }
    // 侧板藏住地形起伏，不在支承下方留出可穿行的空隙。
    q.box(x+s*half,y-.883,(front+back)/2,.128,1.755,back-front,'#815934',.21);
    f.box(x+s*half,y-.075,(front+back)/2,.151,.039,back-front,'#ffd99b',1.11);
    const u=x+s*(half-2.431),v=front+1.933;
    q.box(u,y+.238,v,3.551,.456,.731,'#685340',.21);
    for(let m=-2;m<=2;m++)f.box(u,y+.49,v+m*.155,3.64,.066,.143,color[(m+3)%4],.24);
    stop(u,v,3.539,.719,y-.196,y+.59);
  }
  for(let j=0;j<steps;j++){
    const v=front-(j+.5)*stride,h=y-rise*(j+1);
    q.box(x,h-.559,v,half*2,1.118,stride+.003,'#785332',.21);
    q.box(x,h-.019,v-.029,half*2+.042,.042,stride+.072,color[j%4],.26);
    f.box(x,h-.063,v-stride/2-.017,half*2,.029,.024,'#ffd594',.771);
  }
  floors.push((u,v)=>{
    if(Math.abs(u-x)>half+.038||v>back||v<front-steps*stride)return null;
    if(v>=front)return y;
    return y-rise*(1+Math.floor((front-v)/stride));
  });
  // 四角钢柱轻棚，弓形桁架下的木百叶顶在中间抬高。
  const cz=front+(back-front)*.619;
  for(const dx of [-1,1])for(const dz of [-1,1]){
    const u=x+dx*(half-1.183),v=cz+2.25*dz;
    q.pole(u,y+1.661,v,.102,3.341,white,.38,9);
    q.pole(u,y+.211,v,.153,.449,ink,.26,9);
    q.beam([u,y+2.221,v],[u-.94*dx,y+3.369,v],.101,white,.44);
    stop(u,v,.193,.193,y-.16,y+3.515);
  }
  const frame=(t,v)=>[x+(t-.5)*half*2,y+3.183+.527*Math.sin(pi*t),cz+v];
  for(let j=0;j<32;j++){
    const a=j/32,b=(j+1)/32,t=.5*(a+b);
    for(const v of [-2.25,2.25]){
      q.beam(frame(a,v),frame(b,v),.162,white,.45,.211);
      if(j%2===0){
        const [u,h,w]=frame(t,v);f.box(u,h-.131,w,.31,.057,.14,'#ffdda9',1.21);
      }
    }
    f.beam(frame(t,-2.892),frame(t,2.892),half*.032,color[j%4],.33,.123);
  }
  const u=x-half+1.18;
  q.box(u,y+1.959,cz,2.974,.769,.178,ink,.27);
  for(let j of [-1,1])q.box(u+.735*j,y+1.014,cz,.061,1.867,.061,ink,.23);
  stop(u,cz,2.972,.219,y-.31,y+2.431);
  sign(u,y+1.953,cz+.101,2.862,.685,main?'会展海滩':'环岛东路','滨海慢行道',ink,white,0);
}
const pi=Math.PI;
export function exhibitionCoast(ctx,batchKit){
  return streetscape(ctx,{id:'expoSea',title:'环岛东路 · 会展海滩',at:expoSeaAt,radius:216,near:494,horizon:1060,labels:2,build(k){
    const grade=shorelineCourse(k);
    const batch=batchKit(k),palmBeds=batch.group('会展海滩 · 跑道树阵');
    palms({...k,q:palmBeds,fine:palmBeds});
    k.update.push(()=>batch.draw(0));
    deck(k,grade,-42,false);
    deck(k,grade,111,true);
  }});
}
