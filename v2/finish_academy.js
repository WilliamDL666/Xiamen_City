import {carve,crafted} from './finish_carve.js?v=1012';
import {workPad,posy,penCup,book,cup,readingLamp,printWall,carpet,bottle,blue,oil,oak,red,shell,gold,amber,jade,tea} from './finish_objects.js?v=1012';
import {plush} from './finish_boutique.js?v=1012';

const {PI,cos,sin}=Math;
const white='#fffcf2',cream='#e9d6ab',metal='#afbec3',mint='#81bfac',wine='#7f3436';
const duo=[-1,1],swatch=[blue,red,jade,amber,oil,oak];
function board(k,x,y,z,w,h,label,sub,tone=jade){
  k.box(oak,x,y,z,w+.097,h+.084,.063,.016);
  k.sign(x,y,z+.035,w,h,label,sub,tone,shell);
}

// 条纹床罩、滚边、折返被头及立体缝线。
function bunk(k,x,y,z,width,color,twin){
  const {box:b,at,drape,pillow,line}=k;
  at(x,y,z,0,1,()=>{
    const w=width*.49;
    pillow(white,0,.087,-.722,width*.821,.425,.189,color,-1.48,0,0,9);
    b(color,0,.061,.226,width,.122,1.424,.049);
    for(let j=-3;j<=3;j++)b(j%2?cream:shell,w*j*.265,.123,.231,.009,.003,1.342);
    for(let j=0;j<7;j++)line(color,[[-w+.018,.126,-.35+j*.2],[w-.019,.126,-.35+j*.2]],.004,4);
    b(shell,0,.153,-.397,width-.013,.066,.193,.029);
    b(color,0,.19,-.356,width-.042,.012,.018);
    drape(twin?blue:jade,cream,0,width*.96,[[.128,.44],[.147,.474],[.134,.525],[.136,.627],[.146,.766],[.155,.869],[.116,.922],[.103,.946],[.062,.946],[.022,.948]],16,false,.007);
  });
}

function dorm(k){
  const {box:b,line,sign,at,shade}=k;
  for(let i=0;i<4;i++){
    const left=i<2,dir=left?1:-1,tone=['#537ba5','#be7342','#629982','#b65659'][i],z=i%2?2.9:.8;
    const x=left?.475:3.125,desk=left?.3:3.3;
    bunk(k,x,1.8,z+1,.837,tone,i%2);
    if(i%2===0){
      const rod=x+dir*.456;
      line(metal,[[rod,2.731,z],[rod,2.731,z+2]],.021);
      for(let j=0;j<=18;j++){
        const v=z+.034+j*.107;
        const h=(j>4&&j<13)?.159+.016*sin(j):.739+.059*cos(j);
        b(j%2?'#d6b4a6':'#f7dfcc',rod+dir*(j%2?.031:0),2.706-h*.5,v,.041,h,.111,.017);
        b(tone,rod+dir*(j%2?.031:0),2.752-h,v,.047,.041,.115);
      }
      for(let j of [0,1])b(tone,rod+dir*.028,2.177,z+(j?1.734:.246),.083,.074,j?.581:.493,.018);
    }else{
      plush(k,x-dir*.186,1.966,z+1.287,.542,amber,dir*PI/2);
    }
    at(desk,.761,z+1.219,dir*PI*.5,1,()=>{
      workPad(k,.016,0,-.012,0,.857,i);
      readingLamp(k,-.523,0,-.045,.747,tone);
      cup(k,.414,0,.079,.872,tone,.084);
      penCup(k,.532,0,-.127,tone);
      book(k,-.368,0,.118,.075,'笔记',tone,.61);
      b(oil,.288,.009,.097,.059,.012,.107,.019);
      b(mint,.288,.017,.097,.051,.004,.096);
      b(metal,0,.003,.214,.406,.006,.012);
      for(let j=0;j<6;j++)b('#f7dfa6',dir*(.547-j*.09),.681,.001,.054,.015,.016);
    });
    const u=left?.85:2.75;
    shade(u,.006,z+1.12,.732,.584);
    b(tone,u,.518,z+1.149,.393,.042,.385,.051);
    for(let j=0;j<2;j++)b(gold,u+dir*.204,.597+j*.222,z+1.145,.019,.018,.366,.006);
    at(x+dir*.023,1.469,z+1.849,dir*PI*.5,1,()=>{
      b(oil,0,0,0,.211,.084,.031,.01);sign(0,0,.018,.196,.071,'0'+(i+1)+' 床','',oil,shell);
    });
    if(i%2)posy(k,left?.148:3.124,1.23,z+1.651,.673,tone,-1);
  }
  for(let dir of duo){
    const x=dir<0?2.98:.621;
    at(x,0,5.94,dir*PI*.5,1,()=>{
      for(let j of duo){
        b(metal,j*.113,1.2,0,.027,.314,.045,.009);
        for(let y of [1.045,1.354])b(oil,j*.113,y,0,.022,.023,.071);
        for(let t=0;t<4;t++)b(oak,j*.406,1.889+.046*t,0,.292,.013,.021);
      }
    });
  }
  carpet(k,1.8,.007,2.697,.89,4.129,'#613936',cream);
  k.pot(white,.417,.811,7.718,[[0,.114],[.026,.168],[.108,.198],[.123,.182],[.029,.109]],16,.704);
  line(metal,[[.393,.814,7.876],[.393,1.139,7.876],[.414,1.156,7.719],[.414,1.11,7.719]],.016,7);
  bottle(k,.172,.821,7.733,jade,.939);
}

