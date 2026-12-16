// 腰封以下的独立服装。坐标取自 A 姿势，共享腿部关节和踝部权重。
export function boots({T,look,hips,legs,knees,feet,form,oval,tube,tint,add}){
  const {PI,sin,cos,sqrt,max,min}=Math;
  const shorts='#78412e', cuff='#a6633c', seam='#512c26', hose='#493340';
  const boot='#944d2a', gold='#f8c373', fur='#fff1cd', cord='#e4a562';
  const lerp=(a,b,t)=>a+(b-a)*t;
  // 带顶点颜色的曲面在同一张蒙皮里，短裤前后片沿裆缝相接。
  function fabric(bone,cols,rows,at,blend=null){
    const geo=new T.BufferGeometry(),pos=[],colors=[],faces=[];
    for(let j=0;j<=rows;j++)for(let k=0;k<=cols;k++){
      const [x,y,z,c]=at(k/cols,j/rows,k,j);
      pos.push(x,y,z);colors.push(...new T.Color(c).toArray());
      if(j&&k){
        const a=j*(cols+1)+k,b=a-cols-1;
        faces.push(b-1,b,a-1,b,a,a-1);
      }
    }
    geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    geo.setIndex(faces);geo.computeVertexNormals();
    add(geo,shorts,bone,0,0,0,1,1,1,0,0,0,blend);
  }
  // 两腿分开时用柔软的三角裆片连接裤腿，避免抬步时露出内部。
  oval(hips,shorts,0,.642,.006,.059,.057,.08);
  for(let i=0;i<2;i++){
    const side=i?1:-1,x=side*.091,leg=legs[i],shin=knees[i],foot=feet[i],knee=[shin,.38,.064];
    const ring=(b,c,y,w,d,z=0,r=.0014)=>{
      const pts=Array.from({length:21},(_,k)=>[x+w*sin(PI*k*.1),y,z+d*cos(PI*k*.1)]);
      // 三段拼接让整圈车线贴着布料
      for(const [a,b2] of [[0,7],[7,14],[14,20]])tube(b,c,pts.slice(a,b2+1),r);
    };
    const profile=[
      [.214,.043,.047,-.008,.78],[.244,.044,.048,-.008,.72],[.27,.048,.052,-.008,.95],
      [.315,.055,.058,-.009,1.01],[.341,.054,.056,-.008,1],[.366,.049,.05,-.004,.97],
      [.38,.048,.05,.002,.95],[.393,.05,.051,.004,.99],[.423,.052,.054,.004,1],
      [.466,.061,.067,.002,1.01],[.503,.068,.074,.001,.93],[.539,.074,.078,0,.72],[.581,.078,.082,0,.72]];
    fabric(leg,24,profile.length-1,(u,v,k,j)=>{
      const [y,w,d,z,shade]=profile[j],a=(u-.5)*PI*2;
      return [x+w*sin(a),y,z+d*cos(a),tint(hose,shade*(.97+.11*cos(2*a)))];
    },knee);
    const levels=[[.511,.089,.082,.084,.16,.10],[.535,.09,.084,.089,.17,.103],[.563,.09,.085,.094,.174,.108],[.582,.089,.086,.098,.166,.106],[.61,.088,.087,.099,.167,.111],[.642,.086,.086,.1,.162,.112],[.668,.085,.085,.107,.151,.109],[.701,.079,.079,.102,.141,.102],[.714,.076,.076,.1,.14,.099]];
    fabric(hips,32,levels.length-1,(u,v,k,j)=>{
      const [y,c,w,d,a,b]=levels[j],theta=(u-(i?.25:.75))*PI*2;
      // 裤脚为两条独立圆管，向上逐渐过渡成腰部的左右半椭圆。
      const t=T.MathUtils.smoothstep(y,.568,.649);
      const q=u*PI;
      const fold=.00165*cos(5*theta+18*y)*sin(51*y)*sin(q);
      const X=x+w*sin(theta)+side*(c-.091);
      const Z=d*cos(theta);
      const rear=side>0?1:-1;
      const z=rear*b*cos(q),near=k===0||k===32;
      return [lerp(X,side*a*sin(q),t)+fold*sin(theta),y,lerp(Z,z,t)+fold*cos(theta),tint(shorts,(.98+fold*17)*(near?.8:1))];
    },[leg,.613,.054]);
    form(leg,cuff,x,0,[[.506,.076,.076],[.509,.086,.087],[.515,.088,.09],[.542,.089,.094],[.548,.088,.094],[.551,.082,.088]]);
    ring(leg,seam,.512,.088,.09);ring(leg,'#c18151',.544,.089,.095);
    tube(leg,seam,[[x+.013*side,.51,.089],[x+.013*side,.531,.092],[x+.013*side,.547,.093]],.0011);
    // 曲面贴袋，袋盖与铆钉一起随大腿抬起。
    const pocket=(a,y,d=0)=>[x+side*.089*sin(a),y,(.099+d)*cos(a)+.009+d];
    fabric(leg,8,4,(u,v)=>{
      const a=.43+side*(u-.5)*.76;
      return [...pocket(a,.554+.064*v+.005*Math.abs(u-.5),.001),v===0?seam:'#804933'];
    });
    fabric(leg,8,3,(u,v)=>{
      const a=.43+side*(u-.5)*.84;
      return [...pocket(a,.579+.041*v+.011*Math.abs(u-.5),.006),v===0?seam:'#985737'];
    });
    for(const a of [.05,.81])tube(leg,seam,[pocket(a,.557,.001),pocket(a,.58,.002),pocket(a,.622,.005)],.0016);
    tube(leg,'#cb8050',[.025,.23,.43,.63,.84].map(a=>pocket(a,.584+.014*Math.abs(a-.43),.006)),.0013);
    const p=pocket(.43,.595,.006);
    oval(leg,seam,...p,.009,.009,.006,0,.4*side);
    oval(leg,gold,p[0]+side*.002,p[1]+.001,p[2]+.003,.0065,.0065,.005);
    if(i)tube(hips,seam,[[0,.603,.065],[0,.627,.097],[0,.65,.113],[0,.704,.106]],.0017);
    if(i)tube(hips,'#b46f46',[[.004,.617,.087],[.019,.634,.107],[.019,.686,.11]],.0013);
    // 深色外底、叠皮沿条、护跟、圆头鞋面，鞋帮在踝关节过渡到胫骨。
    form(foot,'#3c2424',x,.036,[[0,0],[.001,.062,.114],[.007,.067,.118],[.021,.067,.118],[.025,.065,.116],[.025,0]]);
    form(foot,'#653725',x,.036,[[.021,.066,.116],[.025,.067,.117],[.032,.066,.116],[.035,.063,.114]]);
    ring(foot,'#c18052',.03,.067,.117,.036);
    form(shin,boot,x,0,[[.027,0],[.028,.063,.114,.036],[.045,.063,.113,.036],[.057,.062,.11,.033],
      [.067,.06,.098,.025],[.076,.058,.083,.014],[.089,.054,.071,.005],[.105,.052,.061,.002],
      [.118,.055,.064,.001],[.125,.053,.058],[.142,.05,.055],[.161,.051,.054],[.183,.054,.056],
      [.205,.056,.058],[.231,.059,.061],[.244,.058,.06],[.246,.048,.05]],[foot,.106,.04]);
    form(foot,tint(boot,1.18),x,0,[[.034,.064,.114,.036],[.052,.063,.111,.036],[.064,.062,.104,.032],[.072,.06,.09,.018],[.075,.057,.085,.014]]);
    tube(foot,'#67351f',[[x-.058,.043,.074],[x-.046,.062,.077],[x,.081,.084],[x+.046,.062,.077],[x+.058,.043,.074]],.0026);
    const laceRows=[[.085,.083,.029],[.097,.071,.027],[.112,.065,.026],[.135,.058,.026],[.16,.056,.027],[.186,.058,.028],[.207,.06,.031]];
    for(const dir of [-1,1]){
      const lacing=laceRows.map(([y,z,w])=>[x+dir*w,y,z-.001]);
      for(const [start,end,b] of [[0,2,foot],[2,6,shin]])tube(b,'#6a3524',lacing.slice(start,end+1),.006);
      for(let j=0;j<laceRows.length;j++){
        const [xx,y,z]=lacing[j],bone=j<2?foot:shin;
        oval(bone,'#da9550',xx,y,z+.002,.0056,.0056,.003);
        if(!j)continue;
        const [prevY,prevZ,pw]=laceRows[j-1];
        tube(j<3?foot:shin,cord,[[x-dir*pw,prevY,prevZ+.002],[x,(prevY+y)/2,(prevZ+z)/2+.008+dir*.002],[xx,y,z+.003]],.003);
      }
    }
    // 羊羔绒翻口留出靴舌，侧面金属扣、上沿与下沿分层塑形。
    const lip=[[.196,.054,.056],[.198,.063,.067],[.204,.067,.07],[.237,.069,.071],[.245,.068,.071],[.249,.062,.065],[.25,.048,.05],[.243,.044,.046]];
    fabric(shin,30,lip.length-1,(u,v,k,j)=>{
      const [y,w,d]=lip[j],flap=(1-smooth(y))*.43+.025;
      function smooth(h){return T.MathUtils.smoothstep(h,.196,.247)}
      const a=flap+u*(2*PI-2*flap),tuft=.0015*sin(a*11+j*.6);
      return [x+(w+tuft)*sin(a),y+.002*cos(6*a),(d+tuft)*cos(a),tint(fur,j===0?.65:1+.05*sin(6*a))];
    });
    for(const dir of [-1,1])tube(shin,fur,[[x+dir*.029,.203,.061],[x+dir*.018,.223,.068],[x+dir*.005,.244,.069]],.004);
    oval(shin,'#a7632c',x+side*.061,.223,.032,.009,.015,.013,0,-side*.4);
    oval(shin,gold,x+side*.066,.225,.035,.007,.012,.011,0,-side*.4);
  }
}
