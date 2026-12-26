// 现场电子记分牌、场边替补席与击球瞬间。单位与球场共享，不随镜头缩放。
export function contacts(T,root){
 const obj=new T.Object3D(),pos=new T.Vector3(),color=new T.Color();
 const flashes=new T.InstancedMesh(new T.OctahedronGeometry(1),new T.MeshBasicMaterial({transparent:true,depthWrite:false}),20);
 flashes.frustumCulled=false;flashes.count=0;root.add(flashes);
 let age=2,last=null;
 return {update(dt,key,x,y,z,tint){
   age+=dt;
   if(key&&last!==key){
     last=key;age=0;pos.set(x,y,z);
     for(let i=0;i<20;i++)flashes.setColorAt(i,color.set(i%3?tint:0xfff5ce));
     flashes.instanceColor.needsUpdate=true;
   }
   if(age>.32){flashes.count=0;return}
   const f=age/.32,R=.14+.77*(1-(1-f)**2);
   flashes.count=20;flashes.material.opacity=1-f*f;
   for(let i=0;i<20;i++){
     const u=i*2.41,r=R*(i%2?.66:1);
     obj.position.set(pos.x+Math.sin(u)*r,pos.y+.16+r*Math.cos(u)-age*age,pos.z+r*Math.sin(u*3.2)*.56);
     obj.rotation.set(0,.19,-u);obj.scale.set(.021,.144*(1-f),.019);obj.updateMatrix();
     flashes.setMatrixAt(i,obj.matrix);
   }
   flashes.instanceMatrix.needsUpdate=true;
 },close(){flashes.removeFromParent();flashes.dispose();flashes.geometry.dispose();flashes.material.dispose()}};
}
export function courtside(T,s,m,racket=false){
 const box=(x,y,z,w,h,d,c)=>s.mesh(new T.BoxGeometry(w,h,d),c,x,y,z);
 const blue=0x11344b,teal=0x07b89d,gold=0xffac40,ivory=0xffe4b2;
 const edge=racket?4.16:7.46,z=racket?-7.29:-1.48;
 const bX=racket?-3.29:-4.75;
 const board=s.texture(640,256,()=>{}),q=board.image.getContext('2d');
 const display=s.panel(2.96,1.184,bX,1.92,z,board);
 display.material.transparent=false;
 box(bX,1.92,z-.07,3.13,1.31,.13,blue);
 box(bX,2.586,z,3.16,.053,.14,teal);
 for(let sign of [-1,1])box(bX+sign*1.22,.72,z-.1,.093,1.45,.1,blue);
 // 休息席、运动包、水壶和场边球车
 for(let side of [-1,1]){
   const x=edge*side;
   for(let j=0;j<3;j++){
     const zz=(racket?2.1:4.43)+j*.85;
     box(x,.43,zz,.62,.104,.8,j===1?teal:blue);
     box(x+side*.28,.76,zz,.094,.69,.8,j===1?teal:blue).rotation.z=-side*.11;
     box(x,.204,zz,.136,.44,.19,blue);
     box(x,.041,zz,.5,.086,.28,blue);
     if(j===1){
       box(x,.62,zz,.45,.25,.63,gold);
       for(const f of [-1,1])box(x,.641,zz+f*.17,.468,.237,.042,blue);
     }
   }
   for(let i=0;i<3;i++){
     const yy=racket?-.93:1.74,x1=x-.46*side;
     s.mesh(new T.CylinderGeometry(.066,.085,.28,12),i===0?teal:gold,x1,.149,yy+i*.21);
     s.mesh(new T.CylinderGeometry(.045,.073,.05,12),ivory,x1,.313,yy+i*.21);
   }
 }
 if(!racket){
   for(let j=0;j<2;j++){
     for(let i=0;i<3;i++)s.mesh(new T.SphereGeometry(.134,20,12),0xe86829,4.2+i*.33,.33+j*.35,z);
     box(4.53,.23+j*.35,z+.093,1.07,.047,.05,blue);
     box(4.03+j*1,.39,z,.04,.78,.07,blue);
   }
   for(const side of [-1,1]){
     box(.75*side,3.37,-.391,.037,1.19,.051,ivory);
     box(0,3.37+side*.577,-.391,1.52,.036,.051,ivory);
   }
 }else{
   box(3.82,.47,-1.6,.11,.91,.13,blue);
   box(3.82,.93,-1.6,.56,.44,.57,teal);
   for(let n=0;n<14;n++)s.mesh(new T.CylinderGeometry(.055,.022,.21,9),ivory,3.64+n%4*.12,1.15+.078*Math.sin(n*3),-1.76+Math.floor(n/4)*.11).rotation.z=Math.sin(n)*.4;
 }
 let prev='',total=0;
 const spark=contacts(T,s.root);
 return {update(dt,hit,pos){
   const points=m.score[0]+m.score[1];
   const eventKey=racket?hit:points>total?m.score[0]+':'+m.score[1]:null;
   total=points;
   spark.update(dt,eventKey,pos.x,pos.y,pos.z,racket?0x65ffe1:0xffb227);
   const timer=racket?'回合 '+m.rally:Number.isFinite(m.left)?'剩余 '+Math.ceil(m.left)+' s':'自由练习';
   const key=m.score.join('/')+timer;
   if(key===prev)return;prev=key;
   q.fillStyle='#0c2337';q.fillRect(0,0,640,256);q.textAlign='center';q.font='bold 32px "Microsoft YaHei"';
   q.fillStyle='#eaf9ff';q.fillText('鹭 岛　　'+(racket?'羽 球':'街 球')+'　俱 乐 部',320,44);
   for(let i=0;i<2;i++){q.fillStyle=i?'#62fcef':'#ffb346';q.font='900 124px Arial';q.fillText(('0'+m.score[i]).slice(-2),165+i*310,172)}
   q.fillStyle='#f8e6b9';q.font='bold 33px system-ui';q.fillText(timer,320,228);
   board.needsUpdate=true;
 },close:spark.close};
}
// 跳投参考曲线跟随持球人移动，不会预先揭示命中结果。
export function shotLine(T,s){
 const dots=new T.InstancedMesh(new T.SphereGeometry(.043,8,6),s.material({color:0xffda76,transparent:true,opacity:.91}),20);
 const o=new T.Matrix4();dots.frustumCulled=false;s.root.add(dots);
 return {update(m){
   dots.visible=m.charge!=null&&m.holder===m.selected;
   if(!dots.visible)return;
   const p=m.holder;
   dots.material.color.set(Math.abs(m.sweet-m.charge)<m.window?0x57ffe7:0xffba43);
   for(let j=0;j<20;j++){
     const u=(j+1)/21;
     dots.setMatrixAt(j,o.makeTranslation(p.x*(1-u),2.14+.83*u+6.08*u*(1-u),p.z*(1-u)));
   }
   dots.instanceMatrix.needsUpdate=true;
 },close(){dots.dispose();dots.geometry.dispose()}};
}
