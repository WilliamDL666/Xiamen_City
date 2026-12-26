// 船上陈设与船体本身使用相同坐标，依附原楼层、登船状态和实例批次。
import * as T from 'three';
import {carve,crafted} from './finish_carve.js?v=1012';
import {gold,shell,blue,oil,jade,red,amber,oak,tea,pearl,cup,book,posy,bottle,kettle,penCup} from './finish_objects.js?v=1012';
import {bun} from './finish_market.js?v=1012';
import {repeatDetail,speaker,ticketReader} from './finish_transit.js?v=1012';
const {PI,cos,sin}=Math,ink='#183459',mint='#7fb9b4',wine='#8d2f42',buff='#f5daac',silver='#ced7d8',copper='#c0804c';
function bell(k,x,y,z){
  k.disk(oil,x,y+.019,z,.107,.037,14);
  k.pot(gold,x,y+.031,z,[[0,.094],[.02,.106],[.028,.092],[.06,.079],[.08,.064],[.091,.02],[.098,.01]],14);
  k.disk(oil,x,y+.14,z,.009,.027);
  k.disk(gold,x,y+.156,z,.026,.011);
}
function gate(k,n){
  for(const s of [-1,1]){
    k.box(silver,s*.923,.76,0,.049,.746,.044);
    k.box(gold,s*.932,1.062,0,.046,.015,.062);
  }
  speaker(k,-.438,1.11,-.716,.809);
  ticketReader(k,.767,1.108,-.245,.878);
  k.box(blue,-.718,1.238,-.226,.337,.247,.041,.011);
  k.sign(-.718,1.238,-.201,.298,.212,n,'值船',blue,shell);
  k.box(gold,0,.228,.006,2.354,.019,.015);
}
const treats=['可颂','草莓蛋糕','果挞','蓝莓贝果','奶油泡芙'];
function pastries(k,x,y,z,qty=4,scale=1){
  k.at(x,y,z,0,scale,()=>{
    const w=.069+qty*.242;
    k.box(oak,0,.033,0,w,.064,.369,.046);
    k.box(gold,0,.05,0,w+.007,.014,.38,.047);
    k.box(shell,0,.064,0,w-.028,.011,.315,.034);
    for(let i=0;i<qty;i++)k.at((i-(qty-1)/2)*.239,.074,0,.183-.111*i,.838,()=>bun(k,treats[i%5]));
  });
}
export function seaGates(root,m,shops,at){
  if(!crafted)return;
  for(const [i,off] of [-39,-21,3,21].entries()){
    const u=m+off,t=at(u,19);
    carve(root,'海上之旅 · 值船柜台',k=>{
      for(let j=-2;j<=2;j++)k.at(j*2.6,0,-.63,PI,1,()=>gate(k,String.fromCharCode(65+i)+'0'+(3-j)));
      for(const side of [-1,1]){
        posy(k,side*6.202,1.113,.081,1.13,pearl);
        k.box(gold,side*6.47,.54,-.627,.04,.923,.081);
      }
    },{x:u,z:t,range:32});
  }
  for(const [j,[s,t]] of shops.entries()){
    const color=[jade,wine,tea][j];
    const menu=[['矿泉水','云茶','咖啡','果汁','纯牛奶'],['厦门馅饼','凤梨酥','鼓浪屿','花生糖','茶酥'],['摩卡','乌龙','拿铁','海盐','茉莉']][j];
    carve(root,'邮轮中心 · '+menu[0],k=>{
      for(let i=-13;i<=13;i++)for(let t=0;t<4;t++){
        const x=i*.339,y=.478+t*.523;
        k.sign(x,y+.224,-4.933,.246,.144,menu[(i+15+t)%5],'',[color,blue,red][(i+15+t)%3],shell);
        k.box(gold,x,y+.317,-4.966,.223,.011,.014);
      }
      for(const side of [-1,1]){
        const x=side*3.415;
        k.box(gold,x,.942,-1.539,1.916,.041,.05);
        k.box(gold,x,.141,-1.539,1.916,.027,.055);
        for(let i=0;i<17;i++)k.box(gold,x+(i-8)*.113,.537,-1.536,.021,.757,.015);
        k.box(color,x,.546,-1.506,1.4,.408,.051,.038);
        const lbl=['矿泉水   ¥3','厦门馅饼   ¥15','拿铁   ¥22'][j];
        k.sign(x,.543,-1.473,1.322,.347,lbl,['EXPRESS','XIAMEN GIFTS','COFFEE'][j],color,shell);
        if(j===1)for(let p=0;p<5;p++){
          const xx=side*3.413+(p-2)*.349,h=(p%2)*.121;
          k.box(buff,xx,1.22+h*.5,-1.986,.033,.228+h,.25,.005);
          k.sign(xx,1.229+h*.39,-1.852,.236,.159,menu[p],'',color,shell);
          k.line(gold,[[xx-.065,1.333+h,-1.986],[xx-.065,1.408+h,-1.986],[xx+.065,1.408+h,-1.986],[xx+.065,1.333+h,-1.986]],.011,5);
        }
        if(j===0){
          for(let p=0;p<6;p++)bottle(k,x-.749+.278*p,1.11,-1.805,[blue,jade,amber][p%3],1.24);
          for(let p=0;p<5;p++){
            const xx=side*3.413+(p-2)*.349;
            k.sign(xx,1.23,-2.012,.218,.143,menu[p],'',blue,shell);
          }
        }
        if(j===2){
          for(let p=0;p<3;p++)cup(k,x-.261+.274*p,1.111,-2.134,.88,p?pearl:blue);
          pastries(k,x,1.111,-1.744,5,.913);
        }
        if(side===1)bell(k,x+.78,1.111,-1.729);
      }
    },{x:s,z:t,range:31});
  }
}

