// 设计依据：现有电脑浏览器/原生DOM、奶油色相册；玩家实拍照片配邮票和日期，不新增角色或玩法等级。
import {postcardSites,fitsPostcard,POSTCARD_REWARDS} from './postcard_sites.js?v=1012';
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function openPostcardDB(name='xm_postcards') {
  return new Promise((resolve,reject)=>{const r=indexedDB.open(name,1);r.onupgradeneeded=()=>{r.result.createObjectStore('cards',{keyPath:'id'});r.result.createObjectStore('meta',{keyPath:'key'});};r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);});
}
// 一次事务原子写入新卡和里程碑领取标记，两个标签页同时拍照也不重复结算。
export function storePostcard(db,record) {
  return new Promise((resolve,reject)=>{const tx=db.transaction(['cards','meta'],'readwrite'),cards=tx.objectStore('cards'),meta=tx.objectStore('meta');let result={added:false,rewards:[]};
    const got=cards.get(record.id);got.onsuccess=()=>{if(got.result)return;cards.add(record);const all=cards.count();all.onsuccess=()=>{const count=all.result;const m=meta.get('rewards');m.onsuccess=()=>{const paid=m.result?.paid||[];result={added:true,count,rewards:POSTCARD_REWARDS.filter(r=>count>=r.n&&!paid.includes(r.n))};meta.put({key:'rewards',paid:[...paid,...result.rewards.map(r=>r.n)]});};};};
    tx.oncomplete=()=>resolve(result);tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error||new Error('明信片保存取消'));});
}
export function makePostcards(ctx) {
  let cards=new Map(),tab=false,selected=null,error='',loaded=false,queue=Promise.resolve();
  const db=openPostcardDB();
  const redraw=()=>{if(ctx.phoneUI?.open&&ctx.phoneUI.page==='photos')ctx.phoneUI.render();};
  const ready=db.then(d=>new Promise((res,rej)=>{const r=d.transaction('cards','readonly').objectStore('cards').getAll();r.onsuccess=()=>{cards=new Map(r.result.map(x=>[x.id,x]));loaded=true;redraw();res();};r.onerror=()=>rej(r.error);})).catch(()=>{error='明信片存储暂不可用，普通相册仍可使用';loaded=true;redraw();});
  const css=document.createElement('style');css.textContent=`
.pc-tabs{display:flex;gap:8px;margin-bottom:12px}.pc-tabs button{flex:1;border:2px solid var(--ui-rim,#d6b98d);border-radius:14px;padding:9px;background:#fff4dc;font:800 14px Microsoft YaHei;color:#453c32;cursor:pointer}.pc-tabs [aria-pressed=true]{background:#f9ae66}
.pc-grid{display:grid;grid-template-columns:1fr 1fr;gap:10px}.pc-tile{border:2px solid #d2b68d;border-radius:12px;background:#fff7e7;padding:8px;min-width:0;color:#463e34;cursor:pointer;text-align:left}.pc-tile b{display:block;font-size:13px;margin:5px 0}.pc-tile small{display:block;color:#7b6d5b;font-size:11px}.pc-picture{width:100%;height:95px;object-fit:cover;border-radius:6px}.pc-locked{height:95px;display:grid;place-items:center;background:#e3e2d8;border-radius:6px}.pc-locked img{height:76px;max-width:100%;filter:brightness(0) saturate(0);opacity:.5}.pc-locked svg{width:84px;height:68px;fill:#3d5263}.pc-card{background:#fff2d7;border:2px solid #bfa47b;padding:12px;box-shadow:0 4px 0 #ddc8a4}.pc-frame{position:relative;aspect-ratio:3/2}.pc-frame .pc-real{display:block;width:100%;height:100%;object-fit:cover}.pc-frame .pc-border{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}.pc-postmark{border:2px solid #916b4c;border-radius:50%;width:88px;height:62px;display:grid;place-items:center;text-align:center;font-size:10px;transform:rotate(-12deg);float:right;color:#805839;margin:8px}.pc-stamp{border:3px dotted #ba8c5d;display:inline-block;margin-top:10px;padding:7px;font-size:12px;color:#805839}.pc-lines{font-size:13px;line-height:2.2;border-bottom:1px solid #cdb58e;clear:both}.pc-hint{font-size:13px;line-height:1.8;color:#76614c;margin:10px 0}.pc-back{margin-top:12px;padding:9px;border:2px solid #bca078;border-radius:10px;background:#ffe6ba;cursor:pointer}.pc-notice{position:fixed;right:22px;bottom:85px;z-index:130;background:#fff3da;color:#503e2d;border:3px solid #dca163;border-radius:16px;padding:14px 18px;width:min(360px,calc(100vw - 32px));box-shadow:0 7px 24px #0004;font:14px/1.65 Microsoft YaHei}.pc-notice b{display:block;font-size:18px}.pc-notice img{float:left;width:90px;height:64px;object-fit:cover;margin-right:12px;border:3px solid #fff}.pc-notice button{float:right;cursor:pointer;border:0;background:transparent;font-size:18px}`;document.head.appendChild(css);
  let notice=null,timer;
  function announce(site,rec,rewards) {notice?.remove();clearTimeout(timer);notice=document.createElement('div');notice.className='pc-notice';notice.setAttribute('role','status');notice.innerHTML=`<button aria-label="关闭明信片提示">×</button><img alt="新解锁的玩家照片" src="${rec.thumb}"><b>解锁一张厦门明信片</b>${esc(site.name)}<br>${rewards.length?rewards.map(r=>`集齐${r.n}张 +¥${r.money}`).join(' · '):'手机 → 相册 → 明信片查看'}`;notice.querySelector('button').onclick=()=>notice.remove();document.body.appendChild(notice);timer=setTimeout(()=>notice?.remove(),6500);}
  function capture(camera) {
    if(!camera||!ctx.THREE||!ctx.scene)return null;
    camera.updateMatrixWorld(true);const meshes=[];ctx.scene.traverseVisible(o=>{if(o.isMesh)meshes.push(o);});const T=ctx.THREE,pos=new T.Vector3();camera.getWorldPosition(pos);const sites=postcardSites(ctx),out=[];
    for(const s of sites){
      if(cards.has(s.id)||!s.available)continue;
      const probes=[[s.x,s.y,s.z],[s.x,(ctx.ground?.(s.x,s.z)||0)+2,s.z]];
      if(s.id==='twin_tower')probes.push([s.x-60,s.y,s.z-60],[s.x+60,s.y,s.z+60]);
      let score=Infinity;
      for(const xyz of probes){const target=new T.Vector3(...xyz),distance=pos.distanceTo(target),p=target.clone().project(camera);
        if(!fitsPostcard(s,{distance,ndc:[p.x,p.y,p.z],visible:true}))continue;
        const scale=s.radius/(distance*Math.tan(camera.fov*Math.PI/360));if(scale<.02)continue;
        const dir=target.clone().sub(pos).normalize(),ray=new T.Raycaster(pos,dir,.1,distance+2),hits=ray.intersectObjects(meshes,false).filter(h=>{for(let o=h.object;o;o=o.parent)if(!o.visible)return false;return !h.object.isSprite&&!h.object.isLine;});
        const first=hits[0];if(!first||Math.hypot(first.point.x-s.x,first.point.z-s.z)>s.radius)continue;
        score=Math.min(score,Math.hypot(p.x,p.y));
      }
      if(Number.isFinite(score))out.push({s,score});
    }
    out.sort((a,b)=>a.score-b.score);return out[0]?.s||null;
  }
  function collect(site,rec) {
    const run=async()=>{await ready;if(!site||cards.has(site.id)||error)return false;const record={id:site.id,name:site.name,time:rec.time,day:rec.day,photoId:rec.id,data:rec.data,thumb:rec.thumb||rec.data};const result=await storePostcard(await db,record);if(!result.added)return false;
      cards.set(site.id,record);try{localStorage.setItem('xm.postcards',JSON.stringify({count:cards.size,ids:[...cards.keys()]}));}catch{}
      for(const r of result.rewards)ctx.wallet?.add(r.money,`明信片集齐${r.n}张`);
      ctx.emit?.('postcard',{id:site.id,count:result.count,rewards:result.rewards.map(r=>r.n)});announce(site,record,result.rewards);redraw();return true;};
    const p=queue.then(run);queue=p.catch(()=>{});return p;
  }
  const silhouette=s=>s.art?`<img src="../assets/ui/stamp/${s.art}.png" alt="${esc(s.name)}剪影">`:`<svg viewBox="0 0 120 90" aria-label="${esc(s.name)}剪影"><path d="${s.id==='airport'?'M10 66h100v10H10zM16 44h56v22H16zM82 16h18v50H82zM77 9h28v12H77zM25 36h6v8h-6z':s.id==='mixc'?'M10 42h78v35H10zM62 8h30v69H62zM95 25h15v52H95zM20 35h45v7H20z':'M10 68h100v8H10zM22 39h9v29h-9zM10 31q20-30 40 0H10zM70 40h10v28H70zM57 30q18-25 35 0H57z'}"/></svg>`;
  function html() {
    if(!loaded)return '<div class="card tip">明信片读取中…</div>';if(error)return `<div class="card tip">${error}</div>`;
    const sites=postcardSites(ctx),s=sites.find(s=>s.id===selected),rec=s&&cards.get(s.id);
    if(s){const date=rec?new Date(rec.time).toLocaleDateString('zh-CN'):'';return `<div class="pc-card">${rec?`<div class="pc-frame"><img class="pc-real" src="${rec.data}" alt="${esc(s.name)}的玩家实拍"><img class="pc-border" src="../assets/ui/postcards/frame.png" alt=""></div><span class="pc-postmark">厦门 · 海风来信<br>${esc(date)}</span><span class="pc-stamp">鹭岛明信片</span><div class="pc-lines">${esc(s.name)} · 第${rec.day+1}个游戏日</div>`:`<div class="pc-locked">${silhouette(s)}</div><h3>${esc(s.name)} · 尚未解锁</h3>`}<p class="pc-hint">${esc(s.hint)}。按K取景、空格保存；让地标位于画面中央，背对或被挡住不会解锁。</p></div><button class="pc-back" data-pc="back">返回明信片册</button>`;}
    return `<div class="card tip">厦门明信片 ${cards.size} / 20<br>集齐5张¥100 · 10张¥200 · 20张¥500，每档只领一次</div><div class="pc-grid">${sites.map(s=>{const r=cards.get(s.id);return `<button class="pc-tile" data-pc="${s.id}">${r?`<img class="pc-picture" src="${r.thumb}" alt="${esc(s.name)}的玩家照片">`:`<div class="pc-locked">${silhouette(s)}</div>`}<b>${esc(s.name)}</b><small>${r?'已收藏 · '+esc(new Date(r.time).toLocaleDateString('zh-CN')):'未解锁 · 点开看取景提示'}</small></button>`;}).join('')}</div>`;
  }
  document.addEventListener('click',e=>{const el=e.target.closest('[data-pc]');if(!el)return;const id=el.dataset.pc;if(id==='photos'||id==='album'){tab=id==='album';selected=null;}else selected=id==='back'?null:id;redraw();});
  const api={ready,capture,collect,html,viewing:()=>tab,tabs:()=>`<div class="pc-tabs"><button data-pc="photos" aria-pressed="${!tab}">相片</button><button data-pc="album" aria-pressed="${tab}">明信片 ${cards.size}/20</button></div>`,state:()=>({count:cards.size,ids:[...cards.keys()],error}),sites:()=>postcardSites(ctx)};
  return ctx.postcards=api;
}
