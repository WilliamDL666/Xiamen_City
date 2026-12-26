import {fitout} from './arcade_kit.js?v=1012';
import {makeFolk} from './toyfolk.js?v=1012';
// 同屏六道按滑槽自己的弧长标架推进。变速档同时影响所有选手，玩家只靠起伏处压水提速。
export function sprint(T,g){
  const {root,opponent}=g.d.model,duo=g.d.i===6,laneCount=duo?2:6;
  const half=duo?0:3,step=duo?7.34:3.74,players=[],folk=makeFolk(T);
  const ring=fitout(T,root.parent,'共用滑行圈');
  ring.turn(0,.04,0,[[.55,0,'#273553'],[1,.15,'#f87832'],[1,.43,'#ffcf35'],[.89,.52,'#fff0d2'],[.57,.48,'#eb6443'],[.49,.15,'#214353']],18,1.23);
  const hull=ring.flush();
  for(let j=0;j<laneCount;j++){
    const seat=j?hull.clone():hull;
    if(j)root.parent.add(seat);
    players.push(seat);
  }
  for(const [i,seat] of players.entries()){
    const body=new T.Mesh(folk.sit[(i*3+2)%16],folk.mat);
    body.position.set(0,-.21,-.21);
    seat.add(body);
  }
  let rank,travel,push,strokes,locked;
  function reset(){
    rank=1;travel=0;push=0;strokes=0;locked=-1;
  }
  reset();
  function pushOff(){
    const stage=Math.floor(g.u*3);
    if(stage===locked||g.done)return;
    const phase=(g.u*3)%1;
    if(phase<.23||phase>.81)return;
    locked=stage;push=.65;strokes++;
  }
  return {
    reset,pushOff,
    advance(dt){
      const elapsed=g.pace*dt;
      travel+=elapsed;
      const impulse=Math.min(elapsed,push);
      push-=impulse;
      return elapsed+impulse*.59;
    },
    draw(){
      if(g.done)return;
      rank=1;
      let j=0;
      for(let i=0;i<laneCount;i++){
        const m=players[i];m.visible=i-half!==(g.lane||0);
        if(!m.visible)continue;
        const u=travel/g.duration;
        const other=u*((duo?1.055:1.12)-.047*j)+.061*Math.sin(Math.PI*u)*(1+.5*Math.cos(j*5.4+u*8));
        if(other>g.u)rank++;
        opponent(m,Math.min(1,other),0,null);
        m.position.x+=(i-half)*step;
        j++;
      }
      const phase=g.u*3%1,can=phase>=.23&&phase<=.81&&Math.floor(g.u*3)!==locked;
      g.caption='第 '+rank+' 名 · '+(push>0?'冲刺中':can?'空格压水':'成功 '+strokes+'/3');
    },
    result:()=>'第 '+rank+' 名 · 压水 '+strokes+'/3',
    destroy(){
      for(const m of players)m.removeFromParent();
      // 船体共享一份几何，游客沿用全城资源。
      hull.children[0].geometry.dispose();hull.children[0].material.dispose();
    }
  };
}
