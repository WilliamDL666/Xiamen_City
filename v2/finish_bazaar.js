// 门店专属实物，用原有柜架、餐车和进出店判定。坐标以 +Z 为柜台正面。
import {carve,crafted} from './finish_carve.js?v=1012';
import {gold,shell,blue,oil,red,amber,oak,tea,pearl,jade,bottle,book,penCup,carpet,printWall} from './finish_objects.js?v=1012';
import {saleBag,plush} from './finish_boutique.js?v=1012';
const white='#fff7df',coral='#d87557',royal='#1e4468',rice='#ebc488',berry='#9c383b',ink='#1e3745',steel='#9eaab3';
const pair=[-1,1],tone=[amber,jade,blue,red,oak,royal];
const {cos,sin,PI}=Math;

function feeder(k,x,y,z,c){
  k.pot(c,x,y,z,[[0,.089],[.009,.09],[.058,.073],[.061,.064],[.017,.056]],12);
  k.disk(tea,x,y+.038,z,.06,.012,10);
  for(let i=0;i<8;i++)k.ball(i%3?oak:amber,x+.043*sin(i*2.34),y+.048+.004*cos(i),z+.047*cos(i*2.34),.009,.011,.011,6);
}

function paw(k,x,y,z,t,r){
  k.ball(t,x,y,z,r,r*.78,r*.433,9);
  for(let i=0;i<4;i++){
    const a=-1.13+i*.75;
    k.ball(t,x+sin(a)*r*1.35,y+cos(a)*r*1.36,z,.333*r,.419*r,.223*r,7);
  }
}

function pens(k,x,z,r,n,dog){
  k.at(x,0,z,r,1,()=>{
    const {box:b}=k;
    const w=n*.95+.14,c=dog?blue:jade;
    b(oak,0,1.93,.381,w,.103,.835,.034);
    b(c,0,.229,.76,w,.372,.043,.016);
    for(let j=0;j<=n;j++)b(oak,(j-n*.5)*.95,1.142,.712,.043,1.528,.057,.012);
    for(let j=0;j<n;j++){
      const X=(j-(n-1)*.5)*.95;
      b(amber,X,.301,.801,.216,.038,.041,.013);
      paw(k,X,.148,.79,rice,.058);
      for(let i=0;i<2;i++){
        const y=i?1.2:.42;
        b(dog?'#d3e3ef':'#cfe3d6',X,y+.311,.021,.91,.65,.028);
        b('#ffefaf',X,y+.655,.355,.702,.016,.119,.003,0,.27);
        b(c,X,y+.014,.364,.843,.029,.607,.119);
        k.pillow(i?coral:'#488c81',X-.092,y+.028,.271,.512,.355,.038,pearl,-1.57,.07,2,7);
        feeder(k,X+.307,y+.03,.537,dog?creamColor:gold);
        k.ball(i?amber:coral,X-.33,y+.086,.492,.055,.055,.055);
        k.ring(pearl,X-.33,y+.086,.492,.056,.056,.01,0,10);
      }
    }
  });
}
const creamColor='#ffe2b8';

