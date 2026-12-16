// 小件的卡片、招牌、号码放在同一张图集，同个空间只额外绘制一次。
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

export function prints(root, cols=2, rows=8, w=512, h=128) {
  const cv=document.createElement('canvas'),g=cv.getContext('2d'),pieces=[];
  cv.width=cols*w;cv.height=rows*h;
  const ids=new Map();
  let cutout=false;
  function plaque(x,y,z,width,height,heading,sub='',bg='#133752',ink='#fbe5ac',yaw=Math.PI,custom=null) {
    const id=[heading,sub,bg,ink].join('|');
    if(!ids.has(id)){
      const i=ids.size;
      if(i>=rows*cols)throw new Error('图集已满 '+heading);
      ids.set(id,i);g.save();g.translate((i%cols)*w,Math.floor(i/cols)*h);
      g.beginPath();g.rect(0,0,w,h);g.clip();
      if(bg==null)cutout=true;
      else{g.fillStyle=bg;g.fillRect(0,0,w,h);}
      if(custom)custom(g,w,h);
      else {
        g.strokeStyle=ink;g.lineWidth=1.8;g.strokeRect(10,9,w-20,h-18);
        g.fillStyle=ink;g.textAlign='center';g.textBaseline='middle';
        g.font='bold '+Math.round(h*(sub ? .42:.5))+'px "Microsoft YaHei",sans-serif';
        g.fillText(heading,w/2,h*(sub ? .375:.508),w*.88);
        if(sub){g.font='600 '+Math.round(h*.2)+'px "Microsoft YaHei",sans-serif';g.fillText(sub,w/2,h*.766,w*.87);}
      }
      g.restore();
    }
    const i=ids.get(id),geo=new T.PlaneGeometry(width,height).rotateY(yaw).translate(x,y,z),uv=geo.attributes.uv;
    for(let j=0;j<4;j++)uv.setXY(j,((i%cols)+(2+uv.getX(j)*(w-4))/w)/cols,1-(Math.floor(i/cols)+(2+(1-uv.getY(j))*(h-4))/h)/rows);
    pieces.push(geo);
  }
  function finish(){
    if(!pieces.length)return;
    const map=new T.CanvasTexture(cv);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
    const me=new T.Mesh(mergeGeometries(pieces),new T.MeshBasicMaterial({map,toneMapped:false,alphaTest:cutout ? .32 : 0}));
    me.name='同层标识';root.add(me);return me;
  }
  return {plaque,finish};
}
