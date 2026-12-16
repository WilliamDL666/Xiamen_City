// 鼓新路上空。鼓座、檐口、门窗采用同一套极坐标，红穹顶的八根棱延伸到顶点。
const {PI,sin,cos,tan,abs}=Math;
const shell='#f2dcbc',limestone='#f8edd8',under='#bf9d78',amber='#ffe0a2',terra='#c86343';
function drum(q,h,r,H,n,c,g=0,cap=r){
  // 给塔身的正面留出完整的一跨。
  for(let i=0;i<n;i++){
    const a=(2*i-1)*PI/n,b=a+2*PI/n;
    q.face([[r*sin(a),h,r*cos(a)],[r*sin(b),h,r*cos(b)],[cap*sin(b),h+H,cap*cos(b)],[cap*sin(a),h+H,cap*cos(a)]],c,g);
  }
}
function rad(x,y,r,a){return [x+r*sin(a),y,r*cos(a)];}

export function redDome(q,fine){
  // 瓦坡围绕抬高的八角厅。砖墙顶的矮栏与瓦坡间保留一圈露台。
  q.box(0,16.994,0,51.72,.416,30.42,'#e7ac81',.18);
  q.box(0,17.226,0,50.55,.054,29.32,'#e2a179',.17);
  const z=13.04,x=23.16,H=17.26,R=20.36,D=x-z;
  for(const a of [-1,1]){
    q.face([[-x,H,z*a],[x,H,z*a],[D,R,0],[-D,R,0]],'#df7a42',.176);
    q.face([[D*a,R,0],[x*a,H,z],[x*a,H,-z]],'#d86e3e',.152);
    // 排瓦、斜脊和两端的坡顶老虎窗。
    for(let j=0;j<=37;j++){
      const v=j/38;
      const m=H+(R-H)*v,l=x-v*z;
      fine.beam([-l,m+.047,a*z*(1-v)],[l,m+.047,a*z*(1-v)],.045,'#b45530',.105);
      fine.beam([l*a,m+.047,z*(1-v)],[l*a,m+.047,-z*(1-v)],.045,'#c46230',.122);
    }
    for(const b of [-1,1])q.beam([x*a,H+.12,z*b],[D*a,R+.12,0],.21,terra,.17);
    for(let j=-22;j<=22;j++){
      let u=Math.min(x-abs(j),z);
      fine.beam([j,H+.048,z*a],[j,H+.048+(R-H)*u/z,(z-u)*a],.044,'#ed9e64',.164);
    }
    q.at(a*20.06,0,0,a*PI*.5);fine.at(a*20.06,0,0,a*PI*.5);
    q.box(0,18.34,0,4.55,.92,.93,shell,.22);
    q.box(0,18.39,.49,3.84,.46,.075,'#735340',.063);
    for(let i=-3;i<=3;i++)fine.box(i*.52,18.41,.559,.046,.508,.061,limestone,.31);
    q.box(0,18.821,0,4.83,.181,1.35,under,.26);
    q.face([[-2.49,18.88,.71],[2.49,18.88,.71],[0,19.57,.71]],limestone,.23);
    for(const b of [-1,1])q.face([[2.59*b,18.856,1.01],[0,19.61,1.01],[0,19.61,-3.08],[2.59*b,18.856,-3.08]],terra,.15);
    q.at();fine.at();
  }
  const lower=14.32,oct=8;
  drum(q,17.04,lower,3.681,oct,limestone,.273);
  for(const [y,r,h,c,g] of [[20.43,14.48,.153,under,.32],[20.596,14.62,.096,amber,.847],[20.68,14.75,.275,shell,.29],[20.94,14.56,.253,limestone,.26],[21.19,14.79,.092,under,.34]]){
    drum(q,y,r,h,oct,c,g);
  }
  for(let i=0;i<8;i++){
    const a=i*PI/4,r=lower*cos(PI/8);
    q.face([[0,21.074,0],rad(0,21.074,14.51,a-PI/8),rad(0,21.074,14.51,a+PI/8)],'#d99a78',.21);
    q.at(0,0,0,a);fine.at(0,0,0,a);
    for(const j of [-1,0,1]){
      if(i%4===2)continue;
      q.box(j*3.26,19.166,r+.065,1.518,1.839,.177,under,.155);
      q.box(j*3.26,19.23,r+.165,1.212,1.562,.044,i%2?'#7a5143':'#53352e',j===0?'#9d5c37':.08);
      q.box(j*3.26,18.277,r+.148,1.71,.139,.253,limestone,.27);
      for(let l=0;l<8;l++)fine.box(j*3.26,18.62+l*.184,r+.201,1.16,.053,.067,'#af7352',.11,-.003,-.18);
      fine.box(j*3.26,19.19,r+.244,.088,1.68,.046,'#b68867',.24);
    }
  }
  q.at();fine.at();
  // 十六扇半圆窗，窗间是细柱，屋脊每两扇一根。
  const n=16,B=21.183,radial=5.714,A=radial*cos(PI/n);
  drum(q,B-.166,radial,.486,n,under,.22);
  drum(q,B+.217,radial,4.519,n,'#eddbc4',.36);
  for(let i=0;i<n;i++){
    const a=i*PI/8;
    q.at(0,0,0,a);fine.at(0,0,0,a);
    q.box(0,B+2.274,A+.053,1.034,2.586,.081,'#423e42',i%3?'#f0b877':'#915236');
    q.box(0,B+.938,A+.147,1.34,.143,.36,shell,.31);
    for(const u of [-1,1]){
      q.box(u*.574,B+2.261,A+.131,.124,2.624,.18,under,.37);
      fine.box(u*.117,B+2.265,A+.121,.034,2.6,.052,'#7f5948',.111);
    }
    for(let j=0;j<6;j++){
      const pt=(k,r,d)=>[r*cos(k*PI/6),B+3.545+r*sin(k*PI/6),A+d];
      q.face([[0,B+3.542,A+.099],pt(j,.52,.099),pt(j+1,.52,.099)],'#463c39',i%3?'#f8d9a3':'#925635');
      q.beam(pt(j,.577,.118),pt(j+1,.577,.118),.134,under,.32);
    }
    for(const t of [1.96,2.91,3.53])fine.box(0,B+t,A+.14,1.052,.054,.06,'#7b5944',.157);
    q.pole(1.098,B+2.396,A+.014,.161,3.916,limestone,.38,7,.134);
    for(const h of [.46,4.27])q.box(1.098,B+h,A+.046,.462,.239,.426,limestone,.52);
  }
  q.at();fine.at();
  for(const [h,r,d,c,g] of [[.03,5.855,.138,under,.26],[.21,5.956,.176,limestone,.33],[4.441,5.892,.134,under,.28],[4.581,6.009,.135,amber,1.06],[4.701,6.1,.263,shell,.43],[4.961,6.06,.132,under,.26]]){
    drum(q,B+h,r,d,n,c,g);
  }
  const point=(i,j,dr=0)=>{const a=i*PI/16,v=j*PI/24;return rad(0,26.255+5.997*sin(v),(.141+5.791*cos(v)+dr),a);};
  for(let i=0;i<32;i++){
    for(let j=0;j<12;j++){
      q.face([point(i,j),point(i+1,j),point(i+1,j+1),point(i,j+1)],
        ['#982c33','#a43337','#a43236','#aa3638'][i%4],.18+.084*(1-j/12));
      if(i%4===0)q.beam(point(i,j,.039),point(i,j+1,.039),.086,'#c45a43',.38);
      if(j!==0)fine.beam(point(i,j,.021),point(i+1,j,.021),.028,'#892731',.12);
    }
    if(i%4===0)q.orb(...point(i,0,.021),.123,.096,.123,amber,1.17);
  }
  q.pole(0,32.412,0,.291,.432,'#81433e',.196,9,.112);
  q.pole(0,33.617,0,.043,2.42,'#614d43',.113,6);
  q.orb(0,32.87,0,.146,.146,.146,'#c78941',.38,1);
}
