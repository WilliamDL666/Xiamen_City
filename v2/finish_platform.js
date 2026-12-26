// 每个方向单独建站台。外缘、地面、车门和乘车判断都使用同一站台本地坐标。
import * as T from 'three';
import {repeatDetail} from './finish_transit.js?v=1012';
import {carve} from './finish_carve.js?v=1012';
import {HALF} from './stop_rules.js?v=1012';

const sky='#4291c4',ink='#1c405f',steel='#b7cfd4',pale='#f6f3dd',tile='#d4cbb9',blue='#145686',gold='#ffc556',dark='#193440',iris='#226f97',pearl='#fff8ec',coral='#c3583e';
const sides=[-1,1];
const lip=.353,back=-2.26;
function shell(k,e){
  const {box:B,line:L}=k,d=e-back,mid=(e+back)/2;
  B(ink,0,-.47,mid,2*HALF+.062,.822,d+.042);
  B(tile,0,-.066,mid,2*HALF,.132,d+.024);
  B(steel,0,-.31,e+.013,2*HALF,.465,.026);
  B(blue,0,-.19,back-.038,2*HALF,.607,.086);
  for(const x of [-9,-5,-1,3,7,9.84]){
    L(ink,[[x,-.67,back],[x,-1.087,-.781],[x,-1.241,.19]],.124,6);
    B(steel,x,1.616,back+.103,.141,3.243,.155);
    B(ink,x,3.25,mid,.15,.225,d+.095);
    L(blue,[[x,2.107,back+.135],[x,2.642,back+.475],[x,3.13,.26]],.096,6);
  }
  B(iris,0,.52,back,2*HALF,1.048,.097);
  B(blue,0,1.083,back+.026,2*HALF,.096,.174);
  B(ink,0,2.843,back,2*HALF,.228,.133);
  B(sky,0,3.402,mid,2*HALF+.76,.218,d+.445,.066);
  B(ink,0,3.221,e+.087,2*HALF+.52,.312,.146);
  B(gold,0,3.153,e+.166,2*HALF+.5,.042,.027);
  B(pale,0,3.035,e-.183,2*HALF,.044,.146,0,0,.84);
  for(const a of sides){
    const x=a*(HALF-.077);
    B(ink,x,1.572,back+.062,.146,3.147,.182);
    B(blue,x,.468,mid,.12,.94,d-.021);
    B(steel,x,.987,mid,.168,.079,d+.045);
    B(ink,x,1.568,e-.164,.142,3.157,.145);
    B(gold,x,1.497,e-.164,.163,.148,.16);
    B(steel,x,3.232,mid,.173,.259,d+.354);
  }
}
function inside(k,e){
  const {box:B,line:L,sign:S}=k;
  const front=e-.293;
  // 坐凳与玻璃隔栏留有空位，乘客能从站台中心一直走到车头。
  for(const x of [-6.14,-2.97,3.539,7.1]){
    for(const t of sides)B(steel,x+t*.839,.206,-1.63,.109,.417,.414,.027);
    B(ink,x,.39,-1.64,2.66,.089,.373);
    for(let j=-2;j<=2;j++){
      const u=x+j*.541,col=x<-4?coral:j===0?'#2b93af':blue;
      k.pillow(col,u,.485,-1.586,.498,.114,.485,ink,.02,0,0,7);
      B(ink,u,.685,-1.833,.39,.442,.041,.015);
      k.pillow(col,u,.754,-1.778,.471,.374,.083,ink,-.1,0,0,7);
    }
    for(const t of [-1,0,1])L(steel,[[x+t*1.355,.47,-1.368],[x+t*1.355,.638,-1.434],[x+t*1.355,.645,-1.842]],.023,7);
  }
  for(const [a,b] of [[-10.4,-9.31],[-7.17,-4.94],[-3.28,-1.65],[1.89,4.62],[6.48,10.39]]){
    const u=(a+b)/2,w=b-a;
    B(ink,u,.201,e-.117,w,.407,.087);
    B(sky,u,.49,e-.117,w,.201,.061);
    B(steel,u,.997,e-.117,w+.058,.083,.107);
    for(const x of [a,b])B(ink,x,.48,e-.117,.069,1.038,.098);
    if(w>1.5)S(u,.302,e-.17,1.149,.205,'请在黄线内候车','',blue,pearl,Math.PI);
  }
  for(let j=-20;j<=20;j++){
    const x=j*.51;
    B(j%2?'#ffcb50':'#fdb748',x,.013,front,.494,.021,.181);
    if(j%2===0)B('#aaa598',x,.006,-.494,.014,.009,2.877);
    for(const z of [-.053,0,.053])B('#ffedac',x,.027,front+z,.351,.009,.013);
  }
  for(const z of [-1.24,-.22,.773])B('#aaa598',0,.006,z,2*HALF-.05,.009,.014);
  B(ink,0,.91,back+.11,2*HALF,.054,.067);
  B(gold,0,1.531,back+.047,2*HALF,.074,.043);
  B(steel,0,1.622,back+.051,2*HALF,.044,.035);
  B(pale,0,3.096,-1.165,20.99,.102,.203,0,0,1.28);
  for(const x of [-7,-3,1,5,8.99]){
    B(ink,x,2.158,-2.097,1.602,1.461,.096,.015);
    S(x,2.158,-2.037,1.485,1.321,Math.abs(x*13)|0,'','#b9e1df','#206275',0,false,'print');
    B(blue,x,2.98,-2.087,1.481,.066,.257);
    B('#feecc0',x,2.939,-2.035,1.396,.026,.137,0,0,.81);
  }
  B(ink,-8.265,2.769,front,1.596,.45,.113,.02);
  S(-8.265,2.77,front-.065,1.52,.389,'上车    ↑','BOARD',blue,pale,Math.PI);
  S(-8.265,2.77,front+.065,1.52,.389,'前门上车','BOARD',blue,pale);
  for(const a of sides){
    B(dark,-8.265+a*.62,3.051,front,.047,.264,.048);
    B(steel,a*4.09,2.725,-.291,.127,.968,.19);
    B(blue,a*4.09,2.527,-.291,.119,.516,1.54);
    B(gold,a*4.09,2.271,-.291,.137,.036,1.54);
    S(4.09*a+.068,2.527,-.291,1.466,.44,'← 上车区','BOARDING',blue,pale,Math.PI/2);
    S(4.09*a-.068,2.527,-.291,1.466,.44,'候车区','WAITING',blue,pale,-Math.PI/2);
  }
  for(const x of [-9.937,9.882]){
    B(dark,x,1.833,-2.036,.634,.783,.27,.026);
    B(coral,x,1.835,-1.888,.546,.692,.048);
    S(x,1.847,-1.86,.511,.255,'紧急呼叫','HELP',coral,pearl);
    k.ball(gold,x,1.604,-1.834,.071,.071,.041,10,0,.73);
  }
}
function barrierGlass(){
  const g=new T.BoxGeometry(21.21,1.65,.05);
  const mat=new T.MeshStandardMaterial({color:'#72cadb',roughness:.23,metalness:.15,transparent:true,opacity:.236,depthWrite:false});
  mat.userData.toy=true;
  return parent=>{
    const pane=new T.Mesh(g,mat);pane.position.set(0,1.911,back-.023);
    pane.name='BRT · 候车亭玻璃';parent.add(pane);
  };
}

