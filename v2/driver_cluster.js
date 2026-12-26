// 复用车模已有的两块屏。全车库共用一张小表盘，坐进驾驶位且显示值改变才重画。
export function driverCluster(T){
  const panel=document.createElement('canvas');panel.width=512;panel.height=176;
  const c=panel.getContext('2d'), map=new T.CanvasTexture(panel);
  map.colorSpace=T.SRGBColorSpace;map.generateMipmaps=false;map.minFilter=T.LinearFilter;
  const material=new T.MeshBasicMaterial({map,side:T.DoubleSide,toneMapped:false});
  const seen=new WeakSet();
  function fit(model){
    if(!model?.interior||model.saloon||seen.has(model))return;
    seen.add(model);
    model.interior.traverse(o=>{
      if(!o.isMesh||o.material?.name!=='i_gauge')return;
      const g=o.geometry.clone(),p=g.attributes.position;g.computeBoundingBox();
      const {min,max}=g.boundingBox,a=new Float32Array(2*p.count);
      for(let i=0;i<p.count;i++){
        a[2*i]=(max.x-p.getX(i))/Math.max(.001,max.x-min.x);
        a[2*i+1]=(p.getY(i)-min.y)/Math.max(.001,max.y-min.y);
      }
      g.setAttribute('uv',new T.BufferAttribute(a,2));o.geometry=g;o.material=material;
    });
  }
  let last='',time=0;
  function draw(v,dt){
    time-=dt;if(time>0)return;
    const speed=Math.round(Math.abs(v)*3.6),gear=v<-.08?'R':speed?'D':'P';
    if(last===gear+speed)return;
    last=gear+speed;time=.091;
    const grad=c.createLinearGradient(0,0,0,176);
    grad.addColorStop(0,'#234c68');grad.addColorStop(.6,'#0b1f32');grad.addColorStop(1,'#071522');
    c.fillStyle=grad;c.fillRect(0,0,512,176);
    for(const x of [112,400]){
      const angle=k=>Math.PI*(.81+1.38*k);
      function arc(to,color,width){
        c.beginPath();c.arc(x,108,77,angle(0),angle(to));
        c.lineWidth=width;c.strokeStyle=color;c.stroke();
      }
      arc(1,'#4b7185',8);arc(Math.min(1,speed/(x===112?180:132)),x===112?'#59ecdc':'#ffad60',9);
      for(let i=0;i<=24;i++){
        c.save();c.translate(x,108);c.rotate(angle(i/24));c.fillStyle='#d4ebf0';
        c.fillRect(i%4?65:57,-1.5,i%4?4:11,3);c.restore();
      }
    }
    function label(x,y,s,word,ink='#f5ffff'){
      c.fillStyle=ink;c.textAlign='center';c.font='bold '+s+'px sans-serif';c.fillText(word,x,y);
    }
    label(256,96,76,String(speed));label(256,128,20,'km/h','#bad3dc');
    label(112,121,56,gear,'#70ecd8');label(400,116,28,'AUTO','#ffc37e');
    map.needsUpdate=true;
  }
  return {fit,draw};
}
