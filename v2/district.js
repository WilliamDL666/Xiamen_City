// 仅外观。建筑沿已有街区空隙布置，整栋碰撞，不生成房间、店铺入口或任务。
// 商铺名称为游戏装饰，住宅无购房入口。远景与近景共用同一轮廓。
const wall=['#f8e7c7','#f7cfaa','#e7cbba','#f1ebe4'],roof=['#b74934','#34667b','#813e38','#b86745'];
const blocks=[
  ['flat','莲花里',3183,-5107,17,9,6,0],
  ['lia','莲坂南街',2714,-4384,15,8,3,1],
  ['apt','筼筜里',936,-4838,17,9,5,2],
  ['wsp','乌石浦南街',3265,-6280,16,9,4,3],
  ['jt','江头里',4370,-5683,15,8,7,2],
  ['store','梧村街角',2191,-3639,15,8,3,1]
];
export const districts=blocks.map(([id,title,x,z,w,d,floors,theme],i)=>({
  id,title,x,z,w,d,exterior:true,height:floors*3.37+.39,shade:wall[theme],
  tile:['#d9c6b6','#e4d0b9','#decab8','#e6cfb5'],
  build(q){
    const {s,b,t,o,lit,stop,sign,lamp,tree,bench,white,ink,trim,green,wood}=q;
    const span=w-1.74,col=wall[theme],commercial=theme%2===1,accent=roof[theme],steel='#24445c';
    const front=1.71,back=-d+.72,mid=(front+back)/2,deep=front-back;
    b(0,.02,mid,2*span,s.height,deep,col);stop(0,mid,2*span,deep);
    for(let j=0;j<=floors;j++){
      const h=j*3.37;
      b(0,h+.04,mid,2*span+.69,.21,deep+.63,j%3?white:accent);
      b(0,h+.25,mid,2*span+.43,.1,deep+.43,'#cba786');
      if(j===floors)break;
      // 两端转角窗、背立面、落水管和腰线
      for(const a of [-1,1]){
        for(let l=0;l<3;l++){
          const z=back+(l+.5)*deep/3;
          b(a*(span+.06),h+.78,z,.13,2.21,2.24,steel);
          b(a*(span+.146),h+.84,z,.09,2.06,2.02,l===1?'#4384a4':'#6eabc6');
          b(a*(span+.226),h+2.44,z,.11,.09,2.08,col);
          b(a*(span+.21),h+.84,z,.109,2.09,.081,steel);
          b(a*(span+.185),h+.68,z,.44,.14,2.41,white);
        }
        t(a*(span-.2),h,back-.14,.073,3.44,ink,7);
      }
      const n=Math.round(2*span/3.63),bay=span*2/n;
      for(let l=0;l<n;l++){
        const x=-span+bay*(l+.5),seed=i*13+l*7+j*5,litRoom=seed%7<3;
        b(x,h+.87,back-.046,2.51,1.89,.18,steel);
        b(x,h+.93,back-.16,2.29,1.74,.09,'#568ba7');
        b(x,h+.93,back-.24,.069,1.79,.08,col);
        b(x,h+.81,back-.22,2.69,.13,.46,white);
        if(!j)continue;
        const bal=!commercial&&((l%3)!==1)||commercial&&j===1&&l%2===0;
        const bottom=h+(bal?.34:.71),z=front+.13,W=bay*.72;
        b(x,bottom,z,W+.24,h+3.02-bottom,.24,steel);
        const glass=litRoom?lit.box:b;
        glass(x,bottom+.08,z+.13,W,h+2.82-bottom,.055,litRoom?'#ffdd9c':(seed%2?['#428abc','#346699','#4a8a86','#6f89a6'][theme]:'#80adbf'));
        b(x,h+2.54,z+.18,W+.06,.065,.074,steel);
        b(x,bottom+.04,z+.194,.078,h+2.88-bottom,.098,steel);
        for(const a of [-1,1])b(x+a*W*.397,bottom+.09,z+.163,.26,h+2.8-bottom,.036,litRoom?'#cf9274':'#5683a1');
        b(x+bay*.5-.12,h+.28,front+.18,.28,3.05,.37,j%2?col:white);
        if(bal){
          b(x,h+.25,front+.72,bay-.13,.178,1.47,col);
          b(x,h+.37,front+1.39,bay-.19,.81,.059,'#4b7c90');
          b(x,h+1.24,front+1.4,bay-.15,.071,.089,steel);
          for(const a of [-1,1]){
            b(x+a*(bay*.5-.147),h+.38,front+.834,.073,.91,1.182,steel);
            b(x+a*.54,h+.37,front+1.445,.052,.89,.041,ink);
          }
          if(seed%3){
            b(x,h+.71,front+1.57,1.63,.29,.36,'#99503c');
            for(let p=0;p<9;p++){
              const X=x+(p-4)*.181,y=h+1.11+.083*Math.sin(p*3.7);
              o(X,y,front+1.59,.205,.23,.18,p%2?green:'#63a448',5);
              o(X,y+.064,front+1.762,.106,.132,.084,p%2?'#ed4279':'#ff87a1',5);
            }
          }
        }else{
          b(x,h+.58,front+.25,W+.49,.136,.61,white);
          b(x,h+2.99,front+.23,W+.48,.141,.56,accent);
        }
      }
    }
    // 屋顶退台与女儿墙。底商用实心橱窗、压条和布蓬，无交互。
    b(0,s.height,mid,span*2+.64,.33,deep+.74,accent);
    b(0,s.height+.33,mid,span*2+.71,.12,deep+.72,white);
    b(-span*.32,s.height+.45,mid,6.4,1.56,4.19,col);b(-span*.32,s.height+2,mid,6.63,.17,4.48,accent);
    // 各片区的屋檐、山墙与竖向构件分开处理，防止六处街角只换底色。
    if(id==='apt'){
      for(let j=0;j<12;j++){
        b(0,s.height+.45+j*.257,mid,span*2+1.35-j*.45,.264,(deep+1.4)*(1-j/12),j%2?'#b74737':'#d86348');
      }
      for(let j=0;j<3;j++){
        const u=(j-1)*span*.67;
        for(let l=0;l<9;l++)b(u,s.height+.4+l*.26,2.22,6-l*.52,.27,1.14,white);
        o(u,s.height+1.36,2.861,.52,.51,.16,steel,11);
        b(u,s.height+1.27,2.99,1.08,.069,.043,white);
        b(u,s.height+.86,2.99,.067,1.07,.043,white);
      }
    }else if(id==='jt'||id==='lia'){
      const x=id==='jt'?-span*.44:span*.62,H=s.height+2.06;
      b(x,H-.34,mid,6.66,.88,deep+.91,white);
      b(x,s.height+.42,mid,6.09,1.58,deep+.23,col);
      for(const a of [-1,1]){
        b(x+a*3.12,0,2.58,.54,H,2.39,accent);
        b(x+a*3.12,0,3.79,.12,H,.064,trim);
        stop(x+a*3.12,2.95,.56,1.65);
      }
      for(let j=0;j<7;j++)b(x+(j-3)*.85,3.41,3.65,.827,H-3.52,.19,j%2?'#396484':'#679baf');
      for(let j=1;j<=floors;j++)b(x,j*3.37,3.71,6.52,.17,.47,white);
      b(x,H-1.34,3.22,6.71,1.4,1.56,accent);
      sign(title,x,H-.69,4.015,4.52,1,accent);
    }else if(id==='store'){
      for(let j=-2;j<=2;j++){
        const x=j*span*.4;
        b(x,s.height+.43,mid,4.93,.54,deep,'#d8b17a');
        for(let l=0;l<9;l++)b(x-2.3+l*.577,s.height+.99,mid,.592,.16+l*.236,deep,steel);
        for(let l=1;l<5;l++)b(x-1.22+l*.58,s.height+1.01,1.85,.47,.161+(l+1)*.235,.083,'#76b1ce');
      }
    }else if(id==='wsp'){
      for(let j=0;j<5;j++){
        const x=(j-2)*span*.4;
        b(x,3.36,3.37,.44,s.height-3.06,.38,accent);
        b(x,3.36,3.59,.27,s.height-3.06,.12,white);
      }
      b(0,s.height+.47,1.4,span*2+.86,.48,5.82,accent);
      b(0,s.height+.43,4.31,span*2+.84,.07,.05,trim);
      for(let j=-3;j<=3;j++)b(j*3.37,s.height+.9,1.99,.11,1.14,.15,steel);
      for(let l=0;l<5;l++)b(0,s.height+1.92,l*.92,21.07,.18,.18,wood);
    }else{
      for(const a of [-1,1]){
        b(a*(span-1.31),s.height+.42,mid,3.11,1.85,deep+.11,col);
        b(a*(span-1.31),s.height+2.27,mid,3.63,.33,deep+.8,accent);
      }
    }
    const shops=commercial?['面包工房','花与茶','海风书屋','鹭岛咖啡']:null;
    for(let l=0;l<4;l++){
      const x=(l-1.5)*span*.5,w=span*.5;
      b(x,.05,1.85,w-.24,2.94,.26,ink);
      for(let j=0;j<5;j++){
        const X=x+(j-2)*(w-.35)/5;
        const glow=commercial&&(j>0&&j<4)&&(l+i+j)%3!==0;
        (glow?lit.box:b)(X,.28,2.02,(w-.64)/5,2.05,.093,glow?'#ffdc9b':'#477d99');
        b(X,.39,2.081,(w-.61)/5,.21,.049,steel);
        b(X,1.82,2.078,(w-.61)/5,.056,.046,steel);
      }
      const band=[green,accent,steel,'#9f513e'][(l+i)%4];
      b(x,2.44,2.12,w-.1,.85,.47,band);
      if(commercial||l===1)sign(commercial?shops[(l+i)%4]:title,x,2.88,2.368,3.36,.707,band);
      if(commercial){
        for(let j=0;j<15;j++){
          const X=x+(j-7)*(w-.24)/15;
          b(X,2.3,2.67,(w-.24)/15,.1,1.51,j%2?white:band);
          b(X,2.115,3.39,(w-.24)/15,.19,.09,j%2?white:band);
        }
      }else{
        b(x,2.17,2.53,w-.16,.155,1.26,white);
        for(let j=0;j<4;j++)b(x-1.66+j*1.1,.02,2.96,.088,2.19,.095,wood);
        stop(x,3,3.55,.16);
      }
      b(x-w*.5,.06,2.06,.357,3.26,.64,white);
      lit.box(x-w*.5,1.48,2.417,.17,.58,.1,'#ffdb88');
    }
    for(const a of [-1,1]){
      tree((span-1)*a,5.86,5.38,green,true);lamp(a*(span*.61),4.71,3.08);
      bench(a*(span*.45),5.57);
    }
  }
}));
export const seaside=[
 {id:'lotus',tag:'莲',title:'莲花公园 · 荷塘小径',x:3410,z:-5030,desc:'树下休憩，观察荷花和睡莲的区别。',build(q){
    const {b,t,o,turn,tree,bench,board,lamp,menu,act,stop,white,green}=q;
    for(const a of [-1,1]){
      tree(8.32*a,5.74,6.85,green,true);tree(8.25*a,-5.57,7.7);bench(5.66*a,4.82);lamp(a*4,4.9);
      t(a*5.64,.01,-.32,4.27,.38,'#ae7e64',32,1.036);
      t(a*5.64,.39,-.32,4.11,.043,'#428d95',32,1.036);stop(a*5.64,-.32,7.98,7.94);
      for(let j=0;j<58;j++){
        const r=Math.sqrt(j)*.482,x=5.64*a+Math.cos(j*2.4)*r,z=-.32+Math.sin(j*2.4)*r,y=.47+j%7*.095;
        t(x,.42,z,.026,y-.4,'#427432',5);
        turn(x,y,z,[[0,0,green],[.367,.091,j%2?'#7ab34d':'#60a248']],10,.875,.13);
        if(j%3)continue;
        t(x,y,z,.025,.33,green);
        for(let p=0;p<9;p++)o(x+.14*Math.sin(p*2.4),y+.36,z+.14*Math.cos(p*2.4),.077,.156,.082,p%2?'#ff8aa6':white,5);
        t(x,y+.33,z,.094,.19,'#ffb83f',7);
      }
    }
    board('荷塘小径',-1.7,5.42,2.93);
    act(0,5.5,'观察荷叶',()=>menu('荷叶与睡莲','荷叶可以高高挺出水面。看看万石湖的睡莲，叶片贴着水面。',[['前往万石湖',()=>q.go('wan')]]));
  }},
 {id:'marketWalk',markerOnly:true,tag:'市',title:'八市 · 第八市场',x:-2012,z:-1900,w:1,d:1,dz:0,yaw:-2.678,
   cat:'老城 · 鹭江',desc:'厦门第八市场，沿开禾路逛早市。上午可以在摊前挑海鲜、蔬菜和干货，摊位分时收摊。'},
 {id:'kaihe',markerOnly:true,tag:'街',title:'开禾路口 · 开元路',x:-1985.42,z:-1832.25,w:1,d:1,dz:0,yaw:-2.79,
   cat:'老城 · 鹭江',desc:'从弧形老楼和红砖骑楼之间进入开禾路，沿巷步行到八市。'},
 {id:'springHouse',markerOnly:true,tag:'湖',title:'中山公园 · 晓春楼',x:-585.29,z:-2018.98,w:1,d:1,dz:0,yaw:1.866,
   cat:'老城 · 鹭江',desc:'站在魁星湖边看史迹馆外廊，沿步道过石拱桥可到湖心岛和花展馆。也可以从南门经醒狮球、音乐亭前来。'},
 {id:'dovelawn',markerOnly:true,tag:'鸽',title:'白鹭洲 · 鸽子广场',x:-155,z:-3657,w:1,d:1,dz:0,yaw:-2.384,
   cat:'城区',desc:'沿草坪去看鸽舍。小步靠近，等鸽子从屋前飞过，顺着花径去湖边。'},
 {id:'pearlTower',markerOnly:true,tag:'塔',title:'狐尾山 · 海上明珠塔',x:-1010.4,z:-4585.1,w:1,d:1,dz:0,yaw:-3.02,
   cat:'城区',desc:'沿气象台路到山顶，抬头看浅绿色玻璃向上展开，入夜再从湖边远望。'},
 {id:'xidi',markerOnly:true,tag:'咖',title:'筼筜路 · 西堤咖啡街',x:-1383.619,z:-3772.5,w:1,d:1,dz:0,yaw:-3.025,
   cat:'城区',desc:'看湖边绿雕和咖啡座。从黄线外的人行道往西走，留意老别墅里的面包香。'},
 {id:'northview',markerOnly:true,tag:'园',title:'湖里公园 · 游船码头',x:1080.66,z:-7009.12,w:1,d:1,dz:0,yaw:2.64,
   cat:'城区',desc:'沿木栈道看湖上游船和红瓦双亭，从南侧小桥走上环湖路。'},
 {id:'hulimemory',markerOnly:true,tag:'馆',title:'兴隆路 · 厦门经济特区纪念馆',x:240,z:-7567,w:1,d:1,dz:0,yaw:Math.PI,
   cat:'城区',desc:'穿过弧墙，左转沿白色展厅外墙看院子里的鹭江号。'},
 {id:'shapoweiBank',markerOnly:true,tag:'埠',title:'沙坡尾 · 避风坞东岸',x:-737.78,z:114.16,w:1,d:1,dz:0,yaw:-.8725273,
   cat:'老城 · 鹭江',desc:'顺着木栈道看老店和渔船，天黑后再看水面摇动的灯影。'},
 {id:'expoBeach',markerOnly:true,tag:'跑',title:'环岛东路 · 会展海滩',x:9290.05,z:-2659.84,w:1,d:1,dz:0,yaw:-.616,
   cat:'海边 · 环岛路',desc:'沿海边的红色慢行道向前，到木台望海，回城看会展广场。'},
 {id:'guanyin',markerOnly:true,tag:'岸',title:'环岛路 · 观音山海滨休闲区',x:10635.5,z:-6470.77,w:1,d:1,dz:0,yaw:-Math.PI/2,
   cat:'海边 · 环岛路',desc:'沿观音山的闽南骑楼散散步，再经过露天广场看海。'},
 {id:'yellow',tag:'滩',title:'环岛路 · 黄厝海滨',x:6621,z:-136,w:13,d:7,cat:'海边 · 环岛路',desc:'在海滨休息区晒太阳，再沿环岛路去椰风寨。',build(q){
    const {b,t,turn,o,sign,act,menu,ctx,stop,white,ink}=q;
    for(const a of [-1,1]){
      for(let j=0;j<2;j++){
        const x=a*(4+5*j),z=-1.22;
        t(x,.02,z,.06,2.85,white);stop(x,z,.16,.16);
        for(let p=0;p<16;p++){
          const h=p*2*Math.PI/16;
          b(x+Math.sin(h)*1.04,2.46,z+Math.cos(h)*1.04,.43,.11,1.69,p%2?white:(j?'#d95237':'#1b9e96'),h);
        }
        turn(x,2.47,z,[[1.927,0,j?'#e06748':'#2a9da1'],[.18,.59,white],[0,.71,ink]],16);
        for(const k of [-1,1]){
          const X=x+k*.98;
          for(let l=0;l<21;l++)b(X,.41+Math.max(0,7-l)*.084,z+(l-7)*.106,.75,.093,.104,l%3?white:'#529ca8');
          for(const d of [-1,1])b(X,.02,z+.31+d*.69,.62,.39,.07,ink);stop(X,z+.31,.75,2.12);
        }
      }
      for(const x of [a*11.35,a*8.83]){
        for(let j=0;j<16;j++)t(x,j*.34,-5.24,.21-j*.005,.34,j%2?'#b3824d':'#936139',9);
        for(let j=0;j<14;j++){
          const a=j*2.4;turn(x,5.43,-5.24,[[0,0,'#41823a'],[.29,.77,'#8cc843',1,Math.cos(a),Math.sin(a)],[0,-.16-j%3*.41,'#308440',1,2.81*Math.cos(a),2.81*Math.sin(a)]],5);
        }
      }
    }
    q.board('黄厝海滨',-1.68,4.63,2.9);
    act(0,4.84,'海滨休憩',()=>menu('黄厝海滨','休息后，可以去椰风寨体验沙滩摩托或游艇。',[['歇一会儿',()=>{
      const r=ctx.game?.consume?.({n:'海滨休息',where:'黄厝',mins:15,st:8,cd:45});
      ctx.toast?.(r?.ok?'吹了十五分钟海风':'海滨休憩',r?.msg||'听听海浪声。');
    }],['前往椰风寨',()=>ctx.teleport(7503,-796,.802-Math.PI)]]));
  }}
];
