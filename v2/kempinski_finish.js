// 凯宾斯基公共区饰面。地面投影和天花灯晕烘入本层贴图，不增加实时灯。
export function applyFinishes(T,room,f,id){
  const {a,d,w,h}=f,tau=2*Math.PI;
  let seed=7823+id;
  const rand=()=>((seed=seed*48271%2147483647)/2147483647);
  const paints=new Map();
  function paint(name,X,Y,W,H,canvasWidth,canvasHeight,make,axis=0){
    let m=paints.get(name);
    if(!m){
      const cv=document.createElement('canvas');cv.width=canvasWidth;cv.height=canvasHeight;
      const g=cv.getContext('2d');make(g,cv.width,cv.height);
      const tex=new T.CanvasTexture(cv);tex.anisotropy=8;tex.colorSpace=T.SRGBColorSpace;
      m=new T.MeshBasicMaterial({map:tex,toneMapped:false});m.userData.noToy=true;paints.set(name,m);
    }
    const geo=new T.PlaneGeometry(W,H);
    if(axis===0)geo.rotateX(-Math.PI/2);else if(axis===2)geo.rotateX(Math.PI/2);else geo.rotateY(axis*Math.PI/2);
    const mesh=new T.Mesh(geo,m);mesh.position.set(X,Y,(a+d)/2);room.add(mesh);
    return mesh;
  }
  const gold='#d8a65e',dark='#593030',bone='#ffedc5';
  function glow(g,x,y,rx,ry,c1,c2){
    g.save();g.translate(x,y);g.scale(rx,ry);
    const grad=g.createRadialGradient(0,0,0,0,0,1);grad.addColorStop(0,c1);grad.addColorStop(1,c2);
    g.fillStyle=grad;g.fillRect(-1,-1,2,2);g.restore();
  }
  function border(g,W,H,n,weight,col){
    g.lineWidth=weight;g.strokeStyle=col;g.strokeRect(n,n,W-2*n,H-2*n);
  }
  function rosette(g,x,z,r,c){
    g.save();g.translate(x,z);g.fillStyle=c;
    for(let i=0;i<8;i++){
      g.rotate(tau/8);g.beginPath();g.moveTo(0,0);g.lineTo(-r*.17,r*.42);
      g.lineTo(0,r*(i%2?.86:1));g.lineTo(r*.17,r*.42);g.closePath();g.fill();
    }
    g.restore();
  }
  function carpet(x,z,W,H,col){
    const rug=paint('地毯'+col,x,.061,W,H,704,544,(g,u,v)=>{
      g.fillStyle=col;g.fillRect(0,0,u,v);
      for(let i=0;i<19;i++)for(let j=0;j<15;j++){
        const l=i*41+(j%2?20:0),r=j*37;
        rosette(g,l,r,i%3===0?15:12,'rgba(255,211,131,.23)');
      }
      for(const [n,s,c] of [[11,21,dark],[16,4,gold],[27,14,'#a56443'],[38,3,bone],[45,3,gold]])border(g,u,v,n,s,c);
      for(let j=0;j<22;j++)for(let i=0;i<17;i++)if(i===0||i===16||!j||j===21){
        rosette(g,28+30.87*j,28+30.56*i,7.5,bone);
      }
      for(let i=0;i<v;i+=3){g.fillStyle='rgba(22,10,25,.105)';g.fillRect(0,i,u,1);}
      glow(g,u*.5,v*.5,u*.31,v*.37,'rgba(19,6,23,.68)','rgba(19,6,23,0)');
    });
    rug.position.z=z;
  }
  paint('藻井',0,h-.008,2*w,d-a,768,480,(g,u,v)=>{
    g.fillStyle=id===2?'#cbad85':'#dbb58f';g.fillRect(0,0,u,v);
    const size=id===2?16:32;
    for(let j=0;j<v;j+=size)for(let i=0;i<u;i+=size){
      g.fillStyle=rand()<.2?'#f0d7af':'#eed0a9';g.fillRect(i,j,size-.6,size-.6);
    }
    for(let j=0;j<v;j+=57)for(let i=0;i<u;i+=73)glow(g,i+30,j+24,54,60,'rgba(255,254,233,.86)','rgba(255,216,151,0)');
    for(const [n,s,c] of [[9,17,'#96502d'],[20,5,'#ffd88f'],[24,3,'#fffad6'],[29,3,'#b7784e']])border(g,u,v,n,s,c);
  },2);
  if(id===2){
    paint('池底',0,.201,24.996,8.71,1024,384,(g,u,v)=>{
      g.fillStyle='#1e8394';g.fillRect(0,0,u,v);
      for(let j=0;j<v;j+=11)for(let i=0;i<u;i+=11){
        g.fillStyle=['#238d99','#2b96a9','#2e95a2','#258fa1'][Math.floor(rand()*4)];
        g.fillRect(i,j,10,10);
      }
      for(let i=0;i<4;i++){
        g.fillStyle='#135776';g.fillRect(48,45+i*96,u-96,6);g.fillRect(48,26+i*96,5,44);g.fillRect(u-53,26+i*96,5,44);
      }
      const point=(x,y)=>[x+7*Math.sin(y*.087+x*.103)+7*Math.cos(x*.05-y*.07),y+6*Math.sin(x*.121+y*.053)];
      for(let j=-1;j<23;j++)for(let i=-1;i<54;i++){
        const x=i*21,y=j*19;
        g.strokeStyle='rgba(178,252,242,'+(.11+rand()*.33)+')';g.lineWidth=.5+rand()*1.65;
        g.beginPath();g.moveTo(...point(x,y));g.lineTo(...point(x+21,y));g.lineTo(...point(x+21,y+19));g.stroke();
      }
      for(let n=0;n<11;n++)glow(g,n*115,v-12,94,235,'rgba(187,245,255,.45)','rgba(174,255,255,0)');
      for(let i=0;i<32;i++)border(g,u,v,i,1,'rgba(13,48,80,'+(.45*(1-i/32))+')');
    }).position.z=19.71;
  }
  return {carpet,glow,rosette};
}
