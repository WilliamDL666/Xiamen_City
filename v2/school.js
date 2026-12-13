// 文园路一中，按游戏可用场地缩放校门、连廊、教学楼。各房间入口与厦大隔离。
const red='#a14332',tile='#b9472c',stone='#f3d7b2',blue='#4d90aa';
export const school=[{
  id:'one',tag:'中',title:'厦门一中 · 思明校区',desc:'从校门步行进入双学部，逛教学楼、图书馆、田径场和生活区。',x:284,z:-1978,w:24,d:12,dz:10.87,tile:['#d0bba7','#e9d4bb','#ddd1bf','#ebdaca'],
  build(q){
    const {b,t,sign,tree,lamp,bench,stop,act,menu,go,ctx,lit,ink,white,trim,rail}=q;
    b(0,0,-8.23,43,15.6,6.79,red);stop(0,-8.2,43,6.78);
    for(let j=0;j<4;j++){
      const h=j*3.76;
      b(0,h,-7.06,44,.33,9.65,stone);b(0,h+3.55,-6.98,44,.22,9.61,'#ffebc8');
      for(let i=-8;i<=8;i++){
        const x=i*2.47;
        b(x,h+.61,-4.74,1.97,2.63,.21,ink);
        (i%3?{box:b}:lit).box(x,h+.81,-4.59,1.82,2.31,.12,i%3?blue:'#ffe2ab');
        for(let a=-1;a<2;a++)b(x+a*.61,h+.66,-4.51,.058,2.51,.073,white);
        b(x,h+2.61,-4.5,1.94,.067,.08,white);b(x,h+.59,-4.46,2.16,.16,.29,stone);
      }
      for(let i=-6;i<=6;i++){
        if(i===0&&j===0)continue;
        const x=i*3.53;
        b(x,h+.29,-2.72,.4,3.35,.4,stone);b(x,h+.24,-2.72,.57,.69,.56,red);
        b(x,h+3.17,-2.72,.69,.43,.73,red);
        if(!j)stop(x,-2.72,.52,.51);
      }
      if(j){b(0,h+.25,-2.5,43,.72,.21,red);b(0,h+.99,-2.49,43,.14,.32,white);}
    }
    for(let j=0;j<12;j++)b(0,15.6+j*.224,-7,45-j*.39,.24,10.59-j*.88,j%2?tile:'#cc5531');
    b(0,18.28,-7,41,.18,.73,stone);
    for(const a of [-1,1]){
      b(a*19.7,0,-.3,4.7,16,5.69,red);stop(a*19.7,-.3,4.7,5.68);
      for(let i=0;i<4;i++){
        b(a*19.7,i*3.75+.22,2.55,4.87,.29,.29,stone);
        for(let j=-1;j<=1;j++){b(a*19.7+j*1.23,i*3.75+1,2.59,.88,2.2,.16,white);b(a*19.7+j*1.23,i*3.75+1.13,2.7,.68,1.98,.12,blue);}
      }
      b(a*19.7,16,-.3,5.3,.3,6.26,stone);
      for(let j=0;j<8;j++)b(a*19.7,16.3+j*.24,-.3,5.6-j*.46,.25,6.34-j*.74,tile);
      for(let j=0;j<3;j++){
        const x=a*(4.5+j*7.9);
        b(x,0,8.2,.92,4.32,.92,red);b(x,4.32,8.2,1.14,.23,1.14,white);
        b(x,.01,8.2,1.08,.63,1.08,stone);stop(x,8.2,1.11,1.09);
        lit.oval(x,4.74,8.2,.27,.27,.27,'#fff2be');
        if(j){b(x-a*3.97,.03,8.2,7.65,1.13,.55,red);b(x-a*3.97,1.16,8.2,7.73,.17,.66,white);stop(x-a*3.97,8.2,7.68,.52);
          for(let r=1;r<19;r++)b(x-a*r*.417,1.31,8.2,.069,1.38,.076,ink);
          b(x-a*3.97,2.57,8.2,7.81,.064,.082,ink);}
      }
      tree(a*15,4.2,7);tree(a*9.9,3.86,6.1,'#348255',true);
      lamp(a*6.87,4.65,3.53);bench(a*10.3,5.32);rail(a*22.78,2,11.82,Math.PI/2);
    }
    b(0,3.74,8.2,10.61,.96,1.33,red);b(0,4.71,8.2,11,.21,1.61,stone);
    sign('福建省厦门第一中学',0,4.23,8.894,8.35,.93,'#822f29','#ffdf89');
    sign('思明校区　·　教学楼',0,3.08,-2.16,6.15,.92);
    function enter(id){
      const p=ctx.__P,r=ctx.xmuRooms?.school?.[id];
      if(!r){ctx.toast?.('校园资源加载中');return;}
      r.enter({x:p.x,y:p.y,z:p.z,yaw:0});
    }
    const doors=[['course','地理教室'],['lunch','学生食堂'],['stack','校图书室'],['rest','学生公寓']];
    const choose=()=>menu('厦门一中','从门厅前往校园各处。',[...doors.map(([id,n])=>[n,()=>enter(id)]),['去运动场',()=>go('sport')]]);
    act(0,8.47,'进入厦门一中 · 步行逛校园',()=>ctx.firstSchool.open(0,140.6),3.72);act(0,.2,'教学楼门厅',choose,3.93);
    doors.forEach(([id,n],j)=>{const x=[-12.35,-5.3,5.3,12.35][j];sign(n,x,2.77,-2.44,2.64,.64,'#874238');act(x,-1.04,'进'+n,()=>enter(id),2.62);});
  }
},{
  id:'sport',tag:'跑',title:'厦门一中 · 运动场',desc:'从南侧白线起跑，按提示依次经过四个计时点。',x:471,z:-2016,w:32,d:16,dz:12.5,tile:['#4b9c69','#529d65','#46935c','#58a36b'],
  build(q){
    const {b,t,lit,sign,board,ctx,s,act,state,save,menu,go,ink,white}=q;
    // 直段与两端半圆共用中心，跑道中心半径 12.5 米。
    for(const a of [-1,1]){
      b(0,.012,a*12.5,34,.023,5,'#c86148');
      for(let j=0;j<=4;j++)b(0,.036,a*(10+j*1.25),34,.01,.059,white);
      for(let i=0;i<48;i++){
        const u=(i+.5)*Math.PI/48-Math.PI/2,co=Math.cos(u),si=Math.sin(u);
        const band=(r,h,w,d,c)=>b(a*(17+r*co),h,a*r*si,w,.013,d,c,-u);
        band(12.5,.021,5,.99,'#c86148');
        for(let j=0;j<=4;j++)band(10+j*1.25,.036,.064,1.02,white);
      }
      b(0,.011,a*8.76,35,.01,.092,white);b(17.5*a,.011,0,.089,.01,17.6,white);
      for(const d of [-1,1])t(17.5*a,.02,d*2,.063,2.41,white);
      b(17.5*a,2.4,0,.1,.092,4.13,white);
    }
    b(0,.011,0,.08,.02,17.61,white);b(0,.052,12.5,.18,.03,5,white);
    for(let j=0;j<42;j++)b(3*Math.sin(j*.1496),.02,3*Math.cos(j*.1496),.49,.012,.08,white,j*.1496);
    board('环场计时',-2.6,9.26,3.21);
    const pts=[[29.5,0],[0,-12.5],[-29.5,0],[0,12.5]],names=['东弯道','北直道','西弯道','终点'];
    const notify=()=>ctx.toast?.('校园跑 · '+names[s.step],'沿跑道经过橙色标志桶');
    for(const [x,z] of pts)for(const a of [-1,1]){
      const u=x+(x?a*2.25:0),v=z+(z?a*2.25:0);
      q.turn(u,.06,v,[[.24,0,'#fe6824'],[.15,.34,'#ff8314'],[.1,.49,white],[.04,.7,'#ef6b11']],8);
    }
    act(0,12.5,'环场计时',()=>menu('环场计时',state.run?'最好成绩　'+state.run+' 秒':'从东弯道开始，跑过四组标志桶。',[
      ['开始计时',()=>{s.run=0;s.step=0;notify();}],['回教学楼',()=>go('one')]
    ]),3.52);
    s.update.push(dt=>{
      if(s.run==null)return;
      const p=ctx.__P,x=p.x-s.x,z=p.z-s.z;
      if(ctx.getMode?.()!=='walk'||Math.abs(p.y-s.y)>2||Math.abs(Math.hypot(Math.max(Math.abs(x)-17,0),z)-12.5)>3.58){s.run=null;ctx.toast?.('离开跑道，计时结束');return;}
      s.run+=dt;
      if(Math.hypot(x-pts[s.step][0],z-pts[s.step][1])>3)return;
      if(++s.step===4){const time=+s.run.toFixed(2);save('run',Math.min(state.run||Infinity,time));s.run=null;ctx.toast?.('完赛　'+time+' 秒','个人最好　'+state.run+' 秒');}
      else notify();
    });
  }
}];
