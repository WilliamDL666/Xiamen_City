// 按现有街巷与楼高区分城市天际线，均在原地块上完成。所有三角面并入本地块的材质桶。
// 外立面参考：观音山营运中心、筼筜湖住宅、华侨老城、塔头红砖厝。
// 这些是片区风貌规则，不能由数据确定的窗型和设备层是设计推演。
const eps=.0001;
export function islandLot(o,style){
  if(style==='temple'||style==='xmu'||o.rb||o.pr||o.hl?.length||o.h<5.3)return;
  const p=o.p,n=p.length;
  if(n<3||n>36)return;
  const seed=Math.round(o.k*997),h=o.h;
  let x=0,z=0,length=0,edge=0;
  for(let i=0;i<n;i++){
    const [a,b]=p[i],[c,d]=p[(i+1)%n],l=(c-a)**2+(d-b)**2;
    if(l>length){length=l;edge=i;}
    x+=a;z+=b;
  }
  length=Math.sqrt(length);
  if(length<5.2)return;
  x/=n;z/=n;
  const village=z>635&&x>1030||z>-1070&&x>3780&&x<8100;
  const port=x<-1060&&z<-610&&z>-2690;
  const hill=style==='villa',office=style==='office'||(x>7820&&z<-2380&&h>56&&seed%4!==1);
  const north=z<-5350&&x<8100;
  const lake=z<-2970&&z>-5470&&x>-1990&&x<2390;
  const zone=hill?'isle':office?'quay':port||style==='old'?'arcade':village?'tile':north?'north':lake?'lake':'city';
  // 长边、副边、质心及到各边的距离给出可靠的内退范围。凹多边形不套用退台。
  let step=0,sx=x,sz=z,scale=1,radius=0;
  if(h>=31&&!hill&&length>11&&n<=20&&(office||seed%7!==2&&seed%7!==4)){
    let r=1e6;
    for(let i=0;i<n;i++){
      const [a,b]=p[i],[c,d]=p[(i+1)%n],u=c-a,v=d-b,L=Math.hypot(u,v);
      if(L<.08){r=0;break;}
      r=Math.min(r,(u*(z-b)-v*(x-a))/L);
    }
    if(r>4.315){
      radius=r;
      step=Math.min(h*.208,3.07*(1+seed%(h>83?6:h>57?4:2)));
      scale=1-Math.min(.284,(.882+.473*(seed%5))/r);
      const [a,b]=p[edge],[c,d]=p[(edge+1)%n];
      const q=[0,.42,-.37,.13][seed%4]*r/length;
      sx+=(c-a)*q;sz+=(d-b)*q;
      // 保守处理回字形内凹角。退台前后的顶点全部在同一个内核中。
      for(let i=0;i<n;i++){
        const [a,b]=p[i],[c,d]=p[(i+1)%n];
        if((c-a)*(sz-b)-(d-b)*(sx-a)<=0){sx=x;sz=z;break;}
      }
    }
  }
  const axis=[(p[(edge+1)%n][0]-p[edge][0])/length,(p[(edge+1)%n][1]-p[edge][1])/length];
  return {axis,x,z,length,edge,style,seed,zone,step,sx,sz,scale,radius,office,h};
}
export function recede(p,A){
  const {sx,sz,scale}=A;
  return p.map(([x,z])=>[sx+(x-sx)*scale,sz+(z-sz)*scale]);
}
const chip={
  isle:[[.742,.523,.354],[.718,.589,.416],[.567,.317,.209],[.551,.641,.604]],
  tile:[[.622,.225,.131],[.897,.651,.407],[.756,.681,.511],[.794,.437,.271]],
  arcade:[[.86,.681,.472],[.542,.248,.157],[.71,.617,.484],[.674,.518,.409]],
  north:[[.652,.412,.281],[.69,.713,.691],[.672,.513,.349],[.726,.607,.479]],
  lake:[[.681,.672,.57],[.729,.571,.435],[.749,.736,.626],[.612,.706,.731]],
  quay:[[.469,.671,.777],[.377,.591,.72],[.429,.631,.707],[.529,.659,.749]],
  city:[[.647,.481,.354],[.752,.633,.498],[.678,.639,.593],[.743,.529,.37]]
};
export function blockTint(A,t){
  const {zone,seed}=A,row=chip[zone][(seed*73+Math.floor(seed/7))%4];
  const k=zone==='quay'?.62:zone==='tile'?.523:zone==='city'?.212:.346;
  for(let i=0;i<3;i++)t[i]=(1-k)*t[i]+row[i]*k;
  return t;
}

