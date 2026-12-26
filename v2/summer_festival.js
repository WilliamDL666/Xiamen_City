// 闽南骑楼的夏日布幡、玻璃风铃。轴心跟着原柱网走，路口不跨街拉线。
// 三款图样由本地画布生成，共用一个贴图和一个绘制批次。
function pattern(T){
 const c=document.createElement('canvas');c.width=1024;c.height=768;
 const g=c.getContext('2d'),cream='#fff3d0',navy='#143655',red='#f25242',teal='#13878c';
 function dot(x,y,r,col){g.fillStyle=col;g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fill()}
 function path(d,col){g.fillStyle=col;g.fill(new Path2D(d))}
 const bands=['#145d87',red,teal];
 for(let j=0;j<3;j++){
   g.save();g.translate(j*256,0);
   g.fillStyle=bands[j];g.fillRect(0,0,256,768);
   g.strokeStyle=cream;g.lineWidth=4;g.strokeRect(13,16,230,736);
   g.save();g.beginPath();g.rect(13,16,230,736);g.clip();
   dot(131,248,88,j===1?cream:'#ffb737');
   if(j===0){ // 白鹭和落日
     path('M-12 188 Q64 183 124 239 Q164 159 269 174 Q184 182 148 251 L171 260 L131 269 Q106 300 74 312 L91 276 Q75 224 -12 188',cream);
     path('M77 290 Q53 250 14 248 Q77 239 99 276Z',cream);
     path('M63 394 Q116 375 152 396 Q193 366 235 365 Q184 378 152 413 Q110 389 63 394',cream)
   }else if(j===1){ // 海里的金鱼
     path('M144 254 Q160 201 229 205 Q210 231 196 269 Q246 285 229 345 Q170 344 142 288 Q87 323 34 260 Q68 200 144 254',navy);
     dot(78,253,11,cream);dot(74,253,6,navy);
     path('M96 231 Q107 255 95 300 L111 301 Q126 256 112 232Z',red);
     for(let i=0;i<3;i++)dot(52+i*17,203-i*29,6+i*2,cream)
   }else{
     path('M-16 287 L14 218 56 301 91 253 139 344 195 253 268 360 269 499 -4 447Z',navy);
     path('M127 158 L135 346 195 346 195 361 65 361 65 348 119 348 Z M115 186 115 336 50 336 Q85 267 115 186 M139 161 Q205 273 208 337 L139 337Z',cream);
     path('M56 372 Q124 388 210 373L189 398H86Z',cream)
   }
   for(let i=0;i<3;i++)for(let k=-1;k<3;k++){
     const x=113*k+(i%2)*56,y=666+i*44;
     dot(x,y,58,bands[j]);
     for(let r=54;r>5;r-=11){g.beginPath();g.arc(x,y,r,Math.PI,2*Math.PI);g.stroke()}
   }
   g.font='bold 86px "Microsoft YaHei", sans-serif';g.fillStyle=cream;g.textAlign='center';g.fillText(['鹭','潮','帆'][j],128,530);
   g.restore();g.restore()
 }
 // 风铃罩的高光与线描
 g.fillStyle=navy;g.fillRect(768,0,256,768);
 const grad=g.createLinearGradient(770,0,1020,0);['#097da4','#7bede6','#fbffec','#57c7e7','#195087'].forEach((v,i)=>grad.addColorStop(i/4,v));
 g.fillStyle=grad;g.fillRect(768,32,256,664);
 for(const x of [807,925]){dot(x,350,46,cream);dot(x,350,31,red)}
 g.fillStyle='#ffcb67';g.fillRect(768,610,256,64);
 const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;return tex
}
export function summerFestival(ctx){
 const {THREE:T,scene,camera}=ctx,groups=new Map(),mat=new T.Matrix4();
 for(const m of scene.children){
   const k=m.userData.arcadeKit;if(!k)continue;
   for(let j=0;j<m.count;j++){
     m.getMatrixAt(j,mat);
     const e=mat.elements;
     for(let a=0;a<k.bays;a++){
       const q=Math.abs(Math.floor(e[12]*3.81+e[14]*3.51)+a*37);
       if((q%5)>1)continue;
       const anchor=(k.x0||0)+(a+1)*k.bay-.47;
       const key=Math.floor(e[12]/112)+','+Math.floor(e[14]/112);
       if(!groups.has(key))groups.set(key,{p:[],uv:[],i:[],r:[]});
       const {p,uv,i,r}=groups.get(key);
       function surface(uSteps,vSteps,pt,code,strength){
         const start=p.length/3;
         for(let y=0;y<=vSteps;y++)for(let x=0;x<=uSteps;x++){
           const s=x/uSteps,t=y/vSteps,[dx,dy,dz]=pt(s,t),xx=anchor+dx;
           p.push(e[12]+e[0]*xx+e[8]*dz,e[13]+e[5]*dy,e[14]+e[2]*xx+e[10]*dz);
           uv.push((code+(code===4?-.5:.012+.976*s))*.25,code===4?.982:.997-.994*t);
           r.push(strength*t,q%27+t*1.57);
           if(y*x){const n=start+y*(uSteps+1)+x;i.push(n,n-uSteps-1,n-1,n-1,n-uSteps-1,n-uSteps-2)}
         }
       }
       const round=s=>s*2*Math.PI;
       if(q%5===0){
         surface(8,1,(u,v)=>[.031*Math.cos(round(u)),4.14+.031*Math.sin(round(u)),.06+v*.91],4,0);
         surface(3,10,(s,t)=>[.028*Math.cos(t*8+s*3),4.12-1.61*t,.259+s*.59+.07*t*t],q%3,.108)
       }else{
         surface(7,1,(s,t)=>[.024*Math.sin(round(s)),4.09+.024*Math.cos(round(s)),.063+t*.59],4,0);
         surface(5,1,(s,t)=>[.009*Math.cos(round(s)),4.09-.74*t,.617+.009*Math.sin(round(s))],4,0);
         surface(15,9,(s,t)=>{
           const b=.183*Math.sin(.16+t*2.17);return [b*Math.sin(round(s)),3.82+.174*Math.cos(.16+t*2.17),.617+b*Math.cos(round(s))]
         },3,0);
         surface(2,7,(s,t)=>[.143*(s-.5),3.534-.452*t,.617+.046*s+.077*t],q%3,.096)
       }
     }
   }
 }
 if(!groups.size)return ()=>{};
 const tex=pattern(T),ink=new T.MeshStandardMaterial({map:tex,emissiveMap:tex,emissive:0xffffef,side:T.DoubleSide,roughness:.91});
 ink.onBeforeCompile=s=>{
   s.uniforms.uFurinTime=ctx.U.uTime;
   s.vertexShader='attribute vec2 wave;uniform float uFurinTime;\n'+s.vertexShader.replace('#include <begin_vertex>',`
    #include <begin_vertex>
    transformed.xz+=wave.x*vec2(sin(uFurinTime*2.4+wave.y),.56*cos(uFurinTime*1.56+wave.y));
   `)
 };
 const mesh=[];
 for(const {p,uv,i,r} of groups.values()){
   const g=new T.BufferGeometry();
   for(const [k,num,b] of [['position',3,p],['uv',2,uv],['wave',2,r]])g.setAttribute(k,new T.Float32BufferAttribute(b,num));
   g.setIndex(i);g.computeVertexNormals();g.computeBoundingSphere();
   const m=new T.Mesh(g,ink);m.name='summer_furin';m.visible=false;scene.add(m);mesh.push(m)
 }
 return (on,night)=>{
   ink.emissiveIntensity=.27+night*.51;
   for(const m of mesh){const b=m.geometry.boundingSphere;
     m.visible=!!on&&camera.position.distanceToSquared(b.center)<(89+b.radius)**2
   }
 }
}
