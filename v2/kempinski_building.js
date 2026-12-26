// 厦门源昌凯宾斯基。保留湖滨中路原址与朝向，裙楼正面朝本地 +z。
// 公开资料 https://www.kempinski.com/cn/hotel-xiamen/overview/hotel-information/our-hotel
import {luggage} from './kempinski_decor.js?v=1012';
import {fitout} from './arcade_kit.js?v=1012';

const tau=Math.PI*2, bone='#f9e5bb',stone='#d3ac7b',gold='#c38a3c',blue='#17364b',glass='#527d90',dark='#523121';
export function hotelShell(T,root){
  const tower=fitout(T,root,'源昌 · 弧面幕墙'),pod=fitout(T,root,'石材基座'),windows=fitout(T,root,'帆影灯光'),
    detail=fitout(T,root,'湖滨落客庭院'),lights=fitout(T,root,'酒店门廊灯');
  const {box:b}=pod;
  // 随高度改变中心、弧面弦长和进深。窗格分组变化，分离出夜间亮窗。
  function vertex(i,h,f=1){
    const t=(h-29)/169,a=tau*i/48,r=Math.sin(a),v=Math.cos(a);
    return [5*t*t+r*(28.9-7.3*t*t)*f,h,1+v*(20-5.1*t*t)*f];
  }
  const hues=['#286189','#216491','#518fb1','#357da2','#32799b','#74a7c3','#4e91b7'];
  for(let i=0;i<48;i++){
    const p=(u,h,f)=>vertex(i+u,h,f);
    for(let j=0;j<40;j++){
      const y=29+j*4,h=y+4;
      const shade=Math.sin(i*.79+.3)*.14+.88;
      const col=hues[(i*17+Math.floor(j/5)+(i%4?0:3))%7];
      tower.panel([p(0,y),p(1,y),p(1,h),p(0,h)],col,shade*(.75+j*.01));
      tower.panel([p(0,y,1.002),p(1,y,1.002),p(1,y+.11,1.002),p(0,y+.11,1.002)],'#b1d4df');
      tower.panel([p(0,y,1.003),p(i%5?.025:.085,y,1.003),p(i%5?.025:.085,h,1.003),p(0,h,1.003)],i%5?'#88b6ce':'#c9e4ef');
      if(Math.sin(i*31.4+j*13.17+i*j)>0.42)windows.panel([p(.09,y+.43,1.003),p(.95,y+.43,1.003),p(.95,h-.65,1.003),p(.09,h-.65,1.003)],j%3?'#ffd990':'#fff2cc');
    }
    const h0=193.8+3.14*Math.sin(i*tau/48),h1=193.8+3.14*Math.sin((i+1)*tau/48);
    tower.panel([p(0,189),p(1,189),p(1,h1),p(0,h0)],'#236085');
    tower.panel([p(0,h0),p(1,h1),p(1,h1+.58),p(0,h0+.58)],bone);
    tower.panel([p(0,h0),p(1,h1),[5,192,1],[5,192,1]],blue);
    if(i%4===0)windows.panel([p(0,29,1.005),p(.04,29,1.005),p(.04,189,1.005),p(0,189,1.005)],'#fff2b8');
  }
  tower.tube(6.3,190,2.6,9.64,6.83,glass,32);
  for(const y of [194.65,196.91])tower.tube(6.3,y,2.6,9.9,.34,bone,32);
  tower.tube(6.3,197.19,2.6,9.43,.81,blue,32);
  for(const s of [-1,1]){
    b(s*41.1,0,0,42.8,30,60,stone);
    b(s*19.64,0,29.94,.84,29,.84,bone);
    for(let j=0;j<10;j++){
      const x=s*(22.11+j*4.15);
      b(x,0,30.05,3.15,26.87,.23,'#af8259');
      for(let f=0;f<5;f++){
        const y=1.37+f*5.4;
        b(x,y,30.19,2.71,3.74,.21,blue);
        b(x,y+.1,30.31,2.45,3.5,.07,(j+f)%4?glass:'#97b8c1');
        b(x,y,30.39,.062,3.7,.18,bone);
        b(x,y+2.62,30.39,2.73,.085,.18,bone);
        b(x,y-.1,30.4,2.96,.19,.41,bone);
      }
    }
    for(let j=0;j<=9;j++){
      const z=-26.5+5.9*j;
      b(s*62.6,2,z,.11,25,3.72,blue);
      b(s*62.68,2.1,z,.13,24.76,3.39,glass);
      for(let n=1;n<6;n++)b(s*62.78,5.1*n,z,.16,.51,4,stone);
    }
  }
  // 二楼向内扩十米，给明档和备餐间让出净空。
  b(0,0,-12.55,40,8,34.9,stone);
  b(0,8,-17.55,40,6,24.9,stone);
  b(0,14,-12.55,40,16,34.9,stone);
  for(let i=0;i<22;i++)b(-58.8+i*5.6,2,-30.1,3.3,25,.2,glass);
  for(const y of [6,11,16,21,26,28.4]){
    b(0,y,-30.19,125.6,.39,.46,bone);
    if(y>12&&y<24)b(0,y,30.69,125.6,.5,.5,bone);
  }
  b(0,29,0,126.1,1.1,61.44,bone);
  b(0,29.8,0,126.8,.32,61.7,gold);
  b(0,14.4,30.08,39.8,9.53,.22,glass);
  for(let j=-7;j<=7;j++)b(j*2.51,14.5,30.54,1.78,9.34,.6,j%2?stone:bone);
  for(const x of [-19,-16,-13,-10,-7,-4,4,7,10,13,16,19]){
    b(x,0,30.08,.15,29,.24,blue);
    b(x,14.5,30.96,.18,9,.33,gold);
  }
  for(const y of [7.8,14,23.6,29])b(0,y,30.42,39.8,.42,.59,bone);
  // 虹吸雨棚、两列包铜石柱、前庭地灯和通透门洞
  b(0,5.13,34.46,23,.35,9.22,dark);
  b(0,5.49,34.46,23.47,.24,9.51,gold);
  b(0,5.7,34.46,23,.2,9.17,bone);
  b(0,5.25,39.065,17.21,1.64,.29,blue);
  pod.sign(0,5.286,39.23,17.09,1.56,'厦门源昌凯宾斯基大酒店',blue,'#ffe5aa',0,'KEMPINSKI   HOTEL   XIAMEN');
  b(0,0,29.98,7.84,.042,1.06,stone);
  b(0,4.04,30.4,7.84,1.17,.91,blue);pod.sign(0,4.087,30.864,7.56,1.029,'欢迎光临   ·   大堂',blue,bone,0,'LOBBY      /      RECEPTION');
  for(const s of [-1,1]){
    for(const z of [31.21,37.83]){
      const x=s*10.13;
      pod.tube(x,0,z,.64,.43,dark,14);pod.tube(x,.43,z,.482,4.53,bone,14);
      for(const y of [.48,4.71,4.87])pod.tube(x,y,z,.582,.12,gold,14);
      pod.tube(x,4.98,z,.729,.15,stone,14);
    }
    b(s*3.61,0,30.35,.36,4.12,.98,gold);
    for(const x of [7.38,14,19,27]){
      detail.plant(x*s,.08,32.08,1.93);
      detail.tube(x*s,.025,32.08,.991,.091,dark);
    }
    for(const z of [31.9,36.63]){
      const x=s*3.66;
      detail.tube(x,0,z,.22,.104,gold);detail.tube(x,.08,z,.079,.91,blue);
      detail.oval(x,1,z,.148,.147,.148,gold,10);
    }
    detail.beam(3.66*s,.849,31.9,3.66*s,.545,34.25,.049,'#96283b');
    detail.beam(3.66*s,.545,34.25,3.66*s,.849,36.63,.049,'#96283b');
  }
  for(let i=-9;i<=9;i++){
    detail.box(i*1.11,5.047,34.55,.12,.1,8.74,gold);
    for(let j=0;j<6;j++)lights.tube(i*1.11,4.99,31.44+j*1.31,.083,.093,'#ffeba2',7);
  }
  // 行李寄存和迎宾台设在红毯两侧，留出正中走道。
  luggage(detail,-6.22,35.32);luggage(detail,-7.98,35.43,'#904339');
  detail.box(6.74,.04,35.43,2.07,1.11,.77,dark);
  detail.box(6.74,1.15,35.43,2.23,.094,.88,bone);
  detail.box(6.74,.18,35.819,1.93,.84,.031,gold);
  detail.sign(6.74,.35,35.847,1.72,.53,'礼宾服务',blue,bone,0,'CONCIERGE');
  for(let i=0;i<3;i++)detail.box(6.26,1.249+i*.05,35.39,.479,.047,.32,i%2?blue:gold);
  detail.tube(7.35,1.26,35.27,.17,.26,blue);
  for(let i=0;i<7;i++){
    const x=7.35+.21*Math.sin(2*i),z=35.27+.19*Math.cos(2*i);
    detail.beam(7.35,1.42,35.27,x,1.86+.06*(i%3),z,.014,'#4f6345');
    detail.oval(x,1.86+.06*(i%3),z,.112,.116,.11,i%2?'#e5704f':'#fff1da');
  }
  detail.box(0,.014,35,5.92,.049,10.34,'#99383b');
  for(const x of [-2.81,2.81])detail.box(x,.065,35,.067,.006,10.34,'#ffc265');
  // 没有显示室内时保留临街玻璃幕墙，避免从街上望到空的裙房内部。
  const screen=[[.14,7.6],[8.06,13.941],[24.02,28.95]].map(([base,h],i)=>{
    const facade=fitout(T,root,'临街窗 · '+i);
    for(let j=-6;j<=6;j++){
      const x=j*2.995,y=base+.085;
      facade.box(x,base,30.007,3,h-base,.075,blue);
      facade.box(x,y,30.05,2.924,h-y-.054,.042,(j+i)%3?glass:'#6593a8');
      facade.box(x,y+.14,30.08,2.846,.076,.041,'#8cb4c3');
      facade.box(x,h-1.062,30.085,2.89,.059,.036,blue);
    }
    return facade.flush();
  });
  tower.flush();pod.flush();lights.flush();detail.flush();windows.flush();
  return {screen,tower:tower.root,pod:pod.root,lights:lights.root,detail:detail.root,windows:windows.root};
}
