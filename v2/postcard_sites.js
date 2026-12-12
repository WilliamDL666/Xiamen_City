// 坐标取现有world.json、guide.js、fountain.js和机场运行时数据；不改地图或地标模型。
export function postcardSites(ctx) {
  const g=ctx.ground||(()=>2);
  const rows=[
    ['riguangyan','日光岩',-2812,-180,35,40,420,'rgy','到鼓浪屿南侧，抬头对准日光岩'],
    ['gangqin','钢琴码头',-2178,-660,8,35,450,'gqmt','从鹭江水面或码头广场拍琴键屋顶'],
    ['twin_tower','双子塔',-639,522,145,110,1800,'smhx','从白城或演武大桥，把两座帆形塔放入画面'],
    ['yanwu','演武大桥',-350,970,8,100,950,'ywdq','面向海上白色桥身'],
    ['nanputuo','南普陀寺',165,-13,10,75,650,'nptsi','到寺前广场，对准红墙殿堂'],
    ['furong','厦大芙蓉湖',386,413,1,80,550,'frh','从环湖步道拍湖面与校园'],
    ['fountain','白鹭洲音乐喷泉',-451,-3596,8,38,400,'blzgy','从水池边拍喷泉，晚上水舞更好看'],
    ['zhongshan','中山路骑楼',-1490,-1505,12,65,450,'zsl','从步行街中间拍两侧骑楼'],
    ['shapowei','沙坡尾',-890,140,2,75,500,'spw','从避风坞外侧拍港湾与老街'],
    ['huandao','环岛路',2300,1450,3,90,650,'zzw','到珍珠湾，对准海边环岛路'],
    ['haiwan','海湾公园',-1994,-3607,3,95,650,'hwgy','到海堤边拍公园绿地'],
    ['huizhan','会展中心',8970,-2957,25,170,1400,'hzzx','从会展广场对准起伏屋顶'],
    ['airport','高崎机场',0,0,12,150,1300,'gqjc','从出发层外侧对准航站楼'],
    ['cruise','邮轮中心',-1990,-4650,10,100,800,'ylzx','从东渡航站楼广场拍贝壳屋顶'],
    ['bagua','八卦楼',-2713,-788,22,32,500,'bgl','从鼓浪屿北侧拍红色圆顶'],
    ['koxinga','郑成功雕像',-1846,-95,18,22,650,'hyy','从皓月园外或鹭江拍石像'],
    ['zengcuoan','曾厝垵',3065,1680,8,65,450,'zcy','从入口拍曾厝垵牌楼和老街'],
    ['mixc','万象城',1575,-3590,22,90,750,'wxc','从湖滨东路对准商场主立面'],
    ['lujiang','鹭江道',-2177,-1795,45,65,850,'ljd','从鼓浪屿一侧拍鹭江道沿岸建筑'],
    ['station','厦门站',2136,-3029,18,100,900,'xmz','从站前广场拍厦门站站房']
  ];
  const air=ctx.places?.airport?.terminal?.center;
  return rows.map(([id,name,x,z,h,radius,maxDistance,art,hint])=>{
    if(id==='airport'&&air){x=air.x;z=air.z;}
    if(id==='mixc'){const e=ctx.tripoLm?.find(o=>o.id==='mixc')?.lod?.position;if(e){x=e.x;z=e.z;}}
    return {id,name,x,z,y:g(x,z)+h,radius,maxDistance,art,hint,available:id!=='airport'||!!air};
  });
}
// 投影/遮挡由快门当帧提供；不能只凭where地名或玩家位置认定拍到。
export function fitsPostcard(site, frame) {
  const {distance,ndc,visible}=frame;
  return site.available!==false && Number.isFinite(distance) && distance>=Math.max(8,site.radius*.55) && distance<=site.maxDistance &&
    ndc.every(Number.isFinite) && Math.abs(ndc[0])<=.78 && Math.abs(ndc[1])<=.78 && ndc[2]>-1 && ndc[2]<1 && visible===true;
}
export const POSTCARD_REWARDS=[{n:5,money:100},{n:10,money:200},{n:20,money:500}];
