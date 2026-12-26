// 文园路校园直接落在主城地块上。楼群位置按道路、运动场与原有室内尺寸适配。
import {block,bindSchool,gates,tracks,offset} from './school.js?v=1012';
import {frame,yard,sports,entrances,nearSports} from './school_campus.js?v=1012';
import {exhibitRooms} from './school_exhibits.js?v=1012';
export function firstSchool(ctx){
  const special=exhibitRooms(ctx);
  const campus=ctx.grounds.site('wy','厦门一中 · 文园路',block.X,block.Z,327,248,q=>{
    const {box:b,oval:o,tree,lamp,bench,person,stop,menu}=q;
    const red='#a95744',ochre='#c38d6c',stone='#f2e4cc',roof='#694337',green='#1d645f',navy='#25465a';
    const destinations=[],route=yard(q),pi=Math.PI;
    campus.mapBuildings=[];campus.points=[];
    function building(X,Z,A,w,d,n,name,id,tint=red){
      const room=frame(q,X,Z,A),{box:b,stop,sign,at,person,lamp}=room;
      const x=0,z=0;
      const height=n*3.76,zf=z+d/2;
      // 入口层留出实心楼板下的可通行空间，专用场馆占双层。
      const exhibit=special[name],wide=exhibit?24.3:14.22,top=exhibit?7.52:3.76;
      b(x,top,z,w,height-top,d,tint);
      for(const a of [-1,1]){
        const u=x+a*(w+wide)/4;
        b(u,0,z,(w-wide)/2,top,d,tint);stop(u,z,(w-wide)/2,d);
        stop(x+a*(wide/2+1.64)/2,zf,(wide-3.28)/2,.2);
      }
      const deep=exhibit?d-.56:10.14;
      b(x,0,zf-(d+deep)/2,wide,top,d-deep,tint);stop(x,zf-(d+deep)/2,wide,d-deep);
      const [u,v]=at(0,zf),[px,pz]=at(0,zf+5.8);
      if(exhibit){
        const group=new ctx.THREE.Group();
        group.position.set(X,0,Z);group.rotation.y=A;q.root.add(group);
        exhibit({...room,root:group},x,zf,d);
      }else ctx.placeSchoolRoom?.(id,name,u,v,A);
      const title=name==='图书馆'?'捷中图书馆':name;
      campus.points.push({x:campus.X+px,z:campus.Z+pz,label:title,yaw:pi+A});
      b(x,-.01,zf+2,w+3,.02,5.3,'#dfc5a2');
      const m=Math.floor(w/4.15),step=w/m;
      for(let j=0;j<n;j++){
        const h=j*3.76;
        if(h>=top)b(x,h+.08,z,w+.64,.26,d+.9,stone);
        if(j)b(x,h+.35,zf+.85,w,.16,1.81,'#9f683e');
        for(let i=0;i<m;i++){
          const u=x+(i+.5)*step-w/2;
          for(const a of [1,-1]){
            if(a===1&&!j&&Math.abs(u-x)<step*.45+1.6)continue;
            const v=z+a*(d*.5+.09);
            b(u,h+.87,v,step*.78,2.26,.21,'#603933');
            b(u,h+.95,v+a*.093,step*.71,2.06,.1,(j*2+i+n)%7===0?'#f7c17b':'#5392af');
            if(a===1){
              b(u,h+1,v+.16,.083,2,.09,stone);
              b(u,h+2.4,v+.17,step*.76,.067,.09,stone);
            }
          }
          if(j){
            b(u,h+.61,zf+1.63,step,.71,.16,stone);
            b(u,h+1.36,zf+1.63,step,.12,.185,red);
          }
        }
        for(let i=0;i<=m;i++){
          const u=x-w*.5+i*step;
          if(!j&&Math.abs(u-x)<1.68)continue;
          b(u,h,zf+1.52,.32,3.76,.33,stone);
          if(!j)stop(u,zf+1.52,.32,.33);
        }
        for(const sd of [-1,1])for(let i=-1;i<=1;i++)b(x+sd*(w*.5+.05),h+.88,z+i*3.5,.15,2.04,2.27,'#547789');
      }
      if(name==='体育馆'||id==='lunch'||name==='图书馆'){
        b(x,height,z,w+1.84,.65,d+2.53,stone);
        for(let j=0;j<6;j++)b(x,height+.65+j*.23,z,w+.45,.26,d-j*2,'#376578');
        for(const side of [-1,1])b(side*(w/2-1.6),height+.7,z,2,1.6,d,stone);
      }else{
      for(let j=0;j<=7;j++)b(x,height+j*.26,z,w+1.7-j*.42,.28,(d+3.8)*(1-j*.116),j%2?roof:'#995143');
      b(x,height+2.01,z,w-.5,.24,.67,stone);
      }
      for(const a of [-1,1])b(x+a*1.69,0,zf+.15,.26,3.34,.3,navy);
      b(x,2.97,zf+.15,3.4,.41,.3,navy);
      b(x,3.32,zf+2,7,.38,4,stone);b(x,2.41,zf+3.87,6.8,.92,.21,green);
      sign(x,2.45,zf+4.01,6.61,.84,title,green);
      for(const sd of [-1,1]){room.plant(x+sd*3,0,zf+3.4);stop(x+sd*3,zf+3.4,.73,.73);}
      if(id==='stack'||name.includes('教学楼')){
        const u=x+(id==='course'?-1:1)*(w/2-4);
        b(u,0,zf+.97,6.42,height+1.86,3.1,id==='course'?red:'#b25c45');
        b(u,.29,zf+2.57,4.83,height+.76,.26,navy);
        for(let k=-2;k<=2;k++)b(u+k*.93,.38,zf+2.72,.76,height+.63,.21,k%2?'#437896':'#6294a7');
        for(let j=0;j<n;j++)b(u,j*3.76,zf+2.94,5.86,.39,.26,stone);
        b(u,height+1.7,zf+.92,7.12,.72,4.4,stone);
        if(name.includes('高中部')){
          b(u,height+2.3,zf+.86,5.6,4.15,4,red);
          for(let j=0;j<5;j++)b(u,height+6.34+j*.38,zf+.86,7.3-j*1.15,.41,5.9-j*.9,roof);
          sign(u,height+2.89,zf+2.9,3.1,3.12,'◷',red,'#ffedd2');
        }
        stop(u,zf+1.5,6.55,3);
      }
      for(const s of [-1,1]){
        lamp(s*4.8,zf+4.5,3.75);
        person(s*2,zf+4.4,(n+m+s)%16,-s*1.39);
      }
      destinations.push([title,px,pz,A+pi]);
      campus.mapBuildings.push({x:X,z:Z,a:A,w,d,name:title});
      route(4.6,[at(0,zf+.2),at(0,zf+10)]);
    }
    // 文园路两端各自形成教学庭院，图书馆和餐厅沿两部之间的共享校道。
    building(-201,42,-.08,83,18,5,'初中部 · 教学楼','course');
    building(-268,104,1.34,47,17,4,'艺术楼','stack',ochre);
    building(-173,110,pi-.09,66,18,3,'学生食堂','lunch','#be7658');
    building(-77,-11,.062,75,19,5,'科学实验楼','course',ochre);
    building(-63,140,pi-.14,71,17,6,'学生公寓','rest','#ba765a');
    building(-48,59,.02,60,19,5,'图书馆','stack','#ab5740');
    building(46,16,-.06,69,17,6,'高中部 · 教学楼','course');
    building(76,110,pi+.06,65,17,4,'综合楼','course','#bd714f');
    building(93,-66,-pi/2,62,15,3,'校史馆','stack',ochre);
    building(189,-182,-.43,51,22,3,'体育馆','course');
    building(254,-77,-2.16,70,17,6,'学生宿舍','rest',ochre);
    function guide(){
      menu('厦门一中 · 思明校区','文园路两处校门，西南为初中部，东北为高中部。沿雨廊和校道往返。',[
        ...destinations.map(([n,x,z,a])=>[n,()=>campus.goto(x,z,a)]),
        ...tracks.map(({x,z,r},i)=>[i?'初中部操场':'高中部田径场',()=>campus.goto(x+(i?0:r+4),z)]),
        ...gates.map(g=>[g.title+'校门',()=>campus.goto(...offset(g.x,g.z,g.a,0,4),g.a)]),
        ['文园路门外',campus.leave]]);
    }
    entrances(q,guide,route);sports(q);campus.guide=guide;
    // 候课庭院、连座花台和林下小径占用不规则余地，留出各楼门前的通行空间。
    for(const [x,z,r] of [[-220,92,6],[-183,89,4],[-89,50,5],[-37,17,6],[-16,-14,10],[26,-2,5],[99,80,6],
      [64,67,4],[11,127,7],[110,-112,5],[198,-137,5],[245,-122,4],[-205,10,5],[-157,144,4]]){
      q.tube(x,0,z,r,.36,'#e3c094',14);q.tube(x,.36,z,r-.38,.12,'#688c53',14);
      tree(x,z,7+r*.45);stop(x,z,r*1.5,r*1.5);
      for(let k=0;k<10;k++){
        const a=k*.628;
        o(x+Math.sin(a)*(r-1),.72,z+Math.cos(a)*(r-1),.97,.57,.78,k%3?'#ed7458':'#ffbf76',6);
      }
      bench(x,.02,z+r+1.29,3.5);person(x,z+r+1.29,5,0,true);
    }
    // 沿地块边角形成疏密不同的小树林。预留球场、入口、连廊和教学楼外廊净空。
    const pathDistance=(x,z,{points,w})=>points.slice(1).some(([u,v],i)=>{
      const [a,b]=points[i],dx=u-a,dz=v-b;
      const t=Math.max(0,Math.min(1,((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz||1)));
      return Math.hypot(x-a-dx*t,z-b-dz*t)<w*.5+3.2;
    });
    let seed=9701;
    const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
    const grove=[];
    for(let i=0;i<400&&grove.length<82;i++){
      const x=rnd()*600-300,z=rnd()*450-220;
      if(!campus.contains(x+block.X,z+block.Z)||nearSports(x,z,1)||campus.paths.some(p=>pathDistance(x,z,p)))continue;
      if(campus.mapBuildings.some(m=>{
        const [u,v]=offset(0,0,-m.a,x-m.x,z-m.z);
        return Math.abs(u)<m.w*.5+6&&Math.abs(v)<m.d*.5+7;
      })||grove.some(([a,b])=>Math.hypot(a-x,b-z)<9))continue;
      grove.push([x,z]);
      const h=6+6*rnd();
      q.tube(x,.001,z,h*.38,.003,'#789e64',10);
      tree(x,z,h,i%9===0);
      for(let k=0;k<3;k++)o(x+Math.sin(2*k)*1.6,.36,z+Math.cos(2*k)*1.6,1.7,.66,1.24,['#4f8c51','#7cad50','#41805a'][k],5);
    }
    for(let j=0;j<4;j++){
      const x=-103+j*5.4,z=15;
      b(x,.68,z,2.67,.11,1.52,green);b(x,.79,z,.04,.19,1.55,stone);
      for(const s of [-1,1])b(x+s*.84,0,z,.16,.68,1,navy);
      stop(x,z,2.77,1.52);
    }
    for(const {points,w,roof} of campus.paths){
      if(roof||w<5.5)continue;
      for(let i=1;i<points.length;i++){
        const [u,v]=points[i-1],[x,z]=points[i],a=Math.atan2(v-z,x-u),L=Math.hypot(x-u,z-v);
        for(let h=7;h<L-3;h+=14){
          const [px,pz]=offset(u,v,a,h,Math.sin(h)*1.33);
          if(i%2===1)person(px,pz,(i*5+h)%16,a+(i%3?pi/2:-pi/2));
          for(const side of [-1,1]){
            const [X,Z]=offset(u,v,a,h,side*(w/2+2.1));
            if(nearSports(X,Z,3)||campus.mapBuildings.some(m=>{
              const [x,z]=offset(0,0,-m.a,X-m.x,Z-m.z);
              return Math.abs(x)<m.w/2+3&&Math.abs(z)<m.d/2+8;
            })||!campus.contains(X+block.X,Z+block.Z))continue;
            if(side>0&&i%3===0)lamp(X,Z);else tree(X,Z,6.4+1.6*Math.cos(h),i%4===1&&h<10);
          }
        }
      }
    }
  },2.13);
  bindSchool(ctx,campus);
  ctx.firstSchool=campus;
}
