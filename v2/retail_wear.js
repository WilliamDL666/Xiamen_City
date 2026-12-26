// 服装陈列。衣架、肩袖、下摆和鞋楦均为实体；每店单独合并，仅一批顶点色，保留铺位本身的坐标和交互。
// 约定 +v 朝店里，货品正面朝 -v。?oldmallwear 可切回旧陈列。
import {makeFolk} from './toyfolk.js?v=1012';
const pi=Math.PI, brass='#bd915e', oak='#c69874', bone='#fff5e8', ink='#263344', dark='#473c3c', linen='#ece2d5', bright='#fff4c8';
const disabled=typeof location!=='undefined' && new URLSearchParams(location.search).has('oldmallwear');
const coastal=['#f5ebd8','#55768c','#e09275','#155e68','#c29562','#d2c5ae','#934459','#f9ebe2'];
const children=['#fabb42','#789fc5','#da7a60','#5dbda5','#ffeeab','#4884ad','#efa297','#e8f4ea'];
const track=[ink,'#ea6444','#e4e5db','#4683ac','#eca728','#56765e','#df4735','#f3f1eb'];
const material=new WeakMap();
export function studio(T) {
  const xyz=[],rgb=[],indices=[],swatch=new Map();
  let X=0,Y=0,Z=0,C=1,S=0,K=1;
  function local(x,y,z,a,k,build){
    const saved=[X,Y,Z,C,S,K];
    X+=K*(x*C+z*S);Y+=K*y;Z+=K*(z*C-x*S);
    const c=Math.cos(a),s=Math.sin(a);
    [C,S]=[C*c-S*s,S*c+C*s];K*=k;
    build(); [X,Y,Z,C,S,K]=saved;
  }
  function pt(x,y,z,color,f){
    const i=xyz.length/3;
    let q=swatch.get(color);
    if(!q){q=new T.Color(color);swatch.set(color,q)}
    xyz.push(X+K*(x*C+z*S),Y+K*y,Z+K*(z*C-x*S));
    rgb.push(q.r*f,q.g*f,q.b*f);
    return i;
  }
  const join=(a,b,c,d)=>indices.push(a,b,d,b,c,d);
  function face(q,a,b,c,d,f=1){join(pt(...a,q,f),pt(...b,q,f),pt(...c,q,f),pt(...d,q,f))}
  function box(x,y,z,w,h,d,col){
    const i=xyz.length/3;
    for(let a=0;a<8;a++)pt(x+(a&1?.5:-.5)*w,y+(a&2?h:0),z+(a&4?.5:-.5)*d,col,a&2?1.06:.64);
    join(i,i+1,i+3,i+2);join(i+4,i+5,i+7,i+6);
    join(i,i+4,i+6,i+2);join(i+1,i+5,i+7,i+3);
    join(i+2,i+3,i+7,i+6);join(i,i+1,i+5,i+4);
  }
  // 椭圆截面放样。每层 [高, 半宽, 半厚, 偏移x, 偏移z, 明度, 褶量]，衣摆与袖口保留针脚阴影。
  function form(q,rings,n=10,cap=true){
    let last=-1;
    for(const [h,w,d,x=0,z=0,f=1,fold=0] of rings){
      const base=xyz.length/3;
      for(let i=0;i<n;i++){
        const a=i*2*pi/n,c=Math.sin(a),s=-Math.cos(a),p=i%2?1:-1;
        pt(x+c*w,h+fold*.18*p,z+s*(d+fold*p),q,f*(.862+.13*c-.072*s+(fold?-.11*p:0)));
      }
      if(last>=0)for(let i=0;i<n;i++){const j=(i+1)%n;join(last+i,last+j,base+j,base+i)}
      if(cap&&(last<0||rings.at(-1)[0]===h))for(let i=2;i<n;i++)indices.push(base,base+i-1,base+i);
      last=base;
    }
  }
  function disc(x,y,z,r,h,c,n=12){form(c,[[y,r,r,x,z,.72],[y+h,r,r,x,z,1.18]],n)}
  function oval(x,y,z,w,h,d,c,n=8){
    form(c,[[-1,.24],[-.5,.88],[.18,1],[.78,.68],[1,.19]].map(([v,k])=>[y+v*h,w*k,d*k,x,z,1+v*.25]),n);
  }
  function strap(x,y,z,u,v,w,t,c){
    const d=Math.hypot(x-u,y-v)||1,dx=t*(y-v)/d,dy=t*(u-x)/d;
    face(c,[x-dx,y-dy,z],[x+dx,y+dy,z],[u+dx,v+dy,w],[u-dx,v-dy,w]);
  }
  function hook(){
    // 挂钩顶部搭在横杆上
    form(brass,[[1.47,.011,.009],[1.538,.009,.008],[1.566,.009,.008,.029],[1.594,.009,.008,.021],[1.596,.009,.008,-.011],[1.56,.008,.008,-.031]],4);
    for(const s of [-1,1])strap(0,1.49,0,s*.213,1.402,0,.017,oak);
  }
  function shirt(col,kind,dense=false){
    const dress=kind===1,shirt=kind===2,sport=kind===3;
    const hem=dress?.44:sport?.89:.816,n=dense?10:16;
    const waist=dress?.142:.199, bottom=dress?.285:.23;
    form(col,[[hem,bottom,.121,0,0,.76,.014],[hem+.028,bottom,.126,0,0,1.05,.014],
      [1.022,waist,.108,0,0,.8,.006],[1.276,.196,.128,0,0,.97,.004],
      [1.396,.214,.104,0,0,1.15],[1.46,.083,.071,0,0,1.26]],n);
    for(const s of [-1,1]){
      const l=shirt?.902:1.157;
      form(col,[[l,.066,.077,s*.282,-.011,.67],[l+.048,.073,.079,s*.279,-.008,1.1],[1.313,.083,.096,s*.233,0,.86],[1.398,.058,.089,s*.188,0,1.16]],dense?5:8);
      if(!dense||sport)form(sport?bone:col,[[l+.018,.069,.08,s*.282,-.011],[l+.04,.074,.081,s*.28,-.009]],6,false);
    }
    form(sport?bone:col,[[1.427,.114,.088],[1.472,.088,.075,0,0,1.2],[1.455,.073,.062,0,0,.46]],10);
    if(shirt){
      for(const s of [-1,1])face(bone,[s*.017,1.397,-.116],[s*.078,1.337,-.134],[s*.124,1.435,-.076],[s*.061,1.474,-.071]);
      strap(0,1.426,-.117,0,hem+.017,-.145,.009,linen);
      for(let i=0;i<5;i++)box(0,1.33-i*.104,-.15,.014,.014,.006,brass);
      face(col,[-.145,1.26,-.109],[-.071,1.26,-.133],[-.071,1.172,-.129],[-.145,1.179,-.111],.68);
    } else if(dress){
      form(ink,[[1,.154,.121],[1.043,.156,.122]],n,false);box(0,1.002,-.126,.068,.041,.01,brass);
      for(const s of [-1,1])strap(s*.08,1.408,-.108,0,1.264,-.14,.009,bone);
    } else if(sport){
      for(const s of [-1,1])strap(s*.14,1.302,-.116,s*.052,1.105,-.141,.016,bone);
      box(0,1.18,-.148,.052,.106,.004,bright);
    } else {
      for(const s of [-1,1])strap(-.091,1.289,-.13,-.091+s*.044,1.308,-.124,.009,bone);
      if(!dense)for(const h of [.89,.92])form(bone,[[h,.227,.144],[h+.011,.227,.144]],14,false);
    }
  }
  function runner(col,accent,hero=false){
    // 鞋尖朝左。鞋楦上翘，鞋型分出覆面、中底、止滑层、后跟与系带。
    const edge=[[-.152,.036,.025,.046],[-.112,.057,.009,.071],[-.035,.059,.005,.081],[.051,.05,.009,.144],[.123,.047,.009,.134],[.145,.035,.015,.123]];
    let prev;
    for(const [x,w,y,h] of edge){
      const base=xyz.length/3;
      for(const [a,b,c,f] of [[-w*.91,y,ink,.63],[-w,y+.009,ink,1],[-w,y+.01,bone,.73],[-w,y+.034,bone,1.25],
        [-w*.92,y+.034,col,.88],[-w*.87,h-.014,col,.97],[0,h,col,1.28],[w*.87,h-.014,col,1.05],[w*.92,y+.034,col,.79],[w,y+.034,bone,1.1],[w,y,ink,.82]])pt(x,b,a,c,f);
      if(prev!==undefined)for(let i=0;i<11;i++){const j=(i+1)%11;join(prev+i,prev+j,base+j,base+i)}
      if(prev===undefined||x>.14)for(let i=2;i<11;i++)indices.push(base,base+i-1,base+i);
      prev=base;
    }
    for(const s of [-1,1])for(let i=0;i<2;i++)strap(-.033+i*.032,.053,s*.06,-.003+i*.032,.085+i*.008,s*.055,.009,accent);
    oval(.082,.137,0,.043,.006,.031,ink,6);
    if(hero){
      box(.135,.084,0,.022,.065,.023,accent);
      for(let i=0;i<4;i++)box(-.034+.019*i,.081+.014*i,0,.009,.007,.076,bone);
    }
  }
  function purse(x,y,z,q){
    local(x,y,z,0,1,()=>{
      form(q,[[0,.145,.061,0,0,.64],[.037,.158,.069],[.181,.139,.056,0,0,1.15]],10);
      box(0,.084,-.058,.241,.087,.015,q);box(0,.082,-.072,.057,.039,.013,brass);
      for(const s of [-1,1]){
        strap(s*.081,.159,-.045,s*.065,.291,-.032,.011,dark);
        strap(s*.065,.291,-.032,0,.308,-.029,.011,dark);
        box(s*.081,.149,-.046,.027,.034,.018,brass);
      }
    });
  }
  function mannequin(x,y,z,a,k,id,pal,sport=false){
    local(x,y,z,a,k,()=>{
      const c=pal[id%8],kind=sport?3:id%3;
      const pant=kind===2?ink:kind===1?linen:pal[(id+3)%8];
      for(const s of [-1,1]){
        const z=s*.04;
        form(linen,[[.085,.041,.045,s*.112,z],[.39,.064,.068,s*.092,z],[.8,.081,.081,s*.09]],8);
        if(kind!==1)form(pant,[[sport?.532:.155,.08,.085,s*.111,z,.72,.005],[.614,.086,.094,s*.091,z],[.94,.102,.101,s*.091]],10);
        local(s*.114,0,z-.022,pi*.5+s*.17,.86,()=>runner(kind===1?ink:bone,c,true));
        form(bone,[[.741,.028,.032,s*.29,-.073],[.863,.044,.038,s*.302,-.05],[1.025,.043,.046,s*.287,.005],[1.288,.056,.065,s*.237,0]],7);
      }
      shirt(c,kind);disc(0,1.456,0,.056,.124,bone);
      oval(0,1.661,-.014,.111,.15,.115,bone,12);
      if(sport){
        form(pant,[[1.665,.118,.124,0,-.014],[1.78,.096,.11,0,0,1.12],[1.829,.042,.065]],10);
        oval(0,1.688,-.123,.109,.017,.092,pant);
      }else if(kind!==1){
        strap(.147,1.414,-.1,-.167,.956,-.157,.017,dark);
        purse(-.168,.728,-.157,pal[(id+2)%8]);
      }
    });
  }
  function finish(){
    const geom=new T.BufferGeometry();
    geom.setAttribute('position',new T.Float32BufferAttribute(xyz,3));geom.setAttribute('color',new T.Float32BufferAttribute(rgb,3));geom.setIndex(indices);
    geom.computeBoundingSphere();
    if(!material.has(T)){
      const m=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,toneMapped:false});
      m.userData.toy=m.userData.noFinish=true;
      material.set(T,m);
    }
    return new T.Mesh(geom,material.get(T));
  }
  return {finish,box,form,face,oval,local,disc,runner,shirt,mannequin,hook,purse};
}