function lesson(k){
  const {box:b,disk,line,sign}=k;
  b('#865130',9,2.438,-.195,12.43,3.278,.018);
  // 在黑板和屋墙之间加边框，粉笔文字仍使用原有可读内容。
  for(let s of duo){
    b(tea,9+6.081*s,2.402,-.132,.128,3.13,.133,.02);
    b(cream,9+6.081*s,2.402,-.063,.022,3.074,.011);
    b(tea,9,2.4+s*1.539,-.122,12.285,.087,.087,.021);
    for(let j=0;j<12;j++)b(j%2?'#bc7c4f':oak,9+s*(6.457+j*.226),2.617,-.141,.184,5.023,.088,.013);

    const xx=9+s*6.297;
    b(oil,xx,3.561,.146,.377,.714,.299,.034);
    for(let j=-5;j<=5;j++)b('#51535a',xx,3.54+j*.055,.296,.338,.02,.017);
    printWall(k,s>0?17.141:.957,2.109,.016,1.594,1.796,0,s>0?2:1);
  }
  b(oil,16.784,4.641,.028,2.394,2.076,.127,.019);
  sign(16.784,4.642,.104,2.234,1.923,'海岸','','#cfe9cb',blue,0,false,'chart');
  board(k,9,4.928,-.092,5.708,.82,'嘉  庚  三   ·   阶 梯 教 室','XIAMEN    /    ARCHITECTURE',wine);
  for(let j=-4;j<=4;j++)b(j%2?shell:mint,8+j*.132,.968,-.083,.093,.023,.019,.007,j*.061);
  for(let j=0;j<17;j++)b(j%2?oak:tea,7.9+j*.137,.864,1.304,.108,.982,.047,.009);
  board(k,9,.933,1.35,1.48,.483,'厦 门 大 学','XIAMEN UNIVERSITY',wine);
  workPad(k,8.807,1.473,1.032,PI,.742);
  book(k,9.408,1.451,1.036,.071,'建筑史',jade,.88);
  cup(k,9.854,1.45,1.099,.969,white);
  disk(oil,8.11,1.476,1.092,.102,.052,12);
  line(oil,[[8.11,1.495,1.092],[8.11,1.823,1.092],[8.262,1.957,.947]],.015,7);
  k.ball(oil,8.275,1.968,.932,.051,.041,.048);
  for(let j=0;j<10;j++){
    const y=(j+1)*.36,v=5.1+j*1.4;
    b('#ecbd77',9,y-.008,v-.076,1.653,.02,.102);
    for(const a of [1.2,9.8]){
      b('#b27439',a+3.5,y+.694,v+.407,7,.124,.023);
      for(let t=0;t<10;t++){
        const x=a+.35+t*.7;
        b('#4e88a1',x,y+.735,v+1.141,.451,.351,.068,.022);
        b(oil,x,y+.924,v+1.151,.337,.041,.064,.016);
        if((j*3+t)%7===0){
          b('#223b48',x,y+.778,v+.359,.187,.021,.013,.006);
          if(j%2===0)book(k,x-.138,y+.789,v+.183,.058,'课堂',jade,.596);
        }
      }
      for(const x of [a-.027,a+7.027]){
        b(tea,x,y+.539,v+.129,.041,.451,.336,.014);
        b(blue,x,y+.567,v+.301,.179,.169,.019,.006);
        sign(x,y+.567,v+.312,.163,.146,String(j+1),'',blue,shell);
      }
    }
  }
}

