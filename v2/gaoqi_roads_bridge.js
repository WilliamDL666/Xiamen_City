// 五缘大桥。三跨提篮拱，主跨 208m，两端各 58m；拱肋沿 OSM 两幅桥面分别放样。
// 参考 https://www.china-qiao.com/ql19/xmql/xmql022.htm 及百度百科“五缘大桥”设计参数。
// 按游戏四车道压缩横向尺度，明暗沿用街道时间，不额外开点光源。
import {fitout} from './arcade_kit.js?v=1012';

export function basketArch(ctx,parent,frames){
  if(frames.length!==2)return;
  const group=new ctx.THREE.Group();
  group.name='五缘大桥 · 三跨提篮拱';parent.add(group);
  const steel=fitout(ctx.THREE,group,'拱座、吊杆、横撑');
  const glow=fitout(ctx.THREE,group,'五缘湾 · 拱肋灯线');
  const rail='#bad2df',rib='#f3efdf',blue='#497a9c',edge='#9cdeff',gold='#ffd48e';
  const ends=frames.map(c=>c.at(-1).d);
  // 第 2 幅车道方向相反。s 为距跨中的有符号米数，r 始终朝桥外。
  function point(i,s,r,y=0){
    const c=frames[i],d=ends[i]/2+(i?-1:1)*s;
    let lo=0,hi=c.length-1;
    while(hi-lo>1){
      const m=(lo+hi)>>1;
      if(c[m].d<d)lo=m;else hi=m;
    }
    const a=c[lo],b=c[hi],f=(d-a.d)/(b.d-a.d);
    const k=v=>a[v]+(b[v]-a[v])*f;
    return [k('x')+r*k('nx'),k('y')+y,k('z')+r*k('nz')];
  }
  // 两侧匝道接头确实有前后差。中央箱梁铺到同一横断面，保留防护栏。
  for(let j=0;j<160;j++){
    const p=(i,t,h)=>point(i,(t/160-.5)*ends[i],-3.82,h);
    for(const h of [-.078,-.57])steel.panel([p(0,j,h),p(0,j+1,h),p(1,j+1,h),p(1,j,h)],h<-.5?'#788e9d':'#87949e');
  }
  for(const i of [0,1]){
    const c=frames[i];
    for(let j=1;j<c.length;j++){
      const a=c[j-1],b=c[j],pt=(p,r,h)=>[p.x+r*p.nx,p.y+h,p.z+r*p.nz];
      steel.panel([pt(a,3.87,.033),pt(b,3.87,.033),pt(b,7.12,.033),pt(a,7.12,.033)],'#c8bcaa');
      steel.panel([pt(a,7.12,-.57),pt(b,7.12,-.57),pt(b,7.12,.04),pt(a,7.12,.04)],'#567592');
      steel.panel([pt(a,7.12,-.57),pt(b,7.12,-.57),pt(b,3.85,-.57),pt(a,3.85,-.57)],'#9aa6ad');
      steel.beam(...pt(a,7,1.1),...pt(b,7,1.1),.074,rail,5);
      steel.panel([pt(a,7,.09),pt(b,7,.09),pt(b,7,.49),pt(a,7,.49)],blue);
      glow.beam(...pt(a,7.14,-.12),...pt(b,7.14,-.12),.078,edge,4);
      steel.tube((a.x+7*a.nx+b.x+7*b.nx)*.5,.5*(a.y+b.y)+.02,(a.z+7*a.nz+b.z+7*b.nz)*.5,.046,1.08,blue,4);
      steel.tube(...pt(a,7,.02),.046,1.08,blue,4);
    }
    for(const s of [-162,-104,104,162]){
      const [x,y,z]=point(i,s,6.72);
      steel.tube(x,-1.5,z,2.25,y+2.88,blue,12);
      steel.tube(x,.13,z,3.23,1.05,'#bac5cb',12);
      steel.tube(x,y-.75,z,2.47,.6,rail,12);
      steel.beam(...point(i,s,-4.8,-1.2),...point(i,s,6.85,-1.2),1.15,rail,8);
    }
    // 站在车里可见曲臂路灯；光源本身合批，不随观察角度跳变。
    for(let s=-432;s<=432;s+=36){
      const a=point(i,s,4.16,.05),b=point(i,s,4.16,6.8),d=point(i,s,3.05,7.5),e=point(i,s,2.04,7.55);
      steel.beam(...a,...b,.083,blue,6);
      steel.beam(...b,...d,.084,rail,5);
      steel.beam(...d,...e,.146,blue,6);
      glow.beam(...point(i,s,3,7.39),...point(i,s,2.1,7.44),.097,gold,5);
    }
  }
  for(const [mid,span,rise,count] of [[-133,58,14.5,16],[0,208,52,48],[133,58,14.5,16]]){
    const width=mid===0?1.24:.81;
    function curve(i,j,dr=0,dh=0){
      const t=j/count,h=4*t*(1-t)*rise;
      return point(i,mid+(t-.5)*span,6.85-.142*h+dr,h+.57+dh);
    }
    for(let j=1;j<=count;j++){
      for(const i of [0,1]){
        // 相邻钢箱梁微量交叠，从车内仰望接缝不会漏出天空。
        steel.beam(...curve(i,j-1.018),...curve(i,j+.018),width,rib,8);
        glow.beam(...curve(i,j-1,width*.77,width*.67),...curve(i,j,width*.77,width*.67),.17,gold,5);
        glow.beam(...curve(i,j-1,-width*.77,-width*.66),...curve(i,j,-width*.77,-width*.66),.12,edge,5);
        if(j%2===1){
          const s=mid+(j/count-.5)*span;
          steel.beam(...point(i,s,6.89,.15),...curve(i,j),.115,'#9eb3c0',6);
          steel.beam(...point(i,s,6.89,.15),...point(i,s,6.89,1.05),.216,'#f5f7f6',6);
        }
      }
      if(j%4===0 && j<count){
        steel.beam(...curve(0,j),...curve(1,j),.44,rib,8);
        if(j>4)steel.beam(...curve((j>>2)%2,j-4),...curve(1-(j>>2)%2,j),.235,rail,6);
      }
    }
  }
  const skin=steel.flush().children[0].material;
  const light=glow.flush().children[0].material;
  const update=()=>{
    const n=ctx.U.uNight.value;
    skin.color.setRGB(1-n*.72,1-n*.63,1-n*.51);
    light.color.setScalar(.78+n*1.9);
  };
  update();(ctx.onFrame??=[]).push(update);
}