export function makePlatforms(ctx,bays,deck){
  const putGlass=barrierGlass(),near=[];
  for(const b of bays?.values()||[]){
    if(!b.rapid||!b.parts)continue;
    const origin=deck(b.qx,b.qz),e=b.edge;
    const y=b.y=origin+lip;
    const g=new T.Group();g.name='BRT · '+b.name;g.position.set(b.x,y,b.z);g.rotation.y=b.yaw;ctx.scene.add(g);
    putGlass(g);
    repeatDetail(g,'BRT · 外站台 '+e,0,0,0,0,1650,k=>shell(k,e));
    repeatDetail(g,'BRT · 候车厅 '+e,0,0,0,0,126,k=>inside(k,e));
    carve(g,'BRT · 站名 '+b.name,k=>{
      for(const t of sides){
        const z=t>0?e+.174:back-.102;
        k.box(ink,0,2.892,z,4.16,.736,.096);
        k.sign(0,2.892,z+t*.061,3.983,.675,b.name,'BRT    '+b.refs.join('    '),ink,pale,t>0?0:Math.PI);
      }
    },{range:184});
    near.push(b);
  }
  const match=(x,z,y)=>{
    for(const b of near){
      if(Math.abs(x-b.x)>12||Math.abs(z-b.z)>12||Math.abs(y-b.y)>6)continue;
      const u=(x-b.x)*b.c-(z-b.z)*b.s,v=(x-b.x)*b.s+(z-b.z)*b.c;
      if(Math.abs(u)<HALF+.08&&v>back-.085&&v<b.edge+.076)return [b,u,v];
    }
  };
  (ctx.surfaces??=[]).push((x,z,y)=>{
    const hit=match(x,z,y);
    return hit && y>=hit[0].y-.67 ? hit[0].y:null;
  });
  (ctx.blockers??=[]).push((x,z,y)=>{
    const hit=match(x,z,y);if(!hit)return false;
    const [b,u,v]=hit;
    if(y<=b.y-.56||y>=b.y+2.18)return false;
    if(Math.abs(u)>HALF-.266||v<back+.244)return true;
    if(v<-1.184&&[-6.14,-2.97,3.539,7.1].some(x=>Math.abs(u-x)<1.424))return true;
    if(v>b.edge-.249&&(u< -9.31||u> -7.17&&u< -4.94||u> -3.28&&u< -1.65||u>1.89&&u<4.62||u>6.48))return true;
    return false;
  });
  return near;
}