export function cafeTray(k,x,y,z,l){
  k.at(x,y,z,0,1,()=>{
    k.box(l%2?jade:blue,0,.021,0,.337,.042,.231,.022);
    k.pot(white,0,.041,0,[[0,.057],[.048,.099],[.084,.103],[.089,.096],[.079,.091]],12);
    k.disk(l%2?'#eeac63':'#bc5932',0,.12,0,.095,.016);
    for(let j=0;j<5;j++)k.ball([mint,amber,red,'#fff6b5',jade][j],.047*sin(4*j+1),.129,.052*cos(4*j+1),.023,.017,.017,6);
    for(let j=0;j<2;j++)k.box(cream,.135+j*.014,.05,0,.009,.009,.19);
  });
}

function meals(k,school){
  const {box:b,sign,pot,ball:B,line}=k;
  const hues=[jade,blue,wine,amber];
  for(let j=0;j<4;j++){
    const X=2.92+2.72*j,tone=hues[j];
    b(tone,X,.57,1.854,2.643,.855,.046,.026);
    for(let side of duo)b(gold,X+side*1.258,.56,1.882,.018,.773,.016);
    b(cream,X,.833,1.891,2.38,.012,.008);
    sign(X,.532,1.881,1.34,.466,'0'+(j+1),['沙茶面','海蛎煎','卤肉饭','花生汤'][j],tone,shell);
    b(metal,X,1.986,1.593,2.656,.108,.501,.021);
    b(oil,X-1.27,1.555,1.726,.06,.762,.06);
    b('#ffeab7',X,1.923,1.795,2.531,.026,.046,0,0,1);
    for(let i=0;i<4;i++){
      const x=X-.92+i*.59;
      b(metal,x,1.138,1.756,.507,.052,.042);
      for(let m=-2;m<=2;m++){
        const a=x+.083*m;
        for(const s of duo){
          const z=1.49+s*.093;
          if(j===0){
            pot(i%2?white:'#d97835',a,1.181,z,[[0,.033],[.039,.037],[.072,.031]],8,.891);
            if(s<0)B(jade,a+.021,1.241,z+.011,.027,.036,.018,6);
          }else if(j===1){
            B(i%2?'#ea9142':'#e3bc63',a,1.209,z,.052,.039,.091,7);
            B(i%2?jade:cream,a+.011,1.242,z+.011,.029,.019,.038,6);
          }else if(j===2){
            b(i%2?'#ad4930':'#86351d',a,1.226,z,.064,.081,.126,.012,.092*m);
            b('#e9a969',a+.006,1.265,z,.014,.017,.107,.004);
          }else B(i%2?cream:'#edb473',a,1.239,z,.05,.065,.061,7);
        }
      }
      line(metal,[[x+.158,1.237,1.526],[x+.221,1.32,1.672],[x+.269,1.33,1.75]],.011,5);
    }
    for(let m=0;m<3;m++)k.disk(m%2?jade:cream,X+1.139,1.123+.053*m,1.52,.089,.063,12);
  }
  for(let i=0;i<3;i++)for(const a of duo){
    const x=7+a*3.66,z=3.35+i*2.53;
    k.shade(x,.005,z,2.94,2.02,.204);
    b(white,x,.902,z,.259,.21,.139,.028);
    b(jade,x,.961,z,.261,.043,.142,.005);
    b(shell,x,1.035,z,.168,.061,.023);
    for(const s of duo)for(const l of duo){
      const u=x+.64*s,v=z+.77*l;
      b(school?wine:jade,u,.531,v,.539,.083,.436,.065);
      b(school?'#bf764a':oak,u,.784,v+l*.182,.536,.124,.076,.014);
      if(((i+(a>0?3:0))+s+l)%3===0)cafeTray(k,u,.799,z+.244*l,i);
    }
  }
}

