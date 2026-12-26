// 鹭岛生活 · 单人捏脸和试衣。原生 JS + Three.js，电脑和触屏，沿用游戏奶油白和橙色、柔光转台及静音设置。
import {cast} from './island_cast.js?v=1012';

const styles=`
#xcc .cc-x + .cc-main .cc-grp{padding-right:70px}
#xcc .cc-pv{background:radial-gradient(ellipse at 50% 45%,#fffdf5,#ffefd4 78%,#f9dcba)}
#xcc .cc-pv canvas{z-index:1;touch-action:none}
#xcc .cc-pv .cc-nm,#xcc .cc-pv .cc-tip{z-index:2}
#xcc .cc-pv .cc-nm{font-size:13px;top:4px;padding:4px 12px}
#xcc .cc-pv .ped{display:none}
#xcc .cc-roles{display:grid;grid-template-columns:repeat(auto-fit,minmax(106px,1fr));gap:10px;padding-bottom:12px}
#xcc .cc-roles button,#xcc .cc-store button{color:#342b29;background:#fffaf1;border-radius:16px;border:2px solid #e8d2b6;box-shadow:0 3px #e5c9a9;overflow:hidden;padding:0}
#xcc .cc-roles button:is(.picked,:hover){border-color:#ff7635;box-shadow:0 3px #d65825}
#xcc .cc-roles img{display:block;width:100%;height:clamp(95px,15vh,146px);object-fit:contain}
#xcc .cc-roles b{font-size:14px;padding:6px;display:block;background:#fffdf5}
#xcc .cc-roles .picked b{background:#fe823c;color:#fff}
#xcc .cc-store{display:flex;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:14px;color:#745137;font-size:13px}
#xcc .cc-store button{padding:7px 10px;border-radius:12px;font-weight:750}
#xcc .cc-store .buy{background:#214460;color:#fff;border-color:#112943;box-shadow:0 3px #142e47}
#xcc .cc-store button:disabled{opacity:.5}
#xcc .cc-store button.on{background:#ffe4b2;border-color:#fc8236}
#xcc .cc-store strong{margin-right:auto}
@media(max-width:570px){#xcc .cc-roles{grid-template-columns:repeat(3,1fr);gap:6px}#xcc .cc-roles b{font-size:12px}#xcc .cc-pv .cc-nm{display:none}}
`;
const edits=[
  ['街头潮流','block','#252943','cargo','#566475','hightop','#ff7338',{phones:true,chain:true}],
  ['海岸运动','jersey','#cc3d39','sportshorts','#233251','sneaker','#fff9ec',{watch:true}],
  ['商务西装','suit','#293851','pants','#27354a','loafer','#4d3532',{watch:true}],
  ['学院风','varsity','#1d5957','pleated','#38415e','canvas','#fef7de',{bag:'backpack',bagColor:'#ad5438'}],
  ['海岛度假','coast','#008881','shorts','#f6ddac','sneaker','#fff4dc',{glasses:'sun',glassesColor:'#30253a',chain:true}]
];
const key='xm.outfitBook.1';
function read(){
  try{const a=JSON.parse(localStorage.getItem(key));if(Array.isArray(a)&&a.length===3)return a}catch{}
  return [null,null,null];
}
const linings=[[null,'原配'],['#fff5dc','米白'],['#91dccb','薄荷'],['#ffc365','琥珀'],['#e48c8a','珊瑚'],['#8db8ea','雾蓝']];
export function book(get,set,refresh){
  if(!document.getElementById('xcc-book')){
    const css=document.createElement('style');css.id='xcc-book';css.textContent=styles;document.head.appendChild(css);
  }
  function trim(){
    if(!['suit','site','blazer','block','smock','apron','sailor','jersey','varsity','pilot','cable','circuit','coast'].includes(get().top))return '';
    return '<div class="cc-store"><strong>内搭与滚边</strong>'+linings.map(([color,label],i)=>
      '<button title="'+label+'" aria-label="'+label+'" aria-pressed="'+(get().lining===color)+'" data-cc="trim" data-k="'+i+'" class="'+(get().lining===color?'on':'')+'" style="padding:0;min-width:29px;height:29px;background:'+(color||'#fffaf1')+'">'+(i?(get().lining===color?'✓':''):'原配')+'</button>').join('')+'</div>';
  }
  const slots=read();
  let current=-1,mode='all',active=0,feedback='';
  function cards(){
    return '<div class="cc-store"><strong>当季搭配</strong>'+edits.map(([n,t],i)=>'<button data-cc="editLook" data-k="'+i+'" class="'+(get().top===t?'on':'')+'">'+n+'</button>').join('')+'</div><div class="cc-store"><strong>鹭岛衣橱</strong>'+
      ['完整造型','只换衣服'].map((v,i)=>'<button data-cc="changeMode" data-k="'+i+'" class="'+((mode==='all')===(!i)?'on':'')+'">'+v+'</button>').join('')+
      '</div>'+trim()+'<div class="cc-roles">'+cast.map((s,i)=>'<button data-cc="style" data-k="'+i+'" class="'+(current===i?'picked':'')+'" aria-pressed="'+(current===i)+'"><img src="../assets/ui/cc/cast/role'+i+'.webp" alt="" style="background:linear-gradient(155deg,'+s.look.topColor+'24,#fff4de)"><b>'+s.label+'</b></button>').join('')+
      '</div><div class="cc-store"><strong>收藏穿搭</strong>'+slots.map((s,i)=>'<button class="'+(active===i?'on':'')+'" data-cc="selectFit" data-k="'+i+'">'+(i+1)+(s?' · 已存':' · 空')+'</button>').join('')+'<button class="buy" data-cc="storeFit">存入 '+(active+1)+'</button><button data-cc="wearFit" '+(slots[active]?'':'disabled')+'>试穿</button></div><div role="status" style="color:#97481e;font-size:13px">'+feedback+'</div>';
  }
  function clothing(look){
    const res={lining:look.lining||null,watch:!!look.watch,phones:!!look.phones,chain:!!look.chain};
    for(const k of ['top','bottom','shoe','hat','glasses','bag','acc']){res[k]=look[k];res[k+'Color']=look[k+'Color']}
    return res;
  }
  function click(id,k){
    switch(id){
      case 'editLook':{
        const [,top,topColor,bottom,bottomColor,shoe,shoeColor,extra]=edits[+k];
        current=-1;set({...get(),...clothing({top,topColor,bottom,bottomColor,shoe,shoeColor,...extra})});break;
      }
      case 'trim':set({...get(),lining:linings[+k][0]});break;
      case 'changeMode':mode=+k?'fit':'all';break;
      case 'style':current=+k;set(mode==='all'?cast[current].look:{...get(),...clothing(cast[current].look)});break;
      case 'selectFit':active=+k;feedback='';break;
      case 'storeFit':{
        const copy=slots.slice();copy[active]=clothing(get());
        try{localStorage.setItem(key,JSON.stringify(copy));slots[active]=copy[active];feedback='已记住第 '+(active+1)+' 套穿搭。'}catch{feedback='存储空间不足，穿搭没有保存。'}
        break;
      }
      case 'wearFit':if(slots[active]){current=-1;set({...get(),...slots[active]})}break;
      default:return false;
    }
    refresh();return true;
  }
  return {cards,click,reset(){current=-1}};
}
