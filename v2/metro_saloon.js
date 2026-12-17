// 近景按厦门地铁 1 号线不锈钢排椅、橙色端板、浅色顶灯做分件。
// 参考 https://commons.wikimedia.org/wiki/File:Xiamen_Metro_Line_1_Train_Interior.jpg
export function finishSaloon(ctx,parts,GB,spans,doors,HB) {
  const {THREE:T,cv,ctex}=ctx;
  const g=GB(),lit=GB(),art=GB();
  const frame='#455969',bright='#eef6fc',body='#a1afb9',orange='#f2672a';
  for(const s of [-1,1]){
    const box=(x,y,z,w,h,l,c,mesh=g)=>mesh.box(s*x-w/2,s*x+w/2,y-h/2,y+h/2,z-l/2,z+l/2,c);
    // 明暗相间的线脚，遮住门顶悬空缝。中央回风格栅、扶手卡箍。
    box(.395,2.135,0,.32,.016,19.2,'#c3cfd5');
    for(let j=0;j<4;j++)box(.285+.062*j,2.121,0,.022,.012,19.18,'#667a86');
    box(.647,2.122,0,.035,.022,19.22,body);
    for(let j=0;j<14;j++){
      const z=-8.71+j*1.342;
      box(.93,2.131,z,.49,.028,1.264,'#96a5ae');
      box(.93,2.112,z,.408,.013,1.208,'#ffffef',lit);
    }
    for(const z of doors){
      box(1.204,2.074,z,.064,.228,1.66,frame);
      for(const d of [-1,1]){
        box(1.261,1.375,z+.732*d,.014,.158,.091,'#de4337');
        box(1.25,1.375,z+.732*d,.01,.103,.012,'#fff5dc');
        box(1.25,1.375,z+.732*d,.01,.012,.062,'#fff5dc');
        box(.716,.004,z+d*.68,.42,.004,.031,orange);
      }
      box(1.107,.004,z,.235,.004,1.3,frame);
      for(let k=0;k<4;k++)box(1.036+k*.046,.007,z,.022,.003,1.27,bright);
    }
    for(const [a,b] of spans) {
      const z=(a+b)/2,w=b-a,n=w>3?2:1;
      const end0=a+(Math.abs(a)>HB-.01?.32:.20),end1=b-(Math.abs(b)>HB-.01?.32:.20);
      const l=end1-end0,mid=(end1+end0)/2;
      // 钢凳压边、靠背压筋、座下检修舱、爱心座橙色边线。
      box(1.04,.454,mid,.37,.014,l-.03,'#adbfcd');
      box(.877,.433,mid,.026,.048,l,'#8299ab');
      box(.862,.447,mid,.008,.009,l,bright);
      box(.995,.23,mid,.038,.337,l-.12,'#536979');
      for(let j=0;j<3;j++)box(.964,.131+.074*j,mid,.028,.035,l-.14,frame);
      for(const edge of [end0,end1]){
        box(.86,.264,edge,.024,.5,.07,orange);
        box(.86,.482,edge,.031,.024,.072,bright);
        g.cyl(.86*s,edge,.51,1.65,.018,'#8697a8',8);
      }
      for(let j=1;j<(w>3?6:4);j++){
        const pos=end0+l*j/(w>3?6:4);
        box(1.042,.465,pos,.326,.007,.009,'#7b92a3');
      }
      box(1.224,.931,mid,.026,.052,l-.08,'#a2b4c2');
      box(1.224,.966,mid,.022,.017,l-.08,bright);
      box(1.304,1.92,z,.024,.038,w-.35,frame);
      box(1.235,2.041,z,.062,.221,w-.36,frame);
      const banner=new T.PlaneGeometry(w-.42,.198).rotateY(-s*Math.PI/2).translate(s*1.201,2.041,z);
      art.put(banner,'#ffffff');
      for(let edge=a+.3;edge<b-.25;edge+=.3){
        box(.62,1.913,edge,.055,.048,.071,frame);
        box(.62,1.83,edge,.027,.116,.033,'#dee3da');
        box(.62,1.719,edge,.031,.034,.041,orange);
      }
      if(n===2){
        box(1.292,1.43,z,.019,.94,.169,frame);
        box(1.273,1.376,z,.018,.807,.088,'#e8ecf1');
      }
    }
  }
  for(const z of doors) {
    g.cyl(0,z,.0,.061,.068,frame);
    g.cyl(0,z,.065,.081,.052,bright);
    g.cyl(0,z,1.926,1.972,.03,orange);
  }
  // 地板贴合阴影和侧窗投射的光带，避免人物与物件失去接触。
  const [canvas,draw]=cv(512,1024);
  const fill=draw.createLinearGradient(0,0,512,0);
  for(const [u,c] of [[0,'#495768'],[.17,'#617183'],[.24,'#a9bac7'],[.33,'#9daebc'],[.5,'#8b9ba8'],[.69,'#a7bac8'],[.82,'#8194a6'],[1,'#455665']])fill.addColorStop(u,c);
  draw.fillStyle=fill;draw.fillRect(0,0,512,1024);
  for(const z of doors){
    const v=512-z*1024/(2*HB);
    draw.fillStyle='rgba(29,54,82,.14)';draw.fillRect(0,v-36,512,72);
    draw.fillStyle='rgba(214,226,232,.27)';draw.fillRect(0,v+31,512,2);
    for(const x of [0,256,512]){
      const grad=draw.createRadialGradient(x,v,0,x,v,47);
      grad.addColorStop(0,'#2036486a');grad.addColorStop(1,'#20364800');
      draw.fillStyle=grad;draw.fillRect(x-48,v-48,96,96);
    }
  }
  const ground=new T.PlaneGeometry(2.588,2*HB-.05).rotateX(-Math.PI/2).translate(0,.0015,0);
  const [paper,q]=cv(1024,96);
  q.fillStyle='#fff5df';q.fillRect(0,0,1024,96);
  for(let i=0;i<19;i++){
    q.fillStyle=['#6abbd0','#57aace','#368cb3'][i%3];
    const h=20+18*Math.sin(i*3.2+1);
    q.fillRect(448+i*31,77-h,29,h);
  }
  q.fillStyle='#247294';q.fillRect(435,75,589,21);
  q.fillStyle='#ff7337';q.beginPath();q.arc(867,29,22,0,7);q.fill();
  q.fillStyle='#0f4158';q.textBaseline='middle';q.font='bold 51px "Microsoft YaHei"';
  q.fillText('厦门 · 山海之间',26,48,398);
  for(const [geo,mat] of [
    [g.merge(),new T.MeshStandardMaterial({vertexColors:true,roughness:.51,side:T.DoubleSide})],
    [lit.merge(),new T.MeshBasicMaterial({vertexColors:true})],
    [art.merge(),new T.MeshBasicMaterial({map:ctex(paper,false)})],
    [ground,new T.MeshBasicMaterial({map:ctex(canvas,false)})],
  ]){
    mat.userData.noToy=true;
    parts.push({kind:'hi',geo,mat});
  }
}

export function tunnelLining(q) {
  // 干线地下区间仍是隧道，管片、电缆槽和沿线检修标记随列车掠过。
  for(let k=0;k<24;k++){
    const x=k*512/24;
    q.fillStyle='rgba(12,24,38,.39)';q.fillRect(x,0,1.8,245);
    q.fillStyle='rgba(125,161,179,.29)';q.fillRect(x+2,0,1.1,245);
    for(const y of [21,50,184,212]){
      q.fillStyle='#778797';q.fillRect(x+3,y,2,2);
    }
  }
  for(const y of [67,71,77,143,167,175,179]){
    q.fillStyle='#151d29';q.fillRect(0,y,512,3);
    q.fillStyle='#667480';q.fillRect(0,y,512,1);
  }
  q.fillStyle='#44675d';q.fillRect(354,91,44,18);
  q.fillStyle='#d9ffdf';q.font='bold 14px Arial';q.fillText('➜',364,105);
  for(let x=0;x<512;x+=64){
    q.fillStyle='#efd08d';q.fillRect(x,198,11,3);
  }
}