function reading(k){
  for(let j=0;j<7;j++){
    const y=j<6?0:3.87;
    const x=j<6?3.98:7.94,z=j<6?5.46+2.95*j:1.757,n=j<6?4:3;
    for(let s of duo){
      for(let i=0;i<n;i++){
        const u=x+(i+.5-n*.5)*1.29,id=(i+13*(j===6?7:j)+s+12)%11;
        if(id%4===0){
          if((i+j)%2)book(k,u,y+.809,z+.324*s,.161,'鹭岛',wine,.84);
          else cup(k,u-.403,y+.809,z+.282*s,.878,blue,.14*s);
        }
        if(i===0||i===n-1)readingLamp(k,u-.451,y+.805,z+.175*s,.612,i?jade:wine);
        k.at(u,y+1.066,z+s*.036,s>0?0:PI,1,()=>{
          k.box(oil,0,0,0,.326,.109,.025,.004);
          k.sign(0,0,.015,.321,.106,(j===6?'阅览 B':'阅览 A')+(j+1)+'-'+(i+1),'',oil,cream);
        });
      }
    }
    k.box(oak,x,y+.695,z+.577,1.29*n,.064,.016);
    for(let s of duo){
      const u=x+s*(.645*n-.109);
      posy(k,u,y+1.319,z,.413,iColor(j),-1);
    }
  }
}
const iColor=j=>swatch[j%6];
function library(k){
  for(let i=0;i<5;i++){
    const x=1.83+i*2.58;
    board(k,x,2.467,.889,2.04,.32,['文学','科学','艺术','旅行','地方志'][i],'',iColor(i));
    for(const s of duo)k.box(tea,x+s*1.241,1.375,.874,.066,2.612,.066);
  }
  for(const a of duo)for(let j=0;j<3;j++){
    const x=7+a*3.66,z=3.35+j*2.53;
    book(k,x,.798,z+.283,.183,'随笔',wine,.876);
    penCup(k,x-.134,.8,z-.037,blue);
    k.ring(gold,x,1.265,z,.28,.118,.012);
    for(let m of duo){
      k.box(tea,x+m*1.242,.621,z,.055,.293,1.072);
      k.box(gold,x+m*1.242,.769,z,.074,.017,1.09);
    }
  }
  carpet(k,7,.01,5.79,2.629,7.12,jade,cream);
}

function geography(k){
  const {box:b,sign,line}=k;
  for(let s of duo){
    const x=7+5.524*s;
    b(tea,x,1.931,.227,1.745,2.093,.047);
    if(s>0)sign(x,1.93,.253,1.656,2.021,'厦门','','#9dd2d1',blue,0,false,'chart');
    else printWall(k,x,1.931,.254,1.496,1.797,0,4);
    for(let j=0;j<6;j++)b(metal,7+s*(.611+.044*j),.577,1.846,.021,.739,.021);
    for(const h of [.133,1])b(oak,7,h,1.848,1.842,.026,.041);
  }
  board(k,7,.614,1.863,1.05,.396,'地理小讲堂','人文    ·    自然',wine);
  book(k,6.439,1.112,1.518,-.16,'地理',blue,1.44);
  for(let i=0;i<4;i++)b(shell,4.112+.184*i,1.019,.398,.148,.019,.026,.004);
  for(let i=0;i<2;i++)b(i?red:blue,7-.177*i,1.12,1.428+.05*i,.228,.017,.018,.005);
  const ho=[];
  for(let i=0;i<27;i++)ho.push([7.55+.29*cos(i*PI/13),1.52+.29*sin(i*PI/13),1.43]);
  line(gold,ho,.013,6);
  for(let j=0;j<8;j++)for(let r=0;r<4;r++){
    const z=3.17+r*1.47,x=1.44+j*1.34+(j>=4?1.78:0);
    b(jade,x,.693,z+.752,.442,.084,.04,.015);
    b(oil,x+.291,.832,z+.031,.036,.036,.201,.006);
    if((r+j)%3===0)book(k,x+.347,.815,z-.032,.044,'厦门',iColor(j),.591);
    if((r+j)%4===1){
      b(iColor(j),x-.436,.506,z+.223,.177,.377,.214,.057);
      b(cream,x-.436,.472,z+.327,.146,.123,.036,.022);
      line(tea,[[x-.49,.583,z+.242],[x-.49,.732,z+.242],[x-.38,.732,z+.242],[x-.38,.583,z+.242]],.012,4);
    }
    for(let t=0;t<5;t++)for(let a of duo)b('#948979',x+a*.096,.843,z-.085+t*.041,.122,.003,.006);
  }
}

