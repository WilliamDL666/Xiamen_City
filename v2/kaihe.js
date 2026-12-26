// 开元路口向开禾路望。按街口实拍保留弯角水泥楼、红砖楼、逐间外挑的小棚和街巷宽度。
// https://www.sohu.com/a/528398513_115776  年代有差异，店名和楼上使用细节为街景演绎。
import {prints} from './local_prints.js?v=1012';
import {streetscape} from './foreshore.js?v=1012';

const {PI,sin,cos,atan2,hypot}=Math;
const cream='#eadcc4',limestone='#cdc2ab',chalk='#fbf4db',iron='#345366',dove='#b2bcba',blue='#357c82',green='#106351',brick='#b36951';
const tiles=['#2a8eb8','#ecb377','#a04e45','#147ab2','#498799','#548bba','#ca744f'];
const gold='#efce91',wood='#765142';
export function kaihe(ctx){
  return streetscape(ctx,{id:'kaihe',title:'开禾路 · 老街入口',at:[-1986,-1836.3,.352],radius:44,horizon:1980,near:128,labels:16,build});
}
function build(k){
  const {q,fine:f,stop,sign,land}=k;
  const y=land(-1,-7),X=-5.98,Z=-6.28,R=5.12,H=13.628;
  const home=(x=0,z=0,a=0)=>{q.at(x,y,z,a);f.at(x,y,z,a);};
  function mark(x,z,a,h,b,d,w,title,sub='',c=green,ink=chalk){
    sign(x+sin(a)*d,y+h,z+cos(a)*d,w,b,title,sub,c,ink,a);
  }
  home();
  // 西边转弯楼。圆角上下同心，窗间、线脚和转角铺面均顺弧布置。
  function west(r,t){return [X-R+r*sin(t),Z-R+r*cos(t)];}
  function curve(r,base,h,c){
    for(let i=0;i<18;i++){
      const a=i*PI/36,b=(i+1)*PI/36,[u,v]=west(r,a),[m,n]=west(r,b);
      q.face([[u,base,v],[m,base,n],[m,base+h,n],[u,base+h,v]],c,.13);
      q.face([[u,base+h,v],[m,base+h,n],[X-R,base+h,Z-R]],base===0?'#b09f8c':c,.13);
    }
  }
  function westBand(b,h,tone,d=0){
    curve(R+d,b,h,tone);
    q.box(-12.674,b+h/2,Z-R/2+d*.5,3.15,h,R+d,tone,.14);
    q.box((-14.25+X+d)/2,b+h/2,-17.316,14.25+X+d,h,11.84,tone,.13);
  }
  westBand(-.32,H+.32,cream);
  for(const [b,h,d,t] of [[.02,.42,.057,limestone],[3.58,.217,.13,chalk],[3.792,.084,.084,limestone],[6.81,.121,.114,limestone],[6.925,.156,.159,chalk],[10.01,.196,.136,limestone],[10.18,.106,.199,chalk],[13.208,.21,.182,limestone],[13.398,.223,.286,chalk],[13.677,.517,.03,limestone],[14.18,.068,.093,cream]])westBand(b,h,t,d);
  // 屋上水箱、小阁楼、晾衣架
  q.box(-11.37,15.19,-19.68,4.73,1.994,5.23,'#ded4be',.14);
  q.box(-11.37,16.21,-19.68,5.06,.166,5.59,'#807d74',.11);
  q.pole(-8.26,15.18,-14.1,.753,1.856,'#a6b9ba',.22,16);
  for(let i=0;i<4;i++)f.pole(-8.26,14.486+i*.532,-14.1,.771,.055,'#7b8a8f',.18,16);
  q.pole(-8.26,16.129,-14.1,.719,.171,dove,.16,16,.409);
  stop(-10.115,-17.32,8.27,11.84,-1,20);
  for(let i=0;i<7;i++) {
    const top=Z-(i+.5)*R/7,end=X-R+Math.sqrt(R**2-(top-Z+R)**2);
    stop((-14.25+end)/2,top,14.25+end,R/7,-1,20);
  }
  // 东边保留原底图红线，切掉朝向开禾路的一个角。
  const edge=3.612,front=-6.323,bend=2.367,half=bend/2;
  function eastBand(b,h,inset,color){
    const x=edge-inset,z=front+inset;
    q.box((11.59+x)*.5,b+h*.5,(front-bend-23.263)*.5,11.59-x,h,front-bend+23.263,color,.14);
    q.box((11.59+edge+bend)*.5,b+h*.5,front-bend+(bend+inset)*.5,11.59-edge-bend,h,bend+inset,color,.12);
    const m=[x,front-bend],n=[edge+bend,z],p=[n[0],m[1]];
    q.face([[m[0],b,m[1]],[n[0],b,n[1]],[n[0],b+h,n[1]],[m[0],b+h,m[1]]],color,.16);
    q.face([[m[0],b+h,m[1]],[n[0],b+h,n[1]],[p[0],b+h,p[1]]],color,.14);
  }
  eastBand(-.29,13.09,0,brick);
  stop((11.59+edge)*.5,-15.979,11.59-edge,14.572,-.4,20);
  stop((11.59+edge+bend)*.5,front-half,11.59-edge-bend,bend,-.4,20);
  for(let i=0;i<5;i++)stop(edge+half+i*.461/2,front-bend+i*.462+.187,bend-i*.455,.482,-.4,20);
  for(const b of [3.251,6.314,9.37,12.52]){
    eastBand(b,.29,.097,limestone);eastBand(b+.271,.081,.186,chalk);
  }
  eastBand(12.894,.832,0,cream);eastBand(13.716,.136,.083,limestone);
  for(const [x,z,a,w] of [[edge,-15.979,-PI/2,14.571],[8.795,front,0,5.571],[edge+half,front-half,-PI/4,bend*Math.SQRT2]]){
    home(x,z,a);
    for(let j=0;j<w-.38;j+=.431)f.panel(-w/2+.283+j,13.321,.011,.259,.379,'#9d603c',.15);
    for(let j=0;j<w;j+=2.846)q.box(-w/2+j,8.525,.021,.263,9.987,.166,cream,.15);
    for(let r=0;r<3;r++)for(let j=0;j<14;j++)f.panel(0,3.637+r*3.019+j*.19,.008,w,.012,'#c89272',.08);
  }
  home();q.box(9.228,14.928,-17.656,4.645,2.562,8.958,limestone,.14);
  q.box(9.228,16.266,-17.656,5.089,.173,9.348,'#798581',.16);
  for(let i=0;i<4;i++)f.panel(7.584+i*1.08,15.141,-13.149,.688,1.346,iron,.12);
  function windowAt(x,z,a,b,w,j,red=false){
    home(x,z,a);
    const h=red?1.788:1.927;
    const c=red?chalk:['#4b8484','#44818a','#2d7374','#5e8981'][j%4];
    const light=(j*991%23)<9;
    const glow=light?['#feae60','#f6c480','#ffe4af'][j%3]:'#1f4760';
    q.box(0,b,.053,w+.194,h+.192,.107,red?cream:limestone,.15);
    q.panel(0,b,.11,w,h,'#233641',.17);
    q.panel(0,b,.132,w-.087,h-.108,['#407487','#4b8498','#6da2b4','#427384'][j%4],glow);
    f.panel(-w*.254,b,.139,w*.34,h-.118,j%3===2?'#638fa4':'#386475',light?'#d68c52':'#254a62');
    q.box(0,b-h/2-.073,.114,w+.321,.124,.272,chalk,.16);
    for(const t of [-1,0,1])q.box(t*(w*.5-.026),b,.174,.057,h,.071,c,.17);
    for(const h0 of [-.87,.49,.862])q.panel(0,b+h0,.213,w,.049,c,.18);
    if(j%3!==2)for(const k of [-.25,.25]){
      f.panel(k*w,b,.187,.025,h,c,.17);f.panel(0,b-.233,.194,w,.029,c,.12);
    }
    if(j%4===1){
      f.box(.18,b-.983,.354,.807,.449,.492,'#ccd0bd',.12);
      f.pole(.064,b-.976,.604,.178,.012,'#597480',.13,14,.178,PI/2);
      for(let i=0;i<6;i++)f.box(.064,b-1.116+i*.055,.624,.327,.018,.012,dove,.15);
      f.beam([.595,b-.855,.342],[.691,b-.529,.033],.04,'#e3e2cd',.15);
      return;
    }
    if(j%4===2){
      f.box(0,b-.903,.377,w+.26,.097,.547,dove,.15);
      f.box(0,b-.14,.618,w+.237,.043,.039,iron,.16);
      for(let i=0;i<11;i++)f.box((i-5)*(w+.218)/10,b-.52,.617,.021,.767,.027,iron,.18);
      for(let i=0;i<2;i++){
        const u=(i-.53)*.7;
        f.pole(u,b-.75,.427,.123,.236,'#a45740',.17,9,.169);
        for(let k=0;k<6;k++)f.orb(u+sin(k*3)*.169,b-.518+cos(k)*.086,.498,.087,.19,.088,k%2?'#529347':'#759f4d',.16,0,k,.41);
      }
    }
  }
  for(let r=0;r<3;r++){
    const b=5.244+r*3.175,rh=4.989+3.012*r;
    for(let i=0;i<3;i++){
      const a=(i+.5)*PI/6,[x,z]=west(R,a);
      windowAt(x,z,a,b,1.736,7*r+i);
    }
    windowAt(-12.559,Z,0,b,1.631,11+r);
    for(let i=0;i<4;i++)windowAt(X,-12.975-i*2.878,PI/2,b,1.644,i+5*r+7);
    for(let i=0;i<5;i++)windowAt(edge,-10.112-i*2.821,-PI/2,rh,1.41,17*r+i+1,true);
    for(let i=0;i<2;i++)windowAt(7.344+i*2.87,front,0,rh,1.21,i+6*r+2,true);

  }
  // 梯间竖招及檐口
  home(edge+half,front-half,-PI/4);q.box(0,8.198,.335,1.481,8.499,.166,'#e0ccb1',.18);
  const tall=prints(k.detail,1,1,112,560);
  tall.plaque(edge+half-.317,y+8.198,front-half+.317,1.381,8.267,'开禾立招','','#437574',chalk,-PI/4,(g,w,h)=>{
    g.fillStyle=chalk;g.textAlign='center';g.textBaseline='middle';
    g.font='bold 104px "KaiTi",serif';g.scale(w/128,h/711);
    ['开','禾','大','药','房'].forEach((t,i)=>g.fillText(t,64,91+128*i));
  });
  tall.finish();
  // 景深橱窗。每个橱柜有独立的封底和侧板，玻璃反光留一道细高光。
  function shop(x,z,a,w,i,title,color,sun=0){
    const tint=i%3===1?'#edb976':'#b2beac';
    home(x,z,a);
    q.box(0,1.448,.071,w-.036,2.852,.188,'#593f34',.17);
    q.panel(0,1.53,.171,w-.133,2.284,tint,i%2?'#f2954f':'#edab6b');
    for(const s of [-1,1]){
      q.box(s*(w*.5-.083),1.435,.277,.136,2.89,.349,cream,.16);
      q.box(s*w*.249,1.51,.418,.046,2.434,.053,iron,.21);
    }
    for(let j=0;j<3;j++){
      f.box(0,.57+j*.546,.234,w-.21,.058,.225,wood,.34);
      const n=Math.floor(w/.218);
      for(let l=0;l<n-2;l++){
        const h=.168+((l+6*j+i)%3)*.067,u=(l-(n-3)*.5)*.211,c=[green,'#974737','#a86933',dove,cream,brick][(j*24+Math.floor(l/3)+i)%6];
        f.box(u,.609+j*.546+h*.5,.269,.184,h,.138,c,.41);
        f.panel(u,.596+j*.546+h*.667,.342,.136,.053,gold,.35);
      }
    }
    q.box(0,.273,.245,w,.433,.42,color,.15);
    q.box(0,2.918,.226,w,.734,.42,color,.42);
    q.box(0,3.318,.175,w,.072,.599,cream,.15);
    if(title)mark(x,z,a,2.931,.689,.458,w*.966,title,'',color,i<8?'#fff1c2':'#ffe085');
    if(i===1||i===8||i===10||i===12){
      const u=i===8?.79:0;
      q.box(u,1.25,.401,1.519,2.491,.26,iron,.22);
      q.box(u,.04,.487,1.662,.11,.407,limestone,.18);
      for(const s of [-1,1]){
        q.panel(u+s*.36,1.295,.54,.658,2.257,'#4f8185','#ac7040');
        f.panel(u+s*.36,1.161,.543,.651,.059,gold,.22);
        f.box(u+s*.084,1.103,.579,.039,.453,.052,gold,.23);
        f.panel(u+s*.36,2.012,.55,.61,.225,'#375b6a','#e6a04b');
      }
      f.box(u,2.491,.5,1.591,.087,.173,cream,.18);
    }
    if(!sun)return;
    // 沿各铺面伸展的布篷，留出行走净高。
    const L=hypot(sun,.451),c=tiles[i%tiles.length];
    q.box(0,2.356,.263+sun/2,w-.043,.047,L,c,.24,0,atan2(.451,sun));
    for(const s of [-1,1]){
      f.beam([s*(w*.5-.106),1.827,.374],[s*(w*.5-.106),2.091,.254+sun],.029,iron,.16);
      f.beam([s*(w*.5-.106),2.553,.248],[s*(w*.5-.106),2.096,.254+sun],.044,dove,.23);
    }
    const n=Math.ceil(w/.316),t=(w-.061)/n;
    for(let l=0;l<n;l++){
      const u=(l-(n-1)*.5)*t;
      f.face([[u-t/2,2.142,sun+.263],[u-t/2,1.979,sun+.263],[u,1.914,sun+.263],[u+t/2,1.979,sun+.263],[u+t/2,2.142,sun+.263]],l%5===4&&i%2?cream:c,.22);
    }
  }
  let i=0;
  for(const title of ['草本凉茶','百草药店','茶  庄']){
    const a=(i+.5)*PI/6,[x,z]=west(R,a);
    shop(x,z,a,2.792,i++,title,'#166355');
  }
  shop(-12.638,Z,0,3.102,4,'参茸行',green);
  shop(X,-11.594,PI/2,2.36,7,'米  行',green,.877);
  // 两端保持真实窄巷，门口的雨篷不拦住可互动的干货摊。
  for(let i=0;i<3;i++){
    const a=(i+.5)*PI/6,[x,z]=west(R+.328,a);
    home(x,z,a);
    const shade=i===1?'#439199':'#3988a1';
    f.box(0,2.392,.548,2.892,.033,1.167,shade,.19,0,.316);
    f.box(0,2.154,1.099,2.868,.113,.036,shade,.17);
    for(let j=0;j<9;j++)f.panel((j-4)*.326,2.151,1.121,.039,.115,cream,.21);
    for(const s of [-1,1])f.beam([s*1.289,1.84,.326],[s*1.289,2.173,1.081],.026,iron,.12);

  }
  shop(8.798,front,0,5.592,8,'开 禾 大 药 房','#0d6a4b');
  shop(edge+half,front-half,-PI/4,3.339,9,'药房','#137557');
  for(const [j,title] of ['药房','沙茶面','鲜饼','果子铺','闽味'].entries()){
    const z=-10.16-2.89*j;
    shop(edge,z,-PI/2,2.89,8+j,title,j===0?green:j%2?'#9f3324':'#365d70',j===0?1.161:1.844-j*.108);
  }
  // 灰墙旧管、空调支架和架空线，连接两侧楼上的挂点。
  for(const [u,v] of [[X,-20.01],[-13.78,Z],[edge,-9.1],[11.38,front]]){
    home(u,v,0);
    f.pole(0,7,.147,.061,13.418,'#768684',.17,8);
    for(let j=0;j<5;j++)f.pole(0,1+j*2.88,.147,.079,.098,'#455f65',.15,8);
  }
  home();
  for(let l=0;l<4;l++){
    const A=[X,6.966+l*.233,-11.782],B=[edge,6.541+l*.152,-9.581-l*.192];
    let prev=A;
    for(let i=1;i<=10;i++){
      const t=i/10,p=[A[0]*(1-t)+B[0]*t,A[1]*(1-t)+B[1]*t-(.41+(l%2)*.432)*sin(PI*t),A[2]*(1-t)+B[2]*t];
      f.beam(prev,p,.022,iron,.07);prev=p;
    }
  }
  // 街牌安在拐角墙上，保留街口上方视线。
  mark(6.893,front,0,3.851,.483,.313,1.605,'开禾路','KAIHE LU','#19659b');
}
