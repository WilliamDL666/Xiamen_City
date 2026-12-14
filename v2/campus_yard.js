// 校门与林荫道的小构件。校园中按片区合并，模型复用立面已有的砖红、花岗岩和墨绿。
const leaf='#377954',light='#89ab4c',pine='#25584e',red='#af4934',chalk='#f6e1b6',ink='#273e51',wood='#834d36';
function banyan(q,x,z,s=1){
  const {y,oval:o,beam,box:b,stop}=q,h=y(x,z);
  q.turn(x,h-.14,z,[[.77*s,0,wood],[.42*s,1.1*s,'#956146'],[.355*s,4.2*s,'#744530'],[.2*s,6*s,wood]],8);
  for(let i=0;i<8;i++){
    const a=i*2.39,r=(2.4+1.05*Math.cos(i*4.4))*s,u=x+r*Math.sin(a),v=z+r*Math.cos(a),H=h+(5.26+.26*i)*s;
    beam(x,h+3*s,z,u,H,v,.139*s,wood,6);
    o(u,H,v,2.4*s,1.37*s,2.2*s,[pine,leaf,'#497d3c'][i%3],8);
    o(u-.22,H+.82*s,v-.39,2.14*s,.94*s,1.96*s,[leaf,light,'#639744'][i%3],7);
    if(i%2===0)beam(u,H-.3*s,v,u,h+3.85*s,v,.021,wood,4);
    beam(x,h+.26,z,x+s*.86*Math.sin(a),h+.045,z+s*.86*Math.cos(a),.119*s,wood,5);
  }
  q.tube(x,h-.08,z,1.44*s,.197,'#c4a17f',12);
  q.tube(x,h+.113,z,1.31*s,.039,'#a18360',12);stop(x,z,1.07*s,1.07*s,5);
}
function wall(q,x,z,a,length){
  const N=Math.round(length/3.1),{box:b,stop,y}=q,dx=Math.cos(a),dz=-Math.sin(a);
  for(let i=0;i<=N;i++){
    const X=x+dx*i*3.1,Z=z+dz*i*3.1,h=y(X,Z);
    b(X,h-.41,Z,.48,2.61,.48,chalk,a);
    b(X,h+2.13,Z,.64,.144,.64,red,a);
    if(i===N)break;
    const u=X+dx*1.55,v=Z+dz*1.55,H=y(u,v);
    b(u,H-.38,v,3.1,.99,.43,red,a);b(u,H+.61,v,3.14,.115,.52,chalk,a);
    for(let j=-4;j<=4;j++)b(u+dx*j*.282,H+.68,v+dz*j*.282,.047,1.31,.043,ink,a);
    for(const j of [.81,1.81])b(u,H+j,v,3,.083,.125,ink,a);
    stop(u,v,2.92*Math.abs(dx)+.33,2.92*Math.abs(dz)+.33);
  }
}
export function campusDetails(q,name){
  const {X,Z}=q.s,{box:b,oval:o,sign,y,stop,tube:t}=q;
  if(name==='群贤校道'||name==='白城校门'){
    const [x0,z0,a,w]=name==='群贤校道'?[-146.97,355.66,-2.042,13]:[731,806,0,7.5];
    const at=(u,v)=>[x0-X+u*Math.cos(a)+v*Math.sin(a),z0-Z-u*Math.sin(a)+v*Math.cos(a)];
    for(const d of [-1,1]){
      wall(q,...at(d*w,0),d>0?a:a+Math.PI,name==='白城校门'?12.4:18.6);
      for(let i=0;i<4;i++){
        const [x,z]=at(d*(w+2.4+i*3.04),1.15),h=y(x,z);
        b(x,h-.2,z,3.12,.68,1.52,'#b08f74',a);b(x,h+.48,z,3.14,.112,1.59,chalk,a);
        o(x,h+.77,z,1.61,.56,1.13,leaf,8);
        for(let j=-2;j<=2;j++)o(x+j*.49*Math.cos(a),h+1.12,z-j*.49*Math.sin(a),.34,.26,.36,j%2?'#cc3770':'#ff7593',6);
      }
      const [u,v]=at(d*(w+1),-5.34);banyan(q,u,v,1.43);
      const [p,r]=at(d*(w-.83),3.11),h=y(p,r);
      t(p,h,r,.153,4.23,ink,9);t(p,h,r,.33,.63,ink,9);
      q.turn(p,h+3.73,r,[[.49,0,ink],[.33,.76,'#ffe38a'],[.5,1.06,chalk],[0,1.49,ink]],6);
    }
  }
  if(name==='芙蓉生活区'){
    for(const [x,z] of [[335,470],[345,467],[370,470],[385,475],[426,552],[470,552],[474,597],[523,475],[527,412]])banyan(q,x-X,z-Z,1.09);
    // 贴着南岸铺木板，两端落到校道，保持原有天鹅投喂范围。
    const x=355-X,z=468.2-Z;
    for(let j=-27;j<=27;j++){
      const u=x+j*.436;
      b(u,y(u,z)-.15,z,.429,.204,4.52,j%2?'#b7845e':'#c9966c');
      if(j%4===0&&Math.abs(j)>4){
        const h=y(u,z);b(u,h,z+1.7,.15,1.02,.16,wood);
        if(Math.abs(j)>8)b(u-Math.sign(j)*.87,h+.94,z+1.7,1.84,.094,.126,wood);
      }
    }
    for(const i of [-1,1]){
      const u=x+i*7.14; q.bench(u,y(u,z),z+.72,3.2,Math.PI);stop(u,z+.72,3.21,.64);
      q.person(u,z+.72,i===1?13:4,Math.PI,true);
    }
    q.act(x,z+.41,'芙蓉湖  ·  观鸟角',()=>q.menu('湖边观察','沿湖岸散步，靠近天鹅时可以投喂。把今天的观察记在手账里。',[
      ['盖黑天鹅印章',()=>{q.save('swanDiary');q.ctx.toast('观察手账','芙蓉湖 · 黑天鹅');}]]),3.35);
  }
  if(name==='上弦场'){
    for(const a of [221,233,246,261,278,297,318]){
      const x=a-X,z=728+(a-260)*.074-Z,H=y(x,z);
      for(let i=-3;i<=3;i++){
        b(x+i*1.2,H,z,1.16,.37,.93,'#c76b4a');
        b(x+i*1.2,H+.37,z-.3,1.12,.39,.19,i%2?red:chalk);
        if(i%3===0)q.person(x+i*1.2,z,(i+Math.floor(a))%16,0,true,H);
      }
      b(x,H+3.28,z,8.72,.22,3.09,ink);b(x,H+3.49,z,8.83,.09,3.16,'#bd4d36');
      for(const d of [-1,1])t(x+3.88*d,H-.23,z,.096,3.61,ink,7);
      stop(x,z,8.18,1);
    }
  }
}
export function schoolYard(q){
  const {box:b,oval:o,sign,stop,tube:t,bench,person}=q;
  wall(q,-172,-143.25,0,344);
  // 运动场与校舍之间留出环路。南门两侧的门楼用砖柱、花窗与骑楼屋面相连。
  for(const d of [-1,1]){
    wall(q,172*d,-143,-Math.PI/2,279);
    wall(q,12*d,136,d>0?0:Math.PI,158.1);
    const x=d*9.17;
    b(x,0,135,4.83,3.53,6.12,'#9c3d2e');stop(x,135,4.83,6.12);
    for(let i=-1;i<=1;i++){
      b(x+1.33*i,1,138.13,1.17,1.58,.096,'#75a9b1');
      b(x+i*1.33,1.7,138.21,1.27,.071,.065,chalk);
    }
    b(x,3.35,135,5.43,.38,6.66,chalk);
    for(let j=0;j<6;j++)b(x,3.67+j*.218,135,5.73-j*.61,.24,6.8-j*.72,j%2?red:'#813527');
    for(const [h,w] of [[.03,1.86],[3.83,1.71],[4.07,2.15]])b(d*5,h,135,w,.31,1.82,chalk);
    for(const a of [-1,1]){
      const u=d*5+a*.55;b(u,.36,135.64,.12,3.52,.14,'#de9963');
      t(u,.24,134.09,.09,3.53,'#d9b984',7);
    }
    if(d===1)for(let j=0;j<5;j++)b(0,6.09+j*.248,135,14-j*.89,.26,3.74-j*.74,j%2?'#853427':red);
    for(let i=0;i<6;i++)banyan(q,d*(21+i*25.6),124,1.06+i*.054);
    for(let i=0;i<9;i++)banyan(q,d*(16+18*i),80,1.06);
  }
  for(let z of [-64,12])for(let x of [-142,-103,-63,-26,15,53,102,141]){
    if(z===-64&&x>0&&x<112)continue;
    banyan(q,x,z,1.08);
  }
  for(let x of [-130,-40,38,119]){
    const z=76;
    b(x,.018,z,27,.045,7.4,'#c99868');
    for(let j=0;j<=6;j++)for(const d of [-1,1]){b(x+j*4-12,0,z+d*2.72,.36,3.32,.34,red);stop(x+j*4-12,z+d*2.72,.36,.34);}
    for(let j=-4;j<=4;j++)b(x,3.33-.11*Math.abs(j),z+j*.85,25.72,.21,.92,j%2?'#99422d':'#b86243');
    for(let j=-2;j<=2;j++){
      t(x+j*4,2.55,z,.23,.61,'#ffe0a1');
      if(j%2){bench(x+4*j,0,z-1.6);person(x+4*j,z-1.6,j+6,0,true);}
    }
  }
  for(let j=-4;j<=4;j++){
    const x=53+j*7.5;
    for(const u of [-3.47,3.47])b(x+u,.81,-141.7,.2,6.6,.21,ink);
    for(let i=0;i<6;i++)b(x,7.3+.12*i,-142+i*1.57,7.52,.22,1.61,i%2?'#227a82':chalk);
    for(let i=0;i<6;i++)for(let a=-3;a<=3;a++){
      const u=x+a,h=1+i*.49,z=-136-i;
      b(u,h,z,.85,.12,.61,(j+i)%2?red:'#32628c');
      b(u,h+.09,z-.29,.85,.47,.116,red);
    }
    person(x,-137,(j+9)%8,0,true,1.52);
  }
  for(const d of [-1,1]){
    b(53+d*38.26,2.48,-100,.138,.16,8,chalk);
    for(const a of [-1,1])b(53+d*38.26,.106,-100+a*3.91,.14,2.44,.14,chalk);
    for(let j=0;j<8;j++)b(53+d*38.86,.23+.28*j,-100,.023,.044,7.84,chalk);
    for(let j=-12;j<=12;j++)b(53+d*38.86,.11,-100+j*.324,.026,2.33,.031,chalk);
    for(let j of [-1,1])b(53+d*38.53,2.406,-100+j*3.9,.69,.066,.073,chalk);
  }
}