function residents(k){
  for(const x of [2.06,11.94])for(let j=0;j<3;j++){
    const z=1.82+j*2.77,s=x<3?1:-1;
    for(let i=0;i<2;i++){
      const y=i?1.77:.48;
      bunk(k,x,y+.24,z,1.079,['#db7e56',jade,'#6394bd'][(i+j+(s>0?1:0))%3],i);
      if(j%2===i)plush(k,x-.331*s,y+.286,z-.426,.471,amber,s*PI*.5);
      k.at(x+.623*s,y+.448,z+.58,s*PI*.5,1,()=>board(k,0,0,0,.349,.126,'床 '+String((s<0?6:0)+j*2+1+i).padStart(2,'0'),'',blue));
    }
    for(let i=0;i<2;i++){
      k.box(i?wine:jade,x,.235,z+.783*i-.396,1.044,.389,.732,.054);
      k.box(cream,x+.522*s,.296,z+.783*i-.396,.021,.041,.268);
    }
  }
  for(let j=0;j<6;j++){
    const x=4.83+j*.86;
    board(k,x,1.751,1.021,.378,.231,'0'+(j+1),'',blue);
    for(let i=0;i<4;i++)k.box('#233b47',x,.32+i*.031,1.014,.32,.014,.014);
  }
  for(const x of [4.76,9.24]){
    posy(k,x+.195,.8,5.011,.674,jade,-1);
    penCup(k,x-.155,.8,4.94,wine);
    book(k,x,.8,5.3,.07,'课本',jade,.85);
    k.shade(x,.008,5,2.712,2.46);
  }
}

export function classFurnish(proto,id){
  const fill={lec:lesson,dorm,read:reading,meal:k=>meals(k,false),lunch:k=>meals(k,true),course:geography,rest:residents,stack:library}[id];
  if(fill)carve(proto,'校园室内 · '+id,fill);
}

