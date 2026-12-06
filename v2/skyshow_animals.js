// 原创动物轮廓：白色躯干、绿色活动肢体、蓝色眼睛及内线，采样后生成有纵深的无人机编队。
const W = '#ffffff', G = '#00ff00', B = '#0000ff';
function pen(g, color = W, width = 3) {g.strokeStyle = color; g.lineWidth = width; g.lineCap = g.lineJoin = 'round';}
function path(g, points, color = W, close = false, width = 3) {pen(g, color, width); g.beginPath(); points.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y)); if(close)g.closePath();g.stroke();}
function oval(g,x,y,rx,ry,color=W) {pen(g,color);g.beginPath();g.ellipse(x,y,rx,ry,0,0,Math.PI*2);g.stroke();}
function dot(g,x,y,r=3) {g.fillStyle=B;g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fill();}
function def(name,w,h,size,anim,draw,depth=10) {return {name,w,h,size,anim,grid:true,animal:true,depth,draw(g){g.save();g.scale(w/400,h/280);draw(g);g.restore();}};}
export const ANIMAL_SHAPES = {
  dolphin: def('中华白海豚',420,280,350,'dolphin',g=>{
    pen(g);g.beginPath();g.moveTo(62,178);g.bezierCurveTo(93,138,119,77,191,77);g.bezierCurveTo(255,70,285,98,312,116);g.lineTo(364,122);g.quadraticCurveTo(372,128,355,134);g.lineTo(320,141);g.bezierCurveTo(265,182,200,191,139,172);g.quadraticCurveTo(91,161,62,178);g.stroke();
    path(g,[[184,79],[196,36],[218,81]]);path(g,[[190,166],[205,204],[234,178]],G);
    path(g,[[65,177],[25,155],[39,184],[25,217],[75,189]],G);dot(g,307,120);path(g,[[324,143],[301,148],[286,145]],B,false,2);
    path(g,[[85,235],[117,226],[150,235],[184,228]],B,false,2);
  },18),
  heron: def('鹭鸟展翅',420,280,350,'heron',g=>{
    // 双翼羽尖分明，肩部保留连接；长颈、细喙和后拖双腿可辨。
    path(g,[[188,147],[152,101],[106,56],[62,35],[18,46],[65,72],[28,68],[84,101],[49,93],[112,131],[91,126],[170,161]],G);
    path(g,[[211,147],[248,101],[294,56],[338,35],[382,46],[335,72],[372,68],[316,101],[351,93],[288,131],[309,126],[229,161]],G);
    oval(g,200,163,24,36);path(g,[[192,133],[196,104],[220,100],[224,83],[215,68],[228,55],[247,58],[263,67],[236,70],[236,89],[223,114],[214,137]]);dot(g,237,61,2.5);
    path(g,[[185,192],[174,219],[160,239],[170,239],[192,208]]);path(g,[[205,198],[221,226],[235,239],[245,239]]);
    path(g,[[183,177],[170,199],[185,191],[199,207],[213,191],[229,199],[216,177]]);
  },14),
  turtle: def('海龟',360,300,270,'turtle',g=>{
    oval(g,198,143,87,84);oval(g,198,143,71,69,B);oval(g,202,38,24,20);dot(g,191,33);dot(g,211,33);
    path(g,[[130,91],[85,48],[50,47],[62,77],[114,122]],G);path(g,[[264,91],[310,48],[347,47],[333,78],[281,122]],G);
    path(g,[[132,193],[98,233],[108,249],[154,217]],G);path(g,[[265,193],[297,233],[287,249],[243,217]],G);path(g,[[188,226],[198,250],[208,226]]);
    path(g,[[198,83],[167,110],[167,153],[198,177],[230,153],[230,110],[198,83]],B,true);
    for(const p of [[[167,110],[133,103]],[[167,153],[129,168]],[[198,177],[198,209]],[[230,153],[268,168]],[[230,110],[265,103]]])path(g,p,B);
  },24),
  cat: def('猫咪',340,340,235,'cat',g=>{
    pen(g);g.beginPath();g.moveTo(122,100);g.lineTo(116,29);g.lineTo(161,60);g.quadraticCurveTo(192,48,224,61);g.lineTo(271,30);g.lineTo(264,104);g.quadraticCurveTo(268,148,228,155);g.bezierCurveTo(271,175,268,213,257,242);g.lineTo(137,242);g.quadraticCurveTo(123,185,163,156);g.quadraticCurveTo(117,150,122,100);g.stroke();
    path(g,[[143,241],[142,212],[169,219],[169,241]],B);path(g,[[226,241],[226,212],[251,219]],B);
    pen(g,G,5);g.beginPath();g.moveTo(258,233);g.bezierCurveTo(342,249,367,187,335,163);g.quadraticCurveTo(320,154,312,170);g.stroke();
    path(g,[[128,67],[140,54],[154,72]],B);path(g,[[232,72],[250,54],[258,69]],B);oval(g,158,106,11,8,B);oval(g,229,106,11,8,B);
    path(g,[[186,123],[194,131],[202,123],[186,123]],B);path(g,[[194,131],[184,140],[175,135]],B);path(g,[[194,131],[204,140],[213,135]],B);
    for(const s of [-1,1])for(const k of [-1,0,1])path(g,[[194+s*52,130+k*7],[194+s*91,130+k*14]],B,false,2);
    path(g,[[175,171],[194,190],[213,171]],B);
  },13),
  butterfly: def('蝴蝶',400,300,280,'butterfly',g=>{
    for(const s of [-1,1]){g.save();g.translate(200,0);g.scale(s,1);pen(g,G);g.beginPath();g.moveTo(9,131);g.bezierCurveTo(60,50,148,15,170,46);g.bezierCurveTo(194,82,143,145,81,154);g.bezierCurveTo(164,157,154,236,101,242);g.quadraticCurveTo(58,249,10,164);g.stroke();
      oval(g,106,90,27,21,B);oval(g,94,194,23,19,B);path(g,[[15,137],[74,105],[141,66]],G,false,2);path(g,[[15,155],[69,187],[114,224]],G,false,2);g.restore();}
    oval(g,200,143,9,54);oval(g,200,82,11,12);path(g,[[195,75],[181,52],[170,47]]);path(g,[[205,75],[219,52],[230,47]]);
  },16),
  whale: def('鲸鱼',440,260,360,'whale',g=>{
    pen(g);g.beginPath();g.moveTo(81,136);g.bezierCurveTo(119,66,267,58,326,107);g.bezierCurveTo(360,139,338,183,291,192);g.bezierCurveTo(223,212,132,191,81,160);g.stroke();
    path(g,[[85,136],[48,94],[15,88],[37,127],[48,147],[23,173],[18,198],[65,184],[88,159]],G);
    path(g,[[207,178],[227,223],[251,229],[246,184]],G);path(g,[[163,82],[185,59],[204,76]]);dot(g,312,134,4);
    pen(g,B,2);g.beginPath();g.moveTo(326,157);g.quadraticCurveTo(285,189,229,177);g.stroke();
    for(let i=0;i<3;i++)path(g,[[272+i*13,157],[269+i*13,182]],B,false,2);
    path(g,[[276,85],[274,47],[255,28]],B);path(g,[[275,52],[292,27]],B);path(g,[[274,59],[246,47]],B);
  },22),
};

