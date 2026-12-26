import {fitout} from './arcade_kit.js?v=1012';
import {styles} from './hotel_salons.js?v=1012';

// 前厅和客房以黄铜框实物微缩景提示所在酒店。后板朝 +Z，离墙深度 0.28。
export function gallery(k,id,x,y,z,s=1,artOnly=false){
  const [hotel,title,hue,wood,pale,dark,pop]=styles[id];
  const gold='#e1b269',light='#fff0c5',tau=Math.PI*2;
  const b=(u,v,w,a,d,e,c,r)=>k.box(x+s*u,y+s*v,z+s*w,s*a,s*d,s*e,c,r);
  const bar=(x1,y1,z1,x2,y2,z2,r,c,n=7)=>k.beam(x+x1*s,y+y1*s,z+z1*s,x+x2*s,y+y2*s,z+z2*s,s*r,c,n);
  b(0,0,0,3.92,1.99,.15,dark);b(0,.055,.079,3.82,1.89,.067,gold);b(0,.11,.118,3.71,1.774,.036,hue);
  for(const m of [-1,1]){
    b(m*1.899,.04,.191,.067,1.89,.246,wood);
    b(m*1.845,.04,.19,.031,1.891,.173,light);
    b(0,.953+m*.893,.17,3.867,.069,.311,wood);
  }
  bar(-1.17,1.298,.145,-1.17,1.298,.174,.341,light,28);
  for(let j=0;j<28;j++){
    const u=(j-13.5)*.126;
    b(u,.136,.183,.125,.36+.12*Math.sin(j*.39)+.047*Math.sin(j*1.67),.054,j%4?wood:gold);
  }
  if(id==='conrad'||id==='panji'){
    // 两座弯曲的塔身或书城剪影
    for(const m of [-1,1])for(let j=0;j<21;j++){
      const q=j/20,u=.12+.46*m;
      b(u+m*.24*q*q,.25+j*.068,.235,.582-.19*q,.068,.109,j%3?pale:gold);
      b(u+m*.24*q*q,.25+j*.068,.296,.386-.149*q,.046,.018,hue);
    }
    if(id==='panji')for(let j=0;j<12;j++){
      const u=-1.449+j*.17;
      b(u,.195,.322,.127,.371+.047*(j%5),.142,[pop,hue,gold][j%3],.12);
    }
  }else if(id==='kempinski'){
    // 链桥和垂索
    for(const m of [-1,1])b(.16+m*.77,.25,.25,.116,1.19,.11,gold);
    b(0,.437,.269,3.57,.089,.171,light);
    for(let i=-13;i<13;i++){
      const curve=i=>1.02+.286*Math.cos((i-7.1)*.49);
      bar(.16+i*.118,curve(i),.258,.16+(i+1)*.118,curve(i+1),.258,.024,pale);
      b(.16+i*.118,.493,.27,.014,curve(i)-.493,.024,gold);
    }
  }else if(id==='lujianghotel'){
    // 鼓浪屿红瓦洋楼
    for(let q=0;q<5;q++){
      const u=-1.269+.627*q,a=.668+.22*(q%3);
      b(u,.19,.26,.55,a,.106,pale);
      for(const m of [-1,1]){
        bar(u+m*.32,a+.193,.27,u,a+.389,.27,.069,pop);
        for(let j=0;j<3;j++)b(u+m*.114,.267+j*.201,.331,.129,.126,.043,dark);
      }
    }
  }else if(id==='westin'){
    for(let n=0;n<5;n++){
      const u=n*.51-.68,v=1.12+.29*Math.sin(n*1.66);
      for(const m of [-1,1])bar(u,v,.287,u+.237*m,v+.132,.198,.043,n%2?pale:light);
    }
  }else{
    for(let j=0;j<17;j++){
      const a=j*2.399,r=.139*Math.sqrt(j+1),u=.23+1.64*r*Math.sin(a),v=1+r*Math.cos(a);
      bar(.159,.26,.234,u,v,.267,.016,wood);
      for(let m=0;m<5;m++)bar(u,v,.28,u+.161*Math.sin(m*tau/5),v+.161*Math.cos(m*tau/5),.292,.057,j%3?pop:pale);
      bar(u,v,.282,u,v,.346,.061,gold);
    }
  }
  b(0,.076,.377,3.681,.05,.128,gold);
  for(let j=-5;j<=5;j++)b(.29*j,1.852,.267,.226,.033,.038,light);
  if(!artOnly)k.sign(x,y-.351*s,z+.167*s,3.3*s,.359*s,title+'   /   行政层',dark,light,0,hotel+'   ·   饮品工坊与城市礼物');
}

export function towerGallery(T,scene,TH,TW,f){
  const k=fitout(T,scene,'海峡双帆 · '+f.n);
  k.root.position.set(TW.x,f.y,TW.z);k.root.rotation.y=TH;
  gallery(k,'conrad',f.c[0],1.738,f.core[3]+.079,.39);
  return k.flush();
}