export function exhibits(g,id){
  if(!crafted)return;
  carve(g,'一中 · 专用教室实物 '+id,k=>{
    const {box:b,line,ring,ball:B,at,sign}=k;
    if(id<2){
      for(let j=-1;j<=1;j++)for(let f=-1;f<=1;f++){
        const x=j*6.9,z=f*4.7+1;
        at(x,.891,z,0,1,()=>{
          if(!id){
            b(blue,0,.261,.289,1.796,.483,.031);
            sign(0,.249,.309,1.68,.421,['光谱观测','星体质量','行星轨迹'][j+1],'天文实验    /    0'+(f+2),oil,shell);
            for(let i=-2;i<=2;i++){
              b(cream,i*.341,.755,-.008,.102,.094,.224);
              b(gold,i*.341,.854+.06*i,0,.192,.019,.052);
            }
            book(k,-1.518,0,.242,.121,'观测记录',jade,1.376);
            // 按实际课台尺度摆设桌面望远镜，三脚架、寻星器、压圈和目镜。
            at(1.456,0,.012,.203*j,1,()=>{
              for(let i=0;i<3;i++){
                const a=i*2.094;
                line(oil,[[.291*cos(a),.012,.291*sin(a)],[0,.49,0]],.028,6);
              }
              b(gold,0,.528,0,.176,.132,.181,.018);
              line(blue,[[-.19,.539,.104],[.29,.832,-.178]],.119,12);
              for(let t of [0,.49,.925]){
                const x=-.19+t*.48,y=.539+.293*t,z=.104-t*.282;
                line(t===.49?metal:oil,[[x,y,z],[x+.037,y+.024,z-.022]],.137,14);
              }
              line(oil,[[-.209,.512,.112],[-.312,.466,.164]],.048,9);
              line(cream,[[-.061,.807,.037],[.183,.945,-.087]],.027,8);
            });
          }else{
            const c=iColor((j+2)*2+f);
            printWall(k,0,.696,.145,1.498,1.114,0,(j+1)*3+1+f);
            for(const side of duo){
              line(tea,[[.704*side,0,-.143],[.405*side,1.593,-.159]],.023);
              b(oak,.837*side,.71,.082,.064,1.459,.271,.017);
            }
            b(oak,0,.056,.19,1.995,.096,.351,.023);
            penCup(k,1.442,.002,.113,c);
            k.disk(cream,-1.357,.037,.167,.341,.066,16,0,.772);
            for(let i=0;i<8;i++)B(iColor(i%6),-1.357+.257*sin(i*PI/4),.081,.164+.172*cos(i*PI/4),.058,.025,.044,7);
            line(tea,[[-1.498,.085,.176],[-1.157,.085,.178]],.012,6);
            for(let i=0;i<3;i++)bottle(k,-1.268-i*.176,0,-.287,iColor(i),.931);
          }
        });
      }
      if(id===0){
        const base=-9.4;
        for(let j=0;j<4;j++){
          const r=1.61+j*1.07;
          ring(gold,0,.423-.076*j,base,r,r,.024,.482,56);
          const x=sin(2*j)*r,z=base+cos(2*j)*r;
          board(k,x,1.311,z+.051,.871,.376,['水星','金星','地球','火星'][j],'',blue);
          if(j===2)for(let i=0;i<11;i++)B('#63ae77',x+.34*sin(i),2.41+.11*cos(i*1.37),z+.29*cos(i),.136,.11,.14,7);
        }
        for(let s of duo)ring(amber,0,2.41+s*.101,base,1.026,1.026,.019,.871,44);
      }
    }else if(id===2){
      for(let i=0;i<6;i++){
        const x=i<3?-7:7,z=i%3*7-5;
        for(let j=-1;j<=1;j++)at(x+j*1.88,2.271,z,0,1,()=>{
          const c=i%2?wine:jade,h=j?0:.199;
          b(cream,0,h*.5,0,1.576,h+.041,.86);
          for(let u of duo){
            line(c,[[0,h+.267,0],[0,h+.073,u*.492]],.089,5);
            for(let l=-7;l<=7;l++)line(c,[[l*.121,h+.277,0],[l*.121,h+.071,u*.493]],.061,5);
          }
          b(oak,0,h+.27,0,1.96,.056,.107,.013);
          b('#a8402d',0,-.66,.493,1.736,1.39,.041);
          b(cream,0,-1.313,.529,1.787,.153,.254,.024);
          for(let l=-2;l<=2;l++){
            b(cream,l*.324,-.616,.524,.278,.834,.067,.019);
            b(blue,l*.324,-.616,.559,.227,.773,.032);
            b(gold,l*.324,-.619,.581,.221,.031,.022);
            b(cream,l*.324,-.617,.581,.026,.768,.021);
          }
        });
      }
    }else{
      board(k,0,2.676,-13.669,6.728,.917,'主队  12    /    09  客队','VOLLEYBALL    /    第一局',blue);
      for(let s of duo){
        const x=s*5.267;
        k.disk(blue,x,.852,0,.149,1.59,12);ring(cream,x,1.59,0,.15,.15,.018);
        for(let j=-2;j<=2;j++)for(let u of duo)bottle(k,8.28*s,.503,4.62*j+1.399*u,u===1?blue:jade,1.26);
      }
      for(let i=0;i<7;i++){
        const x=6.7+.1*sin(i),z=4.22+i*.43;
        for(let j=-1;j<=1;j++)ring(i%2?white:blue,x,.244+.109*j,z,j?.17:.202,j?.17:.202,.011,0,14);
      }
    }
  });
}
