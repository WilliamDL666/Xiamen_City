// 西堤夜窗。橱窗里按店铺陈列面包、咖啡、水果、书本和花束，细小器物只在近处造型。
const cream='#fff1cb',iron='#2c4044',coffee='#673c28',brass='#d7aa61';
const colors=['#865035','#3c7561','#91403d','#d49153','#265f7d','#ebd7a7'];
const herbs=['#32604c','#548746','#839b55'];
export function cabinet(f,u,d0,row,bay,tint){
  const key=(bay+row)%3,light='#f8bc79';
  const width=d0-.187;
  // 面包房、甜品店冷柜。底座、瓷盘、酥皮，招牌点心按口味分层陈列。
  if([2,3,7,9,12,13,14].includes(row)&&key!==0){
    for(let j=0;j<2;j++){
      const y=.793+.434*j;
      f.box(u,y,.437,width,.036,.414,'#ddb97f',.34);
      f.panel(u,y-.016,.65,width,.012,cream,light);
      for(let s=-1;s<=1;s++){
        const x=u+s*width*.303;
        f.pole(x,y+.029,.46,.183,.034,cream,.26,9);
        if((s+row+j)%3===0){
          f.orb(x,y+.119,.464,.194,.097,.118,'#bf7034',.46);
          for(let i=-1;i<=1;i++)f.panel(x+i*.082,y+.151,.57,.022,.068,'#efbc76',.51,0,0,-.46);
        }else{
          const crust=j?'#6d3d29':'#e49b53';
          f.pole(x,y+.116,.467,.132,.15,crust,.48,8);
          f.pole(x,y+.19,.467,.136,.045,cream,.44,8);
          f.pole(x,y+.113,.467,.134,.031,'#edc499',.38,8);
          f.orb(x-.02,y+.24,.472,.049,.056,.048,'#d93645',.46);
        }
        f.panel(x,y+.07,.65,.125,.062,cream,.48,0,-.35);
      }
    }
    return;
  }
  if(row===8&&key!==1){
    for(let s=0;s<2;s++){
      const y=.797+s*.517;
      f.box(u,y,.434,width,.052,.368,brass,.35);
      const n=Math.floor(width/.143);
      for(let j=0;j<n;j++){
        const w=width/n,x=u+(j-(n-1)*.5)*w,h=.227+.056*((j*3+s+bay)%4);
        f.box(x,y+h*.5+.026,.457,w*.91,h,.234,colors[(j+s*3+bay)%6],.41);
        f.panel(x,y+.078,.578,w*.77,.012,cream,.36);
      }
    }
    return;
  }
  if(row===1||key===2){
    // 陶盆与花束。
    for(let j=-1;j<=1;j++){
      const x=u+j*width*.287,t=.94+(j===-1?.16:0),h=t-.749;
      f.pole(x,t-h/2,.437,.097,h,j===0?tint:'#d6905d',.34,7,.132);
      for(let i=0;i<5;i++){
        const a=x+.15*Math.sin(i*2.45),b=t+.563+.231*Math.sin(i+row+j);
        f.beam([x,t,.44],[a,b,.429],.02,herbs[0],.31);
        f.orb(a,b-.13,.48,.073,.123,.04,herbs[i%3],.34,0,0,-.67*i);
        f.orb(a,b,.469,.081,.079,.072,(i+bay)%2===0?'#f68678':cream,.4);
      }
    }
    return;
  }
  if(key===0){
    // 半自动咖啡机，两只萃取头、压力表、接水盘和带豆仓的磨豆机。
    f.box(u,1.105,.419,.888,.691,.276,iron,.36);
    f.box(u,1.355,.484,.998,.268,.35,tint,.42);
    f.box(u,.811,.473,.928,.107,.363,brass,.51);
    f.box(u,1.487,.465,1.001,.034,.388,brass,.52);
    for(let a of [-1,1]){
      f.pole(u+a*.234,1.181,.579,.079,.105,iron,.36,8);
      f.beam([u+a*.234,1.133,.577],[u+a*.394,1.133,.644],.041,coffee,.47);
      f.pole(u+a*.236,.934,.556,.065,.137,cream,.5,8,.092);
      f.pole(u+a*.089,1.34,.666,.063,.016,cream,.45,10,.063,Math.PI/2);
      f.panel(u+a*.089,1.337,.68,.008,.069,iron,.28,0,0,.42*a);
      f.panel(u+a*.331,1.344,.664,.131,.034,'#cfa16c',light);
      for(let j=0;j<2;j++)f.pole(u+a*(.094+j*.188),1.563,.489,.082,.114,cream,.47,7,.068);
    }
    const x=u+width*.363;
    f.box(x,1.012,.452,.237,.528,.219,iron,.34);
    f.pole(x,1.437,.45,.083,.329,coffee,.45,9,.147);
    f.pole(x,1.616,.45,.149,.032,iron,.39,10);
    return;
  }
  // 牛皮纸袋、封口贴和茶叶罐。统一底边以免浮空。
  for(let l=0;l<2;l++){
    const y=.775+.481*l;
    f.box(u,y,.425,width,.042,.401,brass,.42);
    for(let i=-2;i<=2;i++){
      const x=u+i*width*.186,h=.2+.068*((row+i+8+l)%3),paper=colors[(row+i+l+6)%6];
      if((i+row+l)%3===0){
        f.pole(x,y+.15,.448,.095,.258,coffee,.54,8);
        f.pole(x,y+.291,.448,.097,.031,brass,.51,8);
      }else{
        f.box(x,y+.021+h/2,.455,.173,h,.134,paper,.41);
        f.box(x,y+h+.025,.455,.175,.043,.054,'#c29667',.5);
      }
      f.panel(x,y+.13,.546,.113,.094,'#fae8bd',.51);
      f.panel(x,y+.132,.549,.077,.019,coffee,.35);
    }
  }
}