export function seafrontLounge(root){
  const y=14.08;
  carve(root,'鼓浪屿号 · 迎宾台',k=>{
    for(let j=0;j<31;j++)k.box(copper,-.181,.507,(j-15)*.179,.047,.834,.031,.006);
    k.box(gold,-.194,.946,0,.05,.033,5.993);
    k.box(ink,-.224,.562,0,.035,.424,2.615,.017);
    k.sign(-.246,.571,0,2.516,.354,'鼓浪屿号    ·    宾客服务','GUEST SERVICES',ink,buff,-PI/2);
    for(const s of [-1,1]){
      const z=s*2.632;
      posy(k,.259,1.151,z,1.127,s===1?amber:ink,s===1?0:1);
      k.at(0,1.151,s*.881,-PI/2,1,()=>{
        book(k,0,.003,0,-.21,s>0?'海上之夜':'船上指南',s>0?jade:wine);
        penCup(k,-.145,.005,-.331,blue);
        if(s>0)bell(k,.276,.001,-.026);
        else ticketReader(k,.293,.003,-.136,.823);
      });
    }
  },{x:35,y,z:-7,range:30});
  for(const a of [-1,1])for(const x of [4,20]){
    repeatDetail(root,'海景休息区',x,y+.558,a*8,a>0?PI:0,21,k=>{
      kettle(k,-.046,.004,.015,1,ink);book(k,.435,.001,-.288,.06,'厦门',wine);
      posy(k,-.286,0,-.411,.619,pearl,1);
    });
  }
}

export function oceanSuite(root){
  carve(root,'705 · 床侧及写字台',k=>{
    for(const s of [-1,1]){
      const x=s*2.35;
      posy(k,x+s*.228,.781,9.259,.824,s>0?wine:blue,s>0?0:1);
      book(k,x-s*.14,.772,9.182,-2.94,s>0?'航程':'鹭江',s>0?red:jade,.939);
      cup(k,x-s*.261,.775,8.958,.72,blue,s);
    }
    k.at(7.994,.811,7.874,-PI/2,1,()=>{
      penCup(k,-.458,.002,-.14,ink);book(k,0,.001,-.08,.19,'海景',jade,1.227);
      k.box(silver,.247,.021,.056,.016,.016,.253,.007,.055);
      cup(k,.403,.001,-.061,.786,shell);
    });
  },{y:20.08,x:18.15,range:25});
}

