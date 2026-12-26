// 在游具、餐椅和休息亭里复用玩家当前的衣着、体型和骨架。
// 挂点原点对应椅面，正 Z 朝前，模型与原人物分开，离开时不改玩家装扮。
export function sitGuest(ctx,object,where,angle=0){
  const pivot=new ctx.THREE.Group(),avatar=ctx.avatar;
  const body=avatar.passenger(),u=body.userData,r=u.rig,height=body.scale.y;
  pivot.position.set(...where);pivot.rotation.y=angle;pivot.name='乘客坐标';
  object.add(pivot);pivot.add(body);
  function pose(t,{horse=false,turn=0,pitch=0,lean=0,eat=0,reach=0,wave=0}={}){
    u.pose?.('sit',t);
    body.position.y=.085*height-height*(r?.hips.position.y??.56);
    if(!r)return;
    r.spine.rotation.set((horse?.154:-.038)+.024*Math.sin(1.77*t)+eat*.087+reach*.21,turn*.19,lean);
    r.head.rotation.set(-pitch*.56+(horse?-.173:-.041)+.017*Math.sin(t*1.493)+eat*.114,turn*.64+.082*Math.sin(t*.94),-.55*lean);
    for(let i=0;i<2;i++){
      const s=i?1:-1,arm=r.arms[i],leg=r.legs[i],lo=r.elbows[i];
      leg.rotation.set(horse?-1.19:-1.32,horse?s*.732:s*.084,horse?s*.75:s*.043,'YXZ');
      r.knees[i].rotation.x=horse?1.244:1.27;
      r.feet[i].rotation.x=horse?.009:.052;
      arm.rotation.set(horse?-1.198:-.326,0,.142*s);
      lo.rotation.x=horse?-.371:-1.068;
      if(i===1){
        arm.rotation.x-=eat*.57+reach*1.128;
        arm.rotation.y-=eat*.34;
        lo.rotation.x+=-eat*.932+reach*.779;
        arm.rotation.z+=wave*(2.063+.269*Math.sin(t*9));
        lo.rotation.z=wave*(.494+.246*Math.sin(t*9))
      }else lo.rotation.z=0;
    }
  }
  // 用当前角色的肩宽和上下臂长度解两段手臂，目标以座垫为基准，手肘朝外下方弯曲。
  const {Vector3,Quaternion}=ctx.THREE,hand=new Vector3(),axis=new Vector3(),bend=new Vector3();
  const down=new Vector3(0,-1,0),q=new Quaternion();
  function grip(i,x,y,z,amount=1){
    if(!r||amount<=0)return;
    const a=r.arms[i],b=r.elbows[i],palm=r.hands[i],u=b.position.length(),v=palm.position.length()+.051;
    pivot.localToWorld(hand.set(x,y,z));a.parent.worldToLocal(hand);hand.sub(a.position);
    const d=Math.min(u+v-.0003,Math.max(Math.abs(u-v)+.001,hand.length()));
    axis.copy(hand).normalize();
    bend.set(i===0?-.74:.74,-1,-.41);
    bend.addScaledVector(axis,-bend.dot(axis)).normalize();
    const f=(u*u-v*v+d*d)/(2*d);
    bend.multiplyScalar(Math.sqrt(Math.max(0,u*u-f*f))).addScaledVector(axis,f);
    hand.copy(axis).multiplyScalar(d).sub(bend).normalize();
    q.setFromUnitVectors(down,bend.normalize());a.quaternion.slerp(q,amount);
    hand.applyQuaternion(q.invert());
    b.quaternion.slerp(q.setFromUnitVectors(down,hand),amount)
  }
  function release(){pivot.removeFromParent();avatar.releasePassenger(body)}
  pose(0);
  return {pivot,body,pose,grip,release,eye:height*.842,hand:r?.hands[1]}
}
