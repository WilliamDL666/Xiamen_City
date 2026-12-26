// 环岛路椰风寨的临海绿带与露营点。坐标沿用岛岸坐标，帐篷与桌椅集中在骑行道两侧。
// 参考厦门日报 2025-12-31《不少市民游客在露营点乐享“微度假”》。餐车图案、帐篷位置为游戏设计。
import {kitchen} from './retail_food.js?v=1012';
import {makeFolk} from './toyfolk.js?v=1012';

export function makeBeachCamp(ctx,root,ground,world){
  if(new URLSearchParams(location.search).has('oldbeach917'))return;
  const T=ctx.THREE, kit=kitchen(T), bulbs=kitchen(T), party=new T.Group();
  const {box,turn,tube,oval,panel,latte,tea,pastry}=kit;
  const wood='#ae7544',oak='#794d32',dark='#253747',milk='#fff8de',sand='#e3bc85',teal='#197e80';
  const gold='#f7ad3c',coral='#db5338', mint='#60bfad',sun='#fff4ad';
  const swatches=[teal,coral,mint,gold],blocks=[],sit=[],stand=[];
  const hold=(x,z,w,d)=>blocks.push([x,z,w*.5,d*.5]);
  // 倾斜杆与吊线也合并至同一网格。
  function rope(a,b,w,c){
    const [x,y,z]=a,dx=b[0]-x,dy=b[1]-y,dz=b[2]-z;
    turn(x,y,z,[[w,0,c],[w,dy,c,1,dx,dz]],5);
    if(Math.abs(dy)<.05)panel([[x,y-w,z],[x,y+w,z],[b[0],b[1]+w,b[2]],[b[0],b[1]-w,b[2]]],c);
  }
  function line(a,b,flag=false){
    const l=Math.hypot(a[0]-b[0],a[2]-b[2]),n=Math.ceil(l/(flag?.64:.89));
    let p=a;
    for(let i=1;i<=n;i++){
      const t=i/n,x=a[0]+(b[0]-a[0])*t,y=a[1]+(b[1]-a[1])*t-.48*Math.sin(Math.PI*t),z=a[2]+(b[2]-a[2])*t;
      const q=[x,y,z];
      rope(p,q,.013,dark);
      if(flag){
        const mid=[(p[0]+x)/2,(p[1]+y)/2-.36,(p[2]+z)/2+.08];
        panel([p,q,mid,mid],swatches[i%4]);
      }else{
        tube(x,y-.14,z,.038,.14,dark,6);
        bulbs.oval(x,y-.2,z,.092,.119,.092,sun);
      }
      p=q;
    }
  }
  function pot(x,z,r){
    const y=ground(x,z);
    turn(x,y,z,[[r*.61,-.09,oak],[r,.43,sand],[r,.49,teal],[r,.56,milk],[0,.56,oak]],12);
    for(let i=0;i<11;i++){
      const dx=r*.75*Math.cos(i*2.4),dz=r*.72*Math.sin(i*2.4);
      turn(x,y+.49,z,[[.045,0,'#254f42'],[.124,.22,'#376c4d',1,dx,dz],[0,.42+i%4*.069,'#90b849',1,dx*1.72,dz*1.72]],6);
      if(i%2)oval(x+dx,y+.914,z+dz,.12,.117,.13,i%3?'#e9466b':'#ff9484');
    }
    hold(x,z,r*2,r*2);
  }
  function chair(x,y,z,d,c){
    // 折叠帆布椅，木十字脚和织带靠背。
    const q=(u,v,w)=>[x+u*d,y+v,z+w];
    for(const w of [-.29,.29]){
      rope(q(-.26,0,w),q(.24,.56,w),.031,wood);
      rope(q(.28,0,w),q(-.39,.93,w),.031,wood);
      box(x,y+.614,z+w,.63,.049,.068,wood);
    }
    box(x,y+.407,z,.55,.078,.56,c);
    panel([q(-.25,.46,-.285),q(-.25,.46,.285),q(-.39,.916,.285),q(-.39,.916,-.285)],c);
  }
  function picnic(x,y,z,c,j){
    box(x,y+.023,z,3.93,.033,3.1,'#d69d75');
    for(let k=-7;k<=7;k++)box(x+k*.25,y+.059,z,.25,.013,3.04,k%2?milk:sand);
    for(const sign of [-1,1]){
      for(const t of [-.31,.31])box(x+.61*sign,y+.05,z+t,.077,.55,.08,oak);
      chair(x+sign*1.28,y+.07,z,-sign,c);
      if(sign<0||j%3===1)sit.push({x:x+sign*1.28,z,y:y+.067,ry:-sign*Math.PI/2,v:(sign<0?j%3:4+j%2)});
    }
    for(let i=0;i<8;i++)box(x,y+.6,z-.36+.102*i,1.49,.06,.096,i%3?wood:sand);
    hold(x,z,3.25,.89);
    if(j<4){
      latte(x+.51,y+.66,z+.15);
      pastry(x-.24,y+.66,z-.08,j%2);
      tea(x-.597,y+.66,z+.13,j);
    }else{
      tube(x+.45,y+.66,z,.074,.183,milk,8);
      tube(x-.36,y+.66,z,.087,.24,teal,8);
    }
    box(x+.98,y+.079,z-1.05,.64,.36,.43,c);
    box(x+.98,y+.433,z-1.05,.67,.082,.463,milk);
    box(x+.98,y+.34,z-.817,.31,.083,.03,dark);
    hold(x+.98,z-1.05,.62,.43);
  }
  function canopy(x,z,j){
    const y=ground(x,z),c=swatches[j%4];
    picnic(x,y,z,c,j);
    // 中部高而两翼收低。帆布中缝比两端低，张拉到六根落地柱。
    const at=(u,v)=>[x+u*2.84,y+2.156+.97*(1-Math.abs(u))+.33*v*v-.13*(1-v*v),z+v*2.166];
    for(const side of [-1,1]){
      for(const k of [-1,0,1]){
        const [px,h,pz]=at(k,side);
        tube(px,y-.22,pz,.043,h-y+.35,oak,6);bulbs.oval(px,h+.136,pz,.074,.07,.074,sun);
        hold(px,pz,.131,.131);
      }
      for(let k=0;k<8;k++){
        const a=k/4-1,b=a+.25;
        for(const [l,r] of [[0,.062],[.062,.94],[.94,1]]){
          panel([at(l*side,a),at(r*side,a),at(r*side,b),at(l*side,b)],l===.062?milk:c,.85+.12*side+.035*k);
        }
      }
    }
    line(at(-1,1),at(0,1));line(at(0,1),at(1,1));
  }
  function tent(x,z,j){
    const y=ground(x,z),c=swatches[j%4];
    // 海风圆顶帐，前帘分向两边。
    const arc=(i,d)=>[x+Math.cos(Math.PI*i/10)*(1.39-d*d*.097),y+Math.sin(Math.PI*i/10)*(1.52-.112*d*d),z+d];
    for(let i=0;i<10;i++){
      const a=arc(i,.99),b=arc(i+1,.99);
      panel([a,b,arc(i+1,0),arc(i,0)],i<2||i>7?c:milk,.56+.39*Math.sin(Math.PI*i/10));
      panel([arc(i,0),arc(i+1,0),arc(i+1,-.99),arc(i,-.99)],i<2||i>7?c:sand);
      panel([arc(i,-.99),arc(i+1,-.99),[x,y,z-.99],[x,y,z-.99]],c,.56);
      if(i<3||i>6){
        const mid=[x+(i<3?.18:-.18),y+1.1,z+1.013];
        panel([a,b,mid,mid],c);
      }
      rope(a,b,.029,oak);
    }
    box(x,y-.13,z,2.61,.158,2.03,c);
    box(x,y+.03,z+.45,1.77,.11,1.61,sand);oval(x-.16,y+.23,z+.16,.46,.16,.26,milk);
    hold(x,z,2.77,2.04);
  }
  for(const [j,[x,z]] of [[38,45],[51,49],[65,44],[-25,45],[-42,47],[-61,45],[91,50]].entries()){
    canopy(x,z,j);
    tent(x-3.8,z-4.8,j);tent(x+2.6,z-5.19,j+1);
    pot(x+2.97,z+2.25,.42);
  }
  for(const [j,[x,z]] of [[-12,74],[-28,74],[-53,72],[86,73],[104,70]].entries()){
    tent(x,z,j);tent(x+3.7,z-1.07,j+1);
    for(const d of [-1,1]){
      const u=x+1.79+d*1.39,w=z+2.6;chair(u,ground(u,w),w,-d,swatches[j%4]);hold(u,w,.72,.68);
    }
  }
  // 可购买的饮品车，靠海一侧开窗。
  const cart=[25.2,46.9],y=ground(...cart);
  const [x,z]=cart;
  box(x,y+.23,z,4,.96,2.04,teal);box(x,y+1.19,z,4.06,.12,2.13,sand);
  box(x,y+1.31,z-.96,4,1.26,.11,wood);
  for(const d of [-1,1]){
    box(x+d*1.93,y+1.31,z,.14,1.23,2,milk);
    for(const u of [-1,1]){
      oval(x+u*1.31,y+.38,z+d,.377,.397,.121,dark,12);
      oval(x+u*1.31,y+.38,z+d*1.089,.18,.19,.068,milk,12);
    }
    box(x,y+1.6+d*.318,z-.75,3.73,.068,.373,sand);
    for(let i=0;i<9;i++)tube(x-1.56+i*.387,y+1.668+d*.318,z-.76,.102,.274,swatches[i%4],7);
  }
  box(x,y+1.12,z+1.09,4.07,.122,.66,wood);
  box(x,y+2.53,z,4.19,.22,2.18,milk);
  for(let i=-6;i<=6;i++){
    const u=x+i*.31,c=i%2?coral:milk;
    panel([[u-.16,y+2.61,z+1],[u+.16,y+2.61,z+1],[u+.16,y+2.38,z+1.73],[u-.16,y+2.38,z+1.73]],c);
    box(u,y+2.2,z+1.73,.31,.18,.05,c);
    oval(u,y+2.203,z+1.73,.153,.092,.035,c);
  }
  for(let j=0;j<4;j++)tea(x+1.35-.26*j,y+1.242,z+1.18,j);
  for(let j=0;j<5;j++)oval(x-1.55+j*.25,y+1.388,z+1.14,.121,.172,.121,'#95b745');
  stand.push({x,z:z+.6,y:y+.1,ry:0,v:5},{x:x+1.3,z:z+2.47,y,ry:3.33,v:4});
  hold(x,z,4.26,2.66);
  for(const [a,b] of [[[30,52],[45,54]],[[45,54],[57,54]],[[57,54],[69,51]],[[-67,51],[-49,52]],[[-49,52],[-34,53]],[[-34,53],[-20,50]]]){
    const post=([u,w])=>{const h=ground(u,w);tube(u,h-.16,w,.081,3.86,oak,8);hold(u,w,.18,.18);return [u,h+3.64,w];};
    const p=post(a),q=post(b);line(p,q);line([p[0],p[1]-.42,p[2]],[q[0],q[1]-.42,q[2]],true);
  }
  // 沙滩排球网，避开越野车道。
  for(let i=0;i<2;i++){
    const h=ground(-36+i*8,76);
    tube(-36+i*8,h-.22,76,.09,3.07,coral);
    hold(-36+i*8,76,.23,.23);
  }
  const h=ground(-32,76);
  for(let i=0;i<6;i++)box(-32,h+1.5+i*.206,76,8,i===5?.082:.018,.028,i?milk:gold);
  for(let i=0;i<32;i++)box(-35.875+i*.25,h+1.51,76,.015,1.024,.022,milk);
  hold(-32,76,8,.21);
  for(let i=0;i<4;i++){
    const u=-34+i%2*3,w=73.2+(i>1?5.32:0);
    stand.push({x:u,y:ground(u,w),z:w,ry:i>1?3.14:0,v:2+i});
  }
  oval(-32,ground(-32,78)+.145,78,.153,.155,.153,gold,10);
  const props=kit.mesh(true),lights=bulbs.mesh(true);
  props.name='椰风寨 · 帐篷与椰子摊';lights.name='椰风寨 · 营灯';
  root.add(props,lights,party);
  const folk=makeFolk(T);
  folk.crowd(party,sit,'sit');folk.crowd(party,stand);
  const [cx,cz]=world(0,48);
  const change=t=>{const k=t.night||0;props.material.color.setRGB(1-.53*k,1-.63*k,1-.55*k);};
  ctx.onTod.push(change);change({night:ctx.U?.uNight?.value});
  ctx.onFrame.push(()=>{party.visible=root.visible&&Math.abs(ctx.camera.position.x-cx)+Math.abs(ctx.camera.position.z-cz)<189;});
  function blocked(s,t,r=.18){
    if(s< -70||s>111||t<36||t>81)return false;
    for(const [u,v,w,d] of blocks)if(Math.abs(s-u)<w+r&&Math.abs(t-v)<d+r)return true;
    return false;
  }
  return {cart,blocked,stats:{tris:(props.geometry.index.count+lights.geometry.index.count)/3,guests:sit.length+stand.length}};
}
