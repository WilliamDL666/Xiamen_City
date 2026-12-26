// 椰风寨海景咖啡。+z 朝海。平台和咖啡屋沿同一条标高，避免坐下起身时陷入地板。
import {crafted} from './finish_carve.js?v=1012';
import {tideCoffee} from './finish_fair.js?v=1012';
import {kitchen} from './retail_food.js?v=1012';

export function makeIslandCafe(T){
  const root=new T.Group(), blocks=[];
  root.name='椰风寨 · 潮汐咖啡';
  const kit=kitchen(T),{box,tube,oval,turn,latte,pastry,tea,machine}=kit;
  const ink='#23434a',blue='#15696d',aqua='#64b9ac',brass='#e3a255',wood='#9d5332',walnut='#63382d',cream='#fae6be',milk='#fff8df';
  const block=(x,z,w,d)=>blocks.push([x-w*.5,x+w*.5,z-d*.5,z+d*.5]);
  function pot(x,y,z,s=1){
    turn(x,y,z,[[.14*s,0,ink],[.21*s,s*.33,cream],[.23*s,s*.36,aqua],[.23*s,s*.403,blue],[0,.403*s,walnut]]);
    for(let i=0;i<13;i++)oval(x+s*.17*Math.cos(i*2.4),y+s*(.5+i%4*.062),z+s*.165*Math.sin(i*2.4),.111*s,(.18+.044*(i%3))*s,.102*s,['#53924e','#88af53','#3c7658'][i%3]);
  }
  // 手绘帆船、海鸟和沙洲， menu 三栏分别展示出品。
  function art(title,x,y,z,w,h){
    const canvas=document.createElement('canvas'),g=canvas.getContext('2d');
    canvas.width=1536;canvas.height=384;
    const rect=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h)};
    const poly=(c,...points)=>{g.fillStyle=c;g.beginPath();for(const [px,py]of points)g.lineTo(px,py);g.fill()};
    const circle=(x,y,r,c)=>{g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fill()};
    function text(s,x,y,f,c){g.fillStyle=c;g.font=f+'px Microsoft YaHei,sans-serif';g.textAlign='center';g.fillText(s,x,y)}
    rect(0,0,1536,384,ink);rect(12,12,1512,360,brass);rect(17,17,1502,350,title?blue:walnut);
    if(title){
      circle(234,151,95,'#ffac45');
      for(let j=0;j<5;j++){
        g.lineWidth=11;g.strokeStyle=j%2?cream:aqua;g.beginPath();
        for(let i=0;i<370;i++)g.lineTo(47+i,219+j*21+Math.sin(i*.046+j*.26)*12);
        g.stroke();
      }
      poly(milk,[211,64],[202,195],[112,195]);poly(cream,[227,93],[224,196],[303,196]);
      text('潮 汐 咖 啡',901,194,148,milk);text('椰 风 寨     •     T I D E   C O F F E E',901,293,48,cream);
    }else{
      for(const [i,n] of ['椰香拿铁','海盐可颂','鲜果挞'].entries()){
        const v=270+500*i;
        circle(v,148,95,'#ebcb9d');
        if(i===0){circle(v+51,136,47,milk);circle(v+58,136,29,walnut);circle(v-14,138,75,milk);circle(v-14,138,62,wood);for(let j=0;j<5;j++)circle(v-14,105+j*15,12+j*2,milk)}
        if(i===1)for(let j=-2;j<=2;j++){circle(v+j*38,111+j*j*14,36-3*Math.abs(j),wood);circle(v+j*38,101+j*j*14,31-3*Math.abs(j),'#efac58')}
        if(i===2){circle(v,144,82,brass);circle(v,144,68,milk);for(let j=0;j<6;j++)circle(v+43*Math.cos(j*1.047),144+43*Math.sin(j*1.047),21,j%2?'#a22e54':'#ed4b27')}
        text(n,v,323,64,cream);
      }
    }
    const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
    const m=new T.MeshBasicMaterial({map,toneMapped:false});m.userData.noToy=true;
    const pane=new T.Mesh(new T.PlaneGeometry(w,h),m);pane.position.set(x,y,z);root.add(pane);
  }
  // 架空柚木甲板、白墙、竖格窗和海水蓝折板屋面。
  box(0,-.18,2.75,12,.25,12.5,walnut);
  for(let i=0;i<50;i++)box(0,.07,-3.375+i*.25,11.99,.05,.243,['#d8945b','#d99c66','#d7a26c','#e0aa72'][i%4]);
  box(0,.12,-3.38,12,3.32,.24,cream);
  box(0,.12,-3.235,11.8,1.21,.07,blue);
  block(0,-3.38,12,.24);
  for(const s of [-1,1]){
    box(s*5.89,.12,-.01,.22,1.12,6.97,cream);block(s*5.89,0,.22,7);
    box(s*5.89,1.24,-.01,.28,.094,6.97,wood);
    for(let i=-3;i<=3;i++)box(s*5.89,1.334,i,.12,2.2,.12,blue);
    box(s*4.825,.12,3.36,2.27,2.95,.25,blue);block(s*4.825,3.36,2.27,.25);
    for(let j=0;j<12;j++)box(s*(3.79+j*.178),.13,3.507,.057,2.92,.045,aqua);
    for(const x of [3.48,5.84]){
      box(s*x,.12,3.35,.22,3.39,.3,milk);
      block(s*x,3.35,.22,.3);
      box(s*x,.12,3.35,.33,.37,.37,ink);
      box(s*x,2.85,3.35,.33,.35,.37,brass);
    }
    pot(s*4.23,.12,3.975,1.66);block(s*4.23,3.975,.68,.68);
    pot(s*2.98,.12,1.35,1.13);block(s*2.98,1.35,.6,.6);
    box(s*4.97,.12,-1.19,1.47,.45,2.57,wood);block(s*4.97,-1.19,1.47,2.57);
    for(let i=0;i<2;i++)box(s*4.97,.57,-1.8+1.21*i,1.39,.124,1.18,cream);
    box(s*5.53,.694,-1.19,.22,.56,2.57,aqua);
  }
  for(let i=0;i<17;i++){
    const z=(i-8)*.47,h=3.32+.122*Math.min(i,16-i);
    box(0,h,z,12.73,.16,.54,i%2?'#336567':'#356e71');
    box(0,h+.144,z,12.81,.068,.07,aqua);
    for(const s of [-1,1])box(s*6.31,h-.035,z,.17,.172,.51,milk);
  }
  box(0,3.013,3.39,12.22,.46,.45,walnut);
  box(0,3.32,3.68,12.82,.104,.47,cream);
  box(0,3.002,3.609,12.2,.038,.04,brass);
  box(0,3.054,3.95,5.42,1.38,.186,walnut);art(true,0,3.749,4.059,5.32,1.33);
  // 门楣两侧垂下一层三角梅，正中保留招牌。
  for(const s of [-1,1])for(let i=0;i<48;i++){
    const x=s*(3.01+(i%16)*.208),z=3.83+.053*Math.cos(i*3.2),y=3.335-.126*(i%3)-.165*Math.sin(i*.526);
    oval(x,y,z,.188,.135,.122,i%2?'#488e44':'#5d9f56');
    if(i%3!==1)oval(x,y-.062,z+.086,.09,.073,.076,i%4?'#e94782':'#f589a9');
  }
  // 吧台、灯箱、分层甜品架和墙面罐装咖啡豆。
  box(0,.12,1.21,5.14,.94,.94,blue);
  for(let i=-18;i<=18;i++)box(i*.136,.14,1.706,.043,.89,.052,aqua);
  box(0,1.03,1.21,5.34,.106,1.08,cream);block(0,1.21,5.34,1.08);
  box(0,.938,1.705,5.08,.043,.068,brass);
  box(0,.12,-2.76,8.08,1,.908,wood);block(0,-2.76,8.08,.908);
  box(0,1.12,-2.76,8.21,.064,1,cream);
  art(false,0,2.25,-3.17,4.518,1.13);
  for(const s of [-1,1]){
    machine(2.78*s,1.184,-2.65);
    for(let j=0;j<2;j++){
      box(s*3.61,1.908+j*.487,-3.01,2.29,.061,.45,wood);
      for(let i=0;i<8;i++){
        const x=s*(2.693+i*.26),y=1.969+j*.487;
        tube(x,y,-2.994,.089,.236,i%2?ink:walnut);
        tube(x,y+.229,-2.994,.093,.036,brass);
        box(x,y+.056,-2.904,.09,.115,.009,cream);
      }
    }
  }
  for(let i=0;i<7;i++){
    const x=(i-3)*.692;
    tube(x,2.572,1.73,.012,.719,walnut,5);
    turn(x,2.359,1.73,[[.19,0,brass],[.177,.034,cream],[.043,.191,brass],[.035,.221,walnut]],14);
    oval(x,2.352,1.73,.076,.082,.076,'#ffedbd');
  }
  const appliances=kitchen(T);
  appliances.machine(-1.95,1.136,-1.236);appliances.machine(-1.29,1.136,-1.236);
  const bar=appliances.mesh();bar.rotation.y=Math.PI;root.add(bar);
  for(let j=0;j<3;j++){
    const y=1.136+j*.247;
    box(-1.613,y,1.25,1.61,.022,.74,walnut);
    if(!crafted)for(let i=0;i<4;i++)pastry(-2.202+.393*i,y+.022,1.36,(i+j)%2===0);
  }
  for(const s of [-1,1])for(const z of [.9,1.598])box(-1.612+s*.781,1.136,z,.035,.761,.035,brass);
  box(-1.61,1.887,1.25,1.61,.038,.74,cream);
  if(!crafted){latte(-.415,1.136,1.29);latte(-.16,1.136,1.29);
  for(let i=0;i<3;i++)tea(.149+.192*i,1.136,1.41,i);}
  // 海边木平台，条纹伞、小圆桌、藤椅。伞座留在圆桌内。
  for(const s of [-1,1]){
    const x=s*3.969,z=6.231;
    tube(x,.12,z,.39,.087,ink);tube(x,.204,z,.056,2.49,wood);
    turn(x,.857,z,[[.711,0,walnut],[.711,.052,brass],[.673,.063,milk],[.054,.063,cream]],28);
    block(x,z,1.36,1.36);
    if(!crafted){latte(x-.32,.92,z+.16);pastry(x+.332,.92,z,true);}
    for(let i=0;i<2;i++){
      const v=z+(i?.995:-.995);
      for(const a of [-1,1])for(const b of [-1,1])box(x+a*.263,.12,v+.244*b,.043,.48,.046,walnut);
      box(x,.6,v,.63,.112,.545,cream);box(x,.63,v+(i?.263:-.263),.621,.594,.077,wood);
      for(let j=-3;j<=3;j++)box(x+j*.083,.74,v+(i?.224:-.224),.034,.459,.056,brass);
      block(x,v,.67,.59);
    }
    // 伞面使用有实体折边的扇骨，伞尖与桌芯在同一根轴上。
    turn(x,2.332,z,[[1.75,.12,blue],[1.78,.218,aqua],[.797,.667,blue],[.059,.848,aqua],[0,.86,cream]],16);
    for(let j=0;j<16;j++){
      const a=j*Math.PI/8,dx=Math.cos(a),dz=Math.sin(a),r=1.744;
      box(x+r*dx,2.414,z+r*dz,.67,.158,.071,j%2?cream:blue,Math.PI*.5-a);
      for(let m=0;m<9;m++){
        const t=.103+m*.183;
        box(x+t*dx,3.194-.388*t,z+t*dz,.201,.032,.053,cream,-a);
      }
    }
    tube(x,3.179,z,.06,.136,brass);
    for(let i=0;i<10;i++)box(s*5.888,.12,3.73+i*.573,.086,.876,.082,wood);
    box(s*5.888,.991,6.249,.109,.073,5.521,cream);block(s*5.888,6.242,.145,5.511);
    pot(s*5.461,.12,8.541,1.312);block(s*5.461,8.541,.581,.58);
  }
  // 两个面向海面的座位，留出靠背和中间扶手。
  const seats=[];
  for(const s of [-1,1]){
    const x=.64*s;
    for(const side of [-1,1]){
      box(x+.439*side,.12,7.24,.07,.412,.54,walnut);
      box(x+.493*side,.47,7.24,.068,.27,.63,wood);
    }
    box(x,.446,7.24,1.048,.085,.626,wood);
    box(x,.531,7.24,.935,.059,.562,cream);
    for(let j=0;j<5;j++)box(x,.574+.102*j,6.928,1.061,.081,.061,wood);
    seats.push([x,.59,7.24]);
    block(x,7.24,1.106,.65);
  }
  root.userData.blocks=blocks;root.userData.seats=seats;
  tideCoffee(root);
  root.add(kit.mesh());
  return root;
}
