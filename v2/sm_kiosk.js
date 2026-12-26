// 柜台、货品、门位和菜单共享同一组局部坐标，+v 指向店内。
import {MENUS} from './mall_act.js?v=1012';
const names=[
  ['山海咖啡','橘湾手冲','赤霞咖啡','白鹭烘豆','水岸咖啡','海盐拿铁 海风椰青 桂花冷萃','drink'],
  ['屿上女装','薄荷成衣','桃枝衣橱','织造社','光屿裁缝','细条纹衫 轻纱裙 亚麻外套','cloth'],
  ['南风花房','向阳花市','雨林花室','榕下花店','初夏花屋','洋桔梗 小苍兰 三角梅','flower'],
  ['鹭岛小食','同安食堂','南洋面馆','鱼丸小馆','榕树面摊','沙茶面 鱼丸汤 拌面','noodle'],
  ['光影书舍','湾区书店','拾光书房','潮汐画廊','插画书局','厦门明信片 海岛手账 鼓浪屿画册','book'],
  ['童年玩具','星球小铺','小熊工场','泡泡玩具','木马星球','毛绒熊 迷你公仔 鹭岛纪念熊','toy'],
  ['香氛实验室','木槿香室','琥珀香水','四季调香','云朵香氛','榕树叶 白茶 橙花','beauty'],
  ['海风烘焙','街角面包','日光饼铺','杏仁甜点','花园烤房','牛角包 蛋挞 椰子酥','cake'],
  ['茶屿','番仔茶','山茶集','茉莉茶馆','海上茶楼','珍珠奶茶 茉莉鲜奶 青柠冷泡','drink'],
  ['听海耳机','相机社','光学商店','蓝湾电子','极光数码','无线耳机 旅行音箱 掌上相机','digital'],
  ['小满陶社','岛屿家饰','青瓷作坊','白瓷商店','拾贝家居','小陶罐 青瓷香薰瓶 双耳花器','vase'],
  ['花砖书局','岛上文学','筑书堂','蓝鲸书局','城市画坊','古厝插画集 厦门影集 风景速写本','book'],
  ['南洋糖水','观澜甜汤','芋见鹭岛','杏仁茶坊','烧仙草铺','芋圆烧仙草 芋泥冰沙 杏仁茶','drink'],
  ['蜜柚果园','花间小集','橘子花舍','海芋花房','晚香花圃','向日葵 小雏菊 郁金香','flower'],
  ['港湾面包','麦子工房','泡芙小屋','麦香饼铺','南方西点','凤梨酥 黄油曲奇 乳酪卷','cake'],
  ['月光童装','棉麻衣坊','海盐衬衫','漫步童衣','四季衣坊','翻领上衣 短袖衫 条纹裙','cloth'],
  ['云间香气','雾里香房','小屿气味','海风调香','蔷薇香房','柚子 柠檬草 蓝风铃','beauty'],
];
const palette=['#257068','#a63e45','#3c6454','#b55828','#334a68','#da7351','#945571','#95552f','#397c7b','#294c67','#93613c'];
const ink='#292f40',milk='#fff5da',gold='#dda452';
export function kiosk(q,spots,people,id,n,series,F,y,w=8.6,depth=4,storeName){
  const {ox,oz,tx,tz,nx,nz}=F,a=Math.atan2(-nx,-nz),line=names[n%names.length];
  const name=storeName||line[series%5],kind=line[6],c=palette[n%palette.length],shop={id,name,kind};
  const xy=(u,v)=>[ox+u*tx+v*nx,oz+u*tz+v*nz];
  const at=(u,h,v)=>{const [x,z]=xy(u,v);return [x,y+h,z];};
  const b=(u,h,v,W,H,D,col)=>q.box(...at(u,h,v),W,H,D,col,a);
  const sign=(u,h,v,W,H,t,bg=c,fg=milk,sub='')=>q.sign(...at(u,h,v),W,H,t,bg,fg,a,sub);
  const color=i=>['#df8252','#84b9ad','#d899a6','#446288','#daaa48','#fff3d4'][(i+24+n)%6];
  const food=['cake','drink','noodle'].includes(kind);
  const menu='counter_'+id;
  MENUS[menu]={title:name,items:line[5].split(' ').map((title,i)=>{
    const p=food?10+i*4:kind==='digital'?129+i*80:18+i*16;
    const item={n:title,p,id:menu+'_'+i};
    if(kind==='cloth')item.wear={top:'shirt',topColor:color(i)};
    return food?{...item,kind:'food',dish:kind==='noodle'?'noodle':kind==='drink'?'soup':'dimsum',st:8+i*3}:{...item,kind:'bag',d:name+' · '+title};
  })};
  spots.push({shop,F,y,u0:-w/2,u1:w/2,v0:-1.2,v1:depth,act:food?'menu':'shop',menu,icon:food?'🍽':'🛍'});
  const rear=depth-.29;
  b(0,0,rear+.22,w,.44,.72,'#795340');
  b(0,.34,rear+.41,w,2.68,.13,series%2?'#eec59d':'#e9d5bd');
  b(0,2.63,rear+.28,w-.3,.27,.18,c);
  sign(0,2.63,rear+.178,3,.27,name);
  for(let s of [-1,1]){
    b(s*(w/2-.24),.03,depth/2,.32,3.06,depth+.12,'#6a4338');
    for(let j=-1;j<=1;j++)b(s*(w/2-.24)+j*.093,.03,-.086,.042,3,.06,gold);
    b(s*2.45,.02,1.49,2.65,.84,1.13,c);
    b(s*2.45,.86,1.49,2.74,.085,1.23,milk);
    for(let j=-5;j<=5;j++)b(s*2.45+j*.222,.08,.91,.068,.73,.05,'#ab7750');
    sign(s*2.45,.37,.862,1.47,.27,food?'今日推荐':'本季新品',milk,ink);
    for(let j=-1;j<=1;j++){
      const u=s*2.44+j*.72,p=at(u,.948,1.4),col=color(j+2*s);
      if(kind==='cake'){q.pastry(...p,j===0);}
      else if(kind==='drink'){if(j===1&&s===1)q.machine(...p);else if(n===0)q.latte(...p);else q.tea(...p,j+1);}
      else if(kind==='noodle'){if(j===0)q.noodles(...p);else q.dim(...p);}
      else if(kind==='flower'){
        q.tube(...p,.19,.26,col,9);
        for(let l=-2;l<3;l++){
          const v=at(u+l*.085,1.75-.05*Math.abs(l),1.4+.09*Math.sin(l*4));
          q.beam(...p,...v,.013,'#48723d',5);
          q.oval(...v,.092,.14,.088,color(j+l),5);
        }
      }else if(kind==='digital'){
        b(u,.95,1.38,.5,.051,.43,ink);b(u,1,1.53,.52,.35,.045,ink);
        b(u,1.025,1.499,.47,.288,.016,col);
        for(let l=-2;l<=2;l++)b(u+l*.068,1.05,1.486,.042,.049,.01,milk);
      }else if(kind==='toy'){
        const head=at(u,1.36,1.43);q.oval(...head,.19,.18,.16,col,7);
        q.oval(...at(u,1.115,1.43),.155,.17,.15,col,6);
        for(let l of [-1,1]){
          q.oval(...at(u+l*.14,1.5,1.43),.075,.09,.07,col,5);
          q.oval(...at(u+l*.065,1.39,1.284),.021,.026,.021,ink,5);
          q.oval(...at(u+l*.12,1.01,1.34),.08,.065,.09,col,5);
        }
        q.oval(...at(u,1.314,1.28),.073,.056,.065,milk,6);
      }else if(kind==='book'||kind==='cloth'){
        for(let l=0;l<4;l++){
          b(u,.95+l*.074,1.36,.45,.068,.52,color(l+j));
          b(u,.96+l*.074,1.098,.38,.042,.008,milk);
        }
      }else q.turn(...p,[[.13,0,col],[.17,.34,col],[.12,.43,milk],[.072,.49,col],[.07,.57,gold],[.087,.59,gold],[0,.6,ink]],10);
    }
    q.tube(...at(s*2.4,2.41,1.42),.027,.64,gold,6);
    q.turn(...at(s*2.4,2.18,1.42),[[0,0,milk],[.37,.02,milk],[.31,.105,gold],[.11,.32,c],[0,.33,c]],12);
  }
  if(kind==='cloth'){
    for(let l=-4;l<=4;l++){
      const u=l*.82,h=2.18,col=color(l);
      for(const side of [-1,1]){
        q.beam(...at(u,2.43,rear),...at(u+side*.24,h,rear),.021,'#c5834d',5);
        q.beam(...at(u+side*.21,h-.08,rear),...at(u+side*.328,h-.39,rear),.107,col,7);
      }
      q.turn(...at(u,1.04,rear),[[.291,0,col],[.25,.22,col],[.21,.7,col],[.269,1.03,col],[.112,1.17,milk]],9,.59);
      b(u,1.19,rear-.161,.46,.086,.018,milk);
    }
  }else for(let l=0;l<3;l++){
    const h=.48+l*.678;
    b(0,h,rear,w-.56,.069,.73,'#795641');b(0,h,rear-.378,w-.56,.028,.013,'#ffcd7f');
    for(let i=-6;i<=6;i++){
      const u=i*(w-.98)/14,col=color(i+2*l),height=.34+.041*((i+7+l*3)%5);
      if(kind==='book'){
        for(let j=-1;j<=1;j++)b(u+j*.161,h+.07,rear,.139,height+j*.056,.32,color(i+j+l));
      }else if(food||kind==='beauty'||kind==='vase'){
        q.tube(...at(u,h+.07,rear),.13,height*.73,col,7);
        q.tube(...at(u,h+.07+height*.73,rear),.084,.083,gold,7);
        b(u,h+.154,rear-.128,.153,.125,.02,milk);
      }else{
        b(u,h+.07,rear,.412,height,.311,col);b(u,h+.125,rear-.16,.29,.185,.018,milk);
        b(u,h+.149,rear-.18,.168,.118,.017,ink);
      }
    }
  }
  const [x,z]=xy(n%2?2.24:-2.24,2.52);
  people.push({x,z,y,ry:a,v:n%6+series,s:.96});
}