export function petFittings(parent){
  carve(parent,'宠物屋 · 寄养格与日用区',k=>{
    const {box:b,ball:B,at,sign,pot,ring,line}=k;
    pens(k,0,-5.8,0,4,false);pens(k,3.8,-4.35,-PI/2,3,true);
    for(let d of pair){
      printWall(k,d*2.536,2.522,-5.72,1.23,.89,0,d===1?4:1);
      b(jade,d*3.563,2.865,-2.846,.36,.173,5.233,.048);
      b('#ffeba3',d*3.47,2.78,-2.846,.113,.023,4.965,.005,0,.5);
    }
    for(let j=0;j<3;j++){
      at(-3.43,0,-4.3+j*1.3,PI*.5,1,()=>{
        const c=tone[j+1];
        b(c,0,1.989,-.019,1.192,.218,.229,.048);
        sign(0,1.991,.097,1.138,.196,['主食罐头','零食冻干','护理用品'][j],'',c,shell);
        for(let r=0;r<4;r++){
          const y=.131+r*.48;
          b(c,0,y-.014,.067,1.184,.042,.029);
          for(let t=0;t<4;t++){
            const x=(t-1.5)*.29,ink=tone[(j+t*2+r)%tone.length];
            if(!j){
              for(let l=0;l<2;l++){
                const h=y+l*.153;
                pot(ink,x,h,-.15,[[0,.095],[.012,.102],[.13,.101],[.139,.094]],14);
                ring(pearl,x,h+.139,-.15,.099,.099,.005);
                paw(k,x,h+.057,-.051,white,.032);
              }
            }else if(j===1){
              b(ink,x,y+.156,-.151,.227,.312,.263,.026);
              b(creamColor,x,y+.319,-.152,.246,.05,.084,.016);
              b(white,x,y+.124,-.019,.189,.122,.011,.007);
              paw(k,x,y+.104,-.012,ink,.041);
            }else{
              bottle(k,x,y,-.099,ink,1.137);
              b(gold,x,y+.326,-.061,.057,.021,.126,.009);
            }
          }
        }
      });
    }
    plush(k,-2.825,1.46,-1.889,.724,amber,1.31);
    for(let i=0;i<12;i++)ring(gold,-2.823,.116+.067*i,-1.82,.116,.116,.021,0,12);
    line(oil,[[-2.562,1.417,-1.617],[-2.562,1.129,-1.617]],.006);
    B(coral,-2.562,1.073,-1.617,.07,.07,.07);
    at(2.8,0,-2.2,0,1,()=>{
      b(jade,0,.509,.406,1.596,.884,.063,.027);
      for(let i=-7;i<=7;i++)b(oak,i*.105,.47,.447,.035,.737,.034,.01);
      b(ink,0,.532,.481,1.197,.376,.034,.018);
      sign(0,.545,.51,1.112,.32,'宠 物 用 品','CHECK OUT',ink,shell);
      saleBag(k,-.534,1.051,.044,coral,.939,.061,'猫粮');
      b(blue,.402,1.342,.123,.343,.202,.032,.019);
      sign(.402,1.348,.142,.301,.163,'收款台','',oil,white);
      book(k,-.115,1.051,.205,-.038,'领养',jade,.913);
      penCup(k,.025,1.055,-.11,amber);
      paw(k,-.809,.521,0,white,.104);
    });
    carpet(k,.004,.039,-2.71,3.47,3.955,'#894639',creamColor);
    for(let i=-2;i<=2;i++){
      const x=i*1.28;
      line(oil,[[x,3.159,-2.97],[x,2.876+.071*cos(i*2),-2.97]],.012);
      pot(i%2?red:jade,x,2.724+.071*cos(i*2),-2.97,[[0,.195],[.08,.151],[.166,.066]],14);
      B('#fff4be',x,2.718+.071*cos(i*2),-2.97,.141,.091,.141,10,0,.54);
    }
  });
}

