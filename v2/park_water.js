import {parkLand,chute} from './park_rides.js?v=897';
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
    if(i===0||i===6){
      for(let j=-3;j<=3;j++){
        const u=x+j*3.74;
        if(j)for(let f=0;f<28;f++){
          const [h,a]=chute(i,f/28),[H,A]=chute(i,(f+1)/28);
          q.panel([[u-1.85,h,z+a],[u+1.85,h,z+a],[u+1.85,H,z+A],[u-1.85,H,z+A]],colors[(j+3)%6]);
          for(const sd of [-1,1])beam(u+sd*1.75,h+.34,z+a,u+sd*1.75,H+.34,z+A,.21,'#fff1cc',5);
        }
        t(u,.1,z-12,.22,14.81,'#376286');
        o(u,15.65,z-12,1.66,1.43,1.33,colors[(j+3)%6]);
      }
      b(x,14,z-14,27,.85,4,'#1b6284');
    }
    if(i===7||i===8||i===3){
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
    // 水面浪花跟着载具走。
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