export function wearWindow(T,width=2.4,variant=0){
  if(disabled)return null;
  const B=studio(T),w=Math.max(.7,width),pair=w>1.5,d=pair?.34:0;
  B.box(0,.02,0,w-.05,.082,.5,linen);
  B.box(0,.084,-.25,w-.07,.014,.014,brass);
  B.mannequin(-d,.102,.01,-.17,.962,variant,coastal);
  if(pair)B.mannequin(d,.102,.01,.21,.927,variant+1,coastal);
  if(w>2.04){B.box(.848,.102,0,.285,.46,.312,oak);B.purse(.848,.562,0,ink)}
  const m=B.finish();m.name='橱窗人台';return m;
}

export function wearStore(o) {
  if(disabled||!['cloth','sport','sport2','kidswear'].includes(o.S.kind))return false;
  const {T,S,ctx,BASE,y0,hw,D,F,blk,Hc}=o, B=studio(T);
  const {box,form,disc,local,shirt,hook,runner,oval,mannequin,purse,face}=B;
  const shimao=!!F,sport=S.kind.startsWith('sport'),kids=S.kind==='kidswear',lux=S.id==='mx_cloth'||!!o.w?.couture;
  const wood=lux?'#a47a62':sport?ink:kids?'#d2a074':oak,line=lux?brass:sport?'#ec683a':kids?'#eba648':brass;
  const pal=kids?children:sport?track:coastal;
  const offset=['lwinsea','sm_hm','mx_cloth','s2_kidswear','sm_kidswear','sm_nike','mx_sport'].indexOf(S.id)+1;
  // 室内物件沿用统一店铺坐标。所有挡人轮廓与陈列底座一一对应。
  function floorBox(x,z,w,d,h,col){
    box(x,.027,z,w,h-.027,d,col);blk(x,z,w,d);
  }
  function rack(side,v0,v1,height,scale,dual=false){
    const x=side*(hw-(shimao?.57:.63)),v=(v0+v1)/2,d=v1-v0;
    if(!dual){
      floorBox(x,v,.66,d+.09,.104,wood);
      for(const p of [v0,v1]){box(x,.105,p,.036,height-.06,.034,brass);box(x,.107,p,.54,.038,.055,ink)}
      box(x,height+.164,v,.53,.055,d+.13,wood);
      box(x-side*.25,height+.147,v,.027,.017,d+.13,bright);
      for(const p of [v0,v1])box(x,height,p,.036,.18,.034,brass);
    }
    box(x,height-.009,v,.031,.023,d,line);
    // 每组三四件同色挂装，中间留距看得到衣领、金属挂钩及前后层次。
    const count=Math.max(4,Math.floor(d/(.32*scale)));
    for(let j=0;j<count;j++){
      const index=Math.floor(j/3)+offset+(side<0?1:4)+(dual?2:0);
      const col=pal[index%8];
      local(x,height-1.574*scale,v0+(j+.5)*d/count,-side*.19,scale,()=>{
        hook();shirt(col,sport?3:index%3,true);
      });
    }
  }
  function folded(x,y,z,col,n,tag=0){
    for(let j=0;j<n;j++){
      const base=y+j*.051,drift=j%2?.005:-.004;
      form(col,[[base,.135,.144,x,z+drift,.54],[base+.013,.155,.161,x,z+drift,.97],[base+.045,.154,.162,x,z+drift,1.1],[base+.051,.133,.15,x,z+drift,1.16]],8);
    }
    const top=y+n*.051;
    form(col,[[top,.063,.042,x,z+.068,.67],[top+.018,.065,.039,x,z+.068,1.23],[top+.015,.048,.024,x,z+.068,.45]],8);
    if(tag%2===0)box(x,top,z-.035,.014,.008,.144,linen);
    box(x+.06,top+.004,z-.062,.045,.009,.067,bone);
    box(x+.06,top+.013,z-.062,.041,.002,.009,ink);
  }
  function island(x,z,y,swatch){
    const w=shimao?1.68:2.06;
    floorBox(x,z,w-.17,.822,.116,dark);
    for(const s of [-1,1])box(x+s*(w/2-.12),.116,z,.075,y-.154,.82,wood);
    box(x,.126,z,w-.18,.031,.82,wood);
    box(x,y-.052,z,w,.052,.932,linen);
    box(x,y-.053,z-.46,w,.012,.02,brass);
    const n=shimao?4:5;
    for(let j=0;j<n;j++){
      const u=x+(j-(n-1)/2)*.367,k=swatch+j;
      for(const s of [-1,1])folded(u,y,z+s*.198,pal[(k+(s>0?1:0))%8],3+(k+(s>0?2:0))%3,j);
      if(!(j%2))purse(u,.157,z-.09,pal[(k+6)%8]);
    }
    box(x,y,z,.02,.339,.021,brass);box(x,y+.308,z,.291,.151,.021,bone);
    for(let i=0;i<3;i++)box(x,y+.335+i*.035,z-.012,i?.134:.203,.014,.003,i===2?brass:ink);
    blk(x,z,w,.932);
  }
  function counter(x,z,w,accent){
    floorBox(x,z,w,.625,.966,accent);box(x,.966,z,w+.056,.055,.667,linen);
    for(let i=1;i<w/.068;i++)box(x-w/2+i*.068,.124,z-.323,.022,.76,.022,wood);
    box(x,1.021,z,.24,.064,.164,ink);box(x,1.085,z,.277,.164,.037,ink);
    box(x,1.102,z-.019,.244,.136,.003,'#76aec1');
    purse(x+w*.31,1.021,z,dark);
  }
  function mirror(x,z,w){
    box(x,.071,z,w,2.235,.064,brass);box(x,.109,z-.039,w-.068,2.146,.034,'#94adbf');
    face('#b7d3df',[x-w*.455,.406,z-.061],[x+w*.455,1.283,z-.061],[x+w*.455,1.884,z-.061],[x-w*.455,1.007,z-.061]);
    for(const s of [-1,1])box(x+w*.47*s,.103,z-.049,.018,2.159,.018,bright);
  }
  function changing(x){
    const z=D-1.258;
    box(x,2.269,z+.44,1.466,.147,1.037,wood);
    for(const s of [-1,1])box(x+s*.682,.031,z+.46,.073,2.26,1.01,linen);
    for(let j=0;j<16;j++)form(j%2?'#ab7665':'#946156',[[.173,.065,.052,x-.594+.078*j,z,.71],[1.78,.058,.044,x-.594+.078*j,z],[2.276,.052,.048,x-.594+.078*j,z,1.19]],6);
    blk(x,z+.436,1.452,1.093);
  }
  function base(x,z,w,variant,rot=0){
    floorBox(x,z,w,.81,.14,sport?ink:linen);
    box(x,.096,z-.411,w,.017,.013,line);
    mannequin(x,.14,z,rot,.976,variant,pal,sport);
    if(w>1.12){box(x-.49,.14,z,.364,.444,.338,wood);purse(x-.49,.584,z,pal[(variant+6)%8])}
  }
  function shoes(x,z,w){
    const levels=4,columns=Math.max(3,Math.floor(w/.58));
    box(x,.033,z,w,2.577,.118,ink);
    box(x,2.582,z-.136,w,.069,.4,linen);
    for(let i=0;i<levels;i++){
      const y=.388+i*.529;
      box(x,y,z-.183,w,.041,.365,oak);
      box(x,y-.025,z-.336,w,.026,.031,bright);
      for(let j=0;j<columns;j++){
        const u=x-w*.5+(j+.5)*w/columns,id=(i*3+j+offset)%8;
        local(u,y+.041,z-.221,.23,1.13,()=>runner(track[id],track[(id+4)%8]));
        box(u,y+.048,z-.344,.132,.044,.018,linen);
      }
    }
    blk(x,z-.183,w,.33);
  }
  if(sport){
    const w=Math.min(hw-.4,6.45);
    for(const s of [-1,1]){
      shoes(s*(w*.5+.114),D-.153,w);
      base(s*hw*.615,1.165,.953,s<0?3:5,s*.273);
      const x=s*Math.min(hw*.44,2.72),z=4.22;
      floorBox(x,z,1.95,.945,.645,ink);box(x,.645,z,2,.054,.979,line);
      box(x,.699,z,1.94,.279,.498,linen);
      for(let j=0;j<4;j++){
        const u=x-.711+j*.474;
        local(u,.978,z,.44,1.24,()=>runner(track[(j+offset)%8],ink,true));
        local(u,.699,z-.345,-.124,1,()=>runner(track[(j+3)%8],bone,true));
      }
    }
    rack(1,2.59,D-1.32,1.81,1);
    rack(-1,2.59,D-1.32,1.81,1);
    floorBox(0,6.643,2.308,.638,.427,wood);
    box(0,.427,6.643,2.283,.071,.65,'#614d48');
    counter(hw-2.45,2.318,1.497,ink);
    for(const s of [-1,1])box(s*(hw-.99),.035,D*.5,.049,.006,D-2.12,linen);
  }else if(kids){
    for(const s of [-1,1]){rack(s,2.112,D-1.156,1.932,.676);rack(s,2.112,D-1.156,1.071,.661,true)}
    disc(0,.027,4.6,.906,.25,linen,24);disc(0,.277,4.6,.906,.042,line,24);
    for(const s of [-1,1])mannequin(s*.357,.319,4.6,s*.241,.696,s<0?3:1,pal);
    blk(0,4.6,1.81,1.81);
    counter(hw-1.44,1.505,1.147,line);
    const n=Math.floor((2*hw-1.93)/.625);
    for(const y of [.35,.97,1.59,2.21]){
      box(0,y,D-.354,n*.625,.047,.44,wood);
      for(let i=0;i<n;i++){
        const x=(i-(n-1)/2)*.625;
        if(i%2===0)folded(x,y+.047,D-.373,pal[(i+offset)%8],4,i);
        else{
          const c=pal[(i+1)%8],z=D-.39;
          oval(x,y+.238,z,.149,.185,.131,c);
          for(const s of [-1,1]){oval(x+s*.086,y+.398,z,.059,.063,.042,c);oval(x+s*.061,y+.25,z-.122,.014,.019,.012,ink,5)}
          oval(x,y+.193,z-.129,.055,.039,.018,bone);oval(x,y+.218,z-.147,.016,.014,.008,ink,5);
        }
      }
    }
    blk(0,D-.35,n*.625,.44);
  }else{
    for(const s of [-1,1]){
      rack(s,1.62,shimao?5.744:D-1.477,1.745,.923);
      const x=shimao?o.dh+1.182:Math.min(hw-1.15,Math.max(o.w.dh+1.286,hw*.66));
      base(s*x,shimao?.747:1.13,shimao?.813:1.506,s<0?offset:offset+1,s*.184);
      if(!shimao)island(s*2.21,4.62,.85,s>0?1:4);
    }
    if(shimao){
      island(0,2.7,.79,1);island(0,4.7,.79,4);
      counter(-(hw-1.61),D-1.57,1.64,linen);
      o.standP?.(o.k,F,1.4,3.6,pi/2);o.standP?.(o.k,F,-1,1.6,0,.95);
    }else{
      counter(hw-2.35,D-2.389,1.98,linen);
      for(const x of [-1.14,0,1.14])base(x,D-2.85,.931,offset+Math.round(x)+1,x*.255);
      for(const s of [-1,1]){
        const x=s*(hw-1.915),z=4.97;
        // 侧墙向店内展示本季搭配。
        box(x,.025,z,.492,2.149,2.964,linen);
        for(let j=0;j<3;j++)for(let k=0;k<3;k++){
          const v=z+(j-1)*.971,y=.4+k*.565;
          box(x-s*.108,y,v,.778,.05,.94,wood);
          local(x-s*.298,y+.05,v,s*pi/2,1,()=>purse(0,0,0,pal[(j+3*k+offset)%8]));
        }
        blk(x-s*.108,z,.778,2.964);
      }
    }
    mirror(shimao?-(hw-.9):0,D-.211,shimao?.941:2.44);
    changing(shimao?hw-1:2.588);
  }
  // 一排暖白线灯和实心遮光罩。共用原环境光，避免新增动态光源。
  for(const s of [-1,1]){
    const x=s*hw*.69;
    box(x,Hc-.089,D/2,.075,.046,D-1.726,ink);
    for(let i=0;i<5;i++){
      const z=1.48+(D-2.96)*i/4;
      disc(x,Hc-.283,z,.103,.199,ink,8);disc(x,Hc-.291,z,.086,.013,bright,8);
    }
  }
  const mesh=B.finish();mesh.name='试衣与陈列 · '+S.id;
  if(F)F.grp(0,0).add(mesh);
  else{
    const {w}=o,host=o.host||ctx.scene;
    const mf=new T.Matrix4().set(w.tx,0,-w.nx,w.mx,0,1,0,y0,w.tz,0,-w.nz,w.mz,0,0,0,1);
    mesh.matrixAutoUpdate=false;mesh.matrix.copy(BASE).multiply(mf);host.add(mesh);
    const center=new T.Vector3(0,1.53,D*.5).applyMatrix4(mesh.matrix);
    let next=0;
    const cull=dt=>{
      if((next-=dt)>0)return;
      next=.2;
      mesh.visible=!ctx.camera||ctx.camera.position.distanceToSquared(center)<45*45;
    };
    cull(0);(ctx.onFrame??=[]).push(cull);
    const pos=kids?[hw-1.44,2.196]:sport?[hw-2.45,3.059]:[hw-2.35,D-1.68];
    const p=new T.Vector3(pos[0],.027,pos[1]).applyMatrix4(mesh.matrix);
    const d=new T.Vector3(0,0,-1).transformDirection(mesh.matrix);
    makeFolk(T).crowd(host,[{x:p.x,y:p.y,z:p.z,ry:Math.atan2(d.x,d.z),s:1,v:offset%8}],'stand');
  }
  return true;
}
