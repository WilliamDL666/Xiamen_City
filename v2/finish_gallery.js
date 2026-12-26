// 椅架随原楼层旋转；三座商场各自一套软装，座面外沿不超出原有公共区碰撞范围。
import {repeatDetail} from './finish_transit.js?v=1012';
import {saleBag} from './finish_boutique.js?v=1012';
import {shell,oil,amber,oak,tea} from './finish_objects.js?v=1012';
import {crafted} from './finish_carve.js?v=1012';

const S=[-1,1],{PI,sin,cos}=Math;
const ranges={
 sm1:['SM 城市广场','#244474','#5688aa','#d4e1eb','#f4b751','#f8fcf6'],
 sm2:['SM 新生活','#753b54','#b4575a','#ffcfaa','#ebc477','#eea289'],
 mixc:['万象城','#284641','#438579','#a6c4b5','#bf924f','#ffe8c9'],
 paji:['磐基名品中心','#5d1a2e','#9a2f48','#f3d6c6','#e2a84c','#ffc2a8'],   // 生图建模：磐基 L1 走廊，酒红加金
 powerlong:['宝龙一城','#1c5f7d','#3aa0b8','#c9eef0','#e0a94f','#ffb199'],   // 地编 12-23：宝龙一城南门用，湖蓝加金
 wanda:['湖里万达','#96241f','#d8392f','#ffe2a8','#e2a84c','#ffb45a'],   // 地编 12-23：湖里万达外面用，正红加橙
 zhonghua:['中华城','#1f4d40','#c8593a','#fff0d2','#dfa44c','#e8873f']   // 地编 12-24：中华城外面用，红砖橙加墨绿
};

function rest(k,type,carried){
  const [name,base,cloth,light,brass,petal]=ranges[type],fib=type==='sm1',diamond=type==='sm2';
  k.shade(0,.009,0,1.33,1.08,.35);
  k.box(base,0,.224,0,.838,.457,.832,.085);
  k.box(brass,0,.457,0,.845,.038,.845,.077);
  k.box(brass,0,.068,0,.848,.039,.848,.077);
  k.box(tea,0,.532,0,.77,.016,.755,.06);
  for(const s of S){
    for(let j=-4;j<=4;j++)k.box(cloth,j*.08,.263,s*.419,.03,.317,.019,.009);
    const az=s===-1?0:PI;
    k.at(s*1.25,0,0,az,1,()=>{
      k.shade(0,.005,0,1.893,.85,.36);
      k.box(base,0,.076,0,1.577,.057,.465,.057);
      for(const x of [-.656,.656]){
        k.box(base,x,.265,0,.081,.368,.46,.026);
        k.box(brass,x,.267,.233,.039,.364,.009,.003);
      }
      k.box(brass,0,.431,0,1.613,.036,.511,.03);
      k.box(base,0,.703,-.228,1.653,.471,.093,.041);
      k.box(brass,0,.923,-.228,1.635,.019,.108,.012);
      const count=diamond?3:2;
      for(let i=0;i<count;i++){
        const w=1.59/count,x=w*(i+.5-count/2);
        const c=fib&&i===0?'#406492':cloth;
        k.box(c,x,.531,.043,w-.006,.081,.444,.04);
        k.box(light,x,.543,.265,w-.052,.007,.007,.003);
        k.box(c,x,.737,-.159,w-.012,.332,.082,.036);
        if(diamond){
          k.line(light,[[x-.219,.749,-.116],[x,.89,-.116],[x+.219,.749,-.116],[x,.608,-.116]],.004,4,0,true);
          k.ball(brass,x,.749,-.109,.017,.017,.007,6);
        }else{
          for(let v=-3;v<=3;v++){
            if(fib)k.line(light,[[x+v*.104,.629,-.117],[x+v*.104,.845,-.117]],.003,4);
            else k.ball(base,x+v*.102,.746,-.117,.013,.015,.006,5);
          }
        }
      }
      for(const e of S){
        const x=e*.801;
        k.box(base,x,.556,-.015,.048,.225,.463,.024);
        k.box(fib?oak:brass,x,.677,-.015,.064,.035,.477,.012);
      }
      // 两侧靠背相反，背面保留品牌标识与充电插口。
      k.box(brass,0,.718,-.278,.676,.164,.016,.015);
      k.sign(0,.718,-.287,.643,.142,name,'',base,shell,PI);
      k.box(oil,-.68,.652,-.276,.094,.132,.024,.011);
      for(const a of [-.021,.021])k.box('#a7edcd',-.68,.666+a,-.292,.043,.012,.007,.002,0,.21);
      if(carried&&s<0){
        saleBag(k,.423,.574,.064,base,1.11,-.201,'海 风');
        saleBag(k,.189,.574,.073,diamond?amber:'#9e693f',.687,.24,'厦 门');
      }
    });
  }
  // 小花簇有实心花托、茎叶和错落的开放角度。沿原中央绿叶绕一圈。
  for(let i=0;i<11;i++){
    const a=i*PI*2/11,x=cos(a)*.284,z=sin(a)*.323,h=.649+.039*sin(13*i)+.079*(i%3);
    const green=i%2?'#4e8847':'#38624e';
    k.line(green,[[x*.774,.536,z*.742],[x,h,z]],.008,4);
    k.ball(green,x*.99,h-.069,z,.079,.038,.059,6,.17*i);
    if(i%3===2)continue;
    for(let j=0;j<5;j++){
      const t=j*PI*.4+i;
      k.ball(i%3?petal:shell,x+.043*cos(t),h+.019*cos(a+t),z+.044*sin(t),.041,.032,.042,5);
    }
    k.ball('#ffb441',x,h+.021,z,.031,.034,.032,6);
  }
}

