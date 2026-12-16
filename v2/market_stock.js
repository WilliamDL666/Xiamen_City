// 第八市场的台面统一沿 +Z 迎客。主体和门前的货筐在中景保留，鳞、绳结等只在近景绘制。
const iron='#354b53',silver='#cddee0',foam='#fff9e1',sea='#287ec4',bamboo='#cd8c45',honey='#ffd787';
const paint=[['#7bc2c5','#f8f6db','#256186'],['#efaa47','#ffebaf','#cf6244'],['#e8735e','#ffe3b0','#af3534']];
const {sin,cos,PI}=Math;
function tub(q,x,z,r,y,h,c,fill){
  q.pole(x,y+h/2,z,r*.81,h,c,.14,12,r);
  q.pole(x,y+h,z,r+.012,.036,c,.2,12);
  q.pole(x,y+h+.018,z,r*.92,.004,fill,.18,12);
}
function tray(q,x,y,z,w,d,h,c,fill){
  q.box(x,y+h/2,z,w,h,d,c,.2);
  q.box(x,y+h,z,w-.039,.012,d-.04,fill,.18);
  for(const a of [-1,1])q.box(x+a*(w*.5-.017),y+h+.012,z,.034,.031,d,c,.23);
}
function fish(q,x,y,z,c,a,detail){
  q.at(x,y,z,a);
  if(!detail){
    q.orb(0,0,0,.088,.055,.209,c[0],.19,1);
    q.orb(.035,.018,.017,.056,.038,.176,c[1],.21,1);
    q.face([[0,0,-.118],[.074,.026,-.246],[0,.017,-.215],[-.064,.022,-.232]],c[2],.22);
    q.orb(-.036,.043,.118,.018,.013,.017,iron,.15);
  }else{
    q.orb(-.04,.055,.12,.006,.004,.006,foam,.45);
    q.orb(-.015,.052,.069,.046,.006,.009,c[2],.24,0,.32);
    q.face([[-.028,.05,.03],[-.095,.04,-.047],[-.054,.04,.029]],c[2],.23);
    for(let i=0;i<4;i++)q.orb(.021,.054,-.033*i,.013,.005,.006,c[1],.26);
  }
  q.at();
}
function crab(q,x,y,z,a,detail){
  q.at(x,y,z,a);
  if(!detail){
    q.orb(0,0,0,.128,.061,.084,'#825339',.16,1);
    q.box(0,.039,0,.029,.051,.165,'#d84030',.22);
    for(const s of [-1,1])q.orb(.1*s,.008,.084,.069,.036,.03,'#e87042',.24,0,-s*.68);
  }else for(const s of [-1,1]){
    for(let i=0;i<3;i++){
      const a=.02-i*.036;
      q.beam([s*.083,0,a],[s*.159,.021,a-.016],.014,'#db824a',.2);
      q.beam([s*.159,.021,a-.016],[s*.145,-.016,a-.066],.012,honey,.21);
    }
    q.orb(s*.06,.02,.065,.012,.016,.011,iron,.2);
    q.orb(.066*s,.017,.119,.032,.016,.015,foam,.23);
  }
  q.at();
}
function shellfish(q,x,y,z,hue,n=20){
  for(let i=0;i<n;i++){
    const a=i*2.397,d=Math.sqrt((i+.4)/n)*.286;
    q.orb(x+sin(a)*d,y+.07-.18*d,z+cos(a)*d,.063,.037,.048,hue[i%3],.23,0,a);
  }
}
function aquatic(q,v,detail){
  // 两层蓝边供氧水槽，鲜鱼冰台、花蛤盆和捆扎梭子蟹。保留中间空隙供摊主站立。
  const water=v?'#56c4c2':'#5ab7ca';
  if(!detail){
    for(const k of [-1,1]){
      const x=1.11*k;
      for(let i=0;i<2;i++){
        const y=.49+i*.53;
        q.box(x,y,-1.56,.708,.09,.72,iron,.16);
        tray(q,x,y+.18,-1.56,.68,.71,.18,sea,water);
        q.panel(x,y+.223,-1.196,.587,.167,water,.18);
      }
      for(let i=0;i<2;i++)q.box(x+(i-.5)*.642,.81,-1.26,.045,1.55,.045,iron,.14);
      q.box(x,.21,-1.58,.68,.33,.68,foam,.13);
      tub(q,x,.419,.369,.031,.317,v===1?'#db5c44':sea,water);
      q.pole(x,.292,.419,.365,.021,'#94d9dd',.2,12);
      q.beam([x+.084,1,-.07],[x+.05,.38,.347],.018,foam,.25);
    }
    tray(q,-.55,.81,-.421,1.58,.862,.136,foam,'#bde1ed');
    tub(q,.565,-.464,.364,.82,.182,v===1?foam:sea,water);
    tub(q,1.19,-.315,.244,.83,.171,'#da6040','#9eb1b4');
    shellfish(q,-1.11,.365,.419,[honey,foam,'#936655'],22);
    shellfish(q,1.11,.369,.419,['#724d3e','#996352','#d7aa71'],16);
    q.pole(1.19,1.03,-.315,.2,.07,'#f4b56e',.16,10);
  }else {
    for(const k of [-1,1]){
      for(const h of [.87,1.4]){
        const u=k*1.11;
        q.beam([u,h+.24,-1.84],[u+.07,h-.02,-1.52],.018,'#93e1dc',.28);
        for(let j=0;j<5;j++){
          q.orb(u+(j-2)*.105,h-.098+sin(j)*.031,-1.19,.058,.025,.006,paint[(j+v)%3][0],.14,0,.13,0,j*.22);
          q.orb(u-.22+.069*j,h+.014,-1.52+.162*sin(j),.041,.014,.025,'#dffff8',.45);
        }
      }
    }
    for(let j=0;j<27;j++){
      const a=sin(j*13.42),b=cos(j*1.478);
      q.orb(-.55+a*.693,.962,-.43+b*.348,.058,.031,.038,j%2?'#f9ffff':'#c5ecf1',.36,0,j);
      q.orb((j%2?-1.106:1.106)+a*.221,.396,.416+b*.192,.012,.023,.012,'#cef8ff',.6);
      q.orb(1.19+a*.138,1.076-.017*Math.abs(b),-.316+b*.123,.046,.026,.022,j%3?'#e88149':honey,.22,0,j);
    }
  }
  for(let i=0;i<7;i++){
    const a=(i%2-.5)*.13;
    fish(q,-1.213+.216*i,.99,-.202-a,paint[(v+Math.floor(i/3))%3],.19+sin(i)*.1,detail);
    fish(q,-1.173+.213*i,.99,-.584-a,paint[(v+1+Math.floor(i/4))%3],3.29,detail);
  }
  for(let i=0;i<4;i++)crab(q,.561+((i%2)-.5)*.287,1.058+.016*(i%2),-.467+(i<2?-.132:.132),i*1.83,detail);
}
function veggies(q,v,detail){
  for(let j=0;j<5;j++){
    const x=(j-2)*.539,idx=(j+v)%5;
    if(!detail){
      tray(q,x,.77,-.455,.515,.948,.117,bamboo,'#6d7a37');
      q.box(x,.858,.023,.511,.029,.034,honey,.22);
    }
    if(idx===0||idx===4){
      for(let i=0;i<5;i++){
        const u=x+(i%2-.5)*.22,z=-.172-.291*Math.floor(i/2);
        if(!detail)q.pole(u,1,z,.062,.235,'#e4f3b4',.18,6,.088,.18);
        for(let m=0;m<(detail?3:4);m++){
          const a=m*1.57+.57*i+(detail?.9:0);
          q.orb(u+.073*sin(a),1.15+(detail?.044:0),z+.067*cos(a),.077,.164,.064,['#71b53c','#509639','#b4cf45','#388e44'][(i+m+idx)%4],.27,0,a,.54);
        }
      }
    }else{
      const hues=[['',''],['#ec532c','#fb6b2c'],['#784799','#503b75'],['#ffbd33','#f69429']][idx];
      for(let i=0;i<13;i++){
        const top=i>9, u=x+(top?0:(i%2-.5)*.209),z=-.093-(top?(i-10)*.197+.16:Math.floor(i/2)*.17),y=top?1.11:.961;
        if(!detail)q.orb(u,y,z,.114,.095,idx===2?.131:.1,hues[i%2],.2,1,i,idx===2?.62:.05);
        else for(let l=0;l<2;l++)q.orb(u+.014*l,y+.09,z,.055,.013,.017,l?'#608439':'#396e33',.22,0,2*l+i);
      }
    }
  }
  for(const k of [-1,1]){
    const u=1.083*k;
    if(!detail){
      tub(q,u,.438,.363,.017,.326,bamboo,'#806740');
      for(const h of [.108,.257])q.pole(u,h,.438,.296+h*.237,.031,honey,.15,12);
      for(let j=0;j<6;j++){
        const a=j*2.39,d=Math.sqrt(j)*.101;
        q.orb(u+sin(a)*d,.424,.438+d*cos(a),.101,.133,.109,k>0?'#fdd74e':'#a0cb53',.16,1,a,.29);
      }
    }else{
      for(let j=0;j<16;j++){
        const a=j*.393;
        q.beam([u+.298*sin(a),.039,.438+.298*cos(a)],[u+.36*sin(a),.343,.438+.36*cos(a)],.012,'#935832',.18);
      }
    }
  }
}
function dried(q,v,detail){
  const seeds=['#a66535','#e78939','#824127','#f2bc7a','#c8422f'];
  if(!detail){
    q.box(0,1.634,-1.922,2.65,.886,.08,'#894830',.17);
    for(const h of [1.247,1.651]){
      q.box(0,h,-1.813,2.69,.05,.246,bamboo,.21);
      for(let j=0;j<10;j++){
        const x=(j-4.5)*.266;
        q.box(x,h+.183,-1.805,.226,.318,.165,[(v?'#ce322a':'#eb673e'),'#196c65','#ad3526'][Math.floor(j/3)%3],.33);
        q.panel(x,h+.183,-1.719,.094,.225,honey,.37);
      }
    }
    for(const u of [-1.15,1.15]){
      tub(q,u,.427,.301,.018,.476,'#ceaf7d','#643e32');
      shellfish(q,u,.512,.427,['#99592f','#d48945',honey],21);
    }
  }
  for(let i=0;i<5;i++){
    const x=(i-2)*.547,z=-.271,c=seeds[(i+v)%5];
    if(!detail){
      tub(q,x,z,.245,.772,.185,honey,c);
      q.pole(x,.913,z,.243,.031,bamboo,.16,12);
      for(let j=-1;j<=1;j++){
        const u=x+.153*j;
        q.pole(u,.993,-.699,.069,.316,i%2?'#5d392b':'#923c1f',.24,9);
        q.pole(u,1.024,-.699,.07,.106,'#f2c069',.21,9);
        q.pole(u,1.154,-.699,.072,.049,'#c4382e',.27,9);
      }
      q.box(x,.824,-.691,.497,.092,.223,bamboo,.26);
      for(let j=0;j<9;j++){
        const a=2.39*j,d=.06*Math.sqrt(j);
        q.orb(x+d*sin(a),1.033-d*.254,z+d*cos(a),.07,.05,.059,c,.23);
      }
    }else{
      for(let j=0;j<31;j++){
        const a=2.397*j,r=.033*Math.sqrt(j),u=x+r*sin(a),w=z+r*cos(a),h=1.096-r*.311+.014*cos(j*4.1);
        q.orb(u,h,w,.031,.018,.018,j%6===0?honey:j%3===0?'#b9572e':c,.23,0,a,.24);
      }
      for(let j=-1;j<=1;j++)q.box(x+.153*j,1.024,-.628,.029,.077,.008,'#d64222',.23);
    }
  }
}
function butcher(q,v,detail){
  const rind='#ffd9b5',loin='#dc6250',steak='#be4135';
  if(!detail){
    q.box(0,2.232,-.611,2.82,.048,.052,silver,.24);
    q.pole(-.228,.98,-.462,.387,.163,bamboo,.21,18);
    q.pole(-.228,1.054,-.462,.362,.043,'#eebb78',.18,18);
    tray(q,.777,.896,-.374,1.114,.617,.077,silver,foam);
    tray(q,-1.014,.896,-.401,.738,.741,.083,silver,foam);
    for(const u of [-1.08,1.084]){
      q.box(u,.2,.419,.68,.36,.561,'#bc3f36',.17);
      q.box(u,.373,.419,.717,.059,.589,'#e15442',.16);
      for(let j=0;j<6;j++)q.panel(u+(j-2.5)*.098,.242,.701,.063,.123,'#712726',.14);
    }
  }
  for(let j=0;j<6;j++){
    const x=(j<3?-1.29:.673)+.307*(j%3),h=1.79+.061*cos(j*3+v);
    if(!detail){
      q.pole(x,(h+2.22)/2,-.611,.012,2.22-h,silver,.2,6);
      q.orb(x,h,-.611,.119,.258,.091,rind,.14,1,0,0,-.081);
      q.orb(x,h-.02,-.583,.107,.214,.091,j%2?loin:steak,.2,1);
    }else{
      q.orb(x,h-.103,-.501,.078,.019,.013,rind,.18,0,0,0,.3);
      q.orb(x,h+.077,-.501,.064,.012,.012,rind,.18,0,0,0,-.21);
    }
  }
  if(!detail){
    for(let j=0;j<4;j++){
      const u=.389+j*.257;
      q.box(u,1.007,-.386,.223,.078,.47,rind,.22,j*.04);
      q.box(u,1.072,-.391,.215,.073,.466,loin,.26,j*.04);
      q.box(u,1.097,-.383,.049,.032,.468,rind,.22,j*.04);
    }
    for(let j=0;j<6;j++){
      const x=-1.185+j%2*.311,z=-.202-Math.floor(j/2)*.21;
      q.orb(x,1.027,z,.158,.079,.096,rind,.17,1,j*.13);
      q.orb(x,1.052,z,.143,.068,.088,steak,.13,1,j*.13);
    }
    for(let j=0;j<5;j++)q.orb(-.445+.096*j,1.142,-.467,.069,.078,.182,j%2?loin:steak,.16,1,.152*j);
  }
}
const makers={sea:aquatic,veg:veggies,dry:dried,meat:butcher};
export function stock(q,kind,v,detail){
  makers[kind](q,v,detail);
}
