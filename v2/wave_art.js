import {wavePic} from './ui_icons.js?v=1012';
export {appIcon,wavePic} from './ui_icons.js?v=1012';
// 以地名索引，导览目录排序、搜索和新增景点都不会串图。
const cards={
 '风浪冒险乐园':'s3',
 '日光岩':'s2',
 '厦门市体育中心':'a0',
 '厦门文化艺术中心':'a1',
 '椰风寨':'a2',
 '厦大 · 图书馆':'a3',
 '厦大 · 南光餐厅':'a4',
 '厦大 · 芙蓉二宿舍':'a5',
 '厦大 · 嘉庚三教室':'a6',
 '植物园 · 万石湖':'a7',
 '植物园 · 雨林世界':'a8',
 '植物园 · 多肉植物区':'a9',
 '上李水库 · 湖畔':'a10',
 '山海步道 · 山海望台':'a11',
 '东坪山社 · 茶亭':'a12',
 '莲花公园 · 荷塘小径':'a13',
 '八市 · 第八市场':'a14',
 '开禾路口 · 开元路':'a15',
 '中山公园 · 晓春楼':'b0',
 '白鹭洲 · 鸽子广场':'b1',
 '狐尾山 · 海上明珠塔':'b2',
 '筼筜路 · 西堤咖啡街':'b3',
 '湖里公园 · 游船码头':'b4',
 '兴隆路 · 厦门经济特区纪念馆':'b5',
 '沙坡尾 · 避风坞东岸':'b6',
 '环岛东路 · 会展海滩':'b7',
 '环岛路 · 观音山海滨休闲区':'b8',
 '环岛路 · 黄厝海滨':'b9',
 '沙坡尾 · 艺术西区':'b10',
 '铁路文化公园':'b11',
 '鼓浪屿 · 琴声花园':'b12',
 '白鹭洲 · 水舞花廊':'b13',
 '筼筜湖 · 观鹭平台':'b14',
 '海湾公园 · 落日剧场':'b15',
 '山海步道 · 云海线 · 东渡邮轮广场':'c0',
 '山海步道 · 云海线 · 狐尾山':'c1',
 '山海步道 · 云海线 · 和美桥':'c2',
 '山海步道 · 云海线 · 仙岳山':'c3',
 '山海步道 · 云海线 · 园山':'c4',
 '山海步道 · 云海线 · 薛岭山':'c5',
 '山海步道 · 云海线 · 虎头山':'c6',
 '山海步道 · 云海线 · 金山':'c7',
 '山海步道 · 林海线 · 五缘湾南入口':'c8',
 '山海步道 · 两线 · 金山交会口':'c9',
 '山海步道 · 两线 · 湖边水库':'c10',
 '山海步道 · 云海线 · 虎仔山':'c11',
 '山海步道 · 云海线 · 观音山梦幻沙滩':'c12',
 '山海步道 · 林海线 · 忠仑公园':'c13',
 '山海步道 · 林海线 · 东坪山':'c14',
 '山海步道 · 林海线 · 东山水库':'c15',
 '山海步道 · 林海线 · 上李水库':'c16',
 '山海步道 · 林海线 · 万石苍海 · 望湖塔':'c17',
 '山海步道 · 林海线 · 盼归塔':'c18',
 '山海步道 · 林海线 · 天泉步道广场':'c19',
 '中山公园 · 公园野餐':'e0',
 '中山公园 · 锦鲤喂鱼':'e1',
 '白鹭洲公园 · 湖畔放风筝':'e2',
 '中山路 · 街头演唱':'e3',
 '沙坡尾 · 渔港写生':'e4',
 '椰风寨 · 沙滩排球':'e5',
 '万象城 · 花束小摊':'e6',
 '帝景苑 · 小区花圃':'e7',
};
// 目的地与导览有时使用不同版本的地址键，统一到同一张封面。
const scenes={
 venue999_lujianghotel:'r0',venue999_kempinski:'r1',venue999_westin:'r2',wy_campus:'r3',
 zs_hospital:'r4',venue999_first_hospital:'r5',venue999_tcm_hospital:'r6',venue999_panji:'r7',
 venue999_sheraton:'r8',venue999_island_net:'r9',venue998_hai_office:'r10',venue999_conrad:'r11',
 gaoqi_T3:'r12',gaoqi_T4:'r13',wy_wetland:'r14',wy_lake:'r15',wy_yacht:'s0',ft_parks:'s1',
 metro_jm:'t7',cruise_gly:'t6'
};
export function spotPic(key){
 const pic=scenes[key]||scenes[key.replace(/^venue998_/,'venue999_')];
 return pic?wavePic(pic):'../assets/ui/spot/'+key+'.jpg'
}
const trips={rail:'e8',race:'f4',life:'f5',home:'f6',park:'f7',show:'f8',reef:'f9',pet:'f10'};
const pages={sport:'e10',clock:'e11',bus:'e13',links:'e15',wallet:'e14',bag:'f11',decor:'f12',
 news:'f13',biz:'f15',photos:'e12',parcel:'e9',job:'s14',task:'s13',stamp:'s15',homes:'f6',metro:'e8',
 food:'t14',trade:'t13',eshop:'t12',play:'f14',achv:'t15',settings:'t4',lenses:'t0'};
export function appHeader(key){return pages[key]?wavePic(pages[key]):null}
export function siteArt(a){
 if(a.art)return spotPic(a.art);
 const name=a.trip?trips[a.trip]:['f0','f1','f2'][a.kind];
 return name?wavePic(name):null
}
export function guideArt(o){
 if(o.station)return stationCard(o.station);
 return cards[o.n]?wavePic(cards[o.n]):null
}
// 三张线路插画共用底图，透明站名牌按运行时双语站名和换乘关系单独缓存。
const colors=['#0c4365','#dc5129','#068664','#1e8cdd'];
const cache=new Map();
function stationCard(st){
 if(cache.has(st.id))return cache.get(st.id);
 const cv=document.createElement('canvas');cv.width=600;cv.height=304;
 const g=cv.getContext('2d'),C=colors[st.no]||colors[0];
 const lines=st.connections?.length?st.connections:[st.no];
 const label=st.name.replace(/站$/,'');
 const txt=(s,x,y,f,c,w)=>{g.font='bold '+f+'px "Microsoft YaHei",sans-serif';g.fillStyle=c;g.fillText(s,x,y,w)};
 const x=48+lines.length*58;
 const width=Math.min(550,x+Math.max(155,label.length*40,st.en.length*11)+4);
 g.shadowColor='#11355266';g.shadowBlur=10;g.shadowOffsetY=4;
 g.beginPath();g.roundRect(22,192,width,94,24);g.fillStyle='#fffcf4';g.fill();
 g.shadowColor='transparent';g.lineWidth=4;g.strokeStyle='#fff';g.stroke();
 lines.forEach((line,j)=>{
   const cx=66+58*j;
   g.beginPath();g.arc(cx,239,25,0,Math.PI*2);g.fillStyle=colors[line]||C;g.fill();
   g.textAlign='center';txt(line,cx,250,31,'white',44)
 });
 g.textAlign='left';txt(label,x,236,38,'#143354',width-x);txt(st.en,x,267,19,C,width-x);
 const url=cv.toDataURL('image/webp',.96)+'#line'+st.no;
 cache.set(st.id,url);return url
}
