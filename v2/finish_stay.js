// 宴会、接待、客房与泳池共用同一组小物。随对应楼层装载和释放。
import {carve,crafted} from './finish_carve.js?v=1012';
import {kettle,cup,bottle,book,penCup,posy,oil,shell,gold,oak,pearl,amber,red,jade} from './finish_objects.js?v=1012';
const {sin,cos,PI}=Math;
const milk='#fff7e4',glass='#d9eee5';
const house={
 lujianghotel:['鹭 江','LUJIANG',jade,'#a96c3b'],panji:['磐 基','PANJI','#4c3030','#9caa84'],
 kempinski:['凯 宾 斯 基','KEMPINSKI','#244657','#de9951'],westin:['佰 翔 澜 悦','FLIPORT','#52465c','#ac94bb'],
 sheraton:['喜 来 登','SHERATON','#862f31','#dfc6a2'],conrad:['康 莱 德','CONRAD','#174455','#86abad']
};
export function hotelTrim(parent,id,decor){
  if(!crafted||!decor.length)return;
  const [name,eng,ink,pop]=house[id]||house.kempinski,lake=id==='kempinski';
  carve(parent,name+' · 客用品',k=>{
    const {box:b,at,disk,pot,line,ring,ball,pillow,sign,shade}=k;
    for(const [what,x,y,z,yaw=0,a,c,d] of decor)at(x,y,z,yaw,1,()=>{
      if(what==='sofa'){
        for(const n of [-1,1]){
          pillow(n<0?pop:ink,n*(a*.5-.42),.701,-.055,.478,.44,.231,'#f7d190',-.202,-n*.14,n<0?2:0,7);
        }
        line('#f9d999',[[-a*.48,.466,.38],[0,.467,.38],[a*.48,.466,.38]],.006);
      }
      if(what==='front'){
        // 黄铜按铃，欢迎卡与房卡套。
        const signx=a*.119;
        book(k,-signx,.004,.155,.196,'入住登记',ink,1.18);
        penCup(k,-signx-.253,.01,.097,ink);
        pot(oil,.046,0,.218,[[.002,.115],[.031,.108],[.042,.08,1,gold],[.072,.08,1.1,gold],[.114,.057,1.28,gold],[.126,.011,1,gold]],16);
        disk(gold,.046,.137,.218,.015,.042);disk(gold,.046,.16,.218,.041,.019);
        b(ink,signx+.069,.017,.214,.505,.032,.174,.014);
        b(gold,signx+.069,.107,.211,.491,.206,.028,.013);
        sign(signx+.069,.11,.227,.468,.187,name,eng,ink,shell);
        if(a>4.9){
          for(const s of [-1,1])posy(k,s*a*.339,.004,-.112,1.244,ink,s>0?1:4);
          if(lake){
            for(let j=0;j<4;j++){
              b(j%2?gold:ink,-2.031,.033+j*.057,.104,.475,.057,.36,.014,j*.062);
              b(shell,-2.031,.041+j*.057,.282,.338,.021,.035);
            }
          }
        }
        for(let j=-1;j<=1;j++)b(j?gold:ink,j*.033,.019,-.366,.041,.026,.198,.008,.66);
      }
      if(what==='bed'){
        for(const s of [-1,1]){
          pillow(milk,.514*s,.846,.651,.995,.527,.422,'#e9cdb0',-.223,-s*.031);
          pillow(shell,.5*s,.778,.867,.967,.348,.324,'#dcaa69',-.24,.039*s);
          pillow(ink,.394*s,.848,1.074,.583,.305,.184,pop,-.31,.076*s,2);
          b(oil,s*1.798,.859,.331,.271,.122,.044,.012);
          for(let j=-1;j<=1;j++)b(j===1?gold:milk,s*1.798+j*.079,.857,.357,.061,.077,.012,.004);
          book(k,1.344*s,.624,.743,-.056*s,s<0?'厦门漫游':'客房服务',ink,.742);
          for(let j=0;j<3;j++)b(gold,1.586*s,.117+j*.19,.973,.661,.009,.016);
          line('#ecc086',[[1.09*s,.646,1.272],[1.132*s,.421,1.322],[1.131*s,.276,1.306]],.012,5);
        }
        // 床尾巾按被子的截面弯曲，外侧落在床沿之下。
        for(const [i,z] of [1.986,2.33].entries()){
          const q=[[-1.141,.237],[-1.126,.498],[-1.077,.653],[-.99,.728],[-.783,.748],[-.414,.756],[0,.745],[.413,.762],[.79,.744],[.99,.731],[1.08,.646],[1.14,.456],[1.141,.235]];
          line(i?gold:shell,q.map(([x,y])=>[x,y,z]),.011,6);
        }
        if(id!=='sheraton'){
          b(pop,0,.37,3.013,1.911,.152,.465,.052);
          pillow(pop,0,.45,3.013,1.942,.547,.19,gold,-PI/2,0,0);
          k.drape(ink,shell,-.509,.436,[[.538,2.796],[.554,2.925],[.554,3.106],[.539,3.218],[.491,3.28],[.403,3.284],[.296,3.287],[.274,3.291],[.243,3.297]],19,true,.009);
          for(const u of [-.733,-.349,0,.349,.733])b(gold,u,.202,3.257,.041,.151,.034,.009);
        }
      }
      if(what==='desk'){
        penCup(k,.892,.003,-.162,ink);cup(k,.537,.003,.113,1.03,shell);
        b(ink,.587,.017,-.207,.373,.033,.135,.012);
        b(gold,.587,.127,-.242,.363,.218,.04,.013);
        sign(.587,.127,-.22,.347,.19,name,'XIAMEN',ink,milk);
        sign(0,.022,0,.301,.325,'手记','',milk,ink,0,true,'note');
      }
      if(what==='tray'){
        if(a>.66)kettle(k,0,.005,.332,.736,ink,.138);
        else book(k,-.064,.001,.206,.18,'海风',ink,.717);
        ring(gold,0,.001,0,a-.038,a-.038,.008,0,26);
      }
      if(what==='bloom'){
        // 原花瓶内的小花枝与轮廓，部分与主花错开。
        at(0,0,0,0,a,()=>{
          ring(gold,0,.21,0,.252,.252,.014);
          ring(shell,0,.364,0,.183,.183,.01);
          for(let j=0;j<9;j++){
            const phi=j*2.399,dx=sin(phi)*(.391+.083*sin(j*6)),dz=cos(phi)*.389;
            const dy=.771+sin(phi*3)*.147;
            line('#366237',[[0,.527,0],[dx*.76,.712,dz*.76],[dx,dy,dz]],.009,4);
            for(let i=0;i<4;i++)ball(j%2?shell:pop,dx+.045*sin(1.57*i),dy,dz+.048*cos(1.57*i),.061,.069,.052,5);
            ball(amber,dx,dy+.056,dz,.045,.048,.044,5);
          }
        });
      }
      if(what==='crystal'){
        // 晶片吊灯。按层高与半径改变下垂长度，保留吊杆和原有灯芯。
        if(a<.605)return;
        for(const s of [1.011,1.07])ring(s>1.05?gold:'#fff1c1',0,-.053,0,a*s,a*s,.018,s>1.05?0:.91,40);
        for(let i=0;i<c;i++){
          const t=i*2*PI/c,l=a*1.036,dx=sin(t)*l,dz=cos(t)*l,L=Math.min(.68,y-2.35,.266+.17*(1+sin(t*3+1)));
          if(L<.11)continue;
          line(gold,[[dx,0,dz],[dx,-L,dz]],.006,4);
          pot(i%3?'#fff6d0':pop,dx,-L-.07,dz,[[0,.006,.83],[.086,.037],[.145,.023,1.23],[.23,.01]],5,1,.69);
        }
      }
      if(what==='buffet'){
        const w=a;
        for(const j of [-1,1]){
          const q=j*(w*.5-.289);
          b(ink,q,.01,.334,.303,.023,.124,.011);
          b(gold,q,.134,.332,.278,.239,.029,.003);
          sign(q,.143,.348,.254,.188,c,j<0?'FRESH':'XIAMEN',ink,shell);
        }
        for(let j=0;j<Math.floor(w/.7);j++){
          const xx=-(Math.floor(w/.7)-1)*.34+j*.68;
          disk(oak,xx,.029,-.558,.071,.059,8);
          disk(j%2?pearl:ink,xx,.087,-.558,.076,.094,8);
          const kind=j%4===0?red:j%4===1?amber:jade;
          for(let m=0;m<5;m++)ball(kind,xx+.043*sin(m*1.95),.143,-.558+.033*cos(m*1.95),.029,.023,.033,5);
        }
        if(d){
          for(let j=-1;j<=1;j++){
            const xx=j*w*.261;
            disk(ink,xx,1.183,.362,.029,.244,8);
            pot('#ca884a',xx,.88,.362,[[0,.138],[.047,.154],[.232,.059]],12);
            disk('#fff1bc',xx,.875,.362,.119,.018,12,1.8);
          }
        }
      }
      if(what==='pool'){
        // 铺巾和卷巾置于躺椅脚端。扶手高度、上下水点均不变。
        for(const q of [-1,1]){
          line(q===1?milk:pop,[[q*.009,.081,-.027],[q*.304,.081,-.027]],.081,12);
          line(gold,[[q*.205,.081,-.027],[q*.241,.081,-.027]],.083,12);
        }
        shade(0,.004,0,.401,.147);

      }
      if(what==='swim'){
        for(const s of [-1,1]){
          for(let i=-Math.floor(a*.45);i<=a*.45;i++){
            const dx=i*.958,dz=s*(c*.5+.084);
            b('#2f717b',dx,.001,dz,.921,.027,.109,.008);
            for(let t=0;t<8;t++)b(glass,dx+(t-3.5)*.115,.015,dz,.049,.011,.107);
          }
        }
      }
    });
  },{range:84});
}