function kiosk(k,type,lv){
  const [,base,cloth,light,brass]=ranges[type];
  k.shade(0,.007,0,1.18,.69,.35);
  k.box(base,0,.059,0,.864,.118,.441,.047);
  k.box(brass,0,.109,0,.836,.024,.414,.028);
  k.box(brass,0,2.322,0,.817,.063,.297,.029);
  for(const s of S){
    k.box(brass,.382*s,1.214,0,.032,2.204,.252,.01);
    k.at(0,0,0,s<0?PI:0,1,()=>{
      k.box(cloth,0,2.186,.117,.719,.199,.02,.013);
      k.sign(0,2.189,.136,.648,.136,'楼层导览','',base,shell);
      for(const x of [-.347,.347])k.box('#ffdda2',x,1.402,.126,.009,1.324,.008,.002,0,.5);
      k.box(brass,0,.696,.115,.707,.017,.012);
      k.box(cloth,0,.381,.121,.686,.483,.024,.012);
      k.sign(.157,.475,.136,.293,.248,lv,'本层',base,light);
      k.box(oil,-.147,.389,.151,.222,.178,.048,.012);
      for(let j=0;j<3;j++){
        k.box(j===2?shell:light,-.15+j*.011,.473-j*.025,.162+j*.011,.153,.234,.011);
        k.box(brass,-.15+j*.011,.542-j*.025,.171+j*.011,.119,.012,.007);
      }
      k.box(base,-.14,.358,.206,.22,.137,.03,.012);
      k.sign(-.14,.357,.225,.189,.07,'导览册','',base,shell);
    });
  }
}


// 从本场景实际柜台读取商户名；SM 二期的店在三个馆内，旧的平层列表取不到它们。
export function mallDirectory(g,w,h,cfg,levels,shops,backup){
  const [name,base,cloth,light,brass]=ranges[cfg.name];
  const levelsY=levels.slice(0,cfg.levels||levels.length);
  g.fillStyle=base;g.fillRect(0,0,w,h);
  g.textBaseline='middle';g.textAlign='center';g.fillStyle=shell;
  g.font='bold 55px "Microsoft YaHei",sans-serif';
  g.fillText(name,w*.5,66,w-70);
  g.font='bold 19px sans-serif';g.fillStyle=brass;
  g.fillText('S H O P P I N G    •    F L O O R S',w*.5,118);
  const cell=(h-185)/levelsY.length;
  for(let i=0;i<levelsY.length;i++){
    const j=levelsY.length-1-i,y=163+i*cell;
    const names=[...new Set((shops||[]).filter(q=>Math.abs(q.y-levelsY[j])<.2).map(q=>q.shop?.name).filter(Boolean))];
    const lines=names.length?names.slice(0,4):(backup[j]?.[1]?.split(' · ')||[]).slice(0,4);
    g.fillStyle=cloth;g.fillRect(27,y-5,w-54,2);
    g.fillStyle=brass;g.fillRect(30,y+cell*.21,4,cell*.47);
    g.textAlign='center';g.font='bold 56px sans-serif';
    const floor=j+(cfg.name==='sm1'||cfg.name==='paji'?0:1);
    g.fillText(floor?floor+'F':'B1',94,y+cell*.45);
    g.textAlign='left';g.font='bold 32px "Microsoft YaHei",sans-serif';
    lines.forEach((t,j)=>{g.fillStyle=j?light:shell;g.fillText(t,171,y+cell*.45+41*(j-(lines.length-1)*.5),w-222)});
  }
}

export function mallLounge(host,type){
  if(!crafted||!ranges[type])return null;
  const title=ranges[type][0];
  return {
    rest(x,y,z,ry,index){
      const carried=index%5===1;
      repeatDetail(host,title+' · 花屿座椅'+(carried?'与手提袋':''),x,y,z,ry,37,k=>rest(k,type,carried));
    },
    kiosk(x,y,z,ry,level){
      const label=type==='sm1'||type==='paji'?(level===0?'B1':level+'F'):(level+1)+'F';
      repeatDetail(host,title+' · 楼层索引 '+label,x,y,z,ry,35,k=>kiosk(k,type,label));
    }
  };
}
