import {palmDrive,plazaTree,fromSongen,newSquare} from './xmu_grounds.js?v=1012';
// 思明校区。以现存 OSM 建筑和北向路网为锚点，地面逐点贴合 DEM。
import {campusDetails} from './campus_yard.js?v=1012';
export function university(ctx){
  const A=ctx.atlas, land=ctx.grounds;
  const route=[
    ['群贤校门',-169,355,Math.PI/2],['大南校门',-132,306,1.2],['图书馆',190,231,Math.PI],
    ['颂恩楼',281,366,-1.96],['芙蓉湖',353,487,Math.PI],['芙蓉一宿舍',441,560,0],
    ['南光餐厅',482,604,-2.9],['建南大会堂',284,713,2.96],['上弦场',250,770,Math.PI],['白城校门',731,822,Math.PI],
    ['嘉庚三教室',242,411,-1.96],['芙蓉三宿舍',480,288,2.77]
  ];
  function guide(){
    A.menu('厦门大学 · 思明校区','沿校道步行，或选择下一站。到宿舍、图书馆、餐厅或教室门口可直接进去。',
      route.map(([n,x,z,a])=>[n,()=>{ctx.teleport(x,z,a);ctx.toast(n,'厦门大学 · 思明校区');}]));
  }
  ctx.university={route,guide};
  const palette=['#b34236','#284f60','#227069','#e59b3f'];
  function district(name,X,Z,ways,boards,plazas){
    return land.site('xmu_'+name,name,X,Z,225,216,q=>{
      const {box:b,tube:t,sign,y,tree,lamp,bench,person,act,stop,plant,oval:o}=q;
      campusDetails(q,name);
      if(name==='嘉庚学园'&&newSquare){
        // 留出中轴与台阶，湖边拍照、路口等人、两旁坐读。
        for(const [u,v,ry,k,sit] of [[51,13,-1.77,8],[52,13.67,-1.9,1],[48,-9,1.65,6],
          [81,-16,-.44,7],[82,-17.3,-2.74,2],[95,11,1.26,3],[95.7,10.16,1.1,6],
          [63,47.32,Math.PI,7,true],[73.5,-47.32,0,4,true],[74.4,-47.32,0,2,true],
          [41.3,25.7,-.8,11],[42,26.45,-1.4,9],[71,5.1,1.74,10]]){
          const [a,d]=fromSongen(u,v),x=a-X,z=d-Z;
          person(x,z,k,ry-.4014,!!sit,y(x,z)+.226);
        }
      }
      function marker(x,z,title,sub,rot=0){
        const h=y(x,z),c=Math.cos(rot),s=Math.sin(rot);
        for(const d of [-1,1])b(x+d*c*1.48,h-.26,z-d*s*1.48,.15,2.83,.17,'#934137',rot);
        b(x,h+.62,z,3.27,1.83,.19,'#f0cc96',rot);
        b(x,h+2.45,z,3.69,.14,.62,'#bb4231',rot);
        for(let j=0;j<3;j++)sign(x+s*.108,h+1.89-.58*j,z+c*.108,2.92,.49,[title,sub,'校园导览   ·   查看路线'][j],j?'#fff4db':'#893a2f',j?'#264458':'#ffedbe',rot);
        stop(x,z,Math.abs(c*3)+.13,Math.abs(s*3)+.13);
        act(x+2.1*s,z+2.1*c,'校园导览  ·  '+title,guide,3.55);
      }
      boards.forEach(([x,z,...a])=>marker(x-X,z-Z,...a));
      for(const [ax,az,bx,bz,w] of ways){
        if(palmDrive&&name==='群贤校道'&&ax===-35){
          // 石板路和棕榈由 qunxian_walk 建造，保留师生与路灯，绕开铜像正前方。
          for(let i=0;i<11;i++){
            const x=-57+16.15*i,z=429.5+x*(x<0?.516:.495),d=(i%2?1:-1);
            if(Math.abs(x-23)<7)continue;
            const u=x-X,v=z-Z;
            person(u-d*.66,v+d*1.15,i%5,1.11+(d<0?Math.PI:0));
            if(i%2===0)person(u+d*.28,v+d*1.64,(i+2)%6,1.25);
            if(i%2)lamp(u-3.44,v+6.87,4.85);
          }
          continue;
        }
        const d=Math.hypot(bx-ax,bz-az),ux=(bx-ax)/d,uz=(bz-az)/d;
        const at=(i,k)=>[ax+i*ux-k*uz-X,az+i*uz+k*ux-Z];
        const rot=Math.atan2(ux,uz);
        for(const sd of [1,-1]){
          for(let i=0;i<d-3;i+=10){
            const [x,z]=at(i,w*sd),h=y(x,z);
            if(plazaTree(x+X,z+Z)||h<.55||ctx.blockedB?.(x+X,z+Z,h)||ctx.keepCampusClear?.(x+X,z+Z))continue;
            if(i%40===10){
              lamp(x,z,4.6);
              b(x,h+2.47,z,.81,1.6,.09,'#af3b32',rot);
              sign(x+ux*.07,h+2.71,z+uz*.07,.82,1.1,'厦大','#af3b32','#fff4d3',rot);
            }else tree(x,z,5.8+1.3*Math.cos(x*8),i%90===20);
            if(i%30===0){
              const [u,v]=at(i+3.4,w*sd);
              if(plazaTree(u+X,v+Z))continue;
              bench(u,y(u,v),v,2.45,rot-Math.PI/2);
              stop(u,v,Math.abs(ux*2)+.56,Math.abs(uz*2)+.56);
              person(u,v,Math.abs(Math.round(x))%4,rot+sd*Math.PI/2,true);
            }
            if(i%20===0){
              const [u,v]=at(i+5,w*sd*.71);
              if(plazaTree(u+X,v+Z))continue;
              person(u,v,(i/10+(sd+1)*5)%6,rot+(sd<0?Math.PI:0));
              person(u+uz,v-ux,(i/10+3)%6,rot+.42);
            }
            for(let k=0;k<5;k++){
              const [u,v]=at(i+k*1.6,w*sd+sd*1.64);
              if(plazaTree(u+X,v+Z)||ctx.keepCampusClear?.(u+X,v+Z))continue;
              b(u,y(u,v)-.21,v,1.31,.53,1.62,k%2?'#67a055':'#4d905d',rot);
              if(k%2===0)o(u,y(u,v)+.41,v,.54,.31,.61,k?'#d85067':'#e68878',6);
            }
          }
        }
      }
      // 柱廊沿外侧步行带延伸，楼门前断开，低处留出无障碍通行宽度。
      for(const [a,d,n] of ({'群贤校道':[[-126,391,5]],'嘉庚学园':[[143,249,8]],'芙蓉生活区':[[404,548,7],[459,502,8]],'上弦场':[[335,692,8]]})[name]||[]){
        const x=a-X,z=d-Z,h=y(x,z);
        for(let i=0;i<=n;i++){
          const u=x+i*3.6;
          for(const v of [z-1.65,z+1.65]){
            b(u,y(u,v)-.26,v,.32,3.74+h-y(u,v),.33,'#be553b');
            b(u,y(u,v)-.09,v,.47,.76,.48,'#dcb185');
            b(u,h+3.08,v,.66,.42,.64,'#eed6ad');
            stop(u,v,.38,.38);
            if(i<n){
              b(u+1.8,h+3.31,v,3.64,.27,.34,'#f4d5a6');
              for(const t of [-1,1])q.beam(u+1.8+t*1.58,h+2.81,v,u+1.8+t*.87,h+3.37,v,.13,'#f5ddb6',5);
            }
          }
          if(i===n)continue;
          b(u+1.8,h+3.55,z,3.62,.17,4.37,'#893b34');
          for(let j=-4;j<=4;j++)b(u+1.8,h+3.65-.105*Math.abs(j)+.42,z+j*.53,3.62,.15,.58,j%2?'#c74e32':'#e47346');
          t(u+1.8,h+3.08,z,.22,.42,'#ffdb89',8);
          if(i%3===2){bench(u+1.8,y(u+1.8,z-1.12),z-1.12);person(u+1.8,z-1.12,i%4,0,true);}
        }
      }
      for(const [a,d,n,tag] of plazas){
        const x=a-X,z=d-Z,h=y(x,z),col=palette[tag];
        b(x,h-.32,z,8.2,.38,4.6,'#ceb9a1');
        for(const u of [-3.86,0,3.86]){
          for(const v of [-1.82,1.82])b(x+u,h,z+v,.22,3.23,.22,'#913f31');
          b(x+u,h+2.89,z,.26,.22,4.78,'#dba36a');
        }
        for(let j=-5;j<=5;j++)b(x,h+3.12-.056*Math.abs(j),z+j*.463,8.57,.23,.49,j%2?'#c9452d':'#de6540');
        b(x,h+2.38,z+1.87,7.5,.56,.11,col);sign(x,h+2.4,z+1.94,7.28,.49,n,col);
        b(x,h+.15,z-1.85,7.61,2.64,.16,'#edcea0');
        for(let a=-3;a<=3;a++){
          const u=x+a*.94;
          sign(u,h+1.25,z-1.75,.85,1.07,['社团','音乐','海洋','摄影','书法','运动','志愿'][a+3],palette[(a+3)%4]);
          b(u,h+.05,z+.19,.9,.89,.82,'#92503d');b(u,h+.94,z+.19,.95,.08,.87,'#ffdfa7');
          for(let j=0;j<3;j++)b(u,h+1.02+j*.053,z+.17,.54,.047,.41,palette[(j+tag)%4],j*.19);
        }
        for(const u of [-4.38,4.38])plant(x+u,h,z+1.18,1.4);
        for(let j=0;j<3;j++)person(x-2.65+j*2.45,z-.84,(j+tag*3)%16,-.3);
        stop(x,z,7.76,1.8);stop(x,z-1.82,7.76,.3);
        act(x,z+2.14,n,()=>{
          const topic=['群贤','嘉庚建筑','校园生活','上弦场'][tag],key='xmu_club_'+tag;
          const ask=['厦大由谁创办？','嘉庚建筑常见的屋顶颜色是？','芙蓉湖常见哪种水鸟？','厦大哪个运动场形似弯月？'][tag];
          const choices=[['陈嘉庚','郑成功'],['青灰色','橙红色'],['黑天鹅','企鹅'],['演武场','上弦场']][tag];
          A.menu(n,ask,choices.map((label,i)=>[label,()=>{
            if(i!==tag%2){ctx.toast('再想一想','可以再试一次');return;}
            A.save(key);ctx.toast('收集到「'+topic+'」校园印章','思明校区　'+[0,1,2,3].filter(j=>A.state['xmu_club_'+j]).length+' / 4');
          }]));
        },3.4);
      }
    });
  }
  district('群贤校道',8,347,[[-131,355,-24,396,7.5],[-35,417,83,468,7],[-123,210,-131,299,6]],
    [[-167,348,'群贤校门','群贤楼群   →   嘉庚楼群',-1.33],[-113,313,'大南校门','图书馆   ·   芙蓉湖',-1.26],[-23,406,'群贤楼群','校史   ·   演武场']], [[-99,341,'百年校史  ·  志愿服务站',0]]);
  district('嘉庚学园',239,306,[[124,237,213,238,6],[264,228,171,466,7.9],[323,245,236,455,6.4]],
    [[183,234,'图书馆','地方文献阅览室'],[313,351,'颂恩楼','嘉庚三   ·   阶梯教室',1.18],[251,408,'嘉庚三','阶梯教室',1.1]],[[307,327,'建筑学社  ·  嘉庚印象',1]]);
  district('芙蓉生活区',507,466,[[410,559,525,578,6.4],[533,309,558,487,6.3],[312,474,452,490,7],[501,614,609,592,5.8]],
    [[447,555,'芙蓉宿舍','南光餐厅  →',3.13],[491,607,'南光餐厅','餐厅   ·   生活服务'],[529,419,'芙蓉二','宿舍区',-1.58],[368,488,'芙蓉湖','湖畔散步   ·   看黑天鹅']],[[405,540,'社团招新  ·  湖畔研习会',2]]);
  district('上弦场',289,733,[[151,786,151,716,5],[176,679,343,692,4.5],[159,813,401,835,5.6]],
    [[270.05,693.74,'建南大会堂','演出   ·   上弦场'],[184,800,'上弦场','田径队   ·   校园跑']],[[185,700,'田径队  ·  上弦场',3]]);
  district('白城校门',685,755,[[709,794,659,730,6.5],[634,722,540,742,6.2]],[[717,816,'白城校门','芙蓉隧道   ·   上弦场']],[]);
}
