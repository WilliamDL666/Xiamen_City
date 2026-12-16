// 兴建海上明珠外景使用现有气象台街坊，中心取高德地标经纬度换算至城内坐标。
// https://www.amap.com/place/B0FFFFXYTM · https://fj.people.com.cn/n2/2022/0214/c181466-35133309.html
export const pearl=[-1015.4,-4614.1,0];
export const podiumY=111.96;
export const glassY=182.4;
export const topY=195;
export const orbR=7.35;
// 纵剖面按实拍中裙楼、束腰、观景带、球顶的比例取样。塔高按游戏地面至海拔 195 米。
export function radiusAt(t){
  return 7.19+10.01*((t-.29)/.71)**2+1.06*(1-t)**7;
}
// 只替换地块内的两个默认模型和气象台楼体，不影响南边带地名的小楼。
const replaced=new Map([['-1023.8,-4640.3',''],['-1012.2,-4621.4',''],['-1057.1,-4598.3','厦门气象台']]);
export function clearPearl(d,i,j){
  if((i!==-4&&i!==-5)||(j!==-19&&j!==-18))return;
  d.b=d.b.filter(b=>replaced.get(b.p[0].join(','))!==(b.n||''));
  if(d.t)d.t=d.t.filter(([x,z,type])=>{
    const u=x-pearl[0],v=z-pearl[1];
    return type!==0||!(u>=-47&&u<14.9&&v>-38&&v<32||u>=-35&&u<11&&v>=32&&v<44);
  });
}
