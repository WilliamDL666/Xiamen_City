// 城市、酒店、邮轮通用点单窗。沿用现有游戏的奶油色、橙色主按钮与数字键。
import {itemArt} from './item_art.js?v=1012';
export function bindCityMenu(panel,close){
  function menu(title,desc,opts=[],featured,keep){
    panel.keepOpen=keep||null;
    if(document.pointerLockElement)document.exitPointerLock();
    const h=document.createElement('strong'),p=document.createElement('p');
    h.textContent=title;h.style='font-size:21px;color:#794025';
    p.textContent=desc;p.style='font-weight:500;white-space:pre-line;margin:8px 0 15px';
    panel.replaceChildren(h,p);
    if(featured){
      const src=itemArt(featured.id,featured.n);
      if(src){
        const hero=document.createElement('div'),plate=new Image(),cost=document.createElement('b');
        hero.style.cssText='position:relative;border-radius:16px;background:radial-gradient(ellipse at 42% 41%,#fffef2,#ffe8c3);border:1px solid #f1d1a3;margin:12px auto';
        plate.src=src;plate.alt=featured.n;
        plate.style.cssText='display:block;width:88%;height:clamp(110px,26vh,216px);object-fit:contain;margin:5px auto;filter:drop-shadow(0 5px 4px #763f192d)';
        cost.textContent='¥'+featured.p;
        cost.style.cssText='position:absolute;right:10px;bottom:9px;border-radius:18px;background:#ae3919;color:#fff6df;font-size:18px;padding:4px 15px';
        if(src.includes('/stock9/')){
          hero.style.cssText='position:relative;width:min(84%,clamp(118px,26dvh,220px));margin:14px auto 20px';
          plate.style.cssText='display:block;width:100%;aspect-ratio:1;border-radius:20%;box-shadow:0 5px 12px #763f192b';
          cost.style.cssText+=';bottom:-9px;right:-10px;border:3px solid #fffaf0;box-shadow:0 2px 4px #75371636';
        }
        hero.append(plate,cost);panel.insertBefore(hero,p);
      }
    }
    let numbered=0,marked;
    for(const [label,cb,choice] of [...opts,['继续逛逛',close]]){
      const b=document.createElement('button');b.type='button';b.textContent=label;
      b.style='display:block;cursor:pointer;width:100%;margin-top:7px;padding:10px 9px;border:1px solid #edc397;border-radius:13px;font:inherit;'+(cb===close?'background:#fff7ec;color:#73554b':'background:#ffe0ad;color:#653514');
      const name=choice?.n||String(label).split(/\s+¥/)[0];
      const src=!featured&&(choice?.n||name!==String(label))&&itemArt(choice?.id||name,name);
      if(src){
        const img=new Image();img.src=src;img.alt=name;
        if(choice?.note){
          const copy=document.createElement('span'),note=document.createElement('small');
          copy.textContent=label;note.style='display:block;color:#815734;font-size:12px;margin-top:2px';
          note.textContent=choice.note;copy.append(note);b.replaceChildren(copy);
        }
        img.style.cssText='width:clamp(48px,9dvh,76px);height:clamp(48px,9dvh,76px);object-fit:contain;background:#fff7e5;border-radius:12px;flex:none';
        b.style.cssText+=';display:flex;align-items:center;gap:12px;padding:6px 9px;text-align:left';
        b.prepend(img);
        if(numbered<9){
          const key=document.createElement('kbd');
          key.textContent=String(++numbered);b.dataset.foodChoice=String(numbered);
          key.style='background:#fff9ef;color:#8e5b38;box-shadow:0 1px 1px #b58851;padding:3px 6px;border-radius:6px;font:bold 12px system-ui;margin-left:auto';
          b.append(key);
        }
      }
      if(choice?.marked){
        marked=b;b.style.cssText+=';outline:2px solid #f98934;outline-offset:-1px;background:#ffecd3;color:#973812';
      }
      b.onclick=e=>{e.stopPropagation();close();cb();};panel.append(b);
    }
    if(!panel.open)panel.showModal();
    panel.scrollTop=0;
    if(marked){marked.focus({preventScroll:true});marked.scrollIntoView({block:'nearest'})}
  }

  return menu;
}
