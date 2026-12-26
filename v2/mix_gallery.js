// 参照实景 04—08。沿两座商岛用同一条弧线放样墙体、玻璃、层板、压边和碰撞。
// 首层和二层路易威登相连的立面在扶梯侧，入口朝向服务台。
import {fitout} from './arcade_kit.js?v=1012';
import {cards,glazing} from './atrium_finish.js?v=1012';
import {makeFolk} from './toyfolk.js?v=1012';
import {studio} from './retail_wear.js?v=1012';
import {polish} from './mix_polish.js?v=1012';
const P=Math.PI,c=Math.cos,s=Math.sin,ivory='#fff1dd',ink='#352a28',brass='#b37942',light='#fff9db';
const palette=['#d95a44','#efcf9e','#29354c','#ede3d2','#ad5d26','#725569','#35a797','#efb2ae'];
export function shopCorner(i,x,z,m){
  if (i===2 && x<25 && z>0) return Math.hypot(x-25,z)<10+m;
  if (i===4 && x>-6 && z<22) return Math.hypot(x+6,z-22)<6+m;
  return true;
}
// 按段生成光带、扣件、夹层玻璃。平面在 +z 方向，纵深正值朝走廊。
function section(q,glass,x,y,z,a,w) {
  const p=(u,h,t=0)=>[x+u*c(a)+t*s(a),y+h,z-u*s(a)+t*c(a)];
  const b=(u,h,t,W,H,D,col)=>q.box(...p(u,h,t),W,H,D,col,a);
  const face=(u,h,t,W,H,col,k=1)=>q.panel([p(u-W/2,h,t),p(u+W/2,h,t),p(u+W/2,h+H,t),p(u-W/2,h+H,t)],col,k);
  const pane=(u,h,t,W,H)=>glass.panel(p(u-W/2,h,t),p(u+W/2,h,t),p(u+W/2,h+H,t),p(u-W/2,h+H,t));
  const caption=(title,h,B,F,H=.68,W=w)=>q.sign(...p(0,h,.108),W,H,title,B,F,a);
  return {p,b,face,pane,caption};
}
// 画布只做招牌、蚀刻黄铜和宝石主题海报，物件单独建模。
function atlas(){
  const f=document.createElement('canvas');f.width=1536;f.height=1024;
  const g=f.getContext('2d');
  function paint(str,x,y,w,h,bg,fg,size,font){
    g.fillStyle=bg;g.fillRect(x,y,w,h);g.textAlign='center';g.textBaseline='middle';
    g.fillStyle=fg;g.shadowColor='rgba(63,40,17,.94)';g.shadowBlur=6;g.shadowOffsetY=4;
    g.font=font+' '+size+'px '+(font==='600'?'Arial, sans-serif':'Georgia, serif');
    g.fillText(str,x+w/2,y+h*.53,w*.925);g.shadowColor='transparent';
  }
  paint('LOUIS VUITTON',0,0,1536,192,'#c5ad90','#fffce8',144,'600');
  paint('B V L G A R I',0,192,768,128,'#292221','#fff9de',96,'400');
  paint('G U C C I',768,192,768,128,'#ad8666','#fff5d7',93,'400');
  const pat=g.createLinearGradient(0,320,0,1024);
  for (const [v,col] of [[0,'#ffe5a1'],[.08,'#b37124'],[.34,'#965313'],[.57,'#d89b4b'],[.79,'#73400d'],[.95,'#ebb355'],[1,'#fff3a9']])pat.addColorStop(v,col);
  g.fillStyle=pat;g.fillRect(0,320,380,704);
  for(let i=0;i<8000;i++){
    g.fillStyle=i%3?'rgba(255,245,169,.36)':'rgba(65,33,8,.41)';
    g.fillRect((i*49.237)%373,322+(i*25.327)%700,3+10*c(i*8.73),2.4);
  }
  // 折射切面与弧形链饰
  for(let n=0;n<2;n++){
    const x=384+576*n;
    const sky=g.createLinearGradient(x,350,x+420,943);
    sky.addColorStop(0,n?'#74b8ba':'#ffefe5');sky.addColorStop(.62,n?'#d5edde':'#fba49b');sky.addColorStop(1,n?'#f8d0b0':'#e9756b');
    g.fillStyle=sky;g.fillRect(x,320,576,704);g.save();g.translate(x+288,658);g.rotate(-.6);
    for(let k=0;k<4;k++)for(let j=0;j<23;j++){
      const a=(j-11)*.18-.1*k,r=162+k*22;
      g.save();g.translate(c(a)*r-49,s(a)*r);g.rotate(a);g.fillStyle=j%3?'#fff4cc':'#de9b76';g.strokeStyle='#bc7539';g.lineWidth=2;
      g.beginPath();g.roundRect(-9,-14,19,28,5);g.fill();g.stroke();g.restore();
    }
    for(let j=0;j<14;j++){
      const a=P*j/7,t=a+P/7;
      g.fillStyle=['#24474a','#2e8385','#cef8c8','#77c8ad','#3d9396'][j%5];
      g.beginPath();g.moveTo(-33,-10);g.lineTo(c(a)*89-36,s(a)*124);g.lineTo(c(t)*89-36,s(t)*124);g.fill();
    }
    g.restore();g.fillStyle='#503027';g.font='38px Georgia';g.fillText(n?'G U C C I':'B V L G A R I',x+288,957);
  }
  return f;
}
export function buildGallery(T,parent,base,levels,obstacles){
  const q=fitout(T,parent,'万象城 · 双层弧廊',base), {box,beam,sign,oval,tube,root,panel}=q;
  const glass=glazing(T,root,'#bacee5',.114), proxy=studio(T), ads=[],people=[];
  let goods;
  const sections=new Set();
  function pack(label){const merch=goods.finish();merch.name='陈列 · '+label;root.add(merch);sections.add(merch);goods=studio(T);}
  function ad(id,pos,a,w,h,u=0,t=1){
    const [l,v,d,e]=[[0,0,1536,192],[0,192,768,128],[768,192,768,128],[1,321,374,701],[385,321,574,702],[961,321,574,702]][id];
    ads.push({x:pos[0],y:pos[1],z:pos[2],a,w,h,U:(l+1+u*(d-2))/1536,V:(v+1)/1024,W:t*(d-2)/1536,H:(e-2)/1024});
  }
  // 直段双进深货架，转角留通透玻璃。
  function windowBay(x,y,z,a,w,id,seed=0){
    const {p,b,face,pane}=section(q,glass,x,y,z,a,w),black=id===1;
    const stone=black?'#282524':id===2?'#bc9777':'#efdbbe',lining=['#f6c79c','#af6245','#c5c4a9','#d9a77a'][seed%4];
    b(0,0,-1.46,w,5.36,.12,ink);
    b(0,4.08,-.24,w,1.28,.56,stone);
    b(0,0,-.65,w,.22,1.43,brass);
    b(0,.18,-.62,w,.085,1.31,light);
    for(const d of [-1,1]){
      b(d*(w/2-.28),0,-.64,.56,4.19,1.4,stone);
      b(d*(w/2-.56),.19,-.2,.055,3.93,.49,'#ffc577');
    }
    face(0,.23,-1.386,w-.65,3.99,lining,1.25);
    face(0,3.93,-.12,w-.95,.17,light,1.5);
    if(id>=0 && id!==1)ad(id,p(0,4.18,.071),a,Math.min(w*.71,6.5),.81);
    if (id===1 || id===2) {
      const side=seed%2?-1:1;
      ad(id===1?4:5,p(side*w*.222,.32,-.5),a,w*.365,3.53);
      for(let j=-1;j<=1;j++){
        const u=-side*w*.194+j*w*.118,h=1.27-.37*Math.abs(j);
        b(u,.25,-.66,w*.095,h,.71,ivory);b(u,h+.25,-.66,w*.095,.07,.72,brass);
        if(id===1){
          const [X,Y,Z]=p(u,h+.32,-.66);
          q.turn(X,Y,Z,[[.25,0,ivory],[.183,.27,ivory],[.089,.45,ink],[.083,.53,ink],[0,.53,ink]],12);
          let prev;
          for(let k=-5;k<=5;k++){
            const r=p(u+.168*k/5,h+.417+.26*(k/5)**2,-.405-.02*Math.abs(k));
            if(prev)beam(...prev,...r,.018,brass,4);prev=r;
          }
          oval(...p(u,h+.401,-.38),.052,.09,.051,'#449a87',6);
        }else goods.local(...p(u,h+.32,-.68),a+P,1.86,()=>goods.purse(0,0,0,palette[j+1]));
      }
    } else {
      for(let j=0;j<3;j++){
        const u=(j-1)*(w-.9)/3;
        b(u,.22,-.67,(w-1.65)/3,.37,.97,ivory);
        goods.mannequin(...p(u,.59,-.72),a+P+.27*(j-1),1.26,seed+j,palette);
        b(u,3.31,-.49,1.4,.045,.44,light);
        goods.local(...p(u,3.36,-.47),a+P,1.41,()=>goods.purse(0,0,0,palette[(seed*3+j)%8]));
      }
    }
    pane(0,.23,.005,w-1,3.88);
    for(let j=-1;j<=1;j++)b(j*(w-1)/4,.23,.02,.025,3.91,.033,'#967956');
  }
  function curve(cx,y,cz,r,a0,id,n){
    const da=P/(2*n),pt=(j,h,d)=>[cx+(r+d)*s(a0+da*j),y+h,cz+(r+d)*c(a0+da*j)];
    for(let j=0;j<n;j++){
      const a=a0+da*(j+.5),len=(d)=>2*(r+d)*s(da/2);
      const band=(b,t,d,col,k=1)=>panel([pt(j,b,d),pt(j+1,b,d),pt(j+1,t,d),pt(j,t,d)],col,k);
      const lid=(d,e,h,col,k=1)=>panel([pt(j,h,d),pt(j+1,h,d),pt(j+1,h,e),pt(j,h,e)],col,k);
      const print=(idx,h,t,d,u=0,w=1)=>ad(idx,pt(j+.5,h,(r+d)*c(da/2)-r),a,len(d)+.007,t,u,w);
      const lo=id===0?4:2,count=n-2*lo;
      band(0,.22,.01,brass);band(.22,4.19,-1.08,id===0?'#ffcf91':'#dfa47b',1.2);
      band(4.08,5.36,.02,id===0?'#e2c6a5':'#211f20',.93);
      lid(-1.08,.01,.22,'#fed9a2');lid(-1.08,.01,4.1,'#fff4c6');
      // 藏光弧顶：灯槽凹在两道檐板之间
      lid(0,1.47,5.07,'#eee0cf');band(5.07,5.36,1.47,'#c3a686');
      lid(1.47,1.72,5.26,'#fff5d7',1.55);band(5.18,5.35,1.73,'#ffe8c3');
      lid(1.73,3.63,5.18,'#f9eada');band(5.18,5.35,3.63,'#a38667');
      if(j%2===1){
        const [x,h,z]=pt(j+.5,5.145,2.89);
        tube(x,h,z,.103,.036,'#ae9377',12);tube(x,h-.008,z,.075,.04,light,10);
        oval(x,h-.012,z,.081,.025,.081,light,6);
      }
      if(j>=lo&&j<n-lo)print(id,4.155,.78,.044,(j-lo)/count,1/count);
      if(j<2||j>=n-2){
        band(.215,4.11,.016,'#ecd4b7');
        print(3,.241,3.824,.051,(j%2)/2,.5);
        continue;
      }
      glass.panel(pt(j,.21,0),pt(j+1,.21,0),pt(j+1,4.1,0),pt(j,4.1,0));
      if(j%3===2)beam(...pt(j,.216,0),...pt(j,4.125,0),.017,'#b69770',4);
      if(id===0){
        const bags=y>2;
        for(let row=0;row<(bags?6:8);row++){
          const h=.46+row*(bags?.564:.432);
          lid(-1.04,-.33,h,'#fff5d1');band(h-.045,h,-.33,'#dfaa6b');
          band(h-.09,h-.047,-.4,'#fff3ce',1.43);
          const col=palette[(row*5+j*3+(j%4===0?5:0))%8];
          if(!bags){
            proxy.local(...pt(j+.5,h+.01,-.64),a,1,()=>{
              proxy.box(0,0,0,.49,.046,.16,ivory);
              proxy.box(0,.044,0,.456,.091,.16,col);
              proxy.box(-.131,.132,0,.19,.058,.15,col);
            });
          }
          goods.local(...pt(j+.5,h+.011,-.64),a+P+.1*s(row+j),bags?1.38:1.68,()=>{
            if(bags)goods.purse(0,0,0,col);
            else goods.runner(col,palette[(j+row+5)%8],row===2);
          });
        }
      } else {
        const h=1+.52*c(j*2.1);
        lid(-1,-.27,h,ivory);band(.24,h,-.27,'#ae6044');
        band(h-.08,h,-.24,'#ffdd9c');
        q.turn(...pt(j+.5,h,-.66),[[.23,0,ink],[.24,.16,ink],[.15,.46,ink],[.12,.53,brass],[0,.53,brass]],10);
        for(let l=-3;l<=3;l++)
          oval(...pt(j+.5+l*.08,h+.141+l*l*.03,-.41),.039,.051,.037,l?light:'#7acba9',5);
      }
    }
  }
  for(let k=0;k<2;k++){
    const y=levels[k];
    goods=studio(T);
    curve(25,y,0,10,-P/2,0,22);
    pack(k?'手袋墙':'鞋履墙');
    curve(-6,y,22,6,P/2,1,14);
    const front=section(q,glass,30.5,y,10,0,11);
    front.b(0,4.15,-.06,11,1.2,.28,'#ead9bd');
    ad(0,[30.5,y+4.21,10.09],0,6.1,.81);
    for(const d of [-1,1]){
      front.b(5.09*d,0,-.065,.82,4.18,.36,'#efd9bd');
      ad(3,[30.5+5.06*d,y+.15,10.13],0,.71,3.95);
      front.b(d*2.03,0,-.074,.106,4.16,.28,brass);
      front.b(d*3.42,.024,-.08,2.9,.124,.31,brass);
    }
    for(let i=0;i<2;i++)windowBay(15,y,-5-i*10,-P/2,10,-1,i+k*4);
    for(let i=0;i<3;i++){
      windowBay(18.5+i*7,y,-20,P,7,-1,i+k);
      windowBay(36,y,5-i*10,P/2,10,-1,i+3*k);
    }
    pack('时装');
    // 珠宝转角以深色石材收边，西侧接暖金成衣面。
    windowBay(0,y,28,P/2,12,1,k);
    for(let i=0;i<4;i++){
      windowBay(-10-i*8,y,16,P,8,i===0?1:i===1?2:-1,k+i);
      windowBay(-4.75-i*9.5,y,34,0,9.5,i===3?2:-1,i+2*k);
    }
    for(let i=0;i<2;i++)windowBay(-38,y,20.5+i*9,-P/2,9,-1,k+i);
    pack('皮具');
  }
  // 主通路内的窄灯线和木格天花，避开扶梯、中庭洞口。
  for(const [x,z,w,d] of [[2,10.69,19,5.5],[27,16.4,27,8.9],[6,31,10.6,31],[22,41.6,16,8.4]]){
    for(let i=0;i<11;i++){
      const a=x+w*i/11,b=a+w/11,top=5.966;
      const ceiling=(u,v,h,D,col,k=1)=>panel([[u,h,z-D/2],[v,h,z-D/2],[v,h,z+D/2],[u,h,z+D/2]],col,k);
      ceiling(a-w/2,b-w/2,top,d,i%3?'#e8d9cb':'#e5d4c3');
      ceiling(b-w/2-.014,b-w/2,top-.005,d,'#c9b6a0');
      if(i%3===0){
        const u=(a+b-w)/2;
        ceiling(u-.087,u+.087,top-.013,d*.87,'#c4b4ac');
        ceiling(u-.056,u+.056,top-.02,d*.864,'#fff6e1',1.63);
      }
    }
  }
  // 圆角服务岛及金属排队栏。收银终端、单据、台花、礼宾员。
  const Y=levels[0];
  for(const [h,r,col] of [[0,2.55,'#624936'],[.07,2.53,'#b88645'],[.19,2.5,'#e7d7bc'],[1.03,2.55,'#b88a55'],[1.092,2.58,'#fff0d9']]){
    const H=h===.19?.846:h===.07?.127:.074;
    q.turn(22,Y+h,30,[[r,0,col],[r,H,col],[r-.32,H,col],[r-.32,0,col]],48,.74);
  }
  sign(22,Y+.434,31.92,1.86,.412,'服 务 台   Concierge','#ddd1be','#684333');
  for (const f of [-1,1]){
    const x=22+f*1.1;
    box(x,Y+.03,30.9,1.67,.87,.44,ink);box(x,Y+.91,30.9,1.87,.08,.49,brass);
    box(x,Y+.99,30.9,.08,.38,.1,ink);box(x,Y+1.2,30.9,.61,.38,.083,'#4a4143');
    box(x,Y+1.218,30.851,.57,.337,.02,'#75a8a7');
    box(x+.39,Y+1.17,31.43,.23,.04,.17,ivory);
    for(const z of [32.96,35.2]){
      const u=22+1.74*f;
      tube(u,Y,z,.18,.067,ink,16);tube(u,Y+.05,z,.035,.88,brass,10);oval(u,Y+.956,z,.081,.081,.081,brass);
      obstacles.push({x:u,z,r:.35,k:0});
    }
    for(const z of [33.53,34.08,34.64])obstacles.push({x:22+1.74*f,z,r:.394,k:0});
    for(let j=0;j<8;j++){
      const p=i=>[22+f*1.74,Y+.91-.28*s(i*P/8),32.96+i*.28];
      beam(...p(j),...p(j+1),.027,ink);
    }
    people.push({x,y:Y,z:30.34,ry:-f*.183,v:f<0?7:5});
    box(22+f*2.79,Y+3.98,38.8,.032,1.39,.032,ink);
  }
  box(22,Y+3.26,38.8,6.24,.73,.13,'#573822');
  sign(22,Y+3.28,38.88,6.16,.69,'L1      ← 电梯        ↑ 服务台       精品店 →','#583e2e','#ffe9b0');
  sign(22,Y+3.28,38.72,6.16,.69,'L1      正门  ↑      EXIT     湖滨东路','#583e2e','#ffe9b0',P);
  q.turn(22,Y+1.167,31.66,[[.15,0,'#ab9866'],[.18,.21,ivory],[.107,.41,'#ece1c5'],[.146,.45,brass]],12);
  for(let i=0;i<16;i++){
    const t=2.4*i,d=.109+.023*i;
    const pos=[22+d*c(t),Y+1.92+.13*s(3*t),31.66+d*.63*s(t)];
    beam(22,Y+1.5,31.66,...pos,.012,'#405327',4);
    oval(...pos,.102,.105,.113,i%3?'#f7deae':'#a25135',5);
  }
  // 礼宾与逛街客沿用街头人形。
  for(const [i,[x,z,a,k]] of [[10,3.4,1.42],[13.66,4.3,1.66],[3.7,15.52,2],[4.4,14.81,1.7],[23.9,13.2,-2.8],[27.1,15.2,2.1],[1.48,25.39,-1.4],[24.91,31.6,-1.6],[19,27.2,-2],[12.5,-2,1,1],[13.6,2,1.29,1],[9,7,1.9,1]].entries())
    people.push({x,y:levels[k||0],z,ry:a,v:(i*3+4)%8});
  q.flush();glass.flush();cards(T,root,atlas(),ads);
  makeFolk(T).crowd(root,people);
  polish(T,parent,base,root,Y,sections,proxy.finish());
}
