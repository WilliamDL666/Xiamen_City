// 餐饮按实际桌面尺寸布置。静态零件在本地坐标一次写入索引网格，每店一批，
// 色阶来自器物剖面和接触阴影。不加灯，不改变座位、碰撞和点单。
// ?oldmallfood 可以对照改造前。没有入口的远景店招不放餐桌。
const classic = typeof location !== 'undefined' && new URLSearchParams(location.search).has('oldmallfood');
const TAU = 2 * Math.PI;
const milk='#fff4d7', ice='#e2eef1', clay='#a34528', ink='#283747', brass='#dc9451', leaf='#63a344', coral='#ed4933', steel='#a5bac8';
const menu = ['sm_wangjie','sm_mcd','mx_cafe','mx_food','s2_gongxiu','s2_buniam','s2_erye','s2_taotaoju','s2_xibei','s2_xintaoxiang','heytea','minnan','teadiy','shacha','yakiniku','hotpot','chuanr'];
export function kitchen(T){
  const pts=[], colors=[], idx=[], swatches = new Map();
  // 与每次 flush 对齐。入座时只撤下本席餐具这一段三角形，离席时精确还原。
  const pending=[],samples=[];
  function setting(build){
    const slot={start:idx.length,index:null};
    build();slot.end=idx.length;pending.push(slot);
    return ()=>{
      const {index,start,end}=slot;
      if(!index||start===end)return;
      const saved=index.array.slice(start,end);
      index.array.fill(0,start,end);
      index.needsUpdate=true;
      return ()=>{index.array.set(saved,start);index.needsUpdate=true}
    }
  }
  const sample=(x,z,build)=>samples.push({x,z,prepare:setting(build)});
  function vertex(x,y,z,c,k=1) {
    if(!swatches.has(c))swatches.set(c,new T.Color(c));
    const t=swatches.get(c);
    pts.push(x,y,z); colors.push(k*t.r,k*t.g,k*t.b);
  }
  function mesh(release=false){
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(pts,3));
    g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    g.setIndex(idx);g.computeBoundingSphere();
    for(const slot of pending.splice(0))slot.index=g.index;
    if(release){pts.length=0;colors.length=0;idx.length=0;swatches.clear();}
    const mat=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,toneMapped:false});
    mat.userData.noToy=true;
    return new T.Mesh(g,mat);
  }
  function bridge(a,b,n){
    for(let i=0;i<n;i++){const j=(i+1)%n;idx.push(a+i,b+i,b+j,a+i,b+j,a+j);}
  }
  function box(x,y,z,w,h,d,c,a=0){
    const ca=Math.cos(a),sa=Math.sin(a),s=pts.length/3;
    for(let j=0;j<2;j++)for(let i=0;i<4;i++){
      const u=(i===0||i===3?-1:1)*w*.5,v=(i<2?-1:1)*d*.5;
      vertex(x+u*ca+v*sa,y+j*h,z+v*ca-u*sa,c,(j?.93:.57)+(i%2?.062:0));
    }
    bridge(s,s+4,4);idx.push(s+4,s+5,s+6,s+4,s+6,s+7);
  }
  // 带可选偏移的车制剖面。高光和釉色在轮廓上逐环变化。
  function turn(x,y,z,profile,n=14,stretch=1,wave=0){
    // 零半径是单个端点。灯罩从底部中心起笔，不能把它和前面器物的顶点连成环。
    let prev=-1,tip=false;
    for(let j=0;j<profile.length;j++){
      const [r,h,c,t=1,dx=0,dz=0]=profile[j],s=pts.length/3;
      if(r===0){
        vertex(x+dx,y+h,z+dz,c,t);
        if(prev>=0&&!tip)for(let i=0;i<n;i++)idx.push(prev+i,prev+(i+1)%n,s);
      }else{
        for(let i=0;i<n;i++){
          const a=TAU*i/n,k=wave*Math.sin(5*a+j*.13);
          vertex(x+r*Math.cos(a)*(1+k)+dx,y+h+r*k*.36,z+r*Math.sin(a)*stretch*(1+k)+dz,c,t*(.9+.1*Math.cos(a+1.9)));
        }
        if(tip)for(let i=0;i<n;i++)idx.push(prev,s+i,s+(i+1)%n);
        else if(prev>=0)bridge(prev,s,n);
      }
      prev=s;tip=r===0;
    }
  }
  const disk=(x,y,z,r,c,n=12,s=1)=>turn(x,y,z,[[r,0,c],[0,.0001,c]],n,s);
  const tube=(x,y,z,r,h,c,n=12,s=1)=>turn(x,y,z,[[r,0,c,.52],[r,h,c,1.13],[0,h,c]],n,s);
  function oval(x,y,z,r,h,d,c,n=7){
    turn(x,y,z,[[r*.55,-h*.8,c,.58],[r,0,c,.87],[r*.57,h*.76,c,1.12],[0,h,c,1.2]],n,d/r);
  }
  function dots(x,y,z,r,count,c=leaf,R=.008){
    for(let i=0;i<count;i++){
      const a=i*2.4,d=r*Math.sqrt((i+.25)/count);
      box(x+Math.sin(a)*d,y,z+Math.cos(a)*d,R,.005,R*1.74,c,a);
    }
  }
  function plate(x,y,z,r=.16,s=1,c='#365f79'){
    disk(x,y+.001,z,r*.92,'#6b422e',18,s);
    turn(x,y,z,[[.65*r,.002,ice,.41],[r,.028,milk],[r,.037,milk],[.94*r,.037,c],[.91*r,.035,c],[.76*r,.019,ice],[0,.019,ice]],18,s);
  }
  function bowl(x,y,z,r=.12,c='#b65024'){
    const h=r*.74;
    turn(x,y,z,[[r*.49,.001,ink],[r*.54,h*.19,ice,.63],[.83*r,h*.45,ice],[r,h*.96,milk],[r,h,ink],[.93*r,h,milk],[.88*r,h*.86,c],[0,h*.86,c,1.2]],16);
    return y+h*.86;
  }
  function tea(x,y,z,kind=0){
    const c=['#bd684d','#995c93','#dc8565','#96bd62'][kind%4];
    turn(x,y,z,[[.044,0,ink],[.047,.01,'#66332c'],[.05,.061,c],[.055,.15,c,1.35],[.056,.165,milk],[.062,.17,ice],[.062,.185,milk],[0,.185,milk]],14);
    for(let j=0;j<8;j++)oval(x+.043*Math.cos(j*TAU/8),y+.021+(j%2)*.016,z+.043*Math.sin(j*TAU/8),.009,.01,.009,'#40222a',5);
    box(x,y+.074,z-.055,.036,.061,.004,milk);
    box(x,y+.097,z-.058,.023,.021,.003,'#116b63');
    tube(x+.019,y+.184,z,.006,.087,kind%2?ink:coral,6);
  }
  function latte(x,y,z){
    plate(x,y,z,.102);
    turn(x,y,z,[[.04,.02,ink],[.062,.05,milk],[.072,.113,ice],[.066,.113,milk],[.065,.107,'#b3632d'],[0,.107,'#cc874f']],18);
    for(let i=0;i<5;i++)disk(x,y+.108+i*.0002,z-.025+.013*i,.016+.004*i,milk,9,.35);
    box(x,y+.108,z,.004,.002,.075,milk,.24);
    box(x+.085,y+.049,z,.015,.05,.015,ice);for(const h of [.04,.094])box(x+.071,y+h,z,.04,.01,.018,milk);
  }
  function pastry(x,y,z,pie=false){
    plate(x,y,z,.145);
    if(pie){
      turn(x,y,z,[[.092,.02,'#76432b'],[.094,.052,brass],[.093,.079,milk],[.097,.085,'#fff4e1'],[0,.085,milk]],16);
      for(let i=0;i<7;i++)oval(x+.063*Math.cos(i*TAU/7),y+.103,z+.063*Math.sin(i*TAU/7),.022,.026,.022,i%2?'#853c62':coral);
      oval(x,y+.109,z,.031,.03,.03,milk);
      return;
    }
    for(let i=-3;i<=3;i++){
      const f=Math.abs(i),w=.054-.011*f;
      oval(x+i*.032,y+.046-.003*f,z+.01*f*f-.036,.03,w*.82,w+.013,'#e19137',9);
      oval(x+i*.032,y+.053+w*.58,z+.01*f*f-.039,.009,.005,w*.72,'#ffd380');
    }
  }
  function burger(x,y,z){
    const bread='#dc893b';
    turn(x,y,z,[[.084,0,'#995336'],[.09,.022,bread],[.09,.035,'#ffd676'],[.091,.046,'#783425'],[.091,.071,'#5b2b1c'],[.087,.081,brass],[.09,.098,'#cf3322'],[.093,.108,bread],[.095,.122,bread],[.083,.149,'#efa54f'],[.058,.166,'#f6b55f'],[0,.174,'#ffbf6d']],18);
    box(x,y+.07,z,.163,.008,.163,'#ffc52e',.16);
    turn(x,y,z,[[.102,.035,leaf],[.106,.043,'#9ac848'],[0,.047,leaf]],20,1,.095);
    for(let i=0;i<12;i++){
      const a=2.4*i,r=.022+i*.0048;
      box(x+r*Math.cos(a),y+.175-r*r*3.6,z+r*Math.sin(a),.006,.003,.012,milk,a);
    }
  }
  function fries(x,y,z){
    box(x,y,z,.116,.119,.076,'#d93126');
    box(x,y+.036,z-.039,.071,.032,.003,'#ffc038');
    for(let i=0;i<12;i++)box(x-.044+i%6*.018,y+.116,z+(i>5?.017:-.017),.014,.048+(i*23%32)*.001,.014,i%3?'#ffcc4f':'#db8b29',i*.31);
  }
  function seafood(x,y,z){
    plate(x,y,z,.243,.64);
    disk(x,y+.021,z,.193,'#884327',16,.55);
    turn(x,y,z,[[.16,.024,'#a77b4e'],[.18,.054,'#edcd8f'],[.14,.082,'#beb28e'],[.085,.09,'#779195'],[0,.094,'#435c6a']],16,.36);
    box(x+.161,y+.054,z,.077,.015,.077,'#7c7464',Math.PI*.25);
    oval(x-.136,y+.079,z-.012,.012,.011,.012,ink);
    for(let i=-3;i<=3;i++){
      box(x+i*.029,y+.092-Math.abs(i)*.002,z,.006,.003,.081,milk,-.42);
      box(x+i*.017,y+.103,z,.006,.004,.091,i%2?leaf:coral,.92+i*.13);
    }
    for(const s of [-1,1])for(let i=0;i<3;i++)oval(x+s*(.03+i*.043),y+.033,z+s*.085,.023,.016,.021,leaf);
  }
  function noodles(x,y,z,rice=false){
    const h=bowl(x,y,z,.143,rice?'#efe0b3':'#bd5521');
    for(let i=0;i<5;i++)turn(x,y,z,[[.044+.008*i,0,'#e9aa4f'],[.05+.008*i,.003,'#ffe29b']],12,.8,.047);
    oval(x+.047,h+.004,z-.029,.042,.012,.036,milk);
    oval(x+.047,h+.014,z-.029,.023,.012,.021,'#ff9b1d');
    for(let i=0;i<4;i++)oval(x-.048+i*.026,h+.006,z+.061,.024,.017,.02,i%2?'#ce5c33':'#f89553');
    for(let i=-1;i<=1;i++)oval(x-.073+i*.014,h+.01,z-.017+i*.021,.027,.015,.037,leaf);
    dots(x,h+.011,z,.044,8);
  }
  function dim(x,y,z,r=.127){
    turn(x,y,z,[[r,.001,'#865030'],[r,.013,'#efb765'],[r,.024,'#996233'],[r,.075,'#e8a857'],[r,.084,'#ae7544'],[r,.09,'#edc174'],[r*.92,.09,'#ffe5a4'],[r*.92,.062,'#ab7541'],[0,.062,'#e1a560']],16);
    for(let i=0;i<4;i++){
      const a=i*TAU/4+.75,u=x+Math.cos(a)*r*.52,v=z+Math.sin(a)*r*.52;
      turn(u,y+.065,v,[[.032,0,'#dba264'],[.038,.028,milk],[.025,.052,'#ffdfb4'],[.012,.063,milk],[0,.064,'#edb883']],10,1,.14);
    }
  }
  function meat(x,y,z){
    plate(x,y,z,.16,.78);
    for(let i=0;i<5;i++){
      const u=x-.084+.042*i,h=y+.02+i*.004;
      const red=i%2?'#d5534b':'#bf3b37',fat='#ffe1c9';
      turn(u,h,z,[[.027,0,red],[.031,.009,fat],[.029,.014,red],[.024,.016,red],[0,.018,red]],11,2.36,.11);
      for(let j=-1;j<2;j++)box(u+j*.009,h+.016,z+j*.029,.032,.002,.004,fat,.44-.2*j);
    }
    for(let i=-1;i<=1;i++)oval(x+i*.029,y+.035,z-.087,.027,.026,.022,leaf);
  }
  function skewers(x,y,z){
    plate(x,y,z,.17,.65);
    for(let i=-1;i<=1;i++){
      box(x,y+.035,z+i*.053,.32,.006,.006,brass);
      for(let j=0;j<5;j++)oval(x-.11+.044*j,y+.043,z+i*.053,.025,.021,.023,j===2?leaf:i%2?'#8a3822':'#c96734');
    }
  }
  function soup(x,y,z,r=.285,clear=false){
    const h=y+.17;
    turn(x,y,z,[[r*.92,0,ink],[r,.12,steel],[r,.15,ink],[r,.166,milk],[r*1.022,.17,ice],[r*.965,.172,steel],[r*.947,.16,'#81532f'],[0,.16,'#ad5420']],24);
    // 鸳鸯锅左右汤面各一个扇面，分隔片轮廓与锅沿相接。
    for(const s of [-1,1]){
      const c=s<0&&!clear?'#b62012':'#f5ce83',a0=pts.length/3;
      vertex(x,h,z,c);
      for(let j=0;j<=13;j++){
        const a=j*Math.PI/13;
        vertex(x+s*.96*r*Math.sin(a),h,z+.96*r*Math.cos(a),c,1-.2*Math.abs(Math.cos(a)));
        if(j)idx.push(a0,a0+j,a0+j+1);
      }
      box(x+s*r,y+.108,z,.112,.026,.095,ink);
      for(let j=0;j<6;j++){
        const a=.56+j*.42,u=x+s*r*.67*Math.sin(a),v=z+r*.68*Math.cos(a);
        oval(u,h+.002,v,.035,.018,.028,s<0&&!clear?(j%2?'#fd5c20':'#6b271e'):j%2?milk:'#ad7039');
      }
      dots(x+s*r*.33,h+.003,z,r*.27,12,s<0&&!clear?'#ffac28':leaf,.012);
    }
    box(x,h,z,.009,.019,r*1.95,steel);
  }
  function service(x,y,z){
    // 堆叠陶瓷小碗、筷筒、醋壶、酱油壶。
    box(x,y,z,.57,.016,.31,ink);
    for(let i=0;i<4;i++)bowl(x-.168,y+.016+i*.021,z,.087,ice);
    tube(x,y+.016,z,.055,.158,'#794221');
    for(let i=0;i<7;i++)box(x+Math.cos(i)*.029,y+.172,z+Math.sin(i)*.029,.01,.08+i*.007,.01,brass);
    for(let j=0;j<2;j++){
      const u=x+.158,h=y+.015,v=z-.073+j*.144;
      turn(u,h,v,[[.046,0,ink],[.048,.119,'#743720'],[.025,.147,'#852523'],[.026,.159,ink],[0,.159,ink]],10);
      box(u,h+.046,v-.046,.058,.05,.005,j?milk:coral);
    }
  }
  function set(x,y,z){
    const h=bowl(x,y,z,.066,'#984123');
    dots(x,h+.001,z,.035,4);
    box(x+.095,y,z,.03,.012,.041,brass);
    for(const s of [-1,1])box(x+.095+s*.006,y+.012,z,.007,.007,.22,'#5d301e');
  }
  function machine(x,y,z){
    box(x,y,z,.54,.05,.35,ink);
    box(x,y,z+.11,.54,.45,.12,steel);
    box(x,y+.32,z,.54,.15,.35,ink);
    for(let i=0;i<3;i++){
      const u=x+(i-1)*.16;
      box(u,y+.35,z-.178,.09,.068,.01,i%2?'#ffb436':'#61abad');
      tube(u,y+.256,z-.076,.024,.064,steel);
      tube(u,y+.05,z-.076,.054,.108,milk);
      tube(u,y+.47,z,.061,.159,['#99533a','#c98651','#61341d'][i]);
      tube(u,y+.629,z,.066,.018,brass);
    }
  }
  function tray(x,y,z){
    box(x,y,z,.531,.019,.35,'#632720');
    box(x,y+.019,z,.488,.003,.321,milk);
    burger(x-.115,y+.022,z-.05);fries(x+.113,y+.022,z-.038);tea(x+.008,y+.022,z+.085);
  }
  function counter(x,y,z,w){
    // 直接接在原收银台顶面上，托盘后方留出取餐口。
    box(x,y,z+.19,w,.023,.23,'#a16839');
    for(const s of [-1,1]){
      box(x+s*(w/2-.04),y,z+.195,.042,.84,.042,'#624027');
      box(x+s*(w/2-.04),y,z-.245,.042,.84,.042,'#624027');
    }
    box(x,y+.8,z,w+.14,.097,.68,'#794629');
    box(x,y+.801,z-.344,w+.09,.028,.012,brass);
    box(x,y+.786,z-.182,w-.05,.017,.055,'#ffe59e');
    service(x+w*.28,y,z-.082);
  }
  // 墙边局限在原墙内侧，灯具下缘高于通行净空，前场和柜台间不增加障碍。
  function atmosphere(id,hw,D){
    const coffee=/cafe|tea|gongxiu/.test(id);
    const [wood,accent,wall]=coffee?['#865938','#397364','#ffe0b0']:
      /mcd|wangjie|xibei/.test(id)?['#89462b','#ce483b','#ffe4bd']:
      /hotpot|erye|shacha|yakiniku/.test(id)?['#73382a','#ac3029','#eab78d']:['#70422f','#326478','#f9d9a3'];
    const glow='#fff1b4';
    for(const s of [-1,1]){
      const x=s*(hw-.14);
      box(x,.05,D*.5,.06,3.15,D-.38,wall);
      box(x-.05*s,.05,D*.5,.06,1.04,D-.38,wood);
      for(const h of [.13,1.04,3.08])box(x-.08*s,h,D*.5,.08,.041,D-.38,brass);
      for(let z=1.7;z<D-1.2;z+=2.5){
        box(x-.06*s,1.45,z,.06,1.29,1.066,wood);
        box(x-.1*s,1.51,z,.031,1.17,.95,milk);
        box(x-.128*s,1.58,z,.022,1.03,.81,accent);
        oval(x-.148*s,2.3,z+.144,.016,.157,.151,'#ffc871',12);
        for(let j=-2;j<=2;j++)box(x-.16*s,1.58,z+j*.143,.024,.22+.238*Math.abs(Math.sin(z+j)),.144,j%2?brass:'#edc799');
        for(let j=0;j<3;j++)box(x-.06*s,.12,z+.854+j*.129,.06,2.96,.049,wood);
      }
      const a=s*Math.min(hw-.7,coffee?2.14:1.82);
      box(a,3.35,D*.5,.13,.104,D-.28,wood);
      for(const z of [2.53,5.57].filter(v=>v<D-1)){
        tube(a,2.78,z,.016,.62,ink,6);
        turn(a,2.36,z,[[0,0,glow],[.23,.045,glow],[.248,.071,brass],[.244,.107,accent],[.118,.315,accent],[.056,.342,brass],[.049,.449,brass],[0,.45,brass]],16);
        oval(a,2.425,z,.109,.13,.109,glow);
      }
      const px=s*(hw-.411),pz=D-.59;
      tube(px,.06,pz,.19,.437,milk);
      tube(px,.446,pz,.2,.04,brass);
      for(let i=0;i<9;i++)oval(px+.105*Math.cos(i*2.4),.71+.16*Math.sin(i),pz+.117*Math.sin(i*2.4),.081,.319,.088,i%2?'#45765a':leaf);
    }
    box(0,.12,D-.11,2*hw-.31,3.11,.07,wood);
    for(let j=-hw+.34;j<hw-.31;j+=.236)box(j,1,D-.166,.05,2.17,.051,'#b1794c');
    // 两侧餐具架避开中央菜单和前台，顶檐、灯槽和小器皿都合入店内同一批几何。
    if(hw>3.25)for(const s of [-1,1]){
      const cx=s*(hw-1.31),z=D-.334;
      box(cx,1.34,z+.11,1.59,1.26,.048,accent);
      for(const side of [-1,1])box(cx+side*.757,1.34,z,.056,1.26,.31,wood);
      for(const h of [1.36,1.93,2.52]){
        box(cx,h,z,1.538,.056,.326,wood);
        box(cx,h+.012,z-.167,1.515,.019,.014,brass);
        if(h>1.4)box(cx,h-.017,z-.106,1.432,.018,.029,glow);
      }
      for(let i=-2;i<3;i++){
        const u=cx+i*.276,c=[milk,accent,'#63a090','#be653a',milk][i+2];
        const y=1.416,H=i%2?.35:.29;
        turn(u,y,z,[[.091,0,c],[.114,.059,c],[.104,H-.042,c],[.071,H,c],[.082,H+.023,brass],[0,H+.025,brass]],10);
        tube(u,y+H+.023,z,.031,.036,wood,8);
        box(u,y+.102,z-.109,.111,.098,.01,i%2?milk:brass);
        box(u,y+.147,z-.116,.071,.015,.006,wood);
        if(coffee||i%2){
          const glass=coffee?'#a65726':'#334e45';
          turn(u,1.986,z,[[.062,0,glass],[.07,.226,glass],[.034,.276,glass],[.032,.365,glass],[.036,.369,brass],[.036,.396,brass],[0,.397,brass]],10);
          tube(u,2.062,z,.071,.112,i%2?milk:'#e39056',10);
        }else for(let j=0;j<3;j++){
          turn(u,1.986+j*.055,z,[[.053,0,milk],[.111,.093,milk],[.117,.107,brass],[.11,.116,milk],[.047,.022,milk],[0,.022,milk]],12);
        }
      }
    }
    for(const h of [1.28,2.71,3.18])box(0,h,D-.18,2*hw-.37,.034,.049,glow);
  }
  function dress(id,hw,D){
    atmosphere(id,hw,D);
    if(id==='sm_wangjie'){
      for(let j=0;j<5;j++){
        const u=-hw+2.4+j*(2*hw-4.8)/4,z=D-1.4;
        counter(u,1.1,z,3.5);
        for(let i=0;i<4;i++)[noodles,dim,skewers,pastry,seafood][j](u-1.21+i*.47,1.1,z-.065);
      }
      for(const x of [-6.5,-2.2,2.2,6.5])for(const z of [2.6,5.6]){
        box(x,.75,z,1.1,.009,.56,'#975737');
        sample(x,z,()=>{
          noodles(x-.27,.76,z);if(z===2.6)dim(x+.22,.76,z);else skewers(x+.22,.76,z);
          set(x-.1,.76,z-.154);tea(x+.66,.75,z+.23,x>0?1:2);
        });
      }
    }else if(id==='sm_mcd'){
      for(const [x,z] of [[-5,2.4],[-1.7,2.4],[1.7,2.4],[5,2.4],[-5,5.2],[5,5.2]]){
        sample(x,z,()=>{
          tray(x,.75,z);box(x,.75,z+.286,.22,.088,.108,ink);box(x,.832,z+.29,.13,.031,.02,milk);
        });
      }
      for(let j=-1;j<=1;j++){
        const x=j*2.84,z=D-2;
        tray(x,1.1,z-.125);machine(x-.9,1.1,z);
        box(x+.84,1.1,z,.11,.29,.16,ink); box(x+.84,1.33,z-.084,.488,.31,.062,ink);
        box(x+.84,1.35,z-.122,.435,.269,.016,'#ffc445');
        for(let k=0;k<3;k++)box(x+.8,1.4+.063*k,z-.137,.26,.02,.014,'#b02629');
      }
    }else if(id==='mx_cafe'){
      let j=0;
      for(const [x,z] of [[-2.2,2.4],[2.2,2.4],[1.9,5.6],[-2.2,5.6],[0,4],[2,7]]){
        sample(x,z,()=>{
          pastry(x-.141,.76,z,!!(j%2));latte(x+(j<3?.16:.08),.76,z);j++;
        });
      }
      const z=D-2.2;
      for(let i=0;i<3;i++)for(let j=0;j<2;j++){
        const x=Math.min(3,hw-.9)+.4*(i-1);
        pastry(x,1.05+.25*j,z,(i+j)%2===0);
      }
      for(let j=0;j<2;j++)box(Math.min(3,hw-.9),.948+j*.25,z,1.14,.022,.625,brass);
      latte(-.18,1.1,z-.09);latte(.14,1.1,z-.09);
      for(let j=0;j<3;j++){
        box(-1.8+(j-1)*.24,1.375,z-.257,.157,.093,.02,ink);
        tube(-1.8+(j-1)*.24,1.6,z,.074,.092,milk);
      }
    }else if(id==='mx_food'){
      for(const x of [-1.8,1.8])for(const z of [2.6,5.6,Math.min(7.4,D-2.9)]){
        const y=z>5.6?.8:.79;
        sample(x,z,()=>{
          if(z===2.6)seafood(x,y,z);else if(z===5.6)noodles(x,y,z);else dim(x,y,z);
          for(const s of [-1,1]){set(x-.04,y,z+s*.302);bowl(x+s*.323,y,z,.074,'#eee4b3');}
        });
      }
      counter(0,1.1,D-1.6,5.35);
      for(let j=-2;j<=1;j++)dim(.57*j,1.1,D-1.7);
    }else if(id.startsWith('s2_')){
      for(const side of [-1,1]){
        const x=side*hw*.5;
        if(id==='s2_erye'||id==='s2_xintaoxiang'){
          const u=x+.3;
          for(let z=2.4;z<D-1.6;z+=2.5){
            sample(u,z,()=>{
              soup(u,.77,z,.3,id==='s2_xintaoxiang');
              meat(u-.45,.77,z-.202);set(u+.427,.77,z-.25);
              for(let j=0;j<4;j++)oval(u+.458+(j%2)*.053,.825,z+.204+.071*Math.floor(j/2),.052,.064,.058,j%2?leaf:'#c4d960');
              plate(u+.478,.77,z+.239,.136);
            });
          }
          if(side<0){
            const su=-hw+.45;box(su,.901,D/2,.64,.147,D-3.11,steel);
            for(let z=2,j=0;z<D-2;z+=.37,j++){
              const h=bowl(su,1.048,z,.14,[clay,'#4b8339','#d99830','#7b4c2a'][j%4]);dots(su,h+.001,z,.097,12,j%2?leaf:coral);
              box(su+.134,h+.012,z,.194,.01,.02,steel);
            }
          }
        }else if(id==='s2_gongxiu'){
          for(let z=2.6;z<D-2.2;z+=2.6){
            sample(x,z,()=>{
              meat(x-.421,.77,z-.156);dim(x+.414,.77,z+.174,.105);set(x+.394,.77,z-.25);
              for(let k=0;k<3;k++)bowl(x-.444+k*.139,.77,z+.302,.06,[coral,leaf,brass][k]);
            });
            for(let j=0;j<5;j++)tube(x,1.978+j*.071,z,.13,.018,j%2?steel:brass,14);
          }
          if(side<0){service(0,1.1,D-.9);machine(.819,1.1,D-.9);}
        }else if(id==='s2_buniam'||id==='s2_taotaoju'){
          const fish=id==='s2_buniam';
          for(let z=fish?2.6:2.5;z<D-(fish?2.4:1.8);z+=fish?3:2.9){
            sample(x,z,()=>{
              if(fish){seafood(x,.77,z);noodles(x,.77,z-.356);dim(x,.77,z+.352);}
              else{dim(x-.1,.86,z);dim(x+.15,.88,z);pastry(x,.77,z-.338,true);latte(x,.77,z+.338);}
              for(const s of [-1,1])set(x+.432*s,.77,z);
            });
          }
          if(!fish&&side<0)for(let j=0;j<3;j++)dim((j-1)*.2,1+.02*j,D-1.6,.098);
        }else if(id==='s2_xibei'){
          for(let z=2.4;z<D-2.4;z+=2.6){
            const u=x-side*.2;
            for(let i=-5;i<=5;i++)box(u+i*.133,.779,z,.013,.001,.6,'#bc2925');
            for(let i=-2;i<=2;i++)box(u,.78,z+i*.133,1.5,.001,.013,'#bc2925');
            sample(x,z,()=>{
              skewers(u,.782,z);dim(u+.38,.782,z);noodles(u-.38,.782,z);
              for(const s of [-1,1])set(u+s*.648,.778,z);
            });
          }
          if(side<0){counter(0,1,D-.9,hw*2-1.54);for(let j=-2;j<=1;j++)skewers(j*.6,1,D-1.02);}
        }
      }
    }else if(id==='heytea'){
      for(const s of [-1,1]){const x=s*(hw-1.1);sample(x,1.6,()=>{tea(x-.112,1.06,1.6,s+2);pastry(x+.124,1.06,1.6,true)});}
      for(let i=0;i<6;i++)tea(.2+i*.36,1.1,D-1.2,i);
      machine(-.57,1.1,D-1.031);
    }else if(id==='minnan'){
      for(const s of [-1,1]){sample(s*1.9,2.4,()=>{dim(s*1.9,.76,2.4);tea(s*1.9+.17,.76,2.55,s+1)});}
    }else if(id==='teadiy'){
      for(const [x,z] of [[1,5.3],[2.7,6.3],[-1.7,6.4]]){tea(x+.1,.75,z-.05,Math.round(z+x));pastry(x-.055,.75,z+.109);}
    }else if(id==='shacha'){
      for(const [x,z] of [[1.4,5.2],[2.9,6.5],[-1,6.5]]){noodles(x-.06,.76,z);tea(x+.21,.76,z-.184,3);}
    }else if(id==='chuanr')skewers(-.948,.75,5.45);
    else if(id==='hotpot')meat(-1.029,.77,5.4);
    else if(id==='yakiniku')meat(-.922,.75,5.45);
  }
  function order(kind,name){
    if(name.includes('爆米花')){
      tube(0,0,0,.09,.16,coral);
      for(let i=0;i<17;i++)oval(.066*Math.cos(i*2.4),.17+.01*(i%3),.066*Math.sin(i*2.4),.023,.021,.021,milk);
      oval(0,.19,0,.06,.031,.06,milk);
    }else if(name.includes('羊肉串'))skewers(0,0,0);
    else if(name.includes('巨无霸'))tray(0,0,0);
    else if(kind==='cake')pastry(0,0,0,name!=='可颂');
    else if(kind==='pot')soup(0,0,0,.21,name.includes('菌汤'));
    else if(kind==='rice')noodles(0,0,0,true);
    else if(kind==='soup')noodles(0,0,0);
    else ({meat,fish:seafood,drink:tea,coffee:latte,dimsum:dim,burger,fries,noodle:noodles}[kind]||dim)(0,0,0);
  }
  function panel(points,c,l=1){
    const s=pts.length/3;
    for(const p of points) vertex(...p,c,l);
    for(let j=2;j<points.length;j++)idx.push(s,s+j-1,s+j);
  }
  return {setting,samples,bowl,dim,seafood,skewers,burger,panel,mesh,dress,order,noodles,tea,latte,pastry,machine,box,tube,oval,turn};
}
export function plated(T,kind,name=''){
  if(classic)return null;
  const k=kitchen(T);k.order(kind,name);return k.mesh();
}
// 地图坐标可用于在整城中复拍同机位。店铺内部用 +z 指向后厨，左手和右手坐标均保留。
function install(ctx,id,at,hw,D,host){
  const T=ctx.THREE, [x,y,z]=at(0,0),[a,,b]=at(1,0),[c,,d]=at(0,1);
  const info=(ctx.retailDining??={})[id]={at,hw,D,triangles:0};
  if(classic)return;
  const k=kitchen(T);k.dress(id,hw,D);
  const mesh=k.mesh(); mesh.name='店内餐饮 · '+id;
  mesh.matrixAutoUpdate=false;mesh.matrix.set(a-x,0,c-x,x, 0,1,0,y, b-z,0,d-z,z, 0,0,0,1);
  info.triangles=mesh.geometry.index.count/3;info.samples=k.samples;
  host.add(mesh);
  const [cx,,cz]=at(0,D*.5);
  const toggle=()=>{const p=ctx.camera.position;mesh.visible=Math.abs(p.y-y)<6&&(p.x-cx)**2+(p.z-cz)**2<48**2;};
  toggle();ctx.onFrame.push(toggle);
}
export function dressDining(ctx,o){
  for(const s of o.spots||[]){
    if(!menu.includes(s.shop?.id))continue;
    const f=s.F;
    install(ctx,s.shop.id,(u,v,h=0)=>{
      const [x,z]=o.toW(f.ox+f.tx*u+f.nx*v,f.oz+f.tz*u+f.nz*v);
      return [x,o.Y0+s.y+h,z];
    },s.u1,s.v1,o.host);
  }
}
export function dressShimao(ctx,H){
  for(const [id,{w,F}] of Object.entries(H.SHOPF)){
    if(!menu.includes(id))continue;
    install(ctx,id,(u,v,h=0)=>{const [x,z]=H.toW(...F.p(u,v));return [x,H.Y0+F.y+h,z]},w.hw,w.D,ctx.scene);
  }
}
