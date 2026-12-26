import {classicHarbour,harbourWall} from './harbour_lights.js?v=1012';
// 夜色单独混合。白天的分色依赖太阳直射，夜里改用窗户遮罩、檐线和原路灯图。
// 原有天空仍负责雾、雨、闪电和流星，晴朗时才绘制月光云层。
export const moonSky = `
    float clearNight=uInk.w*(1.-smoothstep(.14,.72,max(uGrey,uCover)));
    if(clearNight>.001){
      float angle=atan(d.x,d.z);
      float uu=.312-angle*.63662+.052*sin(2.*angle)+uPaintTime*.00166;
      vec3 tile=texture2D(tPaintSky,vec2(uu,clamp(h*1.75+.027,0.,1.))).rgb;
      float cloud=smoothstep(.047,.8,tile.r)*(1.-smoothstep(.38,.55,h));
      float rim=smoothstep(.76,.994,tile.r);
      vec3 base=mix(vec3(.008,.052,.214),vec3(.0005,.006,.039),smoothstep(-.05,.39,h));
      base=mix(base,vec3(.002,.006,.054),smoothstep(.38,.92,h));
      vec3 lit=skyNight(d,base);
      vec3 banks=mix(vec3(.018,.089,.294),vec3(.155,.288,.68),smoothstep(.05,.83,tile.r));
      banks+=vec3(.46,.367,.277)*rim;
      lit=mix(lit,banks,cloud*.88);
      lit=mix(uFogC,lit,smoothstep(-.027,.01,h));
      c=mix(c,lit,clearNight);
    }
`;

