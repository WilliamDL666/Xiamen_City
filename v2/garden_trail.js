// 低坡上的连续路带。沿一条主轴逐段插值中心线，再横切出三列石板。
// 步行高度复用可见三角面，避免靠近路肩时脚陷进坡里。
import {terrace} from './hillside.js?v=1012';
export function winding(k,route,width,{swap=false,colors=['#cca475','#d3ae82','#c39d73','#ebcba1'],design=null,edge=.086}={}){
  const W=width/2;
  const X=route.map(p=>p[0]),V=[-W,-W+.144,-W/3,W/3,W-.144,W];
  const center=x=>{
    let i=1;while(i<X.length-1&&x>X[i])i++;
    return route[i-1][1]+(route[i][1]-route[i-1][1])*(x-X[i-1])/(X[i]-X[i-1]);
  };
  const loc=(x,d)=>swap?[d+center(x),x]:[x,d+center(x)];
  const at=(x,d)=>k.land(...loc(x,d));
  const t=terrace(X,V,at,design?(x,d)=>design(x,d,at(x,d)):at,.109);
  function high(u,v){
    const x=swap?v:u;
    if(x<X[0]||x>X[X.length-1])return null;
    return t.height(x,(swap?u:v)-center(x));
  }
  k.floors.push(high);
  const point=([x,y,d])=>{
    const [u,v]=loc(x,d);
    return [u,y,v];
  };
  t.faces((points,i,j)=>{
    const a=points.map(point),side=j===0||j===4;
    k.q.face(a,side?colors[3]:colors[(j+i*5)%3],.18);
    if(side){
      const [a0,b0]=j?[a[1],a[2]]:[a[0],a[3]];
      const down=p=>[p[0],p[1]-1.34,p[2]];
      k.q.face([a0,b0,down(b0),down(a0)],colors[2],.1);
      if(edge)k.q.beam(a0,b0,edge,colors[3],.16);
    }
  });
  return {high,center,loc};
}