function buffet(k){
  const dishes=['虾仁炒饭','海盐可颂','时蔬沙拉','迷迭香烤肉','南洋米糕','莓果奶油挞','香煎三文鱼','热带果盘'];
  for(let i=0;i<8;i++){
    const z=8.6-i*2.45;
    k.at(28.39,1.121,z,-PI/2,1,()=>{
      const tone=[jade,blue,wine,tea][i%4];
      k.box(silver,0,.012,-1.523,1.616,.143,3.188,.062);
      k.box(slate,0,.094,-1.511,1.494,.046,3.131,.084);
      for(const t of [-1,1]){
        k.box(tone,0,.123,-1.477+t*1.40,1.431,.024,.041);
        k.box(silver,.785*t,.173,-1.519,.044,.068,2.922,.018);
        k.box(gold,.648*t,.128,-1.55,.026,.026,2.579);
      }
      for(let a=0;a<4;a++)for(let j=0;j<3;j++){
        const x=(j-1)*.389,v=-.299-a*.412;
        k.at(x,.119,v,.101*(j-1)-.11*a,1,()=>{
          if(i===1||i===5){
            k.at(0,.003,0,.32,1.237,()=>bun(k,i===1?'可颂':(j===2?'草莓蛋糕':'果挞')));
          }else if(i===3||i===6){
            for(let t=0;t<3;t++){
              k.box(i===3?'#963f26':'#eb8351',-.085+t*.089,.041,.022,.079,.081,.263,.025);
              for(let m=-1;m<=1;m++)k.box(i===3?'#632f1d':'#ffbf91',-.091+t*.089,.083,.011+m*.053,.083,.006,.011,.001,.18);
            }
            for(let t=0;t<3;t++)k.ball(t===1?red:'#78ab45',.051*t-.016,.094-.016*t,.123,.041,.022,.027,7);
          }else if(i===2||i===7){
            for(let n=0;n<9;n++){
              const a=2.39*n;
              k.ball((i===2?['#61a24c','#ed5c34','#9ec356','#6fbc6e']:['#ffd045','#e46856','#7b457a','#d8ea93'])[n%4],.095*cos(a),.052+(n/9)*.098,.092*sin(a),.066,.039,.068,6);
            }
          }else if(i===4){
            k.pot('#e7e4b2',0,0,0,[[0,.143],[.044,.161],[.047,.161,1.01,'#65a77b'],[.095,.16],[.102,.157,.9,'#f2d38d'],[.151,.146]],9);
            k.ball(j%2?red:'#eca032',0,.165,0,.04,.02,.036);
          }else{
            k.ball(buff,0,.047,0,.171,.078,.154,9);
            for(let n=0;n<10;n++)k.ball([red,'#458a53','#ffa53a'][n%3],.11*cos(n*1.842),.111+.022*sin(n),.093*sin(n*1.842),.027,.018,.021,6);
          }
        });
      }
      k.box(tone,0,.062,.54,.968,.246,.029,.013);
      k.sign(0,.062,.561,.916,.196,dishes[i],'',tone,shell);
      k.box(gold,0,-.049,.54,1.036,.032,.091);
      k.line(silver,[[.372,.189,.183],[.561,.213,.339],[.645,.141,.548]],.018,7);
      k.line(silver,[[.287,.206,.188],[.561,.217,.312],[.645,.141,.548]],.018,7);
      k.ball(silver,.371,.19,.167,.054,.018,.079,8);
    });
  }
}
const slate='#284553';
export function oceanDinner(root){
  carve(root,'鼓浪屿号 · 餐台',buffet,{y:26.08,range:61});
  for(let t=0;t<3;t++)for(const side of [-1,1]){
    repeatDetail(root,'海景 · 双人位',-8+t*12,26.08,side*3.5,side>0?0:PI,19,k=>{
      for(const s of [-1,1]){
        cup(k,s*.516,.831,s*.453,.712,blue,s>.5?0:PI);
        k.pillow(s>0?wine:jade,0,.785,s*1.593,.581,.343,.22,gold,.072*s,.006,1,7);
        k.at(0,.922,s*.58,.36*s,.87,()=>bun(k,s<0?'草莓蛋糕':'蓝莓贝果'));
        k.line(silver,[[s*.416,.857,s*.276],[s*.408,.846,s*.086]],.007,5);
      }
      bottle(k,.326,.833,-.201,mint,.841);
      k.box(blue,-.422,.944,.057,.279,.241,.043,.011);
      for(const s of [-1,1])k.sign(-.422,.941,.057+s*.027,.239,.186,'海上餐厅','DINING',blue,buff,s>0?0:PI);
    });
  }
}

