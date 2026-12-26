import {offset,outline,gates,tracks} from './school.js?v=1012';

// 所有朝向用同一局部坐标系，实体、房门、碰撞和初中部的斜跑道都随之旋转。
export function frame(host,x,z,a){
  const at=(u,v)=>offset(x,z,a,u,v),c=Math.cos(a),s=Math.sin(a);
  const p=(f,u,y,v,...args)=>{const [i,j]=at(u,v);f(i,y,j,...args);};
  return {...host,at,
    toLocal:(X,Z)=>offset(0,0,-a,X-host.s.X-x,Z-host.s.Z-z),
    box:(u,y,v,w,h,d,col,r=0)=>p(host.box,u,y,v,w,h,d,col,a+r),
    sign:(u,y,v,w,h,msg,bg,fg,r=0,sub)=>p(host.sign,u,y,v,w,h,msg,bg,fg,a+r,sub),
    tube:(...args)=>p(host.tube,...args),oval:(...args)=>p(host.oval,...args),
    plant:(...args)=>p(host.plant,...args),
    bench:(u,y,v,w,r=0,col)=>p(host.bench,u,y,v,w,r+a,col),
    lamp:(u,v,h)=>host.lamp(...at(u,v),h),
    act:(u,v,...args)=>host.act(...at(u,v),...args),
    person:(u,v,i,r=0,...args)=>host.person(...at(u,v),i,r+a,...args),
    stop:(u,v,w,d,h=3)=>host.s.obs.push([...at(u,v),w*.5+.18,d*.5+.18,0,h,c,s])
  };
}
const ivory='#f5e2ba',red='#a9533d',blue='#245463',white='#fff6df';
export const courts=[[-273,164,-.35],[-119,176,-.35],[126,94,.69],[245,-179,.9]];
const road='#ddc5aa',path='#e4d2b8';
export function yard(q){
  const {THREE:T}=q.ctx;
  const ring=outline.map(([x,z])=>new T.Vector2(x,z));
  const vert=i=>[outline[i][0],0,outline[i][1]];
  for(const [i,j,k] of T.ShapeUtils.triangulateShape(ring,[]))q.panel([vert(i),vert(j),vert(k),vert(k)],'#91b572');
  for(let i=0;i<outline.length;i++){
    const [x,z]=outline[i],[u,v]=outline[(i+1)%outline.length],L=Math.hypot(u-x,v-z);
    const a=Math.atan2(z-v,u-x),w=frame(q,x,z,a),g=gates.find(g=>g.i===i);
    const piece=(start,end)=>{
      const l=end-start,h=start+l/2,n=Math.ceil(l/4.7);
      w.box(h,-.31,0,l,.92,.57,red);w.box(h,.61,0,l,.13,.66,ivory);
      for(let j=0;j<=n;j++)w.box(start+j*l/n,-.15,0,.49,2.44,.51,ivory);
      for(const H of [.77,1.98])w.box(h,H,0,l,.09,.1,blue);
      for(let j=start+.4;j<end;j+=.45)w.box(j,.74,0,.038,1.27,.05,blue);
      w.stop(h,0,l,.6);
      for(let j=start+5;j<end-4;j+=12.7){
        const [X,Z]=w.at(j,-4.7);
        if(!nearSports(X,Z,3)&&q.s.contains(q.s.X+X,q.s.Z+Z))q.tree(X,Z,6+1.9*Math.sin(j)**2,j%7<1);
      }
    };
    if(g){piece(0,L*g.f-11);piece(L*g.f+11,L);}else piece(0,L);
  }
  q.s.paths=[];
  function route(w,points,col=path,roof=false){
    q.s.paths.push({w,points,roof});
    points.forEach(([x,z],i)=>{
      const h=roof?.037:w>6?.019:.011;
      q.tube(x,h-.01,z,w*.499,.011,col,12);
      if(!i)return;
      const [u,v]=points[i-1],a=Math.atan2(v-z,x-u),L=Math.hypot(x-u,z-v);
      const seg=frame(q,u,v,a);
      seg.box(L/2,h-.01,0,L,.011,w,col);
      if(roof){
        for(let j=0;j<5;j++)seg.box(L/2,3.67+j*.15,0,L+.24,.17,w+.38-j*.92,j%2?'#914332':'#be6546');
        for(const k of [-1,1]){
          seg.box(L/2,3.34,k*2,L,.35,.37,ivory);
          const count=Math.ceil(L/6.9);
          for(let j=0;j<=count;j++){
            const u=j*L/count;
            seg.box(u,0,k*2,.36,3.35,.36,red);seg.stop(u,k*2,.37,.37);
            if(k>0&&j<count)seg.tube(u+.5*L/count,3.14,0,.23,.54,'#ffdf93',8);
          }
        }
      }
    });
  }
  route(8.2,[[-166,-15],[-154,15],[-133,31],[-95,34],[-64,29],[-21,29],[4,18],[5,-10],[41,-17],[53,-30],[74,-47],[78,-98],[102,-163]],road);
  route(7.8,[[-133,31],[-127,64],[-108,85],[-81,99],[-42,105],[4,95],[33,79],[52,56],[90,48],[117,63],[150,70],[182,60],[211,30],[222,-6],[219,-49],[221,-90],[191,-119],[150,-126],[89,-127]],road);
  route(6.5,[[-127,64],[-166,77],[-214,75],[-238,89],[-244,128],[-236,144]]);
  route(5.5,[[-171,76],[-180,109],[-188,135],[-194,147]]);
  route(6,[[-108,85],[-117,111],[-131,135],[-140,155]]);
  route(6,[[21,162],[29,134],[30,108],[33,79],[13,62],[-2,56],[-5,31]]);
  route(6,[[53,-30],[69,-12],[83,14],[90,48]]);
  route(5,[[102,-160],[125,-165],[164,-164],[189,-157],[207,-145],[228,-134],[244,-115]]);
  route(5,[[-107,85],[-81,78],[-34,80],[-4,94]]);
  route(6,[[149,70],[154,50]]);
  // 教学组团之间的雨廊以转角衔接，首层保持开放。
  for(const chain of [
    [[-267,80],[-246,61],[-173,61],[-146,82],[-146,104]],
    [[-122,-2],[-131,15],[-109,24],[-78,20]],
    [[-94,140],[-105,119],[-85,84],[-82,63]],
    [[-12,59],[12,46],[71,43],[81,22]],
    [[43,108],[13,108],[-25,128],[-29,140]],
    [[90,-76],[70,-67],[70,-41],[51,-24],[47,8]],
    [[208,-181],[236,-152],[253,-136],[261,-105]]
  ])route(4.6,chain,'#c99978',true);
  return route;
}

