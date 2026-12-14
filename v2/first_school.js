// 文园路校内步行层。按初、高中两个学部组织，教室与餐厅仍使用既有的学习及消费记录。
import {block,bindSchool} from './school.js?v=904';
import {schoolYard} from './campus_yard.js?v=904';
import {exhibitRooms} from './school_exhibits.js?v=904';
export function firstSchool(ctx){
  const special=exhibitRooms(ctx);
  const campus=ctx.grounds.site('wy','厦门一中 · 文园路',block.X,block.Z,176,144,q=>{
    const {box:b,oval:o,tube:t,beam,tree,lamp,bench,person,stop,act,sign,menu,save,state}=q;
    const red='#985544',ochre='#c38d6c',stone='#f2e4cc',roof='#694337',green='#1d645f',navy='#25465a';
    b(0,-.36,-1.5,348,.36,285,'#75995b');
    b(0,-.19,139,28,.204,18,'#e3d0b9');
    for(let v=0;v<3;v++)b(0,.017,144+v,28,.01,.15,'#b1977c');
    for(let j=-6;j<=6;j++)b(j*2,.02,136,.036,.01,10,'#a99781');
    const destinations=[];
    campus.mapBuildings=[];campus.points=[];
    function building(x,z,w,d,n,name,id,tint=red){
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
      if(exhibit)exhibit(q,x,zf,d);
      else ctx.placeSchoolRoom?.(id,name,x,zf);
      campus.points.push({x:campus.X+x,z:campus.Z+zf+4.8,label:name});
      b(x,-.01,zf+2,w+3,.02,5.3,'#dfc5a2');
      const m=Math.floor(w/3.8),step=w/m;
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
            b(u,h+.95,v+a*.093,step*.71,2.06,.1,j===0&&i%4===0?'#f7c17b':'#5392af');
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
      for(let j=0;j<=7;j++)b(x,height+j*.26,z,w+1.7-j*.42,.28,(d+3.8)*(1-j*.116),j%2?roof:'#995143');
      b(x,height+2.01,z,w-.5,.24,.67,stone);
      for(const a of [-1,1])b(x+a*1.69,0,zf+.15,.26,3.34,.3,navy);
      b(x,2.97,zf+.15,3.4,.41,.3,navy);
      b(x,3.32,zf+2,7,.38,4,stone);b(x,2.41,zf+3.87,6.8,.92,.21,green);
      sign(x,2.45,zf+4.01,6.61,.84,name,green);
      for(const sd of [-1,1]){q.plant(x+sd*3,0,zf+3.4);stop(x+sd*3,zf+3.4,.73,.73);}
      if(id==='course'||id==='stack'){
        const u=x+(id==='course'?-1:1)*(w/2-4);
        b(u,0,zf+.97,6.42,height+1.86,3.1,id==='course'?red:'#b25c45');
        b(u,.29,zf+2.57,4.83,height+.76,.26,navy);
        for(let k=-2;k<=2;k++)b(u+k*.93,.38,zf+2.72,.76,height+.63,.21,k%2?'#437896':'#6294a7');
        for(let j=0;j<n;j++)b(u,j*3.76,zf+2.94,5.86,.39,.26,stone);
        b(u,height+1.7,zf+.92,7.12,.72,4.4,stone);
        if(id==='course'){
          b(u,height+2.3,zf+.86,5.6,4.15,4,red);
          for(let j=0;j<5;j++)b(u,height+6.34+j*.38,zf+.86,7.3-j*1.15,.41,5.9-j*.9,roof);
          sign(u,height+2.89,zf+2.9,3.1,3.12,'◷',red,'#ffedd2');
        }
        stop(u,zf+1.5,6.55,3);
      }
      for(const sd of [-1,1]){
        const u=x+sd*7;
        b(u,0,zf+12,8.9,.29,9.87,stone);
        b(u,.29,zf+12,8.61,.32,9.6,'#48905d');
        for(let j=-3;j<=3;j++)o(u+j*1.13,.74,zf+16,.89,.39,.55,(j+sd)%2?'#ed7a81':'#d64263',6);
        stop(u,zf+12,8.9,9.87);tree(u,zf+12,6.9,sd===1);
        bench(x+sd*13,0,zf+10,2.7,Math.PI/2);
        person(x+sd*13,zf+10,n%12,-sd*Math.PI/2,true);
        lamp(x+sd*3.7,zf+6,3.51);
      }
      const length=Math.max(6,Math.min(18,(z<-78?-58:z<0?14:85)-zf));
      b(x,.028,zf+length/2,5,.035,length,'#ddbfa4');
      for(let j=2;j<length;j+=2)b(x,.064,zf+j,5,.011,.036,'#b3967e');
      destinations.push([name,x,zf+6]);
      campus.mapBuildings.push({x,z,w,d,name});
      person(x-2,zf+4.4,m%15,.45);person(x+2,zf+4.9,(n+m)%16,-1.4);

    }
    function guide(){
      menu('厦门一中 · 文园路','左侧为初中部，右侧为高中部。田径场在高中部后方。',[
        ...destinations.map(([n,x,z])=>[n,()=>campus.goto(x,z)]),
        ['田径场',()=>campus.goto(53,-45)],['校门',()=>campus.goto(0,125,0)],['文园路门外',campus.leave]]);
    }
    // 两条教学轴线、贯穿两部的东西校道与门前广场。
    for(const x of [-161,-85,0,82,161])b(x,0,0,9,.017,280,'#d6c6b3');
    for(const z of [-58,14,85,121])b(0,.021,z,345,.024,9,'#e1ceb3');
    b(0,.01,114,82,.021,47,'#efd3ab');
    for(const x of [-85,0,82]){
      for(let j=0;j<22;j++){
        const z=-133+j*12;
        if([121,-58,14,85].some(n=>Math.abs(z-n)<7)||Math.abs(x)<6&&z<-57)continue;
        for(const a of [-1,1]){
          tree(x+a*6,z,5+1.2*(j%3),j%8===3);
          if(j%3===1)lamp(x+a*4.74,z+3);
        }
        if(j%2)person(x+1,z,(j*3)%16,j*.9);
      }
    }
    building(-126,-105,51,17,5,'初中部 · 教学楼','course');
    building(-47,-105,50,17,4,'科学实验楼','course',ochre);
    building(-121,-19,48,15,4,'图书馆','stack');
    building(-46,-23,48,15,5,'艺术楼','stack',ochre);
    building(-117,57,57,17,6,'学生公寓','rest');
    building(-47,49,42,17,2,'学生食堂','lunch',ochre);
    building(40,-21,53,15,5,'高中部 · 教学楼','course');
    building(122,-25,56,15,5,'综合楼','course',ochre);
    building(121,50,49,20,3,'体育馆','course');
    building(44,50,43,15,4,'校史馆','stack',ochre);
    building(142,-104,34,19,5,'学生宿舍','rest');
    // 南区的运动场与树荫下的乒乓桌。
    for(const x of [68,109,146,-58,-114]){
      const z=104;
      b(x,.036,z,23,.06,13,'#3a8e90');
      for(const a of [-1,1]){
        b(x+a*10,.1,z,.08,.02,12,stone);b(x,.1,z+a*6,20,.02,.11,stone);
        b(x+a*8,.097,z,4,.02,5,'#c46645');b(x+a*10.7,0,z,.18,3.57,.27,green);
        b(x+a*10.3,2.75,z,.18,1.28,2.12,stone);
        for(let i=0;i<12;i++)b(x+a*9.84+.33*Math.sin(i*.524),2.95,z+.33*Math.cos(i*.524),.195,.062,.05,'#e94d21',i*.524);
      }
      b(x,.1,z,.12,.02,12,stone);
      for(let i=0;i<4;i++)person(x+i*2-4,z+(i%2?1:-2),i%2?3:9,i);
    }
    for(let j=0;j<4;j++){
      const x=-31+j*6;
      b(x,.68,112,2.67,.11,1.52,green);b(x,.79,112,.04,.19,1.55,stone);
      for(const a of [-1,1])b(x+a*.84,0,112,.16,.68,1,navy);
      stop(x,112,2.77,1.52);
    }
    // 田径场曲线、足球场地和分色看台。
    const cx=53,cz=-100;
    b(cx,.025,cz,59,.038,71,'#c65843');
    for(const sd of [-1,1])t(cx+sd*29,.018,cz,35.5,.044,'#c65843',60);
    b(cx,.066,cz,58,.018,54,'#56a26b');
    for(const sd of [-1,1])t(cx+sd*29,.066,cz,27,.019,'#56a26b',50);
    for(let j=0;j<=6;j++)for(const sd of [-1,1]){
      const r=27.8+j*1.19;
      b(cx,.089,cz+sd*r,58,.015,.094,'#ffebc8');
      for(let i=0;i<34;i++){
        const a=(i+.5)/34*Math.PI;
        b(cx+sd*(29+Math.sin(a)*r),.089,cz+Math.cos(a)*r,.092,.015,r*.093,stone,-sd*(Math.PI/2-a));
      }
    }
    for(let i=-5;i<=5;i++)b(cx+i*7,.09,cz,7,.019,46,i%2?'#479f61':'#51a96b');
    for(const sd of [-1,1]){
      b(cx,.112,cz+sd*23,77,.012,.17,stone);
      for(const k of [0,1])b(cx+sd*k*38,.112,cz,.15,.012,46,stone);
      for(const u of [-3.6,3.6])t(cx+sd*38,0,cz+u,.11,2.55,stone);
      b(cx+sd*38,2.49,cz,.15,.16,7.46,stone);
      for(let j=0;j<8;j++)person(cx+(j-4)*7,cz+sd*(4+j*1.75),sd>0?1:9,sd*1.46);
    }
    for(let j=0;j<7;j++){b(53,0,-136-j,74,1+j*.49,1.06,j%2?navy:ochre);}
    stop(53,-139,74,7);
    let race=0,start=0;const checkpoints=[[53,-68],[115,-100],[53,-132],[-8,-100]];
    checkpoints.forEach(([x,z],i)=>{
      for(const u of [-1,1])t(x+(i%2?u*4:0),0,z+(i%2?0:u*4),.16,.67,'#ffca45');
      if(i===0)act(x,z,'开始校园跑',()=>{race=1;start=0;ctx.toast('校园跑','先向右跑到第一个弯道');},4);
    });
    campus.onExit=()=>{race=0;};
    q.tick(dt=>{if(!race)return;start+=dt;const p=ctx.__P,[x,z]=checkpoints[race%4];
      const [u,v]=campus.local(p.x,p.z);if(Math.hypot(u-x,v-z)>6)return;
      if(race++===4){race=0;save('wy_record',Math.min(start,state.wy_record||Infinity));ctx.toast('完成一圈　'+start.toFixed(1)+' 秒','最佳　'+state.wy_record.toFixed(1)+' 秒');}
      else ctx.toast('通过第 '+(race-1)+' 个计时点','沿跑道继续');});
    for(const x of [-5,5]){b(x,0,135,1.4,6.4,1.18,red);b(x,5.8,135,1.72,.45,1.61,stone);stop(x,135,1.4,1.2);}
    b(0,4.46,135,12.5,1.55,1.65,red);sign(0,4.5,135.85,12.1,1.38,'福建省厦门第一中学','#97362b','#ffdd8e');
    sign(0,4.5,134.13,12.1,1.4,'厦门一中　·　思明校区','#97362b','#ffdd8e',Math.PI);
    for(const x of [-16,16]){
      const a=Math.sign(x);b(x,0,110,13,.65,6,'#ba9e75');b(x,.65,110,12.3,.37,5.51,'#268152');
      for(let i=0;i<11;i++)o(x-5+i,1.08,110,.66,.47,1.86,i%2?'#df4e68':'#f0b04d',6);
      b(x,1.19,110,10,1.55,.44,red);sign(x,1.32,110.24,9.7,1.27,a>0?'高中部  →':'←  初中部','#963732');
      stop(x,110,13,6);bench(x,0,114,5);
      for(const u of [-6,6])tree(x+u,104,7,true);
    }
    schoolYard(q);
    for(let i=0;i<6;i++)person(-7+i*2,116+i%2*2,2+i,i);
    sign(-8,1.05,110,5.1,1.38,'校园导览　·　文园路',green);
    b(-8,0,109.89,5.24,2.5,.2,red);stop(-8,110,5.2,.2);
    act(-8,112,'校园导览',guide,4.1);
    campus.guide=guide;
  },2.13);
  bindSchool(ctx,campus);
  ctx.firstSchool=campus;
}
