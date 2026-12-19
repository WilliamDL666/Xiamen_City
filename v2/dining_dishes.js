// 共用餐具、现煮锅与菜肴。使用餐厅原来的顶点色合批，无单菜材质。
const white='#fff9df',gold='#eeba62',green='#62a139',red='#dd443c',black='#293946',steel='#98adb9';
export function plate(k,x,y,z,r=.168){
  k.turn(x,y,z,[[r*.68,0,steel],[r,.033,white],[r,.041,gold],[r*.92,.04,white],[r*.82,.024,white],[0,.024,white]],12);
}
export function serveDish(k,id,x,y,z){
  const {tube:t,oval:o,box:b,turn}=k;
  if(id==='sea')return k.seafood(x,y,z);
  if(id==='noodle')return k.noodles(x,y,z);
  if(id==='pie')return k.pastry(x,y,z,true);
  if(id==='dim')return k.dim(x,y,z,.17);
  if(id==='latte')return k.latte(x,y,z);
  if(id==='skewer')return k.skewers(x,y,z);
  if(id==='tea')return k.tea(x,y,z,3);
  if(id==='juice'){
    turn(x,y,z,[[.054,0,steel],[.065,.03,'#ea802c'],[.071,.189,'#ffc342'],[.077,.204,white],[0,.203,'#ffbb45']],10);
    b(x,y+.2,z,.013,.11,.012,green,.2);
    for(let i=0;i<3;i++)b(x-.032+i*.03,y+.2,z-.027,.024,.016,.03,white,i);
    return;
  }
  if(['soup','peanut','fruit','jelly','salad'].includes(id)){
    const top=k.bowl(x,y,z,.145,id==='soup'?'#edbc74':id==='jelly'?'#5c2827':white);
    const pal=id==='soup'?[white,'#e88446',white,green]:id==='peanut'?['#d79569','#e8ab7a',gold,'#ebb391']:id==='fruit'?[red,'#ffb826','#83b339','#b4385e']:id==='jelly'?['#402025','#cc9543','#411b28',white]:[green,red,'#abb947','#e9cc6d'];
    for(let i=0;i<12;i++){
      const r=.03*Math.sqrt(i),c=pal[i%4];
      o(x+r*Math.cos(i*2.4),top+.024-r*.12,z+r*Math.sin(i*2.4),.031,id==='peanut'?.014:.029,.026,c,5);
    }
    return;
  }
  plate(k,x,y,z,.191);y+=.025;
  if(id==='cake'){
    turn(x,y,z,[[.113,0,'#4c2623'],[.113,.045,'#64251d'],[.114,.046,white],[.114,.067,white],[.113,.068,'#6f351a'],[.113,.108,'#361d1e'],[0,.109,'#452525']],13);
    for(let i=0;i<5;i++){
      const u=x+.078*Math.sin(i*1.257),v=z+.078*Math.cos(i*1.257);
      o(u,y+.127,v,.029,.02,.029,white,5);o(u,y+.15,v,.018,.018,.018,'#c22330',5);
    }
  }else if(id==='steak'||id==='duck'||id==='roll'){
    for(let i=-2;i<=2;i++){
      const u=x+i*.041;
      o(u,y+.032,z,.039,.034,.095,id==='roll'?'#e3a34f':id==='duck'?'#b96228':'#873e2b',7);
      b(u,y+.062,z,.006,.005,.098,'#5c2d25',.27);
      o(u,y+.015,z+.11,.028,.021,.023,i===-2?red:green,5);
    }
  }else if(id==='salmon'||id==='sashimi'){
    for(let j=-1;j<=1;j++){
      o(x+j*.073,y+.023,z,.051,.018,.086,white,6);
      o(x+j*.073,y+.045,z,.048,.021,.092,'#fa7148',7);
      for(let i=-1;i<=1;i++)b(x+j*.073,y+.064-Math.abs(i)*.002,z+i*.036,.055,.003,.008,'#ffddb2',.23);
    }
    o(x,y+.014,z+.127,.025,.026,.031,green);
  }else if(id==='ice'){
    for(let j=-1;j<=1;j++){
      turn(x+j*.074,y,z,[[.032,0,steel],[.047,.051,'#badfe5'],[0,.051,'#ecffff']],8);
      o(x+j*.074,y+.056,z,.032,.013,.023,'#d69c69',5);
    }
  }else{
    const pizza=id==='pizza',pie=id==='pancake';
    t(x,y,z,.153,.012,pizza?'#a13d22':'#ae5c25');t(x,y+.012,z,.14,.012,pie?'#d78c37':'#ffc54f');
    for(let i=0;i<10;i++)o(x+.1*Math.cos(i*2.4),y+.031,z+.1*Math.sin(i*2.4),.026,.01,.023,pie?gold:i%3?pizza?red:steel:green,5);
    for(let i=0;i<3;i++)b(x,y+.026,z,.28,.002,.004,'#8d4721',Math.PI*i/3);
  }
}
export function brothPot(k,x,y,z,r,soup=0){
  const color=['#d05f20','#f1d193','#7d3923'][soup],h=r*1.26;
  k.turn(x,y,z,[[r*.73,0,black],[r*.87,.03,steel],[r,h*.85,steel],[r,h*.9,white],[r*.98,h,black],[r*.91,h,steel],[r*.9,h*.91,color],[0,h*.91,color]],18);
  for(const v of [-1,1])k.box(x+v*r,y+h*.72,z,r*.43,.038,.084,black);
  for(let i=0;i<13;i++)k.oval(x+Math.cos(i*2.4)*r*.65,y+h*.916,z+Math.sin(i*2.4)*r*.63,.032,.017,.035,[green,white,gold,red][i%4],5);
  k.beam(x,y+h*.89,z,x+r*1.15,y+h+.19,z+.04,.014,steel);
  k.oval(x,y+h*.935,z,.063,.019,.049,steel,7);
}
// 低层雾气以一批实例沿热锅上升，近景才更新。
export function steam(T,room,spots){
  const dummy=new T.Object3D(),mat=new T.MeshBasicMaterial({color:0xfff6e1,transparent:true,opacity:.096,depthWrite:false,toneMapped:false});
  mat.userData.noToy=true;
  const clouds=new T.InstancedMesh(new T.SphereGeometry(1,6,4),mat,spots.length*4);
  clouds.frustumCulled=false;room.add(clouds);
  return t=>{
    spots.forEach(([x,y,z],j)=>{
      for(let i=0;i<4;i++){
        const f=(t*.49+j*.42+i*.25)%1,R=.14*Math.sin(Math.PI*f);
        dummy.position.set(x+Math.sin(t*2+i+j)*f*.142,y+f*.72,z+Math.cos(i+t)*.055);
        dummy.scale.set(R,R*1.38,R);dummy.updateMatrix();clouds.setMatrixAt(4*j+i,dummy.matrix);
      }
    });clouds.instanceMatrix.needsUpdate=true;
  };
}
