// 同一套烘焙行人走动时只更新每个实例的步幅，不为每个顾客单独提交骨骼。
import {cast} from './island_cast.js?v=988';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

export const currentCrowd = !new URLSearchParams(globalThis.location?.search).has('oldpv976');

export function visitor(o, i) {
  const base = {...o,top:['tee','shirt','hoodie','shirt'][i%4],face:['oval','heart','soft','square'][i%4]};
  if (!currentCrowd) return base;
  if (o.age === 'elder') return {...base,face:'long',eyes:'calm',hairStyle:'side',top:'cable',glasses:'round'};
  if (o.age === 'kid') return {...base,face:'heart',top:'varsity',bottom:'shorts',eyes:'lash',blush:true};
  const outfit = cast[[3,1,8,0,11,7,0,10,12,4,6,3,9,0,11,1][i]].look;
  // 坐着与站着共享一套造型。席间不背包，逛街时手提袋由实例单独跟随。
  return {...o,...outfit,skin:o.skin,bag:null,k:1,w:1};
}

export function strideMaterial(T) {
  const mat = new T.MeshStandardMaterial({vertexColors:true,roughness:.77});
  mat.userData.toy=true;
  mat.customProgramCacheKey=()=> 'shopping-stride-v1';
  mat.onBeforeCompile=sh=>{
    // 每批实例的颜色通道存左右摆幅、提袋标记和身高校正，织物颜色用原来的顶点色。
    sh.vertexShader='attribute vec2 aPart;\n'+sh.vertexShader
      .replace('#include <color_vertex>', 'vColor.xyz = color.xyz;')
      .replace('#include <begin_vertex>', `
        vec3 transformed=position;
        float joint=floor(aPart.x*10.+.5);
        if(joint>.5){
          float swing=instanceColor.r;
          float scaleY=instanceColor.b;
          float angle=joint==1.?swing*.36:joint==2.?-swing*.36:joint==3.?-swing*mix(.26,.13,instanceColor.g):swing*.26;
          float pivot=aPart.y*scaleY;
          float a=cos(angle),b=sin(angle);
          transformed.yz=mat2(a,b,-b,a)*(transformed.yz-vec2(pivot,0.))+vec2(pivot,0.);
          if(joint<2.5)transformed.y-=.035*scaleY*swing*swing;
        }
      `);
  };
  return mat;
}

// 牛皮纸侧褶、上沿、封套、提绳与菱形烫印合成一份几何。
export function paperBag(T){
  const parts=[];
  function add(g,col){
    const c=new T.Color(col),p=g.attributes.position;
    const colors=new T.BufferAttribute(new Float32Array(p.count*3),3);
    for(let j=0;j<p.count;j++)colors.setXYZ(j,c.r,c.g,c.b);
    g.setAttribute('color',colors);parts.push(g);
  }
  add(new T.BoxGeometry(.125,.263,.269),'#fbf5ee');
  add(new T.BoxGeometry(.126,.025,.271).translate(0,-.108,0),'#c0a079');
  add(new T.BoxGeometry(.115,.003,.254).translate(0,.132,0),'#674138');
  for(const side of [-1,1]){
    add(new T.BoxGeometry(.006,.069,.069).rotateX(Math.PI/4).translate(side*.063,0,0),'#ac8957');
    add(new T.BoxGeometry(.007,.038,.038).rotateX(Math.PI/4).translate(side*.064,0,0),'#fff4cc');
    const guide=[[-.079,.125],[-.061,.197],[0,.22],[.061,.197],[.079,.125]].map(([z,y])=>new T.Vector3(side*.045,y,z));
    add(new T.TubeGeometry(new T.CatmullRomCurve3(guide),10,.006,4,false),'#684b35');
  }
  const g=mergeGeometries(parts);parts.forEach(p=>p.dispose());return g;
}