// 输入和输出均为图案局部米坐标；活动肢体用同一相位保持轮廓完整，不逐点随机抖散。
export function animalPose(anim,x,y,z,kind,t,hw,hh,out) {
  let X=x,Y=y,Z=z; const f=Math.sin(t*2.1);
  if(anim==='dolphin'){const a=Math.sin(t*.75)*.16,c=Math.cos(a),s=Math.sin(a);X=x*c-y*s+Math.sin(t*.75)*12;Y=x*s+y*c+Math.sin(t*1.5)*15;if(kind===1){Y+=Math.sin(t*3.5+x*.025)*8;Z+=Math.sin(t*3.5)*8;}}
  else if(anim==='heron'){if(kind===1){const a=Math.sin(t*2.7)*.52,root=Math.sign(x)*hw*.06,dx=x-root;X=root+dx*Math.cos(a);Y+=Math.sin(a)*Math.abs(dx)*.32;Z+=dx*Math.sin(a)*.45;}Y+=Math.sin(t*1.35)*4;}
  else if(anim==='turtle'){if(kind===1){X+=Math.sign(x)*Math.sin(t*2+y*.02)*7;Z+=Math.sin(t*2+y*.02)*14;}Y+=Math.sin(t*.65)*7;Z+=Math.cos(t*.65)*8;}
  else if(anim==='cat'){if(kind===1){Y+=Math.sin(t*2.2+x*.02)*8;Z+=Math.sin(t*2.2)*9;}else{Y*=1+Math.sin(t*1.6)*.008;}}
  else if(anim==='butterfly'){const a=.52+.45*Math.sin(t*3);X=x*Math.cos(a);Z+=Math.abs(x)*Math.sin(a)*.48;Y+=Math.sin(t*1.5)*8;}
  else if(anim==='whale'){X+=Math.sin(t*.4)*13;Y+=Math.sin(t*.8)*7;if(kind===1){Y+=Math.sin(t*2.4+x*.025)*8;Z+=Math.cos(t*2.4+x*.025)*10;}}
  out[0]=X;out[1]=Y;out[2]=Z;
}
