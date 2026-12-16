// 万石山雾林。桫椤、板根、鸟巢蕨和垂挂的小花篮共用两档静态几何。
const {PI,cos,sin,abs}=Math;
const bark=['#684d3c','#6f563a','#594c34','#5f503a'];
const crown=['#205942','#287449','#54943b','#88b444','#467835'];
function fronds(f,x,y,z,r,s,fern=false,n=10){
  for(let i=0;i<n;i++){
    const a=s+i*2.4,u=sin(a),v=cos(a),L=r*(.714+.23*cos(i)+.2*i/n),w=(fern?.108:.167)*L;
    const h=(fern?.85:.49)+.32*sin(i*.33),down=fern?1-.51*i/n:.84-.62*i/n;
    const c=fern?['#47a04d','#68ae35','#266742','#81bd3a','#388947'][i%5]:crown[(i+1)%5];
    const p=(t,d=0)=>[x+L*u*t+d*v*w,y+L*(h*t-down*t*t+.094*abs(d)),z+L*v*t-d*u*w];
    const steps=fern?8:5;
    for(let j=0;j<steps;j++){
      const t=j/steps,b=(j+1)/steps,l=sin(PI*t)**.67,m=sin(PI*b)**.67;
      if(fern){
        f.face([p(t,-.091),p(t,.091),p(b,.057),p(b,-.057)],'#8bb04e',.18);
        if(j===0)continue;
        for(const d of [-1,1])f.face([p(t),p(t+.063),p(b+.08*m,m*d*.84),p(b+.013,l*d)],c,.21);
      }else{
        for(const d of [-1,1]){
          const edge=p(b,m*d);edge[1]-=.016*r;
          const q=[p(t),p(b)];
          if(j+1<steps)q.push(edge);
          if(j)q.push(p(t,l*d));
          f.face(q,d===-1?c:crown[(i+2)%5],.19);
        }
      }
    }
  }
}
export function treeFern(k,x,y,z,h,s=1){
  const {q,fine,stop}=k,r=h*.061;
  q.pole(x,y+h*.5,z,r,h,'#6e4532',.18,9,r*.696);
  for(let i=0;i<13;i++){
    q.pole(x,y+h*(1-.025*i),z,r*.77,.036*h,i%2?'#8d643e':'#996942',.18,7,r*(1.12+i*.008));
  }
  stop(x,z,r*1.56,r*1.56,y-.54,y+h);
  fronds(q,x,y+h,z,h*.963,s,true,13);
  fronds(fine,x,y+h,z,h*.528,s+2.07,true,8);
  for(let i=0;i<3;i++){
    let prev=[x,y+h,z];
    for(let j=1;j<13;j++){
      const a=-PI/2+j*.536,t=.204-.012*j;
      const p=[x+.167*i+cos(a)*t,y+h+.436+.176*i+sin(a)*t,z+.14*i];
      fine.beam(prev,p,.041,'#a2bb38',.21);prev=p;
    }
  }
}
function layers(k,x,y,z,h,s,dense){
  const {q,fine,stop}=k,r=h*.029,top=y+h;
  const sk=bark[s%4];
  q.pole(x,y+.342*h,z,r,.721*h,sk,.13,8,r*.71);
  stop(x,z,r*2,r*2,y-.86,top);
  for(let i=0;i<(dense?7:4);i++){
    const t=i*2.39+s*1.93,C=cos(t),S=sin(t),u=x+C*1.98,z1=z+S*1.98;
    q.face([[x,y+2.18,z],[x+r*S,y-.12,z-r*C],[u,y-.33,z1],[u-.49*C,y+.326,z1-.49*S]],bark[(i+s)%4],.13);
    q.face([[x,y+2.18,z],[x-r*S,y-.12,z+r*C],[u,y-.33,z1],[u-.49*C,y+.326,z1-.49*S]],sk,.13);
    const m=[x+C*.52,y+h*(.534-.13*sin(t)),z+S*.52],end=[x+C*h*.158,top-h*.19+.64*sin(t),z+S*h*.158];
    q.beam([x,y+h*.435,z],m,r*1.045,sk,.12);
    q.beam(m,end,r*.68,sk,.12);
    q.orb(end[0],end[1]+.55,end[2],h*.236,h*.17,h*.197,crown[(i+s)%4],.087,0,t);
    q.orb(end[0]+.92*C,end[1]+1.46,end[2]+1.3*S,h*.208,h*.135,h*.16,crown[(i+s+2)%5],.12,0,t);
    if(dense&&i%2){
      fronds(fine,m[0],m[1],m[2],1.58,s+t);
      let prev=end;
      for(let j=0;j<8;j++){
        const p=[end[0]+.23*cos(j*.81),end[1]-(j+1)*.551,end[2]+.18*sin(j*1.03)];
        fine.beam(prev,p,.038,'#50753d',.16);
        const v=j%2?.216:-.214;
        fine.orb(p[0]+v*.5,p[1]-.09,p[2],.078,.201,.063,j%2?'#358c45':'#699535',.206,0,.15,0,v*4);
        prev=p;
      }
    }
  }
}
function epiphytes(k){
  const {q,fine}=k;
  // 沿跨过池边的树枝错落悬挂苔球、鸟巢蕨与松萝。
  const p=[-4.27,112.14,-5.47],v=[2.63,111.68,-4.94],r=[6.68,112.15,-2.01];
  q.beam(p,v,.294,bark[0],.16);q.beam(v,r,.196,bark[2],.13);
  for(let i=0;i<11;i++){
    const t=(i+.46)/11,x=p[0]+t*(v[0]-p[0]),z=p[2]+t*(v[2]-p[2]),y=p[1]+t*(v[1]-p[1]),h=y-1.43-.72*cos(i*5.7);
    if(i%2){
      fine.orb(x,h,z,.283,.237,.273,'#b06130',.2,1);
      fine.pole(x,h+.08,z,.296,.071,'#924b21',.21);
      for(let j=0;j<3;j++){
        const a=j*PI*2/3;
        fine.beam([x,h+1.04,z],[x+.271*cos(a),h+.07,z+.271*sin(a)],.021,'#804d2b',.21);
      }
      fine.beam([x,y,z],[x,h+.95,z],.026,'#59452d',.12);
      fronds(fine,x,h+.14,z,.85,i);
    }else for(let j=0;j<7;j++){
      const dx=sin(1.3*j)*.187,dz=cos(j*1.5)*.136;
      let prev=[x+dx,y,z+dz];
      for(let a=0;a<7;a++){
        const pt=[x+dx+.054*sin(j+2*a),y-(a+1)*(.385+.106*cos(j+i)),z+dz+.062*cos(a)];
        fine.beam(prev,pt,.027,j%2?'#98b590':'#b1c897',.145);
        prev=pt;
      }
    }
  }
}
export function grove(k,pond){
  const {land,q,fine}=k;
  const stones=[[-6,-2.15,1.5],[-3.67,-5.27,1.84],[-5.38,6.31,1.95],[.4,7.3,1.08],[2.67,7.82,1.61],[6.78,5.73,1.36],[5.33,-5.63,1.08],[-10.81,6.43,1.35],[-8.4,11.31,2.19],[10.07,7.26,.82],[14.74,5.3,1.51],[-6.4,-10.77,1.46]];
  stones.forEach(([x,z,r],i)=>{
    const y=land(x,z),R=r*(1.42+.37*sin(i)),b=Math.max(y+.12,pond-r*.42);
    q.orb(x,b,z,R,r,r*1.36,i%3?'#8d927d':'#aaa48e',.164,1,i*1.43,.26,.072);
    q.orb(x,b+r*.6,z,R*.9,r*.48,r*1.04,i%3?'#506d3a':'#699443',.125,0,i*1.43);
    k.stop(x,z,2.09*r,1.78*r,y-1,b+r);
    fronds(fine,x+.13,b+r*.924,z+.04,r*1.12,i*1.4);
  });
  const grove=[[-11.31,-3.2,13],[-4.27,-5.47,13.69],[6.68,-5.4,12.19],[8.64,6.1,10.69],[-6.71,8.34,12.51],[-1.52,10.41,11.86],
    [-17,9,11.3],[-13,15.31,10.18],[-4.15,16.63,12.6],[4.28,13.68,12.79],[6.6,20,14],[16.17,12.68,11],[18,1.6,13],[21.07,-6,12.67],[20.4,-12,12.9],[9.54,-11.97,12.9],[4,-15,15.2],[-.83,-13,10],[-7,-14,13],[-12.34,-12.6,11],[-23,-11.11,10],[-22.65,-3.6,13.7],[-10.03,21.24,15.26],[.04,23.2,11.36],[-18.14,16.96,14.2]];
  grove.forEach(([x,z,h],i)=>layers(k,x,land(x,z)-.14,z,h,i,i<6||i===16));
  epiphytes(k);
  // 前后错开林缘，截住透过林下直达远方的空隙。
  for(let i=0;i<46;i++){
    const t=2*PI*i/46,X=19.64*cos(t)+2.37*sin(4*t),Z=17.7*sin(t)+2.4*cos(5*t),Y=land(X,Z);
    if(abs(.38-.272*X-Z)<2.29||(X>6&&X<18&&Z>-20.7)||abs(X+17)<2)continue;
    for(let j=0;j<5;j++)q.orb(X+1.37*cos(j*2.4),Y+1+j*.72,Z+1.28*sin(j*2.4),2.86-j*.227,2.28-j*.112,2.64-j*.37,crown[(j+(i%2))%5],.147,0,i+.4*j);
    if(i%2)fronds(q,X,Y+2.95,Z,3.74,t,false,8);
  }
  for(const [x,z,h] of [[-10.89,-.476,3.49],[14.18,1.37,3.126],[-2.14,6.19,3.17],[3.4,-5.63,3.25],[11.36,-9.86,4.62],[-16.3,8.27,4.04],[-14,-6,4.3]]){
    treeFern(k,x,land(x,z)-.21,z,h,x);
  }
  for(let i=0;i<grove.length;i++){
    const [x,z]=grove[i];
    for(let j=0;j<7;j++){
      const a=j*2.43+i,r=1.45+.227*j,X=x+r*cos(a),Z=z+r*sin(a),Y=land(X,Z);
      if(Math.abs(.38-.272*X-Z)<2.36||((X/6.73)**2+(Z/5.92)**2<1)||
        (Math.abs(X)<11&&Z<-6.2&&Z>-11.1)||(X>7&&X<17.86&&Z>-14.21))continue;
      q.orb(X,Y+.27,Z,1.427,.87+.27*sin(a),1.036,crown[(i+j)%4],.1,0,a);
      if(j%2)fronds(fine,X,Y+.62,Z,1.82+.69*cos(a),a,false,8);
      if(j===3||j===6)for(let n=0;n<8;n++){
        const u=X+.43*sin(n*2.4),v=Z+.57*cos(n*2.4);
        fine.orb(u,Y+1.039+.13*sin(n),v,.11,.212,.068,n%2?'#fc6632':'#ffc947',.34,0,n,.4);
      }
    }
  }
}
