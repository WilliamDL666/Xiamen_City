import {menuPicture} from './product_cards.js?v=1012';
// 厦门单人网页游戏 · Three.js 场景上的中文 DOM 面板。桌面键盘、手机触控共用一份商品表。
// 保留游戏的奶油白、橙色、深墨线和原有静音策略。商品画使用仓库原图与按实际穿戴颜色绘制的矢量小样。
import {itemArt} from './item_art.js?v=1012';
import {shopArt} from './scene_icons.js?v=1012';
export const catalogOn=!new URLSearchParams(globalThis.location?.search).has('oldmall917');
const categories={
  hotpot:'火锅',hotpot2:'火锅',seafood:'闽菜',food:'小吃',bbq:'烤肉',tea:'茶楼',nw:'西北菜',cafe:'咖啡',burger:'快餐',
  kids:'亲子',arcade:'电玩',cinema:'影院',market:'超市',jewel:'金饰',jewelry:'珠宝',cloth:'服装',kidswear:'童装',
  sport:'运动',sport2:'运动',book:'书店',digital:'数码',beauty:'美妆',home:'家居',vase:'陶艺',noodle:'面食',cake:'甜品',toy:'玩具',flower:'花店',drink:'饮品'
};
const samples={digital:'sm_tablet',book:'sm_book_map',home:'sm_lamp',beauty:'sm_b_perfume',kidswear:'sm_kid_tee',jewelry:'sm_j_rings',sport2:'sm_s_runner',vase:'sm_mug'};
const files={cake:'芝士蛋糕',drink:'拿铁',noodle:'冷面',flower:'向日葵',toy:'毛绒熊'};
export const kindName=s=>categories[s.kind]||s.type;
export function shopSample(kind,type){
  if(Object.hasOwn(files,kind))return menuPicture('',files[kind]);
  return itemArt(samples[kind]||'')||shopArt(kind,type);
}
function swatch(w){
  const key=w.top||w.bottom||w.hat||w.shoe;
  const svg={
    tee:'<path d="M20 19 34 13Q40 24 46 13L60 19 72 35 60 43 55 36 56 67Q40 70 24 67L25 36 20 43 8 35Z"/><path d="M33 15Q40 30 47 15M27 63H53M45 34H52V41L48 43 45 41Z" fill="none"/>',
    shirt:'<path d="M23 17 33 12H47L57 17 69 61 57 65 53 39 55 67Q40 71 25 67L27 39 23 65 11 61Z"/><path d="M40 21V67M25 19 32 28 40 21 48 28 55 19M32 13 40 21 48 13" fill="none"/><path stroke-dasharray="1 6" d="M43 32V60"/>',
    hoodie:'<path d="M28 20Q26 6 40 6T52 20L62 26 72 57 60 62 54 47 54 69H26V47L20 62 8 57 18 26Z"/><path d="M29 19 40 26 51 19M36 25V39M44 25V37M30 58 33 49H47L50 58Z" fill="none"/>',
    jersey:'<path d="M23 12H32Q40 33 48 12H57Q53 34 60 36L57 68H23L20 36Q27 34 23 12Z"/><path stroke="#fff8eb" stroke-width="4" d="M33 39H47L38 56" fill="none"/>',
    cap:'<path d="M9 49Q8 17 36 17T61 45L74 51Q58 65 37 55L10 55Z"/><path d="M11 47Q34 42 59 45M39 18Q30 27 32 42" fill="none"/>',
    sneaker:'<path d="M11 28Q25 36 34 26L53 42 67 46Q76 51 70 59L10 60Q5 52 11 28Z"/><path d="M9 51 70 51V59L10 60Z" fill="#e4dacf"/><path d="M29 37 37 32M34 40 42 35M40 43 47 39" stroke="#a4b6c9"/>'
  }[key];
  if(!svg)return '../assets/ui/wear/'+(w.top?'top':w.shoe?'shoe':'bottom')+'_'+key+'.webp';
  const color=w.topColor||w.hatColor||w.shoeColor;
  const tone=/^#[a-f\d]{6}$/i.test(color)?color:'#ead9c9';
  return 'data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 80"><g fill="'+tone+'" stroke="'+(tone.startsWith('#2')?'#748194':'#805f51')+'" stroke-width="1.8" stroke-linejoin="round">'+svg+'</g></svg>');
}
export function productPicture(s,it){
  return menuPicture(it.id,it.n)||it.art||itemArt(it.id||'',it.n)||(it.wear&&swatch(it.wear))||shopSample(s.shop.kind,'买');
}
export function installCatalog(){
  if(!catalogOn||document.getElementById('mall-styles'))return;
  const css=document.createElement('style');css.id='mall-styles';
  css.textContent=`
  .xmgate.mall-catalog{gap:11px;padding:42px 17px 14px!important;max-height:calc(100dvh - 154px);box-shadow:0 6px 0 var(--ui-rim2),0 14px 46px #192a4444}
  .mall-catalog .sub{font-size:14px;gap:4px}.mall-catalog .sub .mn{font-size:13px;white-space:nowrap}
  .mall-catalog .grid{grid-template-columns:repeat(2,minmax(0,1fr));padding:5px 5px 9px;gap:12px;min-height:0}
  .mall-catalog .grid .st{min-width:0;position:relative;padding:6px;gap:10px;min-height:94px}
  .mall-catalog .st .swatch{display:grid;place-items:center;background:radial-gradient(ellipse at 50% 35%,#fff,#f5dfbe);border-radius:13px;width:78px;height:78px;flex:none}
  .mall-catalog .swatch img{width:95%;height:95%;max-height:76px;object-fit:contain;filter:drop-shadow(0 3px 2px #52311623)}
  .mall-catalog .st .swatch:has(>img[src*="/stock9/"]){background:none;justify-self:center;aspect-ratio:1;width:auto;box-shadow:0 2px 4px #60372021;border-radius:20%}
  .mall-catalog .swatch img[src*="/stock9/"]{width:100%;height:100%;max-height:none;border-radius:20%;object-fit:cover;filter:none}
  .mall-catalog .st kbd{position:absolute;top:2px;right:3px;font-size:11px;min-width:19px;min-height:17px;height:auto;padding:2px;line-height:1.2}
  .mall-catalog .st .tx{padding-right:14px;gap:5px}.mall-catalog .st .tx b{font-size:15px;line-height:1.26}
  .mall-catalog .st .tx small{font-size:14px;color:var(--ui-ink);font-variant-numeric:tabular-nums;white-space:normal;line-height:1.25}
  .mall-catalog .st .tx em{font-style:normal;color:var(--ui-dim);font-size:11px}
  .mall-catalog .tableWays{display:flex;gap:6px;background:#ffeacd;border-radius:17px;padding:4px;margin:0 4px}
.mall-catalog .tableWays button{flex:1;border:0;cursor:pointer;border-radius:14px;font:800 13px/1.4 system-ui,sans-serif;padding:6px 2px;background:transparent;color:#764623}
.mall-catalog .tableWays button[aria-pressed=true]{background:#138673;color:#fff;box-shadow:0 2px 0 #0c6251}
.mall-catalog button:focus-visible{outline:3px solid var(--ui-mint);outline-offset:1px}
  body:has(.mall-catalog) #nearbyShops{display:none!important}
  @media(max-width:620px){
    .xmgate.mall-catalog{padding:37px 9px 9px!important;width:calc(100vw - 16px)!important}
    .mall-catalog .hd h2{font-size:16px;padding:6px 15px 6px 7px}
    .mall-catalog .sub .mn{font-size:11px;padding:4px 7px}.mall-catalog .sub{font-size:12px}
    .mall-catalog .grid{gap:9px}.mall-catalog .grid .st{flex-direction:column;text-align:center;gap:5px;min-height:130px}
    .mall-catalog .st .swatch{width:100%;height:65px}.mall-catalog .swatch img{height:63px}
    .mall-catalog .st .tx{padding:0;gap:2px}.mall-catalog .st .tx b{font-size:13px}.mall-catalog .st .tx small{font-size:12px}
  }
  @media(max-height:515px){
    .xmgate.mall-catalog{top:50%;max-height:calc(100dvh - 68px);gap:3px;padding-top:33px!important}
    .mall-catalog .ft{display:none!important}.mall-catalog .grid .st{min-height:69px}
    .mall-catalog .st .swatch{height:55px;width:55px}.mall-catalog .swatch img{height:53px}
  }
  `;document.head.appendChild(css);
}