const moon=`
  vec3 N=normalize((vec4(normal,0.)*viewMatrix).xyz);
  vec3 V=normalize((vec4(vViewPosition,0.)*viewMatrix).xyz);
  float edge=pow(1.-clamp(abs(dot(N,V)),0.,1.),3.);
  float key=smoothstep(-.35,.56,dot(N,vec3(.83,.43,-.33)));
  vec3 stone=diffuseColor.rgb*mix(vec3(.071,.098,.247),vec3(.207,.196,.326),key);
  vec3 ink=mix(outgoingLight,stone+totalEmissiveRadiance,.71);
`;
const windowGlass=`
  vec3 r=reflect(-V,N);
  vec3 blue=mix(vec3(.005,.022,.087),vec3(.013,.064,.177),smoothstep(-.48,.64,r.y));
  blue+=vec3(.065,.141,.34)*edge;
  blue+=vec3(.077,.13,.197)*smoothstep(.82,1.,dot(r,vec3(-.292,.530,-.796)));
`;
const glass=moon+windowGlass+`
  ink=mix(outgoingLight,blue+totalEmissiveRadiance,.65);
`;
const night={
  wall:moon+windowGlass+`
    vec2 p=vUv2*CELLS, uv=fract(p);
    float fade=1.-smoothstep(.095,.56,fwidth(p.y));
    float h=hi(floor(p),SD+500.);
    float row=hi(vec2(floor(p.y),7.),SD);
    float height=vWY-vBH.x;
    float top=clamp(height/max(2.,vBH.y),0.,1.);
    float entry=1.-smoothstep(1.,10.,height);
    vec3 light=mix(vec3(2.30,1.008,.305),vec3(.346,.785,1.52),step(.751,fract(h*3.63)));
    float on=step(h,.28+.425*row);
    float curtain=mix(.57,1.,smoothstep(.25,.32,uv.x+fract(h*4.5)*.32));
    float mullion=1.-smoothstep(.013,.032,abs(uv.x-.5));
    float lamps=mix(.45,1.,fract(h*18.));
    light*=mix(.76,(.76+.41*uv.y)*curtain*(1.-mullion*.75),fade)*lamps;
    vec3 pane=blue*(.49+.51*row)+light*on;
    float line=1.-smoothstep(.018,.06+fwidth(uv.y)*.2,abs(uv.y-.046));
    // 檐口只在当前楼的墙面像素上出现，地块隐藏时不会留下独立的轮廓。
    float corner=vBH.y-height;
    float spread=clamp(fwidth(height),.08,2.);
    float cap=(1.-smoothstep(.12,.26+spread,abs(corner-.53)))*min(1.,.64/spread)*step(44.,vBH.y);
    float trim=line*fade*step(.67,row);
    ink=stone*(.87+.35*top)+vec3(.189,.081,.027)*entry;
    ink+=vec3(1.,.482,.118)*(.31*trim+cap*.89)*gM.r;
    ink+=vec3(.097,.043,.019)*on*(.37+.63*fade);
    ink=mix(ink,pane,gM.g);
    ink+=totalEmissiveRadiance*mix(.68,.13,gM.g);
  `,
  tower:moon+windowGlass+`
    float t=vTW.y/3.3;
    float line=1.-smoothstep(.024,.061+fwidth(t)*.44,abs(fract(t)-.5));
    float u=dot(vTW.xz,vec2(.7071,.7071))*.29;
    float hash=fract(sin(dot(floor(vec2(u,t)),vec2(43.21,19.77)))*3511.);
    vec3 band=mix(vec3(.148,.594,1.24),vec3(1.,.536,.212),step(.88,hash));
    float peak=smoothstep(214.,285.,vTW.y);
    float curtain=abs(fract(u)-.5);
    float lit=step(.887,hash)*smoothstep(.01,.12,curtain);
    float seam=1.-smoothstep(.015,.035+fwidth(u)*.38,curtain);
    ink=blue*.18+band*(.073*line+.059*peak+.032*seam)+vec3(1.67,.814,.25)*lit;
    float tip=smoothstep(.65,.95,edge);
    ink+=vec3(.11,1.42,1.75)*tip;
    ink+=vec3(.002,.024,.076)*key;
    // 原有媒体立面、灯光秀仍从模型材质输出。
    ink+=outgoingLight*mix(.53,1.,uLedOn)+totalEmissiveRadiance*.12;
  `,
  glass, casement:glass, arcade:moon, stone:moon,
  terrace:moon+`
    // 和白天使用同一栋建筑的瓦面选择值；月光下仍能分辨红瓦和浅色露台。
    vec2 p=vMapUv*vec2(21.92,24.64);
    vec2 mask=1.-smoothstep(vec2(.14),vec2(.78),fwidth(p));
    float channel=(.21-.47*abs(fract(p.x)-.3))*mask.x;
    float lap=(1.-smoothstep(.055,.156,fract(p.y)))*mask.y;
    vec3 red=mix(vec3(.227,.046,.074),vec3(.345,.07,.057),vTerra);
    ink=mix(ink*vec3(1.22,1.13,1.16),red*(1.+channel-.18*lap),step(.571,vTerra));
  `,
  roof:moon+`
    ink+=vec3(.169,.034,.015)*smoothstep(.04,.28,diffuseColor.r-diffuseColor.b);
  `,
  block:moon+windowGlass+`
    float windows=1.-smoothstep(.014,.055,abs(vLit-.33333));
    ink=mix(ink,blue+totalEmissiveRadiance,windows*.79);
  `,
  shop:moon+`
    ink=diffuseColor.rgb*vec3(2.74,1.79,.96)+vec3(.091,.052,.014);
  `,
  canopy:moon+`
    // 三个方向混合取样，避免沿视线平行的叶片被拉成直条。
    vec3 nightStamp=leafColor();
    float a=smoothstep(.206,.717,nightStamp.r);
    float leaf=smoothstep(.0,.034,diffuseColor.g-diffuseColor.r);
    float warm=smoothstep(.15,.84,-N.y*.65+N.z*.18+a*.45);
    vec3 jade=mix(vec3(.003,.016,.039),vec3(.009,.077,.084),key);
    jade=mix(jade,vec3(.285,.214,.022),warm*.39);
    jade*=.27+.97*a;
    jade+=vec3(.94,.625,.068)*smoothstep(.78,.98,a)*warm;
    #ifdef ISLAND_BLOSSOMS
      jade=inBloom(jade,nightStamp,.31*key+.44*warm,1.);
    #endif
    ink=mix(outgoingLight,jade,leaf);
  `,
  pavement:moon+`
    ink=outgoingLight*1.22+diffuseColor.rgb*vec3(.074,.092,.216);
  `,
  water:`
    vec3 ray=normalize(vW-cameraPosition);
    vec2 q=vW.xz;
    float wave=wSmp(q,106.,vec2(.0055,.0022),.29).z;
    wave=.62*wave+.38*wSmp(q,57.,vec2(-.0027,.0037),1.05).z;
    vec2 cell=mat2(.77,.638,-.638,.77)*q/vec2(21.,7.4);
    cell.y+=.061*cell.x+1.43*sin(cell.x*.2);
    cell.x+=wHs(vec2(87.,floor(cell.y)))*33.;
    float noise=wHs(floor(cell));
    float az=atan(ray.x,ray.z)*34.+(noise-.5)*.78;
    float lamp=wHs(vec2(floor(az),9.));
    float glint=abs(fract(cell.y)-.5+(noise-.5)*.62);
    float shine=(1.-smoothstep(.014,.15,glint))*(1.-smoothstep(.06,.49,abs(fract(cell.x)-.5)));
    shine*=smoothstep(.47,.79,lamp)*smoothstep(.45,.93,noise)*(.75+.23*sin(noise*150.+uTime*1.55));
    // 屏内反射接管近岸。远处灯带由短波打散，掠视时不出现整齐的方形光砖。
    float reach=distance(vW,cameraPosition);
    float crest=wSmp(q,5.1,vec2(.014,.031),1.04).z;
    shine*=smoothstep(80.,240.,reach)*(1.-smoothstep(775.,1820.,reach))*(.045+.36*smoothstep(.46,.68,crest));
    vec3 ink=mix(vec3(.001,.008,.051),vec3(.003,.022,.118),wave);
    ink+=mix(vec3(.34,.734,1.7),vec3(2.,.797,.188),step(.88,lamp))*shine;
    ink=mix(outgoingLight,ink+outgoingLight*.32,(1.-wLand)*(1.-wFoam)*.81);
  `
};
if(!classicHarbour){
  night.wall=moon+windowGlass+harbourWall;
  // 近海塔楼靠顶部偏紫，低层更接近海水的靛青，保留独立灯光秀。
  night.tower+=`
    float veil=smoothstep(40.,275.,vTW.y);
    vec3 skyTint=mix(vec3(.012,.082,.096),vec3(.141,.031,.274),veil);
    ink+=skyTint*(.23+line*.55+edge*.37)*(1.-uLedOn);
  `;
  // 仅处理已合成的水纹和岸灯，水面反射随波分段，保持蓝调暗部。
  night.water+=`
    vec3 glintTint=mix(vec3(.134,.938,.868),vec3(.895,.346,.697),step(.727,lamp));
    ink+=glintTint*shine*(1.-wLand)*(1.-wFoam)*.36;
  `;
}
export function afterDark(kind) {
  if(!night[kind]) return '';
  return `
    if(uInk.w>.001){
      ${night[kind]}
      outgoingLight=mix(outgoingLight,max(ink,vec3(0.)),uInk.w);
    }
  `;
}
