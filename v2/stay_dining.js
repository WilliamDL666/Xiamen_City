import {chair} from './meal_seats.js?v=1012';
import {makeFolk} from './toyfolk.js?v=1012';
import {atelier,PI,tau,cos,sin,lit,gold,brass,ivory,ink} from './stay_atelier.js?v=1012';

export const dining={
 conrad:['38 号码头',36,18,4.75,'#e1c9ae',['开壳海鲜','现煮汤面','岛屿甜品']],
 panji:['雅博西餐厅',29,22,4.56,'#cfb69a',['广式蒸点','热炒饭档','烘焙甜品']],
 sheraton:['海浪泛亚自助餐厅',34,20,5.36,'#ecd4b6',['海鲜冷盘','南洋汤面','果挞甜点']],
 westin:['知味全日餐厅',38,17,4.5,'#e2d3c2',['闽南面档','蒸笼小点','焙烤西点']],
 lujianghotel:['鹭江潮 · 早茶',30,17,4.15,'#bc875c',['虾饺烧卖','沙茶面','酥皮蛋挞']]
};
export function restaurant(T,parent,id){
 const [name,w,d,H,tile,menu]=dining[id],p=atelier(T,parent,id,w,d,H,{tile,name}),
 {k,b,t,o,block,wall,windows,lift,people,painting,pot,arm,ring,glazed,post,rug,sign,chandelier,lamp,bouquet,dark,wood,cream,pop,accent,W,D}=p;
 const bars=[],seats=[],diners=[],q=PI/2,red=id==='sheraton',port=id==='lujianghotel',sky=id==='conrad',coal='#382c28';
 let cam,second;
 wall(0,-D,w,0,port?dark:cream);lift(0,-D+.27,0,'餐厅 · 客梯');
 if(sky||port)windows(-W,0,d,q,7);else wall(-W,0,d,q,wood);
 if(sky||id==='westin')windows(W,0,d,-q,7);else wall(W,0,d,-q,port?dark:cream);
 windows(0,D,w,PI,port?10:14,H,true);
 for(let i of [-1,1]){pot(i*2.28,-D+.8,1.43);sign(i*5.47,1.7,-D+.16,4.2,.65,name,dark,ivory)}
 // 每个就餐单元有独立转盘、骨碟、餐杯、筷架、椅背与落地阴影。
 function group(x,z,r=1.06,n=4,c=accent,angle=PI/4,pendant=true){
   p.shade(x,z,r+1.19,r+1.14,.323);const free=[];seats.push({x,z,r,free});block(x,z,r*1.99,r*1.99);
   t(x,.04,z,.49,.07,dark);t(x,.11,z,.17,.64,brass);
   t(x,.7,z,r,.107,dark,28);t(x,.79,z,r,.045,port?'#fff3d5':cream,28);
   if(port){t(x,.84,z,r*.59,.046,'#74aaaa',30);k.dim(x+.33,.9,z);k.tea(x-.33,.9,z,2)}
   bouquet(x,port?.889:.839,z,.55,red?'#df6864':pop);
   for(let i=0;i<n;i++){
     const a=i*tau/n+angle,u=sin(a),v=cos(a),l=r+.31,xx=x+u*l,zz=z+v*l;
     const m=x+u*(r-.185),h=z+v*(r-.185);
      const prepare=k.setting(()=>{
       t(m,.838,h,.144,.02,ivory,12);t(m,.86,h,.092,.006,'#eadcca',12);
       t(m-.205*v,.837,h+.205*u,.043,.111,port?'#76a886':'#c1dfde',8);
       for(let j of [.19,.215])b(m+j*v,.84,h-j*u,.01,.013,.22,gold,a);
      });
     for(let j of [-.218,.218])for(let f of [-.19,.19])b(xx+j*v+f*u,.038,zz-j*u+f*v,.043,.41,.05,dark,a);
     b(xx,.44,zz,.56,.115,.52,c,a);b(xx+.24*u,.5,zz+.24*v,.558,.438,.081,c,a);
     b(xx+.24*u,.935,zz+.24*v,.568,.042,.088,port?brass:dark,a);
     block(xx,zz,.52,.51);
     if((seats.length%3===1&&i===1)||(seats.length%3===2&&i===n-2)){
       diners.push({x:xx,z:zz,y:.137,ry:a+PI,v:(i+seats.length)%8});
       if(port)k.dim(m,.87,h);else k.pastry(m,.87,h,true)
     }else free.push({...chair(xx,zz,a+PI,.555,port?.893:.851,.55,i%2?-1:1),prepare})
   }
   if(pendant){
     if(port)chandelier(x,z,.57,2.78,12,1);
     else{t(x,2.38,z,.017,H-2.38,coal);t(x,2.22,z,.384,.331,red?'#dca25d':wood,20);t(x,2.209,z,.348,.027,lit,20)}
   }
 }
 // 餐台正面法线为 +Z，取餐点在前，厨师与背景架在后。
 function bar(x,z,i,a=0,len=5.3,canopy=true,chef=true){
   const u=sin(a),v=cos(a),n=menu[i],pt=(r,f)=>[x+r*v+f*u,z-r*u+f*v];
   const box=(r,y,f,l,h,dep,c)=>{const [X,Z]=pt(r,f);b(X,y,Z,l,h,dep,c,a)};
   p.shade(x,z,Math.abs(len*v)*.67+1.175,Math.abs(len*u)*.67+1.175,.31);
   const [X,Z]=pt(0,1.4);bars.push({x:X,z:Z,n,i,a,len});block(x,z,len,1.28,a);
   box(0,.04,0,len-.14,.9,1.16,dark);box(0,.103,.59,len-.29,.735,.03,wood);
   for(let j=-len/2+.23;j<len/2-.1;j+=port?.145:.38)box(j,.12,.61,.034,.706,.056,port?brass:dark);
   box(0,.855,0,len,.171,1.34,cream);box(0,.845,.67,len,.026,.025,gold);
   for(let j of [-1,1])box(j*(len/2-.21),1.025,.45,.043,canopy?1.35:.57,.045,brass);
   if(canopy){
     box(0,2.35,0,len,.173,1.31,dark);box(0,2.31,.24,len-.3,.053,.65,lit);
     for(let j of [-1,1])box(j*(len/2-.51),2.52,0,.054,H-2.52,.054,brass);
   }
   const [U,V]=pt(0,.695);sign(U,canopy?2.12:.29,V,2.08,.46,n,accent,ivory,a);
   const [px,pz]=pt(0,.48);glazed(px,1.06,pz,len-.36,.52,a,.12);
   const count=Math.floor((len-.6)/.67);
   p.decor.push(['buffet',x,1.03,z,a,len,n,canopy]);
   for(let j=0;j<count;j++){
     const [xx,zz]=pt((j-(count-1)/2)*.67,.083);
     t(xx,1.026,zz,.3,.024,brass,16);t(xx,1.05,zz,.278,.03,ivory,16);
     if(i===2){for(let f of [-1,1])k.pastry(xx+.093*f,1.08,zz+.102*f,j%2)}
     else if(n.includes('海鲜'))k.seafood(xx,1.08,zz);
     else if(n.includes('蒸')||n.includes('饺')){for(let f=0;f<=j%3;f++)k.dim(xx,1.08+f*.112,zz,.205)}
     else{k.noodles(xx,1.08,zz,n.includes('饭'));if(j%2===1){const [m,l]=pt((j-(count-1)/2)*.67,-.353);t(m,1.03,l,.18,.28,'#837c70');t(m,1.31,l,.192,.03,ink)}}
   }
   for(const m of [-1,1]){
     const [x0,z0]=pt(m*(len/2-.33),-.018);
     for(let j=0;j<6;j++)t(x0,1.031+j*.036,z0,.151,.026,ivory,16)
   }
   if(chef){const [xx,zz]=pt(.65,-1.086);people.push({x:xx,y:.04,z:zz,ry:a,v:4})}
 }
 function hatch(x,z,len){
   b(x,.06,z,len,1,.82,dark);b(x,1.06,z,len,.087,.85,ivory);
   b(x,1.14,z-.38,len,1.41,.086,'#928274');b(x,2.54,z,len,H-2.54,.91,wood);
   for(let i=-len/2+.35;i<len/2-.2;i+=.56){b(x+i,2.6,z+.46,.044,H-2.6,.09,dark);if(i%3<.8)t(x+i,1.15,z,.19,.25,'#92877c')}
   for(let y of [1.86,2.48])b(x,y,z,len,.055,.66,brass)
 }
 function grille(x,z,len,a=0){
   block(x,z,len,.24,a);b(x,.06,z,len,.62,.25,dark,a);
   for(let i=-len/2;i<=len/2;i+=.231)b(x+i*cos(a),.67,z-i*sin(a),.07,H-.67,.14,wood,a);
   b(x,1.93,z,len+.06,.075,.2,gold,a)
 }
 if(sky){
   hatch(-9.84,-8.37,14.58);bar(-12.91,-6.01,0,0,6.55);bar(-6.21,-6.01,1,0,6.82);bar(7.52,-3.58,2,-.355,5.97,false);
   for(let i=0;i<4;i++){const y=H-.16-i*.046;ring(1.4,y,2.16,7.93-i*.231,.137,.12,i%2?lit:wood,64,.61)}
   for(let i=0;i<18;i++){const x=4.47+i*.38,z=-4.65+.143*i,y=2.31+.45*cos(i*.72);t(x,y,z,.011,H-y,brass);o(x,y,z,.13,.203,.13,lit)}
   for(let x of [-14.68,-9.85,-4.44,3.15,8.67,14.38])group(x,5.81,1.095,5,x<0?pop:accent);
   for(let x of [-15.19,-10,14.62])group(x,.23,1.22,6,wood,0);
   for(let i of [-1,1]){post(i*6.82,1.57,.394,wood);pot(i*16.76,3.48,1.5)}
   rug(-2,.14,6.52,4.05,'#53858b',0);group(-2.04,.14,1.24,6,accent,0,false);
   for(let i=-2;i<3;i++){
     const z=2.182+sin(i*1.826)*.576;
     b(i*3.177,H-.21,-4.826,.105,.22,6.428,wood);
     for(let j=0;j<3;j++)o(i*3.177,3.08+j*.261,z,.259,.021,.432,j===1?gold:lit)
   }
   cam=[2.04,2.52,-10.6,-4.9,1.63,1.37];second=[-16.92,-2.11,-9.41,5.44,1.65,1.36]
 }else if(id==='panji'){
   // 三面围合岛台，空间中间悬吊群灯，两侧独立半包厢。
   rug(0,1.62,9.56,7.67,'#664637',1);bar(0,4.34,1,0,6.93,false);bar(-3.3,1.07,0,-q,5.16,false);bar(3.3,1.07,2,q,5.16,false);
   b(0,.055,1.04,2.51,1.12,1.78,wood);bouquet(0,1.18,1.05,2.31);
   for(let j=0;j<3;j++)ring(0,H-.21,1.1,4.17+j*.168,.143,.156,j===1?lit:wood,44,.827);
   for(let x of [-2.39,0,2.39])chandelier(x,1.31,1.21,H-.261,23);
   for(let n of [-1,1]){
     grille(n*9.81,-3.99,6.43);grille(n*11.72,3.41,4.17);
     for(let z of [-7.44,-.41,6.75])group(n*10.4,z,1.36,6,n>0?accent:pop,0);
     post(n*6.997,3.59,.459,wood);pot(n*13,2.25,1.23);painting(n*14.296,2.032,.08,-n*q,4.71,2.12,2)
   }
   group(-3.87,8.26,.91,4,wood);group(3.87,8.26,.91,4,wood);
   cam=[-6.69,6.35,-.51,1.98,1.66,1.68];second=[-6.04,-2.66,1,-.29,1.47,1.51]
 }else if(red){
   hatch(-9.92,-9.419,12.06);
   for(let i=-1;i<=1;i++){
     const a=i*.696;bar(-8.2+6.82*sin(a),-7.493+6.82*cos(a),i+1,a,4.539,false);
     const x=-8.2+6.82*sin(a),z=-7.493+6.82*cos(a);
     for(let j=-1;j<=1;j++){t(x+j*cos(a),2.45,z-j*sin(a),.016,H-2.45,brass);o(x+j*cos(a),2.45,z-j*sin(a),.25,.38,.25,lit)}
   }
   for(let i=0;i<4;i++)ring(-8.2,H-.44+i*.08,-7.493,7.78-i*.21,.183,.43,i===2?lit:wood,38,1,.53,2.077);
   for(let z of [-4.77,3.84])for(let x of [2.72,12.68])post(x,z,.573,cream);
   for(let z of [-6.61,-.74,6.1])group(7.57,z,1.324,6,accent,0);
   for(let x of [-13.74,-8.17,-2.62,13.71])group(x,6.688,1.08,5,x>0?pop:accent);
   grille(10.82,-1.59,5.5,q);group(14.02,-1.67,.98,4,pop);
   for(let i of [-1,1])painting(16.806,2.45,i*4.57,-q,5.96,2.25,2);
   for(let j=-1;j<=1;j++)painting(-16.818,2.242,5.65*j,q,4.9,2.579,2);
   for(let j=0;j<7;j++)b(-7.3+1.991*j,H-.24,-1.23,.094,.28,15.731,dark);
   for(let j=0;j<3;j++)ring(-8.2,H-.477,-7.493,7.78-j*.21,.151,.067,j%2?lit:gold,38,1,.53,2.077);
   for(let x of [-14.98,-10.04,-5.11]){pot(x,2.089,1.538);b(x,.078,2.09,1.49,.42,.895,dark)}
   cam=[.83,4.1,-6.11,-1.58,1.7,1.45];second=[2.09,1.658,8,1.3,1.59,1.59]
 }else if(id==='westin'){
   hatch(10.785,-7.967,14.164);bar(6.83,-5.587,0,0,6.27);bar(13.6,-5.587,1,0,6.645);bar(-5.4,-4.59,2,0,5.74,false);
   for(let x of [-14.729,-9.15,-3.667,13.473])group(x,4.614,1.112,5,x>0?pop:wood);
   for(let z of [-5.121,.116])group(-14.71,z,1.25,6,accent);
   grille(-11.39,-3.882,8.07,q);grille(-6.31,.91,7.7);
   for(let i=0;i<24;i++)b(.6+i*.379,H-.278,2.68,.1,.27,7.58,wood);
   b(5.05,.769,2.76,8.1,.116,1.495,wood);block(5.05,2.76,8.1,1.49);
   for(let j=0;j<7;j++){
     const x=1.735+j*1.095;
     if(!(j%2)){b(x,.04,2.76,.11,.731,1.391,dark);bouquet(x,.891,2.76,.48);t(x,2.42,2.76,.021,H-2.42,dark);t(x,2.16,2.76,.374,.397,lit)}
      const free=[];seats.push({x,z:2.76,r:.82,free});
      for(const n of [-1,1]){
        const a=n<0?0:PI,z=2.76+n*1.12;
        arm(x,z,a,.855,j%2?cream:accent);
        const prepare=k.setting(()=>k.latte(x,.891,2.76+n*.51));
        free.push({...chair(x,z,a,.51,.897,.61,n),prepare})
      }
    }
   cam=[-1.87,6.413,7.71,1.15,1.72,1.32];second=[16.69,.15,6.48,-4.953,1.57,1.37]
 }else{
   bar(-10.77,-5.56,0,0,5.362);bar(-5.378,-5.56,1,0,4.862);bar(11.39,-5.165,2,-.218,4.78);
   for(let x of [-11.82,-6.22,-.71,5.15,11.23])group(x,4.99,1.346,8,accent,PI/8);
   for(let x of [-9.55,-3.471,5.31,11.453])group(x,-.674,1.207,6,wood);
   for(let x of [-14.74,-8.965,-3,2.995,8.96,14.741]){
     b(x,H-.395,0,.21,.392,d,dark);post(x,2.03,.181,dark);
     for(let j=0;j<2;j++){b(x,2.851+j*.645,2.03,.47,.064,.468,gold)}
   }
   for(let x=-12;x<=12;x+=6){p.arch(x,2.03,2.639,2.94,1.086,wood,.137);p.arch(x,D-.22,2.64,2.94,1.08,wood,.141)}
   for(let z of [-5.58,-2.34,.61,3.77,7.61])b(0,H-.166,z,w,.165,.097,dark);
   painting(14.78,1.98,.073,-q,5.1,1.931,2);
   cam=[1.68,-4.61,-5.32,3.53,1.58,1.413];second=[-2.242,2.01,-8.81,-4.93,1.53,1.381]
 }
 if(diners.length)makeFolk(T).crowd(p.root,diners,'sit');
 return {...p.end(),W,D,bars,seats,cam,second};
}
