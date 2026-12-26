import * as T from 'three';
import {crafted,carve} from './finish_carve.js?v=1012';
import {gold,shell,oil,amber,pearl,red,blue,bottle} from './finish_objects.js?v=1012';

const dark='#172537',rim='#a9875f',light='#f4e1b6',ice='#a2f2ee',ink='#0f1923',trim='#566b80';
const {PI,sin,cos}=Math;

function controls(k,x,y,z,size){
  k.at(x,y,z,PI,size,()=>{
    const {box,line,ball,sign}=k;
    box(dark,0,0,0,.512,1.356,.059,.045);
    box(rim,0,0,.022,.49,1.338,.036,.032);
    box(oil,0,0,.041,.461,1.308,.034,.032);
    sign(0,.574,.064,.344,.102,'云 端 观 光','',oil,shell);
    box(ink,0,.38,.067,.385,.224,.026,.022);
    for(let j=0;j<3;j++){
      for(const s of [-1,1]){
        const x=.1*s,y=.129-.194*j;
        for(const [r,d,col] of [[.074,.064,rim],[.062,.077,dark],[.048,.09,j===1?ice:pearl]]){
          ball(col,x,y,d,r,r,.021,12,0,j===1?.55:.07);
        }
        sign(x,y,.116,.069,.05,[['▲','▼'],['开','关'],['铃','话']][j][s===1?1:0],'',j===1?ice:pearl,ink);
      }
    }
    box(rim,0,-.42,.071,.362,.015,.014);
    for(let j=0;j<4;j++)line(ink,[[-.113,-.485-j*.03,.078],[.113,-.485-j*.03,.078]],.008,5);
    for(const a of [-1,1])for(const b of [-1,1])ball(gold,.19*a,.601*b,.069,.017,.017,.008,7);
  });
}
export function liftCabin(room,motor,w,h,d){
  if(!crafted)return;
  const x=motor?2.89:1.494,y=motor?1.987:1.55,z=d-.152,s=motor?1.384:.815;
  carve(room,'全景轿厢 · 数显与灯架',k=>{
    const {box,line,ring,disk,ball,sign}=k;
    controls(k,x,y,z,s);
    for(const t of [-1,1]){
      for(let i=0;i<3;i++){
        const a=i*.059+.17;
        box(i===1?rim:dark,t*(w-a),h-.123,0,.05,.117,d*2-.21,.01);
        box(i===1?rim:dark,0,h-.14,t*(d-a),2*w-.41,.113,.05,.01);
      }
      box(light,t*(w-.368),h-.138,0,.08,.035,2*d-.7,.009,0,.86);
      box(light,0,h-.146,t*(d-.367),2*w-.68,.04,.06,.01,0,.91);
      for(let i=-3;i<=3;i++){
        const z=d*.241*i;
        disk(rim,t*(w-.497),h-.105,z,.093,.021,12);
        disk(ice,t*(w-.497),h-.126,z,.054,.021,12,.85);
      }
      for(const p of [-1,1]){
        const a=t*(w-.14),b=(d-.136)*p;
        line(gold,[[a,1,b],[a,.32,b]],.023,8);
        ball(rim,a,1,b,.061,.061,.061);
        for(let j=0;j<3;j++)box(gold,a,.88+j*.043,b,.06,.019,.061,.008);
        box(ink,t*w*.85,.22,p*(d-.139),w*.206,.102,.066,.009);
        box(ice,t*w*.85,.227,p*(d-.108),w*.13,.038,.014,.002,0,.74);
      }
      if(motor){
        const x=t*1.794;
        for(let i=-4;i<=4;i++){
          const a=i*1.055;
          box(oil,x,.017,a,.486,.033,.977,.062);
          for(const s of [-1,1])box(amber,x+.08*s,.041,a,.237,.012,.042,.004,s*.55,.16);
        }
      }
    }
    const f=motor?1.38:.91;
    disk(rim,0,h-.099,0,f,.075,32);
    disk(oil,0,h-.142,0,f*.972,.066,32);
    ring(light,0,h-.222,0,f*.804,f*.804,.042,.95,48);
    ring(gold,0,h-.222,0,f*.651,f*.651,.017,.18,36);
    for(let i=0;i<12;i++){
      const a=i*PI/6,b=a+.247;
      line(gold,[[0,h-.22,0],[f*.42*cos(a),h-.22,f*.42*sin(a)],[f*.591*cos(b),h-.22,f*.591*sin(b)]],.011,5);
    }
    ball(light,0,h-.226,0,f*.18,.074,f*.18,12,0,.89);
    if(motor)sign(-2.545,1.839,d-.2,1.118,.421,'驻车升降','AUTO LIFT',oil,ice,PI);
  });
  const canvas=document.createElement('canvas');canvas.width=256;canvas.height=128;
  const g=canvas.getContext('2d'),tex=new T.CanvasTexture(canvas);
  tex.colorSpace=T.SRGBColorSpace;tex.generateMipmaps=false;tex.minFilter=T.LinearFilter;
  const plane=new T.Mesh(new T.PlaneGeometry(.346*s,.186*s),new T.MeshBasicMaterial({map:tex,toneMapped:false}));
  plane.name='随轿厢联动的楼层屏';plane.rotation.y=PI;plane.position.set(x,y+s*.38,z-.094*s);
  room.add(plane);
  let shown='';
  room.userData.setLevel=text=>{
    if(shown===text)return;
    shown=text;g.fillStyle=ink;g.fillRect(0,0,256,128);
    g.textAlign='center';g.textBaseline='middle';g.font='bold 86px "Segoe UI","Microsoft YaHei",sans-serif';
    g.fillStyle=ice;g.fillText(text,128,65,224);tex.needsUpdate=true;
  };
}

