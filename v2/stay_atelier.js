// 米制、局部 +Z 为正面。把陈设批到同一顶点色缓冲，地面与织物只在楼层创建时绘制一次。
import {crafted} from './finish_carve.js?v=1012';
import {hotelTrim} from './finish_stay.js?v=1012';
import {hangPrint} from './stay_prints.js?v=1012';
import {fitout} from './arcade_kit.js?v=1012';
import {makeFolk} from './toyfolk.js?v=1012';
export const PI=Math.PI,tau=2*PI,cos=Math.cos,sin=Math.sin;
export const gold='#cf9c5b',ivory='#fff2d7',lit='#fffbdf',ink='#31252a',oak='#91583c',brass='#977149';
export const palette={
 kempinski:['#693b2a','#b98653','#f5e0be','#224b55','#c58046'],
 conrad:['#79503d','#bb8960','#fff0d8','#265c68','#6f9b9a'],
 sheraton:['#64422f','#a8734c','#f7e2c0','#873835','#908457'],
 westin:['#513829','#a77957','#f3e8d7','#595666','#9788ac'],
 panji:['#362221','#80513c','#f4e0bf','#5a4431','#819484'],
 lujianghotel:['#572e21','#a15b3d','#ffeacb','#306b64','#cf905a']
};
export function atelier(T,parent,id,w,d,H,{name='精装空间',tile='#eadaca',open=false,blank=false,detail=1}={}){
 const k=fitout(T,parent,name),{box:b,tube:t,oval:o,beam,turn,panel,sign,root}=k;
 const [dark,wood,cream,accent,pop]=palette[id],W=w/2,D=d/2,obs=[],people=[],decor=[];
 const block=(x,z,width,depth,a=0)=>obs.push([x,z,(Math.abs(width*cos(a))+Math.abs(depth*sin(a)))/2+.205,(Math.abs(depth*cos(a))+Math.abs(width*sin(a)))/2+.205]);
 function sheet(x,y,z,width,depth,N,draw,vertical=false,rot=0){
   const c=document.createElement('canvas');c.width=N;c.height=Math.max(96,Math.round(N*depth/width));
   const g=c.getContext('2d');g.scale(c.width/width,c.height/depth);g.translate(width/2,depth/2);draw(g);
   const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;
   const geo=new T.PlaneGeometry(width,depth);if(!vertical)geo.rotateX(-PI/2);
   const m=new T.Mesh(geo,new T.MeshBasicMaterial({map:tex,side:T.DoubleSide,toneMapped:false}));
   m.position.set(x,y,z);m.rotation.y=rot;m.material.userData.noToy=true;root.add(m);return m;
 }
 let floor;
 if(!blank)sheet(0,.027,0,w,d,w>28?1536:1024,g=>{
   floor=g;g.fillStyle=tile;g.fillRect(-W,-D,w,d);
   const planks=tile===wood||['#ad7755','#b48556','#bc875c'].includes(tile),sz=planks?.26:(w>26?1.48:1.04);
   for(let j=0;j<Math.ceil(d/sz);j++)for(let i=0;i<Math.ceil(w/sz);i++){
     const x=-W+i*sz,z=-D+j*sz;if(planks&&i%6)continue;
     const len=sz*(planks?6:1),u=x+(planks?(j%3-1)*.52:0);
     g.fillStyle='rgba(78,49,25,'+(.019+.055*Math.abs(sin(137*i+j*1.445)))+')';g.fillRect(u,z,len,sz);
     g.strokeStyle=planks?'#40200b44':'#77533130';g.lineWidth=.012;g.strokeRect(u,z,len,sz);
     g.fillStyle='#fff7e523';g.fillRect(u,z,len,.016);
   }
   const grad=g.createLinearGradient(0,-D,0,D);grad.addColorStop(0,'#28172051');grad.addColorStop(.4,'#5d393909');grad.addColorStop(.89,'#fff8d44f');grad.addColorStop(1,'#4d332934');g.fillStyle=grad;g.fillRect(-W,-D,w,d);
   for(let i=0;i<3;i++){g.strokeStyle=[dark,gold,dark][i];g.lineWidth=[.14,.032,.05][i];g.strokeRect(.4+i*.128-W,.4+i*.128-D,w-.8-i*.256,d-.8-i*.256)}
 });
 function shade(x,z,a,c=a,depth=.44){
   if(!floor)return;
   const g=floor;g.save();g.translate(x,z);g.scale(a,c);
   const rad=g.createRadialGradient(0,0,0,0,0,1);rad.addColorStop(0,'rgba(35,18,13,'+depth+')');rad.addColorStop(.54,'rgba(45,20,15,'+depth*.6+')');rad.addColorStop(1,'rgba(52,31,23,0)');g.fillStyle=rad;g.fillRect(-1,-1,2,2);g.restore();
 }
 function rug(x,z,a,c,col=accent,pattern=0,rot=0){
   const g=floor;if(!g)return;
   g.save();g.translate(x,z);g.rotate(-rot);g.beginPath();if(pattern===1)g.ellipse(0,0,a/2,c/2,0,0,tau);else g.rect(-a/2,-c/2,a,c);
   g.fillStyle=col;g.fill();g.clip();g.strokeStyle='#fbe6bdac';g.lineWidth=.17;g.stroke();
   g.lineWidth=.027;g.strokeStyle='#fbe6bd91';
   if(pattern===1){
    for(let i=1;i<=12;i++){g.beginPath();g.ellipse(0,0,a*i/25,c*i/25,0,0,tau);g.stroke()}
    for(let i=0;i<48;i++){g.rotate(tau/48);g.fillStyle='#ffd89f68';g.fillRect(-.022,a*.30,.044,a*.123)}
   }else if(pattern===2){
    for(let i=0;i<a*9;i++){g.fillStyle=['#f3d9ab66','#35233850','#7c412541','#fffaed82'][i%4];g.fillRect(-a/2+i*.114,-c/2,.055,c)}
   }else{
    for(let j=0;j<c*7;j++){g.beginPath();for(let i=0;i<=76;i++){const u=i/76;g.lineTo((u-.5)*a,-c/2+j*.151+.24*sin(u*8+j*.101)+.15*cos(19*u-j*.176))}g.stroke()}
    g.strokeRect(.19-a/2,.19-c/2,a-.38,c-.38);
   }
   g.restore();
 }
 const ring=(x,y,z,r,thick,h,col,parts=40,stretch=1,from=0,range=tau)=>{
   for(let i=0;i<parts;i++){
     const a=from+range*i/parts,l=a+range/parts,dx=r*(cos(l)-cos(a)),dz=r*(sin(l)-sin(a))*stretch;
     b(x+r*(cos(a)+cos(l))*.5,y,z+r*stretch*(sin(a)+sin(l))*.5,Math.hypot(dx,dz)+thick*.11,h,thick,col,-Math.atan2(dz,dx));
   }
 };
 function arch(x,z,y,r,height,col=wood,deep=.16,a=0){
   for(const n of [-1,1])b(x+n*r*cos(a),.016,z-n*r*sin(a),deep,y,deep*1.34,col,a);
   for(let j=0;j<24;j++){
     const edge=(i,m)=>[x+cos(PI*i/24)*(r+m)*cos(a),y+sin(PI*i/24)*(height+m),z-cos(PI*i/24)*(r+m)*sin(a)];
     panel([edge(j,-deep*.5),edge(j+1,-deep*.5),edge(j+1,deep*.5),edge(j,deep*.5)],col,1.06);
     beam(...edge(j,0),...edge(j+1,0),deep*.38,col,6)
   }
 }
 function glazed(x,y,z,a,h,angle=0,alpha=.095,col='#b7e4ed'){
   const mesh=new T.Mesh(new T.PlaneGeometry(a,h),new T.MeshBasicMaterial({transparent:true,opacity:alpha,color:col,side:T.DoubleSide,depthWrite:false,toneMapped:false}));
   mesh.material.userData.noToy=true;mesh.position.set(x,y+h*.5,z);mesh.rotation.y=angle;root.add(mesh);return mesh;
 }
 function wall(x,z,len,ang=0,col=cream,rebate=true,h=H){
   b(x,0,z,len,h,.14,col,ang);
   if(name==='临窗套房'&&h>3.62){
     const way=(Math.sin(ang)*x+Math.cos(ang)*z)>0?-1:1;
     for(const [a,yy,hh,c]of [[.094,.092,.219,wood],[.093,.312,.048,brass],[.114,h-.31,.126,wood],[.109,h-.432,.095,lit]])
       b(x+way*a*sin(ang),yy,z+way*a*cos(ang),len,hh,.054,c,ang);
   }
   for(const y of [.04,h-.16])b(x,y,z,len,.125,.25,dark,ang);
   if(rebate)for(let j=0;j<=Math.round(len/1.45);j++){
     const u=len*(j/Math.round(len/1.45)-.5);
     b(x+u*cos(ang),.09,z-u*sin(ang),.046,h-.18,.175,wood,ang)
   }
 }
 function windows(x,z,len,a=0,parts=8,h=H,thin=false){
   glazed(x,0,z,len,h,a,.067);
   for(let i=0;i<=parts;i++){
     const u=(i/parts-.5)*len;
     b(x+cos(a)*u,0,z-sin(a)*u,thin?.059:.091,h,.14,dark,a);
   }
   for(const y of [.05,h-.16])b(x,y,z,len,.122,.16,wood,a);
   if(!thin)b(x,h*.78,z,len,.05,.15,brass,a);
 }
 function lid(){
   panel([[-W,H,-D],[W,H,-D],[W,H,D],[-W,H,D]],'#f3e2c9',.88);
   for(let i=0;i<3;i++){
     const off=.38+i*.17,hh=H-.16+i*.046;
     for(const n of [-1,1]){
       b(0,hh,n*(D-off),w-2*off+.16,.17,.14,[wood,lit,cream][i]);
       b(n*(W-off),hh,0,.14,.17,d-2*off+.16,[wood,lit,cream][i]);
     }
   }
   for(let x=-W+1.4;x<W-1;x+=2.95)for(let z=-D+1.4;z<D-1;z+=3.15){
     t(x,H-.042,z,.113,.04,brass);t(x,H-.06,z,.087,.025,lit)
   }
 }
 if(!blank&&!open)lid();
 function lift(x,z,a=0,label='客梯'){
   const at=(u,y,p,w,h,d,c)=>b(x+u*cos(a)+p*sin(a),y,z-u*sin(a)+p*cos(a),w,h,d,c,a);
   at(0,.03,0,2.65,3.26,.27,dark);
   for(const n of [-1,1]){
     at(n*.553,.035,.151,1.088,2.74,.074,'#bb9774');
     for(let j=0;j<10;j++)at(n*(.06+j*.108),.052,.202,.102,2.71,.027,j>6?'#b8946c':j>3?'#dabb91':'#c6a483');
     at(n*1.17,.008,.19,.11,2.87,.082,gold)
   }
   at(1.223,1.17,.24,.144,.36,.021,ink);at(1.223,1.32,.254,.062,.08,.026,lit);
   sign(x+.151*sin(a),2.815,z+.151*cos(a),2.25,.354,label,dark,lit,a);
 }
 function post(x,z,r=.4,c=cream,h=H){
  shade(x,z,r+1);t(x,.04,z,r+.086,h-.04,c,24);
  for(let j=0;j<16;j++)t(x+cos(tau*j/16)*(r+.081),.25,z+sin(tau*j/16)*(r+.081),.014,h-.48,'#f2dbba',4);
  for(const y of [.045,.12,.33,h-.38,h-.21,h-.15])t(x,y,z,r+(y<.3?.17:.125),.067,y===.12?dark:gold,26);
  block(x,z,2*r+.18,2*r+.18)
 }
 function chandelier(x,z,r,y=H-.65,count=26,type=0){
   decor.push(['crystal',x,y,z,0,r,Math.min(count,32)]);
   t(x,y,z,r,.085,brass,36);ring(x,y-.03,z,r,.093,.086,lit);
   for(let i=0;i<count;i++){
     const a=i*2.399963,s=r*Math.sqrt((i+.25)/count),u=x+cos(a)*s,v=z+sin(a)*s;
     const h=type===1?.26+.78*(1-s/r):.34+.22*(1+sin(i*.91))+.14*cos(i*.39);
     t(u,y-h,v,.012,H-y+h,brass,5);
     if(type===1){
       t(u,y-h,v,r/count*2.9,h*.94,i%4?'#fff1c7':'#f0c175',6);
       o(u,y-h,v,.055,.11,.055,lit,6);
     }else{
       const q=.083+.042*(1+cos(a*5));
       o(u,y-h,v,q,q*1.14,q,i%3?'#fff6cb':'#f5c382',10);o(u-q*.38,y-h+.053,v+q*.64,q*.38,.041,q*.38,'#ffffff')
     }
   }
 }
 function bouquet(x,y,z,s=1,c=pop){
   if(s>.62)decor.push(['bloom',x,y,z,0,s]);
   turn(x,y,z,[[.16*s,0,dark],[.25*s,.22*s,pop],[.105*s,.51*s,brass],[.121*s,.58*s,gold]],18);
   for(let i=0;i<18;i++){
     const a=i*2.39996,r=.43*Math.sqrt((i+1)/18)*s,u=x+cos(a)*r,v=z+sin(a)*r,h=y+s*(1.083+.12*sin(a*4))-.47*r;
     beam(x,y+.46*s,z,u,h,v,.009*s,'#335948',4);o(u,h-.115*s,v,.112*s,.148*s,.109*s,i%3?'#37634f':'#699165',5);
     o(u,h,v,.112*s,.122*s,.11*s,i%4?c:ivory,6);o(u,h+.079*s,v,.055*s,.097*s,.059*s,ivory,5);
   }
 }
 function lamp(x,y,z,q=1){
   t(x,y,z,.164*q,.043*q,brass);t(x,y+.036*q,z,.033*q,.466*q,gold);
   turn(x,y,z,[[.223*q,.38*q,wood],[.219*q,.404*q,lit],[.168*q,.686*q,lit],[.18*q,.695*q,brass],[0,.695*q,cream]],14);
 }
 function arm(x,z,a,width=1.04,col=cream,back=dark,striped=false){
   if(width>1.39)decor.push(['sofa',x,0,z,a,width]);
   const seat=width>1.49?.78:.68;
   const slab=(u,y,v,w,h,d,c)=>b(x+u*cos(a)+v*sin(a),y,z-u*sin(a)+v*cos(a),w,h,d,c,a);
   shade(x,z,.73*width+.41,.89);slab(0,.08,0,width*.94,.215,seat*.96,back);
   slab(0,.26,0,width,.18,seat,col);
   slab(0,.43,-seat*.46,width,.5,.144,back);
   const num=Math.ceil(width/1.1);
   for(let i=0;i<num;i++){
     const u=(i-(num-1)/2)*width/num;
     slab(u,.4,.04,width/num-.074,.108,seat-.075,col);
     slab(u,.483,-seat*.32,width/num-.027,.37,.164,col)
   }
   for(const n of [-1,1]){
     slab(n*(width*.5-.07),.28,.007,.123,.376,seat,col);
     slab(n*(width*.5-.07),.65,.007,.115,.018,seat-.025,wood);
     if(!crafted&&width>1.39)slab(n*(width/2-.38),.5,-.081,.42,.369,.195,n>0?pop:accent);
   }
   if(striped)for(let j=0;j<width/.104;j++)slab(.05-width/2+j*.104,.5,-seat*.19,.023,.34,.017,pop);
   block(x,z,width-.02,seat,a)
 }
 function teaTable(x,z,r=.59,y=.51){
   decor.push(['tray',x,y+.042,z,0,r]);
   shade(x,z,r+.44);t(x,.044,z,r*.81,.068,dark,16);t(x,.098,z,r*.422,y-.103,brass);
   t(x,y-.044,z,r,.051,dark,22);t(x,y+.007,z,r-.024,.03,cream,22);
   for(const n of [-1,1])k.latte(x+n*r*.42,y+.041,z+n*.086);k.pastry(x,y+.05,z-.223);
   block(x,z,1.72*r,1.72*r)
 }
 function pot(x,z,m=1){
   shade(x,z,m*.98);k.plant(x,.032,z,m);block(x,z,.796*m,.796*m);
 }
 function wicket(x,z,width,angle,title,base=wood){
   decor.push(['front',x,1.126,z,angle,width]);
   const a=angle,slab=(u,y,v,w,h,d,c)=>b(x+u*cos(a)+v*sin(a),y,z-u*sin(a)+v*cos(a),w,h,d,c,a);
   shade(x,z,width*.8,1.21);slab(0,.04,0,width,.12,.82,dark);
   slab(0,.16,0,width-.07,.88,.74,base);
   for(let j=.09;j<width;j+=.138)slab(j-width/2,.175,.384,.048,.84,.042,gold);
   slab(0,1,0,width+.07,.039,.86,lit);slab(0,1.04,0,width+.184,.084,.95,cream);
   if(title)sign(x+.445*sin(a),.41,z+.445*cos(a),Math.min(2.32,width-.3),.42,title,dark,ivory,a);
   for(const n of [-1,1]){
    slab(n*width*.259,1.127,0,.31,.055,.18,dark);
    slab(n*width*.259,1.155,0,.045,.18,.045,brass);
    slab(n*width*.259,1.255,0,.456,.27,.049,ink);
    const q=n*width*.421;lamp(x+q*cos(a),1.122,z-q*sin(a),.83);
   }
   block(x,z,width,.92,a);
   people.push({x:x-.75*sin(a),z:z-.75*cos(a),y:.04,ry:a,v:6})
 }
 function painting(x,y,z,a,w,h,scheme=0,leaf=0,parts=1){
   b(x,y-h/2,z,w+.122,h+.15,.098,dark,a);
   b(x+sin(a)*.048,y-h/2+.05,z+cos(a)*.048,w+.037,h+.048,.074,gold,a);
   if(scheme===10)return hangPrint(T,root,id,x+.096*sin(a),y+.074,z+.096*cos(a),w,h,a,leaf,parts);
   const mesh=sheet(x+.093*sin(a),y+.074,z+.093*cos(a),w,h,512,g=>{
     if(id==='panji'){
       // 雅致的乌檀木背景、水墨竹影与双联留白。
       g.fillStyle='#f3e2bd';g.fillRect(-w/2,-h/2,w,h);
       for(let i=-4;i<5;i++){
         const base=w*(i*.113+.036*sin(i+scheme)),a=.126*sin(i+scheme);
         g.strokeStyle=i%2?'#738271':'#bca568';g.fillStyle=g.strokeStyle;g.lineWidth=w*.008;
         g.beginPath();g.moveTo(base,h*.5);g.lineTo(base+h*a,-h*.5);g.stroke();
         for(let j=0;j<6;j++){
           const l=j%2?-1:1,y=h*(.4-.173*j+.04*sin(i)),b=base+(.5*h-y)*a;
           g.beginPath();g.moveTo(b,y);g.quadraticCurveTo(b+l*h*.12,y-h*.1,b+l*h*.22,y+.033*h);g.quadraticCurveTo(b+l*h*.09,y-h*.032,b,y);g.fill()
         }
       }
       g.fillStyle='#af4930';g.fillRect(w*.33,h*.19,h*.079,h*.122);return
     }
     if(id==='lujianghotel'){
       // 港湾的老洋楼和风帆，窄框版用于窗下小景。
       g.fillStyle='#f5e2b8';g.fillRect(-w/2,-h/2,w,h);
       g.fillStyle='#d7935b';g.beginPath();g.arc(w*.3,-h*.19,h*.16,0,tau);g.fill();
       g.fillStyle='#316459';g.beginPath();g.moveTo(-w/2,.19*h);for(let j=0;j<=50;j++)g.lineTo(w*(j/50-.5),(.032-.12*cos(j*.177)+.038*sin(j*1.78))*h);g.lineTo(w/2,.25*h);g.fill();
       for(let j=0;j<17;j++){
         const l=w*(j/22-.52),a=h*(.05+.31*Math.pow(sin(j*2.43),4));
         g.fillStyle=j%3?'#c4885b':'#f8dba0';g.fillRect(l,h*.216-a,.052*w,a);g.fillStyle='#863e29';
         g.beginPath();g.moveTo(l-.007*w,h*.216-a);g.lineTo(l+.026*w,h*.142-a);g.lineTo(l+.055*w,h*.216-a);g.fill();
         for(let y=.235*h-a;y<h*.2;y+=h*.073)g.fillRect(l+w*.012,y,.009*w,.047*h)
       }
       g.fillStyle='#519790';g.fillRect(-w/2,h*.21,w,h*.33);
       g.fillStyle=ivory;for(let i=0;i<37;i++)g.fillRect(w*(.4*cos(i*6.98)),h*(.36+sin(i)*.103),w*.067,.011*h);
       for(let n=0;n<2;n++){const u=w*(.14+n*.132);g.beginPath();g.moveTo(u,.31*h);g.lineTo(u+.079*w,-h*.073);g.lineTo(u+.079*w,h*.31);g.fill()}return
     }
     if(id==='sheraton'||id==='westin'){
       const rose=id==='sheraton';
       g.fillStyle=rose?'#bda075':'#e6dfcd';g.fillRect(-w/2,-h/2,w,h);
       for(let j=0;j<24;j++){
         g.save();g.translate(w*.39*cos(j*2.61),h*.458*sin(j*1.39));g.rotate(j*1.96);
         g.fillStyle=(rose?['#824838','#b07648','#ecc788','#e8c689']:['#9f8ea9','#c4b7bf','#887574','#c8ad83'])[j%4];
         g.beginPath();g.ellipse(0,0,h*(.09+.22*Math.abs(cos(j))),h*(rose?.097:.035),0,0,tau);g.fill();
         g.strokeStyle='#ffe8be';g.lineWidth=.013;g.stroke();g.restore()
       }
       return
     }
     const grad=g.createLinearGradient(0,-h*.5,0,h*.5);
     grad.addColorStop(0,['#c8d9d6','#ffcf97','#ede5cf','#b4bdbf'][scheme%4]);grad.addColorStop(.48,'#fff0d7');grad.addColorStop(1,'#9ab1ad');g.fillStyle=grad;g.fillRect(-w/2,-h/2,w,h);
     g.fillStyle='#db9147';g.beginPath();g.arc(w*.238,-h*.23,h*.115,0,tau);g.fill();
     for(let j=0;j<5;j++){
       g.fillStyle=['#cda873','#94aeaf','#819884','#677679','#314555'][j];g.beginPath();g.moveTo(-w/2,h/2);
       for(let i=0;i<=130;i++){let u=i/130;g.lineTo((u-.5)*w,h*(-.069+j*.098+.097*cos(9*u-j)+.048*sin(24*u+j*4.5)+.012*sin(120*u)))}g.lineTo(w/2,h/2);g.fill();
     }
     g.fillStyle='#fff1cd';for(let i=0;i<30;i++)g.fillRect(w*(.16+.28*sin(i*3.624)),h*(.26+.147*cos(i*.86)),.12,.012);
   },true,a);return mesh;
 }
 function end(){
   hotelTrim(root,id,decor);
   k.flush();if(people.length){makeFolk(T).crowd(root,people);for(const q of people)block(q.x,q.z,.52,.52)}
   root.updateMatrixWorld(true);
   return {room:root,obstacles:obs,tick:()=>{}}
 }
 return {decor,T,k,root,b,t,o,turn,panel,beam,sign,wall,windows,lift,lamp,arm,teaTable,pot,post,bouquet,chandelier,glazed,ring,arch,wicket,painting,sheet,rug,shade,block,people,dark,wood,cream,accent,pop,W,D,H,end};
}
