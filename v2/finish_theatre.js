// 厦大建南大会堂。门厅的红木、海棠窗与礼堂的织物和旧黄铜沿用原场馆色彩。
import * as T from 'three';
import {carve,crafted} from './finish_carve.js?v=1012';
import {shell,gold,oil,tea,jade,amber,bottle,workPad,book,penCup,cup,posy} from './finish_objects.js?v=1012';
const {PI,sin,cos}=Math;
const claret='#7d1930',wood='#713523',sand='#dbb673',cherry='#ba293b',wine='#4d1c23',milk='#fff3ca';
// 椅背位于本地 +Z，观众看本地 -Z。共享一份有木壳、包边、扶手和软垫的截面几何。
export function hallSeat(){
  if(!crafted)return;
  const pos=[],rgb=[],faces=[];
  const sweep=(rings,orient)=>{
    let first=pos.length/3,n=0;
    for(let j=0;j<rings.length;j++){
      const [d,w,h,tint,bevel=.05]=rings[j],c=new T.Color(tint);
      const loop=[[-w+bevel,-h],[w-bevel,-h],[w,-h+bevel],[w,h-bevel],
        [w-bevel,h],[-w+bevel,h],[-w,h-bevel],[-w,-h+bevel]];
      n=loop.length;
      for(const [x,y] of loop){pos.push(...orient(x,y,d));const v=.94+.06*y/h;rgb.push(v*c.r,v*c.g,v*c.b)}
      if(j)for(let i=0;i<n;i++){
        const h=first+(j-1)*n,a=h+i,b=h+(i+1)%n;
        faces.push(a,b,b+n,a,b+n,a+n);
      }
    }
    const last=first+n*(rings.length-1);
    for(let j=1;j<n-1;j++)faces.push(first,first+j+1,first+j,last,last+j,last+j+1);
  };
  sweep([[-.061,.213,.237,cherry],[-.029,.247,.298,'#d64346'],[.047,.253,.311,claret],
    [.066,.245,.3,sand],[.085,.232,.29,wood]],(x,y,d)=>[x,y+.734,.205+y*.125+d]);
  sweep([[.334,.219,.198,wine],[.372,.252,.231,claret],[.423,.249,.228,cherry],[.45,.219,.206,'#ce3b43']],(x,y,d)=>[x,d,-y-.043]);
  const block=(x,y,z,w,h,d,c)=>{
    const k=pos.length/3,col=new T.Color(c);
    for(let j=0;j<8;j++){const s=j&2?1:.78;pos.push(x+(j&1?w:-w)/2,y+(j&2?h:-h)/2,z+(j&4?d:-d)/2);rgb.push(s*col.r,s*col.g,s*col.b)}
    for(const f of [[0,2,3,1],[4,5,7,6],[0,4,6,2],[1,3,7,5],[0,1,5,4],[2,6,7,3]])
      faces.push(k+f[0],k+f[1],k+f[2],k+f[0],k+f[2],k+f[3]);
  };
  block(0,.83,.315,.104,.046,.014,sand);
  block(0,.183,0,.101,.36,.273,'#442c33');block(0,.021,0,.297,.049,.331,oil);
  for(const s of [-1,1]){
    block(s*.257,.485,.125,.038,.274,.089,wood);
    block(s*.257,.622,.043,.052,.033,.33,sand);
    block(s*.257,.643,.041,.055,.035,.341,tea);
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
  g.setIndex(faces);g.computeVertexNormals();
  return g;
}
function petals(k,x,y,z,r,n,angle=0){
  const {line,ball}=k;
  for(let j=0;j<n;j++){
    const a=angle+2*PI*j/n;
    const v=(t,s)=>[x+r*t*cos(a+s),y+r*t*sin(a+s),z];
    line(sand,[v(.14,0),v(.52,-.31),v(.92,-.167),v(1,0),v(.92,.167),v(.52,.31),v(.14,0)],.021*r,5,.11);
  }
  ball(milk,x,y,z,.141*r,.141*r,.069*r,9,0,.19);
}
function pendent(k,x,y,z,s){
  const {disk,line,box,ball,ring}=k;
  k.at(x,y,z,0,s,()=>{
    disk(wood,0,.41,0,.867,.09,12);
    disk(gold,0,.367,0,.92,.041,12,.15);
    disk(milk,0,0,0,.834,.717,12,.76);
    disk(wood,0,-.38,0,.91,.06,12);
    disk(gold,0,-.44,0,.82,.087,12,.17);
    disk(milk,0,-.49,0,.678,.05,12,.72);
    ring(gold,0,-.52,0,.471,.471,.029,.11,18);
    for(let i=0;i<12;i++){
      const a=i*PI/6,X=.848*sin(a),Z=.848*cos(a);
      line(wood,[[X,.367,Z],[X,-.443,Z]],.032,5);
      box(amber,X,-.073,Z,.085,.259,.052,.022,a,.08);
    }
    ball(amber,0,-.56,0,.135,.105,.135,9);
  });
}

function lobby(k){
  const {box,sign,at,line}=k;
  for(const x of [-10,0,10])pendent(k,x,6.48,23.2,.93);
  for(const x of [-7,7])for(const z of [20.5,26]){
    box(wood,x,1.93,z,1.266,.846,1.266,.033);
    for(const [y,w] of [[1.679,1.306],[2.278,1.309],[2.378,1.257],[7.15,1.31]]){
      box(gold,x,y,z,w,.049,w,.014,0,.11);
    }
    for(const s of [-1,1]){
      for(const sx of [-1,1])box(gold,x+s*.437,4.8,z+sx*.565,.038,4.7,.031,.01);
      at(x,4.92,z,s===1?0:PI,1,()=>{
        box(claret,0,0,.571,.59,1.8,.041,.038);
        petals(k,0,.172,.607,.23,6);
        line(sand,[[0,-.113,.61],[0,-.58,.61]],.021,5,.1);
        box(sand,0,.612,.605,.359,.026,.023,.006);
      });
    }
  }
  for(const sx of [-1,1]){
    const x=13*sx;
    box(wood,x,5.351,16.972,3.211,.721,.215,.067);
    sign(x,5.387,17.087,2.774,.504,(sx>0?'东':'西')+'  ·  池座入口','AUDITORIUM',claret,milk);
    for(const dx of [-1.27,1.27])box(sand,x+dx,3.398,16.97,.063,3.2,.064);
    for(let i=0;i<2;i++)box(gold,sx*(1.528-i*.094),1.566,24.19,i?.018:.039,.006,11.13);
  }
  at(-15.25,2.7,27.35,PI,1,()=>{
    box(wood,0,-.61,.571,4.451,1.121,.087,.041);
    for(const s of [-1,1]){
      box(sand,0,-.62+s*.444,.624,4.364,.026,.034);
      for(let i=3;i<=13;i++)box('#a46639',s*(.149*i+.053),-.618,.624,.062,.773,.039);
    }
    petals(k,0,-.566,.64,.316,7,.235);
    sign(.32,.141,.455,.838,.254,'演 出 服 务','PROGRAMMES',claret,milk);
    box(gold,.32,.019,.456,.894,.038,.116,.013);
    workPad(k,-.849,.018,-.008,2.72,1);
    penCup(k,-.323,.008,-.012,claret);
    posy(k,-1.758,0,.043,1.37,jade,1);
    bottle(k,-1.231,0,.163,jade);
    cup(k,-.48,0,-.283,.91,claret);
    for(let i=0;i<3;i++)book(k,.249,.048*i,-.033,i*.062,'琴声鹭岛',i===2?claret:sand,1.31);
    for(let j=0;j<3;j++){
      const x=1.008+.295*j;
      box(tea,x,.023,.147,.278,.061,.219,.014);
      box(gold,x,.195,.102,.264,.36,.072,.012);
      sign(x,.199,.141,.248,.349,['弦 乐','校 歌','咏 叹'][j],'',j===0?jade:j===1?claret:oil,shell);
    }
  });
  for(const [i,x] of [-17,-15.4,-13.8].entries()){
    box(wood,x,4.364,29.196,1.314,2.108,.111,.021);
    box(sand,x,4.364,29.266,1.228,1.979,.055,.011);
    sign(x,4.362,29.299,1.121,1.86,['山海','琴音','百年'][i],'',claret,shell,0,false,'print');
  }
}

function auditorium(k,rake){
  const {box,sign,at,line}=k;
  for(const x of [-6.8,6.8])for(const z of [-10,-2,6,12])pendent(k,x,13.55,z,1.08);
  for(const s of [-1,1]){
    for(let i=0;i<=8;i++){
      const z=16.3-i*4.225;
      box(wood,s*20.067,8.891,z,.315,11.276,.537,.071);
      for(const h of [3.53,6.436,13.156,14.321])box(sand,s*20.024,h,z,.511,.141,.797,.041);
      if(i===8)continue;
      at(s*20.213,0,z-2.1125,-s*PI/2,1,()=>{
        for(const y of [4.61,10.44]){
          const h=y<7?2.425:4.893;
          for(const sx of [-1,1]){
            box(wood,sx*1.035,y,.044,.163,h,.417,.011);
            box(sand,sx*.898,y,.181,.061,h,.19);
            box(wood,0,y+sx*h*.5,.036,2.443,.151,.432,.02);
            for(let j=0;j<3;j++){
              const x=sx*(1.157+.173*j);
              box(j%2?claret:'#932938',x,y,.095,.204,h+.224,.206,.072);
              box(sand,x,y-.18*h,.191,.193,.084,.045,.016);
            }
          }
        }
        box(wood,0,6.89,.019,3.477,1.424,.173,.04);
        box(sand,0,6.89,.117,3.401,1.29,.033,.039);
        box(wine,0,6.89,.15,3.284,1.198,.053,.033);
        petals(k,0,6.886,.197,.49,8);
        for(const sx of [-1,1]){
          box(sand,sx*1.1,6.89,.17,.792,.028,.04);
          box(milk,sx*1.492,6.89,.214,.113,.583,.084,.023,0,.84);
        }
      });
    }
    for(let i=0;i<26;i++){
      const z=13.2-i*.95,y=rake(z),x=11.595*s;
      at(x,y,z,s*PI/2,1,()=>{
        box(wine,0,.318,0,.356,.42,.044,.036);
        sign(0,.366,.031,.266,.166,String(i+1).padStart(2,'0')+' 排','',wine,milk);
        box(milk,0,.22,.031,.256,.025,.012,0,0,.85);
      });
    }
    for(const edge of [11.72,14.19]){
      const x=edge*s;
      line(sand,[[x,rake(-11)+.032,-11],[x,rake(14)+.032,14]],.022,5,.122);
    }
  }

  // 楼座压条和舞台口的双层镜框，保留移动幕布原来的空间。
  box(wood,0,7.23,6.388,40.8,1.011,.143,.016);
  for(const y of [6.734,7.735])box(gold,0,y,6.268,40.64,.091,.107,.016,0,.038);
  for(let i=-9;i<=9;i++){
    const x=i*2.083;
    at(x,7.243,6.264,PI,1,()=>{
      box(claret,0,0,0,1.96,.779,.119,.034);
      petals(k,0,0,.075,.313,6);
      for(const s of [-1,1])box(sand,s*.635,0,.055,.413,.028,.098);
    });
  }
  for(let i=-3;i<=3;i++)for(const s of [-1,1]){
    const x=s*(10.8+.238*(i+3));
    box(i%2?wine:claret,x,5.925,-17.091,.271,10.426,.316,.106);
    box(gold,x,4.132,-16.92,.25,.173,.065,.016);
  }
  for(const s of [-1,1]){
    for(const h of [1.53,10.544,11.114])box(wood,10.349*s,h,-17.023,1.032,.215,.268,.048);
    box(wood,10.324*s,5.968,-17.079,.492,9.224,.301,.022);
    for(let j=0;j<6;j++)petals(k,10.324*s,2.345+j*1.435,-16.881,.22,6);
    for(let i=0;i<3;i++)box(sand,s*(10.326+i*.67),1.32-i*.33,-15.67,.652,.045,.11,.016);
    box(wine,15.628*s,6.382,-17.262,2.942,8.11,.29,.048);
    box(sand,15.628*s,6.382,-17.095,2.732,7.91,.061,.047);
    box(wood,15.628*s,6.382,-17.028,2.526,7.714,.095,.043);
    for(let j=-2;j<=2;j++)petals(k,15.628*s,6.382+j*1.508,-16.926,.655,8);
  }
  for(const y of [10.534,11.25])box(wood,0,y,-17.03,20.93,.155,.224,.025);
  for(let i=-7;i<=7;i++){
    const x=i*1.28;
    box(wine,x,10.883,-17.069,1.197,.535,.181,.019);
    petals(k,x,10.883,-16.941,.24,6);
    for(const s of [-1,1])box(sand,x+.401*s,10.879,-16.924,.238,.026,.043);
  }
  box(gold,0,1.084,-15.39,19.99,.074,.098,.021);
  for(let i=-9;i<=9;i++){
    box(wine,i,.755,-15.413,.936,.491,.082,.051);
    box(sand,i,.786,-15.354,.637,.038,.038);
    box(gold,i,1.334,-15.607,.427,.052,.198,.024);
    box(milk,i,1.392,-15.615,.318,.065,.134,.024,0,.96);
  }
}
export function finishTheatre(inner,rake){
  if(!crafted)return;
  carve(inner,'建南 · 门厅与服务台',lobby,{range:48});
  carve(inner,'建南 · 池座与舞台口',k=>auditorium(k,rake),{range:74});
}
