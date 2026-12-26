// 高层室内的陈设坐标全部取各层自己的中心，入住、点单、蹦极及电梯的触发点沿用原楼层。
import {carve,crafted} from './finish_carve.js?v=1012';
import {gold,shell,blue,oil,jade,red,amber,oak,tea,pearl,carpet,kettle,posy,cup,book,bottle,workPad,penCup,readingLamp} from './finish_objects.js?v=1012';
import {bun} from './finish_market.js?v=1012';
import {saleBag} from './finish_boutique.js?v=1012';
const {PI,sin,cos}=Math;
const linen='#ffe6bd',bronze='#b88855',ink='#113955',forest='#164953',mist='#a3cbc2',wine='#a13f38',lemon='#f1c16c',steel='#adc9cd',cream='#fff3db';
function bell(k,x,y,z,s=1){
  k.at(x,y,z,0,s,()=>{
    k.shade(0,.003,0,.126,.134);
    k.pot(bronze,0,0,0,[[0,.1,.82,tea],[.019,.102],[.023,.087,1,oil],[.027,.072],[.034,.083],[.047,.082,1.15,lemon],[.077,.064],[.089,.041],[.094,.013]],18);
    k.disk(steel,0,.106,0,.011,.03);
    k.ball(lemon,0,.129,0,.031,.009,.031);
  });
}
function slip(k,x,y,z,yaw=0,title='礼宾服务',tone=forest){
  k.at(x,y,z,yaw,1,()=>{
    k.box(oak,0,.013,0,.323,.026,.135,.011);
    k.box(bronze,0,.099,0,.318,.173,.017,.006);
    k.sign(0,.101,.011,.291,.143,title,'XIAMEN',tone,cream);
  });
}
function lounge(k,x,y,z,angle,w,detail=0){
  k.at(x,y,z,angle,1,()=>{
    const val=detail?mist:bronze;
    for(let i=0;i<3;i++){
      const q=w/3,u=q*(i-1);
      k.pillow(linen,u,.003,.039,q-.015,.688,.103,bronze,PI/2,0,0,9);
      k.pillow(cream,u,.279,-.311,q-.015,.584,.177,linen,-.105,0,3,10);
      if(i!==1){
        const r=i-1;
        k.pillow(detail?ink:forest,u+.041*r,.261,-.023,.537,.519,.263,lemon,-.199,-r*.16,0,12);
        k.ball(gold,u+.041*r,.263,.105,.018,.016,.011,8);
        k.pillow(i===0?val:'#c98449',u-.268*r,.177,.101,.427,.32,.221,cream,-.243,.156*r,3,9);
      }
    }
  });
}
export function concierge(root){
  carve(root,'帝景苑 · 礼宾与会客',k=>{
    k.sign(1.5,1.47,-9.86,.703,.363,'帝景苑','住户   /   访客登记',ink,lemon);
    k.box(forest,1.391,1.241,-9.48,.886,.018,.346,.017);
    k.box(oil,1.327,1.258,-9.463,.536,.022,.171,.012);
    for(let j=0;j<4;j++)for(let i=0;i<15;i++)k.box(j===0&&i===14?gold:'#47768c',1.097+i*.033,1.273,-9.524+j*.04,.028,.009,.031);
    k.ball(oil,1.728,1.279,-9.482,.047,.027,.063);
    penCup(k,2.136,1.235,-9.629,blue);
    posy(k,-2.411,1.23,-9.939,1.572,forest);
    for(let i=0;i<3;i++)book(k,-1.732,1.233+i*.033,-9.619,.224-i*.119,['楼册','鹭岛','访客簿'][i],[blue,pearl,red][i],1.08);
    workPad(k,-.948,1.232,-9.969,.186,1.18,2);
    slip(k,-.629,1.231,-9.44,-.108,'访客登记',ink);bell(k,.199,1.23,-9.47,1.23);
    k.box(ink,.621,1.242,-9.771,.428,.022,.517,.024);
    k.box(cream,.609,1.264,-9.779,.309,.021,.409,.012,-.059);
    k.line(gold,[[.763,1.283,-9.951],[.782,1.283,-9.727]],.009);
    k.sign(.615,1.277,-9.86,.23,.132,'住户服务','物业管理处',cream,teal,0,true);
    for(const s of [-1,1]){
      const x=s*6.95,z=-7.18;
      lounge(k,x,.672,z,-s*PI/2,3.65,1);
      const u=x-s*1.59;
      carpet(k,x,.143,z,3.746,4.899,forest,gold);
      posy(k,u,.694,z,1.076,blue);
      k.ring(bronze,u,.692,z,.689,.689,.009,0,38);
      k.at(u,.693,z,-s*PI/2,1,()=>{
        book(k,-.339,0,.18,.059,'岛屿',ink,.828);
        book(k,-.331,.028,.18,-.144,'沙坡尾',red,.822);
        cup(k,.373,.001,.263,1.195,cream,.337);
        bottle(k,.487,.001,-.12,blue,1.294);
        bottle(k,.394,.001,-.167,jade,1.073);
      });
    }
  },{range:39});
}
const teal='#08776e';
function pastry(k,x,y,z,i,n){
  k.at(x,y,z,i*.256,.782,()=>{
    k.disk(shell,0,.011,0,.145,.019,16);k.ring(amber,0,.024,0,.125,.125,.005);
    k.at(0,.027,0,.126,.978,()=>bun(k,n,i));
  });
}
function drink(k,x,y,z,tone=wine){
  k.at(x,y,z,0,1,()=>{
    k.shade(0,.004,0,.11,.086);
    k.pot(steel,0,0,0,[[.003,.055],[.022,.043,1,gold],[.024,.009],[.103,.009],[.13,.061,1,tone],[.176,.078],[.244,.069,1,lemon],[.246,.064,1.1,tone]],13);
    k.ring(cream,0,.244,0,.066,.066,.004);
    k.ball('#e98442',.047,.251,0,.041,.035,.008,7);
    k.line(jade,[[-.034,.237,-.02],[-.051,.329,-.026],[-.076,.337,-.03]],.005);
  });
}
export function lobbyBar(parent,f,L2W,angle){
  if(!crafted)return;
  const px=f.bx[1]-6,pz=f.bx[3]-6,[x,z]=L2W(px,pz);
  carve(parent,'康莱德 · 海景大堂吧',k=>{
    for(let j=0;j<10;j++){
      const a=PI+(j+.5)*PI/20;
      k.at(3.2*cos(a),0,3.2*sin(a),PI/2-a,1,()=>{
        k.box(forest,0,.53,.301,.46,.921,.023,.008);
        for(let i=-2;i<=2;i++)k.box(i%2?gold:bronze,.092*i,.524,.319,.021,.873,.031,.006);
        if(j===5)slip(k,0,1.114,.021,0,'大堂吧',ink);
        if(j===0||j===9)posy(k,0,1.113,-.01,1.211,ink);
        if(j===2||j===7)pastry(k,0,1.113,.033,j,j===2?'可颂':'草莓蛋糕');
        if(j===4){bottle(k,-.116,1.114,0,red,1.42);bottle(k,.031,1.114,.032,blue,1.233);bottle(k,.177,1.114,-.069,amber,1.51)}
        if(j%2){
          if(j!==5&&j!==7&&j!==9)drink(k,.008,1.114,.077,j===3?jade:red);
          k.disk(ink,0,.772,1,.217,.066,18);
          k.ring(gold,0,.805,1,.187,.187,.009,0,16);
          k.ring(bronze,0,.319,1,.143,.143);
          for(const s of [-1,1])k.line(bronze,[[s*.159,.757,1.1],[s*.151,1.021,1.166],[s*.133,1.072,1.174]],.014);
          k.pillow(forest,0,1.022,1.158,.413,.184,.091,gold,-.22,0,2,7);
        }
      });
    }
    for(let j=1;j<=3;j++)for(let i=0;i<8;i++)bottle(k,.141+.284*i,.617+.597*j,1.988,[blue,wine,jade][(i+j)%3],1.067+((i*j+2)%3)*.164);
    for(let i=0;i<3;i++)k.box(lemon,1.15,1.2+i*.599,1.934,2.565,.029,.021,.003,0,.26);
    k.sign(1.146,2.74,2.153,2.151,.399,'海景大堂吧','CONRAD   /   37 F',forest,cream,PI);
  },{x,y:f.y,z,yaw:angle,range:43});
}

