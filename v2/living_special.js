// 我的店 · 限定餐台。只读原店铺经营状态，手动销售单列收支，不调用老店的日结。
const menu=[
  ['cart','四果汤小摊','海石花四果汤'],
  ['noodle','沙茶面店','虾仁沙茶面'],
  ['bbq','烤串摊','香烤小管双拼'],
  ['milktea','奶茶店','花生汤厚乳茶']
];
const cap=5,cost=7,price=16;
const err=msg=>({ok:false,msg,qty:0,total:0});

export function makeSpecial(ctx,A){
  const W=ctx.wallet,S=A.S;
  let busy=false;
  function status(id){
    const day=ctx.game.day(),shops=[];
    for(const [key,fallback,meal] of menu){
      const b=ctx.life?.biz?.(key);
      if(b?.owned)shops.push({id:key,n:b.name||fallback,meal});
    }
    const shop=id===undefined?shops[0]:shops.find(s=>s.id===id);
    // 同店同日需求固定。新档第一天四份，之后 3~5 份，刷新页面不会重抽。
    const demand=[4,3,5,4,4,5,3][day%7];
    const record=S.special?.[shop?.id],stale=record?.day>day;
    const prev=record?.day===day?record:null;
    const bought=prev?.bought||0,sold=prev?.sold||0,paid=prev?.paid||0,revenue=prev?.revenue||0;
    const stock=bought-sold,free=stock-(paid/cost-revenue/price);
    const valid=!!shop&&!stale&&Number.isSafeInteger(day)&&day>=0&&
      [bought,sold,stock,free,paid/cost,revenue/price].every(x=>Number.isSafeInteger(x)&&x>=0)&&
      bought<=cap&&paid<=bought*cost&&revenue<=sold*price&&sold<=demand&&free<=stock;
    return {owned:!!shop,id:shop?.id,name:shop?.n,meal:shop?.meal,shops,day,
      cost,price,cap,demand,bought,stock,sold,paid,revenue,profit:revenue-paid,
      canBuy:valid?cap-bought:0,canSell:valid?Math.min(stock,demand-sold):0,
      free,valid};
  }
  function run(mode,qty,id){
    if(busy)return err('请等待本笔交易完成');
    busy=true;
    try{
      const s=status(id);
      if(!s.owned)return err('请先在「我的店」盘下一家小店');
      if(!s.valid)return err('经营日期或库存异常，请检查存档');
      const buy=mode==='buy';
      const limit=buy?s.canBuy:s.canSell;
      if(!limit)return err(buy?'今天已备足 5 份':s.sold===s.demand?'今日客人已全部招待完':'还没有可出售的餐品');
      if(qty===undefined)qty=limit;
      if(!Number.isSafeInteger(qty)||qty<=0)return err('请选择整数份数');
      if(buy&&qty>limit)return err('今天最多还能备 '+limit+' 份');
      qty=Math.min(qty,limit);
      const {day,bought,sold,paid,revenue}=s;
      const next={day,bought,sold,paid,revenue};
      let total=0,msg='';
      if(buy){
        const amount=cost*qty,gratis=W.infinite;
        if(!W.spend(amount,'限定餐备货 · '+s.meal+' × '+qty))return err('备货需要 ¥'+amount+'，余额不足');
        total=gratis?0:amount;
        next.bought+=qty;next.paid+=total;
        msg='已备 '+qty+' 份'+s.meal+' · 实付 ¥'+total+(gratis?' · 免单货仅供试卖':'');
      }else{
        // 优先卖实付货。免单批次即使关闭无限金钱后出售，仍然不产生现金。
        const paidUnits=Math.min(qty,s.stock-s.free);
        total=price*paidUnits;
        next.sold+=qty;next.revenue+=total;
        msg='售出 '+qty+' 份 · 入账 ¥'+total+(qty>paidUnits?' · 含 '+(qty-paidUnits)+' 份试卖':'');
      }
      (S.special??={})[s.id]=next;
      // 先记录已售再入账，钱包事件回调及读档都能看到本次消耗，重复点击只卖剩余份数。
      A.save();
      if(!buy&&total>0)W.add(total,'限定餐销售 · '+s.meal+' × '+(total/price));
      return {ok:true,msg,qty,total};
    }finally{busy=false}
  }
  return {status,buy:(qty,id)=>run('buy',qty,id),sell:(qty,id)=>run('sell',qty,id)};
}
