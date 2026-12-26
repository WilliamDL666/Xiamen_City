// 城市近景的单元门、公共设施和服务入口。沿原外墙生长，不新增地块或改变路网。
// 楼型来自已有用途、层高及所在片区。未标注的门牌和配套是风格化设计。
import {entryViews} from './entry_views.js?v=1012';
import {frontGarden} from './front_garden.js?v=1012';
import {islandLot} from './island_blocks.js?v=1012';

const names=['老街坊','住宅','高档住宅','海景平层','别墅','写字楼','商业','超市'];
function typeOf(b,a){
  const {style,zone,x,z,h,length,seed,office}=a,n=b.n||'';
  if(/超市|生鲜|便利店/.test(n))return 7;
  if(/商场|购物|百货|商业广场/.test(n))return 6;
  if(/别墅|公馆/.test(n)||style==='villa')return 4;
  if(office||/大厦|金融|商务|办公|科技园/.test(n))return 5;
  const coast=x>7800||z>495&&x<3200||x<-1570&&z>-5210||x>4700&&z<-7400;
  if(h>=33&&(coast||zone==='lake')&&length>15&&seed%4!==3)return 3;
  if(h>50||h>26&&zone==='lake'||/华府|豪庭|御景/.test(n))return 2;
  if(h<24&&length>13&&b.f?.length&&seed%4!==0)return length<28||seed%3===1?7:6;
  if(h<14&&length>8&&length<24&&(zone==='tile'||coast)&&seed%3===2)return 4;
  return style==='old'||zone==='arcade'||h<15&&seed%3!==2?0:1;
}
const signs=[
  ['邻里服务','#0f536c'],['信 报 箱','#2c567d'],['快递驿站','#ce7123'],['礼 宾 厅','#3b3536'],
  ['海 景 公 寓','#193f62'],['私家庭院','#77483a'],['商 务 中 心','#1c455c'],['生 活 广 场','#bb482a'],
  ['生 鲜 超 市','#097552'],['便利超市','#2251a2'],['鲜果 · 蔬菜','#b95816'],['咖啡 · 轻食','#744433'],
  ['A 座','#323f55'],['B 座','#25676d'],['1 单元','#2e6494'],['2 单元','#823e39']
];
function atlas(T,ctx){
  const c=document.createElement('canvas');c.width=1024;c.height=2048;
  const g=c.getContext('2d');
  g.fillStyle='white';g.fillRect(0,0,1024,2048);
  entryViews(g);
  g.font='bold 39px "Microsoft YaHei",sans-serif';g.textAlign='center';g.textBaseline='middle';
  signs.forEach(([text,bg],i)=>{
    const x=i%4*256,y=(i>>2)*96;
    g.fillStyle=bg;g.fillRect(x,y,256,96);g.strokeStyle='#ffdf91';g.lineWidth=2;g.strokeRect(x+10,y+11,236,74);
    g.fillStyle='#fff8de';g.fillText(text,x+128,y+49,217);
  });
  const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;
  const m=new T.MeshBasicMaterial({map:tex,vertexColors:true,side:T.DoubleSide,toneMapped:false});
  m.userData.noToy=true;
  m.onBeforeCompile=s=>{
    s.uniforms.blockNight=ctx.U.uNight;
    s.vertexShader='attribute float lit; uniform float blockNight;\n'+s.vertexShader.replace('#include <color_vertex>',
      '#include <color_vertex>\nvColor.rgb *= mix(vec3(1.), mix(vec3(.16,.205,.34),vec3(1.35,1.03,.76),lit), blockNight);');
  };
  return m;
}
function inside(x,z,p){
  let result=false;
  for(let i=0,j=p.length-1;i<p.length;j=i++){
    const [a,b]=p[i],[c,d]=p[j];
    if((b>z)!==(d>z)&&x<(c-a)*(z-b)/(d-b)+a)result=!result;
  }
  return result;
}
// 所有构件都悬挂于墙面。避让车道、水面、邻楼，不在院内或人行道放独立设施。
function clear(ctx,c,x,z,yard=false){
  const N=ctx.W.chunk,i=Math.floor(x/N),j=Math.floor(z/N);
  const d=c.i===i&&c.j===j?c.d:ctx.city?.CK?.get(i+','+j)?.d;
  if(!d||ctx.noProp?.(x,z)||ctx.deckOver?.(x,z))return false;
  for(const kind of yard?['car','side','foot']:['car'])for(const poly of d[kind]||[])if(inside(x,z,poly[0]))return false;
  if(d.water?.some(([,rings])=>rings.reduce((wet,p)=>wet!==inside(x,z,p),false)))return false;
  return !d.b.some(b=>inside(x,z,b.p));
}
export function districtCharacter(ctx){
  if(new URLSearchParams(location.search).has('olddistrict'))return;
  ctx.onFrontPath=(x,z)=>{
    const i=Math.floor(x/256),j=Math.floor(z/256);
    for(const p of ctx.city?.CK.get(i+','+j)?._courts||[]){
      const dx=x-p.x,dz=z-p.z;
      if(Math.abs(dx*p.u+dz*p.v)>p.w+.42)continue;
      const d=dx*p.v-dz*p.u;if(d>-.2&&d<p.d+.4)return true;
    }
    return false;
  };
  const T=ctx.THREE,mat=atlas(T,ctx),swatches=new Map();
  const ivory=0xffe3be,gold=0xffbc5c,dark=0x2c3a4b,glass=0x336486,light=0xffecab,red=0xb14839,white=0xffffff;
  (ctx.detailHooks??=[]).push(c=>{
    c._courts=[];
    const pos=[],col=[],uv=[],ix=[],lit=[],labels=[];
    let X,Z,Y,U,V;
    // t 沿立面从左到右，d 是外挑距离。字牌与石材、灯带共用一张图集。
    function quad(a,b,e,f,tint,gain=1,glow=0,label=-1){
      const v=pos.length/3;
      let rgb=swatches.get(tint);
      if(!rgb){rgb=new T.Color(tint);swatches.set(tint,rgb);}
      for(const [t,y,d] of [a,b,e,f]){
        pos.push(X+t*U+d*V,Y+y,Z+t*V-d*U);
        col.push(rgb.r*gain,rgb.g*gain,rgb.b*gain);lit.push(glow);
      }
      if(label<0)for(let j=0;j<4;j++)uv.push(.5,.796875);
      else {
        if(label>=16){
          const x=(label%2)*.5,y=1-(448+384*((label-16)>>1))/2048;
          uv.push(x+.005,y-.184,x+.495,y-.184,x+.495,y-.003,x+.005,y-.003);
          ix.push(v,v+1,v+2,v,v+2,v+3);
          return;
        }
        const x=(label%4)*.25,y=1-(label>>2)*.046875;
        // 沿轮廓的正切指向观察者的左手，外侧看招牌时横向反取。
        uv.push(x+.244,y-.04425,x+.006,y-.04425,x+.006,y-.00275,x+.244,y-.00275);
      }
      ix.push(v,v+1,v+2,v,v+2,v+3);
    }
    function panel(x,y,d,w,h,tint,glow=0,label=-1){
      const l=x-w/2,r=x+w/2;
      quad([l,y,d],[r,y,d],[r,y+h,d],[l,y+h,d],tint,1,glow,label);
    }
    function trim(x,y,d,w,h,tint,back=.015){
      const l=x-w/2,r=x+w/2;
      panel(x,y,d,w,h,tint);
      for(const u of [l,r])quad([u,y,d],[u,y+h,d],[u,y+h,back],[u,y,back],tint,.63);
      for(const v of [y,y+h])quad([l,v,d],[r,v,d],[r,v,back],[l,v,back],tint,v===y?.46:1.13);
    }
    const entries=[];
    for(const b of c.d.b){
      if(b.h<6.6||ctx.cityHidden?.(b)||ctx.city?.RB?.pick(b)||/寺|学校|中学|大学|小学|医院|教堂|车站|酒店|码头|厂房|仓库|体育|博物馆|宾馆|客栈|宿舍/.test(b.n))continue;
      const a=islandLot(b,ctx.W.styles[b.s]);
      if(!a||a.length<8.4)continue;
      entries.push({b,a,kind:typeOf(b,a)});
    }
    entries.sort((r,s)=>Math.min(28,s.a.length)-Math.min(28,r.a.length)||r.a.seed-s.a.seed);
    for(const {b,a,kind} of entries){
      if(labels.length>=20||ix.length>3*4170)break;
      const {seed}=a;
      let max=8.2;
      const p=b.p;
      for(let i=0;i<p.length;i++){
        if(b.f?.includes(i))continue;
        const [x,z]=p[i],[r,s]=p[(i+1)%p.length],d=Math.hypot(r-x,s-z);
        if(d<=max)continue;
        U=(r-x)/d;V=(s-z)/d;X=(x+r)/2;Z=(z+s)/2;max=d;
      }
      if(max===8.2)continue;
      const w=Math.min(max-4.2,[4.4,5.4,7.9,9.5,4.7,8.4,11.5,8.6][kind]),half=w*.5;
      if(![0,-half,half].every(t=>clear(ctx,c,X+t*U+V*1.25,Z+t*V-U*1.25)))continue;
      let hi=b.g;for(const [x,z] of p)hi=Math.max(hi,ctx.ground(x,z));
      Y=b.g+Math.min(12,Math.max(0,hi-b.g-.05));
      if(Math.abs(Y-ctx.ground(X+V,Z-U))>.46)continue;
      labels.push({type:names[kind],x:X,z:Z,y:Y,nx:V,nz:-U});
      if(ix.length<10700)frontGarden(ctx,c,quad,clear,X,Y,Z,U,V,half,kind,seed);
      const stone=[0xc7aa90,0xd9c8ab,0x705451,0xe7dbc9,0xeac699,0x35516c,0xa84c48,0xe9dcbf][kind];
      const frame=[0x395e68,0x34485c,gold,ivory,0x8a413b,0x71bbdc,0xffb664,0x237054][kind];
      const h=Math.min(3.5,(b.h-a.step)/Math.round((b.h-a.step)/3.37))-.08;
      const top=h-.62;
      trim(0,-.36,.55,w,h+.36,stone);
      panel(0,-.17,.57,w-.2,.26,dark);
      panel(0,.10,.565,w-.36,top-.11,white,kind>4?.94:.7,16+kind);
      const bays=Math.max(2,2*Math.round(w/3));
      for(let k=0;k<=bays;k++)panel((w-.36)*(k/bays-.5),.07,.588,.074,top-.07,frame);
      panel(0,top-.43,.595,w-.38,.045,ivory,.53);
      for(const s of [-1,1]){
        trim(s*(half-.09),.02,.68,.175,h-.05,frame,.54);
        trim(s*.105,.84,.646,.043,.53,gold,.555);
        panel(s*(half-.39),1.53,.59,.15,.35,light,1);
      }
      const label=[14+(seed&1),14+(seed&1),3,4,5,6,7,8+(seed&1)][kind];
      panel(0,top+.025,.585,Math.min(2,w*.47),.47,white,.87,label);
      if(kind===0||kind===1){
        // 单元门、分户信箱、包裹柜、分色雨棚及楼道照明。
        const unit=kind===0?.97:1.18;
        for(const s of [-1,1]){
          const x=s*(half-.38-unit*.5);
          trim(x,.35,.685,unit,1.36,s===1?dark:0x80563d,.54);
          panel(x,1.42,.702,unit-.04,.27,white,.5,s===1?1:kind===1?2:0);
          const rows=s===1?4:2;
          for(let i=0;i<rows;i++)for(const side of [-1,1]){
            const t=x+unit*.235*side,y=.39+i/rows;
            panel(t,y,.696,unit*.44,.96/rows,s===1?0xa6b8ba:i===1?0xe99e44:0xe6cd90);
            panel(t,y+.64/rows,.708,unit*.24,.034,dark);
          }
        }
        trim(0,top-.1,1.11,w+.1,.14,frame);
        panel(0,top-.067,1.123,w,.035,light,.76);
      }else if(kind===2||kind===5){
        // 深色礼宾石柱、金属格栅。办公入口用两层蓝玻璃挑檐及高竖肋。
        trim(0,top-.14,1.23,w+.1,.165,kind===2?dark:glass);
        panel(0,top-.09,1.24,w,.054,light,1);
        if(kind===5)trim(0,h-.1,.95,w,.15,glass);
        for(const s of [-1,1]){
          const x=s*(half-.55);
          trim(x,0,.715,.76,h-.02,stone,.54);
          for(let k=-2;k<=2;k++)panel(x+.133*k,.13,.73,.045,h-.34,frame,.55);
          panel(s*(half-1.225),1.16,.62,.56,.32,white,.68,12+(seed&1));
          if(kind===5){
            const height=Math.min(16,b.h-a.step-h-1.6);
            if(height>.9)trim(x,h,1.21,.26,height,frame);
          }
        }
      }else if(kind===3){
        // 海景平层用整幅横向玻璃栏板和连续挑台。
        const dy=(b.h-a.step)/Math.round((b.h-a.step)/3.37);
        for(let k=1;k<=Math.min(4,Math.round((b.h-a.step)/3.37)-1);k++){
          const y=k*dy-.08;
          trim(0,y,1.22,w,.17,ivory);
          panel(0,y+.18,1.235,w,.72,0x4b96af,.13);
          panel(0,y+.91,1.243,w,.082,dark);
          for(let j=0;j<=6;j++)panel(w*(j/6-.5),y+.17,1.254,.052,.75,ivory);
        }
      }else {
        // 红瓦雨檐、商业灯箱或果蔬店双色篷，各有独立轮廓。
        const villa=kind===4,mall=kind===6;
        const n=villa?18:mall?3:13;
        for(let k=0;k<n;k++){
          const l=w*(k/n-.5),r=l+w/n;
          const y=top-(mall?.18:.4),color=villa?k%2?red:0xc46a3b:mall?k===1?red:dark:k%2?ivory:frame;
          quad([l,top,.56],[r,top,.56],[r,y,1.22],[l,y,1.22],color);
          panel((l+r)/2,y-.12,1.22,r-l,.125,color);
        }
        if(villa){
          for(let j=0;j<12;j++){
            const pt=(k,r)=>[Math.cos(k*Math.PI/12)*r,1.61+Math.sin(k*Math.PI/12)*r*.65,.625];
            quad(pt(j,.94),pt(j+1,.94),pt(j+1,1.08),pt(j,1.08),ivory);
          }
        }else for(const s of [-1,1]){
          const x=s*(half-.92);
          trim(x,.24,.685,1.16,1.25,mall?dark:0xa26838,.56);
          panel(x,1.08,.699,1.10,.36,white,.8,mall?11:10);
          if(!mall)for(let j=0;j<3;j++)for(let k=-2;k<=2;k++){
            panel(x+k*.197,.29+j*.25,.701,.154,.164,[0xe88017,0xe54128,0x86b538][j]);
          }
          else for(let j=0;j<4;j++)panel(x,.39+j*.164,.698,.85-.147*j,.072,j===0?gold:white,.84);
        }
      }
    }
    if(!ix.length)return [];
    const geo=new T.BufferGeometry();
    for(const [key,arr,size] of [['position',pos,3],['color',col,3],['uv',uv,2],['lit',lit,1]])geo.setAttribute(key,new T.Float32BufferAttribute(arr,size));
    geo.setIndex(ix);geo.computeBoundingSphere();
    const mesh=new T.Mesh(geo,mat);
    mesh.name='街坊 · 门厅与配套';mesh.userData.district=labels;
    return [mesh];
  });
}