function wheel(k,x,y,z,r,spokes,col){
  const {line,ball,disk}=k;
  const edge=(a,b,d)=>[x+r*cos(a)*b,y+r*sin(a)*b,z+d];
  const round=(radius,depth,tone,width,n)=>{
    line(tone,Array.from({length:n},(_,i)=>edge(i*2*PI/n,radius,depth)),width,n>22?8:6,.05,true);
  };
  round(.875,0,ink,.113,28);
  round(.805,.065,oil,.093,26);
  round(.714,.132,col,.023,26);
  round(.766,.125,pearl,.015,26);
  round(.674,.079,trim,.022,26);
  for(let i=0;i<spokes;i++){
    const a=2*PI*i/spokes;
    for(const t of [-1,1])line(col,[edge(a,.13,.15),edge(a,.34,.153),edge(a+t*.158,.698,.129)],.025,6,.097);
    ball(ink,...edge(a,.199,.193),.016,.016,.008,7);
  }
  ball(col,x,y,z+.159,.116,.116,.039,10);
  ball(dark,x,y,z+.184,.063,.063,.024,10);
  disk(ink,x,y-r-.01,z,.15,.018,10);
}
function bench(k,tools){
  const {box,sign,ball,line}=k;
  box(ink,0,.526,0,5.613,1.038,.635,.068);
  box(trim,0,1.068,0,5.683,.089,.71,.03);
  box(dark,0,2.02,-.154,5.448,1.86,.17,.073);
  box(gold,0,2.939,-.011,5.546,.048,.424,.014);
  box(shell,0,2.891,.038,5.361,.034,.084,.01,0,.92);
  for(const s of [-1,1])box(rim,s*2.72,2.114,-.074,.052,1.51,.096);
  for(let i=-2;i<=2;i++){
    for(let j=0;j<3;j++){
      const x=i*1.096,y=.873-j*.269;
      box(tools?blue:oil,x,y,.327,1.061,.256,.069,.025);
      box(rim,x,y+.058,.373,.388,.022,.043,.009);
    }
    box(ice,i*1.095,.086,.357,.994,.024,.011,0,0,.67);
  }
  if(!tools){
    sign(0,2.514,-.04,3.51,.301,'轮 毂 陈 列   /   ALLOY STUDIO','',dark,shell);
    for(let i=0;i<4;i++){
      const x=(i-1.5)*1.29;
      wheel(k,x,1.824,.105,.533,5+i,[gold,trim,pearl,amber][i]);
      box(ink,x,1.149,.054,1.053,.083,.426,.021);
      sign(x,1.199,.311,.882,.142,['锻造五辐','星芒六辐','珍珠银','琥珀金'][i],'',ink,shell);
    }
    return;
  }
  sign(0,2.52,-.039,3.554,.316,'车 辆 养 护   /   SERVICE','',dark,shell);
  for(let i=0;i<9;i++){
    const x=-2.29+i*.234,h=.291+i*.035;
    line(pearl,[[x,2.097-h,.027],[x,2.106,.027]],.033,7,.104);
    ball(trim,x,2.11-h,.027,.064,.063,.026,10);
    line(pearl,[[x-.051,2.189,.033],[x-.063,2.127,.033],[x,2.084,.033],[x+.062,2.127,.033],[x+.051,2.189,.033]],.022,6);
  }
  for(let i=0;i<5;i++){
    const x=-.077+i*.205;
    line(trim,[[x,1.523,.055],[x,2.123,.055]],.015,7);
    line(i%2?amber:red,[[x,1.52,.055],[x,1.742,.055]],.038,7);
  }
  for(const x of [1.396,2.091]){
    for(let i=0;i<3;i++)line(i===1?amber:ink,Array.from({length:22},(_,j)=>[x+.236*cos(j*PI/11),1.914+.263*sin(j*PI/11),.05+.043*i]),.02,6,0,true);
    line(pearl,[[x,2.209,.009],[x,2.194,.208]],.023,7);
  }
  for(let i=0;i<8;i++)bottle(k,-2.315+i*.185,1.119,.142,[red,blue,amber,ice][i%4],1.34);
  for(let i=0;i<2;i++){
    const x=.815+i*1.086;
    box(i?blue:red,x,1.243,.096,.856,.249,.399,.032);
    box(trim,x,1.276,.098,.899,.036,.421,.009);
    for(const t of [-1,1])box(gold,x+t*.241,1.249,.312,.066,.083,.03,.012);
    line(ink,[[x-.13,1.354,.12],[x-.13,1.441,.12],[x+.13,1.441,.12],[x+.13,1.354,.12]],.027);
  }
}
export function deckStudio(room){
  carve(room,'空中车库 · 整备与轮毂展示',k=>{
    const {box,line,ring,at,sign}=k;
    for(const s of [-1,1]){
      at(s*6.52,0,-7.36,0,1,()=>bench(k,s>0));
      box(rim,2.42*s,1.875,-7.474,.089,3.74,.068,.018);
      box(light,2.49*s,1.875,-7.473,.042,3.69,.071,.015,0,.73);
      for(let i=-4;i<=4;i++){
        const x=9.925*s,z=i*1.596;
        box(i%2?rim:ice,x,2,z,.082,3.06,.104,.031,0,i%2?.08:.59);
      }
    }
    box(dark,0,1.736,-7.43,.102,3.261,.077,.015);
    for(let i=-2;i<=2;i++)box(trim,0,.027,-7.236+.058*i,4.51,.029,.022,.007);
    at(-2.102,1.658,-7.428,PI,.719,()=>controls(k,0,0,0,1));
    sign(-2.099,1.975,-7.316,.255,.115,'69 F','',dark,ice);
    for(const [i,x] of [0,-6.7,6.7].entries()){
      const col=i?gold:ice;
      ring(col,x,.065,1.45,3.023,3.023,.019,.59,82);
      ring(trim,x,.109,1.45,2.663,2.663,.014,0,74);
      for(let j=-4;j<=4;j++){
        const a=PI+j*.14;
        line(col,[[x+2.595*sin(a),.111,1.45+2.595*cos(a)],[x+2.491*sin(a),.111,1.45+2.491*cos(a)]],.011,4,.18);
      }
      sign(x,.018,-2.16,2.21,.392,'0'+(i+1)+'     /     DISPLAY','',dark,col,PI,true);
      for(let j=0;j<12;j++){
        const a=PI*j/6;
        const u=x+2.793*sin(a),v=1.45+2.793*cos(a);
        line(ink,[[u,4.3,v],[u,3.986,v]],.044,7);
        k.disk(trim,u,3.912,v,.137,.157,10);
        k.disk(light,u,3.828,v,.118,.021,10,.89);
      }
    }
  });
}
