// 游园入口、小品和环湖坐凳。依附现有校准后的门楼和湖面，避免再做一次坐标偏移。
// https://news.xmnn.cn/xmxw/202606/t20260604_432404.html
// https://www.xiamenbg.cn/Home/yqdl1
import {fitout} from './arcade_kit.js?v=1012';
import {makeFolk} from './toyfolk.js?v=1012';

const {sin,cos,PI}=Math;
const stone='#c8b49e',jade='#23605a',ink='#244448',pale='#f5e8cb',gold='#d7a152',iron='#3c4c55';
const greens=['#246052','#42834d','#558d39','#86af50','#7d963e'];
const petals=['#e63869','#ff7659','#f3b8a4','#fdd267'];

export function gardenWalk(ctx,r,kind){
  if(new URLSearchParams(location.search).has('oldgardens'))return;
  const T=ctx.THREE;
  const kit=fitout(T,ctx.scene,'散步 · '+kind),{box,tube,beam,oval,sign,panel,turn,bench}=kit;
  const x0=r.x,z0=r.z,face=r.face,people=[],blocks=[];
  kit.root.position.set(x0,r.y,z0);kit.root.rotation.y=face;
  const at=(x,z)=>[x0+cos(face)*x+sin(face)*z,z0-sin(face)*x+cos(face)*z];
  const floor=(x,z)=>ctx.ground(...at(x,z))-r.y;
  const block=(x,z,d,y)=>blocks.push([...at(x,z),d,y+r.y]);
  function lamp(x,y,z,height=3.7){
    turn(x,y,z,[[.27,0,iron],[.25,.23,iron],[.17,.33,gold],[.1,.78,jade],[.066,height-.42,jade],[.22,height-.25,iron],[.245,height+.13,'#fff1ba'],[.35,height+.16,jade],[.07,height+.42,jade],[0,height+.56,gold]],8);
    for(let j=0;j<4;j++)tube(x+.204*sin(j*PI/2),y+height-.25,z+.204*cos(j*PI/2),.014,.44,iron,5);
    block(x,z,.19,y);
  }
  function bed(x,y,z,radius){
    turn(x,y-.32,z,[[radius*.9,0,stone],[radius,.61,stone],[radius+.04,.64,pale],[radius+.04,.74,pale],[radius*.84,.74,pale],[radius*.84,.66,ink],[0,.66,ink]],18);
    for(let j=0;j<22;j++){
      const u=cos(j*2.4)*radius*.67,v=sin(j*2.4)*radius*.67;
      oval(x+u,y+.52,z+v,radius*.25,.23,radius*.24,greens[j%4],6);
      if(j%3!==0)oval(x+u,y+.73,z+v,.112,.104,.112,petals[j%4],5);
    }
    block(x,z,radius+.06,y);
  }
  function ficus(x,y,z,s){
    const bark='#795439';
    turn(x,y,z,[[.76*s,0,'#463730'],[.4*s,s,bark],[.45*s,2.55*s,bark],[.26*s,4*s,bark]],9);
    for(let i=0;i<9;i++){
      const a=i*2.4,rx=s*cos(a),rz=s*sin(a),X=x+rx*2.46,Z=z+rz*2.46,Y=y+s*(4.5+.51*(i%3));
      beam(x,y+s*(1.8+.15*i),z,X,Y,Z,.166*s,bark);
      beam(x,y+1.22*s,z,x+.75*rx,y+.29*s,z+.75*rz,.09*s,bark);
      oval(X,Y+.36*s,Z,2.42*s,1.9*s,2.02*s,greens[i%4],9);
      oval(X+.61*rx,Y+1.35*s,Z+.54*rz,1.96*s,1.21*s,1.66*s,greens[(i+2)%4],8);
      for(let h=0;h<3;h++){
        const d=.72+h*.067;
        beam(x+d*2.46*rx,Y-.22*s,z+d*2.46*rz,x+d*2.46*rx,y+(1.3+.35*((i+h)%5))*s,z+d*2.46*rz,.017*s,bark,4);
      }
    }
    oval(x,y+6.91*s,z,3.25*s,1.46*s,3.03*s,greens[3],9);
  }
  function fan(x,y,z,s){
    for(let j=0;j<22;j++){
      const a=j*2.4,r=s*(.82+.5*cos(j)),h=s*(.6+.39*sin(j*4)),dx=cos(a)*r,dz=sin(a)*r;
      const point=(t,o,q)=>[x+t*dx+o*dz,y+h*q,z+t*dz-o*dx];
      panel([point(0,0,0),point(.54,.13,1),point(1,0,.78),point(.56,0,1.13)],greens[j%4]);
      panel([point(0,0,0),point(.54,-.13,1),point(1,0,.78),point(.56,0,1.13)],greens[(j+1)%4]);
    }
  }
  function placard(x,y,z,angle,title,sub){
    for(const d of [-1,1])tube(x+d*cos(angle)*.94,y,z-d*sin(angle)*.94,.067,1.87,iron,7);
    box(x,y+.82,z,2.28,1.09,.14,jade,angle);
    box(x,y+1.9,z,2.43,.07,.2,gold,angle);
    sign(x+.078*sin(angle),y+.88,z+.078*cos(angle),2.14,.86,title,jade,pale,angle,sub);
    block(x,z,.83,y);
  }
  function westEntry(){
    // 西门后的支路按 c/-1_-6 的步道拐向万石湖。把误套的通用住宅换成沿路的小展亭。
    const hx=-66.52,hz=-1488.85;
    if(ctx.city?.hideAt)ctx.city.hideAt(hx,hz,1.5);
    else (ctx.cityHide??=[]).push({x:hx,z:hz,r:1.5});
    const c=.834,s=Math.sqrt(1-c*c),wood='#734838',lime='#98ae63';
    const bark='#74513a';
    function fern(x,z,h){
      const y=floor(x,z);
      turn(x,y-.32,z,[[.34,0,bark],[.21,h,bark],[.31,h+.3,wood]],8);
      for(let k=0;k<13;k++){
        const a=k*2.4,dx=cos(a),dz=sin(a),l=1.72+.33*sin(3*k),b=y+h-.12+.1*(k%3);
        const pt=(u,v,w)=>[x+u*l*dx-v*dz,b+w+.27*u*(k%3),z+u*l*dz+v*dx];
        for(const d of [-1,1]){
          panel([pt(0,0,0),pt(.37,.22*d,.42),pt(.8,.15*d,.29),pt(.48,0,.58)],greens[(k+1)%4]);
          panel([pt(.48,0,.58),pt(.8,.15*d,.29),pt(1,0,-.04),pt(.8,0,.37)],greens[(k+2)%4]);
        }
      }
      block(x,z,.32,y);
    }
    const prev=ctx.noTree;
    ctx.noTree=(x,z,scale)=>{
      if(Math.abs(x-x0)<85&&Math.abs(z-z0)<65){
        const u=cos(face)*(x-x0)-sin(face)*(z-z0)-1.7,v=sin(face)*(x-x0)+cos(face)*(z-z0)+17.1;
        const t=u*c-v*s;
        if(t>=0&&t<=58&&Math.abs(u*s+v*c)<3.05)return true;
      }
      return !!prev?.(x,z,scale);
    };
    const foot=(t,u)=>[1.7+c*t+s*u,-17.1-s*t+c*u];
    // 展亭沿坡道转角退让，交错的瓦楞、木格通窗和低檐。
    const base=floor(10,-15)+.68,angle=Math.atan2(s,c)+PI;
    const kiosk=(u,y,v,w,h,d,col)=>{const [X,Z]=foot(5.85+u,6.93-v);box(X,base+y,Z,w,h,d,col,angle);};
    kiosk(0,-2,0,10.6,2,5.8,stone);kiosk(0,0,-.32,9.86,3.55,4.52,pale);
    for(let i=-4;i<=4;i++){
      kiosk(i*1.05,.69,1.97,.97,2.21,.12,'#417882');
      kiosk(i*1.05,2.31,2.07,.98,.064,.07,wood);
      kiosk(i*1.05,1.1,2.05,.063,1.25,.08,wood);
      kiosk(i*1.05,.61,2.14,1.05,.09,.48,wood);
    }
    for(const u of [-4.84,-2.64,0,2.64,4.84]){
      kiosk(u,.06,2.53,.18,3.44,.18,wood);kiosk(u,0,2.53,.32,.52,.32,stone);
      const [X,Z]=foot(5.85+u,4.61);block(X,Z,.97,base);
    }
    for(const d of [-1,1]){
      for(let k=-2;k<=2;k++){
        const x=d*4.96;
        kiosk(x,.73,k*.73-.3,.12,1.87,.67,'#498589');
        kiosk(x,1.91,k*.73-.3,.17,.07,.72,wood);
        kiosk(x,.62,k*.73-.3,.22,.12,.72,wood);
        kiosk(x,.64,k*.73-.66,.15,2.03,.059,wood);
      }
      for(const v of [-2.48,1.83])kiosk(4.98*d,0,v,.21,3.3,.19,wood);
    }
    kiosk(0,3.12,0,11.42,.24,6.73,wood);
    for(let j=0;j<8;j++){
      const w=11.67-.27*j,z=6.96-.74*j;
      kiosk(0,3.36+j*.109,0,w,.13,z,j%2?'#295851':'#397465');
    }
    kiosk(0,4.21,0,10.3,.16,.26,lime);
    const [tx,tz]=foot(5.85,3.54);
    sign(tx,2.68+base,tz,4.22,.68,'万石山  ·  植物小站',jade,pale,angle);
    for(const u of [-5,5]){const [X,Z]=foot(5.85+u,4.18);fan(X,base,Z,1.2);}
    // 先采样横坡最高点，再往回放坡，让踏步台面连续且不会被地形吃掉。
    const unit=.42,n=138,w=2.74,H=[];
    for(let i=0;i<=n;i++){
      let h=-Infinity;
      for(let j=-5;j<=5;j++)h=Math.max(h,floor(...foot(i*unit,w*j/5)));
      H.push(h+.14);
    }
    for(let i=n-1;i>=0;i--)H[i]=Math.max(H[i],H[i+1]-.17);
    // 第一个弯以前按细网格贴地，保留原有横穿步道。
    const entry=(d,u)=>{const t=d/17.1,k=t*t*t, x=1.7*t*t+(1-(1-s)*k)*u,z=-d+k*c*u;
      const ground=floor(x,z)+.132;
      return [x,ground+(H[0]-ground)*Math.max(0,(d-11)/6.1),z];};
    const entryPanels=[];
    for(let i=0;i<32;i++)for(let j=-5;j<5;j++){
      const a=i*17.1/32,b=(i+1)*17.1/32,u=j*.55,v=u+.55;
      const quad=[entry(a,u),entry(a,v),entry(b,v),entry(b,u)];
      entryPanels.push(quad);
      panel(quad,j===-5||j===4?stone:i%4?'#d9c8ad':'#cfc2a6');
    }
    const stair=(i,u,h=0)=>{const [x,z]=foot(i*unit,u);return [x,H[i]+h,z];};
    for(let i=0;i<n;i++){
      const high=H[i+1],low=H[i];
      for(const a of [-1,1]){
        const last=stair(i,a*w),next=stair(i+1,a*w);
        panel([last,next,stair(i+1,a*w,-5),stair(i,a*w,-5)],stone);
        if(i>=25&&i<110){
          if(i%5===0){
            tube(...last,.077,1.04,jade,7);
            tube(...stair(i,a*w,1.04),.1,.07,gold,8);
          }
          if(i%5===0)for(const h of [.48,1])beam(...stair(i,a*w,h),...stair(i+5,a*w,h),h===1?.047:.022,jade,6);
        }
      }
      const step=high-low>.088,x=step?high-low:0;
      const p=(j,u)=>stair(j,u,j===i?x:0);
      if(step)panel([stair(i,-w),stair(i,w),p(i,w),p(i,-w)],'#9a826b');
      for(const [a,b,col] of [[-w,-2.42,stone],[-2.42,2.42,i%3?'#e3d4b7':'#d8c8a9'],[2.42,w,stone]]){
        panel([p(i,a),p(i,b),p(i+1,b),p(i+1,a)],col);
      }
    }
    ctx.surfaces.push((x,z)=>{
      if(Math.abs(x-x0)>85||Math.abs(z-z0)>65)return null;
      const dx=x-x0,dz=z-z0,u=cos(face)*dx-sin(face)*dz-1.7,v=sin(face)*dx+cos(face)*dz+17.1;
      const t=(u*c-v*s)/unit;
      if(t<0&&Math.abs(u)<5&&v<17.2&&v>-2.4){
        const X=u+1.7,Z=v-17.1;
        for(const q of entryPanels){
          if(Z<Math.min(q[2][2],q[3][2])||Z>Math.max(q[0][2],q[1][2]))continue;
          const [ax,ay,az]=q[0];
          for(let j=1;j<=2;j++){
            const [bx,by,bz]=q[j],[cx,cy,cz]=q[j+1],det=(bx-ax)*(cz-az)-(cx-ax)*(bz-az);
            const l=((X-ax)*(cz-az)-(Z-az)*(cx-ax))/det;
            const m=((Z-az)*(bx-ax)-(X-ax)*(bz-az))/det;
            if(l>=-1e-5&&m>=-1e-5&&l+m<=1.00001)return r.y+ay+l*(by-ay)+m*(cy-ay);
          }
        }
      }
      if(t<0||t>=n||Math.abs(u*s+v*c)>w)return null;
      const i=Math.floor(t),dy=H[i+1]-H[i];
      return r.y+H[i]+dy*(dy>.088?1:t-i);
    });
    for(let k=0;k<11;k++){
      const a=k%2?1:-1,i=16+11*k;
      const [x,z]=foot(i*unit,a*4.7);
      if(a===-1||k>=3){fern(x,z,2.72+.12*(k%4));fan(x,floor(x,z),z,1.28);}
      if(k%3===1)lamp(...stair(i,a*2.46),2.88);
      if(k%3===0){const [X,y,Z]=stair(i,a*1.67);people.push({x:X,y,z:Z,ry:angle+.5,v:k});}
    }
    for(const [x,z] of [[-8,-5],[-5,-13],[7,-6],[-9,-18],[13,-10]]){
      bed(x,floor(x,z),z,1.22);fern(x,z,2.95);fan(x,floor(x,z)+.44,z,1.16);
    }
    for(const u of [-1,1])for(const t of [11,18,25,32,44]){
      const [x,z]=foot(t,u*(6.7+.9*sin(t)));
      if(t>13||u<0){fan(x,floor(x,z),z,2.1);if(t%2===0)ficus(x,floor(x,z)-.34,z,.8);}
    }
    for(const a of [-1,1])lamp(a*3.95,floor(a*3.95,-9),-9,3);
    placard(-3.73,floor(-3.73,-15),-15,.31,'万石湖   ↗','南洋杉草坪   /   雨林世界');
  }
  if(kind==='白鹭洲'){
    // 与原来的 36 米弧形栈桥、六层石阶同心，在石阶顶沿设置休憩点。
    for(const a of [2.59,2.97,3.38,3.76,4.17,4.56,4.95]){
      const x=54*cos(a),z=54*sin(a),ry=PI/2-a;
      bench(x,1.76,z,3.26,ry,'#b16b3e');block(x,z,.63,1.76);
      for(let i=0;i<3;i++)box(x+.32*cos(a),2.33+i*.123,z+.32*sin(a),3.14,.094,.073,'#b9754c',ry);
      for(const u of [-1,1])box(x+.32*cos(a)+u*1.23*sin(a),2.1,z+.32*sin(a)-u*1.23*cos(a),.065,.74,.077,iron,ry);
      lamp(54*cos(a+.062),1.75,54*sin(a+.062));
      bed(54*cos(a-.069),1.75,54*sin(a-.069),1.06);
      if(a>3)ficus(54*cos(a-.069),1.77,54*sin(a-.069),.78);
      people.push({x:50*cos(a),y:1.26,z:50*sin(a),ry:ry+PI,v:people.length});
    }
    for(let i=0;i<=30;i++){
      const a=-.95+1.67*i/30,b=a+1.67/30;
      for(const d of [33.8,38.2]){
        const p=(a,h)=>[cos(a)*d,.9+h,sin(a)*d];
        if(i===30)tube(...p(a,0),.062,1,iron,7);
        if(i!==30)for(const h of [.27,.54,.81])beam(...p(a,h),...p(b,h),.022,steelBlue,4);
      }
      if(i%5===2){lamp(37.86*cos(a),.9,37.86*sin(a),2.46);bed(34.65*cos(a),.91,34.65*sin(a),.59);}
      if(i%6===3)people.push({x:35.46*cos(a),z:35.46*sin(a),y:.9,ry:PI*1.5-a,v:i%5});
    }
    placard(37*cos(-.38),.91,37*sin(-.38),-.03,'白鹭女神','筼筜湖  ·  环湖步道');
    for(let j=0;j<38;j++){
      const a=PI*(.71+j*.021),d=13+sin(j*4)*3,x=d*cos(a),z=d*sin(a);
      oval(x,.055,z,.51,.08,.38,greens[j%3],8);
      if(j%3===0)oval(x,.18,z,.18,.22,.18,'#f5a9b0',7);
    }
  }else{
    const botan=kind==='植物园',step=10;
    if(botan)westEntry();
    // 入口外不挤占马路。游园路从门内沿地势铺开，蕨叶和榕树各用不同轮廓。
    if(!botan)for(let j=0;j<15;j++){
      const z=-j*3.2,atPath=(u,d)=>{
        const x=u+2.3*sin(-d/11);
        return [x,floor(x,d)+.081,d];
      };
      for(const [lo,hi,col] of [[-3.65,-3.15,stone],[-3.15,3.15,j%2?'#d7c5aa':'#d4c1a5'],[3.15,3.65,stone]]){
        panel([atPath(lo,z),atPath(hi,z),atPath(hi,z-3.21),atPath(lo,z-3.21)],col);
      }
    }
    for(const side of [-1,1]){
      if(!botan)for(let j=0;j<5;j++){
        const z=-7-step*j,x=side*(7.8+(j%2)*1.7)+2.3*sin(-z/11),y=floor(x,z);
        bed(x,y,z,1.48);
        ficus(x,y+.2,z,.79+j*.064);
        const X=x-side*2.35;
        if(j%2===0)lamp(X,floor(X,z-2.5),z-2.5);
        else bench(X,floor(X,z),z,2.4,PI/2);
        if(j%2===1||side===-1)people.push({x:X-side,y:floor(X-side,z),z,ry:1.3*j,v:j+1});
      }
      if(botan){
        const x=side*11;
        box(x,0,1.69,9.51,.68,.28,stone);
        box(x,1,1.76,5.73,2.84,.22,'#166261');
        for(let j=-2;j<=2;j++){
          box(x+j*1.08,1.18,1.89,.94,2.48,.12,'#69929d');
          box(x+j*1.08,1.35,1.96,.67,1.3,.05,pale);
        }
        box(x,3.85,2.38,7,.18,1.8,jade);
        sign(x,4.09,1.81,4.8,.8,side>0?'游客服务中心':'园区导览',jade,pale,0);
        for(let j=0;j<3;j++){
          const u=x+side*(j-1)*2.57;
          bed(u,0,4,1.18);fan(u,.44,4,1.45);
        }
        for(let k=0;k<6;k++)box(side*6.39,.12+k,1.77,.36,.9,.24,stone);
        for(let j=0;j<5;j++)box(side*(.95+j*.91),8.52,1.72,.27,.27,.28,jade);
      }else{
        const x=side*5.92;
        for(const X of [x,side*12.89]){
          for(let i=0;i<4;i++)box(X,i*.22,3.08,1.86-i*.13,.23,.46,stone);
          box(X,.88,3.085,1.17,5.78,.37,pale);
          for(let i=-2;i<=2;i++)box(X+i*.182,.96,3.28,.062,5.61,.064,'#c8b495');
          for(const y of [6.61,6.87,7.14])box(X,y,3.13,1.57,.14,.59,stone);
        }
        for(let j=0;j<12;j++)box(side*(.33+j*.52),12.1,3.27,.17,.23,.52,gold);
        for(let j=0;j<9;j++)box(side*(7.4+j*.59),8.98,3.14,.18,.27,.34,stone);
        for(const z of [-4.05,3.93]){
          const u=side*13.9;bed(u,floor(u,z),z,1.08);fan(u,floor(u,z)+.41,z,1.42);
        }
        lamp(side*16,floor(side*16,.18),.18,4.2);
      }
    }
    const dx=botan?4.8:5.5;
    placard(dx,floor(dx,-5.7),-5.7,-.25,botan?'万石湖  ·  雨林世界':'中山公园','游园导览  /  请沿步道游览');
  }
  const root=kit.flush(),mesh=root.children[0];
  ctx.onTod.push(t=>mesh.material.color.setRGB(1-.52*t.night,1-.51*t.night,1-.42*t.night));
  const near=new T.Group();root.add(near);makeFolk(T).crowd(near,people);
  (ctx.onFrame??=[]).push(()=>{
    const d=(ctx.camera.position.x-x0)**2+(ctx.camera.position.z-z0)**2;
    root.visible=d<520**2;near.visible=d<170**2;
  });
  (ctx.blockers??=[]).push((x,z,y)=>{
    if(Math.abs(x-x0)>65||Math.abs(z-z0)>65)return false;
    for(const [u,v,d,h] of blocks)if(Math.abs(y-h)<1.55&&(x-u)**2+(z-v)**2<d*d)return true;
    return false;
  });
}
const steelBlue='#6b8285';