export function oceanStage(root){
  for(const s of [-1,1])for(let r=0;r<8;r++){
    repeatDetail(root,'星海剧场 · 剧目单 '+s,4+r*3.3,32.08,s*5.6,-PI/2,19,k=>{
      for(let j=0;j<5;j++){
        const u=(j-2)*1.3*s;
        k.box(tea,u,.807,.577,.578,.244,.046,.024);
        k.box(wine,u,.802,.604,.554,.209,.017);
        k.box(gold,u,.901,.616,.541,.016,.01);
        k.box(shell,u,.946,.598,.367,.192,.011,.003);
        k.sign(u,.978,.609,.361,.123,'海上之夜','',ink,shell);
        k.box(gold,u,1.221,.556,.43,.153,.039,.019);
        k.sign(u,1.221,.579,.391,.122,(s<0?'左  ':'右  ')+'0'+(j+1),'',ink,shell);
        k.ring(gold,u+.461,.769,-.215,.065,.065,.008,0,10);
        k.disk(tea,u+.461,.759,-.215,.064,.018,10);
        k.box('#f0bc6b',u,.296,.429,.538,.016,.023,0,0,.75);
      }
    });
  }
  carve(root,'星海 · 舞台乐器',k=>{
    for(const s of [-1,1]){
      k.box(oil,s*8.4,.565,4.46,1.399,1.12,.951,.104);
      for(const a of [-1,1]){
        const u=s*8.4+a*.321;
        k.ball(slate,u,.589,4.948,.283,.283,.094,14);
        k.ball('#181620',u,.589,5.01,.232,.232,.063,12);
        k.ball(glass,u,.589,5.06,.102,.102,.042);
      }
      for(let t=0;t<6;t++){
        const x=s*(.678+1.43*t);
        k.disk(oil,x,.074,6.981,.169,.147);
        k.ball(gold,x,.149,6.981,.13,.126,.133,9);
        k.ball(buff,x,.189,7.069,.091,.088,.081,10,0,.85);
      }
    }
    for(const x of [-5,0,5]){
      k.disk(oil,x,.029,.646,.215,.055,10);
      k.disk(silver,x,.804,.646,.023,1.607,7);
      k.line(oil,[[x,1.592,.646],[x+.134,1.627,.51],[x+.076,1.592,.236]],.024,7);
      k.ball(oil,x+.078,1.6,.238,.049,.05,.111);
      k.box(gold,x,1.023,.664,.043,.159,.028,.01);
    }
  },{x:47.5,y:32.83,z:0,yaw:-PI/2,range:49});
}
const glass='#456772';

function bridgeTools(k){
  const y=3.138;
  k.at(-1.475,y,3.82,PI,1,()=>{
    for(const s of [-1,1]){
      k.box(silver,s*.522,.023,.379,.19,.049,.204,.02);
      k.pot(oil,s*.522,.048,.381,[[0,.061],[.041,.05],[.058,.019],[.177,.018]],8,1,0,s*.143);
      k.ball(s===1?red:oil,s*.548,.235,.381,.061,.06,.067);
      k.box(oil,s*.424,.033,.088,.284,.061,.168,.016);
      k.sign(s*.424,.068,.088,.257,.146,s>0?'电源':'航向','',blue,mint,0,true);
      for(let j=-1;j<=1;j++){
        k.disk([mint,red,amber][j+1],.216*s+j*.059,.061,.437,.025,.046,8,.24);
      }
      for(let n=0;n<6;n++){
        const a=PI*n/6+(s===1?0:PI);
        k.ball(copper,.212*cos(a),.033+.211*sin(a),.615,.033,.033,.021,6);
      }
    }
    k.box(blue,0,.31,-.124,1.379,.042,.22,.015);
    k.box(mint,0,.289,-.009,1.221,.01,.009,.003,0,.55);
    k.ball(ink,0,.039,.631,.086,.088,.054);k.ball(gold,0,.039,.668,.049,.049,.025);
    k.box(blue,0,.054,.089,.399,.107,.193,.019);
    k.sign(0,.111,.089,.356,.18,'航  海  台','',ink,shell,0,true);
  });
}

