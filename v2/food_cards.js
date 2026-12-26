import {itemArt} from './item_art.js?v=1012';
// 世茂和校园食堂共用菜单，复用各自的 data-i 事件、快捷键和结算。
const theme=`
.xmenu.meal-card{width:min(670px,95vw);padding:14px 16px!important;border-radius:24px!important;
 max-height:91dvh;display:flex;flex-direction:column;gap:12px;z-index:160;box-sizing:border-box;overflow:hidden}
body:has(.meal-card) .skillLesson{visibility:hidden}
.panel.xmenu.meal-card{box-shadow:0 14px 36px #47230733,0 0 0 100vmax #1a102345!important}
.meal-card header{display:flex;align-items:center;gap:12px;font-size:20px;line-height:1.35;color:var(--ui-ink)}
.meal-card header strong{flex:1;padding-left:6px}
.meal-card button{cursor:pointer;font:inherit;color:var(--ui-ink);border:1px solid var(--ui-rim2);
 background:var(--ui-hi);border-radius:15px;box-shadow:0 2px var(--ui-rim2)}
.meal-card button:focus-visible,.meal-card button:hover{outline:2px solid var(--ui-orange);outline-offset:-1px}
.meal-card button:active{transform:translateY(2px);box-shadow:none}
.meal-card header button{width:36px;height:36px;border-radius:50%;font-size:20px}
.meal-card section{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));overflow:auto;
 gap:10px 11px;padding:2px 3px 6px;overscroll-behavior:contain;scrollbar-width:thin;min-height:0}
.meal-card section button{display:flex;align-items:center;gap:10px;padding:7px 8px;text-align:left;position:relative;min-width:0}
.meal-card button img{width:clamp(66px,10.5vw,89px);height:clamp(66px,10.5vw,89px);object-fit:contain;
 border-radius:12px;background:radial-gradient(#fff 40%,#ffedd3);padding:3px;box-sizing:border-box}
.meal-card button img[src*="/stock9/"]{background:none;padding:0;border-radius:20%;box-shadow:0 2px 5px #60372022}
.meal-card button span{display:flex;flex-direction:column;align-items:flex-start;gap:5px;min-width:0;overflow-wrap:anywhere}
.meal-card button b{font-size:17px;line-height:1.35;padding-right:18px}
.meal-card button small{font:700 13px/1.42 var(--ui-font);color:var(--ui-dim);font-variant-numeric:tabular-nums}
.meal-card button em{color:var(--ui-orange-d);font:900 17px var(--ui-font)}
.meal-card button kbd{position:absolute;right:6px;top:6px;min-width:19px;height:19px;border-radius:6px;
 background:var(--ui-paper2);color:var(--ui-dim);font:bold 12px/19px var(--ui-font);text-align:center}
.meal-card footer{font:700 13px/1.4 var(--ui-font);color:var(--ui-dim);text-align:center}
@media(min-width:591px){.meal-card section:has(>:nth-child(11)) button img{width:clamp(58px,8.65dvh,82px);height:clamp(58px,8.65dvh,82px)}}
@media(max-width:590px){
.xmenu.meal-card{padding:10px!important;gap:8px}
.meal-card section{gap:8px}
.meal-card section button{flex-direction:column;align-items:center;gap:3px;text-align:center;padding:5px}
.meal-card button span{align-items:center;gap:2px}
.meal-card button b{font-size:15px;padding:0}
.meal-card button em{font-size:14px}
.meal-card header{font-size:16px}
.meal-card button small,.meal-card footer{font-size:12px}
}
@media(max-height:560px) and (min-width:591px){
.meal-card button img{width:54px;height:54px}
.meal-card section button{padding:4px}
.meal-card button b{font-size:15px}
.meal-card button em{font-size:14px}
}
`;
export function showFoodMenu(el,title,items,foot,close){
  el.classList.remove('meal-card');
  if(!items[0]?.art&&!/^(冰淇淋车|喜茶|罗森|闽南小吃|南光餐厅|一中食堂)/.test(title))return false;
  if(!document.getElementById('meal-style')){
    const css=document.createElement('style');css.id='meal-style';css.textContent=theme;document.head.append(css);
  }
  el.classList.add('meal-card');
  const node=(tag,text='')=>{const e=document.createElement(tag);e.textContent=text;return e};
  const head=node('header'),exit=node('button','×'),list=node('section');
  exit.type='button';exit.ariaLabel='关闭菜单';exit.onclick=close;
  head.append(node('strong',title),exit);
  items.forEach((o,i)=>{
    const card=node('button'),img=node('img'),label=node('span'),price=node('small');
    card.dataset.i=i;card.type='button';img.alt=o.n;const src=o.art||itemArt(o.id||o.n,o.n);if(src)img.src=src;else img.hidden=true;
    const [cash,...rest]=(o.sub||'').split(/(¥[\d.]+)/).slice(1);
    if(cash)price.append((o.sub||'').split(cash)[0],node('em',cash),rest.join(''));else price.textContent=o.sub||'';
    label.append(node('b',o.n),price);card.append(img,label);
    if(i<9)card.append(node('kbd',i+1));
    list.append(card);
  });
  const help=foot||'按数字键或点击选择 · Esc 关闭';
  el.replaceChildren(head,list,node('footer',help));el.style.display='flex';
  if(document.pointerLockElement)document.exitPointerLock();
  return true;
}