function label(k,x,y,z,w,h,title,sub,c){
  k.box(ink,x,y,z,w+.022,h+.022,.027,.009);
  k.sign(x,y,z+.017,w,h,title,sub,c,white);
}
function warm(k,x,id){
  const {box:b,ball:B,line,ring}=k;
  k.at(x,1.173,-.089,0,1,()=>{
    ring(steel,0,.167,0,.291,.291,.017,.08);
    for(const s of pair){
      line(oil,[[s*.253,.147,-.088],[s*.323,.214,-.057],[s*.323,.214,.057],[s*.253,.147,.088]],.013,7);
      b(ink,.271*s,-.033,0,.089,.041,.172,.016);
    }
    for(let j=0;j<15;j++){
      const a=j*2.47,r=.185*Math.abs(sin(j*.85))+.028;
      const tone=id==='duck'?j%3===0?jade:'#9c4527':id==='peanut'?'#e6bb71':j%3?jade:'#e69a3d';
      B(tone,cos(a)*r,.135+.01*sin(a),sin(a)*r,.027,.017,.028,6);
    }
    const l=-1;
    line(steel,[[.109*l,.135,.094],[.218*l,.244,.056],[.243*l,.44,0]],.014,7);
    line(oak,[[.226*l,.313,.04],[.265*l,.537,-.039]],.02,7);
    B(steel,.122*l,.142,.1,.063,.027,.052,9);
  });
}
export function hawker(k,st,i){
  const {id,price,food}=st,{box:b,line,ball:B,disk,sign,ring}=k;
  const stew=['noodle','soup','peanut','duck'].includes(id),grill=['skewer','sea','oyster','roll','pancake'].includes(id);
  const bar=['juice','tea'].includes(id);
  const w=stew?2.82:grill?3.08:2.54,col=stew?berry:grill?ink:bar?jade:'#6b3854';
  const p=stew?'鲜汤慢煮':grill?'即点即烤':bar?'手作现调':'厦门甜品';
  k.shade(0,.028,0,w+.031,1.33,.317);
  for(const s of pair){
    const u=s*(w/2-.127);
    for(let j=0;j<4;j++)ring(j===1?gold:'#ffaf5e',u,1.753+.064*j,.68,[.149,.163,.167,.16][j],[.149,.163,.167,.16][j],.0055,.22,16);
    for(let j=-2;j<=2;j++)line(j%2?red:gold,[[u+j*.009,1.565,.676],[u+.016+j*.016,1.425+.009*cos(j),.698]],.005,4);
    for(let j=0;j<3;j++)b(gold,u,.354+j*.247,.397,.087,.034,.072,.01);
  }
  b(col,0,.722,.436,w-.273,.156,.051,.011);
  for(let l=-4;l<=4;l++)b(l%2===0?gold:rice,l*(w-.479)/9,.723,.473,.11,.029,.014,0,0,.15);
  b(oak,0,.9,.49,w-.03,.058,.021,.007);
  for(let i=0;i<4;i++){
    const x=i*.45-.724;
    const h=1.988+.013*sin(i),str=p[i];
    b(col,x,h,.477,.391,.279,.024,.008);
    sign(x,h+.014,.493,.33,.239,str,'',col,white);
    b(gold,x,h-.099,.493,.352,.012,.004);
  }
  // 菜牌、找零托和调味架在点单侧，给摊主留出操作空间。
  const sx=w*.5-.349;
  b(tea,sx,.994,.364,.371,.041,.157,.021);
  label(k,sx,1.108,.404,.289,.182,'¥ '+price,food,col);
  for(let j=-4;j<=4;j++){
    const x=j*.231,z=-.464;
    const name=bar?['蜜','糖','茶']:['盐','蒜','椒'];
    b(col,x,1.263+j%2*.035,z+.059,.098,.088,.021,.004);
    sign(x,1.263+j%2*.035,z+.071,.091,.077,name[(4+j)%3],'',col,white);
    disk(ink,x,1.391+j%2*.041,z,.026,.045,8);
  }
  if(stew){
    for(let s of pair)warm(k,s*.424,id);
    for(let j=-4;j<=4;j++)line(oak,[[.998,.994,0],[1.027+j*.021,1.262+.021*cos(j),.031]],.006,5);
    for(let j=0;j<6;j++)ring(blue,-.994,.999+.034*j,0,.167,.167,.005,.034,13);
  }else if(grill){
    if(['oyster','pancake'].includes(id)){
      for(let s of pair){
        const x=.459*s;ring(steel,x,1.069,-.026,.377,.377,.017,.06,18);
        line(ink,[[x+s*.331,1.031,-.122],[x+s*.572,1.119,-.194]],.028,7);
        for(let i=0;i<5;i++)B(jade,x+.116*sin(i*3),1.092,.135*cos(i*1.8),.019,.012,.02,6);
      }
    }else{
      for(let j=-5;j<=5;j++){
        if(id==='skewer'){
          const x=j*.146;
          line(woodStick,[[x,1.194,.267],[x,1.194,.561]],.012,6);
          for(let n=0;n<9;n++)B(n%3===0?creamStick:amber,x+.031*sin(j*2.8+n),1.265,-.233+n*.058,.007,.007,.008,5);
        }
        b(ink,j*.151,1.037,.428,.078,.045,.023,.005);
        b('#ff721e',j*.151,1.037,.433,.059,.026,.019,0,0,.767);
      }
      for(let a of pair)b(steel,a*.903,1.136,.02,.024,.083,.823,.014);
    }
    for(let s of pair)bottle(k,s*1.263,.976,-.224,s<0?red:gold,1.057);
  }else if(bar){
    for(let j=-1;j<=1;j++){
      const x=j*.466;
      ring(creamStick,x,1.489,-.119,.172,.172,.009,0,13);
      disk(ink,x,1.556,-.119,.062,.054,10);
      label(k,x,1.343,.036,.237,.105,(id==='tea'?['乌龙','鲜奶','抹茶']:['芒果','红茶','青柠'])[j+1],'',col);
      b(steel,x,1.162,.122,.116,.051,.096,.012);
      b(ink,x,1.124,.159,.037,.066,.038,.006);
    }
    for(let j=-3;j<=3;j++){
      const x=j*.302;
      ring(pearl,x,1.115,.303,.064,.064,.009,0,11);
      line(j%2?red:jade,[[x,1.112,.303],[x+.044,1.243,.303]],.008,6);
      B('#ffeed2',x,1.057,.365,.035,.031,.009,7);
    }
  }else{
    for(let j=-3;j<=3;j++){
      b(creamStick,j*.265,1.065,.096,.209,.075,.016,.004);
      const x=j*.265;
      B(amber,x,1.077,.111,.015,.017,.012,6);
      line(steel,[[x+.065,1.154,-.192],[x+.098,1.265,-.246],[x+.11,1.307,-.306]],.009,5);
    }
    for(const s of pair)b(ink,0,1.448,s*.258-.068,1.956,.029,.036,.006);
  }
  if(st.side&&id!=='sea'){
    const x=2.317;
    ring(gold,x,.727,-.01,.514,.514,.011,.121,18);
    b(creamStick,x,.751,.294,.302,.02,.135,.025,-.1);
    for(let j of pair){
      b(tea,x,.767,.295+.025*j,.262,.012,.009,0,-.1);
      ring(gold,x,.406,j*.787,.199,.199,.012,.1,14);
    }
    b(jade,x,.806,-.333,.164,.109,.092,.014);
    b(white,x,.874,-.328,.113,.072,.022,.006);
  }
}
const woodStick='#bf8354',creamStick='#f2dcb2';