// 凯宾斯基二楼单独建台。胡椒磨、餐巾、迷你酱碟和果塔夹层各用独立轮廓。
export function lakeMise(parent,bars,seats){
  carve(parent,'湖畔餐厅 · 灶台和摆台',k=>{
    const {at,box:b,pot,ring,ball,disk,sign,line}=k;
    for(const [i,[x,z,w]] of bars.entries())at(x,1.073,z,0,1,()=>{
      const hot=i<4;
      for(const t of [-1,1]){
        const u=t*(w*.5-.623),v=hot?.31:.57;
        // 调料罐、琥珀色油瓶、金属长柄勺。
        if(hot||i===7){
          for(let j=0;j<3;j++){
            const q=v-.247*j;
            pot('#585353',u,0,q,[[0,.091],[.021,.11],[.085,.116],[.088,.102,1,gold],[.031,.078,1,shell]],10);
            disk([red,jade,amber][j],u,.071,q,.102,.011,10);
            for(let a=0;a<5;a++){
              const s=a*1.256;
              ball(j===0?'#ef912b':j===1?'#9bce47':'#f9d68c',u+.061*sin(s),.078,q+.055*cos(s),.025,.01,.018,4);
            }
            line(pearl,[[u,.082,q],[u-.169*t,.184,q+.076]],.009);
          }
        }
        if(i===5){
          for(let j=0;j<4;j++){
            const xx=u+t*.126*(j%2),zz=.63-.103*Math.floor(j/2);
            for(let f=0;f<2;f++){
              const tone=[red,jade,'#f3a787','#794e41'][j];
              pot(tone,xx,.109*f,zz,[[0,.042],[.023,.058],[.04,.059],[.043,.058,1,shell],[.06,.058,1,shell],[.062,.059],[.086,.062],[.109,.039]],9);
            }
          }
        }
        if(i===6||i===4)bottle(k,u,.002,v,i===4?jade:amber,1.239);
      }
      if(i===5){
        for(let a=-3;a<=3;a++){
          const ux=a*.84;
          for(let j=0;j<6;j++){
            const dz=[.117,.244,-.245][j%3];
            const dx=j>=3?.159:-.159;
            if(j%3===0)continue;
            pot(j%2?'#eaa17d':'#7c4228',ux+dx,.042,dz,[[0,.045],[.099,.078],[.11,.073],[.115,.066,1,milk],[.165,.041,1,milk],[.177,.017,1,red]],9);
            ball('#ae2b38',ux+dx,.192,dz,.029,.043,.031,6);
          }
          if(a%2===0){
            b(oil,ux,.042,.961,.302,.019,.115,.009);
            b(gold,ux,.126,.978,.321,.174,.029,.008);
            sign(ux,.13,.995,.29,.144,'莓果芝士塔','BERRY',red,shell);
          }
        }
      }
      if(i===6){
        for(let l=-2;l<=0;l++){
          const u=l*.847;citrus(u,.65,.292,l);
          function citrus(x,y,z,n){
            disk(oil,x,y+.278,0,.089,.045,10);
            for(let v=0;v<8;v++)ball(n===-1?'#ffbfb3':'#fff888',x+.081*cos(v*.785),y+.02+.073*sin(v*.785),z-.017,.042,.04,.014,6);
            b(oil,x,y+.019,z,.237,.128,.026,.012);
            sign(x,y+.018,z+.015,.226,.109,['香橙','西瓜','青苹果'][n+2],'',jade,shell);
          }
        }
      }
    });
    for(const [i,[x,z,n]]of seats.entries()){
      const r=n>2?1.073:.756;
      for(let j=0;j<n;j++)at(x,.854,z,PI/2-j*2*PI/n,1,()=>{
        const v=r-.251;
        // 餐盘下的织纹圆垫、金边、餐巾扣。
        disk(i%2?'#bd815d':'#a67949',0,-.003,v,.227,.007,18);
        ring(gold,0,.003,v,.224,.224,.005,0,20);
        b(j%2?milk:'#f0ba62',.223,.003,v,.083,.009,.287,.008);
        b(gold,.224,.025,v-.026,.094,.019,.053,.004);
        line(oil,[[.217,.014,v-.102],[.217,.014,v+.14]],.004);
      });
    }
  },{range:69});
}
