// 沿用楼块坐标和实际灯位。建块时只选一次主色，避免在片元里反复计算到各区距离。
// 相邻片区用楼高、年代、层数叠加变化，同一栋楼从空中到街面保持同一基调。
export const classicHarbour=new URLSearchParams(location.search).has('oldharbour');

export function neighbourhood(x,z) {
  if(classicHarbour)return 0;
  if(x<-1640 && z>-1000)return 2;                                 // 鼓浪屿
  if(x>-2470&&x<-910&&z>-2450&&z<-830)return 1;                    // 鹭江老城
  if(x>-180&&x<862&&z>85&&z<890 || (x-284)**2+(z+1980)**2<52000)return 3;
  if((x-3130)**2+(z+6580)**2<555**2 || (x-1600)**2+(z+3550)**2<438**2)return 4;
  if(((x-370)/2110)**2+((z+4330)/1030)**2<1)return 5;              // 筼筜湖
  if(x>-1040&&x<-165&&z>-475&&z<920)return 7;                      // 双子塔、沙坡尾
  if(z>1010||x>8130&&z>-8650||x>5870&&z<-8980)return 6;            // 环岛路、五缘湾
  return 0;
}

// 只在游戏深夜逐渐降低开灯率，手动切夜景仍有正常的晚间灯光。
export const quietHours={get value(){
  const hour=((window.__v2?.ride?.G?.min??1200)%1440)/60;
  return hour<6?1:Math.max(0,Math.min(1,(hour-21.4)/2.35));
}};

// 光色写入现有街灯图，不增加贴图和渲染通道。
const road=['255,211,155','255,176,88','255,203,142','255,223,166','243,206,224','208,222,238','215,232,220','233,208,247'];
export function roadLight(x,z) {
  return classicHarbour?'255,205,140':road[neighbourhood(x,z)];
}

// 日期切换按楼、层渐变。远处亮窗取面平均，消除相机移动时亮点闪跳。
export const harbourWall=`
    vec2 p=vUv2*CELLS, uv=fract(p);
    vec2 foot=fwidth(p);
    float fade=1.-smoothstep(.093,.49,max(foot.x,foot.y));
    float resolve=1.-smoothstep(.45,1.89,max(foot.x,foot.y));
    float h=hi(floor(p),SD+500.);
    float row=hi(vec2(floor(p.y),7.),SD);
    float height=vWY-vBH.x;
    float top=clamp(height/max(2.,vBH.y),0.,1.);
    float stem=1.-smoothstep(1.,12.,height);
    float high=smoothstep(24.,75.,vBH.y);
    float office=step(.57,uGM[vLay]);
    float shop=step(.8,uLitP[vLay]);
    float seed=fract(vTint.a*33.897);
    float family=fract(vTint.a*98.21);
    float cold=mix(.15+.32*family,.79,office);
    float activity=.20+.34*seed;
    vec3 crown=mix(vec3(1.12,.513,.183),vec3(.619,.813,1.02),step(.74,family));
    vec3 plaster=vec3(.88,.966,1.);
    if(vArea==1){
      crown=vec3(1.38,.403,.08);plaster=vec3(1.62,1.074,.835);cold*=.45;
    }else if(vArea==2){
      crown=vec3(1.26,.691,.251);plaster=vec3(1.51,1.131,.822);cold*=.38;activity*=.79;
    }else if(vArea==3){
      crown=vec3(1.27,.719,.287);plaster=vec3(1.67,1.369,1.027);activity+=.081;
    }else if(vArea==4){
      crown=mix(vec3(1.21,.235,.347),vec3(.149,.89,1.03),step(.52,family));
      plaster=vec3(1.39,1.053,1.375);cold+=.13;activity+=.07;
    }else if(vArea==5){
      crown=mix(vec3(.15,.799,1.23),vec3(1.17,.68,.292),step(.47,family));
      plaster=vec3(.855,1.045,1.042);cold+=.08;
    }else if(vArea==6){
      crown=mix(vec3(.163,.821,.779),vec3(.9,.94,1.21),step(.48,family));
      plaster=vec3(.91,1.214,1.);cold+=.067;
    }else if(vArea==7){
      crown=mix(vec3(.344,.215,1.39),vec3(.084,.719,1.38),step(.52,seed));
      plaster=vec3(1.055,.891,1.23);
    }
    // 办公楼整层联动，住宅以相邻户和室内帘缝为单位变化，底商更晚打烊。
    activity=mix(activity,.84,shop);
    float baseChance=activity*(1.-(.58+.19*office)*uQuietHours);
    float probability=baseChance+(.225+.48*office)*(row-.5);
    float lit=1.-smoothstep(probability-.021,probability+.021,h);
    float coldRoom=smoothstep(.97,1.03,cold+fract(h*3.97));
    vec3 honey=mix(vec3(1.56,.496,.183),vec3(1.84,1.047,.419),family);
    vec3 pearl=mix(vec3(.245,.646,1.245),vec3(.81,1.055,1.102),seed);
    vec3 light=mix(honey,pearl,coldRoom);
    float curtain=mix(.54,1.,smoothstep(.21,.35,uv.x+fract(h*4.5)*.32));
    float mullion=1.-smoothstep(.013,.032,abs(uv.x-.5));
    float lamps=mix(.34,1.,fract(h*19.3));
    vec3 occupied=light*lit*lamps*mix(.81,(.71+.49*uv.y)*curtain*(1.-mullion*.76),fade);
    occupied=mix(mix(honey,pearl,cold)*(.518*baseChance),occupied,resolve);
    vec3 panorama=blue*(.29+.31*mix(.42,row,resolve))+crown*(.009+.046*edge);
    // 楼冠只落在本栋实墙上。高度边缘抗锯齿，天际线不再漂着独立线框。
    float spread=clamp(fwidth(height),.086,2.4);
    float brim=abs(vBH.y-height-.56);
    float cap=(1.-smoothstep(.16,.31+spread,brim))*min(1.,.79/spread);
    float trim=(1.-smoothstep(.014,.064,abs(uv.y-.043)))*fade;
    float rim=cap*mix(.112,.88,high)*(.44+.56*family);
    float ribs=smoothstep(.927,.988,fract(p.x*.168))*(1.-smoothstep(.21,1.1,foot.x));
    float colonnade=ribs*office*high*step(.53,family)*(.135+.31*top);
    ink=stone*plaster*(.64+.23*seed+.22*top)+crown*(.142*stem+.07*trim*row+rim+colonnade);
    ink=mix(ink,panorama+occupied,gM.g);
    ink+=crown*(.024+.043*stem)*mix(baseChance,lit,resolve)*(1.-gM.g);
    // 商业底层用双色檐灯，公寓按户分配蜜色灯火，写字楼保持冷白格栅。
    vec3 marquee=mix(vec3(.11,.81,1.13),vec3(1.19,.18,.419),step(.54,family));
    float band=1.-smoothstep(.05,.22+spread,abs(height-4.06));
    ink+=shop*marquee*(.052*stem+band*.41);
    ink*=mix(vec3(1.),vec3(1.185,.957,.785),(1.-shop)*(1.-office)*gM.g);
    ink+=totalEmissiveRadiance*(.047*resolve+.41*stem*(1.-gM.g));
`;
