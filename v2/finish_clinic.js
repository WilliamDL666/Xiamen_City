// 中山医院八处室内和两家分院两层。沿原来各层的平面定位，分诊、叫号、楼梯、推床区保留通行空间。
import {carve} from './finish_carve.js?v=1012';
import {posy,book,printWall,penCup,readingLamp,gold,shell,jade,amber,oak} from './finish_objects.js?v=1012';
const foam='#e3f5ee',aqua='#147e8a',teal='#0b5b73',coral='#d53749',steel='#8ca8ae',sea='#1076ac';
export function finishMedical(root,id){
  const urgent=id==='er',tm=id.startsWith('tcm'),retro=id==='history',tone=urgent?coral:tm||retro?'#82312c':id.startsWith('first')||id==='clinic'||id==='exam'?sea:aqua;
  carve(root,'鹭岛医疗 · '+id,k=>{
    const {box:b,sign,line,at,disk,pot,ring,ball,shade}=k;
    function clean(x,y,z,large=false){
      at(x,y,z,0,large?1.27:1,()=>{
        shade(0,.002,0,.168,.134,.34);
        b(foam,0,.139,0,.167,.271,.133,.041);
        b(tone,0,.146,.066,.135,.122,.008);
        b(shell,0,.147,.072,.071,.024,.006);
        b(shell,0,.147,.072,.023,.072,.006);
        disk(tone,0,.282,0,.041,.039,10);
        disk(steel,0,.321,0,.019,.042,10);
        b('#ffffff',0,.352,.031,.06,.026,.124,.01);
        b(steel,0,.341,.097,.027,.022,.022);
      });
    }
    function pharmacy(x,y,z,sgn=1){
      at(x,y,z,0,sgn,()=>{
        b(steel,0,.042,0,.64,.083,.382,.035);
        b(foam,0,.089,0,.609,.028,.326,.014);
        for(let i=0;i<6;i++){
          const d=i%3,l=(d-1)*.176,t=i<3?.066:-.085;
          const col=[sea,amber,jade,coral,teal,steel][i];
          pot(shell,l,.107,t,[[0,.05],[.113,.053],[.14,.037],[.153,.036]],9);
          disk(col,l,.175,t,.055,.046,10);
          disk(col,l,.265,t,.043,.031,10);
        }
      });
    }
    function forms(x,y,z,dept='就诊须知'){
      b('#a5caca',x,y+.052,z,.544,.104,.222,.019);
      for(let j=-1;j<=1;j++){
        const w=x+j*.169,h=y+.174-.033*Math.abs(j);
        b(j?foam:tone,w,h,z,.151,.223,.088,.008);
        b(j?tone:shell,w,h+.071,z+.046,.122,.024,.003);
        for(let i=0;i<3;i++)b(j?steel:foam,w,h-.031*i,z+.046,.102,.009,.003);
      }
      sign(x,y+.06,z+.115,.495,.09,dept,'',tone,foam);
    }
    function clinicLine(x,z,w,number){
      b(tone,x,.025,z,w,.008,.05);b(tone,x,.025,z+.25,w,.008,.018);
      sign(x,.034,z+.128,1.1,.184,'请在此等候   /   '+number,'',tone,'#ffffff',0,true);
      for(const s of [-1,1])for(let j=0;j<3;j++)
        b(tone,x+(w*.5-.18*s*s-j*.13)*s,.026,z+.12,.047,.006,.244,0,-.43);
    }
    function lane(x,z,len,str,sub,num){
      // 嵌地导视，不压过原有的黄色盲道。
      for(const t of [-.386,.386])b(tone,x+t,.024,z,.025,.008,len);
      for(let i=-1;i<=1;i++){
        const q=z+i*len*.38;
        disk(tone,x,.024,q,.271,.009,24);
        b(foam,x,.03,q,.053,.006,.276);
        for(const s of [-1,1])b(foam,x+s*.065,.03,q-.068,.182,.006,.057,0,-s*.72);
      }
      sign(x,.034,z+len*.204,1.64,.435,str,sub,tone,foam,0,true);
      if(num!==undefined)sign(x,.034,z-len*.2,.685,.414,num,'',tone,foam,0,true);
    }
    function pendent(x,y,z,w,desc,sub,h){
      for(const s of [-1,1])line(steel,[[x+s*w*.395,y,z],[x+s*w*.395,h,z]],.014);
      b('#536575',x,y,z,w,.553,.14,.033);sign(x,y,z+.075,w-.048,.51,desc,sub,tone,foam);
      b('#feffec',x,y-.279,z,w-.09,.016,.101,0,0,1.5);
    }
    if(id==='hall'){
      for(const s of [-1,1]){
        clean(s*2.347,.982,1.977,true);
        shade(s*2.48,.018,1.31,1.455,1.68,.33);
        for(let i=0;i<3;i++){
          const x=s*(6.47+i*.138);
          b(gold,x,3.621,4.127,.049,1.266,.102);
        }
      }
      for(let j=0;j<3;j++)ring(j===1?shell:'#ccac6f',0,4.757-j*.019,1.44,3.06-j*.321,1.422-j*.116,.039,j===1?2.15:0,42);
      // 线雕白鹭，几何轮廓与门诊大厅原椭圆灯盘同轴。
      for(let i=0;i<7;i++){
        const a=i*Math.PI*2/7,x=1.91*Math.sin(a),z=1.44+.872*Math.cos(a),y=4.13+.206*Math.sin(a*2);
        line(gold,[[x,y,z],[x,4.8,z]],.006);
        at(x,y,z,a*.69,.85,()=>{
          ball('#fffcf7',0,0,0,.124,.042,.068);
          for(const s of [-1,1])line(shell,[[0,.018,0],[.08,.104,.196*s,1.6],[.033,.13,.32*s],[-.12,.171,.49*s,.08]],.041,5,.78);
          line(gold,[[.091,.019,0],[.162,.068,0],[.257,.06,0,.1]],.022);
        });
      }
      sign(0,.024,6.22,1.72,.46,'综 合 服 务','INFORMATION',teal,foam,0,true);
      clinicLine(0,3.755,1.803,'01');
    }else if(id==='ward'||urgent){
      clean(-2.53,.932,3.884);clean(2.53,.932,3.884);
      forms(0,.93,3.786,urgent?'急诊流程':'入院须知');
      clinicLine(0,5.414,4.517,urgent?'ER':'1F');
      for(const s of [-1,1]){
        const x=urgent?s*5.719:s*3.75+1.94;
        printWall(k,x,1.836,urgent?-1.686:-1.893,1.913,1.098,0,urgent?2:3,steel);
      }
    }else if(id==='medical'){
      for(const s of [-1,1]){
        for(const x of [5.74,13.28])printWall(k,x*s,1.878,-1.589,2.29,1.327,0,s<0?0:2,oak);
        clean(-8+s*2.31,.984,5.52);
      }
      lane(0,3.92,8.7,'内 科 病 房','MEDICINE','02');
      pendent(0,2.974,3.88,5.78,'←  花园休憩室       康复训练区  →','GARDEN       •       REHABILITATION',3.643);
    }else if(id==='clinic'||id==='exam'){
      const y=id==='exam'?1.13:.987,z=id==='exam'?-3.7:-5.61;
      clean(-2.22,y,z+.093,true);forms(0,y,z+.151,id==='exam'?'体检安排':'候诊指引');
      penCup(k,2.21,y,z,teal);clinicLine(0,z+1.73,4.825,'03');
      lane(0,3,8,id==='exam'?'体 检 接 待':'门 诊 分 诊','RECEPTION',id==='exam'?'03':'02');
      if(id==='exam')for(const x of [-6.355,6.355])printWall(k,x,1.824,-2.876,1.815,1.36,0,x>0?0:1,steel);
    }else if(id==='history'){
      for(const s of [-1,1]){
        b(gold,s*2.21,.023,1.83,.05,.009,8.948);
        for(let i=0;i<12;i++)b('#a96f46',s*(i%2?2.5:2.6),.023,5.77-i*.639,.208,.014,.208,.003,.785);
      }
      sign(0,.032,5.858,2.695,.596,'振 河 楼   ·   1928','XIAMEN  /  ARCHIVE',tone,shell,0,true);
    }else if(id==='service'){
      for(const x of [-6.11,-3.39,-.67]){
        clean(x+1.087,1.016,-6.359);forms(x-.057,1.016,-6.479,'便民服务');
        clinicLine(x,-4.635,2.39,'04');
      }
      lane(0,2.49,8,'便 民 服 务','SERVICES','04');
    }else if(id.endsWith('ward')){
      const center=tm?-3.26:2.06;
      forms(center,1.031,4.926,'入院须知');clean(center+2.38,1.031,4.884,true);
      pharmacy(center-2.189,1.031,4.71);
      clinicLine(center,6.53,4.81,'2F');
    }else{
      clean(2.041,1.007,.891,true);
      forms(.768,1.008,1.029,'门诊服务');book(k,-.19,1.009,.919,-.09,'导诊手册',tone,1.42);
      for(const i of [16.89,18.02,19.437])pharmacy(i,1.011,2.533);
      clean(14.33,1.011,2.518);
      clinicLine(16.91,4.46,5.89,'01');clinicLine(0,2.979,4.432,'1F');
      lane(0,6.831,5.564,tm?'中 医 门 诊':'门 诊 导 诊','INFORMATION');
      if(tm){
        for(const x of [-2.1,1.938])readingLamp(k,x,1.009,.497,.82);
      }else posy(k,-2.054,1.011,.745,1.34,sea,2);
    }
  },{range:52});
}
