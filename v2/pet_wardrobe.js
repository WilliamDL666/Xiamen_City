import {studioShell,escapeHTML as esc,glyph} from './summer_shell.js?v=1012';
import {studio} from './car_studio.js?v=1012';
import {makeCat} from './cat.js?v=1012';
import {BREED,dogUrl,dressCat} from './pet_breeds.js?v=1012';
import {categories,collection,petItems,petKey,petLook,estimate,unlock} from './pet_dresser.js?v=1012';

const poses={idle:'站立',walk:'散步',sit:'坐下',lie:'趴下',play:'撒欢'};
const outfits=[
 ['海岛假日','boater','tea','navy','bag'],
 ['樱桃汽水','beret','peach','knot','wings'],
 ['夏日远足','sprout','ink','lemon','melon']
];
export function petWardrobe(ctx,initial){
 const P=ctx.pets,S=P._S,T=ctx.THREE,my=P.list().slice();
 const samples=Object.values(BREED).map(b=>({breed:b.id,kind:b.kind||'cat',name:b.n}));
 const all=[...my,...samples],option=p=>'<option value="'+esc(petKey(p))+'">'+esc(p.name)+(p.id?' · '+esc(BREED[p.breed]?.n):' · 试戴')+'</option>';
 const options=(my.length?'<optgroup label="我的伙伴">'+my.map(option).join('')+'</optgroup>':'')+
   ['cat','dog'].map(k=>'<optgroup label="'+(k==='cat'?'猫咪':'小狗')+' · 展示伙伴">'+samples.filter(p=>p.kind===k).map(option).join('')+'</optgroup>').join('');
 const shell=studioShell(ctx,true,options),{ui,$}=shell;
 let stage;
 try{stage=studio(ctx,$('.scene'),true)}catch(e){shell.cleanup();throw e}
 let pet=my.find(p=>p.id===initial)||P.out()||all[0],draft={},cat='head',act='idle',body,token=0,closed=false,quoted=0,busy=false;
 const msg=txt=>$('.message').textContent=txt;
 const hint=()=>pet.id?'试戴不扣款，已购装饰可给所有伙伴穿戴':'展示伙伴可试戴。购买后所有宠物共享，同品种新伙伴会沿用这套搭配。';
 $('.toprow').innerHTML=outfits.map(([n],i)=>'<button data-kit="'+i+'">'+n+'</button>').join('');
 $('.actions').innerHTML='<button data-act="reset">'+glyph('undo')+'还原搭配</button><button data-act="clear">全部摘下</button><button data-act="flip">正面 / 背面</button>';
 function draw(){
   shell.focusKeep(()=>{
     shell.wallet();
     const b=BREED[pet.breed],q=estimate(S,pet,draft),stock=S.wardrobe?.owned||[];
     const state=pet.id?'我的伙伴':'展示伙伴';
     $('.badge').innerHTML='<b>'+esc(pet.name)+'</b><small>'+state+'　/　'+(pet.id?esc(b?.n):pet.kind==='dog'?'犬系':'猫系')+'</small>';
     $('select').value=petKey(pet);
     $('.tools').innerHTML=Object.entries(poses).filter(([k])=>!body||body.actions.includes(k)).map(([k,n])=>
       '<button class="'+(act===k?'active':'')+'" data-view="'+k+'">'+n+'</button>').join('');
     $('.summary').innerHTML=Object.entries(categories).map(([slot,n])=>{
       const it=petItems[draft[slot]];
       return '<div><small>'+n+(it&&!stock.includes(it.id)?'　<em>试戴</em>':'')+'</small><b>'+(it?.n||'未佩戴')+'</b></div>'
     }).join('');
     $('nav').innerHTML=Object.entries(categories).map(([k,n])=>'<button data-cat="'+k+'" class="'+(k===cat?'active':'')+'">'+n+'</button>').join('');
     const list=$('section'),top=list.scrollTop;
     list.innerHTML='<div class="line title">已收藏 '+stock.length+' / '+collection.length+'<button data-del="'+cat+'" '+(draft[cat]?'':'disabled')+'>摘下'+categories[cat]+'</button></div>'+
       collection.filter(o=>o.slot===cat).map(o=>{
         const on=o.id===draft[cat],price=stock.includes(o.id)?'已拥有':'¥'+o.p;
         return '<button class="item '+(on?'on':'')+'" aria-pressed="'+on+'" data-it="'+o.id+'"><i><img alt="" src="../assets/ui/summer/wear/'+o.id+'.webp"></i><div><b>'+(on?'✓ ':'')+o.n+'</b><small>'+o.d+'</small></div><strong>'+price+'</strong></button>'
       }).join('');
     list.scrollTop=top;quoted=q.cost;
     $('.count').textContent='穿戴 '+Object.keys(q.look).length+' 件 · 待购 '+q.buy.length+' 件';
     $('.price').textContent='¥ '+q.cost;
     $('.primary').disabled=busy||!body||!q.changes;
     $('.primary').textContent=busy?'正在试戴…':!body?'重新选择伙伴':!q.changes?'请选择装饰':q.cost?(pet.id?'购买并穿戴':'购买并存入衣橱'):'保存搭配';
   })
 }
 let back=false;
 function aim(b){back=b;stage.aim(b?'背面':'正面')}
 async function pick(p){
   if(!p||closed)return;
   const seq=++token;stage.set(null);body?.dispose();body=null;pet=p;act='idle';
   draft=petLook(S,pet);busy=true;draw();msg('正在准备伙伴…');
   try{
     const dog=p.kind==='dog';
     const d=await makeCat(ctx,{parent:new T.Group(),auto:false,url:dog?dogUrl(p.breed):undefined,
       dress:dog?null:m=>dressCat(m,BREED[p.breed],T)});
     if(closed||seq!==token){d.dispose();return}
     d.update(.015);d.root.updateWorldMatrix(true,true);
     const box=new T.Box3().setFromObject(d.root,true);
     body=d;body.wear(draft);aim(cat==='back');
     stage.set({group:d.root,body,petHeight:box.max.y,petWidth:2*Math.max(Math.abs(box.min.z),box.max.z)});
     msg(hint())
   }catch(e){
     if(closed||seq!==token)return;
     console.error(e);msg('伙伴加载失败，请切换品种重试')
   }finally{
     if(!closed&&seq===token){busy=false;draw()}
   }
 }
 const exit=()=>{if(closed)return;closed=true;token++;stage.close();body?.dispose();shell.cleanup()};
 shell.bind(stage,exit);
 $('select').onchange=e=>pick(all.find(p=>petKey(p)===e.target.value));
 ui.addEventListener('click',e=>{
   const btn=e.target.closest('button');if(!btn||btn.disabled||btn.dataset.do)return;
   const {act:cmd,cat:k,it,view,del,kit}=btn.dataset;
   if(cmd==='close')return exit();
   if(k){cat=k;aim(cat==='back');draw();$('section').scrollTop=0;return}
   if(!body||busy)return;
   if(cmd==='flip')return aim(!back);
   if(view){body.play(view);act=view;draw();return}
   if(cmd==='apply'){
     const ok=unlock(P,ctx.wallet,pet,draft,quoted);
     msg(ok===true?(pet.id?'已为'+pet.name+'换好装饰，回家和出门都能看到':'搭配已保存。可在宠物店购买伙伴，或前往宠物乐园领养。'):ok);draw();return
   }
   if(kit!=null){
     cat='head';$('section').scrollTop=0;
     draft=Object.fromEntries(outfits[kit].slice(1).map(id=>[petItems[id].slot,id]));aim(false)
   }
   if(cmd==='reset')draft=petLook(S,pet);
   if(cmd==='clear')draft={};
   if(del)delete draft[del];
   if(it){
     const slot=petItems[it].slot;
     if(draft[slot]===it)delete draft[slot];else draft[slot]=it
   }
   body.wear(draft);stage.draw();msg(hint());draw()
 });
 pick(pet)
}
