// 只注入地编 scenery.js 的 skyDome.setNight 接口；不创建天空球，星/月/流星在云层之前绘制。
export const NIGHT_GLSL=`
uniform vec3 uMeteorHead,uMeteorTail;
uniform float uMeteorStrength;
float nightHash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
vec3 skyNight(vec3 d,vec3 c){
 float nk=smoothstep(.55,1.,uNightK)*smoothstep(.025,.14,d.y)*(1.-smoothstep(.4,.88,uCover));   // 地编 天气：阴天、雨天云把星星、月亮、流星盖住（uCover 在 scenery.js 天空着色器里）
 if(nk<=.001)return c;
 vec2 uv=vec2(atan(d.z,d.x)/6.2831853+.5,asin(clamp(d.y,-1.,1.))/3.1415927+.5);
 vec2 grid=vec2(310.,150.),cell=floor(uv*grid);
 float seed=nightHash(cell),sel=step(.983,seed),bright=nightHash(cell+91.5);
 vec2 starAt=vec2(nightHash(cell+13.7),nightHash(cell+51.3))*.6+.2;
 vec2 q=fract(uv*grid)-starAt;q.x*=max(.22,sqrt(max(0.,1.-d.y*d.y)));
 float size=mix(.045,.13,pow(bright,3.));
 float twinkle=.88+.12*sin(uT*(.65+seed*.8)+seed*80.);
 float star=exp(-dot(q,q)/(size*size))*sel*twinkle*(.25+.75*bright*bright);
 c+=mix(vec3(.55,.7,.92),vec3(1.,.93,.76),seed)*star*nk;
 vec3 md=normalize(vec3(-.29,.53,-.8)),mx=normalize(cross(vec3(0.,1.,0.),md)),my=cross(md,mx);
 float moonR=.0275,angle=length(d-md),disk=1.-smoothstep(moonR-.0006,moonR+.0006,angle);
 vec2 mp=vec2(dot(d,mx),dot(d,my))/moonR;
 float crater=exp(-dot(mp-vec2(-.3,.15),mp-vec2(-.3,.15))*42.)+exp(-dot(mp-vec2(.3,-.3),mp-vec2(.3,-.3))*65.)+exp(-dot(mp-vec2(.12,.42),mp-vec2(.12,.42))*80.);
 c+=vec3(.19,.24,.4)*exp(-angle*angle/.004)*nk;
 c=mix(c,vec3(.93,.94,.83)*(1.-.17*min(1.,crater)),disk*nk);
 vec3 delta=uMeteorHead-uMeteorTail;
 float t=clamp(dot(d-uMeteorTail,delta)/max(dot(delta,delta),.000001),0.,1.);
 float dist=length(d-mix(uMeteorTail,uMeteorHead,t));
 c+=vec3(.88,.94,1.)*exp(-dist*dist/.0000025)*pow(t,2.)*uMeteorStrength*nk*1.6;
 return c;
}`;