export function nearSports(x,z,extra){
  return tracks.some(t=>{
    const [u,v]=offset(0,0,-t.a,x-t.x,z-t.z);
    return Math.hypot(Math.max(0,Math.abs(u)-t.half),v)<t.r+t.lanes*1.15+extra;
  })||courts.some(([u,v])=>Math.hypot(x-u,z-v)<16+extra);
}

export function entrances(q,guide,route){
  for(const [i,g] of gates.entries()){
    const w=frame(q,g.x,g.z,g.a),{box:b,sign,stop,act}=w;
    route(14,[w.at(0,-2),w.at(0,13),w.at(0,23)]);
    for(const side of [-1,1]){
      const x=side*5.9;
      b(x,-.17,0,1.41,6.6,1.9,red);b(x,.1,0,1.87,.55,2,ivory);b(x,4,0,1.92,.48,2,ivory);
      stop(x,0,1.41,1.9);
      b(side*8.84,0,.65,4.84,3.26,4.61,'#bc7251');stop(side*8.84,.65,4.84,4.61);
      for(const d of [-1,1]){
        b(side*8.84,1,.65+d*2.32,3.9,1.6,.09,'#73a5ac');
        for(const k of [-1,0,1])b(side*8.84+k,1,.65+d*2.37,.08,1.6,.09,ivory);
      }
      b(side*8.84,3.26,.65,5.46,.31,5.29,ivory);
      for(let k=0;k<4;k++)b(side*8.84,3.57+k*.26,.65,5.53-k*.82,.27,5.21-k*.97,k%2?red:'#753826');
      for(let j=0;j<4;j++){
        const X=side*(2.72+j*.61);
        w.tube(X,.08,.08,.08,1.05,blue,6);w.tube(X,.93,.08,.094,.08,ivory,6);
      }
      w.lamp(side*4.8,8);w.person(side*3.1,6,i*3+2,-side*.75);
    }
    b(0,4.47,0,13.73,1.76,2.05,'#9b392b');
    for(let j=0;j<6;j++)b(0,6.23+.21*j,0,15.41-.68*j,.22,4.35-.64*j,j%2?red:'#843824');
    sign(0,4.5,-1.05,13.4,1.7,'福建省厦门第一中学','#983b30','#ffe6a2',Math.PI);
    sign(0,4.5,1.05,13.4,1.7,'厦门一中　·　'+g.title,'#983b30','#ffe6a2');
    b(-6.6,0,12,5.7,2.42,.31,blue);stop(-6.6,12,5.7,.31);
    sign(-6.6,.71,11.82,5.42,1.58,g.title+'  ·  校园导览',blue,white,Math.PI,'教学区　　餐厅　　运动场');
    act(-5.4,10,g.title+' · 校园导览',guide,4.5);
    for(let j=0;j<=6;j++)b(0,.043,1+j*1.15,10,.009,.041,ivory);
  }
}

