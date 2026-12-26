import {freePix} from './freepix.js?v=1012';
// 数码体验店。室内机身、按键、充电座和样品包装合并，所有亮屏和价签共用一张图集。
let atlas;
function art(T) {
  if(atlas)return atlas;
  const canvas=document.createElement('canvas'); canvas.width=canvas.height=1536;
  const g=canvas.getContext('2d'),n=384;
  const fill=(x,y,w,h,c,r=0)=>{g.fillStyle=c;g.beginPath();g.roundRect(x,y,w,h,r);g.fill()};
  const text=(s,x,y,size,c='#fff')=>{g.fillStyle=c;g.font='bold '+size+'px "Microsoft YaHei",sans-serif';g.textAlign='center';g.fillText(s,x,y);};
  const colors=['#063471','#be4c44','#294676','#067878','#9fa6ee','#f9c142'];
  for(let i=0;i<16;i++){
    g.save();g.translate(i%4*n,Math.floor(i/4)*n);
    g.beginPath();g.rect(0,0,n,n);g.clip();
    if(i<8){
      const bg=g.createLinearGradient(12,0,345,384);
      const pal=[['#053060','#53e3df'],['#44347c','#ff996d'],['#112650','#419afa'],['#202c62','#e59cb1']][i%4];
      bg.addColorStop(0,pal[0]);bg.addColorStop(1,pal[1]);fill(0,0,n,n,bg);
      for(let j=0;j<6;j++){g.fillStyle=['#fce2a68c','#ef866a9e','#67b1ff71','#19385a68','#144d797d','#15214d61'][j];
        g.beginPath();g.moveTo(-10,150+j*32);g.bezierCurveTo(150,25+j*39,237,433-j*20,395,81+j*23);g.lineTo(397,401);g.lineTo(-12,401);g.fill();}
      if(i<4){
        text('鹭岛  ·  '+['午后','晚霞','晨光','夜色'][i],190,52,19);
        text(['14:25','18:30','08:12','21:03'][i],190,117,65);
        fill(35,304,314,51,'#effaff63',17);
        for(let j=0;j<5;j++){fill(61+j*57,312,36,35,colors[(j+i)%6],9);fill(70+j*57,321,16,16,'#ffffffce',6)}
      }else{
        text(['轻薄随行','捕捉日落','山海入镜','聆听潮汐'][i-4],192,188,52);
        text(['AIR   /   14','PRO   /   16','PAD   /   11','STUDIO   /   5'][i-4],192,229,21,'#ffebc6');
      }
    }else if(i<12){
      fill(0,0,n,n,'#faf7f0');text(['轻薄笔记本','海湾手机','绘图平板','无线耳机'][i-8],192,116,43,'#14283a');
      fill(37,160,310,6,'#da8342');text(['14 英寸','双镜头','11 英寸','主动降噪'][i-8],193,240,36,'#3d4955');
      text('体验样机',193,317,29,'#857a6d');
    }else{
      fill(0,0,n,n,'#fffaf6');
      const k=i-12;
      fill(97,44,190,218,colors[k],30);fill(112,57,59,44,'#182741',14);
      fill(145,110,100,90,'#ffffff6e',45);text(['晨雾蓝','珊瑚红','深海蓝','松石绿'][k],194,327,30,'#414556');
    }
    g.restore();
  }
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;freePix(map,'数码店屏');
  atlas=new T.MeshBasicMaterial({map,side:T.DoubleSide,toneMapped:false});atlas.userData.noFinish=atlas.userData.toy=true;return atlas;
}
export function digitalShowroom(o,F){
  if(new URLSearchParams(location.search).has('oldmalltech'))return false;
  const {T,D,hw,Hc}=o,{M}=F.sh, body=[],colors=[],pics=[],uv=[],tmp=new T.Color();
  // 桌面坐标 +z 向后。倾角在屏幕坐标中计算，铰链和玻璃共用同一条基线。
  const tone=new Map();
  function face(A,B,C,E,col,k=1) {
    if(!tone.has(col))tone.set(col,tmp.set(col).toArray());
    const [r,g,b]=tone.get(col);
    for(const v of [A,B,C,A,C,E]){body.push(...v);colors.push(r*k,g*k,b*k)}
  }
  const add=(p,w,h,d,col)=>{
    const a=p(-w/2,0,-d/2),b=p(w/2,0,-d/2),c=p(w/2,h,-d/2),e=p(-w/2,h,-d/2);
    const A=p(-w/2,0,d/2),B=p(w/2,0,d/2),C=p(w/2,h,d/2),E=p(-w/2,h,d/2);
    face(a,b,c,e,col,.78);face(e,c,C,E,col);face(A,E,C,B,col,.67);face(A,a,e,E,col,.62);face(b,B,C,c,col,.72);face(a,A,B,b,col,.46);
  };
  const box=(x,y,z,w,h,d,col)=>add((u,t,v)=>[x+u,y+t,z+v],w,h,d,col);
  function picture(p,w,h,tile){
    const i=tile%4,j=3-Math.floor(tile/4);
    for(const [u,v] of [[0,0],[0,1],[1,1],[0,0],[1,1],[1,0]]){
      pics.push(...p((.5-u)*w,v*h));uv.push((i+.012+.976*u)/4,(j+.012+.976*v)/4);
    }
  }
  const ink='#17202b',nickel='#cbd3d9',wood='#dfa96e',light='#fff0c9',milk='#f8f5ed';
  const tilted=(x,y,z,a)=>{const c=Math.cos(a),s=Math.sin(a);return (u,v,d=0)=>[x+u,y+c*v-s*d,z+s*v+c*d]};
  function unit(x,z,i,k){
    const w=[.386,.104,.218,.08][k],h=[.244,.203,.286,.13][k];
    const base=.92;
    box(x,base+.001,z,w+.06,.002,.286,'#be915f');
    box(x,base+.003,z,w+.032,.011,.25,k===0?nickel:'#fffdf9');
    if(k===0){
      box(x,base+.014,z+.023,w-.033,.003,.138,ink);
      for(let j=0;j<5;j++)for(let l=0;l<12;l++)
        box(x+(l-5.5)*.028,base+.016,z+.078-j*.027,.024,.004,.021,j===4?'#405364':'#304051');
      box(x,base+.014,z-.083,.132,.002,.056,'#adbcca');
      box(x,base+.016,z-.083,.127,.001,.051,nickel);
      box(x,base+.014,z+.112,w-.028,.013,.015,'#3c4551');
    }else if(k<3){
      box(x,base+.014,z+.062,.067,.14,.015,nickel);
      box(x,base+.014,z,.084,.03,.076,'#8694a2');
    }
    if(k===3){
      box(x,.934,z,.036,.269,.037,nickel);box(x,1.19,z,.091,.022,.057,ink);
      for(const sign of [-1,1]){
        const last=[x,1.223,z];for(let j=0;j<8;j++){
          const a=(j+1)*Math.PI/14,l=x+Math.sin(a)*sign*.106,y=1.117+.106*Math.cos(a);
          face([last[0],last[1]+.012,z-.023],[l,y+.012,z-.023],[l,y-.007,z-.023],[last[0],last[1]-.007,z-.023],ink);
          face([last[0],last[1]+.012,z-.023],[l,y+.012,z-.023],[l,y+.012,z+.023],[last[0],last[1]+.012,z+.023],'#42556b');
          last[0]=l;last[1]=y;
        }
        for(let j=0;j<12;j++){const p=(h,a)=>[x+sign*h,1.054+.063*Math.cos(a*.524),z+.054*Math.sin(a*.524)];
          face(p(.061,j),p(.061,j+1),p(.122,j+1),p(.122,j),j<4||j>9?'#344960':'#122134');
          face(p(.122,j),p(.122,j+1),[x+sign*.122,1.054,z],[x+sign*.122,1.054,z],nickel);}
      }
    }else{
      const p=tilted(x,k===0?.94:.973,z+(k===0?.112:-.037),k===0?.193:.368);
      add(p,w+.009,h+.009,.012,['#b1c3d1','#4d6986','#8a9ba9'][k]);
      add((a,b,d)=>p(a,b+.003,d-.006),w,h+.003,.003,ink);
      picture((u,t)=>p(u,t+.01,-.008),w-.012,h-.018,k===0?4+i%4:(i+k)%4);
      add((a,b,d)=>p(a,b+h-.008,d-.009),k===1?.025:.008,.004,.002,ink);
      if(k===2)box(x+.14,.936,z,.012,.009,.205,milk);
    }
    const p=tilted(x,.923,z-.318,.65);
    add(p,.145,.086,.009,'#7e6854');picture((a,b)=>p(a,b+.003,-.005),.139,.08,8+k);
  }
  F.floor(M.stone,-hw+.06,hw-.06,.06,D-.06,.012,1.2);
  for(const sign of [-1,1]){
    const x=sign*(hw-.25);
    box(x,0,D*.51,.29,2.89,D-1.45,'#f1e6d6');
    for(let j=0;j<5;j++){
      box(x-sign*.19,.445+j*.455,D*.51,.22,.042,D-1.53,wood);
      box(x-sign*.3,.437+j*.455,D*.51,.013,.019,D-1.54,light);
      for(let i=0;i<15;i++){
        const y=.49+j*.455,z=1.39+(D-2.66)*i/14;
        box(x-sign*.206,y,z,.095,.338,.237,milk);
        picture((u,v)=>[x-sign*.255,y+v,z-u*sign],.219,.322,12+(i+j)%4);
      }
    }
    o.blk(x,D*.51,.69,D-1.44);
  }
  box(0,.01,D-.25,2*hw-.92,3.18,.23,'#33495b');
  for(let i=0;i<4;i++){
    const w=(2*hw-1.65)/4,x=(i-1.5)*w,h=Math.min(w*.66,1.65);
    box(x,.69,D-.416,w-.054,h+.055,.12,ink);
    picture((a,b)=>[x+a,.715+b,D-.478],w-.102,h,i+4);
  }
  F.neon(o.S.name,0,Math.min(Hc-.56,2.855),D-.403,2.62,'#fff2c8');
  const span=Math.min(2.4,hw*.53),width=Math.min(3,hw*.62);
  for(const [x,z,w,row] of [[-span,3.6,width,[0,1,1,2,3]],[span,3.6,width,[3,2,1,1,0]],[0,6.4,Math.min(4.4,hw*1.1),[0,2,0,3,1,0]]]){
    for(const j of [-1,1]){
      box(x+j*(w/2-.2),.015,z,.18,.808,.799,wood);
      box(x+j*(w/2-.2),.014,z,.26,.046,.845,'#986d47');
    }
    box(x,.771,z,w-.11,.052,.932,'#8a562f');box(x,.823,z,w,.091,1,wood);box(x,.914,z,w,.006,1,'#ffe0b1');
    for(let j=0;j<row.length;j++)unit(x+w*((j+.5)/row.length-.5),z,j,row[j]);
    o.blk(x,z,w,1);
    for(const t of [-.31,.31]){
      box(x+w*t,Hc-.22,z,.006,.22,.006,ink);
    }
    box(x,Hc-.286,z,w*.72,.068,.14,ink);
    box(x,Hc-.292,z,w*.71,.009,.118,'#fffff1');
  }
  F.plant(hw-1.12,1.23,.94);
  F.counter(-hw+1.53,1.52,1.52,'#ffe4c3');
  const bake=(p,attr,key,size,mat)=>{
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(p,3));
    g.setAttribute(key,new T.Float32BufferAttribute(attr,size));
    const mesh=new T.Mesh(g,mat);mat.userData.toy=mat.userData.noFinish=true;mesh.name='体验台 · '+o.S.id;F.G.add(mesh);
  };
  bake(body,colors,'color',3,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,toneMapped:false}));
  bake(pics,uv,'uv',2,art(T));
  F.flush();return true;
}
