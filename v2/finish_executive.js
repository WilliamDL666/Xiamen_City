// 六家行政套房按各自的木饰、配色和迎宾点心制作。坐具参数与碰撞框共用。
import {carve} from './finish_carve.js?v=1012';
import {posy,bottle,cup,kettle,gold,oil,tea,red} from './finish_objects.js?v=1012';
import {bun} from './finish_market.js?v=1012';
const {PI,sin,cos}=Math;
const white='#fff8eb',milk='#fbefdc',brass='#e6b460',cream='#ffdda6',brown='#5e3034',leaf='#6e9c46';
const hotels={
  kempinski:['红丝绒','草莓蛋糕','#63202f',0,'湖畔'],
  conrad:['海盐乳酪','蓝莓贝果','#35718a',1,'云海'],
  sheraton:['香桃酥','果挞','#e68982',2,'花庭'],
  westin:['香橙挞','奶油泡芙','#5f6b96',3,'鹭湾'],
  panji:['薄荷巧克力','可颂','#622e39',4,'书廊'],
  lujianghotel:['闽南茶点','吐司','#aa452a',5,'鹭江']
};
const both=[-1,1];
function throws(k,x,z,w,n,hue,pale,pop,dark,phase){
  k.at(x,0,z,n<0?PI:0,1,()=>{
    const small=w<=1.38;
    if(small){
      k.pillow(phase%2===0?pop:pale,0,.792,-.165,.689,.368,.239,brass,-.26,.04,phase%2===0?2:0,7);
      return;
    }
    for(const m of both){
      k.pillow(m<0?pop:pale,m*(w*.5-.553),.886,-.114,.602,.565,.28,m>0?gold:pale,-.261,-m*.157,m<0?2:0,9);
      k.pillow(m>0?hue:pale,m*(w*.5-.839),.796,.015,.468,.423,.238,m<0?dark:brass,-.188,m*.176,m>0?1:0,8);
      k.ball(m>0?brass:hue,m*(w*.5-.839),.818,.127,.034,.034,.019,8);
    }
    if(w>3.6)k.drape(hue,brass,-.65,.729,[[.667,-.087],[.657,.242],[.665,.444],[.593,.51],[.447,.528],[.29,.535]],12);
  });
}
function dressing(k,hotel,title,hue,dark,pale,pop,phase,art){
  for(const m of both){
    const x=m*2.65;
    const piping=phase===3?gold:hue;
    k.shade(m*.83,.952,-1.071,.926,.48,.28);
    k.pillow(white,m*.872,1.276,-1.705,1.626,.799,.402,'#d7bc9b',-.213,-.016*m,0);
    k.pillow(milk,m*.823,1.216,-1.391,1.521,.615,.378,brass,-.291,m*.032,0);
    k.pillow(hue,m*.624,1.224,-1.034,1.134,.563,.314,pale,-.242,m*.083,3);
    k.pillow(pop,m*1.42,1.156,-1.218,.44,.474,.22,cream,-.247,-m*.24,0,8);
    for(let j=-1;j<=1;j++)k.ball(brass,m*.624+j*.181,1.254+j*m*.015,-.884,.017,.017,.009,6);
    k.box(piping,m*1.896,.718,-.328,.025,.023,1.424,.006);
    for(const y of [1.387,1.799])k.ring(gold,x,y,-1.61,y<1.5?.313:.241,y<1.5?.313:.241,.01,0,24);
    for(let j=0;j<16;j++){
      const a=PI*j/8;
      k.line(cream,[[x+.312*cos(a),1.389,-1.61+.312*sin(a)],[x+.241*cos(a),1.798,-1.61+.241*sin(a)]],.005,4,.06);
    }
    if(m>0){
      k.at(x+.348,.916,-1.432,-.226,1,()=>{
        k.shade(0,.001,0,.188,.177);
        k.box(dark,0,.039,0,.276,.071,.256,.024);
        k.box(hue,0,.073,.01,.211,.029,.159,.012);
        for(let i=-1;i<=1;i++)for(let j=0;j<3;j++)k.box(pale,.037*i,.091,.018+j*.025,.025,.01,.013,.004);
        k.line(oil,[[-.125,.08,-.041],[-.113,.133,-.04],[-.061,.141,-.04],[.072,.143,-.04],[.128,.117,-.04],[.135,.082,-.04]],.031,8);
        k.sign(.001,.094,-.013,.123,.033,'前台  ·  0','',oil,cream,0,true);
      });
      k.sign(x-.349,.997,-1.283,.289,.179,hotel,'SUITE',hue,pale,-.079,true,'note');
    }else{
      k.disk(brass,x-.359,.928,-1.42,.176,.027,16);
      bottle(k,x-.39,.942,-1.467,hue,1.147);cup(k,x-.331,.942,-1.304,.925,pale,.317);
    }
  }
  k.pillow(art,0,1.121,-.793,1.027,.348,.227,brass,-.146,.013,0,9);
  for(let i=-5;i<=5;i++){
    const a=i*.073;
    k.line(i%2?cream:brass,[[a-.041,1.134,-.683],[a,1.204,-.692],[a+.041,1.134,-.682],[a,1.065,-.691],[a-.041,1.134,-.683]],.007,4);
  }
  k.drape(milk,gold,0,3.825,[[.963,-.536],[.996,-.458],[1.006,-.392],[.972,-.237],[.965,.143],[.964,.299]],30,false,.009);
  // 长床旗两侧留边，中央织入酒店的纹样。
  k.box(hue,0,1.05,.806,2.147,.024,.692,.011);
  k.sign(0,1.067,.809,2.104,.657,title,'',phase===4?brown:hue,pale,0,true,'rug');
  for(const m of both){
    k.box(brass,1.134*m,1.06,.813,.046,.021,.758,.009);
  
  }
}
function setting(k,j,hue,pop,pale,wood,phase){
  const a=j*PI/4;
  k.at(0,0,0,a,1,()=>{
    k.shade(0,.924,1.629,.379,.344,.18);
    k.disk(hue,0,.929,1.609,.316,.012,24);
    k.ring(brass,0,.937,1.609,.306,.306,.007,0,22);
    k.pot(white,0,.94,1.609,[[0,.153],[.018,.213],[.043,.274,1,cream],[.054,.269,1,white],[.049,.223],[.029,.178]],24);
    k.ring(gold,0,.994,1.609,.248,.248,.004,0,24);
    const c=(j+phase)%2?pop:hue;
    k.at(.01,.974,1.604,-.153,1,()=>{
      for(let l=0;l<3;l++)k.box(c,-.061+l*.062,.019,0,.074,.031,.367,.015,l*.058-.058);
      k.box(gold,.001,.041,-.02,.202,.018,.061,.009);
      k.box(cream,.001,.054,-.02,.048,.01,.042,.004,.76);
    });
    for(const u of [-1,1]){
      k.line(wood,[[.354+.016*u,.953,1.861],[.354+.012*u,.955,1.419,.52]],.0082,6);
      k.line(brass,[[.354+.016*u,.953,1.861],[.354+.015*u,.953,1.784]],.009,6);
    }
    k.box(brass,.354,.94,1.512,.101,.021,.037,.006);
    k.line(white,[[-.358,.951,1.823],[-.351,.945,1.592]],.014,7);
    k.ball(white,-.344,.951,1.525,.046,.021,.079,9);
    // 细脚杯与茶盏分开摆，避免压到象牙勺。
    k.at(-.318,.924,1.21,0,1,()=>{
      k.pot('#cce6e1',0,0,0,[[.002,.082],[.013,.082],[.018,.024],[.137,.011],[.173,.056],[.198,.081],[.314,.073],[.32,.069,1.1,brass]],12);
      k.disk(phase%3?red:'#df8b34',0,.32,0,.064,.004,12);
      k.ring(brass,0,.283,0,.074,.074,.005,0,12);
    });
    // 扶手搭在原坐墩上，椅脚、后背仍与原来可行走区域一致。
    k.pillow(pale,0,.888,2.872,.712,.428,.144,wood,.086,0,2,7);
    for(const m of both){
      k.line(hue,[[.366*m,.345,2.355],[.366*m,.739,2.355],[.366*m,.795,2.415],[.366*m,.848,2.88]],.041,6);
      k.box(brass,.366*m,.699,2.358,.092,.028,.092,.012);
      k.box(brass,.316*m,.711,3.02,.019,.589,.03,.009);
    }
    k.box(wood,0,1.099,2.954,.833,.052,.143,.026);
  });
}
function buffet(k,hue,pop,dark,pale,accent,phase,pastry){
  k.shade(0,.083,.09,3.38,3.47,.18);
  for(let j=0;j<8;j++){
    setting(k,j,hue,pop,pale,dark,phase);
    k.at(.674*sin(j*PI/4),1.002,.674*cos(j*PI/4),j*PI/4,1,()=>{
      k.disk(white,0,.015,0,.233,.026,18);
      k.ring(brass,0,.029,0,.217,.217,.005,0,18);
      if(j%2===1){
        if(phase===5){
          for(let i=0;i<3;i++){
            const X=.098*sin(i*2.094),z=.098*cos(i*2.094);
            k.pot('#e69441',X,.028,z,[[0,.063],[.047,.073],[.06,.061,1.03,cream]],10);
            for(let p=-1;p<=1;p++)k.box('#c07634',X+p*.027,.092,z,.012,.007,.064,.005,.08);
          }
        }else k.at(0,.029,0,.451,1.222,()=>bun(k,pastry,j));
      }else{
        for(let i=0;i<8;i++){
          const a=i*2.4, r=.043*Math.sqrt(i);
          k.ball([accent,leaf,'#fead44','#a43e43'][i%4],r*cos(a),.123-i*.007,r*sin(a),.05,.055,.052,8);
          if(i%2===0)k.ball('#718f4d',r*cos(a)+.032,.177-i*.007,r*sin(a),.039,.01,.022,6);
        }
      }
    });
  }
  for(const r of [1.018,2.104])k.ring(brass,0,r<2?.994:.911,0,r,r,.011,0,48);
  posy(k,0,1.001,0,1.689,hue,phase%3);
  for(const m of both){
    const x=m*1.09;
    k.at(x,1.067,-4.381,0,1,()=>{
      const tone=m>0?hue:pop;
      k.box(dark,0,.026,0,.503,.052,.286,.027);
      for(const l of [-1,1])bottle(k,l*.107,.052,.009,l<0?tone:tea,1.498);
    });

  }
  kettle(k,.094,1.072,-4.238,1.366,hue,0);
}
export function executiveTrim(root,id,style){
  const [hotel,title,hue,,pale,dark,pop]=style,[,pastry,accent,phase]=hotels[id];
  carve(root,title+' · 私宴与织物',k=>{
    k.at(9.69,0,-17.79,0,1,()=>dressing(k,hotel,title,hue,dark,pale,pop,phase,accent));
    k.at(-9.8,0,-15.58,0,1,()=>buffet(k,hue,pop,dark,pale,accent,phase,pastry));
    throws(k,9.69,-15.14,2.97,1,hue,pale,pop,dark,phase);
    if([0,1,2].includes(phase))throws(k,0,-18.86,phase===1?4.633:3.74,1,hue,pale,pop,dark,phase);
    for(const x of [-12.87,-9.3,9.3,12.87])for(const n of both){
      throws(k,x,-6.95+1.39*n,1.24,-n,hue,pale,pop,dark,phase);
      k.ring(gold,x,.883,-6.95,.817,.817,.007,0,20);
    }
    for(const m of both){
      k.shade(2.91*m,.777,-18.59,.338,.317);
      k.ring(gold,2.91*m,.777,-18.59,.384,.384,.008);
      // 通往两侧套房的黄铜导向钉。避免地毯上叠两层纹样。
      for(let j=0;j<2;j++)k.box(brass,m*(1.918+j*.064),.087,-2.71,.026,.007,9.32);
    }
    // 礼物展架的嵌边和签条。
    for(const m of both){
      const cx=5*m;
      for(let j=0;j<5;j++){
        const y=.39+j*.62;
        k.box(cream,cx,y+.043,-9.268,4.177,.023,.028,.006);
        for(let f=-3;f<=3;f+=2)k.box(gold,cx+.444*f,y+.081,-9.263,.257,.049,.026,.009);
      }
    }
  },{range:41});
}
