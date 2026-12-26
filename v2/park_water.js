import {bay} from './park_avenue.js?v=1012';
import {refreshed} from './park_tide.js?v=1012';
import {parkLand,chute} from './park_rides.js?v=1012';
const lists=[
 ['彩虹滑道','slide'],['超级碗','slide'],['旋风迷洞','slide'],['飓风湾','surf'],
 ['天旋地转','slide'],['风驰极限','slide'],['比翼双飞','slide'],['水上梦工厂','surf'],
 ['萌熊乐园','surf'],['雨林漂流','raft'],['海岛漂流','raft'],['峡谷漂流','raft'],
 ['花海漂流','raft'],['星光漂流','raft']
];
export function waterPark(ctx){
  parkLand(ctx,2,lists,(q,d)=>{
    const {x,z,i,k}=d,{box:b,tube:t,oval:o,beam}=q;
    const colors=['#ef5b56','#ff9940','#f9c833','#49b87f','#18bce2','#6260c4'];
    if(i===0){
      for(let j=-3;j<=2;j++){
        const u=x+j*3.74;
        if(j)for(let f=0;f<28;f++){
          const [h,a]=chute(i,f/28),[H,A]=chute(i,(f+1)/28);
          q.panel([[u-1.85,h,z+a],[u+1.85,h,z+a],[u+1.85,H,z+A],[u-1.85,H,z+A]],colors[(j+3)%6]);
          for(const sd of [-1,1])beam(u+sd*1.75,h+.34,z+a,u+sd*1.75,H+.34,z+A,.21,'#fff1cc',5);
        }
        t(u,.1,z-15.7,.22,14.81,'#376286');
        o(u,15.65,z-15.7,1.66,1.43,1.33,colors[(j+3)%6]);
      }
      b(x,14,z-15.7,27,.85,4,'#1b6284');
    }
    bay(q,d);
    if(!refreshed&&(i===7||i===8||i===3)){
      for(const sd of [1,-1]){
        const a=x+sd*6;
        t(a,.22,z-4,1,6,'#f58e3b');
        t(a,5.96,z-4,2,.56,'#115ea8');
        q.turn(a,6.52,z-4,[[.9,0,colors[i%6]],[1.42,2.27,colors[i%6]],[1.47,2.43,'#fff8b7']],11);
        for(let j=0;j<7;j++){
          const f=j*Math.PI*.285;
          beam(a+1.41*Math.cos(f),8.86,z-4+1.42*Math.sin(f),a+3.4*Math.cos(f),.51,z-4+3.35*Math.sin(f),.11,'#a3eff9',6);
        }
      }
    }
    for(const sd of [1,-1]){
      const u=x+sd*15,v=z-15;
      q.turn(u,0,v,[[.39,0,'#b77648'],[.18,5,'#835a37',1,sd*.66]],8);
      for(let a=0;a<7;a++){
        const r=a*Math.PI/3.5;
        beam(u+sd*.66,5,v,u+sd*.66+Math.sin(r)*2.64,4.36,v+Math.cos(r)*2.64,.38,'#49ab61',5);
      }
    }
    if(k==='raft'){
      // 每一条主题支线从水面看都不同。所有支柱避开漂流带，只在净高 4 米以上横跨水面。
      for(let j=0;j<23;j++){
        const a=j*2*Math.PI/23,s=Math.sin(a),f=Math.cos(a),u=x+16.5*s,v=z+16.5*f;
        if(i===9){
          // 连成片的树冠与垂藤。
          if(j%2===0)q.tree(u,v,7+j%3);
          beam(u,5,v,x+7*s,5.55,z+7*f,.25,'#704532',6);
          for(let h=0;h<3;h++){
            const r=10+2*h;o(x+s*r,5.76,z+f*r,2.06,1.1,2.13,h%2?'#287553':'#72ac41',6);
            t(x+s*r,3.65-(j%3)*.34,z+f*r,.064,2.34+(j%3)*.34,'#81b540',5);
          }
        }else if(i===10){
          if(j%3)continue;
          t(u,0,v,.124,4,'#9f5428');q.turn(u,3.5,v,[[2.2,0,'#ffe88a'],[1.93,.52,'#ef7132'],[0,1.23,'#ffe890']],9);
          q.bench(u,.21,v,2.31,a);
        }else if(i===11){
          const h=5.8+2.9*Math.sin(2.34*j);
          q.turn(u,.04,v,[[2.79,0,'#794241'],[2.6,h*.48,'#a5593f'],[2.29,h*.53,'#e79a53'],[1.75,h*.91,'#9d4a36'],[0,h,'#613d38']],7);
          if(j%4===2)for(let k=0;k<6;k++)beam(u+k*.17,h*.84,v,x+13.72*s+k*.19,.17,z+13.72*f,.115,k%2?'#91f1f8':'#d6fcff',5);
        }else if(i===12){
          if(j%2)continue;
          for(let r=0;r<=16;r++){
            const phase=r*Math.PI/16,h=.41+4.74*Math.sin(phase),rad=11.82+4.31*Math.cos(phase);
            o(x+rad*s,h,z+rad*f,.69,.66,.67,['#f65191','#ffafce','#ffffff','#d95370'][(r+j)%4],6);
          }
        }else if(i===13){
          t(u,.04,v,.13,5.63,'#173795');
          beam(u,5.55,v,x+s*5.1,5.55,z+f*5.1,.1,'#263456');
          for(let k=0;k<4;k++){
            const r=9+1.77*k,h=4.5+.5*Math.sin(j+k);
            t(x+s*r,h,z+f*r,.03,5.53-h,'#214c88',5);o(x+s*r,h,z+f*r,.26,.34,.26,['#fff3a1','#89c8f3','#ffae97'][k%3],6);
          }
        }
      }
    }
    if(k==='surf'){
      const c=i===3?'#1488be':i===7?'#e77033':'#418769';
      b(x,.1,z-13,22,3.75,1.3,c);
      if(!refreshed)q.sign(x,1.74,z-12.31,10,1.87,d.name,c,'#fff8cc');
      for(const sd of [-1,1]){
        const u=x+sd*8.95;
        if(i===3){
          q.turn(u,.13,z-13,[[1,0,'#155881'],[1.21,3.48,'#ffffff'],[1.16,5.3,'#e7534f'],[1.09,6.75,'#ffffff'],[1.29,6.9,c],[.72,7.93,'#ffec98'],[0,8.95,'#b12727']],10);
        }else if(i===7){
          b(u,.45,z-7,1,7.4,1,c);b(u,7.85,z-7,4.6,.35,4.6,'#f8d067');
          q.turn(u,8.2,z-7,[[3.5,0,'#49aec8'],[0,3,c]],6);
          for(let j=0;j<12;j++)b(u,.41+j*.42,z+7-j*.98,2,.41,1.03,j%2?c:'#f1c34b');
        }else{
          o(u,3.48,z-7,2,1.87,1.67,'#ba7a48');
          for(const side of [-1,1]){
            o(u+side*1.59,4.72,z-7,.7,.7,.56,'#865036');
            o(u+side*.67,3.81,z-5.51,.21,.25,.2,'#332233');
          }
          o(u,3.1,z-5.41,.94,.56,.37,'#fff1c6');o(u,3.24,z-5.09,.33,.21,.12,'#46263b');
        }
      }
    }
    // 水面浪花跟着载具走。
    if(refreshed)return;
    const drops=[];
    for(let a=0;a<24;a++){
      const r=(a%2?1:-1)*(.66+(a%5)*.12);
      drops.push(r,(a%7)*.083+.16,-1-.174*(a%9));
    }
    const T=ctx.THREE,geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(drops,3));
    const spray=new T.Points(geo,new T.PointsMaterial({color:'#ecfeff',size:.124}));
    d.model.root.add(spray);q.tick((dt,t)=>{spray.position.z=-.22*Math.sin(t*28);});
  });
}