export function finishStalls(g,stalls){
  if(!crafted)return;
  const models=new Map();
  for(let i=0;i<stalls.length;i++){
    const st=stalls[i],id=st.id+Number(st.side);
    if(!models.has(id)){
      const base=carve(g,'曾厝垵 · '+st.food,k=>hawker(k,st,i),{x:st.x,y:st.y,z:st.z,yaw:st.yaw,range:28});
      models.set(id,base.parent);
    }else{
      const L=models.get(id).clone();
      L.position.set(st.x,st.y,st.z);L.levels[0].object.rotation.y=st.yaw;
      g.add(L);
    }
  }
}

export function marketBoards(T,root,groups,layout,k,plan){
  if(!crafted)return;
  const {top:h,edge}=plan,local=new T.Group();
  const tiles={dry:['菌菇','果干','海味'],meat:['鲜肉','肋排','精瘦'],veg:['当季','果蔬','鲜采'],sea:['鱼鲜','虾蟹','贝类']};
  const labels=tiles[k],pos=layout.filter(q=>q.k===k);
  if(!pos.length||!labels)return;
  const g=carve(local,'八市 · '+k,kit=>{
    const {box:b,sign,line,ball:B}=kit;
    for(let i=-1;i<=1;i++){
      const x=i*.85;
      b(edge,x,h*.489,.036,.806,.393,.061,.014);
      b(gold,x,h*.489,.069,.753,.336,.017,.011);
      sign(x,h*.489,.08,.719,.306,labels[i+1],'',edge,shell);
      for(let s of pair){
        const X=x+s*.356;
        B(creamStick,X,h*.49,.084,.017,.02,.013,6);
      }
    }
    for(let j=-5;j<=5;j++){
      const x=j*.234,y=2.083+.02*cos(j);
      line(steel,[[x,y+.142,.502],[x,y,.455]],.006,4);
      B(j%2?gold:'#ffe684',x,y,.455,.038,.071,.038,7,0,.51);
    }
    for(let s of pair){
      const x=s*1.352;
      b(edge,x,1.641,.212,.207,.781,.041,.009);
      for(let i=0;i<4;i++)sign(x,1.914-.184*i,.242,.169,.166,(s===1?'明码标价':'厦门八市')[i],'',edge,white);
      for(let j=0;j<3;j++)b(gold,x,.955+j*.076,.196,.079,.022,.072);
    }
  });
  // 每组货摊只绘制一次几何和一次文字，跟随原有的开档时段、近距剔除。
  for(const m of g.children){
    const im=new T.InstancedMesh(m.geometry,m.material,pos.length);
    im.frustumCulled=false;im.name='八市/陈列牌/'+k;
    im.instanceMatrix.setUsage(T.DynamicDrawUsage);root.add(im);
    groups.push({im,pos,k,action:1,max:28**2});
  }
}
