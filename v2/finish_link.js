// 嘉禾路上空。所有长度由两端地面、间距与桥面高实算，避免斜坡上出现悬空接缝。
import {carve} from './finish_carve.js?v=1012';
import {printWall} from './finish_objects.js?v=1012';

const brass='#e9b466',sea='#17567e',rim='#98b2bc',cloud='#fff3dc',light='#ffefc1',cyan='#51c5cd',shell='#eddbc2',cherry='#bc4b58';
export function finishWalkway(root,P,L,yAt,yaw,tower){
  const m=L/2,h=m-tower,[cx,cz]=P(m,0),yd=yAt(m);
  if(h<1)return;
  return carve(root,'SM · 嘉禾路云廊',k=>{
    const {box:B,line,disk:D,sign:S}=k;
    const sides=[-1,1],zOf=x=>yAt(x+m)-yd;
    for(const t of sides){
      const z=t*2.424;
      // 玻璃以下的护栏，连续的双层窗台和踢脚。门口原有的标志保持原状。
      B(sea,0,.071,t*2.425,h*2,.13,.19);
      B(brass,0,.145,t*2.381,h*2,.021,.116);
      B(rim,0,.846,t*2.466,h*2,.042,.037);
      B('#a36035',0,.997,t*2.401,h*2,.043,.083);
      B('#fee6a4',0,.977,t*2.354,h*2,.014,.014,0,0,.36);
      for(const [u,w,c] of [[1.947,.113,sea],[1.837,.018,brass],[2.047,.029,cyan]]){
        B(c,0,.019,t*u,h*2,.012,w);
      }
      // 沿透光窗走向布置灯槽，中间保持完整的人行净宽。
      B(sea,0,2.917,t*2.325,h*2,.135,.315);
      B('#e0ba89',0,2.838,t*2.263,h*2,.039,.213);
      B(light,0,2.814,t*2.236,h*2,.014,.061,0,0,1.3);
      for(const i of [-1,1]) B(rim,0,2.954,t*1.4+i*.062,h*2,.053,.023);
      for(let j=0;j<=20;j++){
        const x=-h+.082+(2*h-.164)*j/20;
        B(sea,x,.493,z,.049,.723,.056);
        B(brass,x,.866,t*2.4,.052,.112,.061);
        B(rim,x,.787,t*2.429,.072,.045,.138);
        if(j%2)continue;
        B(rim,x,1.916,z,.093,1.861,.119);
        const arch=[[x,2.231,z],[x,2.427,t*2.382],[x,2.597,t*2.287],[x,2.73,t*2.12],[x,2.813,t*1.95],[x,2.864,t*1.77],[x,2.897,t*1.57],[x,2.928,0]];
        line(j%4?sea:'#347389',arch,.076,8);
        line(brass,arch.map(([a,b,c])=>[a-.056,b-.036,c-t*.029]),.013,6,.24);
        B(brass,x,2.118,z,.1,.038,.132);
        B(sea,x,2.17,z,.106,.06,.134);
      }
    }
    // 透空波浪顶和圆形筒灯。留开嘉禾路的视线。
    for(let i=0;i<5;i++){
      const x=h*(-.8+.4*i);
      for(const side of sides){
        const pts=[];
        for(let b=0;b<=20;b++){
          const a=(.4*h-.24)*b/20;
          pts.push([x+a-.2*h+.12,2.888-.061*Math.sin(Math.PI*b/20),side*(.47+.381*Math.cos(Math.PI*b/10))]);
        }
        line(i%2?cyan:brass,pts,.024,6,.29);
      }
      D(sea,x,2.87,0,.281,.093,24);
      D(brass,x,2.812,0,.214,.028,22);
      D(light,x,2.791,0,.167,.026,22,1.13);
      for(const sign of sides){
        const dir=sign===1;
        const u=x+sign*h*.08;
        // 地面小箭头朝向各自目的地，避开主要视线。
        const z=sign*1.47;
        B(dir?cherry:sea,u,.023,z,.753,.013,.079);
        for(const a of sides)B(dir?cherry:sea,u+sign*.289,.022,z+a*.121,.369,.013,.079,0,sign*a*.76);
      }
    }
    // 两座塔的展墙。画框与文字保持竖直，扶手、踢脚和导向线沿坡面变化。
    for(const s of sides){
      const a=s*h,b=s*m,theme=s>0?cherry:sea;
      for(const t of sides){
        const angle=t===1?Math.PI:0;
        const bend=(c,z,u,w,l=0)=>line(c,[[a,zOf(a)+u,z*t],[b,zOf(b)+u,z*t]],w,8,l);
        bend(theme,2.59,.173,.093);
        bend(brass,2.57,.294,.018);
        bend('#a16a41',2.449,.99,.042);
        bend(light,2.556,.898,.015,.63);
        bend(brass,1.925,.008,.023);
        bend(theme,1.973,.011,.031);
        for(let j=0;j<7;j++){
          const x=a+(b-a)*(j+.5)/7;
          line(rim,[[x,zOf(x)+.906,t*2.629],[x,zOf(x)+.906,t*2.45],[x,zOf(x)+.985,t*2.45]],.021);
        }
        const titles=s<0?['鼓浪屿','海沧湾','演武桥']:['筼筜湖','五缘湾','环岛路'];
        for(let i=0;i<3;i++){
          const x=a+(b-a)*(i+.5)/3,y=zOf(x);
          printWall(k,x,1.847+y,t*2.59,2.48,1.084,angle,i+(t>0?1:0)+(s>0?3:0),i===1?theme:brass);
          S(x,1.151+y,t*2.565,.79,.144,titles[t<0?i:2-i],'',theme,cloud,angle);
          for(const off of [-1.60,1.60]){
            B(shell,x+off,y+1.69,t*2.592,.116,2.46,.082);
            B(brass,x+off,y+1.69,t*2.54,.022,2.438,.026);
          }
        }
      }
    }
  },{x:cx,y:yd,z:cz,yaw,range:L+24});
}