export function yachtCabin(){
  if(!crafted)return [];
  const g=carve(new T.Group(),'鹭海 · 游艇内装',k=>{
    for(let i=0;i<4;i++){
      const z=-3.97+i*.865;
      k.at(-1.812,2.899,z,PI/2,1,()=>k.pillow(i%2?pearl:shell,0,0,0,.851,.633,.334,buff,-.129,0,1,8));
    }
    for(const i of [-1,1])k.at(-1.52,2.825,-2.68+i*1.222,PI*.5,1,()=>{
      k.pillow(i<0?amber:jade,0,0,0,.527,.49,.236,buff,-.113,i*.179,1,8);
    });
    k.at(-1.935,0,-2.638,PI/2,1,()=>{
      k.drape(blue,buff,0,.652,[[2.617,.061],[2.619,.3],[2.603,.741],[2.573,.806],[2.472,.823],[2.179,.837]],14,true,.007);
    });
    for(const z of [-3.18,-2.09]){
      k.line(buff,[[-.505,2.768,z],[-.454,2.764,z],[-.462,2.704,z],[-.505,2.718,z]],.011);
      k.disk(tea,-.57,2.813,z,.065,.003,14);
      k.ring(gold,-.57,2.816,z,.067,.067,.004);
      k.ring(shell,-.57,2.818,z,.041,.022,.004);
    }
    book(k,-.698,2.665,-2.901,PI/2-.153,'海湾',blue,.781);
    k.line(silver,[[-.43,2.677,-2.993],[-.461,2.68,-2.833]],.006);
    k.shade(-.59,2.053,-2.63,.883,1.784);
    for(let i=0;i<3;i++){
      const z=-2.95+i*.21;
      k.disk(silver,1.78,3.214+i*.043,z,.094,.026,9);
      k.sign(1.684,3.093,z,.143,.104,['黑茶','咖啡','牛乳'][i],'',jade,shell,-PI/2);
    }
    k.sign(1.585,3.416,-3.52,.499,.122,'  COFFEE    /    TEA','',ink,shell,-PI/2);
    for(const z of [-3.652,-3.508,-3.379])k.disk(oil,1.662,3.319,z,.026,.063,9);
    k.disk(tea,1.689,3.141,-3.52,.059,.006,12);
    for(let j=0;j<3;j++)bottle(k,2.031,2.989,-2.271+.146*j,[jade,red,blue][j],.872);
    k.at(1.604,2.989,-2.218,PI/2,1,()=>pastries(k,0,0,0,2,.809));
    for(const s of [-1,1]){
      k.pillow(shell,.428+s*.433,2.812,3.856,.876,.447,.514,buff,.276,s*.041,0,9);
      k.pillow(s<0?jade:blue,.428+s*.317,2.796,3.614,.567,.338,.209,buff,.186,-.13*s,1);
    }
    k.at(.425,0,0,PI,1,()=>{
      k.drape(blue,buff,0,1.915,[[2.722,-2.293],[2.747,-2.174],[2.729,-1.714],[2.71,-1.451],[2.654,-1.395],[2.492,-1.338]],20,true,.01);
    });
    book(k,.831,2.697,2.986,.193,'五缘湾',amber,.983);
    bridgeTools(k);
  });
  return [...g.children];
}

export function lagoonCabin(root){
  carve(root,'环岛路 · 海底套舱',k=>{
    for(const s of [-1,1]){
      k.at(s*2.111,-.947,1.387,-s*PI/2,1,()=>{
        k.pillow(s>0?amber:blue,0,0,.104,.517,.419,.19,buff,-.118,s*.11,1);
        k.pillow(jade,-s*.47,0,.016,.5,.393,.18,buff,-.146,-s*.176,1,8);
        book(k,s*-.987,-.188,.106,.218,'小岛',wine,.967);
      });
      k.pillow(shell,.465*s,-.61,4.094,.857,.557,.366,buff,.211,s*.061);
      k.pillow(mint,.407*s,-.626,3.749,.682,.459,.219,shell,.152,s*.085,1);
    }
    k.at(0,0,0,PI,1,()=>{
      k.drape('#246d7c',buff,.007,1.956,[[-.763,-3.328],[-.735,-3.232],[-.744,-2.731],[-.771,-2.474],[-.818,-2.413],[-1.039,-2.377]],22,true,.011);
    });
    k.pillow(blue,0,-.649,3.578,.57,.355,.216,buff,.104,-.024,1);
    book(k,-.544,-.739,3.019,-2.994,'海图',amber,.82);
    for(const s of [-1,1])k.ring(gold,.811*s,-1.617,1.827,.064,.064,.008);
  },{z:0,range:30});
}
