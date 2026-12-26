// 鼓浪屿号。餐券消费以实际结算成功为准，换航班或离船时旧窗口失效。
import {mealStats} from './living_core.js?v=1012';
export const shipDishes=[['海鲜粥','zhou'],['沙茶面','scm'],['炸五香','wuxiang'],['四果汤','siguo']];
export const souvenirs=[['邮轮模型',88,'一艘「鼓浪屿号」邮轮模型'],['船长帽',60,'一顶白色船长帽'],['白鹭冰箱贴',25,'一个白鹭冰箱贴']];
export function makeShipDining({ctx,R,canDrink,onDeck,use,no,save,beep,toast,stTxt}){
  function open(title,desc,choices,valid){
    if(!valid())return;
    if(!ctx.atlas?.menu){toast(title,'点单台还未就绪，请稍后再来');return;}
    ctx.atlas.menu(title,desc,choices,null,valid);
  }
  function serve(item,names,valid,saveTicket,place){
    const pay=()=>{
      if(!valid())return {ok:false,msg:'已离开本次航程'};
      const r=use(item);
      if(r.ok){saveTicket?.();beep(1200)}
      return r
    };
    // 船舶移动时从同一甲板坐标更新托盘，换航程或离船会取消未结算的用餐。
    if(ctx.tablePlay){
      if(item.p>ctx.wallet.money)return toast(item.n,'余额不足，需要 ¥'+item.p);
      return ctx.tablePlay.eat({...item,where:'鼓浪屿号'},{
        names,pay,prepaid:!item.p,valid,seat:place?.(),follow:place||(()=>{
          const p=ctx.__P;return {x:p.x,z:p.z,y:p.y+1.421,a:p.yaw}
        })
      })
    }
    const r=pay();if(!r.ok)no(r);else toast(item.n,stTxt(r))
  }
  function buffet(place){
    const tk=R.tk,free=!!tk&&!tk.buffet;
    const valid=()=>onDeck()&&R.tk===tk&&(!free||!tk.buffet);
    function choose(first){
      const text=free?(first?'已选 '+first+'，再选一道即可用餐。':'船票含两道菜，任选两种。'):'每道 ¥30，吃完才结账。';
      const list=shipDishes.filter(([n])=>n!==first).map(([n,code])=>{
        const id='cruise_'+code;
        return [n+(free?'':'　¥30'),()=>{
          if(!valid())return;
          if(free&&!first){choose(n);return;}
          const item=free?{n:'邮轮自助餐',st:40,kind:'food',id:'cruise_buffet',d:first+'、'+n,mins:20}:
            {n,p:30,st:15,kind:'food',id,d:'鼓浪屿号自助餐加的一道'+n};
          serve(item,first?[first,n]:[n],valid,free?()=>{tk.buffet=true;save()}:null,place);
        },{n,id,note:free?'船票已含':'基础体力 +'+mealStats({n,st:15})[0]}];
      });
      if(first)list.push(['重新选择',()=>choose()]);
      open('鼓浪屿号 · 海景自助餐',text,list,valid);
    }
    choose();
  }
  function bar(){
    const tk=R.tk,free=!!tk&&canDrink(tk)&&!tk.drink;
    const valid=()=>onDeck()&&R.tk===tk&&(!free||!tk.drink);
    open('鼓浪屿号 · 泳池吧台',free?'夜游船票含一杯冰椰子水。':'现开椰青，冰镇后饮用。',[
      [free?'领取冰椰子水':'冰椰子水　¥35',()=>{
        if(!valid())return;
        serve({n:'椰子水',p:free?0:35,st:10,kind:'food',id:'cruise_drink',d:'鼓浪屿号吧台的一杯冰椰子水'},
          ['冰椰青'],valid,free?()=>{tk.drink=true;save()}:null);
      },{n:'椰子水',id:'cruise_drink',note:'基础体力 +10'}]
    ],valid);
  }
  function shop(){
    open('鼓浪屿号 · 纪念品亭','挑件礼物，带走海风的记忆。',souvenirs.map(([n,p,d])=>[
      n+'　¥'+p,()=>{
        if(!onDeck())return;
        const r=use({n,p,kind:'bag',id:n,d});if(!r.ok){no(r);return;}
        beep(1300);toast('买了'+n,'¥'+p+' · 已放入背包，共 '+r.count+' 件');
      },{n,id:n,note:d}
    ]),onDeck);
  }
  return {buffet,bar,shop};
}
