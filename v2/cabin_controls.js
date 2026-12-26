// 所有饰件使用座舱现有车身坐标。仪表只在驾驶且整数速度改变时上传纹理。
import * as T from 'three';

export function instruments({cabin,place,block,line,dark,alloy,leather,veneer,steer,eye,gt,luxe,ev,accent,cy,cz,y,z}){
  const x=steer.x, dz=steer.z+.089, dy=Math.min(eye.y-.064,steer.y+.045);
  const face=(name,x,y,z,w,h,paint)=>{
    const cv=document.createElement('canvas');cv.width=640;cv.height=Math.round(640*h/w);
    const q=cv.getContext('2d'),tex=new T.CanvasTexture(cv);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;
    const mat=new T.MeshBasicMaterial({map:tex,toneMapped:false});mat.userData.noToy=true;mat.name=name;
    const panel=new T.Mesh(new T.PlaneGeometry(w,h).rotateY(Math.PI),mat);
    panel.name=name;panel.position.set(x,y,z);cabin.add(panel);
    const draw=v=>{paint(q,cv.height,v);tex.needsUpdate=true};
    draw(0);return {draw,panel};
  };
  function stroke(q,c,w,...pts){
    q.strokeStyle=c;q.lineWidth=w;q.beginPath();
    for(let i=0;i<pts.length;i+=2)q.lineTo(pts[i],pts[i+1]);q.stroke();
  }
  const radio=face('鹭岛 · 音响与空调',0,y-.052,z-.124,.284,.15,(q,h)=>{
    const g=q.createLinearGradient(0,0,600,h);g.addColorStop(0,'#122e42');g.addColorStop(1,'#080d1b');
    q.fillStyle=g;q.fillRect(0,0,640,h);
    q.fillStyle=accent;q.font='bold 22px Arial';q.fillText('L U C H E N G    /    AUDIO',36,42);
    q.fillStyle='#ffbb77';q.beginPath();q.arc(126,150,65,0,Math.PI*2);q.fill();
    for(let j=0;j<14;j++)stroke(q,j<6?'#3c939c':'#2f687d',6,44,158+j*6,210,158+j*6);
    q.fillStyle='#f8f0df';q.font='bold 43px Microsoft YaHei';q.fillText('鹭岛海岸',255,122);
    q.font='23px Arial';q.fillStyle='#b8d5df';q.fillText('COASTLINE    /    STEREO',257,162);
    for(let j=0;j<65;j++)q.fillRect(258+j*5,204-Math.sin(j*.6)**2*14,3,10+Math.sin(j*.6)**2*30);
    stroke(q,'#5d7781',2,34,h-73,604,h-73);
    q.font='bold 29px Arial';q.fillStyle='#89e5ed';q.fillText('22.0°     AUTO',41,h-24);
    q.fillStyle='#ffbe91';q.fillText('SYNC     22.0°',405,h-24);
  });
  block(dark,0,y-.052,z-.107,.308,.176,.031,.012);
  block(alloy,0,y-.052,z-.092,.314,.182,.012,.005);
  block(line,0,y-.138,z-.122,.285,.0028,.003);
  for(let i=-3;i<=3;i++){
    block(dark,i*.036,y-.159,z-.084,.031,.023,.031,.006);
    block(i===0?line:alloy,i*.036,y-.156,z-.101,.017,.003,.003);
  }
  // 横贯仪表台的装饰带，贯通副驾驶手套箱与左右出风口
  const fz=z-.103;
  block(dark,0,y-.098,fz+.064,1.434,.195,.113,.029);
  block(veneer,-.444,y-.039,fz,.558,.067,.023,.009);
  block(line,-.444,y-.074,fz-.012,.549,.004,.007);
  block(alloy,-.444,y-.005,fz-.012,.553,.006,.009);
  block(leather,-.445,y-.145,fz+.001,.526,.125,.029,.014);
  block(alloy,-.441,y-.113,fz-.015,.087,.008,.007,.003);
  for(const side of [-1,1]){
    block(dark,side*.641,y-.042,fz-.016,.125,.043,.026,.009);
    for(let i=0;i<5;i++)block(alloy,side*.641,y-.058+.008*i,fz-.03,.111,.002,.006);
    block(alloy,side*.641,y-.042,fz-.034,.016,.012,.006,.002);
    block(veneer,side*.119,cy+.046,cz+.316,.026,.145,.154,.01,-.44);
    block(dark,side*.079,cy+.035,cz+.307,.116,.119,.155,.024,-.44);
  }
  // 独立金属表圈、仪表遮阳罩、两侧滚花温控旋钮
  block(dark,x,dy,dz+.016,.355,.123,.031,.013);
  block(dark,x,dy+.059,dz,.364,.016,.086,.007);
  block(alloy,x,dy+.053,dz-.04,.334,.003,.006);
  const cluster=face('组合仪表',x,dy,dz-.001,.332,.102,(q,h,v)=>{
    q.fillStyle='#09101b';q.fillRect(0,0,640,h);q.textAlign='center';
    for(const k of [-1,1]){
      const a=320+200*k; q.lineCap='round';
      for(let j=0;j<=40;j++){
        const t=.77*Math.PI+j*.036*Math.PI,cos=Math.cos(t),sin=Math.sin(t),r=j%5?71:62;
        stroke(q,j<(k<0?v/6:11)?accent:'#6c879d',j%5?2:4,a+r*cos,100+r*sin,a+78*cos,100+78*sin);
      }
      q.font='bold 24px Arial';q.fillStyle='#e5f7ff';q.fillText(k<0?'KM/H':ev?'EV':'RPM',a,108);
      q.fillStyle=accent;q.fillText(k<0?(v? 'D':'P'):'AUTO',a,155);
    }
    q.fillStyle='#f5fbff';q.font='bold 88px Arial';q.fillText(String(v),320,120);q.font='bold 18px Arial';q.fillStyle=accent;
    q.fillText(gt?'SPORT':luxe?'EXECUTIVE':'COMFORT',320,156);
  });
  for(const k of [-1,1]){
    for(const [r,d,m]of[[.026,0,alloy],[.021,-.007,dark],[.016,-.009,veneer]]){
      place(m,new T.CylinderGeometry(r,r,.009,30),k*.15,y-.153,z-.099+d,Math.PI/2);
    }
    block(line,k*.15,y-.138,z-.115,.002,.008,.003);
    // 隧道两侧包边、触控条、扶手滚边
    block(leather,.137*k,cy-.026,cz,.027,.068,.565,.012);
    block(line,.124*k,cy+.012,cz+.124,.0035,.0035,.28);
    for(let j=0;j<3;j++)block(j===0?line:alloy,k*.078,cy+.027,cz+.13+j*.04,.026,.002,.003);
    block(alloy,k*.102,cy+.083,cz-.156,.002,.003,.188);
    block(dark,k*.08,cy+.018,cz+.259,.043,.012,.044,.005);
  }
  for(let i=0;i<32;i++){
    const a=i*Math.PI/16;block(alloy,.039*Math.cos(a),cy+.034,cz+.151+.039*Math.sin(a),.003,.016,.003);
  }
  for(let i=0;i<4;i++)block(i?alloy:line,-.032+.02*i,cy+.023,cz+.25,.01,.004,.005);
  let last=0;
  return {radio:radio.panel,speed(n){n=Math.round(Math.abs(n)*3.6);if(n!==last){last=n;cluster.draw(n)}}};
}
