// 以两楼既有 OSM 轮廓为边界，所有坐标均为该楼本地坐标。T3 古厝、T4 海洋候机主题。
// https://www.hxnews.com/news/fj/mn/xm/202408/29/2173558.shtml
// https://www.thepaper.cn/newsDetail_forward_31552793
// https://www.xiamenairport.com.cn/lkzn/fwss-hjs.aspx
import {deck} from './airport_departures.js?v=1012';
import {fitout} from './arcade_kit.js?v=1012';
export const wings={
  T3:[[-408,-114,234,259,11],[70,406,233,259,11]],
  T4:[[-36,84,232,340,16],[196,362,228,340,16],[-22,33,-91,232,13]]
};
const ink='#18334a',sea='#127888',ivory='#fbf1dc',gold='#f5b955',grey='#7b96a1',mist='#d3e1e3',
  steel='#4d677a',blue='#185b95',light='#fff5ca',teak='#ab6941',brick='#ab4630',PI=Math.PI;

// 合为一批，扶梯和通高挑空不铺砖。按视线投影顶灯、石材颗粒和细缝，不额外渲染反射场景。
function stone(T,root,d){
  const {min,max,airside,c,id}=d;
  const pos=[],idx=[];
  function tile(a,b,p,t,y=0){
    const k=pos.length/3;
    pos.push(a,y+.004,p,b,y+.004,p,b,y+.004,t,a,y+.004,t);
    idx.push(k,k+2,k+1,k,k+3,k+2);
  }
  tile(min,max,airside,340);
  deck(d,(a,b,p,t)=>tile(a,b,p,t,5.2));
  tile(min,c-2.5,315,340,5.2);tile(c+2.5,max,315,340,5.2);
  tile(c-2.5,c+2.5,315,326,5.2);tile(c-2.5,c+2.5,338,340,5.2);
  for(const [a,b,p,t] of wings[id])tile(a,b,p,t);
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setIndex(idx);
  const mat=new T.ShaderMaterial({toneMapped:false,
    vertexShader:`
    varying vec2 uvFloor;
    varying vec3 eye;
    void main(){
      vec4 p=modelMatrix*vec4(position,1.);
      vec3 v=cameraPosition-p.xyz;
      eye=vec3(dot(v,modelMatrix[0].xyz),v.y,dot(v,modelMatrix[2].xyz));
      uvFloor=position.xz;
      gl_Position=projectionMatrix*(modelViewMatrix*vec4(position,1.));
    }`,
    fragmentShader:`
    varying vec2 uvFloor;
    varying vec3 eye;
    float rnd(vec2 p){vec3 p3=fract(p.xyx*.1031);p3+=dot(p3,p3.yzx+33.33);return fract((p3.x+p3.y)*p3.z);}
    void main(){
      vec2 uv=uvFloor/1.2, cell=floor(uv), p=abs(fract(uv)-.5);
      vec2 px=max(fwidth(uv),vec2(.0001));
      vec2 edge=1.-smoothstep(vec2(.004)-px,.004+px,.5-p);
      float seam=max(edge.x,edge.y)*(1.-smoothstep(.01,.2,max(px.x,px.y)));
      float grain=(rnd(floor(uv*123.))-.5)*(1.-smoothstep(.002,.022,max(px.x,px.y)));
      float tint=rnd(cell);
      vec3 base=mix(vec3(.46,.52,.54),vec3(.63,.616,.554),tint*.5+.38);
      base+=.021*sin(uv.x*4.+sin(uv.y*6.+tint*13.)-uv.y*6.)+.08*grain-.17*seam;
      vec2 mirror=uvFloor-9.*eye.xz/max(.35,eye.y);
      vec2 l=abs(fract(mirror/vec2(6.,12.))-.5);
      float fade=1.-smoothstep(12.,64.,length(eye));
      float lamp=exp(-l.x*l.x*135.)*(1.-smoothstep(.22,.42,l.y));
      base+=mix(vec3(.047,.061,.071),vec3(.26,.232,.177),lamp)*fade;
      gl_FragColor=vec4(base,1.);
      #include <colorspace_fragment>
    }`});
  mat.userData.noToy=true;const m=new T.Mesh(geo,mat);m.name=id+' · 磨光花岗岩';root.add(m);
}

