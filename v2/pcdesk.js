// 电竞房四台电脑（玩法设计）：每台一个「游戏桌面」，能选四个小游戏
// · 没人坐：每台放自己默认那个游戏的演示画面（1 号机赛车、2 号机琴键、3 号机快送、4 号机白鹭）
// · 坐下：先进桌面，方向键 / 数字键选游戏，回车开始；游戏里按退格回桌面（F / Esc 离开电脑由 penthouse.js 处理）
// · 四个游戏的实例四台电脑共用（同一时间只有一个人在玩）；某个游戏正被人玩时，别的电脑只显示画面、不重复推进
// 选游戏桌面、结算卡是玩具风（UI设计 v=362），画法小件在 pccommon.js（toyCard / toyPill / keycap / keyRow）
import {makeRacer} from './pcgame.js?v=1012';
import {makePiano} from './pcpiano.js?v=1012';
import {makeRider} from './pcrider.js?v=1012';
import {makeEgret} from './pcegret.js?v=1012';
import {FONT, blip, rrect, toyCard, toyPill, keycap, keyRow} from './pccommon.js?v=1012';

export function makePCs(n = 4, W = 640, H = 360) {
  const games = [makeRacer(W, H), makePiano(W, H), makeRider(W, H), makeEgret(W, H)];
  const levels=['轻松','标准','挑战'];
  const goals=[[1000,2000,3000],[3200,6000,10000],[420,900,1200],[90,200,300]];
  const rewards=['琥珀车漆','星光琴键','海蓝餐箱','金羽拖尾'];
  const controls=['转向 · 加速 · 氮气','四轨节拍 · 按方向键','换道送餐 · 避开车流','按住升空 · 松开滑翔'];
  const badges=games.map(gm=>{
    try{return Number(localStorage.getItem('xm.pc.'+gm.id+'.badge'))||0;}catch{return 0;}
  });
  let level=1;
  function selectDifficulty(n){
    level=n;
    games.forEach((gm,i)=>gm.setMode(level,badges[i]));
  }
  selectDifficulty(level);
  const used = new Set();                 // 正在被人玩的游戏
  // 完整一局结束才报分，主动离开不发奖金：ARC.onScore = (游戏 id, 分数) => …（电竞房每日委托用）
  const wasOver = {}; let onScore = null;
  const scoreOf = gm => {
    const s=gm.S;
    if(gm.id==='racer')return Math.round(s.dist);
    if(gm.id==='rider')return Math.round(s.dist)+s.bowls*30;
    if(gm.id==='egret')return Math.floor(s.dist/10)+s.fish*10;
    return Math.round(s.score||0);
  };
  function report(gm){
    if(!gm.S.over)return;
    const i=games.indexOf(gm),score=scoreOf(gm);
    if(gm.S.over && score>=goals[i][level] && badges[i]<level+1){
      badges[i]=level+1;gm.S.medal=badges[i];
      try{localStorage.setItem('xm.pc.'+gm.id+'.badge',String(badges[i]));}catch{}
      blip(1350,.28,'sine',.07);
    }
    try{onScore?.(gm.id,score,goals[i][level]);}catch(e){console.error('电竞房报分',e);}
  }
  const DUMMY = {v: 0, boost: 0, crash: 0, playing: false};

  function makePC(idx) {
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d');
    const def = idx % games.length;
    const P = {idx, def, mode: 'idle', sel: def, cur: null};
    let wide=null,wideKey=false,modeKey=false;
    function toggleWide(){
      if(wide){wide.remove();wide=null;return;}
      wide=document.createElement('canvas');wide.width=W;wide.height=H;
      wide.style.cssText='position:fixed;inset:0;width:100vw;height:100vh;object-fit:contain;z-index:9999;background:#0a1730;cursor:none';
      wide.setAttribute('aria-label','鹭岛电竞全屏 · M 返回');
      document.body.appendChild(wide);
    }
    function drawDesk(tt) {
      const bg=g.createLinearGradient(0,0,W,H);
      bg.addColorStop(0,'#112a51');bg.addColorStop(.52,'#19587a');bg.addColorStop(1,'#137f82');
      g.fillStyle=bg;g.fillRect(0,0,W,H);
      g.fillStyle='#fff9e7';g.textAlign='left';g.font='900 22px '+FONT;g.fillText('鹭岛电竞',22,36);
      toyPill(g,(idx+1)+' 号机',153,16,{size:12,h:24,depth:1});
      g.textAlign='right';g.font='bold 13px '+FONT;g.fillStyle='#bff6ed';
      g.fillText('已解锁 '+badges.filter(Boolean).length+'/4',W-142,33);
      toyPill(g,'Q   '+levels[level]+'档',W-73,14,{h:26,size:14});
      games.forEach((gm,i)=>{
        const x=18+(i%2)*306,y=56+Math.floor(i/2)*126,on=P.sel===i;
        toyCard(g,x,y,296,115,16,{rim:on?'#ffb145':'#69a6b3',lw:on?4:2,depth:4});
        if(!used.has(gm.id) && !gm.S.playing && (!gm.preview || (on && tt-gm.preview>.08))){
          gm.frame(.047,true);gm.preview=tt||.01;
        }
        g.save();rrect(g,x+10,y+11,109,92,9);g.clip();
        g.drawImage(gm.canvas,i===3?42:185,126,270,232,x+10,y+11,109,92);g.restore();
        g.textAlign='left';g.fillStyle='#152f49';g.font='900 18px '+FONT;g.fillText(gm.name,x+128,y+31);
        keycap(g,String(i+1),x+258,y+11,12);g.textAlign='left';
        g.font='bold 12px '+FONT;g.fillStyle='#526379';g.fillText(controls[i],x+128,y+51);
        g.fillStyle='#17615f';g.fillText('纪录 '+gm.best+'   /   目标 '+goals[i][level]+gm.unit,x+128,y+72,157);
        g.fillStyle=badges[i]?'#a55109':'#536176';
        g.fillText((badges[i]?'★ 已获 ':'达标解锁 ')+rewards[i],x+128,y+95);
      });
      toyCard(g,106,311,428,38,16,{depth:3});
      keyRow(g,[['1–4','开局'],['回车','开始'],['Q','难度'],['M','全屏'],['F','离开']],W/2,316,13);
    }
    function drawProgress(gm) {
      const i=games.indexOf(gm),goal=goals[i][level],score=scoreOf(gm),ok=score>=goal;
      if(gm.S.over){
        toyPill(g,ok?'★ '+rewards[i]+' · 已解锁':'还差 '+(goal-score)+gm.unit,65,155,{h:25,size:11});
        return;
      }
      const x=gm.id==='racer'?W-198:12,y=gm.id==='racer'?12:H-43;
      const w=gm.id==='racer'?182:148;
      g.fillStyle='#112a46db';rrect(g,x,y,w,34,7);g.fill();
      g.fillStyle=ok?'#ffef88':'#fff7dc';g.font='bold 12px '+FONT;g.textAlign='center';
      g.fillText(levels[level]+'  '+score+' / '+goal+gm.unit,x+w/2,y+17,w-6);
      g.fillStyle='#54677c';g.fillRect(x+10,y+23,w-20,4);
      g.fillStyle=ok?'#ffce54':'#68e6ce';g.fillRect(x+10,y+23,(w-20)*Math.min(1,score/goal),4);
    }
    function launch(i) {P.cur = games[i]; wasOver[P.cur.id]=false; P.mode = 'game'; used.add(P.cur.id); P.cur.start(); blip(980, .1, 'sine', .05);}
    function toDesk() {if (P.cur) {if(P.cur.S.over&&!wasOver[P.cur.id])report(P.cur); P.cur.stop();P.cur.preview=0;P.cur.S.over=false; used.delete(P.cur.id);} P.cur = null; P.mode = 'desk';}
    // 用 defineProperties 保留 getter（Object.assign 会把 get game / S / help 当场求值成死值）
    Object.defineProperties(P, Object.getOwnPropertyDescriptors({
      canvas: cv,
      get game() {return P.mode === 'game' && P.cur ? P.cur : null;},
      get S() {return P.mode === 'game' && P.cur && P.cur.id === 'racer' ? P.cur.S : DUMMY;},    // 给赛车引擎声用
      get help() {return P.mode === 'game' && P.cur ? P.cur.help + ' · M 全屏 · <b>退格</b> 回桌面 · <b>F</b> 离开电脑' : '方向键选游戏 · Q 难度 · M 全屏 · 回车开始 · F 离开电脑';},
      label() {const gm = games[def]; return `${idx + 1} 号机 · 《${gm.name}》${gm.best ? ' · 最高 ' + gm.best + ' ' + gm.unit : ''} · 四个游戏可选`;},
      start() {wideKey=modeKey=false; P.mode = 'desk'; P.sel = def;},                 // 坐下：进桌面，默认选中这台的游戏
      stop() {if(wide)toggleWide();const gm = P.cur; if (P.mode === 'game') toDesk(); P.mode = 'idle'; return gm;},   // 离开：中途的成绩也会记下
      key(code, down) {
        if(P.mode!=='idle' && code==='KeyM'){
          if(down && !wideKey)toggleWide();wideKey=down;return true;
        }
        if(code==='KeyQ'){
          if(down&&!modeKey&&P.mode==='desk'){selectDifficulty((level+1)%3);blip(790,.095,'sine',.05);}
          modeKey=down;return true;
        }
        if (P.mode === 'game') {if(code==='Enter'&&down&&P.cur.S.over)wasOver[P.cur.id]=false; if (code === 'Backspace') {if (down) toDesk(); return true;} return P.cur.key(code, down);}
        if (P.mode !== 'desk' || !down) return P.mode === 'desk';
        const m = /^(?:Digit|Numpad)([1-4])$/.exec(code);
        if (m) {P.sel = +m[1] - 1; launch(P.sel); return true;}
        if (code === 'ArrowLeft' || code === 'KeyA') P.sel = P.sel % 2 ? P.sel - 1 : P.sel;
        else if (code === 'ArrowRight' || code === 'KeyD') P.sel = P.sel % 2 ? P.sel : P.sel + 1;
        else if (code === 'ArrowUp' || code === 'KeyW') P.sel = P.sel >= 2 ? P.sel - 2 : P.sel;
        else if (code === 'ArrowDown' || code === 'KeyS') P.sel = P.sel < 2 ? P.sel + 2 : P.sel;
        else if (code === 'Enter' || code === 'Space') {launch(P.sel); return true;}
        else return false;
        blip(660, .05, 'square', .03); return true;
      },
      frame(dt, tt) {
        if (P.mode === 'game') {P.cur.frame(dt, false); g.drawImage(P.cur.canvas, 0, 0); const id = P.cur.id, ov = !!P.cur.S.over; if (ov && !wasOver[id]) report(P.cur); wasOver[id] = ov;drawProgress(P.cur);}
        else if (P.mode === 'desk') drawDesk(tt);
        else {const gm = games[def]; if (!used.has(gm.id)) gm.frame(dt, true); g.drawImage(gm.canvas, 0, 0);
          g.fillStyle = 'rgba(0,0,0,.45)'; g.fillRect(W - 92, H - 30, 86, 24); g.fillStyle = '#fff'; g.font = `bold 13px ${FONT}`; g.textAlign = 'center'; g.fillText(`${idx + 1} 号机`, W - 49, H - 13);}
        if(wide)wide.getContext('2d').drawImage(cv,0,0);
      },
    }));
    return P;
  }
  const pcs = Array.from({length: n}, (_, i) => makePC(i));
  return {pcs, games, get busy() {return used.size > 0;}, set onScore(f) {onScore = f;}, get onScore() {return onScore;}};
}
