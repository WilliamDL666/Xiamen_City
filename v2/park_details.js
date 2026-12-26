// 园内近景。静态轮廓和机械结构分开，游客进入相邻街区后才绘制细节。
import {fitout} from './arcade_kit.js?v=1012';
const red='#b9353b',coral='#f87547',sun='#ffbe43',cream='#fff1cc',blue='#276bb2',mint='#27807b',ink='#22385a',oak='#994924';
const tau=Math.PI*2,{sin,cos}=Math;
export function backstage(q,d,m){
  const {park:n,k,name,i,x,z,c}=d;
  const stage=k==='stage',water=n===2,china=n===1,theme=china?red:water?blue:c;
  const local=fitout(q.ctx.THREE,q.root,name+' · 园景');
  const {box:b,tube:t,oval:o,beam,turn}=local;
  local.root.position.set(x,0,z);
  // 包住每处队列。留出中间候车位、出口和侧面行人通道。
  for(const side of [-1,1]){
    for(let j=0;j<=7;j++){
      const u=side*(5+j*1.86);
      b(u,.12,16.46,1.88,.48,1.01,'#c5926e');
      o(u,.67,16.46,1.14,.51,.79,j%2?'#409149':'#23754a',6);
      o(u,.971,16.62,.55,.31,.47,[sun,'#e64067',cream][(j+i+n)%3],6);
    }
    if(!china){
      for(let j=-2;j<=2;j++){
        const u=side*4.47+j*.37;
        b(u,2.96,17.07,.361,.17,1.07,j%2===0?cream:sun);
      }
      if(water){
        t(side*4,.14,17,.256,4.71,blue,7);
        turn(side*4,4.79,17,[[.82,.06,sun],[.82,.21,sun],[0,1.13,coral]],8);
      }else{
        for(let j=0;j<7;j++)o(side*(.375+j*.602),4.71,17.48,.112,.111,.09,cream,5);
        t(side*4,.075,17,.49,.7,blue,8);
        turn(side*4,4.77,17,[[.71,.01,sun],[.66,.26,cream],[.083,1.98,theme],[0,2.17,sun]],8);
      }
    }
    if(i%2||water){
      const u=side*16.29;
      for(let j=-1;j<2;j++){
        const a=u+j*1.01;
        b(a,.02,-15.73,.96,2.14,.74,water?blue:oak);
        b(a,2.14,-15.73,.71,.73,.71,cream);
      }
      turn(u,2.71,-15.73,[[2.74,0,cream],[2.81,.17,theme],[.28,1.87,water?sun:theme],[0,2,sun]],10);
    }
  }
  if(stage){
    for(let j=-10;j<=10;j++){
      const u=j*.995,shade=[red,'#8d3444','#71435e'][(i+n+21+j)%3];
      b(u,.13,7.26,.98,.52,4.3,j%2?'#d89d63':'#bb7952');
      b(u,.17,9.38,.993,.446,.082,shade);
      o(u,.397,9.42,.09,.091,.059,sun,5);
      o(u,9.41,7.85,.355,.37,.31,sun,6);
    }
    for(let s of [-1,1]){
      for(let j=0;j<6;j++){
        const u=s*(9.78-j*.55);
        turn(u,.64,6.31,[[.41,0,red],[.14,3.66,'#a12f45',1,s*j*.31],[.51,8.42,j%2?'#87223c':'#c24446']],9);
        o(u,8.88,6.47,.789,.76,.51,red,7);
      }
      t(s*7.96,4.87,6.85,.047,4.58,sun,6);
      turn(s*7.96,3.14,6.85,[[.059,0,red],[.27,.71,sun],[.79,1.08,theme],[.68,1.89,theme],[.22,2.08,sun]],9);
    }
    for(let j=-9;j<=9;j++){
      const u=j*.753,a=j*.89+i,h=7.42+.8*sin(a);
      o(u,h,2.626,.065,.067,.067,sun,5);
      o(u,1.62,3.54,.78,.54+.438*sin(a),.67,china?'#4a8197':'#735ab0',7);
    }
    for(let j=-1;j<=1;j++){
      const u=j*4.87;
      for(let a=0;a<16;a++){
        const t=a*tau/16;
        o(u+1.87*sin(t),4.176+1.88*cos(t),2.761,.091,.092,.076,'#ffe0a3',5);
      }
      turn(u,1.69,4.53,[[1.778,0,sun],[1.778,.12,cream],[1.6,.211,sun],[0,.22,sun]],15);
      for(let l=-2;l<=2;l++)t(u+l*.384,.73,6.11-Math.abs(l)*.086,.047,.8,sun,5);
    }
    for(let j=-3;j<=3;j++){
      const u=j*2.23;
      t(u,8.51,5.26,.029,.98,ink,5);t(u,8.35,5.26,.186,.32,sun,7);
    }
  }
  if(k==='tower'){
    const H=(6+i%5*1.47)*2.31;
    for(let j=0;j<H-2;j+=2)for(let s of [-1,1]){
      beam(-1,j,s,1,j+2,s,.076,sun,5);
      beam(s,j,1,s,j+2,-1,.076,cream,5);
    }
    for(let l=0;l<12;l++){
      const a=l*tau/12,x=sin(a),z=cos(a);
      m.box(x*2.76,.38,z*2.76,1.03,.22,.92,ink,a);
      for(let side of [-1,1])m.beam(x*2.39+side*.348*z,1.57,z*2.39-side*.348*x,x*3.03+side*.348*z,.93,z*3.03-side*.348*x,.084,red,6);
    }
  }
  if(k==='spin'){
    const horse=/转马/.test(name),cup=name==='转转杯',fly=/飞椅|飞舞|飞翔/.test(name);
    for(let j=0;j<12;j++){
      const a=j*tau/12,u=sin(a)*7.7,v=cos(a)*7.7,h=1.65+(j%2)*.33;
      for(let k=0;k<4;k++)m.oval(sin(a+k*tau/48)*9.68,7.51,cos(a+k*tau/48)*9.68,.16,.12,.16,cream,5);
      if(horse){
        for(let s of [-1,1])for(let r of [-1,1]){
          m.beam(u+s*.55,1.65,v+r*.211,u+s*.82,.74,v+r*.26,.1,cream,6);
          m.tube(u+s*.82,.65,v+r*.26,.151,.19,oak,6);
        }
        m.oval(u,2.12,v,.62,.31,.35,red,7);
        m.oval(u+.37,2.32,v,.251,.51,.271,oak,6);
        m.oval(u+1,2.32,v,.35,.22,.247,cream,7);
        for(let s of [-1,1]){
          m.oval(u+.84,2.55,v+s*.257,.051,.063,.06,ink,6);
          m.oval(u+.56,2.94,v+s*.12,.085,.21,.078,cream,6);
        }
        m.beam(u-.74,2.01,v,u-1.42,1.49,v,.146,oak);
      }else if(cup){
        m.turn(u,h-.43,v,[[.91,0,c],[1.17,.57,c],[1.17,.67,cream],[1.06,.72,sun],[1.01,.62,ink],[.92,.21,ink]],12);
        m.oval(u+1.2*sin(a),h-.027,v+1.2*cos(a),.272,.31,.19,sun,6);
      }else{
        m.box(u-.35*sin(a),h,v-.35*cos(a),.982,.746,.23,c,a);
        if(fly)for(let r of [-1,1])m.beam(u+.49*r*cos(a),h+.07,v-.49*r*sin(a),u+.28*r*cos(a),7.34,v-.28*r*sin(a),.052,sun,5);
      }
      m.tube(u,6.86,v,.277,.41,cream,7);
    }
    if(horse){
      m.tube(0,3.88,0,5.91,.31,red,28);m.tube(0,4.13,0,5.97,.122,sun,28);
      for(let j=0;j<10;j++){
        const a=j*tau/10,x=4.38*sin(a),z=4.38*cos(a);
        m.tube(x,4.25,z,.085,3.04,sun,6);
        m.oval(x,5.22,z,.772,.416,.39,j%2?cream:coral,8);
        m.oval(x+.51,5.68,z,.36,.47,.311,cream,7);
        for(let s of [-1,1])m.beam(x+s*.41,5.1,z,x+s*.64,4.28,z,.135,cream,5);
        m.tube(5.63*sin(a),.31,5.63*cos(a),.12,3.62,sun,6);
      }
    }
    for(let j=0;j<4;j++)m.tube(0,1.24+j*1.35,0,2.041,.32,sun,16);
    m.tube(0,.378,0,1.858,7.1,theme,18);
  }
  if(k==='swing'){
    const pirate=name==='海盗船';
    for(const s of [-1,1]){
      for(let j=0;j<8;j++){
        const h=-10.72+.334*j;
        if(pirate)m.box(0,h,s*(3.45+j*.284),5.51-.357*j,.424,1.17,j===5?sun:oak);
      }
      for(let j=0;j<5;j++){
        const u=j*1.51-3.02;
        m.tube(s*2.58,-9.63,u,.061,1.51,cream,6);
        if(pirate)m.oval(s*2.73,-10.3,u,.11,.242,.242,ink,6);
      }
      m.beam(s*2.58,-8.2,-3.06,s*2.58,-8.2,3.06,.078,sun,6);
      for(let j=0;j<5;j++){
        m.beam(s*2.6,-j*2,0,s*2.59,(-j-1)*2,2*(j%2?1:-1)*.35,.113,ink,5);
        if(!j)o(s*3.45,14.08,0,.68,.68,.68,sun,7);
      }
      if(pirate){
        m.tube(0,-8.5,s*5.17,.095,2.7,oak,6);m.box(.66,-6.93,s*5.17,1.37,.97,.083,red);
      }
    }
  }
  if((k==='rail'&&!d.railTrim)||k==='fly'){
    m.box(0,.39,1.18,1.73,.26,.29,c);m.box(0,.64,1.165,1.69,.054,.36,sun);
    for(const s of [-1,1]){
      m.box(s*.84,.453,0,.108,.167,2.45,cream);
      m.oval(s*.49,.55,1.31,.17,.107,.11,'#fff7b5',6);
      m.beam(s*.36,1.217,-.33,s*.36,.9,.46,.052,ink,7);
    }
    m.box(0,.898,.478,.815,.073,.088,ink);
  }
  if(n===0&&k==='rail'){
    for(let j=0;j<7;j++){
      const a=j*tau/7,v=cos(a)*3.62,u=sin(a)*3.62;
      if(i===0||i===1){
        t(u,0,v,.52,6.31,ink,7);
        for(let k=0;k<3;k++)t(u,5.328+k*.34,v,.61,.18,k===1?cream:c,7);
        beam(u,6.01,v,0,11,0,.25,theme,6);
      }else{
        const y=4.57+2.55*cos(a*2);
        turn(u,.42,v,[[2.12,0,'#887866'],[1.33,y*.68,'#b9b4ad'],[1.13,y*.81,cream],[0,y+1,cream]],8);
      }
    }
  }
  if(n===2&&k==='raft'){
    for(let j=0;j<11;j++){
      const a=j*tau/11,u=cos(a)*4.94,v=sin(a)*4.94;
      if(i===13)turn(u,2.07,v,[[.1,0,blue],[.1,3.76,cream],[.47,4.07,sun],[.12,4.68,sun]],6);
      else o(u,2.42,v,1.21,1.44+(i===11?1.89:0),1.18,i===11?'#a4805a':i===12?(j%2?coral:'#da3761'):'#287d55',8);
    }
  }
  if(d.railTrim)local.root.add(d.railTrim);
  local.flush();
  return local.root;
}