export function sports(q){
  for(const [x,z,a] of courts){
    const {box:b,person,stop}=frame(q,x,z,a);
    b(0,.039,0,25,.026,14,'#408884');
    for(const s of [-1,1]){
      b(s*11,.065,0,.1,.013,12,white);b(0,.065,s*6,22,.013,.1,white);
      b(s*9,.068,0,4,.013,5,'#c76949');b(s*11.75,0,0,.21,3.52,.23,blue);
      b(s*11.21,2.78,0,.12,1.21,2,white);stop(s*11.75,0,.21,.23);
      for(let j=0;j<11;j++)b(s*10.81+.33*Math.sin(j*.571),2.9,.33*Math.cos(j*.571),.24,.074,.06,'#ef4d1e',-j*.571);
      person(s*7,s*2,s>0?13:6,s);
    }
    b(0,.07,0,.1,.017,12,white);
  }
  let race=0,start=0;
  q.s.onExit=()=>{race=0;};
  for(const [i,{x,z,a,half:l,r,lanes}] of tracks.entries()){
    const {box:b,tube:t,person,stop,at}=frame(q,x,z,a),R=r+lanes*1.15;
    for(const [radius,col,h] of [[R,'#c35d46',.029],[r,'#559f64',.048]]){
      b(0,h,0,2*l,.017,radius*2,col);
      for(const s of [-1,1])t(s*l,h,0,radius,.016,col,60);
    }
    for(let j=0;j<=lanes;j++)for(const s of [-1,1]){
      const radius=r+j*1.15;
      b(0,.066,radius*s,l*2,.014,.099,white);
      for(let k=0;k<40;k++){
        const theta=(k+.5)*Math.PI/40;
        b(s*(l+Math.sin(theta)*radius),.066,Math.cos(theta)*radius,radius*.079,.014,.099,white,s*theta);
      }
    }
    const W=i?37:52,D=i?21:32;
    for(let j=-5;j<=5;j++)b(j*2*W/11,.072,0,2*W/11,.014,2*D,j%2?'#569e60':'#439565');
    for(const s of [-1,1]){
      b(0,.086,D*s,W*2,.014,.18,white);b(W*s,.086,0,.18,.014,D*2,white);
      b((W-12)*s,.086,0,.16,.014,D,white);
      for(const d of [-1,1]){
        b((W-6)*s,.086,D*d/2,12,.014,.15,white);
        t(W*s,0,d*3.7,.1,2.53,white);
      }
      b(s*W,2.47,0,.16,.15,7.53,white);
      for(let k=-11;k<=11;k++)b(s*(W+.41),0,k*.33,.026,2.5,.033,white);
      for(let k=0;k<8;k++)b(s*(W+.41),k*.31,0,.037,.033,7.46,white);
      for(let j=0;j<6;j++)person((j-3)*7,s*(3+j*1.94),s>0?3:9,s*1.46);
    }
    b(0,.086,0,.14,.014,D*2,white);
    for(let j=0;j<36;j++)b(Math.sin(j*.17453)*7,.086,Math.cos(j*.17453)*7,1.25,.014,.16,white,j*.17453);
    const h=i?-1:1,L=i?46:72;
    for(let j=0;j<6;j++){
      const v=h*(R+2+j*.83);
      b(0,0,v,L,1+j*.41,.88,j%2?blue:'#b28a64');
      for(let k=0;k<L-1;k++)b(k-L*.5+1,1+j*.41,v,.87,.22,.63,(Math.floor(k/8)+j)%2?'#ef9f6e':'#d26746');
    }
    stop(0,h*(R+4),L,5.4);
    for(let k=-L/2;k<=L/2;k+=9){
      b(k,0,h*(R+6),.26,7.53,.29,blue);
      if(k+2<L/2)person(k+2,h*(R+4.5),5,Math.PI,true,2.47);
    }
    for(let j=0;j<6;j++)b(0,7.2+j*.114,h*(R+j*1.32),L+1,.18,1.36,j%2?blue:ivory);
    if(i)continue;
    const m=(R+r)/2,points=[[0,m],[l+m,0],[0,-m],[-l-m,0]];
    points.forEach(([u,v],j)=>{
      for(const side of [-1,1])t(u+(j%2?side*4:0),0,v+(j%2?0:side*4),.14,.7,'#fed264');
    });
    q.act(...at(...points[0]),'开始校园跑',()=>{race=1;start=0;q.ctx.toast('校园跑','先沿东侧直道向北跑');},4);
    const checks=points.map(([u,v])=>at(u,v));
    q.tick(dt=>{
      if(!race)return;
      start+=dt;const p=q.ctx.__P,[u,v]=checks[race%4];
      if(Math.hypot(p.x-q.s.X-u,p.z-q.s.Z-v)>7)return;
      if(race++===4){
        race=0;q.save('wy_record',Math.min(start,q.state.wy_record||Infinity));
        q.ctx.toast('完成一圈　'+start.toFixed(1)+' 秒','最佳　'+q.state.wy_record.toFixed(1)+' 秒');
      }else q.ctx.toast('通过第 '+(race-1)+' 个计时点','沿跑道继续');
    });
  }
}
