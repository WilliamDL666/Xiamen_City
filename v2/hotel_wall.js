import {fitout} from './arcade_kit.js?v=1012';
import {gallery} from './hotel_gallery.js?v=1012';
import {styles} from './hotel_salons.js?v=1012';

// 入住的酒店有一幅随房赠画。集章后可以跨酒店摆放，保留每间套房的选择。
export function roomArt(ctx,h){
  const models=new Map(), name=id=>styles[id]?.[1]||'山海明月';
  const unlocked=id=>id===h.id||!!ctx.living?.S.hotelBook?.pages?.[id];
  let current='';
  function mount(id){
    if(id&&(!Object.hasOwn(styles,id)||!unlocked(id)))return;
    if(id&&!models.has(id)){
      const k=fitout(ctx.THREE,h.root,'套房挂画 · '+name(id));
      gallery(k,id,0,1.53,-20.27,1.21,true);
      k.flush();k.root.updateMatrixWorld(true);models.set(id,k.root);
    }
    for(const [key,m] of models)m.visible=key===id;
    current=id;
  }
  mount(ctx.living?.S.hotelBook?.decor?.[h.id]??h.id);
  function set(id){
    if(!h.inside(ctx.__P))return;
    mount(id);
    if(ctx.living){
      const book=ctx.living.S.hotelBook??={pages:{}};
      (book.decor??={})[h.id]=current;
      ctx.living.save();
    }
    ctx.toast?.(name(current),'已在'+h.hotel+'套房布置');
  }
  return {
    get label(){return '会客室 · 更换浮雕画'},
    f(){
      const ids=Object.keys(styles).filter(unlocked);
      ctx.atlas.menu(h.title+' · 套房挂画','当前陈列「'+name(current)+'」。完成各店的调饮或装盒挑战，即可把那家酒店的画带到其他套房。',[
        ...ids.map(id=>[styles[id][0]+'　·　'+name(id)+(id===current?'　✓':''),()=>set(id)]),
        ['恢复山海明月',()=>set('')]
      ]);
    }
  };
}