const pale=[.88,.794,.661],edgeGray=[.558,.573,.566],glass=[.064,.196,.25],copper=[.275,.179,.119],brick=[.36,.102,.058],batten=[.41,.229,.11],mint=[.064,.244,.224],leaves=[.055,.246,.077],trim=[.842,.763,.63];
function point(B,a,n,c){B.pos.push(a[0],a[1],a[2]);B.nrm.push(n[0],n[1],n[2]);B.col.push(c[0],c[1],c[2]);B.uv.push((a[0]+a[2])/8,a[1]/6);}
function rect(B,a,b,c,d,t){
  const u=b[0]-a[0],v=b[1]-a[1],w=b[2]-a[2],i=c[0]-a[0],j=c[1]-a[1],k=c[2]-a[2];
  const x=v*k-w*j,y=w*i-u*k,z=u*j-v*i,l=Math.sqrt(x*x+y*y+z*z);
  if(l<eps)return;
  const n=[x/l,y/l,z/l];
  point(B,a,n,t);point(B,b,n,t);point(B,c,n,t);point(B,a,n,t);point(B,c,n,t);point(B,d,n,t);
}
// 在长边局部坐标中写入外表面。+Z 朝室外，+X 顺轮廓，右手系需反转。
function joinery(B,a,b,y=0){
  const L=Math.hypot(b[0]-a[0],b[1]-a[1]),X=(b[0]-a[0])/L,Z=(b[1]-a[1])/L;
  const p=(x,h,z)=>[a[0]+X*x+Z*z,h+y,a[1]+Z*x-X*z];
  function front(x,h,z,w,d,c){
    rect(B,p(x,h,z),p(x,h+d,z),p(x+w,h+d,z),p(x+w,h,z),c);
  }
  function box(x,h,z,w,t,d,c,full=true){
    const a=p(x,h,z),b=p(x+w,h,z),e=p(x,h+t,z),f=p(x+w,h+t,z),v=p(x,h,z+d),r=p(x+w,h,z+d),j=p(x,h+t,z+d),k=p(x+w,h+t,z+d);
    rect(B,v,j,k,r,c);
    rect(B,j,e,f,k,c);
    rect(B,a,e,j,v,c);rect(B,b,r,k,f,c);
    if(full){rect(B,v,r,b,a,c);if(z>0)rect(B,b,f,e,a,c);}
  }
  return {L,front,box};
}
export function roofCourt(B,A,top){
  // 玻璃幕墙写字楼的退台冠、住宅塔的设备平台与金属格栅。留在最上层的内接圆内。
  const {sx,sz,seed,scale,office,radius}=A;
  const r=radius*scale*.384,[u,v]=A.axis;
  const g=joinery(B,[sx-r*u-r*v,sz-r*v+r*u],[sx+r*u-r*v,sz+r*v+r*u],top);
  const tone=office?glass:edgeGray,acc=office?[.522,.761,.81]:pale;
  const w=2*r;
  let h=Math.min(6.33,1.81+r*.606);
  if(seed%4===1){
    for(let j=0;j<2;j++){
      let a=w*(.441+j*.159);
      g.box(j*w*.469,0,w*.267,w*.334,h*(j?.69:1),a,tone);
      g.box(j*w*.469-.053,h*(j?.69:1),w*.267-.065,w*.334+.106,.208,a+.13,acc);
    }
  }else{
    g.box(w*.087,0,w*.096,w*.824,h,w*.695,tone);
    g.box(w*.053,h,w*.057,w*.892,.184,w*.792,acc);
    if(seed%3)g.box(w*.184,h+.171,w*.229,w*.586,1.21,w*.405,edgeGray);
  }
}
export function cornice(B,A,p,g,y){
  const {seed,zone,h,office,step}=A,old=zone==='isle'||zone==='arcade',village=zone==='tile';
  const n=p.length;
  let edge=0,long=0;
  for(let j=0;j<n;j++){
    const [x,z]=p[j],[a,b]=p[(j+1)%n],l=(a-x)**2+(b-z)**2;
    if(l>long){edge=j;long=l;}
  }
  if(long<48)return;
  const height=y-g;
  // 阴角和小于七米的墙不另开窗，地下管线、店面与门廊都在原位置。
  const run=(j,primary)=>{
    const {front,box,L}=joinery(B,p[j],p[(j+1)%n],g);
    if(L<6.72||!primary&&L<11)return;
    if(old||village){
      const top=height-.38,body=zone==='isle'?pale:seed%4?trim:brick;
      box(.064,top,-.096,L-.128,.242,.485,body,false);
      if(!primary||height<8.5)return;
      const w=Math.min(2.38,L*.206),x=(L-w)*.5;
      for(const sign of [-1,1]){
        const k=sign<0?.177:L-.411;
        box(k,4.41,-.026,.214,height-4.63,.22,body,false);
        box(k-.08,top-.568,-.034,.389,.224,.338,brick,false);
      }
      if(seed%3===0&&height<26){
        // 出砖入石与花砖压顶。
        for(let k=0;k<3;k++)box(x-.36+.174*k,top+.153+.253*k,-.29,w+.72-.348*k,.274,.452,k%2?body:brick,true);
        front(x+.34,top+.454,.171,w-.68,.185,body);
      }else if(height>10){
        const c=seed%2?mint:batten;
        box(x-.351,height-1.23,-.08,w+.702,.162,.93,c);
        for(const k of [-.126,w+.126])box(x+k,height-1.596,-.044,.11,.397,.638,body,false);
      }
      return;
    }
    if(height<10)return;
    const bright=zone==='lake'?[.763,.767,.684]:seed%3?pale:edgeGray;
    const main=office?glass:seed%4===1?[.283,.159,.105]:seed%4===2?[.148,.267,.245]:[.244,.19,.165];
    const bottom=office?5.97:4.58;
    if(height<=bottom+2.1)return;
    const span=height-bottom;
    if(office||h>31||zone==='north'&&h>19){
      const w=Math.min(L*.184,5.218),a=seed%3===1?.204*L:seed%3===0?.5*L:.734*L,x=a-w*.5;
      box(x,bottom,-.066,w,span,.512,main,false);
      for(const s of [0,1])box(x-.089+s*w,bottom,-.034,.178,span+.218,.773,bright,false);
      const depth=office?.9:.707;
      // 垂直窗井、遮阳片夹住楼梯核心筒。宽面用双玻璃条，切断单色纵板。
      const glassWidth=w*(office?.37:.28);
      const nose=office?[.112,.308,.388]:[.09,.184,.228];
      front(x+w*.109,bottom+.176,.459,glassWidth,span-.311,nose);
      front(x+w*(office?.52:.59),bottom+.176,.461,glassWidth,span-.311,glass);
      front(x+w*.129,bottom+.202,.474,.047,span-.384,edgeGray);
      front(x+w*.665,bottom+.202,.475,.049,span-.384,edgeGray);
      const floors=Math.min(15,Math.floor((span-.4)/(office?6.714:4.162)));
      for(let i=1;i<=floors;i++){
        const mid=bottom+span*i/(1+floors);
        front(x+.082,mid-.11,.496,w-.164,.14,bright);
        if(i%3===0)box(x,mid-.078,-.01,w,.148,depth,bright,false);
      }
      if(primary)box(x+w*.499,bottom+.127,.447,.094,span-.182,.128,bright,false);
      if(office)for(const sign of [-1,1])box(sign<0?.228:L-.482,bottom,-.05,.22,span,.5,bright,false);
    }else if(primary&&seed%3!==1){
      // 外楼梯一侧的成组遮阳眉檐。
      const w=Math.min(L*.309,6.851),x=seed%2?L-w-.123:.123;
      const f=Math.floor(span/3.2);
      for(let i=0;i<f;i++)box(x,height-.827-i*3.2,-.02,w,.144,.654,i%3?bright:main,false);
      if(f>1)box(x,height-1.04-(f-1)*3.2,-.07,.218,.427+(f-1)*3.2,.699,bright,false);
    }
    if(!primary||(!step&&h<16))return;
    const t=height-.54;
    box(.05,t,-.073,L-.103,.335,.582,bright,false);
    if(step)for(const a of [.123,.734])box(L*a,height+.006,-1.13,L*.121,.379,.82,leaves);
  };
  run(edge,true);
  if(office||h>30||old&&h>11)run((edge+Math.round(n*.5))%n,false);
}
