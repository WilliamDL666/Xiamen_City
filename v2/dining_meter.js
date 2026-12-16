// 世茂自助店保留原坐下、取料、烹煮和出门结账。把同一份状态同步到触摸控制条。
const controls={
  yakiniku:['←','→','换肉','上网 / 翻面','包生菜','吃'],
  chuanr:['←','→','换串','上炉 / 翻面','孜然','辣椒','吃'],
  hotpot:['左锅','右锅','换菜','下锅','捞起吃'],
  shacha:['换料','下锅 / 捞起','浇汤','葱花','醋','吃'],
  teadiy:['←','→','换料','添加 / 长按倒','喝']
};
const keys={'←':'ArrowLeft','→':'ArrowRight','左锅':'ArrowLeft','右锅':'ArrowRight','包生菜':'KeyT','浇汤':'KeyT','葱花':'KeyZ','醋':'KeyX','孜然':'KeyZ','辣椒':'KeyX','起身':'KeyF','喝':'KeyR','吃':'KeyR','捞起吃':'KeyR'};
export function serviceBar(){
  let host,title,detail,tracks,mode='',active=null;
  function stop(){if(active?.kind==='teadiy'&&active.S.pour){active.S.pour=null;if(active.stream)active.stream.visible=false}}
  function clear(){stop();host?.remove();active=host=null;mode=''}
  function build(kind,game){
    clear();mode=kind;active=game;
    host=document.createElement('div');host.id='xmDineBar';
    const r=host.attachShadow({mode:'open'});
    r.innerHTML=`<style>
    :host{box-sizing:border-box}*{box-sizing:border-box}button{cursor:pointer}
    :host{position:fixed;z-index:15;top:max(15px,env(safe-area-inset-top));left:50%;transform:translateX(-50%);width:max-content;max-width:min(610px,93vw);display:block;border-radius:20px;background:#fff8e8;border:2px solid #4d3526;box-shadow:0 5px #623719bc;padding:10px 14px 12px!important;color:#473021;font:700 13px/1.45 system-ui,"Microsoft YaHei",sans-serif}
    b{display:block;font-size:16px}small{display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:#865133;font-size:12px}
    section,nav{display:flex;gap:6px;justify-content:center;flex-wrap:wrap}section{margin:4px 0}
    section button,section div{flex:1;min-height:35px;border:0;box-shadow:none;min-width:44px;text-align:center;border-radius:9px;background:#f2e2c6;font-size:11px;padding:3px 4px}
    section .on{box-shadow:0 0 0 2px #f4742d;background:#ffefc7}
    i{display:block;height:5px;border-radius:3px;background:#b09a8566;margin:2px 0}em{display:block;height:100%;border-radius:3px}
    button{font:inherit;background:#fffdf7;color:inherit;border:1.5px solid #713e23;border-radius:10px;min-width:37px;min-height:36px;padding:3px 9px;box-shadow:0 2px #883d20;touch-action:none;user-select:none}button.primary{background:#ffad44}button:active{transform:translateY(2px);box-shadow:none}
    @media(max-width:780px),(max-height:510px){:host{top:6px;padding:7px!important;max-width:96vw}b{font-size:13px}button{font-size:12px;padding:2px 6px;min-width:31px;min-height:31px}section button,section div{min-width:30px}nav{gap:4px}}
    </style><b></b><small></small><section></section><nav></nav>`;
    title=r.querySelector('b');detail=r.querySelector('small');tracks=r.querySelector('section');
    for(const a of [...controls[kind],'起身']){
      const btn=document.createElement('button');btn.textContent=a;
      const code=keys[a]||(a.startsWith('换')?'KeyE':'Space');
      if(code==='Space')btn.className='primary';
      const press=()=>game.key({code,repeat:false});
      if(mode==='teadiy'&&code==='Space'){
        btn.onpointerdown=e=>{e.preventDefault();btn.setPointerCapture(e.pointerId);press()};
        btn.onpointerup=btn.onpointercancel=btn.onlostpointercapture=stop;
        btn.onclick=e=>{if(e.detail===0){press();stop()}}
      }else btn.onclick=press;
      r.querySelector('nav').append(btn)
    }
    // 点击格子也能直接选到烤网第二排。只更新进度条的属性，避免手指按下后节点被重建。
    tracks.onclick=e=>{
      const b=e.target.closest('button[data-slot]');
      if(b)game.key({code:'Digit'+b.dataset.slot,repeat:false})
    };
    document.body.append(host)
  }
  function update(game,a,b){
    if(!a||!game||!controls[game.kind]||!game.S){if(host)clear();return false}
    if(mode!==game.kind||active!==game)build(game.kind,game);
    if(title.textContent!==a)title.textContent=a;
    const info=String(b).split(/\s+(?:←|Q\/E|· ←|· Q\/E)/)[0];
    const label=info.replace(/\s*·\s*$/,'');if(detail.textContent!==label)detail.textContent=label;
    const s=game.S,rows=[];
    if(s.grill){
      s.grill.forEach((p,i)=>rows.push([i+1,p?[p.b,p.a]:[0,0],i===s.sel,.85,1.51]))
    }else if(mode==='hotpot'){
      for(const side of [0,1]){
        const parts=s.pot.filter(p=>p.side===side);
        rows.push([(side?'右':'左')+'锅 · '+parts.length+' 份',parts.length?parts.map(p=>p.d):[0],s.side===side,1,1.8]);
      }
    }else if(mode==='teadiy'){
      const f=game.fill();
      rows.push(['杯量 '+Math.round(f*100)+'%',[f],true,.68,1.01])
    }else rows.push(['烫煮',[s.strI?.d||0],true,1,1.65]);
    const pick=s.grill||mode==='hotpot';
    if(tracks.children.length!==rows.length){
      tracks.replaceChildren(...rows.map((_,i)=>{
        const node=document.createElement(pick?'button':'div');
        if(pick)node.dataset.slot=i+1;
        node.append(document.createElement('span'));return node
      }))
    }
    rows.forEach(([name,values,on,good,max],i)=>{
      const slot=tracks.children[i];
      if(slot.firstChild.textContent!==String(name))slot.firstChild.textContent=name;
      slot.classList.toggle('on',on);
      while(slot.children.length>values.length+1)slot.lastChild.remove();
      values.forEach((v,j)=>{
        if(!slot.children[j+1]){const el=document.createElement('i');el.append(document.createElement('em'));slot.append(el)}
        const bar=slot.children[j+1].firstChild,level=Math.min(100,Math.round(v/max*100))+'%';
        if(bar.style.width!==level)bar.style.width=level;
        const color=v>=max?'#d94726':v>=good?'#179976':'#ee9826';
        if(bar.dataset.color!==color){bar.dataset.color=color;bar.style.background=color}
      })
    })
    return true
  }
  return update
}
