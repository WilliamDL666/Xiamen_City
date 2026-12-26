import {exhibits} from './finish_academy.js?v=1012';
import {fitout} from './arcade_kit.js?v=1012';
// 一中专用场馆，四处分别从对应的楼门进入。只在第一次进楼时建模。
const data=[
  ['科学实验楼','天文实验室','哪一颗行星的公转周期最短？',['水星','地球','土星'],0,'水星最靠近太阳。'],
  ['艺术楼','色彩教室','黄色和蓝色颜料混在一起，通常最接近哪种颜色？',['紫色','绿色','橙色'],1,'可以用更多黄色调出嫩绿。'],
  ['校史馆','校史展厅','刚才参观的一中思明校区位于哪条路？',['环岛路','中山路','文园路'],2,'两个学部都在文园路上。'],
  ['体育馆','排球馆','标准室内排球比赛每队同时上场几人？',['5 人','6 人','7 人'],1,'前排和后排各三人。']
];
export function exhibitRooms(ctx){
  const out={};
  for(let i=0;i<data.length;i++){
    const [title,name,question,options,ans,explain]=data[i];
    out[title]=(host,cx,front,depth)=>{
      const dz=(depth-.62)/28,mid=front-dz*14;
      const q=fitout(ctx.THREE,host.root,name);
      q.root.position.set(cx,.016,mid);q.root.scale.set(1,.86,dz);
      q.stop=(x,z,w,d)=>host.stop(cx+x,mid+dz*z,w,dz*d);
      q.person=(x,z,...rest)=>host.person(cx+x,mid+dz*z,...rest);
      q.act=(x,z,...rest)=>host.act(cx+x,mid+dz*z,...rest);
      q.menu=host.menu;q.save=host.save;
      const {box:b,oval:o,tube:t,sign,beam,stop,person,menu,act}=q;
      const pine='#126455',red='#a94131',blue='#327692',cream='#fff4db',gold='#d5904b',ink='#29415c',oak='#ab7246';
      const theme=[ink,red,pine,blue][i];
      for(let j=-13;j<=13;j++)b(0,.004,j,24,.043,.997,j%2?'#dda771':'#e7b77e');
      for(const d of [-1,1]){
        if(d<0)b(0,0,-14,24,7,.13,cream);
        b(d*6.81,0,14,10.38,7,.17,cream);b(12*d,0,0,.18,7,28,cream);
        b(11.85*d,0,0,.17,1.32,28,theme);
        for(let j=-3;j<=3;j++){
          const x=11.84*d,z=j*3.69;
          b(x,1.64,z,.14,3.63,2.98,oak);b(x-d*.08,1.79,z,.088,3.3,2.76,'#a5dfef');
          for(let h=0;h<3;h++)b(x-d*.17,1.83+h*.92,z,.11,.074,2.86,cream);
          b(x-d*.19,1.7,z,.09,3.7,.087,cream);
        }
      }
      q.panel([[-12,7,-14],[12,7,-14],[12,7,14],[-12,7,14]],'#faeed9');
      for(let j=-3;j<=3;j++){
        b(0,6.37,j*4,24,.58,.31,theme);
        for(let x of [-7,0,7]){
          t(x,5.78,j*4,.042,.69,ink,6);
          q.turn(x,5.64,j*4,[[0,0,cream],[.61,.03,cream],[.34,.34,oak],[0,.42,oak]],10);
        }
      }
      sign(0,4.19,-13.82,13.81,1.57,name,theme,cream,0,'厦门一中    /    '+title);
      b(0,3.15,14,3.29,3.85,.17,oak);
      for(const d of [-1,1])q.plant(d*4,.04,12.7,1.64);
      if(i===3){
        b(0,.049,0,9.02,.022,18.06,'#e78849');
        for(const d of [-1,1]){
          b(0,.074,9*d,9,.017,.078,cream);b(d*4.5,.074,0,.074,.017,18,cream);
          t(d*5.27,.08,0,.091,2.64,blue,8);
          b(0,.074,d*3,9,.015,.084,cream);
          for(let j=-2;j<=2;j++)person(j*1.78,.96*d*((j+2)%2+3),j+4+(d+1)*4,d>0?Math.PI:0);
          for(let a=-2;a<=2;a++){
            const x=8.3*d,z=a*4.62;
            q.bench(x,.05,z,3.85,-d*Math.PI*.5,blue);stop(x,z,.81,3.72);
          }
        }
        for(let j=-23;j<=23;j++)b(j*.212,1.42,0,.021,1.07,.021,ink);
        for(let j=0;j<7;j++)b(0,1.45+.164*j,0,10.55,.027,.027,j===6?cream:ink);
        stop(0,0,10.67,.14);
        for(let j=0;j<7;j++)o(6.7+.1*Math.sin(j),.244,4.22+j*.43,.196,.2,.2,j%2?gold:cream,9);
      }else if(i===2){
        const plates=['双学部','科学实验','艺术长廊','校园体育','阅读时光','校园生活'];
        for(let j=0;j<6;j++){
          const x=j<3?-7:7,z=j%3*7-6;
          b(x,0,z,6.74,3.91,.33,theme);sign(x,2.93,z+.19,6.4,.66,plates[j],theme);
          b(x,.12,z+1,6.41,.69,1.23,oak);stop(x,z+.72,6.71,2.12);
          for(let l=0;l<3;l++){
            const u=x-1.88+l*1.88;
            b(u,.816,z+1,1.68,1.33,.85,red);b(u,2.15,z+1,1.8,.12,1,cream);
            for(let n=-2;n<=2;n++)b(u+n*.316,1.16,z+1.44,.21,.67,.072,'#b9e1e9');
          }
        }
        sign(0,1.53,-13.91,12,1.23,'文园路    75 号  ·  93 号',red);
      }else{
        for(let j=-1;j<=1;j++)for(let k=-1;k<=1;k++){
          const x=j*6.9,z=k*4.7+1;
          b(x,.78,z,4,.11,1.41,i===0?ink:oak);
          for(const d of [-1,1]){
            b(x+1.72*d,.02,z,.17,.76,1.2,oak);
            t(x+d,.046,z+1.34,.29,.43,theme,10);
            t(x+d,.47,z+1.34,.39,.11,oak,10);
          }
          if(i===0){
            b(x,.89,z,1.8,.52,.56,blue);b(x,1.41,z,2.06,.11,.78,cream);
            for(let l=-2;l<=2;l++){
              t(x+l*.341,1.52,z,.091,.31+.06*l,[gold,blue,red,pine,ink][l+2],9);
              t(x+l*.341,1.83+.06*l,z,.049,.137,cream,8);
            }
          }else{
            b(x,.9,z,1.67,1.33,.08,cream);
            o(x+.38,1.87,z+.05,.22,.22,.03,gold,12);
            for(let l=-2;l<=2;l++)o(x+.29*l,1.23+.28*Math.cos(l*2+j),z+.08,.239,.37,.026,l%2?blue:pine,8);
          }
          if(j!==0||k!==1)person(x-1,z+1.31,(j+1)*3+k+1,Math.PI,true,.115);
          stop(x,z+.41,4,2.31);
        }
        if(i===0){
          const center=-9.4;
          o(0,2.41,center,.82,.82,.82,gold,16);
          for(let n=0;n<4;n++){
            const radius=1.61+n*1.07,a=2*n;
            t(0,.046,center,radius,.37-n*.076,n%2?theme:blue,32);
            const x=Math.sin(a)*radius,z=center+Math.cos(a)*radius;
            t(x,.2,z,.04,2.078,oak,6);o(x,2.41,z,.28+n*.061,.28+n*.061,.28+n*.061,[oak,gold,blue,red][n],13);
          }
          t(0,.22,center,.144,2.11,ink,9);stop(0,center,9.3,8.7);
          sign(0,3.19,-13.86,11,.56,'由近至远    水星    金星    地球    火星',pine);
        }else for(let j=-2;j<=2;j++){
          const x=j*3.57;
          b(x,0,-10,2.85,3.91,.17,oak);
          b(x,.21,-9.89,2.5,3.25,.11,'#efdfad');
          for(let k=0;k<9;k++)o(x+.77*Math.sin(k*4),1.03+k*.238,-9.77,.461,.329,.052,[ink,pine,blue,red,gold][(k+j+5)%5],9);
          stop(x,-10,2.86,.29);
        }
      }
      sign(6.6,1.35,9.54,4.38,.84,'课堂挑战   ·   答题',theme);
      b(6.6,.03,9.37,4.52,2.34,.3,oak);stop(6.6,9.37,4.56,.31);
      person(4,9.41,14,.17);
      act(.84,10.06,'课堂挑战  ·  '+name,()=>q.menu(name,question,options.map((t,k)=>[t,()=>{
        if(k===ans){q.save('schoolVisit'+i);ctx.toast('回答正确　·　'+[0,1,2,3].filter(a=>host.state['schoolVisit'+a]).length+' / 4',explain);}
        else ctx.toast('再看看展厅',explain);
      }])),1.29);
      q.flush();
      exhibits(q.root,i);
      host.tick(()=>{const pos=ctx.camera.position;
        const [u,v]=host.toLocal(pos.x,pos.z);
        q.root.visible=Math.abs(u-cx)<42&&Math.abs(v-mid)<45&&pos.y<34;
      });
    };
  }
  return out;
}