function bath(k){
  // 双台盆之间只有窄边，瓶罐放在台面和毛巾旁。
  k.at(-14.425,.871,6.151,-PI/2,1,()=>{
    k.box(bronze,0,.011,.163,.448,.026,.181,.013);
    k.box(shell,0,.026,.163,.422,.014,.158,.008);
    for(let i=-1;i<=1;i++){
      const x=i*.125,h=i===1?.094:.139;
      k.pot(i===0?mist:ink,x,.034,.16,[[0,.047],[h,.049],[h+.026,.031],[h+.029,.021,1,gold],[h+.072,.026,1,bronze]],12);
      if(i!==1)k.box(gold,x-.026,h+.111,.162,.09,.015,.02,.004);
      k.sign(x,.034+h*.56,.211,.082,.061,['浴','润','香'][i+1],'',shell,oil);
    }
    for(const s of [-1,1]){
      const x=1.04*s;
      k.shade(x,.002,-.013,.093,.08);
      k.pot(cream,x,0,-.013,[[0,.051],[.136,.064],[.149,.066,1,gold],[.152,.056],[.124,.052,.68,steel]],13);
      for(let i=0;i<2;i++){
        k.line(i?teal:red,[[x,.128,-.012],[x+s*(i?-.011:.027),.248,-.014+i*.034]],.009);
        k.box(cream,x+s*(i?-.011:.027),.251,-.009+i*.031,.02,.043,.016,.005);
      }
    }
  });
  for(const s of [-1,1])for(let i=0;i<3;i++)k.box(forest,-14.49,.94+i*.085,6.14+1.63*s,.398,.083,.066,.007);
  posy(k,-14.49,1.146,4.51,.813,forest);
  k.box(ink,-14.49,1.202,7.77,.266,.106,.188,.021);
  k.pillow(cream,-14.49,1.282,7.77,.134,.082,.103,gold,.04);
}
function stove(k,x,y,z){
  k.at(x,y,z,0,1,()=>{
    k.pot('#3f5558',0,0,0,[[0,.143],[.02,.167],[.034,.182],[.154,.187],[.168,.193,1,gold],[.192,.188,1,steel],[.226,.104],[.231,.027,1,gold]],21);
    k.disk(ink,0,.252,0,.032,.046);
    for(const side of [-1,1])k.line(bronze,[[.175*side,.137,-.063],[.242*side,.147,-.055],[.251*side,.147,.061],[.172*side,.137,.061]],.013,8);
    k.ring(cream,0,.054,0,.185,.185,.003);
  });
}
export function presidentialFinish(root,f){
  if(!crafted)return;
  carve(root,'康莱德 · 四十五层起居空间',k=>{
    // 沙发由 room_studio 在本地坐标中统一布置布套和靠垫。
    kettle(k,11.614,.412,-5.301,.799,forest,.144);
    k.at(12.309,.412,-5.569,.094,.75,()=>cup(k,0,0,0,1.22,cream));
    // 原桌上的书、水果与电话保留。书桌对应已有的明信片互动。
    const z=f.bx[2]+4-f.c[1];
    k.at(4,.761,z,0,1,()=>{
      k.box(forest,0,.012,.105,.77,.021,.487,.042);
      k.box(cream,.065,.031,.104,.353,.009,.214,.004,.079);
      k.sign(.077,.036,.117,.257,.159,'厦门 · 鹭岛','明信片   /   45F',cream,ink,.079,true);
      k.line(bronze,[[-.226,.032,-.014],[-.131,.032,.195]],.01);
      k.box(gold,.601,.348,0,.116,.027,.103,.009);
      k.disk(cream,.6,.376,0,.118,.029,14);k.ball(gold,.6,.404,0,.023,.031,.023);
      penCup(k,.282,0,-.209,blue);
      book(k,-.527,0,.106,.223,'环岛',red,.895);
      book(k,-.521,.031,.097,.074,'旅行',ink,.803);
      readingLamp(k,-.829,0,-.181,1.129,linen);
      posy(k,.916,0,-.15,.809,forest,-1);
      for(let i=0;i<3;i++)k.box(oak,0,-.013,.424,.92-i*.05,.007,.021);
    });
    const w=-11.4;
    k.at(-5.2,.912,w,PI/2,1,()=>{
      k.pillow(cream,-.54,.037,.029,.416,.287,.083,bronze,PI/2,.07);
      k.pillow(mist,-.54,.113,.033,.387,.253,.086,gold,PI/2);
      k.box(bronze,-.541,.171,.029,.078,.034,.26,.009);
      book(k,.639,.001,.091,.197,'衣橱',blue,.662);
      k.box(forest,.421,.047,-.134,.179,.099,.179,.021);
      k.box(gold,.421,.091,-.134,.189,.027,.184,.009);
      k.ball(bronze,.421,.12,-.134,.037,.02,.037);
    });
    // 套房备餐间。
    stove(k,11.113,1.027,-1.541);
    k.box(steel,9.75,1.028,-1.542,.69,.019,.362,.009);
    k.box('#66838a',9.75,1.042,-1.542,.58,.013,.294,.007);
    k.disk(oil,9.764,1.052,-1.51,.053,.006);
    k.box(bronze,10.508,1.016,-1.507,.433,.026,.525,.022);
    for(let i=0;i<4;i++)bottle(k,10.368+i*.102,1.029,-1.688,[teal,wine,amber,tea][i],.817+(i%2)*.24);
    for(let i=0;i<5;i++)k.disk(cream,10.456,1.044+.018*i,-1.382,.136,.021,16);
    k.box(steel,11.322,1.258,-1.904,2.694,.019,.026,.009);
    k.box(steel,11.184,1.906,-1.876,1.957,.025,.022,.009);
    for(let j=0;j<4;j++){
      const x=10.458+j*.271;
      k.line(bronze,[[x,1.918,-1.883],[x,1.816,-1.873],[x,1.784,-1.712]],.013);
      k.line(tea,[[x,1.816,-1.704],[x,1.503,-1.693]],.014);
      if(j===0)k.box(ink,x,1.481,-1.691,.109,.114,.028,.011);
      if(j===3)k.ball(tea,x,1.472,-1.688,.047,.097,.017,8);
      if(j===1||j===2)k.ball(steel,x,1.464,-1.682,.064,.083,.036,8);
    }
    k.sign(12.563,1.762,-.98,.422,.26,'45 F','客房服务',forest,shell);
    k.box(ink,12.562,1.762,-.992,.462,.291,.022,.011);
    penCup(k,8.561,1.002,-1.754,forest);
    kettle(k,8.886,1.002,-1.451,.854,mist);
    for(let i=0;i<4;i++){
      const x=6.6+.26*i;
      k.disk(cream,x,1.053,5.2,.039,.096,10);
      k.disk(forest,x,1.168,5.2,.031,.027,10);
      k.sign(x,1.047,5.241,.07,.071,'椰','',cream,teal);
    }
    // 六席餐桌。
    for(const s of [-1,1]){
      for(let i=-1;i<=1;i++){
        const x=11.55+i*1.21,z=6.83+s*.445;
        k.ring(gold,x,.938,z,.141,.141,.004,0,23);
        k.box(bronze,x,.963,z,.119,.046,.069,.007);
        for(const q of [-1,1])k.box(lemon,x,.986,z+.021*q,.114,.008,.006);
        k.box(cream,x+.37*s,.902,z+.019*s,.132,.018,.159,.009,-.121*s);
        k.sign(x+.37*s,.915,z+.019*s,.121,.136,'晚餐','海景',cream,tea,s>0?0:PI,true);
        k.pillow('#bf8a5a',x,.519,6.83+1.229*s,.597,.53,.087,cream,PI/2,.012,3,7);
      }
      const x=11.55+s*.69;
      k.disk(bronze,x,.916,6.83,.14,.037,16);
      for(let j=-1;j<2;j++){
        const x1=x+j*.079,h=j===0?.297:.17;
        k.disk(cream,x1,.935+h*.5,6.83,.035,h);
        k.ball('#ffcf70',x1,.946+h,6.83,.018,.054,.018,6,.192,.377);
      }
      pastry(k,11.55+1.32*s,.89,6.83,0,s>0?'可颂':'果挞');
    }
    bath(k);
  },{range:41});
}