export function lounges({T,d,q,clear,person,bag,shop,service,blk,plaque,tree,soffit,diningSeat}){
  const {id,min,max,airside}=d,west=id==='T3',accent=west?brick:sea;
  const {box:b,tube:t}=q;
  stone(T,q.root,d);
  // 两座楼分别从机坪侧接入。T4 还开通到达层的两扇横门，保留所有二层外墙。
  for(const x of [min,max]){
    for(const [a,e] of [[airside,242],[251,302]]){
      b(x,0,(a+e)/2,.25,.67,e-a,steel);clear.box(x,.67,(a+e)/2,.055,8.5,e-a,'#92ccdc');
      blk(x,(a+e)/2,.24,e-a,0,12);
      for(let z=a;z<e;z+=4)b(x,.67,z,.28,8.6,.15,grey);
    }
    for(const [a,e,y,h] of west?[[302,340,0,15.5]]:[[302,331,0,15.5],[331,337,4.3,11.2],[337,340,0,15.5]]){
      b(x,y,(a+e)/2,.27,h,e-a,mist);blk(x,(a+e)/2,.27,e-a,y,h);
    }
    clear.box(x,9.1,(airside+302)/2,.047,4.24,302-airside,'#80bbce');
    b(x,5.2,(airside+302)/2,.33,.58,302-airside,grey);
    blk(x,(airside+302)/2,.32,302-airside,5.2,9);
    for(let z=airside;z<302;z+=4)b(x,9,z,.23,4.28,.15,grey);
    const inward=x===min?1:-1;
    for(const z of west?[246.5]:[246.5,334]){
      const w=z===334?6:9;
      if(z!==334)b(x,5,z,.34,4.4,w,ivory);
      const label=west?(x===min?'西指廊  ·  闽南候机区':'东指廊  ·  海景候机区'):(x===min?'西厅  ·  北指廊':'东厅  ·  海丝食集');
      for(const s of [-1,1]){
        b(x,0,z+s*w*.5,.7,4.5,.3,accent);
        plaque(x+s*.34,3.36,z,w,1,s===inward?'↑   '+label:'↑   主楼   ·   出发  /  到达',
          s===inward?'GATE LOUNGE   /   DINING':'MAIN HALL   /   DEPARTURES',s*PI/2,ink,gold);
      }
    }
    plaque(x+inward*13,3.28,246.5,8.3,1.12,x===min?'↑  西厅   /   休息区':'↑  东厅   /   餐饮区','LOUNGE    ·    DINING',inward*PI/2,ink,gold);
    for(const z of [243.5,249.5])t(x+inward*13,4.39,z,.04,.44,steel,6);
  }
  // 玻璃立面与实际通行边界同源。首层门洞、北廊开口不做碰撞。
  function wall(a,e,z,h,vertical=false){
    const m=(a+e)*.5,len=e-a,x=vertical?z:m,y=vertical?m:z;
    const bar=(k,j,l,col)=>b(x,k,y,vertical?l:len,j,vertical?len:l,col);
    bar(0,.49,.43,steel);bar(.49,.12,.52,grey);bar(h-.79,.81,.54,ivory);
    clear.box(x,.58,y,vertical?.046:len,h-.79,vertical?len:.046,'#71bfd2');
    blk(x,y,vertical?.36:len,vertical?len:.36,0,h);
    for(let i=a;i<e;i+=4)b(vertical?z:i,.6,vertical?i:z,vertical?.4:.13,h-.64,vertical?.13:.4,grey);
    for(let i=3;i<h-.8;i+=3.18)bar(i,.132,.31,grey);
  }
  const detail=[];
  for(const [a,e,p,r,h] of wings[id]){
    const X=(a+e)/2,Z=(p+r)/2,W=e-a,D=r-p,spine=p<0,large=!west&&!spine,left=e===min;
    b(X,-.22,Z,W,.11,D,'#d1dad9');
    b(X,h,Z,W+.27,.6,D+.27,ivory);soffit(X,h,Z,W,D,'#d7dddc');
    if(spine||!left||west)wall(a,e,p,h);
    else{wall(a,-22,p,h);wall(33,e,p,h);b(5.5,13,p,55,3,.45,mist);}
    if(!spine)wall(a,e,r,h);
    if(spine||left)wall(p,r,a,h,true);
    if(spine||!left)wall(p,r,e,h,true);
    if(!spine) b(left?e:a,9.3,(p+Math.min(r,302))/2,.34,h-9.3,Math.min(r,302)-p,ivory);
    // 采光带与斜撑。小指廊的长轴为 x，北指廊及公共厅的长轴为 z。
    const length=west?W:D,breadth=west?D:W,start=west?a:p,side=west?p:a;
    function rib(u,v,y,du,dv,H,col){b(west?u:v,y,west?v:u,west?du:dv,H,west?dv:du,col);}
    for(let j=side+1;j<side+breadth;j+=2.16){
      const sky=(Math.floor((j-side)/2.16)%6===2);
      rib(start+length/2,j,h-.26,length,sky?1.7:.19,.28,sky?'#c7edff':grey);
      const yy=h-.27;
      if(sky){
        if(west)soffit(X,yy,j,W,1.67,'#ccecff');else soffit(j,yy,Z,1.67,D,'#ccecff');
        for(const k of [-.91,.91])rib(start+length/2,j+k,h-.41,length,.22,.37,light);
      }
    }
    for(let j=start+3;j<start+length;j+=9){
      rib(j,side+breadth/2,h-.68,.22,breadth,.4,ivory);
      rib(j,side+breadth/2,h+.59,.27,breadth,.28,grey);
    }
    const k=fitout(T,q.root,id+' · '+(spine?'北指廊':left?'西厅':'东厅')+'候机家具');
    detail.push({g:k.root,a,e,p,r});
    if(large)hall(a,e,p,r,left,k);else promenade(a,e,p,r,h,spine,k);
    k.flush();
  }
  shuttle(d.c+5.8,311,'主楼');
  d.trim=(x,z)=>{for(const {g,a,e,p,r} of detail)g.visible=x>a-100&&x<e+100&&z>p-100&&z<r+100;};

  function row(k,x,z,angle,col,n=6){
    const cs=Math.cos(angle),sn=Math.sin(angle),w=n*.72;
    const box=(u,y,v,l,h,f,c)=>k.box(x+cs*u+sn*v,y,z-sn*u+cs*v,l,h,f,c,angle);
    box(0,.013,0,w+.09,.008,.88,'#928e83');box(0,.31,0,w,.11,.2,steel);
    for(const s of [-1,1])box(s*w*.34,0,0,.16,.36,.61,grey);
    for(let i=0;i<n;i++){
      const u=(i-(n-1)/2)*.72;
      box(u,.42,0,.665,.106,.56,col);
      box(u,.52,-.262,.657,.52,.1,col);box(u,.95,-.22,.65,.16,.124,col);
      box(u-.348,.44,0,.035,.23,.06,grey);box(u-.348,.66,0,.065,.062,.46,steel);
    }
    blk(x,z,Math.abs(cs)*w+Math.abs(sn)*.74,Math.abs(sn)*w+Math.abs(cs)*.74);
  }
  function rest(x,z){
    service('rest',x,z,0,'候机座椅 · 休息一刻钟','免费 · 恢复 12 点体力',2.4);
  }
  function shuttle(x,z,title){
    const station=service('cart',x,z,0,'机场电瓶车 · '+title,'免费前往本楼其他候机区',2.85,{stop:title});
    (d.carts??=[]).push(station);
    b(x,0,z+1.84,1.05,2.42,.32,ink);b(x,2.42,z+1.84,1.08,.16,.34,gold);
    blk(x,z+1.84,1.05,.32);
    plaque(x,1.45,z+1.54,2.7,.8,'电瓶车  ·  '+title,'TERMINAL CART',PI,sea);
    plaque(x,1.45,z+2.1,2.7,.8,'电瓶车  ·  '+title,'TERMINAL CART',0,sea);
  }
  function promenade(a,e,p,r,h,spine,k){
    // 机坪廊桥中心按机场坐标换算，T3 朝北，T4 左右两排。只作候机展示，现有航班走原来的五座活动廊桥。
    const start=spine?p:a,end=spine?r:e,center=spine?5.5:246.5;
    const pt=(u,v)=>spine?[center+v,u]:[u,center+v];
    const bar=(u,y,v,w,H,l,col)=>{const [x,z]=pt(u,v);k.box(x,y,z,spine?l:w,H,spine?w:l,col);};
    const gates=spine?[[346,413,486,540,591],[368,410,452,494,536,578,620]]:
      (a<0?[[-930,-877,-815,-764,-708]]:[[-442,-386,-331,-271,-217,-168]]);
    let number=spine?61:a<0?22:10;
    for(let i=0;i<gates.length;i++){
      const s=i?1:-1,facing=spine?-s*PI/2:0,v=s*(spine?22:9);
      for(const f of gates[i]){
        const u=f-(spine?412:-567),name=String(number++),[x,z]=pt(u,v);
        bar(u,0,v,5.71,1.11,1.2,ink);
        bar(u,1.11,v,5.9,.11,1.34,ivory);bar(u,.24,v-s*.606,5.7,.066,.044,gold);
        blk(x,z,spine?1.22:5.78,spine?5.78:1.22);
        plaque(x,3.28,z,6.4,1.25,name+'    登机口','GATE   '+name+'    /    STANDBY',facing,ink,gold);
        for(const side of [-1,1]){
          const [m,l]=pt(u+side*2.26,v);
          k.tube(m,1.19,l,.057,2.21,grey,6);
          bar(u+side*1.42,1.22,v,.076,.26,.08,grey);bar(u+side*1.42,1.46,v,.82,.49,.12,blue);
          bar(u+side*4.1,0,v,1.25,2.77,.45,sea);blk(...pt(u+side*4.1,v),spine?.45:1.25,spine?1.25:.45);
          for(let j=0;j<4;j++){
            const [c,dz]=pt(u+side*4.1,v-s*(1+j*1.07));
            k.tube(c,.02,dz,.148,.05,steel,8);k.tube(c,.07,dz,.035,.85,grey,6);
            if(j)bar(u+side*4.1,.85,v-s*(.46+j*1.07),.035,.093,1.07,blue);
          }
          blk(...pt(u+side*4.1,v-s*2.48),spine?3.4:.16,spine?.16:3.4);
        }
        person(...pt(u+1.02,v+s*1.29),0,facing);
        service('depart',...pt(u,v-s*1.8),0,name+' 号口 · 查看环岛航班','备用机位 · 查看当前登机指引',2.43);
        for(const side of [-1,1]){
          for(const off of spine?[11,14,17,20,23]:[7,10]){
            row(k,...pt(u+side*10.34,s*off),facing,off%2?blue:sea,8);
          }
          person(...pt(u+side*10.68,s*(spine?14:7)),0,facing,true);
          bag(k,...pt(u+side*10.02,s*(spine?13.23:6.2)),0,number%5);
        }
        tree(...pt(u+6.56,v),0,1.26,k);
      }
    }
    // 连续指引嵌条、展开的榕树形钢构、顶灯。
    for(const s of [-1,1]){
      bar((start+end)/2,.012,s*2.57,end-start,.009,.34,blue);
      bar((start+end)/2,.012,s*2.28,end-start,.009,.043,gold);
      for(let u=start+6;u<end-3;u+=18){
        const v=s*(spine?6.7:3.66),[x,z]=pt(u,v);
        k.tube(x,0,z,.255,h-1,ivory);k.tube(x,0,z,.3,.81,grey);blk(x,z,.54,.54,0,h);
        for(const side of [-1,1]){
          const [m,n]=pt(u+side*5.33,v);
          k.beam(x,h-4.49,z,m,h-.48,n,.15,ivory);
          k.beam(x,h-4.73,z,m,h-.72,n,.052,gold,5);
        }
      }
    }
    const title=spine?'北指廊':a<0?'西指廊':'东指廊';
    for(let u=start+23;u<end;u+=51){
      const yaw=spine?0:PI/2;
      for(const s of [-1,1]){
        const toward=(spine||a<0)?s>0:s<0;
        const [xx,zz]=pt(u+s*.12,0);
        plaque(xx,3.97,zz,6.17,1.1,toward?'↑   '+title+'   /   餐饮':'↑   主楼   /   环岛航班',
          toward?'GATE LOUNGE  /  DINING':'MAIN HALL   /   DEPARTURES',yaw+(s===1?0:PI),ink,gold);
        const [gx,gz]=pt(u,s*2.4);k.tube(gx,5,gz,.042,h-5,grey,6);
      }
    }
    if(spine){
      shuttle(8.97,-81,'北指廊');shuttle(8.97,82,'北廊中段');
      for(let j=0;j<6;j++){
        const z=-68+51*j;
        for(const s of [-1,1]){
          const x=5.5+s*4.4;
          row(k,x,z,-s*PI/2,['#cc6a4b',sea,blue][j%3],9);
          tree(x,z+5,0,1.36,k);
        }
        rest(3,z);
      }
      return;
    }
    shuttle(a<0?a+14:e-14,248,title);
    for(let i=0,u=start+21;u<end-12;u+=35,i++){
      if(i%3===1){
        shop(u,r-.77,0,i%2?'古厝沙茶':'鹭屿茶室',i%2?'scm':'tea',-1,k);
        if(a<0){
          for(let j=0;j<5;j++)bar(u,4.26+j*.13,8.93+j*.33,11,.16,.53,j%2?brick:'#ca5f3d');
          for(const s of [-1,1])k.beam(u+s*3.8,4.87,257,u+s*6.13,5.6,257,.14,ivory);
        }
      }else{
        for(const j of [0,1])row(k,u,257-j*3,PI,j?sea:'#cf7652',10);
        person(u+1,254,0,PI,true);rest(u,252.3);
      }
      tree(u-7.5,255,0,1.51,k);
    }
  }

  function hall(a,e,p,r,left,k){
    const cx=left?5.5:278;
    shuttle(left?68:213,248,left?'西大厅':'东大厅');
    const shade=left?blue:sea;
    // 围合式餐饮岛背面做发光旅行海报、竖向木格栅与洗墙灯，消除背板大色块。
    function travel(u,z,s,i){
      const [name,sub]=[['鼓浪屿','GULANGYU  ISLAND'],['白鹭洲','BAILUZHOU  PARK'],['鹭江夜色','LUJIANG  AT  NIGHT'],['环岛路','COASTAL  ROUTE']][i%4];
      const bg=i%2?'#347f9c':'#244d76',water=i%2?'#69c4cf':'#3183a0';
      const zf=z+s*.23;
      k.box(u,.36,zf,9.12,3.68,.11,bg);
      k.box(u,.34,zf+s*.078,9.1,1.03,.093,water);
      k.oval(u+2.96,3.11,zf+s*.073,.583,.583,.033,gold,16);
      for(let j=0;j<12;j++){
        const x=u-3.9+.68*j,h=.2+(j*7%9)*.085;
        k.box(x,1.36,zf+s*.128,.56,h,.07,ivory);
        k.panel([[x-.35,h+1.36,zf+s*.165],[x+.35,h+1.36,zf+s*.165],[x+.1,h+1.61,zf+s*.165],[x-.1,h+1.61,zf+s*.165]],brick);
        k.box(x,1.47,zf+s*.19,.154,.128,.028,teak);
        k.box(x,.45+(j*3%5)*.16,zf+s*.19,.46,.033,.027,light);
      }
      k.sign(u,2.86,zf+s*.16,4.29,1,name,bg,ivory,s>0?0:PI,sub);
      for(const dir of [-1,1]){
        for(let j=0;j<8;j++)k.box(u+dir*5.05,0,z-s*(.075+j*.31),.081,4.35,.16,j%2?teak:ivory);
        k.box(u+dir*4.64,.16,zf,.073,4.09,.12,light);
      }
      k.box(u,4.32,z-s*1.22,10.32,.26,3.4,steel);
      k.box(u,4.18,zf,10.4,.12,.18,light);
    }
    for(let u=a+12,i=0;u<e-7;u+=21,i++){
      // 旅客厅沿机坪和城市两头留出通高过道。
      if(!left||Math.abs(u-5.5)>11){
        shop(u,p+1.4,0,['高崎咖啡','南洋小厨','闽南茶坊','印象厦门'][i%4],['tea','scm','tea','gift'][i%4],1,k);
      }
      for(const z of [253,321]){
        k.tube(u,0,z,.52,15.5,ivory,12);k.tube(u,0,z,.56,1.22,steel,12);blk(u,z,1,1,0,16);
        for(const s of [-1,1])k.beam(u,9,z,u+s*7,15.4,z,.32,ivory);
      }
      for(const z of [264,308]){
        if(Math.abs(u-cx)<14)continue;
        for(const s of [-1,1])for(let j=0;j<3;j++)
          row(k,u+4*s,z+2.5*j-2.5,z===264?0:PI,[shade,'#ae6240',sea][j],8);
        tree(u,z,0,1.63,k);person(u+3.5,z,0,z===264?0:PI,true);
        rest(u-4,z+(z===264?4.2:-4.2));
      }
      if(Math.abs(u-cx)>22){
        for(const s of [-1,1]){
          const z=286+9*s;
          shop(u,z,0,s===1?'厦门茶点':'闽南食集',s===1?'tea':'scm',-s,k);
          travel(u,z,s,i+(s>0?2:0));
          for(const v of [u-7.77,u+7.77]){
            k.tube(v,.01,z,.15,.77,steel,8);k.tube(v,.78,z,1,.1,teak,12);
            const prepare=k.setting(()=>k.latte(v,.88,z));blk(v,z,2.09,2.09);
            for(const j of [-1,1]){
              k.tube(v,0,z+j*1.29,.39,.48,shade,8);
              diningSeat(v,z+j*1.29,0,j>0?Math.PI:0,.48,.898,.65,j,prepare)
            }
          }
        }
      }
      if(i%2===0){
        b(u,0,326,7.4,1,1.68,shade);b(u,1,326,7.55,.12,1.77,ivory);blk(u,326,7.4,1.65);
        for(const s of [-1,1]){
          b(u+s*1.66,1.12,326,1,.62,.17,ink);person(u+s*1.66,324.4);
          t(u+s*3.32,1.1,326,.065,2.17,grey,7);
        }
        plaque(u,3.1,326,7.7,1.03,left?'中转问询  ·  航班指引':'交通问询   ·   接机','INFORMATION',0,shade);
        service(left?'depart':'ground',u,328,0,left?'查询环岛航班':'接机与换乘指引','旅客服务中心',3.9);
      }else{tree(u,326,0,1.86,k);k.bench(u+4,0,326,4);blk(u+4,326,4,.68);}
    }
    // 浪形吊顶下分别悬挂客机和白鹭，分辨东西两厅。
    if(left){
      const y=8.02,z=286;
      k.beam(cx-5.9,y,z,cx+5.2,y,z,.768,ivory,18);
      k.oval(cx-5.86,y,z,1.32,.757,.757,ivory,12);
      k.oval(cx+5.25,y,z,1.41,.74,.74,ivory,12);
      for(const s of [-1,1]){
        k.panel([[cx-2.11,y,z],[cx+2.55,y+.4,z+s*6.28],[cx+3.44,y+.4,z+s*6.28],[cx+1.04,y,z]],mist);
        k.panel([[cx+3.3,y,z],[cx+5.5,y+.28,z+s*2.81],[cx+6.31,y+.28,z+s*2.81],[cx+5.9,y,z]],sea);
        k.beam(cx-2.01,y-.46,z+s*2.42,cx-.16,y-.46,z+s*2.42,.56,blue,12);
        k.oval(cx-2.012,y-.46,z+s*2.42,.066,.458,.458,ink,12);
        k.oval(cx-.16,y-.46,z+s*2.42,.066,.458,.458,ink,12);
        for(let j=0;j<18;j++)k.box(cx-5.35+j*.58,y+.09,z+s*.75,.29,.19,.039,ink);
        k.box(cx,y-.29,z+s*.723,10.86,.126,.04,sea);
        k.tube(cx+s*4.2,y,z,.029,16-y,grey,5);
      }
      k.panel([[cx+2.3,y,z],[cx+5.1,y+2.66,z],[cx+6.07,y+2.66,z],[cx+5.92,y,z]],blue);
    }else{
      for(let i=0;i<9;i++){
        const x=cx-9+i*2.25,y=6.66+Math.sin(i*.61),z=284+Math.cos(i*1.41)*4;
        k.oval(x,y,z,.18,.18,.55,ivory,7);
        k.tube(x,y,z,.02,16-y,grey,5);
        for(const s of [-1,1]){
          k.panel([[x,y,z-.4],[x+s*.91,y+.61,z-.42],[x+s*1.88,y+.17,z+.51],[x+s*.71,y+.37,z+.26]],ivory);
          k.beam(x,y,z+.38,x,y+.08,z+.8,.063,gold,5);
        }
      }
    }
    // 大厅中央的三道悬吊波浪环与花园，朝外弧形座椅。
    for(let j=0;j<3;j++){
      const radius=8+j*2.5;
      function ring(i){
        const u=i*PI/24;
        return [cx+radius*Math.cos(u),7+j*2+1.53*Math.sin(3*u+j*.72),286+radius*Math.sin(u)];
      }
      for(let i=0;i<48;i++){
        const [x,y,z]=ring(i),[X,Y,Z]=ring(i+1);
        k.panel([[x,y,z],[X,Y,Z],[X,Y+.67,Z],[x,y+.67,z]],j===1?shade:teak);
        k.beam(x,y,z,X,Y,Z,.139,light,6);
        if(!(i%6))k.tube(x,y+.67,z,.037,15.32-y,grey,5);
      }
    }
    k.tube(cx,.012,286,8.6,.016,grey,48);k.tube(cx,.028,286,8.25,.017,shade,48);
    k.tube(cx,.05,286,5.2,.5,teak,36);k.tube(cx,.55,286,5.22,.13,ivory,36);
    blk(cx,286,10.36,10.36);tree(cx,286,.68,2.13,k);
    for(let i=0;i<12;i++){
      const a=i*PI/6,x=Math.cos(a),z=Math.sin(a);
      tree(cx+3.4*x,286+3.4*z,.68,1.01+(i%3)*.3,k);
      row(k,cx+6.5*x,286+6.5*z,PI/2-a,i%2?teak:shade,4);
    }
    plaque(cx,3.37,278,9,1.16,left?'↑ 北指廊   /   61 – 72':'海丝食集   /   休息区','XIAMEN   ·   GAOQI',0,ink,gold);
    k.sign(cx,3.38,277.91,8.95,1.14,'↑  主楼  ·  出发 / 到达',ink,gold,PI,'MAIN HALL  ·  DEPARTURES / ARRIVALS');
    for(const s of [-1,1]){
      t(cx+s*4,0,278,.082,3.4,steel,6);blk(cx+s*4,278,.16,.16);
    }
  }
}
