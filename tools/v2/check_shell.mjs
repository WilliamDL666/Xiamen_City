// 离线检查中华城「街上看得见真室内」（地编 2026-12-24）：在 node 里用假画布把整座室内真搭出来，不用开游戏页面
// 量：传送到门口几帧看得见真室内、最长一帧；各个机位室内多少面、人占多少（和游戏里量的差一两万面）
// 用法（仓库根目录）：node tools/v2/check_shell.mjs；BURST=1 时给 mall_core.js 临时打上 M.burst 的补丁（文件里已经有了就不用）
import {registerHooks} from 'node:module';const TB_=new URL('../../assets/vendor/three-0.160.0/',import.meta.url).href,R=new URL('../../v2/',import.meta.url).href;
import fs from 'node:fs';import {fileURLToPath} from 'node:url';
registerHooks({load(u,c,n){const r=n(u,c);if(process.env.BURST&&/mall_core\.js/.test(u)){let t=r.source.toString();const k=t.split('performance.now() - t0 < 4').length-1;t=t.replaceAll('performance.now() - t0 < 4','performance.now() - t0 < (M.burst || 4)');if(k!==2)console.log('补丁对不上',k);r.source=t;}return r;},resolve(s,c,n){if(s==='three')return n(TB_+'build/three.module.js',c);if(s.startsWith('three/addons/'))return n(TB_+'examples/jsm/'+s.slice(13),c);return n(s,c);}});
const real=console;for(const k of ['warn','error'])real[k]=(...a)=>{const t=a.map(x=>x?.stack||String(x)).join(' ').slice(0,260);(globalThis.LOG??=new Map()).set(t,(LOG.get(t)||0)+1);};
const el=()=>new Proxy(function(){},{get:(t,k)=>{if(k===Symbol.toPrimitive)return()=>0;if(k in t)return t[k];if(k==='getContext')return()=>g2;if(k==='style'||k==='classList'||k==='dataset')return el();if(k==='width'||k==='height')return 64;return ()=>el();},set:(t,k,v)=>{t[k]=v;return true;},apply:()=>el()});
const g2=new Proxy({},{get:(t,k)=>k in t?t[k]:k==='measureText'?s=>({width:String(s).length*20}):k==='getImageData'||k==='createImageData'?(a,b,w,h)=>({data:new Uint8ClampedArray((w||a||1)*(h||b||1)*4),width:w||a,height:h||b}):()=>({addColorStop(){}}),set:(t,k,v)=>{t[k]=v;return true;}});
globalThis.location={search:'',href:R};globalThis.window=globalThis;globalThis.addEventListener=()=>{};globalThis.removeEventListener=()=>{};globalThis.document={createElement:()=>({width:64,height:64,style:{},classList:{add(){},remove(){},toggle(){}},dataset:{},append(){},appendChild(){},addEventListener(){},setAttribute(){},querySelector:()=>el(),querySelectorAll:()=>[],getContext:()=>g2,toDataURL:()=>'data:,',remove(){}}),body:{children:[],childNodes:[],append(){},appendChild(){},querySelectorAll:()=>[],style:{},classList:{add(){},remove(){},contains:()=>false}},head:el(),getElementById:()=>null,querySelector:()=>null,querySelectorAll:()=>[],addEventListener(){},fonts:{load:async()=>[],ready:Promise.resolve()}};
globalThis.localStorage={getItem:()=>null,setItem(){}};globalThis.fetch=async u=>({ok:true,json:async()=>JSON.parse(fs.readFileSync(fileURLToPath(new URL(String(u),R).href.split('?')[0]),'utf8'))});globalThis.Image=class{};
const T=await import('three');T.PMREMGenerator&&0;
const cam=new T.PerspectiveCamera(60,1.78,.1,2000),scene=new T.Scene();const fakeRT={texture:new T.Texture()};
const T2=Object.assign({},T,{PMREMGenerator:class{fromScene(){return fakeRT;}dispose(){}}});
const ctx={THREE:T2,scene,camera:cam,onFrame:[],__P:cam.position,renderer:{capabilities:{getMaxAnisotropy:()=>4},domElement:{height:1080}},surfaces:[],blockers:[],spots:[],marks:[],ground:()=>10,ctex:c=>new T.CanvasTexture(c),addColl(){},cv:(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h||w;return [c,g2];}};
const lod=new T.Group();lod.position.set(-1195.6,10,-1310.3);const zm=new T.MeshStandardMaterial();zm.name='zf_door';lod.add(new T.Mesh(new T.PlaneGeometry(),zm));scene.add(lod);
const {DEF}=await import(R+'mall_zhonghua.js?v=1012'),{mountZhonghua}=await import(R+'mall_zhonghua_mount.js?v=1012');
const f=DEF.frame.face,TW=(x,z)=>[-1195.6+x*Math.cos(f)+z*Math.sin(f),-1310.3-x*Math.sin(f)+z*Math.cos(f)];
const put=(p,t)=>{const [x,z]=TW(...p),[a,b]=TW(...t);cam.position.set(x,11.6,z);cam.lookAt(a,11.6,b);cam.updateMatrixWorld(true);};
cam.position.set(9000,20,9000);const Sh=await mountZhonghua(ctx,lod);if(!Sh){real.log('没装上',[...(globalThis.LOG||[])].slice(0,5));process.exit();}
const M=Sh.M,frame=()=>{const t=performance.now();for(const q of ctx.onFrame)q(1/30);return performance.now()-t;};
const jump=async(p,t)=>{const r={帧:0,室内搭好:0,看得见:0,最长:0,总:0};for(let i=0;i<40;i++)frame();put(p,t);for(let i=0;i<4000;i++){const d=frame();r.帧++;r.最长=Math.max(r.最长,d);r.总+=d;if(!r.室内搭好&&M.built){r.室内搭好=i;}if(M.built&&Sh.uIn.value>=1){r.看得见=i;break;}if(M.state==='failed')break;await new Promise(q=>setTimeout(q,0));}r.最长=Math.round(r.最长);r.总=Math.round(r.总);return r;};
const away=()=>{cam.position.set(9000,20,9000);for(let i=0;i<60;i++)frame();return M.state;};
real.log('第一次',await jump([-40,18.8],[-40,0]),M.state,M.err||'');if(M.state!=='built'){real.log([...(globalThis.LOG||[])].slice(0,6));process.exit();}
for(let k=0;k<2;k++){real.log(away(),await jump([-40,18.8],[-40,0]));}
for(let i=0;i<1500;i++){frame();if(i%20==0)await 0;}
const cnt=m=>{const g=m.geometry;return ((g.index?g.index.count:g.attributes.position?.count||0)/3)*(m.isInstancedMesh?m.count:1);};
for(const [n,a,b] of [['街对面',[-38.6,37],[-40.2,16]],['门口两米',[-40,19],[-40,0]],['橱窗前',[-47.5,21.2],[-50.5,12]],['南区正门外',[53,38],[60,22]],['后门外',[-40,-44],[-40,-30]],['南门两米',[60,20],[60,6]],['背对楼',[-40,30],[-40,60]],['进门',[-40,12],[-40,-10]]]){put(a,b);for(let i=0;i<40;i++)frame();
 const o={};let t=0;const w=(q,k)=>{if(!q.visible)return;if(q.isMesh){const c=cnt(q);t+=c;o[k]=(o[k]||0)+c;}for(const c of q.children)w(c,k);};if(M.built.root.visible)for(const c of M.built.root.children)w(c,/^folk/.test(c.name)?'人':'其他');const s=M.built.crowd.stats;real.log(n,'模式',Sh.mode,'共',(t/1e4).toFixed(1),'万 人',((o.人||0)/1e4).toFixed(1),'站着近中远',s.near,s.mid,s.far,'走动',s.dn);}
real.log([...(globalThis.LOG||[])].slice(0,4).map(q=>q.join(' x').slice(0,160)).join('\n'));process.exit();
