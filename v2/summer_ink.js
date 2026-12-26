// 世界方向生成高空航迹。摄像机转身时细线仍停留在天空里的同一位置。
export const summerTrails=`
 if(uSummerStyle>.5&&h>.018){
   float th=dot(d.xz,vec2(.756,.655));
   float stripe=h-.17-.097*th;
   float spread=.0013+.00171*(th+1.);
   float fade=smoothstep(-.94,.45,th)*(1.-smoothstep(.49,.531,th));
   float path=1.-smoothstep(spread,spread+.003,abs(stripe));
   path+=.57*(1.-smoothstep(.0009,.0031,abs(stripe+.0049)));
   float facing=smoothstep(-.2,.43,d.x*.655-d.z*.756);
   psky=mix(psky,vec3(2.31,2.21,2.16),.36*path*fade*facing);
 }
`;