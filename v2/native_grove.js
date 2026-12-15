// 厦门常见的高杆棕榈与榕冠。同一批里的树共用合批几何和顶点色。
export function palm(q,x,y,z,h=10,seed=0,thin=false){
  const {pole,orb,face,beam}=q,top=y+h,r=h*.022;
  pole(x,y+.39*h,z,r*1.16,.786*h,'#b4ab91',.108,9,r*.81);
  pole(x,y+.84*h,z,r*.92,.132*h,'#90966b',.105,8,r);
  pole(x,y+.946*h,z,r,.116*h,'#6e8d49',.093,8,r*.704);
  pole(x,y+.061*h,z,r*1.87,.13*h,'#98917c',.078,9,r*1.1);
  for(let i=0;i<4;i++){
    const t=.77-i*.039;
    pole(x,y+t*h,z,r*.977,.046,'#716f58',.071,9);
  }
  const n=thin?10:14;
  for(let j=0;j<n;j++){
    const t=j/(n-1),a=j*2.4+seed,c=Math.cos(a),s=Math.sin(a);
    const len=(.31-.16*t*t)*h*(1+.125*Math.sin(seed+j));
    const col=j%3===0?'#6b9936':t<.4?'#20663c':t<.8?'#428937':'#82ad40';
    const p=(k,d=0)=>{
      const u=len*k,w=h*.046*Math.sin(k*Math.PI)*d;
      return [x+u*c-s*w,top+h*(k*(.124+.286*t)-k*k*(.313-.13*t))-.41*Math.abs(w),z+u*s+c*w];
    };
    for(let i=0;i<4;i++){
      const a=p(i*.25),b=p(i*.25+.25);
      for(const d of [-1,1]){
        const c=p(i*.25+.073,d*.84),e=p(i*.25+.266,d);
        face([a,b,e,c],d<0?col:(i<2?'#43813f':'#39793b'),.128);
      }
    }
    if(!thin&&j<6){
      beam([x,top-.14,z],p(.35),.058,'#7c923e',.13);
      orb(x+.293*c,top-.419,z+.293*s,.154,.228,.171,j%2?'#a89944':'#705c33',.147);
    }
  }
}
export function banyan(q,x,y,z,h,seed=0){
  const {beam,orb,pole}=q;
  pole(x,y+h*.29,z,h*.067,h*.591,'#65513f',.127,8,h*.035);
  const leaves=['#206947','#397d3a','#427f44','#176144','#629338'];
  for(let j=0;j<7;j++){
    const a=j*2.4+seed,c=Math.cos(a),s=Math.sin(a),f=.78+.23*Math.sin(j*33+seed),
      r=j===6 ? .06:.35*f,tx=x+h*c*r,tz=z+h*s*r,ty=y+h*(j===6 ? .964:.648+.09*f);
    beam([x,y+h*.351,z],[tx,ty,tz],.032*h,'#756041',.147);
    orb(tx,ty,tz,h*.321*f,h*.243*f,h*.32*f,leaves[(j+2)%5],.155,1);
    for(let k=0;k<3;k++){
      const w=a+2*k;
      orb(tx+.182*h*Math.cos(w),ty+.112*h,tz+.165*h*Math.sin(w),.177*h,.134*h,.18*h,leaves[(k+j)%5],.212);
    }
  }
}
