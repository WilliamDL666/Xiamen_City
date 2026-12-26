// 本部 3 号楼 4 层，参考院方 https://www.xmuzsh.cn/info/12862/1264513.htm。
// 以下诊间顺序与体检流程只为游戏布置。
import {makeToy} from './toy.js?v=1012';
import {compactFigure} from './street_twin.js?v=1012';
import {bounce} from './arcade_kit.js?v=1012';

export function buildExam(ctx,I,room){
  const {box:b,sign,beam,plant,panel,stop,person,turn,tube:t}=I,T=ctx.THREE;
  const teal='#188783',blue='#194c66',navy='#1d3446',sea='#87c5cc',mint='#c3e1da',oak='#e0b484',
    bronze='#ba855b',metal='#94a8af',white='#fffdf8',ivory='#f6f3e8',ash='#d5dedd',lime='#b2e9cf';
  const H=3.87,pi=Math.PI,points=[];
  const point=(id,x,z,label,r=1.64)=>points.push({id,x,z,label,r});
  const pad=(x,y,z,w,d,c,k=1)=>panel([[x-w/2,y,z-d/2],[x+w/2,y,z-d/2],[x+w/2,y,z+d/2],[x-w/2,y,z+d/2]],c,k);
  const shade=(x,z,w,d)=>turn(x,.023,z,[[w*.79,0,'#edece1'],[w*.47,.001,'#a4baba'],[0,.003,'#74888b']],18,d/w);
  function wall(x,z,w,d){
    b(x,0,z,w,H,d,white);stop(x,z,w,d,4);
    for(const [y,h,c] of [[0,.12,metal],[.12,.82,mint],[.94,.057,teal],[1.032,.018,oak],[3.77,.091,ash]])
      b(x,y,z,w+.022,h,d+.022,c);
    const axis=w>d;
    for(let j=-Math.max(w,d)*.5+1;j<Math.max(w,d)*.5;j+=1.18)
      b(x+(axis?j:0),.12,z+(axis?0:j),axis?.011:w+.025,H-.12,axis?d+.025:.011,'#d9dbd2');
  }
  pad(0,.006,0,30,22,'#d1d7d0');pad(0,H,0,30,22,'#c0cbcb');
  for(let x=-14.5;x<15;x++)for(let z=-10.5;z<11;z++){
    pad(x,.01,z,.985,.985,(x+z)%4?'#eeede4':'#e8eae2');
    pad(x,H-.008,z,.985,.985,'#f0f0ec');
    if((x-.5)%3===0&&(z-.5)%3===0){
      pad(x,H-.018,z,1.528,.682,metal);
      pad(x,H-.022,z,1.432,.61,white,1.34);
    }
  }
  for(const s of [-1,1]){
    wall(0,11.11*s,30,.22);wall(15.11*s,0,.22,22);
    pad(0,.017,s*10,30,.091,'#b2c3b9');pad(s*14,.017,0,.09,22,'#b2c3b9');
    pad(s*3.59,.017,4.51,.112,12.23,sea);
    pad(s*7.796,.017,-1.61,8.53,.112,sea);
    for(let i=0;i<3;i++){
      const z=1.21+3.227*i;
      b(14.891*s,1.218,z,.17,2.284,3.19,oak);
      b(14.781*s,1.279,z,.062,2.142,3.049,'#b1d4db');
      for(let j=0;j<9;j++)b(14.722*s,1.325+j*.238,z,.076,.068,3.042,white);
    }
  }
  // 两侧检查间，直接步行通过双米宽门。前室两条色带引导至候检区。
  for(const s of [-1,1]){
    wall(s*4.525,-7,.18,8);wall(s*6.645,-3,4.192,.178);wall(s*12.873,-3,4.238,.178);
    b(s*9.755,2.456,-3,2.13,H-2.456,.18,white);
    for(const j of [-1,1])b(s*9.755+j,0,-3,.108,2.491,.233,oak);
    b(s*9.755,2.453,-3,2.106,.068,.236,oak);
    sign(s*9.755,2.704,-2.885,4.09,.562,s<0?'01   一般检查':'02   诊查室',blue,white,0,s<0?'MEASUREMENTS':'EXAMINATION');
    b(s*11.574,0,-2.854,1.687,2.413,.065,'#e0bc97');
    b(s*11.183,1.223,-2.8,.361,.81,.084,sea);
    b(s*11.043,.894,-2.744,.054,.25,.042,metal);
    // 诊柜、台下门与消毒用品。
    const x=s*9.56;
    b(x,0,-10.45,8,.864,.788,'#b8ced0');b(x,.85,-10.45,8.157,.076,.914,white);
    stop(x,-10.45,8.177,1);
    for(let i=-5;i<=5;i++){
      const u=x+.698*i;
      b(u,.09,-10.041,.669,.688,.046,ivory);b(u,.64,-10.009,.194,.035,.022,metal);
      if(i%2===0){
        t(u,.928,-10.42,.083,.233,white);t(u,1.029,-10.42,.085,.079,teal);
        t(u,1.16,-10.42,.056,.03,sea);b(u,1.19,-10.412,.026,.044,.103,metal);
      }else for(let j=-1;j<=1;j++)b(u+j*.168,.928,-10.455,.151,.235+.061*j,.365,[sea,teal,white][j+1]);
    }
    sign(x,1.699,-10.964,4.85,.542,s<0?'健康体检   ·   身高  体重  血压':'健康体检   ·   诊查',ivory,teal);
    // 候诊椅
    for(const z of [1.764,3.323]){
      const u=9.565*s;shade(u,z,5.07,.789);stop(u,z,4.99,.757,1);
      b(u,.314,z,4.735,.088,.094,metal);
      for(let j=-3;j<=3;j++){
        const x=u+.707*j,c=j===-3?'#b1d9c9':'#488497';
        b(x,.4,z,.646,.076,.534,c);b(x,.473,z+.231,.623,.437,.079,c);
        for(const k of [-1,1]){
          b(x+.32*k,.466,z+.148,.03,.161,.04,metal);
          b(x+.32*k,.612,z,.034,.034,.433,metal);
        }
        if(j%3===0)b(x,.015,z,.083,.388,.54,metal);
        if((j===1||j===-2)&&z<2)person(x,z,7+j,pi,true,0);
      }
    }
    plant(s*12.837,0,2.476,1.29);stop(s*12.837,2.476,1.11,1.11);
  }
  const toy=makeToy(T,{lo:true});
  const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.78});bounce(mat,.87);
  function staff(x,z,doctor=false){
    const a=toy.chibi({av:1,face:doctor?'oval':'heart',hairStyle:doctor?'side':'bun',hairColor:'#302527',
      skin:'#f6d1b7',glasses:doctor?'gold':null,top:doctor?'blazer':'shirt',topColor:doctor?white:'#88d5d4',
      bottom:'pants',bottomColor:doctor?blue:'#b9d8dc',shoeColor:white});
    a.userData.pose('idle',0);a.updateMatrixWorld(true);
    const obj=new T.Mesh(compactFigure(T,a.userData.inner,true),mat);
    obj.position.set(x,.024,z);I.root.add(obj);a.userData.disposeRig?.();
  }
  function pc(x,y,z){
    b(x,y,z,.236,.023,.19,metal);b(x,y,z,.052,.211,.047,navy);
    b(x,y+.154,z,.587,.349,.048,navy);b(x,y+.168,z-.03,.538,.314,.012,sea);
    b(x,y+.307,z+.029,.089,.033,.02,mint);b(x,y,z-.2,.388,.022,.116,metal);
    b(x+.444,y,z+.165,.16,.071,.19,blue);b(x+.444,y+.071,z+.165,.132,.012,.088,mint);
  }
  // 接待台与报告打印。
  b(0,.02,-3.7,5.782,1.022,.943,teal);shade(0,-3.7,6.12,1.26);
  b(0,1.042,-3.7,5.93,.083,1.081,ivory);
  for(let i=-21;i<=21;i++)b(i*.132,.135,-3.186,.063,.894,.056,oak);
  sign(0,.357,-3.139,3.92,.469,'体检接待',blue,white,0,'HEALTH CHECK-IN');
  pc(-.593,1.128,-3.635);pc(1.276,1.128,-3.635);staff(-1.029,-4.637);
  stop(0,-4.109,6.047,2.218);point('checkin',0,-2.036,'体检登记',2.255);
  for(const s of [-1,1]){
    plant(s*3.418,0,-3.641,1.11);stop(s*3.418,-3.641,.821,.821);
    t(s*2.078,3.398,-3.671,.021,.464,metal);
  }
  b(0,2.562,-3.671,6.25,.836,.184,blue);
  sign(0,2.595,-3.565,6.103,.769,'3号楼  4F    健康医学中心',blue,white,0,'HEALTH MANAGEMENT CENTER');
  // 接待台后方的档案柜、锁柜和台后工作区
  for(let i=-5;i<=5;i++){
    const x=i*.664;
    b(x,.025,-10.593,.652,2.486,.586,ash);
    for(let j=0;j<3;j++){
      b(x,.102+j*.784,-10.287,.637,.759,.028,ivory);
      b(x+.233,.522+j*.784,-10.247,.057,.099,.054,metal);
      sign(x,.603+j*.784,-10.257,.199,.082,'A'+(17+i+j*11),blue,white);
    }
  }
  stop(0,-10.541,7.491,.865);
  for(let i=-1;i<=1;i++){
    const x=8.791+i*1.378,z=6.353;
    b(x,0,z,1.018,1.927,.671,white);b(x,.209,z+.344,.911,1.619,.065,teal);
    b(x,1.059,z+.393,.772,.562,.052,mint);
    sign(x,1.126,z+.426,.732,.432,'报告打印',blue,white,0,'PRINT');
    b(x,.811,z+.449,.867,.052,.265,ash);
    b(x,.473,z+.388,.538,.135,.043,navy);b(x,.457,z+.458,.385,.017,.112,white);
    t(x,.015,z,.575,.07,metal,12,.72);stop(x,z,1.164,1.114);shade(x,z,1.25,.986);
  }
  sign(8.791,2.389,6.353,4.336,.557,'自助报告区',teal,white,0,'SELF SERVICE');
  for(const s of [-1,1])t(8.791+s*1.763,2.941,6.353,.022,.911,metal);
  point('report',8.791,7.922,'打印体检报告',2.261);
  // 量身高体重的电子立秤与上臂式血压计，留出站立位置。
  b(-11.318,.011,-7.644,1.03,.133,.849,metal);b(-11.318,.147,-7.644,.929,.032,.736,sea);
  for(const s of [-1,1])b(-11.318+s*.165,.181,-7.644,.137,.012,.31,ash);
  b(-11.318,.156,-8.036,.142,2.185,.158,metal);
  b(-11.318,2.295,-7.719,.353,.156,.817,teal);
  b(-11.318,1.366,-7.963,.529,.321,.163,blue);
  sign(-11.318,1.389,-7.874,.505,.276,'身高 · 体重',navy,lime,0,'cm     kg');
  stop(-11.318,-7.73,1.118,1.046);shade(-11.318,-7.73,1.36,1.192);
  b(-8,.706,-7.446,2.68,.071,.868,white);
  for(const s of [-1,1])b(-8+s*1.188,0,-7.446,.09,.709,.782,metal);
  b(-7.96,.783,-7.446,.811,.151,.627,teal);
  b(-8.527,.782,-7.465,.419,.432,.242,white);
  sign(-8.527,.877,-7.337,.377,.284,'血压',navy,lime,0,'mmHg');
  for(let j=0;j<18;j++){
    const a=pi*j/9,v=pi*(j+1)/9;
    beam(-7.891,1.102+.19*Math.sin(a),-7.444+.19*Math.cos(a),-7.891,1.102+.19*Math.sin(v),-7.444+.19*Math.cos(v),.066,white,7);
  }
  stop(-8,-7.446,2.777,.976);point('measure',-9.636,-6.021,'做一般检查',2.4);
  // 诊查床、床旁帘、医生工作桌。
  b(12.46,.453,-7.724,1.012,.172,2.43,metal);b(12.46,.627,-7.724,.976,.184,2.406,mint);
  b(12.46,.814,-8.584,.792,.117,.427,white);stop(12.46,-7.724,1.06,2.509);
  for(const s of [-1,1])for(const i of [-1,1])t(12.46+s*.386,.024,-7.724+i*1.048,.046,.435,metal);
  beam(11.466,3.797,-9.19,11.466,3.797,-6.34,.03,metal);
  for(let i=0;i<16;i++)b(11.466+.07*(i%2),.27,-9.19+i*.077,.126,3.498,.086,i%2?sea:mint);
  stop(11.49,-8.59,.21,1.243);
  b(8.347,.748,-7.781,2.967,.085,1.128,oak);b(8.347,.127,-7.781,2.854,.646,.242,ash);
  for(const s of [-1,1])b(8.347+s*1.343,0,-7.781,.079,.77,.909,metal);
  pc(7.854,.839,-7.781);staff(8.708,-8.783,true);stop(8.347,-8.191,3.03,2.153);
  t(9.318,.832,-7.891,.081,.128,blue);
  for(let i=-1;i<=1;i++)t(9.318+i*.032,.954,-7.891,.009,.077,[navy,teal,metal][i+1]);
  // 交通核与大厅出口
  for(const x of [-10.464,-7.528]){
    b(x,0,10.824,2.523,2.8,.217,metal);b(x,0,10.689,2.205,2.596,.092,navy);
    for(const s of [-1,1])b(x+s*.546,.025,10.641,1.058,2.509,.07,'#c6d2d6');
    sign(x,2.846,10.696,1.127,.271,'▲   04',navy,lime,pi);
    b(x-1.187,1.06,10.642,.121,.289,.057,blue);
  }
  sign(-9,3.196,10.681,4.185,.467,'直达电梯',blue,white,pi,'ELEVATOR');
  stop(-9,10.786,5.657,.489);point('lift',-9,9.063,'乘坐电梯',2.24);
  for(const s of [-1,1]){
    b(s*1.342,0,10.842,2.682,2.76,.131,metal);b(s*1.342,.078,10.743,2.566,2.593,.118,'#bcdade');
    b(s*1.342,.968,10.665,2.674,.164,.046,teal);
  }
  sign(0,2.827,10.662,4.702,.591,'出口    返回院区',teal,white,pi,'EXIT');
  point('exit',0,9.983,'返回院区',1.568);
  return {spawn:[0,8,pi],bounds:[-14.5,-10.5,14.5,10.5],points};
}
