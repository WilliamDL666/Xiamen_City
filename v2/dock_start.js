// Share the real creator with the wardrobe. Download map packs while choosing a look.
// Only one WebGL renderer is live at a time during a first visit.
import * as THREE from 'three';
const qs = new URLSearchParams(location.search);
const read=(k,db)=>{try{return (db||localStorage).getItem(k)}catch{return null}};
function intro(){
  if(qs.has('notitle')||qs.has('bay')||read('xm.titled',sessionStorage))return false;
  return true;
}
async function start(){
  const first= !read('xm.avatar') && !read('xm.money') && !read('xm.tut');
  const show=intro();
  const splash=document.getElementById('load');
  const trace=(s)=>{if(qs.has('timings'))console.info('[xm]',Math.round(performance.now()),s)};
  let done;
  const choose=new Promise(r=>done=r);
  if(show){
    window.xmStartChoice=done;
    splash.style.visibility='hidden';
  }
  await import('./ui.js?v=1012');
  trace('title');
  if(show){
    if(!document.querySelector('#xtitle'))done();
    await choose;
    delete window.xmStartChoice;
    if(first){
      try{
        const {openCharCreate}=await import('./charcreate.js?v=1012');
        const {AV_DEFAULT,normLook}=await import('./avatar_parts.js?v=1012');
        const avatar={get:()=>({...AV_DEFAULT}),profile:()=>({}),set:look=>{localStorage.setItem('xm.avatar',JSON.stringify(normLook(look)))},setName:n=>{localStorage.setItem('xm.profile',JSON.stringify({name:n}));localStorage.setItem('xm.arrivalCard','1')}};
        if(window.xmArchives?.usable){
          trace('creator');
          await new Promise((resolve,reject)=>{
            try{openCharCreate({THREE,avatar},{first:true,onDone:resolve})}
            catch(e){document.querySelector('#xcc')?.remove();window.xmUI?.release?.('charcreate');reject(e)}
          })
        }
      }catch(e){console.warn('进城后继续选形象',e)}
    }
    splash.style.visibility='';
  }
  trace('world');
  await import('./main.js?v=1012');
}
start().catch(err=>{
  if(window.xmError)window.xmError(err);
  else {console.error(err);const m=document.querySelector('#load .t'); if(m){m.style.visibility='visible';m.textContent='没有成功加载，刷新页面重试。'}}
});
