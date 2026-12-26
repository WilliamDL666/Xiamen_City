// 六幅画使用同一张图集。每个床头按实物宽高取景，联屏从连续画面分片。
const positions={conrad:0,kempinski:1,panji:2,westin:3,sheraton:4,lujianghotel:5};
let paper;
export function hangPrint(T,parent,id,x,y,z,w,h,angle=0,leaf=0,count=1){
 if(!paper){
   const map=new T.TextureLoader().load(new URL('../assets/hotels/harbor-gallery-1003.png',import.meta.url).href);
   map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
   paper=new T.MeshBasicMaterial({map,toneMapped:false});paper.userData.noToy=true
 }
 const index=positions[id],ratio=w*count/h,geo=new T.PlaneGeometry(w,h),uv=geo.attributes.uv;
 const cx=(index%2+.5)/2,cy=1-(Math.floor(index/2)+.5)/3;
 const spanX=.488*Math.min(1,ratio/1.5),spanY=.322*Math.min(1,1.5/ratio);
 for(let i=0;i<uv.count;i++){
   const u=(leaf+uv.getX(i))/count,v=uv.getY(i);
   uv.setXY(i,cx+(u-.5)*spanX,cy+(v-.5)*spanY)
 }
 const pic=new T.Mesh(geo,paper);pic.name='鹭岛组画 · '+['风帆','鹭影','竹燕','仙岳','凤凰花','鼓浪旧港'][index];
 pic.rotation.y=angle;pic.position.set(x,y,z);parent.add(pic);
 return pic
}
