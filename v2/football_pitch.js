// 比赛层与体育中心的草坪、球门、弯道看台同坐标。场外时不保留纹理和实例。
export function venue(T,root) {
  let seed=802;
  const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  function board(w,h,paint){
    const c=document.createElement('canvas');c.width=w;c.height=h;
    paint(c.getContext('2d'),w,h);
    const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;return map;
  }
  const pitch=board(2120,1380,(q,w,h)=>{
    for(let n=0;n<16;n++){
      const x=w*n/16;
      q.fillStyle=n%2?'#57a853':'#4c994e';q.fillRect(x,0,w/16+1,h);
    }
    for(let n=0;n<165000;n++){
      q.fillStyle=rand()<.6?'#10492714':'#fdf59724';
      q.fillRect(rand()*w,rand()*h,1.4,rand()*6+.6);
    }
    const light=q.createLinearGradient(0,0,w*.22,h);
    light.addColorStop(0,'#e5dd7526');light.addColorStop(.42,'#e1cf730f');light.addColorStop(1,'#13455b38');
    q.fillStyle=light;q.fillRect(0,0,w,h);
    q.translate(w/2,h/2);q.scale(20,20);q.lineWidth=.145;
    q.strokeStyle=q.fillStyle='#ffffec';
    const pi=Math.PI;
    function arc(x,y,r,a=0,b=pi*2,dot=false){
      q.beginPath();q.arc(x,y,r,a,b);if(dot)q.fill();else q.stroke();
    }
    q.strokeRect(-52.5,-34,105,68);q.fillRect(-.076,-34,.152,68);
    arc(0,0,9.15);arc(0,0,.2,0,2*pi,true);
    for(const s of [1,-1]){
      q.save();q.scale(s,1);
      q.strokeRect(36,-20.16,16.5,40.32);q.strokeRect(47,-9.16,5.5,18.32);
      const a=Math.acos(5.5/9.15);
      arc(41.5,0,9.15,pi-a,pi+a);arc(41.5,0,.18,0,2*pi,true);
      arc(52.5,-34,1,pi/2,pi);arc(52.5,34,1,pi,pi*1.5);
      q.restore();
    }
  });
  const turf=new T.Mesh(new T.PlaneGeometry(106,69).rotateX(-Math.PI/2),new T.MeshStandardMaterial({map:pitch,roughness:1}));
  turf.material.userData.noToy=true;
  turf.receiveShadow=true;
  turf.position.y=-.014;root.add(turf);
  const ad=board(1024,88,(q,w,h)=>{
    q.fillStyle='#122d49';q.fillRect(0,0,w,h);
    for(let i=0;i<14;i++){
      q.fillStyle=i%3?'#ff813b':'#00c4ca';
      q.beginPath();q.moveTo(24*i,h);q.lineTo(24*i+63,0);q.lineTo(24*i+80,0);q.lineTo(24*i+17,h);q.fill();
    }
    q.textAlign='center';q.fillStyle='#fff1d5';q.font='900 48px "Microsoft YaHei"';
    q.fillText('鹭 岛 足 球 联 赛    /    XIAMEN',695,62);
  });
  const strips=new T.InstancedMesh(new T.PlaneGeometry(11.7,1),new T.MeshBasicMaterial({map:ad}),12);
  const tmp=new T.Object3D();
  let n=0;
  // 避开近边线视野，给摄影机留出退让空间。
  for(let i=-4;i<=4;i++){
    tmp.position.set(i*11.87,.51,-36);tmp.updateMatrix();strips.setMatrixAt(n++,tmp.matrix);
  }
  strips.count=n;root.add(strips);
  // 利用看台的实际下沿、台阶间距与高差批绘观众。
  const crowd=new T.InstancedMesh(new T.IcosahedronGeometry(.3,0),new T.MeshStandardMaterial({roughness:.93}),18000);
  const palette=['#ff8843','#fff1d1','#3a5991','#f4cb4a','#de4a28','#f0f8ef','#185773'];
  const color=new T.Color();
  n=0;
  for(let i=0;i<32;i++)for(let along=-109;along<=109;along+=.91){
    const radius=48.76+(.5+i)*.9;
    const a=Math.max(0,Math.abs(along)-42.195)/48.76;
    const x=a?Math.sign(along)*(42.195+radius*Math.sin(a)):along;
    const side=radius*Math.cos(a);
    if(rand()<.18||Math.abs(along)%12<1.25||x*x/10609+side*side/8649>.96)continue;
    const y=(i+1)*.45;
    tmp.position.set(x,y+.46,-side);
    tmp.scale.set(1.12,1.67,.92);
    tmp.updateMatrix();crowd.setMatrixAt(n,tmp.matrix);crowd.setColorAt(n++,color.set(palette[Math.floor(rand()*palette.length)]));
    tmp.position.y+=.52;
    tmp.scale.setScalar(.78);
    tmp.updateMatrix();crowd.setMatrixAt(n,tmp.matrix);crowd.setColorAt(n++,color.set(rand()>.3?'#422c2a':'#c9875e'));
  }
  crowd.count=n;root.add(crowd);
  return ()=>{pitch.dispose();ad.dispose()};
}
