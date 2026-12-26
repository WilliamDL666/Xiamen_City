// 休闲层的硬装、曲木围椅和现调饮品。所有组件跟随这一间会所的换店释放。
import {carve} from './finish_carve.js?v=1012';
import {posy,book,cup,kettle,carpet,printWall,oil,tea,red,jade,pearl} from './finish_objects.js?v=1012';
import {bun} from './finish_market.js?v=1012';
const {PI,sin,cos}=Math;
const linen='#fff3d8',brass='#e5af58',oak='#562c2a',cream='#f7d59b',light='#ffeaa7',tangerine='#ec702d',both=[-1,1];
const lounge={
  kempinski:['#d89b5f','#e4b861','草莓蛋糕'],
  conrad:['#83b8bc','#c5714e','蓝莓贝果'],
  panji:['#ca804b','#b09458','可颂'],
  lujianghotel:['#c67c55','#c72b2b','奶油泡芙'],
  sheraton:['#99b78d','#ef8f83','果挞'],
  westin:['#8eb4d4','#543c50','吐司']
};
function clubChair(k,x,z,yaw,tone,pale,clasp){
  k.at(x,0,z,yaw,1,()=>{
    k.shade(0,.051,0,.782,.699,.36);
    k.pot(oak,0,.061,0,[[0,.442],[.038,.526,1,brass],[.086,.512],[.176,.464],[.253,.585],[.382,.643,1,brass],[.392,.638,1.1,tone]],24,.918);
    k.pot(pale,0,.449,.024,[[-.01,.596],[.061,.653],[.132,.664],[.186,.598],[.217,.496],[.223,.275]],24,.883);
    k.ring(linen,0,.608,.027,.639,.567,.009);
    for(let j=0;j<2;j++){
      const pts=[];
      for(let i=-15;i<=15;i++){
        const a=i*.111,c=cos(a);
        pts.push([.589*sin(a),j?.752+.399*c:.486,-.544*c]);
      }
      k.line(j?brass:tone,pts,j?.024:.063,6);
    }
    for(let i=-9;i<=9;i++){
      const a=i*.184,c=cos(a),x=.589*sin(a),z=-.544*c,dy=.37+.387*c;
      k.at(x,.407+dy*.5,z,-a,1,()=>{
        k.box(tone,0,0,0,.139,dy,.127,.058);
        k.box(clasp,.001,-dy*.157,-.066,.021,.459*dy,.008,.004);
      });
    }
    k.pillow(pale,0,.907,-.353,.813,.551,.281,linen,-.217,.013,3,9);
    k.pillow(clasp,-.202,.832,-.107,.447,.451,.23,light,-.2,.218,0,8);
    k.ball(brass,-.202,.854,.003,.032,.032,.013,8);
  });
}
function coupe(k,x,y,z,id,tone,scale){
  k.at(x,y,z,0,scale,()=>{
    k.shade(0,.004,0,.144,.135);
    k.disk(oak,0,.012,0,.107,.017,16);k.ring(brass,0,.025,0,.103,.103,.005);
    if(id==='kempinski'||id==='westin'||id==='lujianghotel'){
      cup(k,0,.027,0,1.173,tone,.17);
    }else{
      const c=id==='sheraton'?'#ee9479':id==='panji'?'#873d23':'#6a342d';
      k.pot(tone,0,.026,0,[[0,.054],[.014,.062,1,'#c5e3e6'],[.032,.061,1,brass],[.101,.069,1,id==='panji'?linen:tangerine],[.224,.071,1,c],[.241,.073,1.1,linen]],14);
      for(let i=0;i<4;i++)k.box(i%2?linen:'#ecc292',.035*cos(i*2.7),.274,.034*sin(i*2.7),.047,.031,.045,.012,i*.846);
      k.line(oil,[[.027,.27,0],[.052,.426,-.036]],.007);
      for(let i=0;i<4;i++)k.ball(i%2?jade:'#74a94b',-.041+.032*cos(i*1.57),.293+.009*i,.029*sin(i*1.57),.028,.009,.024,7);
      if(id==='conrad'){
        k.ball('#ff932d',-.071,.293,-.015,.059,.06,.011,10);
        k.ball('#ffdd92',-.071,.294,-.006,.048,.048,.01,10);
      }
    }
  });
}
function bar(k,id,tone,wood,drink,pastry){
  for(const side of both){
    k.box(brass,side*1.699,2.029,-5.913,.033,1.938,.048,.014);
    k.box(light,side*1.677,2.029,-5.916,.011,1.916,.034,0,0,.73);
    k.box(light,side*1.593,1.172,-4.747,.416,.006,.414,.004,0,.178);
    for(const y of [1.457,1.719,1.759])k.ring(brass,1.59*side,y,-4.74,.145,.145,.007);
  }
  for(let d=0;d<3;d++){
    const y=1.106+d*.604;
    k.box(light,0,y+.012,-5.894,3.511,.013,.021,.004,0,.76);
    for(let i=-7;i<=7;i++){
      const x=i*.211,h=.316+((i+8+3*d)%3)*.057;
      k.box(tone,x,y+.049+h*.47,-6.018,.085,.059,.013,.008);
      k.box(brass,x,y+.049+h*.47,-6.011,.036,.036,.012,.005,.785);
      k.disk(brass,x,y+h+.049,-6.087,.027,.034,8);
    }
  }
  k.at(0,1.174,-4.729,0,1,()=>{
    k.box(wood,0,.024,.044,1.259,.043,.635,.023);
    k.box(oak,0,.046,.044,1.198,.011,.591,.007);
    if(id==='lujianghotel')kettle(k,-.069,.054,-.024,1.245,red,.035);
    else for(let j=-1;j<=1;j++)coupe(k,j*.369,.054,j<0?.084:j===0?.028:-.078,id,j===0?tone:linen,j===0?1.565:1.189);
    // 一侧手冲壶，另一侧放甜点和台签。
    k.at(-1.038,0,-.019,.212,1,()=>{
      k.box(oil,0,.026,0,.529,.052,.424,.024);
      k.box(tone,0,.287,-.129,.457,.525,.197,.043);
      k.box(brass,0,.494,0,.564,.171,.418,.046);
      k.box(oil,0,.496,.209,.33,.095,.011,.005);
      for(let j=-1;j<=1;j++){
        k.ball(j===0?'#81f7c1':light,j*.079,.49,.22,.022,.018,.014,7,0,.51);
        k.box(brass,.121*j,.061,.096,.016,.012,.177,.005);
      }
      k.disk(oil,0,.394,.085,.095,.052,14);
      k.line(oil,[[0,.392,.137],[.181,.378,.254]],.014);
      k.pot(oak,0,.571,0,[[0,.104],[.094,.141],[.126,.146,1,oil],[.14,.129]],12);
      cup(k,-.038,.068,.08,1.13,linen,-.214);
    });
    k.disk(linen,.997,.024,-.141,.262,.044,18);
    k.at(.997,.049,-.141,-.453,1.38,()=>bun(k,pastry));
    k.box(oak,.973,.021,.231,.568,.047,.138,.011);
    k.box(brass,.974,.148,.239,.536,.24,.032,.011);
    k.sign(.974,.149,.26,.51,.22,drink,'¥ 18',tone,linen);
  });
  k.box(wood,0,.543,-4.217,1.618,.524,.058,.032);
  k.box(brass,0,.543,-4.181,1.556,.464,.023,.021);
  k.sign(0,.543,-4.164,1.51,.428,drink,'S I G N A T U R E',tone,light);
}
function accentWall(k,id,tone,wood,pale,pop){
  k.at(8.756,0,3.17,-PI/2,1,()=>{
    const strip=(col,x,y,w,h,d=.038,z=.063)=>k.box(col,x,y,z,w,h,d,.013);
    strip(oak,0,2.128,4.868,3.758,.089,0);
    strip(tone,0,2.14,4.76,3.613);
    for(const m of both){
      strip(brass,2.365*m,2.128,.033,3.622);
      strip(brass,0,2.128+m*1.799,4.729,.038);
    }
    if(id==='panji'){
      // 带黄铜压条和嵌灯的书架，分出两格摆件。
      for(let j=-2;j<=2;j++)strip(wood,j*1.126,2.087,.06,3.452,.239,.076);
      const palette=[pearl,oil,tone,pop,tea,'#397272',red,wood,'#a4524a'];
      for(let l=0;l<6;l++){
        const y=.446+.558*l;
        strip(wood,0,y,4.545,.054,.294,.103);
        strip(light,0,y-.009,4.536,.011,.016,.251);
        if(l===5)continue;
        for(let j=-2;j<=1;j++){
          const cx=(j+.5)*1.127;
          if((j===-2&&l===1)||(j===1&&l===3)||(j===0&&l===2)){
            posy(k,cx,y+.029,.172,1.091,tone,l===2?0:-1);continue;
          }
          for(let i=0;i<9;i++){
            const x=cx+(i-4)*.112,h=.301+.093*cos(i*17.4+j/3+l*.9)**2;
            strip(palette[(i*37+j*13+l*7+90)%9],x,y+.028+h/2,.102,h,.152,.148);
            strip(brass,x,y+.061,.087,.011,.009,.227);
            if(i%2)strip(linen,x,y+.192,.01,.135,.01,.227);
          }
        }
      }
    }else if(id==='sheraton'){
      for(let i=-7;i<=7;i++){
        const x=i*.302;
        k.line(wood,[[x,.327,.133],[x,3.928,.133]],.031);
        const n=8+Math.round(6*(1+cos(i*1.577)));
        for(let j=0;j<n;j++){
          const y=3.8-.156*j, u=x+.086*cos(i+j*3.37);
          k.ball(['#88ab55',jade,'#498e46','#32785a'][(i+j+16)%4],u,y,.146,.124,.17,.091,7);
          if(j===n-1||j%9===0){
            for(let m=0;m<5;m++)k.ball(j%2?linen:pop,u+.078*cos(m*1.257),y+.078*sin(m*1.257),.231,.055,.051,.032,7);
            k.ball(brass,u,y,.257,.04,.036,.024,7);
          }
        }
      }
      for(const h of [.804,1.129])strip(wood,0,h,4.709,.083,.18,.172);
    }else if(id==='conrad'){
      // 彩釉海面、层层向内收束的双帆和鹭群。
      for(let m=0;m<5;m++)k.line(m%2?brass:pale,Array.from({length:38},(_,i)=>[-2.25+i*.121,.677+.139*m+.145*sin(i*.41+m*.78),.137+m*.012]),.026);
      for(const s of both){
        for(let i=-9;i<=9;i++){
          const y=(s<0?2.204:2.557)-.87*(i/9)**2;
          const x=s*(.622+i*.043);
          k.line(i%2?pale:brass,Array.from({length:10},(_,m)=>[x+s*(m/9)**2*.208,1.021+y*m/9,.105+.008*(9-Math.abs(i))]),.023,6);
        }
        for(let l=0;l<2;l++){
          const x=s*(1.434+.338*l),y=2.29+.331*l;
          k.line(linen,[[x-.201,y+.084,.162],[x-.06,y+.061,.162],[x,y,.162],[x+.061,y+.076,.162],[x+.202,y+.147,.162]],.022);
        }
      }
    }else if(id==='kempinski'){
      for(let i=0;i<52;i++){
        const a=i*PI/26,r=1+.319*sin(i*.785)**2;
        k.line(i%2?brass:cream,[[.615*cos(a),2.19+.615*sin(a),.143],[r*cos(a),2.19+r*sin(a),.148]],i%2?.015:.032,5,.201);
      }
      k.ball(brass,0,2.19,.135,.631,.63,.053,24);
      k.ball('#93b7bc',0,2.19,.167,.578,.574,.067,24);
      for(const m of both)for(let i=0;i<5;i++)strip(i%2?pale:wood,m*(1.53+.16*i),2.128,.094,2.024+.292*i,.143,.104);
    }else if(id==='lujianghotel'){
      for(let i=-6;i<=6;i++)strip(wood,i*.338,2.136,.053,3.412,.128,.094);
      for(let l=0;l<8;l++)strip(wood,0,.94+l*.342,4.042,.046,.128,.094);
      for(const m of both){
        k.line(oak,[[1.622*m,3.81,.235],[1.622*m,2.89,.235]],.014);
        k.pot(pop,1.622*m,2.26,.235,[[-.162,.111],[-.055,.218],[.194,.251],[.477,.241],[.629,.111]],14,.798,.21);
        for(const y of [2.079,2.893])k.disk(brass,1.622*m,y,.235,.134,.059);
      }
      printWall(k,0,2.089,.188,2.214,1.58,0,1,brass);
    }else{
      for(let i=0;i<17;i++){
        const u=(i-8)*.069;
        k.line(i%2?pale:brass,Array.from({length:26},(_,m)=>[m*.173-2.165,2.091+u+.609*sin(u*.533+m*.296),.148+.096*cos(m*.467+u)]),.026,5,.19);
      }
      for(let i=0;i<24;i++)k.ball(linen,2.09*cos(i*2.06),2.12+1.617*sin(i*7),.156,.032,.034,.023,7,0,.34);
    }
  });
}
export function salonTrim(root,id,style){
  const [,title,drink,tone,wood]=style,[pale,pop,pastry]=lounge[id];
  carve(root,title+'会所 · 酒水和软装',k=>{
    accentWall(k,id,tone,wood,pale,pop);
    bar(k,id,tone,wood,drink,pastry);
    carpet(k,4.68,.056,3.489,5.838,4.016,tone,brass);
    const center=4.75;
    for(const m of both){
      for(const z of [2.39,4.639])clubChair(k,center+1.632*m,z,-PI*.5*m+(z<3?.332:-.332)*m,tone,pale,pop);
      for(let j=0;j<3;j++)k.box(brass,4.47+m*(.374+j*.129),.666,-.806,.027,.041,.509,.011);
    }
    printWall(k,5.723,2.392,6.843,2.633,1.763,PI,id==='conrad'?2:id==='westin'?4:id==='panji'?3:id==='sheraton'?1:0,brass);
    k.pillow(oak,4.47,.734,-.809,1.548,.708,.173,brass,-PI/2,0,3);
    for(const [j,z] of [[0,3.013],[1,3.992]]){
      k.ring(brass,4.75,.712,z,.561,.561,.009,0,24);
      k.ring(pop,4.75,.724,z,.512,.512,.007,0,24);
      k.shade(4.75,.074,z,.516,.409,.27);
      k.at(4.75,.726,z,j?PI+.46:-.153,1,()=>{
        coupe(k,-.266,0,.123,id,tone,1.33);
        k.disk(linen,.16,.016,.084,.178,.023,18);
        k.ring(brass,.16,.029,.084,.149,.149,.004,0,16);
        k.at(.16,.029,.084,-.12,1,()=>bun(k,j?pastry:'果挞'));
        if(j)posy(k,-.076,0,-.251,1.08,pop,2);
        else book(k,.008,0,-.219,.093,title,tone,.82);
      });
    }
    for(let j=-2;j<=2;j++){
      const x=-5.19+j*.566;
      k.line(j%2?tone:oak,[[x+.019,.36,5.331],[x+.061,.94,5.265]],.034,7);
      for(const y of [.397,.437,.864,.902])k.disk(brass,x+.071*(y-.071),y,5.365-(y-.076)*.118,.036,.022,8);
    }
  },{range:32});
}
