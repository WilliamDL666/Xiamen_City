// 岛北街具。路边设施在生成时即按避让包络选址，朝 +v 的一面朝向道路。
// 一个区块共用一个标牌批次、一组几何，夜间路灯使用共享灯池，无额外实时光源。
import {kitchen} from './retail_food.js?v=1012';
const names=['鹭岛便利','闽南小馆','海风咖啡','鲜果集市','沙茶面','五缘书屋','社区服务','行李寄存','公共候车亭'];
const tints=['#266e68','#af4725','#375067','#89a539','#e19035','#316fa1','#466a74','#437c89','#287580'];
export function streetKit(ctx,stop,district,street){
  const T=ctx.THREE,night=ctx.U.uNight;
  const atlas=document.createElement('canvas');atlas.width=512;atlas.height=2048;
  const g=atlas.getContext('2d');
  g.font='bold 57px "Microsoft Yahei", sans-serif';g.textBaseline='middle';g.textAlign='center';
  for(let j=0;j<names.length;j++){
    g.fillStyle=tints[j];g.fillRect(0,j*108,512,108);g.fillStyle='#fff3ce';
    g.fillRect(15,j*108+9,482,3);g.fillRect(15,j*108+94,482,3);g.fillText(names[j],256,j*108+55);
    if(j===8)continue;
    // 橱窗折射、灯光、货架随店别变化，玻璃外由几何窗框和门扇压边。
    g.save();g.translate(0,1024+128*j);
    const light=g.createLinearGradient(0,0,0,128);
    light.addColorStop(0,'#ac7544');light.addColorStop(.46,'#f9da9d');light.addColorStop(1,'#9d786a');
    g.fillStyle=light;g.fillRect(0,0,512,128);
    for(let i=0;i<6;i++){
      g.fillStyle='#fff7c2';g.fillRect(i*86+30,7,28,5);
      if(i===2||i===3)continue;
      const l=i*86+8;
      g.fillStyle='#78553f';g.fillRect(l,29,65,78);
      for(let row=0;row<3;row++){
        for(let item=0;item<7;item++){
          const n=(item*13+row*19+j*11+i)%6;
          g.fillStyle=['#d4e6a4','#efb47a','#de7e55','#fff3da','#8ca4b4','#579b89'][n];
          g.fillRect(l+3+item*8.6,33+row*23+n,7,18-n);
        }
        g.fillStyle='#ffd898';g.fillRect(l,51+row*23,65,3);
      }
    }
    g.fillStyle='#995642';g.fillRect(192,67,128,36);g.fillStyle='#edc6a1';g.fillRect(183,63,148,7);
    g.fillStyle='#39709355';g.fillRect(0,0,512,128);
    g.fillStyle='#c3ecff44';g.transform(1,0,-.6,1,0,0);
    for(const x of [64,215,413]){g.fillRect(x,0,30,128);g.fillRect(x+37,0,7,128);}
    g.restore();
  }
  const tex=new T.CanvasTexture(atlas);tex.colorSpace=T.SRGBColorSpace;
  const text=new T.MeshBasicMaterial({map:tex,side:T.DoubleSide,toneMapped:false});
  const lamp=new T.MeshBasicMaterial({color:'#ffefbe',toneMapped:false});
  const disk=new T.PlaneGeometry(15,13),glow=new T.ShaderMaterial({
    transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{night},
    vertexShader:'varying vec2 v;void main(){v=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}',
    fragmentShader:'varying vec2 v;uniform float night;void main(){float d=max(0.,1.-dot(v,v));gl_FragColor=vec4(1.,.62,.28,d*d*.28*night);}'
  });
  for(const q of street){
    const [x,z,a,k]=q,c=district(x,z);
    (c.street??=[]).push(q);
    if(k===0)continue;
    const w=k===1?7.8:k===2?4.25:9.76,d=k===1?.71:k===2?1:4.62;
    const co=Math.cos(a),si=Math.sin(a);
    const ring=[[-w,-d],[w,-d],[w,d],[-w,d]].map(([u,v])=>[x+u*co+v*si,z-u*si+v*co]);
    stop(ring,[0,3.19,5.15,7.35][k]);
    if(k===3){ctx.northBuildings.push([...ring,ring[0]]);(c.shops??=[]).push(q);}
  }
  function add(c,paint){
    const signs=[],uv=[],m=new T.Matrix4(),q=kitchen(T),bright=kitchen(T);
    const pools=new T.InstancedMesh(disk,glow,c.street.length);
    let count=0;
    for(const [x,z,a,k] of c.street){
      const co=Math.cos(a),si=Math.sin(a),point=(u,y,v)=>[x+u*co+v*si,y+2,z-u*si+v*co];
      const box=(u,y,v,w,h,d,col)=>q.box(...point(u,y,v),w,h,d,col,a);
      const sign=(u,y,v,w,h,j)=>{
        for(const [l,t]of [[0,0],[1,0],[1,1],[0,0],[1,1],[0,1]]){
          signs.push(...point(u+(l-.5)*w,y+t*h,v));
          uv.push(.01+.98*l,1-(j<9?j*108+105-102*t:1024+(j-9)*128+125-122*t)/2048);
        }
      };
      if(k===0){
        const hi=8.65;
        box(0,0,0,.31,.9,.31,'#395666');box(0,.9,0,.132,hi-.9,.132,'#526c79');
        box(0,hi-.16,1.68,.145,.172,3.48,'#556b79');box(0,hi-.28,3.58,.56,.25,1.7,'#557487');
        bright.box(...point(0,hi-.35,3.58),.52,.11,1.52,'#fff2cc',a);
        if(z+co*4.97<-7967)pools.setMatrixAt(count++,m.makeRotationX(-Math.PI/2).setPosition(...point(0,.103,4.97)));
      }else if(k===1){
        box(0,0,0,15.9,.34,1.64,'#b2baa7');box(0,.34,0,15.54,.57,1.43,'#558743');
        box(0,.83,0,15.42,.17,1.29,'#85ac4e');
        for(let i=-1;i<=1;i++)box(7.79*i,0,0,.31,1.28,1.67,'#d3c9b9');
        if(x%3<1)box(0,.997,0,14.9,.12,.57,'#e89883');
        else box(0,1.13,-.52,15.73,.073,.094,'#355579');
      }else if(k===2){
        box(0,.02,0,9,.16,2.91,'#c1ada1');box(0,.17,-1,8.56,2.39,.063,'#70a0b3');
        for(const u of [-4.12,0,4.12])box(u,.15,-.88,.14,2.76,.15,'#174754');
        box(0,2.79,0,9.42,.21,3.12,'#267177');box(0,2.63,1.4,9.25,.17,.24,'#ffdd9f');
        sign(0,2.02,-.824,4.2,.76,8);
        for(const u of [-2.4,2.4]){
          box(u,.52,0,3.46,.12,.52,'#c58751');
          for(const side of [-1,1])box(u+1.3*side,.18,0,.18,.38,.54,'#245363');
        }
      }else{
        const id=Math.abs(Math.round(x*17+z))%8;
        box(0,0,0,20,.15,11.7,'#c5b9aa');
        box(0,.25,4.37,19.28,3.14,.18,'#417387');
        for(let j=-4;j<=4;j++)box(j*2.36,.17,4.51,j%2?.102:.25,3.48,.23,j%2?'#376475':'#f2dbb4');
        for(const t of [-1,1]){
          const u=t*4.77,j=(id+(t>0?3:0))%8;
          box(u,3.51,4.41,9.29,.98,.23,tints[j]);
          sign(u,3.54,4.54,5.04,.92,j);
          sign(u,.23,4.48,9.36,2.91,j+9);
          box(u,3.22,4.97,9.38,.21,1.77,tints[j]);box(u,3.1,5.78,9.37,.124,.15,'#ffe1aa');
          box(u,1.37,4.562,8.95,.06,.08,'#9ac5d5');
          for(const i of [-1,1])box(u+i*1.12,.15,4.65,.14,2.81,.108,'#f2e8ca');
          const edge=t*8.42;
          box(edge,.15,5.18,1.76,.48,.8,'#b67a55');
          box(edge,.63,5.18,1.79,.55,.84,'#558345');
          box(edge,1.18,5.18,1.62,.16,.71,'#92b550');
        }
      }
    }
    c.streetBody=q.mesh(true);c.streetBody.name='街边花坛 · 社区门面 · 公共候车亭';
    c.body.add(c.streetBody);paint.push(c.streetBody.material.color);
    if(signs.length){
      const geo=new T.BufferGeometry();
      geo.setAttribute('position',new T.Float32BufferAttribute(signs,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
      c.streetBody.add(new T.Mesh(geo,text));
    }
    if(count){
      pools.count=count;
      const head=new T.Mesh(bright.mesh(true).geometry,lamp);
      c.streetBody.add(head,pools);c.pools=pools;
    }
    c.streetBody.visible=c.d<1120;
  }
  // 街角店的体量、屋面随主建筑保留，只有近景细节按短距离显隐。
  add.shell=(c,q)=>{
    for(const [x,z,a] of c.shops){
      q.box(x-.18*Math.sin(a),2,z-.18*Math.cos(a),19.52,4.61,8.89,'#e0cfae',a);
      q.box(x,6.56,z,19.98,.28,9.81,'#e5ebdf',a);q.box(x,6.83,z,19.3,.23,9.15,'#808c87',a);
    }
  };
  return add;
}
