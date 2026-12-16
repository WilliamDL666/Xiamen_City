// 每种食材只生成一次，不额外增加每片的绘制次数。沿用原来的熟度、烤印和油花材质。
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
export function deliCut(T,id,fallback){
  const cut={pork:[.147,.013,.068,.48],beef:[.139,.014,.061,.64],tongue:[.098,.01,.085,.97],
    maodu:[.07,.005,.05,.51],wawacai:[.083,.006,.046,.65],wing:[.115,.033,.057,.79],
    mush:[.069,.024,.069,1],cake:[.10,.022,.038,.38],doufu:[.04,.03,.04,.25],yaxue:[.035,.03,.035,.23]}[id];
  if(cut){
    const [w,h,d,e]=cut,g=new T.SphereGeometry(1,32,20),p=g.attributes.position,uv=g.attributes.uv;
    const pow=(a,k)=>Math.sign(a)*Math.pow(Math.abs(a)<1e-7?0:Math.abs(a),k);
    for(let i=0;i<p.count;i++){
      const x=pow(p.getX(i),e),y=pow(p.getY(i),e*.71),z=pow(p.getZ(i),e);
      let a=x,b=y,c=z;
      if(id==='pork'||id==='beef'||id==='tongue'){
        c+=.082*Math.sin(4*x)+.05*Math.cos(x*8+z*5)+.037*Math.sin(15*x-4*z);
        a+=.038*Math.cos(4*z+x*3);
        b+=.23*Math.cos(x*6+z*.8)+.09*Math.sin(11*x-7*z)+.15*z*z;
      }else if(id==='wing'){
        c*=.91+.18*Math.cos(x*4);b+=.19*Math.cos(z*5)+.16*x;
      }else if(id==='maodu'||id==='wawacai'){
        const leaf=id==='wawacai';
        b+=Math.sin(x*6+z)*.8+(leaf?1.8*z*z:Math.sin(18*z+x*3))+.84*x*x;
        c*=leaf?.88+.36*x:1+.08*Math.sin(12*x);
      }else if(id==='mush')b+=.35*(1-z*z-x*x);
      p.setXYZ(i,w*a/2,h*b/2,d*c/2);
      uv.setXY(i,.5+.482*x,.5+.482*z+.016*y);
    }
    g.computeVertexNormals();return g;
  }
  if(id==='feiniu'||id==='yangrou'){
    // 连续卷起一片带脂肪纹路的薄肉，切面留出螺旋空隙。
    const g=new T.BoxGeometry(1,1,1,7,1,44),p=g.attributes.position,uv=g.attributes.uv;
    for(let i=0;i<p.count;i++){
      const x=p.getX(i),s=p.getZ(i)+.5,angle=s*12.3+.49+.23*x;
      const radius=.004+.011*s+.0034*p.getY(i)+Math.sin(12*x+angle)*.00065;
      p.setXYZ(i,(x+.02*Math.sin(angle*4))*(id==='feiniu'?.059:.055),Math.cos(angle)*radius,Math.sin(angle)*radius);
      uv.setXY(i,x+.5,s);
    }
    g.computeVertexNormals();return g;
  }
  if(id==='jinzhen'){
    const bunch=[];
    for(let j=0;j<9;j++){
      const a=j*2.4,r=.009*Math.sqrt(j/8),x=.035-.009*(j%3)/2;
      bunch.push(new T.CylinderGeometry(.0017,.0021,x+.035,6).rotateZ(Math.PI/2).translate((x-.035)/2,r*Math.cos(a),r*Math.sin(a)),
        new T.SphereGeometry(.0035,8,5).translate(x,r*Math.cos(a),r*Math.sin(a)));
    }
    return mergeGeometries(bunch);
  }
  return fallback();
}

export function enamelTray(T,KT){
  const group=new T.Group();
  const outline=new T.Shape();
  outline.moveTo(-.134,-.11);
  outline.lineTo(.134,-.11);outline.quadraticCurveTo(.16,-.11,.16,-.084);
  outline.lineTo(.16,.084);outline.quadraticCurveTo(.16,.11,.134,.11);
  outline.lineTo(-.134,.11);outline.quadraticCurveTo(-.16,.11,-.16,.084);
  outline.lineTo(-.16,-.084);outline.quadraticCurveTo(-.16,-.11,-.134,-.11);
  const base=new T.ExtrudeGeometry(outline,{depth:.004,bevelThickness:.002,bevelSize:.002,bevelSegments:2,curveSegments:5}).rotateX(-Math.PI/2);
  group.add(new T.Mesh(base,KT.glaze('#293940')));
  const points=outline.getPoints(5).slice(0,-1).map(p=>new T.Vector3(p.x,.01,p.y));
  const rim=new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(points,true),96,.005,7,true),KT.M('#d99548',{roughness:.32}));
  group.add(rim);return group;
}