import {skyTrim} from './finish_home.js?v=1012';
import {club} from './dijing_club.js?v=1012';
import {skyHome, studio, living, stations} from './dijing_living.js?v=1012';
import {kitchen} from './retail_food.js?v=1012';
import {inlay} from './interior_inlay.js?v=1012';

// 两层分批，沿用房间局部坐标、原有家具触发器与镜面。进楼前只登记橱柜碰撞。
export function detailRooms({ctx,G,THREE:T,Yf,U0,UC,HH,ht,R,hs,LZ,KX,DX,DZ,RTX,RTZ,TTX,TTZ,TBX,TBZ,BDZ,px0,px1,pz0,pz1,blk}) {
  blk(-7.04,-6.1,-20.84,-13.06);
  for(let s of [-1,1])blk(4.441*s-.404,4.441*s+.404,LZ+.773,LZ+1.549);
  let built=false;
  const floors=[];
  function furnish(){
    const pi=Math.PI,half=pi/2;
    const {panel:p,flush}=inlay(T,({tile,grad,circle,fill,grain})=>{
      tile(12,()=>{
        grad('#18273c','#102443','#0c1d32');
        for(let i=0;i<630;i++){
          const x=i*137.186%512,y=(i*i*13.37)%512;
          if(i%13===0)circle(x,y,3.8,'#98baff51');
          circle(x,y,.32+i%7*.16,i%4?'#d9efff':'#ffdc99');
        }
      });
      tile(13,()=>{grad('#82412e','#b6774a','#66372a');
        for(let j=0;j<32;j++){fill('#1e15245e',0,16*j,512,3);fill('#ffb46a70',0,16*j+3,512,1)}grain(19000)});
      tile(14,q=>{
        grad('#342935','#25283b','#151c2c');
        for(let y=0;y<512;y+=42)for(let x=y%84===0?0:-24;x<536;x+=48){
          q.beginPath();
          for(let i=0;i<=6;i++)q.lineTo(x+26*Math.sin(i*pi/3),y+26*Math.cos(i*pi/3));
          q.strokeStyle=(x+y)%6?'#755160':'#3f667b';q.lineWidth=2;q.stroke();
        }
      });
      tile(15,()=>{grad('#ffd58d','#ca9875','#6d453f','#392b31');
        for(let x=0;x<512;x+=84){fill('#291b2b40',x,0,2,512);fill('#fff6e533',x+2,0,1,512)}grain(14000)});
    });
    const k=kitchen(T),{box:b,tube:c,oval:o,turn:v}=k;
    const gold='#dca568',pale='#ffe4ab',lit='#fff1bc',silk='#f7ecd6',sea='#25505b',wood='#865038',oak='#532f29',ink='#142337',blue='#466788',dark='#101827',pink='#fa86b2',ice='#85e7ff';
    const rug=(i,x,z,w,d,y=.044)=>p(i,x,y,z,w,d,0,true);
    function finish(y){
      const group=new T.Group();group.position.y=y;group.name=y?'帝景苑 · 休闲层':'帝景苑 · 起居层';
      if(skyHome)skyTrim(group,plan,y?stations(hs):null);
      group.add(k.mesh(true));flush(group);floors.push(group);G.add(group);
    }
    function halo(x,y,z,r,col,w=.035){
      v(x,y,z,[[r-w,0,col],[r,0,col],[r,w,col],[r-w,w,col],[r-w,0,col]],48);
    }
    function shade(x,y,z,ceiling,r=.26,coat=sea){
      c(x,y+.25,z,.012,ceiling-y-.25,gold,6);
      c(x,ceiling-.05,z,.1,.05,oak);
      v(x,y,z,[[0,.05,lit],[r*.94,.03,lit],[r,.015,pale],[r,.047,gold],[r*.76,.21,coat,1.4],[r*.29,.29,coat],[r*.19,.32,gold],[0,.32,gold]],18);
      o(x,y+.04,z,r*.65,.08,r*.65,lit,10);
    }
    function recess(x,z,w,d,h,col=wood,glow=lit){
      for(let j of [-1,1]){
        for(let [gap,t,y,tint] of [[0,.14,.19,col],[.1,.045,.145,glow],[.18,.032,.103,gold]]){
          b(x,h-y,z+j*(d/2-gap),w+t-gap*2,y,t,tint);
          b(x+j*(w/2-gap),h-y,z,t,y,d-t-gap*2,tint);
        }
      }
    }
    function hanging(x,z,r,y,h,n){
      halo(x,y,z,r,gold,.052);halo(x,y-.017,z,r-.023,lit,.026);
      for(let j=0;j<n;j++){
        const a=j*pi*2/n,u=x+r*Math.sin(a),t=z+r*Math.cos(a),d=.15+.25*Math.pow(Math.cos(3*a),2);
        if(j%4===0)c(u,y,t,.008,h-y,gold,5);
        c(u,y-d,t,.021,d,gold,6);o(u,y-d,t,.04,.097,.04,lit);
      }
    }
    function towels(x,y,z,col=sea){
      for(let j=0;j<3;j++){
        b(x,y+.071*j,z,.38,.068,.29,j===1?col:silk);
        b(x,y+.012+.071*j,z,.384,.011,.24,gold);
      }
    }
    function flask(x,y,z,col,h=.19){
      v(x,y,z,[[.041,0,col],[.045,h*.68,col,1.3],[.026,h*.84,col],[.021,h*.86,gold],[.021,h,oak],[0,h,gold]],9);
      c(x,y+h*.32,z,.046,h*.29,silk,9);
    }
    function foliage(x,y,z){
      v(x,y,z,[[.085,0,gold],[.12,.1,sea],[.105,.24,blue],[.055,.3,gold],[0,.305,oak]]);
      for(let i=0;i<9;i++){
        const a=2.4*i,dx=Math.cos(a)*.17,dz=Math.sin(a)*.17,h=.45+.048*(i%4);
        v(x,y,z,[[.009,.29,sea],[.007,h,sea,1,dx,dz]],4);
        o(x+dx,y+h,z+dz,.072,.037,.05,i%3?'#639274':pink);
      }
    }
    function frame(id,x,y,z,w,h,a=0){
      const sn=Math.sin(a),cs=Math.cos(a);
      b(x,y-h/2-.07,z,w+.14,h+.14,.065,oak,a);
      b(x+sn*.038,y-h/2-.034,z+cs*.038,w+.07,h+.068,.016,gold,a);
      p(id,x+sn*.05,y,z+cs*.05,w,h,a);
      b(x+sn*.091,y+h/2+.13,z+cs*.091,w*.68,.041,.055,pale,a);
    }
    // 玄关和临海会客厅。中心圆毯织纹、低位扶手滚边与黄铜灯饰。
    for(const s of [-1,1]){
      p(7,s*3.92,HH/2,4.046,3.91,HH-.06);
      frame(s>0?0:1,s*3.95,2.21,4.13,2.82,1.98);
      for(let n of [2.03,5.78])b(n*s,.1,4.094,.043,HH-.25,.064,pale);
    }
    for(let r of [2.94,3.04,4.46,4.56])halo(0,.035,LZ,r,r<4?gold:sea,.019);
    for(let i=0;i<40;i++){
      const a=i*pi/20;
      b(3*Math.sin(a),.038,LZ+3*Math.cos(a),.068,.012,.064,sea,a+pi/4);
    }
    // 嵌在木饰面中的连续弧形隔条，滑过沙发弧背。
    for(let j=0;j<66;j++){
      let a=pi+.623+j*(pi-1.246)/65;
      b(Math.cos(a)*4.969,.024,LZ+Math.sin(a)*4.969,.049,.70,.062,j%6===0?gold:wood,half-a);
    }
    for(let j=0;j<28;j++){
      const a=pi+.643+j*(pi-1.286)/27;
      b(Math.cos(a)*4.987,.069,LZ+Math.sin(a)*4.987,.355,.028,.03,pale,half-a);
    }
    for(let s of [-1,1]){
      const x=4.441*s,z=LZ+1.156;
      v(x,0,z,[[.329,0,gold],[.328,.05,oak],[.155,.256,wood],[.245,.509,gold],[.438,.527,oak],[.438,.562,gold],[0,.567,silk]],24);
      foliage(x,.568,z);k.latte(x+.27,.569,z+.127);
      shade(x,2.54,z,HH,.331,sea);
    }
    // 侧面的茶席、西餐长桌与圆桌器皿分开，不盖过可旋转的转盘。
    rug(2,TTX,TTZ,3.45,3.03);rug(3,DX,DZ,4.22,7.54);
    rug(2,RTX,RTZ,5.36,5.36);
    hanging(TTX,TTZ,.75,HH-1.47,HH,16);
    for(let i=0;i<10;i++){
      const a=i*pi/5,x=RTX+Math.cos(a)*1.32,z=RTZ+Math.sin(a)*1.32;
      v(x,.784,z,[[.1,0,gold],[.16,.021,silk],[.15,.029,sea],[0,.025,silk]],14);
      b(x+.21*Math.sin(a),.796,z-.21*Math.cos(a),.235,.019,.038,oak,-a);
    }
    rug(2,DX,DZ,.54,5.5,.782);
    for(let s of [-1,1])for(let t of [-2.1,-.7,.7,2.1]){
      const x=DX+s*.7,z=DZ+t;
      c(x,.792,z,.134,.005,gold,16);c(x,.799,z,.121,.008,silk,16);
      b(x,.81,z,.16,.014,.08,sea,.25);b(x,.825,z,.04,.006,.074,gold,.25);
      for(let j of [-.21,.21])b(x,.786,z+j,.24,.009,.017,gold);
    }
    // 厨房收纳墙、嵌入式双烤箱、水槽、瓷器架。门洞 -12.6 到 -10.6 留空。
    const kz=-16.95;
    b(-6.23,0,kz,.18,HH,7.76,oak);
    p(7,-6.33,HH/2,kz,7.76,HH,-half);
    b(-6.57,.05,kz,.74,.84,7.76,oak);b(-6.58,.89,kz,.82,.071,7.84,silk);
    p(5,-6.365,1.41,kz,7.59,.92,-half);
    b(-6.59,1.81,kz,.52,1.33,7.77,oak);
    for(let j=0;j<10;j++){
      const z=kz+(j-4.5)*.77;
      b(-6.96,.15,z,.042,.68,.758,j%2?wood:'#91593e');
      b(-6.995,.745,z,.04,.033,.32,gold);
      if(j<3||j>6)b(-6.86,1.855,z,.04,1.247,.757,sea);
      else for(let a of [1.87,2.5]){
        b(-6.889,a,z,.07,.034,.77,gold);
        for(let m=-1;m<2;m++)v(-6.925,a+.034,z+.19*m,[[.056,0,silk],[.083,.145,m===0?sea:silk],[.085,.15,gold],[0,.146,silk]],12);
      }
    }
    for(let h of [.09,1.8,3.16])b(-6.926,h,kz,.081,.035,7.74,lit);
    for(let y of [.97,1.69]){
      b(-6.69,y,-19.82,.61,.71,.99,ink);b(-7.007,y+.07,-19.82,.03,.43,.87,'#354c59');
      b(-7.038,y+.52,-19.82,.055,.041,.87,gold);
      for(let j of [-.32,.32])o(-7.024,y+.628,-19.82+j,.024,.052,.052,silk);
    }
    b(-6.67,.961,-16.31,.48,.012,1.07,blue);b(-6.67,.973,-16.31,.42,.01,1,ink);
    c(-6.387,.961,-16.32,.023,.36,gold);b(-6.54,1.31,-16.32,.337,.03,.05,gold);
    for(let i=0;i<4;i++)flask(-6.58,.965,-14.86+.132*i,sea,.18+.03*i);
    foliage(-6.59,.961,-13.46);k.latte(-6.74,.961,-18);k.pastry(-6.71,.962,-18.5);
    rug(2,-8.01,kz,1.21,7.36);rug(3,KX,-9,6.82,3.72);
    for(let j=0;j<37;j++)b(KX-2.5+j*.139,.096,-8.178,.056,.737,.04,wood);
    b(KX,.83,-8.15,5.13,.026,.051,lit);recess(KX,-9,6,2.83,HH);
    for(let s of [-1,1])hanging(KX+s*1.61,-9,.51,HH-1.84,HH,12);
    // 私人影厅。软包折边、吸音木条、低位引导灯和独立放映机，不遮挡播放面。
    rug(12,0,-10.72,9.16,7.78,HH-.21);
    recess(0,-10.72,9.32,7.94,HH,ink,pale);
    rug(4,0,-10.87,9.43,7.99);
    for(let s of [-1,1]){
      b(4.54*s,.05,-10.83,.047,.011,7.57,gold);
      for(let j=0;j<14;j++)b(4.54*s,.066,-7.34-j*.526,.064,.006,.22,pale);
      for(let a of [3.15,4.59,5.28]){
        b(s*a,.055,-6.437,.105,HH-.31,.12,oak);
        b(s*a,.19,-6.504,.038,HH-.65,.016,pale);
      }
      for(let j=0;j<11;j++)b(s*(3.85+j*.122),.21,-6.392,.058,2.68+1.86*Math.sin(.28*j),.13,blue);
      for(let j=0;j<3;j++){
        const x=s*(.58+1.22*j);
        b(x,4.28,-6.282,1.12,.42,.067,ink);
        for(let t=0;t<7;t++)b(x-.45+t*.15,4.315,-6.32,.033,.35,.024,blue);
      }
      b(s*1.92,.562,-6.56,1.74,.071,.36,ink);
      for(let j=0;j<16;j++)b(s*1.92-.74+j*.1,.58,-6.745,.043,.013,.01,j<10?gold:blue);
      p(8,5.485*s,HH-.95,-10.74,7.7,1.19,-s*half);
    }
    c(0,HH-.96,-13.38,.049,.96,ink);
    b(0,HH-1.21,-13.38,.82,.27,.65,dark);b(0,HH-1.21,-13.38,.825,.03,.654,gold);
    for(let j=0;j<9;j++)b(-.34+j*.035,HH-1.124,-13.043,.015,.104,.019,blue);
    for(let [z,r,col] of [[-13.045,.135,ink],[-13.018,.109,blue],[-12.99,.073,ice]])o(.18,HH-1.066,z,r,r,.044,col,14);
    k.latte(.37,.424,-10.52);k.pastry(-.37,.424,-10.52);
    for(let j=0;j<5;j++)b(.08,.434,-10.29-j*.037,.083,.01,.023,blue);
    const studyZ=-hs+3.6;
    recess(0,studyZ,7.78,4.59,HH);
    hanging(0,studyZ,1.25,HH-1.12,HH,32);
    rug(2,0,studyZ-.3,4.62,3.36);
    for(let i=0;i<10;i++){
      b(-4.95+i*1.1,3.65,-hs+.52,1.08,.75,.16,oak);
      p(7,-4.95+i*1.1,4.025,-hs+.608,1.055,.725);
      b(-4.95+i*1.1,3.6,-hs+.65,1.08,.045,.039,pale);
    }
    // 卧室沿浴室实墙收口，预留与衣柜、阳台和浴缸间的走道。
    p(8,12.2,HH*.5,-16.47,6.96,HH-.11);
    if(skyHome)frame(0,13.49,2.22,-16.39,2.94,2.24);
    else frame(0,12.19,2.25,-16.39,5.12,2.86);
    for(let j of [-1,1]){
      b(12.2+j*3.27,.15,-16.33,.08,HH-.3,.11,gold);
      shade(12.2+j*2.986,1.87,-16.17,HH,.162,oak);
      p(7,6.182,2.4,BDZ+j*2.96,1.4,4.75,half);
      for(let n=0;n<12;n++){
        const z=BDZ+j*(2.256+n*.111);
        b(6.209,.13,z,.048,4.51,.061,n%3?oak:wood);
      }
      for(const d of [2.24,3.535]){
        b(6.258,.127,BDZ+j*d,.108,4.512,.046,gold);
        b(6.305,.343,BDZ+j*d,.029,4.111,.032,pale);
      }
      b(6.204,.125,BDZ+j*1.724,.039,4.415,.912,wood);
      for(let n=-2;n<=2;n++)b(6.231,.14,BDZ+j*1.724+n*.17,.051,4.41,.014,gold);
      for(const y of [1.385,1.819,1.899])c(6.65,y,BDZ+j*1.65,.205,.018,gold,12);
      for(let n=0;n<10;n++){
        const a=n*Math.PI/5;
        c(6.65+.198*Math.cos(a),1.395,BDZ+j*1.65+.198*Math.sin(a),.008,.427,gold,5);
      }
    }
    recess(11.39,BDZ,9.26,6.76,HH);hanging(11.95,BDZ,1.08,HH-1.53,HH,32);
    hanging(11.95,BDZ,.785,HH-1.87,HH,24);
    rug(2,8.89,BDZ,5.25,4.79);
    // 洗浴更衣，背板只铺镜子后方，镜面仍由原有实时反射绘制。
    p(5,11.35,HH/2,-16.715,5.32,HH-.04,pi);
    for(let x of [9.39,11.2,13.01]){
      b(x,1.23,-16.779,.101,1.27,.075,gold);b(x,1.3,-16.828,.072,1.14,.039,lit);
      for(let j=0;j<3;j++)flask(x-.12+j*.117,.906,-17.12,j===0?wood:sea,.117+.05*j);
    }
    for(let j=0;j<6;j++){
      const x=9.54+j*.66;
      b(x,.14,-17.32,.637,.667,.033,sea);b(x,.695,-17.35,.3,.023,.032,gold);
    }
    b(11.2,.072,-17.337,3.96,.041,.04,pale);
    rug(2,11.2,-18.12,4.06,1.25);rug(3,TBX,TBZ,2.2,3.4);
    recess(11.7,-19.43,7.11,4.31,HH);
    for(let x of [9.62,12.78])shade(x,2.91,-17.34,HH,.18,wood);
    towels(10.94,.91,-16.924);
    b(TBX,.66,TBZ+.41,1.08,.048,.3,wood);
    flask(TBX+.26,.714,TBZ+.42,sea);
    c(TBX-.27,.71,TBZ+.41,.071,.129,silk);o(TBX-.27,.856,TBZ+.41,.023,.051,.023,pale);
    // 泳池浅色石材压顶，贴合池壁的铜条与防滑柚木带
    const pz=(pz0+pz1)/2,len=pz1-pz0;
    for(let [x,s] of [[px0,-1],[px1,1]]){
      b(x+s*.18,.009,pz,.36,.022,len+.72,silk);b(x+s*.034,.032,pz,.05,.008,len,gold);
      b(x,-.176,pz,.022,.176,len,sea);
      for(let j=0;j<11;j++)b(x+s*(.41+j*.075),.012,pz,.071,.017,len+.59,j%3?wood:oak);
    }
    for(let z of [pz0-.18,pz1+.18])b((px0+px1)/2,.009,z,px1-px0,.022,.36,silk);
    for(let j=0;j<29;j++){
      const z=pz0+.29+j*(len-.58)/28;
      b(px0+1.34,HH-.236,z,8.18,.184,.149,wood);
      if(j%4===0)b(px0+1.34,HH-.258,z,7.98,.028,.033,pale);
    }
    for(let i=0;i<5;i++)towels(px0-1.52,.407,pz0+3.6+i*3,blue);
    const plan={k,rug,p,frame,shade,recess,halo,foliage,flask,hanging,towels,hs,ht,R,LZ,DX,DZ,KX,RTX,RTZ,TBX,TBZ,BDZ,TTX,TTZ,px0,px1,pz0,pz1};
    if(skyHome)living(plan,HH,false);
    finish(0);

    const H=UC-U0;
    // 客用楼层：电梯、南北走廊、棋室与临窗调饮台
    rug(4,0,6.13,13.61,2.28);
    for(let s of [-1,1]){
      p(8,s*3.9,H/2,4.051,3.94,H-.05);
      frame(s>0?5:6,3.8*s,2.17,4.16,2.94,2.21);
      frame(s>0?0:6,3.84*s,2.03,7.79,3.83,1.69,pi);
      p(7,3.87*s,H/2,7.863,4.85,H-.08,pi);
    }
    recess(0,6.1,13.1,3.35,H);
    for(let x of [-5,-2.5,0,2.5,5])shade(x,H-.86,6.06,H,.26,wood);
    rug(2,-9.6,4.5,4.94,4.85);
    hanging(-9.6,4.5,1,H-1.4,H,24);shade(-9.6,H-1.77,4.5,H,.42);
    p(8,-7.53,H/2,7.86,2.2,H-.07,pi);
    frame(1,-7.53,2.05,7.77,1.69,2.34,pi);
    for(let j=0;j<3;j++)shade(-13-j*.35,2.4+j*.31,5.42,H,.19,wood);
    b(8.284,.083,-1,.029,.916,6.4,sea);
    for(let j=0;j<42;j++)b(8.311,.08,-4.14+j*.153,.052,.91,.046,wood);
    b(8.346,.957,-1,.02,.05,6.36,pale);
    for(let j=0;j<5;j++){
      shade(8,2.15+(j%2)*.25,-3.54+j*1.28,H,.235,sea);
      if(j<3)k.tea(8,1.094,-1.91+j*1.09,j);
    }
    rug(4,9.35,-1,2.46,7.13);recess(7.99,-1,2.91,7.4,H);
    foliage(8,1.092,1.68);
    // 桑拿间的木百叶、热石与备巾
    for(let j=0;j<3;j++){
      p(13,-12.653,1.83,-10.66-j*3.28,3.258,1.83,-half);
      b(-12.709,.93,-10.66-j*3.28,.06,1.75,.071,oak);
      towels(-13.055,.92,-11.4-2.9*j,wood);
    }
    for(let [x,y] of [[-12.76,2.61],[-13.416,.757],[-14.12,.338]]){
      b(x,y,-14,.05,.071,9.94,pale);b(x,y+.061,-14,.056,.035,9.94,wood);
    }
    for(let i=0;i<14;i++)b(-12.83-i*.284,2.685,-13.49,.145,.102,10.33,wood);
    for(let z of [-10.4,-13.4,-16.4])shade(-13.27,1.92,z,2.77,.186,wood);
    v(-13.7,.46,-10.22,[[.14,0,oak],[.196,.276,wood],[.172,.28,gold],[.17,.092,oak],[0,.08,sea]]);
    for(let y of [.53,.69])halo(-13.7,y,-10.22,.15+.16*(y-.46),gold,.018);
    // 衣帽间的古铜柜框、皮具、丝巾、首饰托盘
    for(let i=0;i<10;i++){
      const z=-20.97+i*1.26;
      b(-7.306,.104,z-.63,.065,2.91,.052,oak);b(-7.35,.13,z-.63,.017,2.81,.014,gold);
      p(7,-7.28,3.58,z,1.235,1.09,-half);
      b(-7.294,2.826,z,.085,.049,1.26,pale);
      for(let h of [.137,1.05,2.36]){
        b(-7.24,h,z,.139,.042,1.24,oak);
        b(-7.317,h,z,.03,.021,1.24,gold);
      }
      const col=[wood,sea,'#a4413c',ink,'#ddb982'][i%5];
      for(let j of [-1,1]){
        const a=z+j*.282;
        b(-7.133,2.408,a,.172,.214,.32,col);b(-7.229,2.56,a,.017,.052,.318,gold);
        b(-7.24,2.513,a,.02,.053,.045,pale);
        for(let s of [-1,1])b(-7.16,2.613,a+s*.073,.029,.079,.018,oak);
        b(-7.16,2.68,a,.029,.018,.163,oak);
      }
    }
    recess(-9.59,-15,3.65,10.35,H);
    for(let z of [-16.05,-15,-13.95])shade(-9.6,2.42,z,H,.235,oak);
    for(let j=0;j<9;j++){
      const x=-9.92+.32*(j%3),z=-15.75+.74*Math.floor(j/3);
      b(x,.901,z,.297,.03,.671,oak);b(x,.932,z,.26,.017,.62,j%2?sea:wood);
      for(let i of [-.17,0,.17])halo(x,.957,z+i,.07,i===0?gold:silk,.015);
    }
    foliage(-9.59,.903,-16.24);towels(-9.56,.91,-13.749);
    // KTV：光带包围音箱、舞台顶框、后侧霓虹画廊，保留歌词和点歌屏。
    recess(-.6,-12.8,10.49,8.42,H-.055,ink,pink);
    for(let s of [-1,1]){
      const x=-.6+s*2.95;
      p(9,x+s*.52,2.19,-8.162,.768,4.17,pi);
      b(x+s*.59,.161,-8.278,.062,3.91,.05,ice);
      for(let y of [.66,1.4]){
        o(x,y,-8.801,.229,.229,.048,gold,14);
        o(x,y,-8.826,.19,.19,.054,ink,14);
        o(x,y,-8.86,.088,.088,.05,pink,10);
      }
      p(14,s*6.219,3.39,-14.92,12.45,1.1,-half*s);
      for(let j=0;j<10;j++)b(s*6.18,2.85,-9.51-j*1.186,.06,.04+(j%4)*.26,.128,j%2?ice:pink);
    }
    for(let i=-2;i<=2;i++){
      if(Math.abs(i)===2)frame(10,i*2.37,2.09,-hs+.59,1.98,2.58);
      else p(9,i*2.37,2.13,-hs+.54,2.35,4.09);
      shade(i*2.37,2.93,-hs+1.18,H,.19,blue);
    }
    for(let j=-3;j<=3;j++)b(-.6+j,.467,-15.58,.954,.068,.735,j%2?'#693f80':'#86588c');
    b(-.6,.303,-15.128,7.21,.039,.053,pink);
    // 电竞套间，每个机位独立声学舱、主机进风灯轮、机械键帽和椅背包边。
    if(skyHome)studio(plan,H);
    else {
    const pc=[-10.6,-12.9,-15.2,-17.5];
    for(let j=0;j<4;j++){
      const z=pc[j],accent=j%2?pink:ice;
      p(14,6.644,1.2,z,2.266,2.28,half);
      p(9,6.642,3.756,z,2.26,1.078,half);
      for(let s of [-1,1]){
        const edge=z+s*1.092,slit=Math.abs(edge+14.05)<1.76;
        b(6.741,.091,edge,.18,slit?2.14:4.14,.077,blue);
        b(6.844,.13,edge,.03,slit?2.09:3.92,.026,accent);
        b(8.637,.55,z+s*.229,.093,.799,.087,ink);
        b(8.69,.64,z+s*.23,.027,.66,.028,accent);
        b(8.18,.682,z+s*.351,.39,.052,.059,blue);
        b(8.22,.448,z+s*.348,.048,.253,.05,dark);
      }
      o(8.631,1.316,z,.1,.169,.271,ink);
      b(8.724,1.296,z,.018,.028,.231,accent);
      for(let u=0;u<2;u++){
        const y=1.164-u*.216;
        o(7.253,y,z+.72,.018,.101,.101,dark,12);
        o(7.267,y,z+.72,.018,.087,.087,accent,12);
        o(7.283,y,z+.72,.018,.059,.059,ink,10);
        o(7.299,y,z+.72,.013,.026,.026,blue);
      }
      for(let r=0;r<4;r++)for(let a=0;a<11;a++)
        b(7.043+r*.044,.801,z-.243+a*.041,.036,.015,.034,r===0?accent:blue);
      b(6.871,1.795,z,.259,.06,1.88,ink);b(6.985,1.764,z,.028,.036,1.79,accent);
      for(let u=0;u<5;u++){
        const x=8.238+.302*Math.sin(u*pi*.4),a=z+.302*Math.cos(u*pi*.4);
        o(x,.062,a,.061,.061,.049,blue);
      }
    }
    rug(4,8.43,-14.05,3.31,9.37);
    }
    rug(14,13.016,-11.25,5.58,5.03);rug(12,12.44,-14.14,10.83,10.13,H-.044);
    for(let x of [10.75,15.25]){
      b(x,.16,-8.33,.061,3.44,.06,ice);
      b(x,.137,-12.941,.12,.816,.07,blue);
    }
    for(let j=0;j<3;j++){
      if(!skyHome&&j!==1)frame(j===0?10:14,7.75+1.97*j,2.074,-hs+.61,1.762,2.76);
      b(11.63+1.36*j,.476,-12.181,1.293,.045,.713,blue);
      b(11.63+1.36*j,.227,-12.892,1.295,.65,.069,ink);
      b(11.63+1.36*j,.816,-12.942,1.26,.038,.05,j%2?ice:pink);
    }
    p(9,13.145,2.075,-8.156,4.701,4.09,pi);
    p(8,14.06,3.981,-8.262,6.82,.747,pi);
    p(9,9.84,3.982,-8.245,1.88,.746,pi);
    p(8,13,.396,-8.26,4.67,.706,pi);
    b(13,.427,-8.345,4.28,.126,.26,ink);b(13,.452,-8.484,4.176,.038,.031,pink);
    if(!skyHome)for(let j=0;j<4;j++)frame(j%2?14:10,6.725,1.769,-18.99-j, .824,2.725,half);
    if(!skyHome){
    // 依照圆角落地窗的内沿布置街机背板。投篮计分屏保留在中间。
    const centerX=ht-R,centerZ=-hs+R;
    for(let j=0;j<6;j++){
      let t=(j+.5)*pi/12,cs=Math.cos(t),sn=Math.sin(t);
      const r=R-.605,x=centerX+cs*r,z=centerZ-sn*r,a=t-half;
      const w=2*r*Math.tan(pi/24);
      p(j%2?9:14,x,2.123,z,w+.006,4.12,a);
      if(j===2||j===4)frame(j===2?14:10,x-.078*cs,2.372,z+.078*sn,w-.267,2.695,a);
      b(x,3.862,z,w,.063,.086,j%2?ice:pink,a);
      b(x-.06*cs,.11,z+.06*sn,w,.046,.088,ice,a);
      for(let s of [-1,1])b(x+s*sn*w*.479,.12,z+s*cs*w*.479,.038,3.78,.062,j%2?blue:ice,a);
    }
    for(let j=0;j<3;j++){
      const z=-13.832+j*2.165;
      p(9,ht-.444,2.107,z,2.16,4.115,-half);
      b(ht-.501,.106,z-1.077,.092,4.041,.048,j%2?ice:pink);
      if(!j)frame(14,ht-.566,2.043,z,1.848,2.71,-half);
    }
    }
    for(let z of [-11.2,-15.2]){
      const x=z<-13?16.6:17.871;
      b(x-.506,2.3,z,.17,.07,1.3,ink);b(x-.6,2.316,z,.055,.04,1.157,ice);
      for(let j of [-1,1])b(x-.506,.069,z+j*.62,.079,2.232,.071,z<-13?pink:ice);
    }

    for(let j=0;j<2;j++){
      p(9,10.99+5.11*j,2.162,-8.152,j?2.913:.714,4.163,pi);
    }
    p(9,8.6,2.162,-8.152,.652,4.163,pi);
    // 休闲区的扇形地垫
    if(!skyHome)for(let j=0;j<4;j++)halo(12.59,.045,-18.949,1.33+j*.17,j%2?blue:ice,.027);
    // 台球包厢与博饼圆桌
    rug(2,-12.6,12.9,5.13,6.93);
    recess(-12.6,12.9,5.19,6.79,H);
    b(-12.6,3.13,12.9,.077,.084,3.14,gold);
    for(let j=-1;j<=1;j++)shade(-12.6,2.37,12.9+j*1.02,H,.439,sea);
    p(7,-12.72,H/2,8.15,3.58,H-.14);
    frame(0,-12.762,2.39,8.21,2.981,1.93);
    hanging(-12.6,19.4,1.47,2.949,H,28);
    // 客房的双侧壁画、整面床头软包、落地窗帘与阅读灯
    rug(2,-3.56,15,5.42,5.39);rug(3,2.54,15,4.98,5.32);
    for(let s of [-1,1]){
      p(7,-6.288,H/2,15+s*4.68,3.977,H-.072,half);
      for(let j of [-1,0,1]){
        const z=15+s*4.621+j*.443;
        b(-6.215,1.006-Math.abs(j)*.236,z,.124,2.379,.086,gold);
        b(-6.146,1.062-Math.abs(j)*.236,z,.018,2.254,.039,pale);
      }
      p(15,s*3.896,H/2,8.168,4.957,H-.083);
      frame(s===1?1:6,s*3.741,2.28,8.243,3.78,1.86);
      for(let i=0;i<10;i++){
        const x=s*(5.079+.116*i);
        c(x,.026,hs-.47,.084,H-.073,i%2?sea:blue,7,1.78);
      }
    }
    p(8,-6.158,3.274,15,5.22,1.737,half);frame(1,-6.073,3.222,15,4.47,1.227,half);
    recess(0,15,11.2,11.73,H);hanging(.69,15,1.53,H-.81,H,36);
    // 观赛位背墙用凹柜陈列球杆、铜奖杯和粉盒，靠门的木格留出投镖盘。
    for(const s of [-1,1]){
      const z=12.84+s*2.51;
      b(-6.688,.082,z,.136,H-.16,1.619,wood);
      for(const y of [.18,.95,2.812,3.43]){
        b(-6.849,y,z,.296,.063,1.644,oak);
        b(-6.997,y,z,.019,.036,1.622,gold);
        b(-6.965,y-.028,z,.021,.021,1.499,pale);
      }
      for(let i=-4;i<=4;i++){
        const u=z+i*.148;
        c(-6.888,1.02,u,.019,1.49,oak,7);
        c(-6.888,1.02,u,.023,.49,i%2?ink:sea,7);
        for(const h of [1.16,1.5,2.398])c(-6.888,h,u,.025,.027,gold,7);
      }
      for(const y of [1.208,2.253])b(-6.909,y,z,.045,.044,1.506,gold);
      for(let j=-1;j<=1;j++){
        const u=z+j*.496;
        b(-6.866,2.878,u,.184,.078,.211,ink);
        v(-6.866,2.956,u,[[.082,0,gold],[.019,.083,gold],[.029,.137,gold],[.127,.3,gold],[.108,.299,oak],[.019,.156,wood]],10);
        for(let i=0;i<3;i++)b(-6.818,.249+.107*i,u,.231,.103,.417,i%2?sea:ink);
      }
    }
    p(7,-6.646,H/2,12.84,3.38,H-.14,-half);
    frame(1,-6.74,2.35,12.84,2.919,1.66,-half);
    for(let j=0;j<16;j++)b(-6.714,.137,11.31+.203*j,.076,1.16,.097,wood);
    b(-6.782,1.297,12.84,.118,.031,3.234,gold);
    for(let j=0;j<11;j++){
      const x=-16.069+j*.126;
      b(x,.105,8.156,.079,3.658,.092,wood);
      c(x,.58,8.288,.019,1.452,j%2?oak:gold,6);
    }
    for(let y of [.479,1.75,2.09])b(-15.436,y,8.264,1.496,.062,.21,oak);
    for(let x of [-15.95,-14.949])b(x,2.39,8.29,.033,.976,.042,pale);
    // 健身房留出镜墙与器械行程，器械墙上沿嵌灯轨。
    for(let j=0;j<14;j++){
      const z=8.46+j*.879;
      b(6.795,3.894,z,.164,.44,.828,j%2?ink:wood);
      b(6.886,3.883,z,.046,.047,.869,pale);
    }
    for(let s of [-1,1]){
      const x=13.84+s*2.14;
      b(x,.08,8.212,.081,3.95,.111,gold);
      b(x+.061*s,.116,8.24,.032,3.87,.051,pale);
    }
    // 健身房，保险杠色片、哑铃层架、划区瑜伽带、灯箱。西墙保留整面镜。
    p(8,13.89,H/2,8.143,6.362,H-.119);
    frame(11,13.84,2.22,8.237,2.72,2.789);
    for(let i=0;i<7;i++){
      let z=10.1+i*.45;
      b(7.36,.118,z,.023,.636,.013,gold);
      for(let h of [.32,.68]){
        b(7.111,h,z,.387,.048,.049,pale);
        for(let s of [-1,1])o(7.119+.162*s,h,z,.056,.112,.11,i%2?blue:sea,9);
      }
    }
    rug(4,12.28,13.541,9.658,9.266,.026);
    for(let x of [9.14,10.85,11.936,13.632]){
      b(x,.061,18.018,.042,.009,3.887,pale);
    }
    for(let z of [14.019,14.985,15.946]){
      for(let j=0;j<11;j++)b(10.58+j*.182,.04,z,.115,.014,.029,gold);
    }
    for(let x of [10,12.8]){
      b(x,.043,18.05,.816,.012,1.898,ink);
      for(let s of [-1,1]){
        b(x+s*.451,.078,18.052,.067,.08,2.11,blue);
        b(x+s*.44,.162,18.976,.062,1.159,.068,sea);
        b(x+s*.436,.769,18.97,.064,.055,.079,pale);
      }
    }
    for(let x of [10,12.8]){
      rug(4,x,18.01,1.81,3.86);
      b(x,.169,16.997,.811,.024,.046,gold);
      b(x,1.41,19.024,.782,.035,.083,blue);
    }
    for(let j=0;j<3;j++){
      b(13.6+j,.012,14.6,.716,.011,2.022,[sea,blue,wood][j]);
      b(13.6+j,.031,15.511,.63,.004,.036,pale);
    }
    for(let j=0;j<6;j++){
      const x=7.74+j*1.691;
      b(x,H-.136,13.51,.233,.124,9.95,ink);
      b(x,H-.144,13.51,.11,.015,9.84,lit);
    }
    if(skyHome)living(plan,H,true);
    const accents=skyHome&&club(T,plan,H,stations(hs));
    finish(U0);
    if(accents)floors[floors.length-1].add(accents);
  }
  (ctx.onFrame ||= []).push(()=>{
    const camera=ctx.camera.position,d=camera.y-Yf;
    const nearby=d>-7&&d<UC+6&&Math.hypot(camera.x-G.position.x,camera.z-G.position.z)<52;
    if(nearby&&!built){built=true;furnish()}
    for(let i=0;i<floors.length;i++)floors[i].visible=nearby&&(i===0?d<U0+2.5:d>U0-2.5);
  });
}
