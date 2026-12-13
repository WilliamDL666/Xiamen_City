// 环岛海滨代步车。车头 +Z，轮轴 +X，车把绕 +Y。主体、车把、轮子三组几何；两侧车轮共用网格。
const steel='#b9cbd7', dark='#242e42', rubber='#1b2130', tread='#303540', white='#fff1d6', lens='#fff3ba', tail='#ff3522', amber='#f59827';
const cache=new WeakMap();
function build(T,q) {
  const color=q?'#e54b22':'#39adb0',trim=q?'#ffad32':'#b4eee2',pad=q?dark:'#77432f',rim=q?'#d99445':'#eae4d1';
  const radius=q?.312:.243,track=q?.483:0,front=q?.683:.616,rear=q?-.683:-.617;
  const ySeat=q?.849:.78,zSeat=q?-.125:-.178;
  const pi=Math.PI;
  // 按局部坐标组装，最终压为一份带法线和顶点色的索引几何。颜色第四个属性区分实心灯芯和其他面。
  function kit(fn){
    const ps=[],ns=[],colors=[],ix=[],lights=[],swatches=new Map();
    function put(g,x,y,z,c,emit=0){
      const off=ps.length/3,{position:p,normal:n}=g.attributes;
      let tint=swatches.get(c);if(!tint){tint=new T.Color(c);swatches.set(c,tint)}
      for(let i=0;i<p.count;i++){
        ps.push(x+p.getX(i),y+p.getY(i),z+p.getZ(i));ns.push(n.getX(i),n.getY(i),n.getZ(i));
        colors.push(tint.r,tint.g,tint.b);lights.push(emit);
      }
      if(g.index)for(const k of g.index.array)ix.push(off+k);
      else for(let k=0;k<p.count;k++)ix.push(off+k);
      g.dispose();
    }
    const box=(x,y,z,w,h,d,c,a=0,b=0,e=0)=>put(new T.BoxGeometry(w,h,d).rotateX(a).rotateY(b),x,y,z,c,e);
    const oval=(x,y,z,w,h,d,c,e=0)=>put(new T.SphereGeometry(1,14,8).scale(w,h,d),x,y,z,c,e);
    const rod=(a,b,r,c,t=r,e=0,n=8)=>{
      const v=new T.Vector3(b[0]-a[0],b[1]-a[1],b[2]-a[2]);
      const g=new T.CylinderGeometry(t,r,v.length(),n);
      g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),v.normalize()));
      put(g,(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2,c,e);
    };
    const rail=(p,r,c)=>{for(let j=1;j<p.length;j++)rod(p[j-1],p[j],r,c)};
    // 横截面沿纵轴放样，八边折线塑造挡泥板和皮革座垫的圆角。
    function shell(segments,c,x=0){
      const loop=[[-.67,1],[.67,1],[.96,.62],[1,-.29],[.77,-1],[-.77,-1],[-1,-.29],[-.96,.62]],a=[],index=[];
      for(const [z,y,w,h] of segments)for(const [u,v] of loop)a.push(u*w,y+v*h,z);
      for(let j=0;j<segments.length-1;j++)for(let i=0;i<8;i++){
        const h=j*8+i,k=j*8+(i+1)%8;
        index.push(h,k+8,k,h,h+8,k+8);
      }
      const o=(segments.length-1)*8;
      for(let i=1;i<=6;i++)index.push(0,i,i+1,o,o+i+1,o+i);
      const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(a,3));g.setIndex(index);g.computeVertexNormals();
      put(g,x,0,0,c);
    }
    fn({box,oval,rod,rail,shell,put});
    const g=new T.BufferGeometry();
    for(const [name,arr,size] of [['position',ps,3],['normal',ns,3],['color',colors,3],['aVehicleLamp',lights,1]])g.setAttribute(name,new T.Float32BufferAttribute(arr,size));
    g.setIndex(ix);g.computeBoundingSphere();return g;
  }
  const wheel=kit(({put,box,rod})=>{
    const w=q?.105:.052,r=q?.179:.152;
    put(new T.TorusGeometry(q?.224:.192,q?.079:.049,8,22).scale(1,1,q?1.31:1.07).rotateY(pi/2),0,0,0,rubber);
    rod([-.029,0,0],[.029,0,0],r,dark,r,0,20);
    for(const s of [-1,1]){
      put(new T.TorusGeometry(r,.016,5,20).rotateY(pi/2),s*w*.64,0,0,rim);
      rod([s*w*.69,0,0],[s*(w+.009),0,0],.05,steel,.041);
      for(let i=0;i<6;i++){
        const a=i*pi/3;
        rod([s*w*.76,0,0],[s*w*.62,r*Math.cos(a),r*Math.sin(a)],.02,rim,.013,0,4);
      }
    }
    if(q)for(let i=0;i<18;i++){
      const a=i*pi/9;box(0,.294*Math.cos(a),.294*Math.sin(a),.179,.032,.049,tread,a);
    }
  });
  const body=kit(({box,oval,rod,rail,shell})=>{
    if(q){
      shell([[-.977,.541,.279,.057],[-.753,.591,.332,.128],[-.332,.582,.319,.133],[.12,.562,.225,.144],[.556,.639,.312,.133],[.923,.577,.304,.088]],dark);
      shell([[-.43,.635,.283,.074],[-.094,.65,.235,.09],[.343,.737,.246,.132],[.664,.705,.377,.113],[.938,.61,.286,.091]],color);
      box(0,.438,.9,.42,.189,.105,rubber);
      for(let i=0;i<4;i++)box(0,.458+i*.04,.956,.346,.013,.013,steel);
      // 每侧的护杠、减震、踏板、挡泥瓦和行车灯。
      for(const s of [-1,1]){
        box(s*.331,.301,0,.257,.071,.602,dark);
        for(let j=0;j<7;j++)box(s*.332,.337,-.21+.07*j,.217,.015,.025,tread);
        rail([[s*.348,.338,-.292],[s*.47,.525,-.477],[s*.452,.636,-.667]],.028,steel);
        for(const end of [-1,1]){
          const z=end*.683;
          rod([0,.426,z],[s*.464,radius,z],.054,dark);
          rod([s*.28,.35,z],[s*.32,.608,z-.097*end],.036,steel);
          for(let i=0;i<5;i++)rod([s*(.28+.006*i),.388+.037*i,z-.017*end*i],[s*(.283+.006*i),.403+.037*i,z-.017*end*i],.056,trim);
          shell([[-.323,.552,.118,.028],[-.194,.662,.149,.051],[.054,.717,.164,.045],[.291,.638,.12,.031]].map(([v,y,w,h])=>[z+v,y,w,h]),color,s*.442);
        }
        rod([s*.261,.562,.871],[s*.282,.56,.972],.089,dark,.085);
        rod([s*.282,.56,.972],[s*.285,.56,.979],.066,lens,.065,.91,12);
        box(s*.262,.537,-.94,.15,.058,.048,tail,0,0,.41);
      }
      rail([[-.4,.425,.965],[-.289,.301,1.002],[.289,.301,1.002],[.4,.425,.965]],.023,steel);
      box(0,.693,-.758,.808,.057,.417,dark);
      for(let i=0;i<7;i++)box(-.327+i*.109,.743,-.758,.025,.046,.412,steel);
      for(const z of [-.952,-.559])rod([-.401,.769,z],[.401,.769,z],.022,dark);
      shell([[-.559,.696,.137,.036],[-.38,.746,.214,.094],[-.174,.768,.205,.081],[.025,.752,.172,.076],[.227,.788,.142,.043]],pad);
      for(let i=0;i<5;i++)box(0,.842,-.33+i*.045,.255,.009,.009,tread);
      rod([0,.677,.397],[0,.956,.342],.067,dark);
    }else{
      // 电动车踏板车架、镶边座垫、后轮包围、前裙板和弯管行李架。
      shell([[-.824,.525,.105,.052],[-.668,.544,.208,.111],[-.328,.506,.218,.145],[-.112,.432,.162,.183],[.011,.383,.156,.127]],color);
      shell([[-.664,.662,.145,.031],[-.47,.705,.185,.065],[-.19,.72,.173,.06],[.038,.667,.149,.038]],pad);
      shell([[-.745,.609,.138,.019],[-.569,.644,.195,.032],[-.123,.615,.159,.058],[.036,.591,.13,.032]],white);
      box(0,.248,.173,.335,.061,.591,trim);box(0,.28,.201,.291,.016,.434,dark);
      for(let i=0;i<6;i++)box(-.112+i*.045,.297,.193,.012,.007,.361,rubber);
      shell([[.292,.354,.143,.078],[.385,.479,.172,.21],[.468,.61,.214,.268],[.563,.706,.177,.168],[.574,.785,.147,.046]],color);
      oval(0,.732,.557,.089,.13,.032,white);
      for(const s of [-1,1]){
        rod([s*.076,.247,.616],[s*.076,.817,.452],.023,steel);
        rod([s*.071,.243,-.617],[s*.071,.299,-.102],.039,dark);
        rail([[s*.151,.597,-.57],[s*.169,.715,-.714],[s*.14,.716,-.855]],.014,steel);
        rod([s*.164,.542,-.818],[s*.164,.542,-.86],.029,amber,.031,.25);
        rod([s*.081,.253,-.624],[s*.126,.528,-.418],.023,steel);
      }
      for(const z of [-.844,-.786,-.721])rod([-.15,.714,z],[.15,.714,z],.011,steel);
      shell([[.448,.46,.07,.019],[.604,.519,.097,.024],[.742,.488,.094,.019],[.848,.393,.065,.02]],trim);
      rod([0,.762,.483],[0,.989,.381],.048,color);
      oval(0,.572,-.817,.096,.046,.036,tail,.442);
      box(0,.423,-.8,.17,.094,.03,dark);
    }
  });
  const steer=kit(({oval,rod,rail,box})=>{
    const width=q?.439:.39;
    for(const s of [-1,1]){
      rail([[0,.014,0],[s*.152,.034,0],[s*.281,.115,-.029],[s*width,.119,-.073]],.02,steel);
      rod([s*(width-.132),.117,-.032],[s*width,.119,-.076],.03,dark);
      rod([s*(width-.111),.113,-.006],[s*(width-.007),.088,-.019],.009,steel);
      box(s*(width-.128),.104,-.04,.045,.043,.052,rubber);
      box(s*(width-.128),.118,-.066,.026,.023,.012,s>0?tail:amber);
      if(!q){
        rod([s*.228,.095,.016],[s*.299,.32,.027],.01,dark);
        oval(s*.307,.328,.052,.074,.047,.024,color);
        oval(s*.307,.329,.042,.066,.04,.024,steel);
        oval(s*.149,.091,.043,.039,.024,.039,amber,.23);
      }
    }
    oval(0,.081,0,.155,.084,.099,color);
    box(0,.139,-.053,.155,.067,.057,dark,-.63);
    box(0,.144,-.069,.129,.042,.037,'#6ab7cf',-.63,0,.35);
    if(!q){
      rod([0,.082,.043],[0,.082,.117],.096,steel,.09,0,16);
      oval(0,.082,.122,.074,.074,.022,lens,.767);
    }
  });
  const material=new T.MeshStandardMaterial({vertexColors:true,roughness:.52,metalness:.07,side:T.DoubleSide});
  material.userData.noToy=true;
  material.onBeforeCompile=s=>{
    s.vertexShader='attribute float aVehicleLamp; varying float vVehicleLamp;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n vVehicleLamp=aVehicleLamp;');
    s.fragmentShader='varying float vVehicleLamp;\n'+s.fragmentShader.replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n totalEmissiveRadiance+=vColor.rgb*(.137+vVehicleLamp);');
  };
  return {body,steer,wheel,material,radius,track,front,rear,ySeat,zSeat};
}
export function makeIslandRide(T,quad=false){
  if(!cache.has(T))cache.set(T,[]);
  const g=cache.get(T)[quad?1:0]??=build(T,quad);
  const root=new T.Group(),wheels=[],steer=new T.Mesh(g.steer,g.material),hull=new T.Mesh(g.body,g.material);
  root.name=quad?'海滩四轮摩托':'海风踏板电动车';
  steer.position.set(0,quad?.95:.975,quad?.34:.381);
  root.add(hull,steer);
  for(const z of [g.front,g.rear])for(const x of quad?[-g.track,g.track]:[0]){
    const tire=new T.Mesh(g.wheel,g.material);tire.position.set(x,g.radius,z);
    tire.userData.front=z>0;tire.userData.radius=g.radius;root.add(tire);wheels.push(tire);
  }
  return {root,wheels,steer,seat:[0,g.ySeat,g.zSeat]};
}
