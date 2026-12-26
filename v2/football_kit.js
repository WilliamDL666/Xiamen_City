// 鹭岛队、海风队共用市民骨骼。保留原始部件的权重、眨眼与衣摆动画。
import {makeAvatarParts} from './avatar_parts.js?v=1012';
import {figureMaterial} from './street_twin.js?v=1012';
import {bodyHeight, shoulder} from './figure_finish.js?v=1012';

export const newKit = !new URLSearchParams(globalThis.location?.search).has('oldpv976');

export function playerLook(p,i,custom) {
  const team=p.team, keeper=p.keeper;
  return {
    ...(custom||{hairStyle:['short','bun','curly','bob','short','ponytail','curly','short'][i%8],
      face:['oval','round','oval','round','oval'][i%5],eyes:i%3?'round':'big',
      hairColor:['#352124','#482d23','#26212e','#724630','#92572e','#201d27'][i%6],
      skin:['#ffdbbb','#c58f6f','#ffd0a8','#a16950','#eeb993'][i%5]}),
    av:1,age:'adult',sit:false,hat:null,acc:null,bag:null,child:false,helmet:false,
    top:'tee',topColor:keeper?(team?'#ffcb24':'#00af88'):(team?'#f9f6e6':'#f4482c'),
    bottom:'sportshorts',bottomColor:keeper?'#122a41':team?'#104879':'#172d50',shoe:'sneaker',
    shoeColor:['#f8faf4','#1e3450','#2bc6c8','#ffd552','#f4efe6'][i%5],
  };
}

// 直接把袜口、臂章、手套和色块缝入衣服网格，无新增挂件绘制。
export function kitDetails(T,inner,p) {
  const {position:a,color:c,skinIndex:j}=inner.geometry.attributes;
  const ink=new T.Color('#153253'),cream=new T.Color('#fff7d7'),gold=new T.Color('#ffc028');
  const cuff=p.keeper?ink:p.team?new T.Color('#028cbe'):cream;
  const socks=new T.Color(p.keeper?'#1d354c':p.team?'#faf5db':'#f24d32');
  const armBand=p.no===10&&!p.keeper;
  for(let i=0;i<a.count;i++){
    const y=a.getY(i),x=Math.abs(a.getX(i)),z=a.getZ(i),bone=inner.skeleton.bones[j.getX(i)].name;
    let col=null;
    if (bone.startsWith('knee')||bone.startsWith('thigh')) {
      if(y>.145 && y<bodyHeight(.389))col=y>bodyHeight(.34)?cuff:socks;
      else if(y>=bodyHeight(.477)&&y<bodyHeight(.60)&&c.getX(i)>.1&&c.getY(i)<.8)col=ink;
    }else if(bone.startsWith('ankle')){
      if(y<.031)col=ink;
      else if(y>.135&&y<.18)col=socks;
    }else if(bone.startsWith('arm')){
      if(armBand&&bone.endsWith('.L')&&y>bodyHeight(.919)&&y<bodyHeight(.988))col=gold;
      else if(y>bodyHeight(.901)&&y<bodyHeight(.949))col=cuff;
      else if(y>bodyHeight(1.03)&&x>shoulder+.043)col=cuff;
    }else if(bone.startsWith('hand')&&p.keeper){
      a.setXYZ(i,Math.sign(a.getX(i))*(shoulder+(x-shoulder)*1.24),y+(y-bodyHeight(.702))*.11,z*1.23);
      col=y>bodyHeight(.688)?ink:z>.005?gold:cream;
    }else if(bone==='spine'||bone==='hips'){
      if(y>bodyHeight(.716)&&y<bodyHeight(1.087)&&x>.147&&Math.abs(z)<.053)col=cuff;
      else if(y>bodyHeight(1.131)&&y<bodyHeight(1.157)&&x<.11)col=cuff;
      else if(y>bodyHeight(.672)&&y<bodyHeight(.695))col=ink;
    }
    if(col)c.setXYZ(i,col.r,col.g,col.b);
  }
}

// 体测陪跑和五轮点球与联赛同一套队服和骨骼。气泡挂在头顶，独立于扑救侧倾。
export function drillPlayer(ctx,keeper){
  const T=ctx.THREE,p={team:keeper?1:0,keeper,no:keeper?1:8};
  const body=makeAvatarParts(T).build(playerLook(p,keeper?6:7));
  const {inner,rig}=body.userData;
  if(rig){inner.material=figureMaterial(ctx,inner.material);kitDetails(T,inner,p)}
  body.scale.setScalar(keeper?1.095:1.04);
  return body;
}

export function guardPose(body,t,side=0,f=0,high=false){
  const {rig:r,pose}=body.userData;
  if(!r)return;
  pose('idle',t,0);
  const stretch=Math.sin(Math.PI*Math.min(1,f)),dip=(1-stretch)*(.10+.017*Math.sin(t*6));
  r.hips.position.y-=dip;
  r.spine.rotation.x=.21*(1-stretch);
  r.spine.rotation.z=.06*Math.sin(t*6);
  r.head.rotation.x=-.11-.07*stretch;
  for(let i=0;i<2;i++){
    const d=i?1:-1;
    r.arms[i].rotation.set(-.49-stretch*.39,0,d*(.65+stretch*(high?1.91:1.04)));
    r.elbows[i].rotation.x=-.47+.33*stretch;
    r.legs[i].rotation.set(-dip*5.6+(i?.28:-.22)*stretch,0,d*(.26+.11*stretch));
    r.knees[i].rotation.x=9.3*dip+.55*stretch;
    r.feet[i].rotation.x=-3.7*dip;
  }
  body.rotation.z=side*stretch*(high?.84:1.26);
}

// 阶梯看台统一朝场地中心。两个实例批次，保留肩、袖、发际线和耳侧轮廓。
// 颜色条纹与头发明暗烘入顶点；不为数千名远景观众单独建骨架。
export function standGeometry(T,head){
  const pos=[],col=[],idx=[];
  function part(x,y,z,rows,n){
    let base=pos.length/3;
    for(let i=0;i<rows.length;i++){
      const [h,w,d,tone]=rows[i];
      for(let j=0;j<n;j++){
        const a=2*Math.PI*j/n;
        pos.push(x+w*Math.sin(a),y+h,z+d*Math.cos(a));
        col.push(tone,tone*(tone<.25?.81:1),tone*(tone<.25?.73:1));
        if(i){const a=base+(i-1)*n+j,b=base+(i-1)*n+(j+1)%n;
          idx.push(a,b,b+n,a,b+n,a+n)}
      }
    }
  }
  if(head){
    part(0,0,0,[[-.57,.22,.38,.79],[-.28,.69,.71,1],[.24,.75,.74,1],[.30,.79,.79,.10],[.68,.67,.68,.09],[.86,0,0,.17]],6);
  }else{
    part(0,0,0,[[-.72,.49,.52,.42],[-.42,.53,.53,.9],[.52,.60,.52,1],[.76,.32,.33,.83]],6);
    for(const x of [-.64,.64])part(x,0,.09,[[-.14,.24,.43,.65],[.05,.245,.44,1],[.6,.20,.32,.8],[.67,0,0,.85]],4);
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  g.setAttribute('color',new T.Float32BufferAttribute(col,3));g.setIndex(idx);g.computeVertexNormals();
  return g;
}
