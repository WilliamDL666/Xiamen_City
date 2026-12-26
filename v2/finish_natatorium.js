// 文园路。主池和训练池各自以真实场地的 s/t 轴建模，池边标线、出发台与游戏用泳道对齐。
import {carve} from './finish_carve.js?v=1012';
const chalk='#fff6de',ink='#163851',mint='#50bbbc',blue='#1570ac',sea='#146587',orange='#f08232',red='#c74037',
glass='#6bafca',silver='#bfd7dc',sand='#f4bf64',teal='#127e83',wood='#a75f32',paper='#f1eddb';
const {PI,cos,sin}=Math,both=[-1,1];
function rescue(k,x,y,z,yaw=0,s=1){
  k.at(x,y,z,yaw,s,()=>{
    for(let i=0;i<8;i++){
      const arc=[];
      for(let j=0;j<=6;j++){
        const a=PI*(i+j/6)/4;
        arc.push([.261*cos(a),.261*sin(a),0]);
      }
      k.line(i%2?chalk:'#ea5336',arc,.082,8);
    }
    k.line(ink,Array.from({length:24},(_,i)=>[.359*cos(i*PI/12),.359*sin(i*PI/12),-.042]),.012,4,0,true);
  });
}
function locker(k,x,y,z,w=1,i=0){
  const start=i*9;
  k.at(x,y,z,0,w,()=>{
    k.box(ink,0,1.117,0,1.459,2.212,.183,.03);
    for(let col=-1;col<=1;col++)for(let row=0;row<3;row++){
      const t=3*col+row+4,u=col*.478,v=.586+.639*row;
      const tone=[teal,mint,blue,glass,sea][(start+t)%5];
      k.box(tone,u,v,.112,.454,.618,.071,.02);
      k.box(ink,u+.137,v-.096,.167,.102,.174,.048,.02);
      k.box(sand,u+.137,v-.079,.193,.052,.024,.017,.004);
      for(let j=0;j<3;j++)k.box(ink,u-.047,v-.217+j*.029,.189,.012,.011,.004);
      k.sign(u-.033,v+.124,.151,.25,.119,String(start+t).padStart(2,'0'),'',tone,chalk);
    }
    k.box(silver,0,.198,.126,1.442,.12,.078,.012);
  });
}
function hall(k){
  for(const s of both){
    k.at(-26,0,1+1.864*s,s>0?PI:0,1,()=>{
      // 所有储物柜与自助机的面板内嵌，实际通道净宽保留。
      k.box(ink,0,.209,0,9.97,.401,.109,.018);
      k.box(mint,0,1.078,0,9.98,.087,.129,.009);
      k.box(blue,0,2.932,0,9.966,.19,.115,.016);
      k.box(chalk,0,3.351,.015,9.95,.393,.101,.017);
      if(s>0){
        for(const v of [-3.19,-1.659])locker(k,v,.021,.015,1,v===-3.19?0:1);
        k.box(ink,1.613,1.732,.021,4.217,2.029,.12,.04);
        for(let j=-1;j<=1;j++){
          const x=1.61+1.358*j;
          k.box(glass,x,1.806,.086,1.314,1.693,.054,.009);
          for(let u=-2;u<=2;u++)k.box('#73b9d5',x+.24*u,2.049,.117,.113,.75,.008,.003);
          k.box(teal,x,1.623,.123,1.306,.118,.014);
          k.box(ink,x,1.201,.155,.758,.471,.051,.04);
          k.box(silver,x,1.226,.181,.717,.361,.018,.016);
          k.box(ink,x,1.316,.194,.187,.043,.023,.011);
          k.sign(x,2.366,.139,.976,.327,['泳具','售票','咨询'][j+1],'',blue,chalk);
          k.box(wood,x,.942,.09,1.349,.107,.206,.012);
        }
        k.box(teal,1.607,.493,-.01,4.118,.806,.208,.04);
        k.sign(1.614,.556,.106,3.84,.369,'服务台     /     INFORMATION','',teal,chalk);
        k.sign(-2.437,2.582,.11,2.688,.418,'临时储物柜','LOCKERS',ink,chalk);
      }else{
        for(const u of [-3.28,-1.74])locker(k,u,.021,.015,1,u===-3.28?2:3);
        k.sign(-2.535,2.566,.105,2.527,.393,'更衣区','CHANGING AREA',sea,chalk);
        k.box(ink,1.604,1.837,.061,3.21,1.783,.096,.039);
        k.box(chalk,1.606,1.837,.115,3.139,1.708,.017,.009);
        for(let i=0;i<3;i++){
          const x=.618+i*.986;
          k.box([mint,blue,orange][i],x,1.85,.127,.855,1.564,.014,.007);
          for(let j=0;j<7;j++)k.box(chalk,x,1.193+.057*j,.139,.515+.165*cos(j),.014,.008);
          k.sign(x,2.376,.143,.804,.338,['泳 道','更 衣','热 身'][i],'',ink,chalk);
          for(let j=0;j<3;j++)k.line(chalk,Array.from({length:15},(_,m)=>[x+(m-7)*.045,1.697+j*.139+.034*sin(m),.152]),.015,4);
        }
      }
      rescue(k,4.218,1.722,.116,0,1.128);
      for(let j=-2;j<=2;j++){
        k.box(ink,j*2.476,1.785,-.049,.119,3.542,.179,.008);
        k.box(silver,j*2.476,1.967,.04,.041,2.649,.022);
      }
    });
    k.box(blue,-26,.011,1+1.326*s,9.94,.013,.108);
    k.box(sand,-26,.012,1+1.429*s,9.94,.014,.034);
    k.box(mint,-26,3.456,1+1.271*s,9.97,.22,.248);
    k.box(chalk,-26,3.337,1+1.271*s,9.93,.026,.13,0,0,.61);
  }
  for(let i=-5;i<=5;i++){
    const x=-26+i*.981;
    k.box(silver,x,.004,1,.014,.006,3.88);
    k.box(chalk,x,3.54,1,.046,.106,2.312);
    if(i%2===0&&Math.abs(i)<4){
      k.disk(ink,x,3.518,1,.181,.048,16);k.disk(chalk,x,3.485,1,.121,.026,16,.411);
    }
  }
  for(const s of both){
    const x=-26+s*4.232;
    k.box(ink,x,2.986,1,.151,.769,2.356,.058);
    k.sign(x+.079*s,2.998,1,2.271,.666,s>0?'更衣区  ·  出口':'游泳馆  ·  训练池',s>0?'EXIT':'TRAINING POOL',ink,chalk,s*PI*.5);
    k.box(mint,x,2.638,1,.154,.04,2.189,.009,0,.22);
    for(const t of both)k.box(silver,x,3.411,1+t*.809,.033,.362,.039);
  }
  for(const z of [6,-4]){
    k.at(-20.922,0,z,PI*.5,1,()=>{
      for(const x of [-2,2])k.box(sea,x,1.742,0,.12,3.479,.086,.009);
      k.sign(0,3.064,.035,3.774,.441,z===6?'更衣区  ·  储物':'游泳馆  ·  服务台','',teal,chalk);
    });
  }
}
function pool(k,tower){
  for(let i=0;i<8;i++){
    const t=-4.25+2.5*i;
    k.at(-25.012,0,t,-PI/2,1,()=>{
      k.box(blue,0,.019,.996,1.17,.033,.368,.011);
      k.sign(0,.04,1,1.082,.327,'泳道   '+(i+1),'',blue,chalk,0,true);
      k.box(ink,0,.409,.643,.516,.309,.024,.014);
      k.sign(0,.409,.661,.46,.267,'0'+(i+1),'',ink,chalk);
      k.box(mint,0,.716,.65,.553,.054,.059,.016);
      k.line(silver,[[-.26,.376,.354],[-.312,.374,.786],[-.283,.179,.874],[.293,.179,.874],[.312,.374,.786],[.26,.376,.354]],.021,7);
      k.shade(.01,.009,.36,.623,.53,.21);
    });
    k.at(25.033,0,t,PI/2,1,()=>{
      k.box(sea,0,.016,.48,.963,.023,.645,.028);
      k.sign(0,.029,.458,.873,.566,'0'+(i+1),'',sea,paper,0,true);
      k.box(blue,0,-.368,-.066,1.423,.707,.067,.021);
      k.box(orange,0,-.129,-.107,1.417,.133,.041,.011);
    });
  }
  for(const end of both){
    for(let i=0;i<84;i++)k.box(i%2?mint:blue,i*.594-24.664,.016,end*12.645+4.5,.581,.025,.17,.009);
    for(const d of both){
      const z=4.5+13*d;
      k.box(silver,end*19.96,1.505,z,.059,3.017,.059,.018);
      k.ball(orange,end*19.96,3.066,z,.076,.087,.076,8);
      k.disk(sea,end*19.96,.127,z,.115,.25,10);
    }
    k.line(ink,Array.from({length:25},(_,i)=>[end*19.96,2.776+.195*((i-12)/12)**2,-8.5+26*i/24]),.014,4);
    for(let i=-17;i<=17;i++){
      const y=2.772+.195*(i/18)**2,z=4.5+i*.704;
      // 沿钢索悬挂的渐收三角旗。保留水面和泳道线的原碰撞。
      k.line([red,chalk,blue,orange][(i+20)%4],[[end*19.96,y,z],[end*20.01,y-.419,z,.032]],.262,4);
    }
    for(const x of [-22.5,21.26]){
      const z=4.5+12.521*end;
      for(const n of both)k.line(silver,[[x+n*.367,-1.146,z-.151*end],[x+n*.367,.503,z-.151*end],[x+n*.367,.673,z-.09*end],[x+n*.367,.751,z+.067*end],[x+n*.367,.751,z+.31*end],[x+n*.367,.641,z+.422*end],[x+n*.367,.007,z+.422*end]],.041,8);
      for(let j=0;j<3;j++)k.box(mint,x,-.109-.309*j,z-.134*end,.751,.056,.172,.01);
    }
  }
  for(const x of [-12,8]){
    for(const dx of both)k.box(red,x+dx*.328,.927,-8.504,.052,1.853,.073);
    k.sign(x,1.697,-8.529,.661,.257,'救生员','',red,chalk);
    rescue(k,x,.981,-8.444);
    for(let l=0;l<5;l++)k.box(silver,x+.364,.19+l*.36,-8.93,.07,.044,.663,.009);
  }
  const {s,t}=tower;
  k.at(s-2.017,0,t,-PI/2,1,()=>{
    k.box(blue,0,5.291,.031,6.914,10.536,.093,.022);
    for(const n of both){
      for(let i=0;i<3;i++)k.box(i%2?mint:chalk,n*(2.876+i*.242),5.293,.099,.102,10.549,.051,.008);
      k.box(sea,n*3.524,5.321,-1.959,.057,10.5,3.922);
      for(let i=-3;i<=3;i++)k.box(i%2?mint:chalk,n*3.565,5.336,i*.481-1.93,.042,10.452,.137);
    }
    k.sign(0,1.49,.088,2.712,.602,'跳 水 池','D I V I N G',blue,chalk);
    for(const [h,dt,len] of [[3,-2.5,4],[5,2.5,5],[7.5,-1.5,5.5],[10,1.5,6]]){
      // +x 对应场地 +t，+z 是平台伸入池水的方向。
      k.box(mint,dt,h+.015,len*.5,2.059,.03,len-.049);
      k.box(blue,dt,h-.163,len+.049,2.188,.287,.032);
      k.sign(dt,h-.157,len+.068,.814,.22,h+' M','',blue,chalk);
      k.box(sand,dt,h+.031,len-.073,2.024,.012,.09);
      for(const m of both){
        const x=dt+m*1.033;
        for(let j=0;j<=3;j++){
          const z=.17+j*(len-1.609)/3;
          k.box(chalk,x,h+.484,z,.068,.959,.073,.017);
        }
        for(const y of [.481,.94])k.line(y<.5?silver:chalk,[[x,h+y,.062],[x,h+y,len-1.456],[x,h+y-.133,len-1.319],[x,h+.046,len-1.266]],.044,7);
        k.line(mint,[[dt+m*.808,h-.328,len*.673],[dt+m*.808,h-1.695,.091]],.144,6);
      }
    }
  });
}
export function natatoriumTrim(mesh,a,b,da,db,tower){
  const layout=(f,y)=>({x:f.o[0],y,z:f.o[1],yaw:Math.atan2(-f.sz,f.sx),range:185});
  carve(mesh,'文园路 · 出发台和跳水台',k=>pool(k,tower),layout(a,da));
  carve(mesh,'文园路 · 储物柜和服务窗',hall,layout(b,db));
}
