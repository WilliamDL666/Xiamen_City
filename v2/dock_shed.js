// 厦门老工业建筑共用构件。布置保留成组跨度、屋面高侧窗、红砖山墙和装卸台尺度。
// 可沿街改变长度、跨度数、屋面形式，窗格和管道只在近处绘制。
const si=Math.PI,iron=0x2c4149,green=0x376469,paper=0xefe1b8,pane=0x378392;
function gutter(q,x,y,z,dir){
  q.pole(x,(y+2)/2,z,.083,y-2,iron,.235,8);
  q.beam([x,y-.32,z],[x,y-.079,z+dir*.25],.115,iron,.2);
  for(let j=3;j<y;j+=2.409)q.pole(x,j,z,.106,.066,0x8f9b92,.21,8);
}
function highLights(q,f,x,y,z,w,h,side,key,clay){
  q.box(x,y,z,w+.37,h+.22,.196,clay,.162);
  q.box(x,y,z+.112*side,w,h,.095,pane,key?'#ffc476':'#236282');
  q.box(x,y-h/2-.12,z+side*.062,w+.47,.151,.545,paper,.237);
  q.box(x,y+h/2+.12,z+side*.062,w+.4,.177,.362,paper,.214);
  for(const s of [-1,1])q.box(x+s*w/2,y,z+side*.169,.087,h,.092,iron,.22);
  for(let k=1;k<5;k++)f.box(x+w*(k*.2-.5),y,z+.153*side,.061,h,.082,iron,.229);
  for(let k=1;k<3;k++)q.box(x,y+h*(k/3-.5),z+.168*side,w,.067,.076,green,.145);
  if(key)f.box(x,y+h*.21,z+.187*side,w*.792,.037,.034,0xffecb7,1.18);
}
export function shed(k,{x,z,w,d,h,n,clay=0xb45b40,trim=green,saw=false,style=0,title='',sub='',base=2}){
  const {q,fine:f,stop,sign}=k,y=base+h;
  const span=w/n;
  q.box(x,base+h/2-.076,z,w,h+.152,d,clay,.126);
  stop(x,z,w,d,base-.41,y+.88);
  q.box(x,base+.57,z,w+.081,1.169,d+.062,0x786961,.173);
  for(const s of [-1,1]){
    const Z=z+d*s/2;
    q.box(x,y-.199,Z,w+.513,.263,.423,paper,.223);
    q.box(x,base+3.935,Z,w+.29,.168,.311,paper,.163);
    for(let j=0;j<=n;j++){
      const a=x+w*(j/n-.5);
      q.box(a,(y+base)*.5,Z,.286,h,.246,style===1?paper:0x833c2b,.146);
      if(j%3===0)gutter(f,a,y-.174,Z+s*.246,s);
      if(j===n)continue;
      const X=a+span/2;
      if(h>6.6)highLights(q,f,X,base+h-1.85,Z,span*.717,1.96,s,(j+style)%3!==1,clay);
      const bay=j===(style===1?1:Math.floor(n/2))||(style===3&&j%2===0);
      if(!bay)highLights(q,f,X,base+2.44,Z,span*.651,1.845,s,j%5!==3,clay);
      else{
        const a=span*.879;
        q.box(X,base+1.86,Z+s*.07,a,3.72,.21,trim,.2);
        q.box(X,base+2.89,Z+s*.174,a-.19,1.11,.056,0x347684,'#d39748');
        for(let l=1;l<6;l++)f.box(X+a*(l/6-.5),base+1.875,Z+s*.203,.096,3.637,.056,iron,.147);
        f.box(X,base+1.635,Z+s*.237,a,.071,.065,iron,.186);
        for(let l of [-1,1])f.box(X+.106*l,base+1.297,Z+s*.245,.048,.462,.062,paper,.278);
        q.box(X,base+3.802,Z+s*.952,a+.666,.182,2.112,trim,.242,0,s*.074);
        q.box(X,base+3.671,Z+s*1.972,a+.661,.04,.082,0xffcc8d,.751);
        for(const l of [-1,1])q.beam([X+l*a*.478,base+4.766,Z+s*.18],[X+l*a*.478,base+3.817,Z+s*1.856],.056,iron,.2);
      }
      for(let m=0;m<9;m++){
        const dy=(j*13+m*7)%13*.237;
        const U=X-(-.5+((m*71+j*5)%17)/16)*span*.784;
        if(!bay&&dy<.846)f.box(U,base+1.182+dy*.22,Z+s*.039,.35,.11,.097,m%2?0xd78659:0xa95541,.153);
        f.box(U,y-.44-.145*(m%2),Z+s*.041,.39,.108,.12,m%2?0x98412f:0xe59864,.146);
      }
    }
    if(title)sign(x,base+h-.876,Z+s*.233,Math.min(11,w*.808),1.304,title,sub,style%2?'#9c3c2a':'#204644','#fff1bb',s===1?0:si);
    if(!saw){
      const rise=Math.min(d*.234,2.955);
      const edgeX=x+s*w/2;
      q.face([[edgeX,y-.05,z-d/2],[edgeX,y+rise,z],[edgeX,y-.05,z+d/2]],clay,.211);
      q.box(x,y+rise*.5,z+s*d/4,w+.826,.173,Math.hypot(d/2,rise)+.516,style===2?0xb25236:0x406165,.171,0,s*Math.atan2(rise,d/2));
      q.box(x,y+rise+.1,z,w+.821,.194,.297,trim,.145);
      for(let j=-1;j<=1;j+=2)q.beam([edgeX,y+rise,z],[edgeX,y,z+j*(d/2+.218)],.245,paper,.221);
      for(let j=0;j<=n;j++)f.beam([x+w*(j/n-.5),y+rise+.098,z],[x+w*(j/n-.5),y+.089,z+s*(d/2+.224)],.076,0x747976,.151);
    }
  }
  if(saw)for(let i=0;i<n;i++){
    const X=x-w/2+i*span,rise=span*.271;
    q.box(X+span/2,y+rise*.5,z,Math.hypot(span,rise)+.17,.173,d+.672,trim,.202,0,0,Math.atan2(rise,span));
    q.box(X+span,y+rise*.5,z,.113,rise,d,pane,'#c78456');
    for(let k=-d/2;k<d/2;k+=1.861)f.box(X+span,y+rise*.5,z+k,.176,rise,.076,iron,.15);
    for(const s of [-1,1]){
      const Z=z+s*d*.5;
      q.face([[X,y-.013,Z],[X+span,y-.013,Z],[X+span,y+rise,Z]],style===3?paper:clay,.197);
      q.beam([X,y,Z],[X+span,y+rise,Z],.147,paper,.24);
    }
  }
  // 短边圆窗、裸露管线和灯具，遮雨檐下有光带。
  for(let s of [-1,1]){
    const X=x+s*(w*.5+.017),H=base+h*.697;
    for(let j of [-1,0,1]){
      const z2=z+j*d*.296;
      q.pole(X,H,z2,.847,.184,paper,.204,16,.847,0,si/2);
      q.pole(X+.086*s,H,z2,.677,.122,pane,j?'#185775':'#ffba65',16,.677,0,si/2);
      for(let a=0;a<2;a++)f.box(X+.161*s,H,z2,.065,a?1.356:.068,a?.066:1.356,iron,.168);
    }
    f.beam([X+s*.211,base+.996,z-d/2],[X+s*.211,base+.996,z+d/2],.112,trim,.181);
  }
}

export function bulbs(q,f,[x,y,z],[u,v,w],n=10,drop=.56){
  const knot=t=>[x+(u-x)*t,y+(v-y)*t-drop*Math.sin(t*si),z+(w-z)*t];
  for(let j=0;j<n;j++){
    const a=knot(j/n),b=knot((j+1)/n),[x0,y0,z0]=knot((j+.5)/n);
    q.beam(a,b,.023,iron,.18);
    f.pole(x0,y0-.099,z0,.022,.183,iron,.15,6);
    q.orb(x0,y0-.223,z0,.09,.111,.09,j%3?0xffca68:0xfff2d8,2.796);
  }
}