export function summit(root,f){
  if(!crafted)return;
  const obs=f.k==='obs',cases=['可颂','蓝莓贝果','果挞','草莓蛋糕','奶油泡芙'];
  carve(root,obs?'云上厦门 · 糕点文创':'天台装备 · 护具与签领',k=>{
    if(obs){
      for(let i=0;i<5;i++)for(let r=0;r<2;r++){
        const x=9.86+i*.285,y=1.104+.256*r,n=(i+r*3)%cases.length;
        pastry(k,x,y,.856,n,cases[n]);
        k.box(ink,x,y+.017,.609,.203,.066,.021,.006);
        k.sign(x,y+.017,.592,.192,.06,cases[n],'',ink,cream,PI);
      }
      for(let i=0;i<4;i++){
        const x=8.859+i*.22;
        k.disk(tea,x,1.179,.86,.059,.006);
        k.ball(cream,x-.014,1.184,.856,.019,.004,.032,7,.303);
        k.sign(x,1.119,.791,.064,.044,'岛','',cream,teal,PI);
      }
      k.sign(8.62,1.309,.906,.352,.212,'云上咖啡','55 F',forest,cream,PI);
      bell(k,8.29,1.067,.606,.903);
      for(let j=0;j<15;j++){
        const x=6.98+j*.288,c=[blue,amber,wine,jade][j%4];
        k.sign(x,2.057,2.572,.071,.082,'云','',c,cream,PI);
      }
      for(const x of [7.273,7.754,8.197]){
        k.pot(tea,x,1.637,1.208,[[0,.1],[.071,.123],[.198,.138],[.209,.144,1,steel],[.236,.151,1,ink]],12);
      }
      const [u,v]=f.giftAisle||[-13.6,3.8];
      for(const s of [-1,1]){
        for(let i=0;i<6;i++){
          const x=u-.8+.314*i,z=v+s*.161;
          for(let j=0;j<3;j++){
            const y=[.235,.655,1.035][j],name=['花茶','潮音','海风','双帆','云朵','金砖'][i];
            if(j===2){
              k.sign(x,y+.125,z+s*.11,.115,.051,name,'',cream,tea,s===1?0:PI);
              k.ring(cream,x,y+.227,z,.104,.104,.004);
              k.ring(gold,x,y+.032,z,.104,.104,.006);
            }else{
              k.sign(x+.039,y+.118,z+s*.126,.114,.098,name,'',ink,lemon,s===1?0:PI);
              for(let n=-1;n<=1;n+=2)k.ball(lemon,x-.044+n*.046,y+.258,z,.056,.026,.029,7,n*.294);
              k.ball(wine,x-.044,y+.249,z,.031,.026,.028,7);
            }
          }
        }
        k.box(forest,u,.95,v+s*.361,1.321,.137,.033,.008);
        k.sign(u,.949,v+s*.383,1.249,.114,'云上厦门    /    城市手信','',forest,cream,s===1?0:PI);
      }
      for(let j=0;j<3;j++)for(let i=0;i<9;i++){
        if(j!==0||i%2===1)continue;
        const x=-11.008+i*.504,y=1.039+.492*j;
        k.sign(x,y+.19,1.897,.217,.134,['鹭岛','海峡','云端'][j],'',cream,teal,PI);
      }
      for(const s of [-1,1]){
        saleBag(k,-9+s*1.816,1.068,1.36,s===-1?blue:wine,1.23,PI,'云上厦门');

      }
    }else{
      const [u,v]=f.host||[-8.5,2],[X,Z]=f.caps||[8.5,0];
      k.sign(u-.09,1.162,v-.43,.399,.22,'装备登记','58 F    /   领取',forest,cream,-PI/2);
      posy(k,u+.112,1.019,v+.819,.82,forest,-1);
      k.sign(u,1.135,v+.471,.226,.205,'登顶','58 F',blue,cream,-PI/2,true);
      penCup(k,u+.154,1.018,v-.781,ink);
      bell(k,u-.2,1.018,v+.117,.82);
      slip(k,u-.306,1.019,v+.582,-PI/2,'领取须知',ink);
      for(let j=0;j<3;j++){
        const y=.178+j*.542;
        for(let i=-1;i<=1;i++){
          const z=Z+i*.599;
          k.sign(X+.237,y+.226,z,.113,.063,'58','',ink,cream,PI/2);
          for(const s of [-1,1]){
            k.line(oil,[[X+.146,y+.148,z+s*.138],[X+.119,y+.065,z+s*.149],[X+.167,y+.056,z+s*.021]],.012,6);
            k.ball(steel,X+.166,y+.056,z+s*.019,.012,.01,.017);
            k.line(cream,[[X+.2,y+.172,z+s*.055],[X+.173,y+.216,z+s*.077],[X+.119,y+.265,z+s*.071],[X+.049,y+.294,z+s*.069]],.009,6);
          }
          k.box(ink,X+.281,y+.002,z,.033,.091,.252,.007);
          k.sign(X+.303,y+.002,z,.239,.075,['小号','中号','大号'][j]+' 0'+(j*3+i+2),'',ink,cream,PI/2);
        }
      }
    }
  },{range:45});
}
