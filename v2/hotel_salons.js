import {crafted} from './finish_carve.js?v=1012';
import {executiveTrim} from './finish_executive.js?v=1012';
import {atelier} from './stay_atelier.js?v=1012';
import {fitout} from './arcade_kit.js?v=1012';
import {makeFolk} from './toyfolk.js?v=1012';

export const styles={
  kempinski:['凯宾斯基','湖心金厅','#1e5357','#be783e','#f9e7cc','#523c39','#a63d40'],
  conrad:['康莱德','海峡云阁','#22375b','#be8d5c','#f9f2e1','#372f36','#4f9dae'],
  lujianghotel:['鹭江宾馆','鹭江茶寮','#265854','#b45431','#edd6b1','#502926','#b9362c'],
  westin:['佰翔澜悦','云翼长廊','#245c88','#698ea2','#e0eff1','#264459','#eda457'],
  panji:['磐基希尔顿','琥珀书廊','#73374c','#b77b49','#ffe3bc','#402733','#e08e4b'],
  sheraton:['喜来登','悦庭花房','#1f5d52','#b48354','#f3edd3','#35433b','#da795a']
};
const tau=2*Math.PI,gold='#dfb773',white='#fff9eb',light='#fff0b9',ink='#272330';

export function furnishSky(ctx,h,block){
  const {id,root}=h,[hotel,title,hue,wood,pale,dark,pop]=styles[id];
  const T=ctx.THREE,k=fitout(T,root,title+' · 酒廊与行政套房'),{box:b,tube:t,oval:o,beam,sign,panel,turn,plant}=k;
  const lush=id==='sheraton',books=id==='panji',tea=id==='lujianghotel',sky=id==='westin',sail=id==='conrad';
  const H=4.78,both=[-1,1];
  const decor=atelier(T,root,id,30,25,H,{blank:true,name:'行政层 · 观景廊'});
  function wall(x,z,w,d,c=dark){
    b(x,.04,z,w,H,d,c);block(x,z,w,d);
  }
  function pot(x,z,q=1){
    plant(x,.06,z,q);block(x,z,q*.82,q*.82);
  }
  function rug(x,z,w,d,col){
    b(x,.061,z,w,.008,d,dark);b(x,.069,z,w-.1,.006,d-.1,gold);b(x,.075,z,w-.19,.006,d-.19,col);
    for(const n of both){
      b(x,.081,z+n*(d/2-.25),w-.46,.006,.027,gold);
      b(x+n*(w/2-.25),.081,z,.027,.006,d-.46,gold);
      for(let i=-2;i<=2;i++)b(x+i*.34,.088,z+n*(d/2-.25),.167,.008,.167,i%2?gold:white,.785);
    }
  }
  function sofa(x,z,w,n=1,col=hue){
    b(x,.105,z,w-.18,.23,.91,dark);b(x,.26,z,w,.31,1,col);
    b(x,.31,z-n*.42,w,.69,.22,col);
    for(const m of both){
      b(x+m*(w/2-.095),.32,z,.19,.46,1.04,col);
      if(!crafted)o(x+m*(w/2-.49),.788,z-.159*n,.314,.321,.18,m===n?pale:pop,10);
      if(!crafted)o(x+m*(w/2-.49),.8,z+.018*n,.042,.042,.015,gold);
    }
    for(let j=0;j<3;j++)b(x+(j-1)*(w-.39)/3,.52,z+.108*n,(w-.46)/3,.124,.75,col);
    for(const y of [.37,.946])b(x,y,z-n*.537,w-.049,.024,.026,gold);
    for(let j=0;j<4;j++)b(x+.239*w,.374+j*.041,z-n*.548,w*.29,.022,.018,j%2?hue:pale);
    b(x+.239*w,.536,z-n*.548,w*.29,.462,.021,pop);
    b(x+.239*w,.997,z-n*.411,w*.29,.013,.303,pop);
    for(let j=0;j<12;j++)b(x+w*(.108+j*.023),.284,z-n*.55,.012,.095,.012,gold);
    block(x,z,w,1);
  }
  function bouquet(x,y,z){
    turn(x,y,z,[[.124,0,hue],[.16,.19,pop],[.072,.304,pale],[.08,.344,gold]],16);
    for(let j=0;j<10;j++){
      const q=x+.173*Math.cos(j*2.399),v=z+.173*Math.sin(j*2.399),u=y+.44+j%4*.068;
      beam(x,y+.268,z,q,u,v,.012,'#427443',5);
      o(q,u,v,.094,.086,.094,j%3===0?white:j%2?'#ee7179':'#f6bb6b',6);
      o(q,u+.078,v,.045,.025,.045,gold,6);
    }
  }
  function fruit(x,y,z){
    turn(x,y,z,[[.124,0,gold],[.156,.042,hue],[.282,.098,pale],[.284,.127,gold],[.254,.121,white],[0,.063,white]],20);
    for(let j=0;j<10;j++){
      const r=j<6?.174:.087,q=x+r*Math.sin(j*2.4),v=z+r*Math.cos(j*2.4),u=y+(j<6?.144:.25);
      o(q,u,v,.081,.085,.081,['#c43e36','#96b434','#fc8f26'][j%3],9);
      o(q+.018,u+.072,v,.04,.019,.021,'#478441',6);
    }
  }
  function teaTable(x,z){
    t(x,.075,z,.62,.044,dark,22);t(x,.12,z,.38,.375,wood,22);
    t(x,.485,z,.887,.04,gold,26);t(x,.525,z,.905,.044,pale,26);
    k.latte(x-.44,.569,z+.13);k.latte(x+.29,.569,z-.24);k.pastry(x+.21,.569,z+.3,true);
    fruit(x-.166,.57,z-.18);
    b(x-.179,.569,z+.421,.427,.038,.309,wood,.14);b(x-.186,.607,z+.417,.42,.029,.303,white,-.06);
    b(x-.19,.636,z+.412,.422,.015,.299,hue,-.06);b(x-.22,.652,z+.374,.296,.01,.105,gold,-.06);
    for(let i=0;i<3;i++)b(x-.21,.653,z+.469+i*.029,.258-i*.03,.009,.011,white,-.06);
    block(x,z,1.66,1.66);
  }
  function lantern(x,z,y,r,c){
    t(x,y,z,.015,H-y,dark,6);
    turn(x,y,z,[[0,-r,gold],[r*.46,-r,gold],[r*.51,-r*.83,wood],[r,-r*.45,c],[r,r*.34,c,1.23],[r*.53,r*.77,pale],[r*.51,r,gold],[0,r,gold]],16);
    if(tea)t(x,y-r*1.62,z,.031,r*.7,pop);
  }
  function motif(x,z,r,y){
    // 各酒店的中庭吊饰：书页灯、帆片、榕叶、红灯笼、云翼或水晶管。
    t(x,H-.12,z,r+.07,.11,dark,36);
    for(let j=0;j<24;j++){
      const a=tau*j/24,q=x+Math.sin(a)*r,u=z+Math.cos(a)*r;
      const v=y+.2*Math.cos(3*a)+.24*Math.sin(a);
      if(tea){if(!(j%3))lantern(q,u,v,.31,pop);continue;}
      t(q,v,u,.009,H-v,wood,5);
      if(books||sky||sail){
        for(const m of both)panel([[q,v,u-.18],[q,v,u+.2],[q+m*.48,v+(sail?.87:.24),u+.12],[q+m*.38,v+.3,u-.24]],m===1?light:books?pop:sky?'#81c3df':gold);
      }else if(lush){
        for(let l=0;l<6;l++)o(q+.14*Math.cos(l*2.39),v+.114*l,u+.14*Math.sin(l*2.39),.124,.176,.124,l%2?'#3c8052':'#83b25c',6);
        o(q,v-.12,u,.123,.124,.122,light,10);
      }else{
        t(q,v-.23,u,.065,.59,gold,8);
        o(q,v-.32,u,.107,.24,.107,white,8);
        t(q,v+.38,u,.084,.17,light,8);
      }
    }
  }

  // 30 × 25 米；公共区沿街开窗，客厅、饭厅、卧室在内廊后方。
  b(0,-.14,-8.5,30,.18,25,dark);
  for(let i=0;i<20;i++)for(let j=0;j<20;j++)
    b(-14.25+1.5*i,.039,3.375-j*1.25,1.49,.021,1.24,j<11?pale:((i+j)%5?wood:dark));
  panel([[-15,H,-21],[15,H,-21],[15,H,4],[-15,H,4]],books?'#ac7951':pale);
  b(0,0,-20.94,30,H,.14,dark);
  for(const n of both){
    b(n*14.92,0,-8.5,.18,H,25,pale);
    for(let j=0;j<10;j++){
      const z=2.68-j*2.46;
      b(n*14.75,.18,z,.22,H-.31,.16,wood);
      b(n*14.57,1.8,z,.15,.82,.17,light);
      for(let a=0;a<3;a++)b(n*14.55,1.8+.39*a,z,.22,.04,.21,gold);
    }
    for(let j=0;j<4;j++){
      const x=n*(2.25+j*3.95);
      b(x,H-.29,-8.5,.21,.29,25,dark);
      b(x+n*.15,H-.17,-8.5,.074,.16,24.7,wood);
      panel([[x-.061,H-.30,-20.8],[x+.061,H-.30,-20.8],[x+.061,H-.30,3.89],[x-.061,H-.30,3.89]],light);
    }
    for(const y of [.06,H-.39])b(8.49*n,y,3.92,12.9,.37,.19,dark);
    for(let j=0;j<7;j++){
      const x=n*(2.53+j*2.045);
      b(x,.16,3.91,.083,H-.18,.15,dark);
      if(j%3===0)for(let l=0;l<6;l++)t(x-n*.39+l*.14*n,.086,3.72+.044*(l%2),.103,H-.12,l%2?wood:pale,7);
    }
    b(n*8.54,.93,3.91,12.88,.056,.104,wood);
  }
  const glass=new T.Mesh(new T.PlaneGeometry(30,4.3),new T.MeshBasicMaterial({color:0xbbe5f5,transparent:true,opacity:.14,depthWrite:false,side:T.DoubleSide}));
  glass.position.set(0,2.39,3.96);root.add(glass);
  // 对开客梯及反向引导牌
  wall(0,3.75,4.8,.44);
  for(const n of both){
    b(n*.78,.055,3.5,1.54,2.94,.12,wood);
    b(n*.78,.15,3.416,1.39,2.68,.055,gold);
    b(n*.78,.23,3.38,1.24,2.5,.033,wood);
    b(n*1.66,.06,3.42,.16,3.1,.24,gold);
    b(n*1.98,1.07,3.5,.19,.56,.11,gold);
    o(n*1.98,1.37,3.42,.056,.056,.03,light);
  }
  sign(0,3.03,3.39,3.48,.58,'客梯  ·  返回来处',dark,light,Math.PI,'LIFT   /   RETURN');
  rug(0,-2.71,4.11,9.66,hue);motif(0,-2.42,1.44,3.34);
  // 柜台背面陈列架。中间始终留出 4.2 米通道。
  for(const n of both){
    wall(8.6*n,-10,12.8,.22,wood);
    // 改变门廊开间、上檐线与观景区天花，散座和柜台的通道净高仍大于 2.8 米。
    if(tea){
      for(let j=0;j<4;j++){
        const x=n*(1.84+j*2.81);
        b(x,3.47,-6.92,2.96,.19,.58,dark);
        for(let l=0;l<8;l++){
          const q=(l-3.5)*.355;
          b(x+q,3.65+.175*q*q,-6.92,.378,.24,1.29,'#3b816e');
          beam(x+q,3.78+.175*q*q,-7.62,x+q,3.78+.175*q*q,-6.23,.076,gold);
        }
        lantern(x,-6.49,3.14,.203,pop);
      }
      for(let j=0;j<3;j++){
        const x=n*(8.64+j*2.38);
        for(let l=0;l<8;l++)b(x+(l-3.5)*.257,.5,-9.78,.082,2.76,.07,dark);
        for(let l=0;l<8;l++)b(x,.56+l*.36,-9.731,2.03,.047,.078,gold);
      }
    }else if(lush){
      for(let j=0;j<17;j++){
        const x=n*(.4+j*.86);
        b(x,4,-6.42,.132,.38,6.58,wood);
        for(let l=0;l<7;l++){
          const z=-4.18-.616*l;
          o(x,3.933,z,.512,.148,.434,l%2?'#519964':'#72bc72');
          if(j%3===0)o(x,3.795,z,.142,.128,.144,l%2?pop:pale);
        }
      }
      for(let j=0;j<12;j++)pot(n*(8.23+.51*j),-9.3,1.23+.356*(j%3));
    }else if(books){
      for(let j=0;j<5;j++){
        const x=n*(8.45+j*1.28);
        b(x,.21,-9.66,1.24,4.19,.48,dark);
        for(let l=0;l<7;l++){
          const y=.25+.555*l;
          b(x,y,-9.39,1.23,.073,.42,wood);
          for(let m=0;m<7;m++){
            const q=x+(m-3)*.15;
            b(q,y+.077,-9.37,.126,.257+.047*((l+j+m)%4),.26,[pop,hue,gold,pale][(m+j+l)%4]);
            b(q,y+.181,-9.222,.118,.021,.019,gold);
          }
        }
      }
      for(let j=0;j<18;j++)b(n*(.56+j*.793),4.31-.473*Math.sin(j*.447),-4.64,.16,.47,7.79,wood);
    }else if(sail||sky){
      for(let j=0;j<19;j++){
        const x=n*(.42+j*.764),ym=3.61+.38*Math.cos(j*.37);
        const p=(s,t)=>[x+s*.489*n,ym+.31*Math.abs(s)+t*.24,-5.32+t*3.07];
        for(const m of both)panel([p(0,-1),p(m,-1),p(m,1),p(0,1)],m>0?(sky?'#b0e6fb':gold):white);
        beam(...p(0,-1),...p(0,1),.029,hue);
      }
      for(let i=0;i<27;i++){
        const x=n*(8.2+i*.212),y=.78+1.79*Math.sin(.292*i)**2;
        b(x,.181,-9.748,.205,y,.236,i%2?hue:dark);
        b(x,.181+y,-9.742,.205,.09,.245,gold);
      }
    }else{
      for(let j=0;j<3;j++){
        const x=n*(2.32+j*5.44);
        t(x,.062,-9.33,.386,4.44,wood,18);
        block(x,-9.33,.83,.83);
        for(let l=0;l<4;l++)t(x,3.79+.184*l,-9.33,.408+l*.087,.146,l%2?pale:gold,18);
      }
      for(let j=0;j<21;j++){
        const x=n*(.44+j*.64),y=3.46+.227*Math.sin(j*.59);
        t(x,y,-5.02,.066,H-y,gold,10);
        o(x,y,-5.02,.122,.286,.122,light);
      }
    }
    const cx=5*n;
    b(cx,.09,-9.77,4.35,3.61,.29,dark);block(cx,-9.65,4.35,.47);
    for(let j=0;j<5;j++){
      const y=.39+.62*j;
      b(cx,y,-9.54,4.19,.087,.52,gold);
      for(let i=-8;i<=8;i++){
        const x=cx+i*.222;
        if(i%4===0)b(x,y,-9.53,.066,.63,.48,wood);
        else if(books||n>0){
          b(x,y+.088,-9.47,.194,.26+.05*((i+10*j+10)%4),.29,[hue,gold,pop,pale][(i+8+j)%4]);
          b(x,y+.153,-9.31,.116,.024,.033,gold);
        }else{
          t(x,y+.088,-9.5,.077,.286,i%3?pop:'#489a7a',9);
          t(x,y+.37,-9.5,.039,.105,wood,9);t(x,y+.19,-9.5,.084,.09,pale,9);
        }
      }
    }
    b(n*2.26,.04,-9.94,.29,H,.47,dark);b(n*2.26,.14,-9.68,.11,H-.3,.06,gold);
    b(n*8.57,.11,-10.15,12.49,2.91,.09,dark);
    for(let i=0;i<17;i++)b(n*(2.91+.7*i),.27,-10.24,.046,2.56,.12,wood);
    // 同一排落地窗前，按照不同酒店设置主座与过道。
    const X=n*10.46,J=Math.PI;
    const {arm,post,ring,teaTable:coffee,arch}=decor;
    const mat=(x,z,w,d,c,k=0)=>{
      rug(x,z,w,d,c);
      if(k===1)for(let i=0;i<4;i++)ring(x,.085,z,2.83-i*.139,.056,.005,i%2?wood:gold,44,.909);
      else if(k===2)for(let i=-6;i<=6;i++)b(x+i*.46,.084,z,.046,.007,d-.67,gold);
    };
    if(tea){
      mat(X,-.69,7.74,6.72,'#a85c38',2);
      for(const v of [-1,1]){
        arm(X+v*1.871,-.64,-v*J/2,2.616,'#417574',dark,true);
        arch(X,-.61+v*2.749,2.18,2.759,1.26,dark,.142);
        for(let i=0;i<8;i++)b(X-2.31+i*.658,3.536,-.61+v*2.749,.603,.753,.068,['#508077','#d19251','#cd714e'][i%3]);
        for(let r of [-1,1])block(X+r*2.76,-.61+v*2.749,.217,.24)
      }
      coffee(X,-.716,.783);k.tea(X+.22,.56,-.371,2);
      for(let i=-1;i<2;i++)lantern(X+.88*i,-.61,3.115+.21*i,.362,pop);
    }else if(books){
      mat(X,-.51,7,6.14,'#846146',2);
      const x=n*7.35;
      for(let j=0;j<17;j++)b(x,.07,1.71-.274*j,.268,4.622,.073,dark);
      for(let j=0;j<5;j++)b(x,.451+j*.714,-.426,.334,.078,4.806,wood);
      block(x,-.422,.27,4.59);
      arm(n*12.807,-.47,-n*J/2,4.31,'#ba8655');
      for(let r of [-1,1]){
        arm(n*9.187,-.46+r*1.234,n*J/2+r*n*.49,1.499,pale);
        coffee(n*10.905,-.44+r*.86,.616);lantern(X,-.44+r*.86,2.766,.373,light)
      }
      for(let i=0;i<3;i++)b(n*10.6,4.341,-2.46+i*1.98,5.91,.27,.244,wood);
    }else if(sail){
      mat(X,-.783,7.874,6.472,'#37727c');
      arm(X,-2.657,0,4.329,'#e5c9a2');
      for(let j of [-1,1])arm(X+j*1.813,1.075,J+j*.614,1.561,'#4c7d7f');
      coffee(X,-.767,1.02);
      for(let i=0;i<4;i++)ring(X,4.15-.116*i,-.77,3.01-.48*i,.29,.138,i%2?light:wood,48,.79);
      decor.chandelier(X,-.791,1.16,3.886,21)
    }else if(lush){
      mat(X,-.573,7.59,6.762,'#997a58',1);
      for(let j of [-1,1]){post(X+j*2.41,-3.112,.306,pale);arm(X+j*1.643,-1.955,-j*.691,1.831,'#98493a')}
      arm(X,1.52,J,3.527,'#cca77c');coffee(X,-.246,.924);
      decor.chandelier(X,-.461,1.158,3.759,21,1);
      for(let j=-2;j<=2;j++)pot(X+j*1.212,-3.58,.864+.16*Math.cos(j*2.37))
    }else if(sky){
      mat(X,-.573,6.693,6.249,'#90828b',0);
      for(let j of [-1,1]){
        const m=X+.93*j,z=-.252+j*1.37;
        arm(m+n*1.365,z,-n*J/2,2.274,'#e5d3b2');arm(m-n*1.22,z,n*J/2,1.29,'#60516d');
        coffee(m,z,.448);decor.chandelier(m,z,.652,3.619,11);
      }
      for(let j=0;j<16;j++)b(X-3.125+j*.421,4.227+.18*Math.cos(j*.785),-.292,.108,.28,5.615,dark)
    }else{
      mat(X,-.732,7.57,6.71,'#855538',1);coffee(X,-.731,1.031);
      for(let i=0;i<5;i++){
        const a=i*J*.4+.111;arm(X+2.335*Math.sin(a),-.731+2.335*Math.cos(a),a+J,1.595,i%2?'#aa653e':'#e0bc83',dark)
      }
      for(let j=0;j<3;j++)ring(X,3.72+j*.192,-.746,1.25+j*.264,.133,.19,j%2?light:gold,46);
      decor.chandelier(X,-.746,.982,3.601,32,1)
    }
    pot(n*13.89,2.95,1.364);
    for(const x of [9.3,12.87]){
      const q=n*x;
      t(q,.061,-6.95,.37,.12,dark);t(q,.18,-6.95,.095,.62,gold);
      t(q,.79,-6.95,.862,.093,pale,20);block(q,-6.95,1.67,1.67);
      for(const m of both){
        sofa(q,-6.95+1.39*m,1.24,-m);
        k.latte(q,.888,-6.95+.49*m);k.pastry(q+m*.38,.888,-6.95);
      }
      bouquet(q,.888,-6.95);lantern(q,-6.95,2.84,.276,tea?pop:light);
    }
  }
  b(0,3.21,-10,4.5,H-3.21,.34,dark);
  sign(0,3.29,-9.802,4.09,.89,title, dark,light,0,hotel+'    /    行政套房');
  sign(0,3.36,-10.207,4.09,.74,'酒廊   ·   客梯',dark,light,Math.PI,'LOUNGE    /    LIFT');
  // 套房由独立会客室、餐厅、主卧和更衣间组成
  rug(0,-15.86,9.23,9.32,hue);
  for(let n of both){
    wall(n*4.6,-17.57,.19,6.86,wood);
    for(let j=0;j<15;j++)b(n*4.47,.15,-14.23-j*.45,.097,H-.24,.11,dark);
    b(n*4.377,2.164,-15.55,.143,.626,2.43,gold);
    sign(n*4.288,2.22,-15.55,2.3,.5,n>0?'主卧   →':'茶室   →',dark,light,-n*Math.PI/2);
    pot(n*3.72,-19.83,1.17);
  }
  if(books||sky||tea){
    for(const n of both)decor.arm(n*2.47,-16.8,-n*Math.PI/2,tea?3.079:2.475,books?'#b8814c':sky?'#9988a3':'#396863',dark,tea);
    decor.teaTable(0,-16.919,tea?1.193:.957);
    if(books)for(let j=-1;j<=1;j++)decor.arm(j*1.34,-18.63,0,1.15,pale)
  }else{
    sofa(0,-18.86,sail?4.633:3.74,1,wood);teaTable(0,-16.92);
    for(const n of both)decor.arm(n*(lush?2.022:2.253),lush?-15.71:-15.13,Math.PI+n*(sail?.442:.698),1.633,lush?'#ab5a41':pale)
  }
  for(const n of both){
    const x=n*2.91;
    t(x,.119,-18.59,.394,.063,gold,24);t(x,.181,-18.59,.264,.531,dark,16);
    t(x,.708,-18.59,.465,.068,pale,24);bouquet(x,.777,-18.59);
    block(x,-18.59,.918,.918);
    for(let j=0;j<8;j++)for(let i=0;i<3;i++){
      const u=n*(.521+i*.394),v=-14.27+.424*j;
      b(u,.086,v,.12,.008,.12,(i+j)%2?gold:wood,.785);
    }
  }
  const additions=decor.end();h.obs.push(...additions.obstacles);
  motif(0,-17.06,1.24,3.59);
  for(let j=-7;j<=7;j++)b(j*.454,.18,-20.78,.414,H-.42,.21,hue);
  // 圆月与远山以木、铜、彩釉嵌到背墙上
  beam(0,2.73,-20.64,0,2.73,-20.47,1.13,gold,48);
  const moon=(a,r)=>[Math.cos(a)*r,2.73+Math.sin(a)*r,-20.435];
  for(let j=0;j<48;j++)panel([moon(0,0),moon(tau*j/48,1.06),moon(tau*(j+1)/48,1.06),moon(0,0)],pale,1.06);
  for(let j=0;j<3;j++)for(let i=-9;i<9;i++){
    const z=-20.399+j*.023,shape=u=>1.84+.41*Math.sin(u*.45+j)+.133*Math.sin(1.53*u)-j*.37;
    panel([[i*.38,.43,z],[(i+1)*.38,.43,z],[(i+1)*.38,shape(i+1),z],[i*.38,shape(i),z]],[wood,hue,dark][j]);
  }

  // 八人私宴圆桌、嵌入茶柜与备餐车
  rug(-9.8,-15.59,8.89,8.62,hue);
  t(-9.8,.107,-15.58,.94,.69,wood,30);
  t(-9.8,.78,-15.58,2.09,.079,gold,40);t(-9.8,.857,-15.58,2.11,.065,pale,40);
  t(-9.8,.921,-15.58,1.03,.077,wood,30);block(-9.8,-15.58,3.78,3.78);
  for(let j=0;j<8;j++){
    const a=tau*j/8,s=Math.sin(a),c=Math.cos(a),x=-9.8+2.62*s,z=-15.58+2.62*c;
    b(x,.16,z,.76,.39,.72,dark,a);b(x,.516,z,.815,.12,.76,pop,a);
    b(x+.33*s,.38,z+.33*c,.82,.72,.122,wood,a);
    block(x,z,.83,.82);
    if(!crafted)t(-9.8+1.61*s,.922,-15.58+1.61*c,.261,.023,white,20);
    k.latte(-9.8+1.54*s+.41*c,.924,-15.58+1.54*c-.41*s);
    if(!crafted&&!(j%2))k.pastry(-9.8+.67*s,1,-15.58+.67*c,true);
  }
  if(!crafted)plant(-9.8,1,-15.58,.68);motif(-9.8,-15.58,1.31,3.21);
  b(-9.8,.091,-20.16,6.92,.91,1.12,wood);b(-9.8,1,-20.16,7.05,.065,1.22,pale);
  block(-9.8,-20.16,7.05,1.22);
  for(let i=-4;i<=4;i++){
    const x=-9.8+i*.73;
    b(x,.18,-19.59,.698,.69,.075,hue);b(x,.71,-19.52,.25,.044,.067,gold);
    if(i%3)for(let j=0;j<4;j++)t(x,1.07+.033*j,-20.14,.236,.029,white);
    else plant(x,1.069,-20.14,.6);
    b(x,1.22,-20.71,.66,2.91,.22,i%3?wood:hue);
  }
  // 主卧，双人床有分层床垫、软包、床旗、枕阵及两侧夜灯
  const bx=9.69;
  rug(bx,-16.83,7.32,7.32,hue);
  b(bx,.102,-20.52,7.24,4.3,.41,wood);
  for(let i=-7;i<=7;i++){
    const x=bx+i*.432;
    const r=Math.abs(i);
    const y=books?2.18+((i+8)%3)*.24:tea?2.78+Math.sin(i*.7)**2*.42:
       sail?2.27+1.36*(1-r/8):sky?2.31+r*.157:lush?2.48+.61*Math.cos(i*.85):2.87+.65*Math.cos(i*.39);
    b(x,.201,-20.21,.41,y,.32,i%2?hue:dark);
    b(x,.201+y,-20.21,.413,.071,.332,gold);
  }
  if(tea){
    // 骑楼红木架与花格，垂帘收在四角。
    for(const side of both){
      const x=bx+side*2.07;
      for(const z of [-19.91,-16.21]){
        b(x,.13,z,.105,3.42,.105,dark);
        for(const y of [.18,.6,2.93,3.38])b(x,y,z,.18,.076,.18,gold);
        for(let j=0;j<5;j++)b(x,.29,z-.072*j,.081,2.93,.078,j%2?pale:light);
      }
      b(x,3.49,-18.06,.16,.13,3.97,wood);
    }
    b(bx,3.46,-16.22,4.31,.16,.14,dark);
    for(let i=-11;i<=11;i++)b(bx+i*.177,3.24,-16.22,.094,.22,.08,i%2?pop:gold);
    b(bx,3.2,-16.22,4.22,.055,.11,wood);
  }else if(books){
    b(bx,2.79,-20.08,6.09,1.25,.23,dark);
    for(let j=0;j<2;j++){
      b(bx,2.85+.51*j,-19.91,6.2,.05,.36,wood);
      for(let i=0;i<47;i++)b(bx-2.85+i*.124,2.9+.51*j,-19.93,.11,.28+.12*Math.sin(i*.82)**2,.21,
        [pop,hue,wood,pale,gold][(i+2*j)%5]);
    }
    b(bx,3.87,-19.91,6.2,.061,.36,gold);
  }else if(lush){
    for(let i=-13;i<=13;i++){
      const x=bx+.24*i;
      beam(x,4.63,-19.51,x,3.93,-19.51,.012,gold);
      for(let j=0;j<4+(i*i%5);j++)o(x+.1*Math.cos(j*4),3.93-j*.089,-19.51,.141,.118,.125,
        j%3?'#398463':'#759848',7);
      if(i%4===1)o(x,3.53,-19.39,.132,.13,.136,pale);
    }
  }else if(sail||sky){
    for(let j=0;j<3;j++)for(let i=-18;i<18;i++){
      const u=t=>[bx+t*.172,2.14+.167*j+.22*Math.sin(t*.244+.58*j),-19.976];
      beam(...u(i),...u(i+1),.029,j===1?gold:pale,6);
    }
  }else for(const n of both)for(let i=0;i<6;i++){
    const x=bx+n*(.42+i*.261),y=3.91-.18*i;
    b(x,y,-19.87,.107,4.51-y,.11,gold);
    b(x,y-.19,-19.87,.129,.201,.13,light);
  }
  b(bx,.109,-18.11,3.79,.44,3.9,dark);
  b(bx,.55,-18.08,3.69,.24,3.9,white);b(bx,.75,-17.79,3.81,.199,3.41,pale);
  b(bx,.93,-16.98,3.84,.08,.88,pop);
  for(let i=-18;i<=18;i++){
    const x=bx+i*.102;
    b(x,1.014,-16.98,.077,.018,.859,i%2?pop:hue);
    b(x,1.034,-16.98,.061,.012,.374,gold,i%2?-.118:.118);
    b(x,.921,-17.912,.051,.038,.928,white);
  }
  for(const n of both){
    b(bx+n*1.919,.513,-16.98,.023,.507,.88,pop);
    for(let j=-7;j<=7;j++)b(bx+n*1.919,.405,-16.98+j*.056,.016,.116,.024,pale);
  }
  for(const n of both){
    b(bx,1.014,-16.98+n*.31,3.84,.012,.042,gold);
    const x=bx+n*2.65;
    b(x,.113,-19.39,1.21,.723,1.11,wood);b(x,.823,-19.39,1.31,.092,1.16,pale);
    for(let j=0;j<=1;j++){
      b(x,.18+j*.29,-18.812,1.1,.27,.056,dark);b(x,.315+j*.29,-18.762,.26,.046,.053,gold);
      if(!crafted)o(bx+n*.869,1.111+j*.15,-18.92-.53*j,.84,.25+.11*j,.417,white,10);
    }
    if(!crafted)o(bx+n*.653,1.196,-18.58,.475,.306,.239,hue,12);
    if(n<0)bouquet(x+.39,.918,-19.12);
    else{b(x-.343,.917,-19.065,.372,.048,.327,dark,.086);b(x-.349,.966,-19.068,.314,.029,.227,white,-.077);}
    t(x,.92,-19.39,.212,.051,gold);t(x,.957,-19.39,.04,.476,dark);
    turn(x,1.38,-19.39,[[0,.007,light],[.313,0,light],[.24,.42,pale],[0,.42,gold]],20);
    block(x,-19.39,1.31,1.16);
  }
  block(bx,-18.08,3.85,3.95);sofa(bx,-15.14,2.97,1);
  pot(13.73,-19.29,1.39);pot(5.88,-19.45,1.26);
  for(let i=0;i<6;i++){
    const x=8.3+i*.93;
    b(x,.08,-10.881,.914,2.96,.72,wood);
    b(x,.18,-11.26,.79,2.74,.067,i%2?dark:hue);
    b(x+.219,.98,-11.31,.049,.63,.059,gold);
  }
  block(10.62,-10.92,5.58,.92);
  for(const n of both)lantern(bx+n*1.69,-17.77,3.34,.301,tea?pop:light);
  executiveTrim(k.root,id,styles[id]);
  k.flush();
  const people=[-5,5].map((x,i)=>({x,y:.06,z:-8.417,ry:0,v:i?3:6}));
  makeFolk(T).crowd(root,people);
  for(const q of people)block(q.x,q.z,.59,.53);
}
