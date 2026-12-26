// 设计依据：现有Three.js电脑版游戏，原生DOM暖色卡纸，中文，无新增角色/外部音频。
import {MINI_RULES, miniResult, miniBill, PIANO_SCORE, KTV_BEATS, KTV_BEAT, KTV_START, ktvHit} from './mini_results.js?v=1012';
export function makeMiniGames(ctx) {
  const css = document.createElement('style');
  css.textContent = `#miniLesson,#miniReceipt{position:fixed;left:50%;transform:translateX(-50%);z-index:82;width:min(440px,94vw);padding:14px 18px;border:2px solid #655041;border-radius:16px;background:#fff5df;color:#4c3426;box-shadow:0 5px 0 #a77a50;font:14px/1.7 'Microsoft YaHei',sans-serif;text-align:center}#miniLesson{top:12%}#miniReceipt{top:26%}#miniLesson[hidden],#miniReceipt[hidden]{display:none}#miniLesson h3,#miniReceipt h3{margin:0 0 6px;font-size:20px}#miniLesson small,#miniReceipt small{display:block}#miniLesson .notes{font:700 24px/1.8 monospace;letter-spacing:4px}#miniLesson mark{background:#ffce69;border-radius:5px;padding:3px}#miniLesson button,#miniReceipt button{border:2px solid #855331;border-radius:9px;padding:7px 16px;margin:8px 4px 0;background:#ffd27a;color:#50351f;box-shadow:0 3px 0 #ad7a47;font:700 14px 'Microsoft YaHei';cursor:pointer;min-height:40px}#miniLesson button:active,#miniReceipt button:active{transform:translateY(3px);box-shadow:none}#miniLesson button:focus-visible,#miniReceipt button:focus-visible{outline:3px solid #377aa0}#miniLesson .track{height:12px;background:#e6cfad;border-radius:9px;position:relative;margin:8px 0}#miniLesson .sweet{position:absolute;left:42%;width:16%;height:100%;background:#48845b}#miniLesson .cursor{position:absolute;width:5px;height:20px;top:-4px;background:#7d3d20}#miniReceipt b{font-size:20px}`;
  document.head.appendChild(css);
  const lesson = document.createElement('section'), receipt = document.createElement('section');
  lesson.id = 'miniLesson'; receipt.id = 'miniReceipt'; lesson.hidden = receipt.hidden = true;
  lesson.setAttribute('aria-label','小游戏练习'); receipt.setAttribute('role','status');
  document.body.append(lesson, receipt);
  const escape = s => String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  function showResult(id, score, detail = '') {
    const r = miniResult(id, score); if (!r) return;
    receipt.innerHTML = `<h3>${MINI_RULES[id][0]} · ${r.record ? '新纪录' : '本局成绩'}</h3><b>${r.score} 分</b><div>最好成绩 ${r.best} 分</div><small>${escape(detail || MINI_RULES[id][2])}</small><button type="button">收好成绩</button>`;
    receipt.hidden = false; receipt.querySelector('button').onclick = () => {receipt.hidden = true;};
    document.exitPointerLock?.(); return r;
  }
  addEventListener('keydown', e => {if (!receipt.hidden && (e.code === 'Escape' || e.code === 'Enter')) {e.preventDefault();e.stopImmediatePropagation();receipt.hidden = true;}}, true);
  const tune = [3, 3, 5, 6, 6, 5, 3, 2]; let piano = null, karaoke = null;
  function pianoPaint() {
    if (!piano) return;
    lesson.innerHTML = `<h3>钢琴 · 茉莉花小练习</h3><small>${MINI_RULES.piano[1]}</small><div class="notes">${tune.map((n,i)=>i===piano.at?`<mark>${n}</mark>`:n).join(' ')}</div><div>已弹 ${piano.at}/8 音 · 按键 ${piano.attempts} 次</div><small>当前音：${tune[piano.at]} · P欣赏自动演奏 · F起身</small>`;
  }
  function pianoStart() {karaoke?.close(); receipt.hidden = true; piano = {at:0,attempts:0}; lesson.hidden = false; pianoPaint();}
  function pianoNote(n) {
    if (!piano) return;
    piano.attempts++; if (n === tune[piano.at]) piano.at++;
    if (piano.at < tune.length) {pianoPaint(); return;}
    const score = PIANO_SCORE(tune.length,piano.attempts); piano = null;
    ctx.emit?.('play_result',{id:'piano',score});
    const r = miniResult('piano',score);
    lesson.innerHTML = `<h3>小练习完成 · ${score}分</h3><div>${miniBill(r)}</div><small>少弹错一个音，就能再进步一点。</small><button type="button">再练一遍</button><small>P自由欣赏 · F起身</small>`;
    lesson.querySelector('button').onclick = () => {ctx.emit?.('mini_replay',{id:'piano'}); pianoStart();};
  }
  function pianoEnd() {piano = null; if (!karaoke) lesson.hidden = true;}
  function ktvStart(song, getTime, onFinish) {
    karaoke?.close(); pianoEnd(); receipt.hidden = true;
    const start = getTime(), hits = new Map(); let mistakes = 0, ended = false, lastPhase = '';
    lesson.innerHTML = `<h3>KTV · 跟唱节奏</h3><small>${escape(song.title)} · ${MINI_RULES.ktv[1]}</small><div class="track"><span class="sweet"></span><i class="cursor"></i></div><div class="status"></div><button class="tap" type="button">点拍 / J</button><button class="finish" type="button" hidden>本段结算</button><small>只计节奏，不检测麦克风 · 70 分起有活动奖金</small>`;
    lesson.hidden = false;
    const status = lesson.querySelector('.status'), cursor = lesson.querySelector('.cursor'), finishButton = lesson.querySelector('.finish');
    const elapsed = () => Math.max(0,getTime()-start);
    function tap() {
      if (ended || elapsed() >= KTV_START + KTV_BEATS * KTV_BEAT) return;
      const f = (elapsed()-KTV_START)/KTV_BEAT, i = Math.round(f), value = ktvHit((f-i)*KTV_BEAT);
      const accepted = i>=0&&i<KTV_BEATS&&value&&!hits.has(i);
      if(accepted) hits.set(i,value); else mistakes++;
      lastPhase = accepted ? (value===1?'完美！':'不错！') : '跟着下一拍';
    }
    function close() {if(ended)return; ended=true; removeEventListener('keydown',key,true); if(karaoke===api){karaoke=null;lesson.hidden=true;}}
    function finish() {
      if(ended)return;
      const score = Math.max(0,Math.round((Array.from(hits.values()).reduce((a,b)=>a+b,0)-Math.min(3,mistakes*.15))/KTV_BEATS*100));
      close(); onFinish(score); showResult('ktv',score,`跟唱24拍，击中 ${hits.size} 拍 · 活动奖金见「生活」收支`);
    }
    function key(e) {if(e.code==='KeyJ'){e.preventDefault();e.stopImmediatePropagation();if(!e.repeat)tap();}}
    const api = {close,finish,frame() {
      const t=elapsed(),f=(t-KTV_START)/KTV_BEAT,phase=((f+.5)%1+1)%1;
      cursor.style.left=`${phase*100}%`;
      const done=t>=KTV_START+KTV_BEATS*KTV_BEAT;
      status.textContent=t<KTV_START?`准备 ${Math.ceil(KTV_START-t)} · J跟亮点`:`${done?'24拍完成':`第 ${Math.min(KTV_BEATS,Math.floor(f)+1)} / 24 拍`} · 击中 ${hits.size} · ${lastPhase}`;
      finishButton.hidden=!done;
    }};
    lesson.querySelector('.tap').onclick=tap; finishButton.onclick=finish;
    addEventListener('keydown',key,true); karaoke=api; return api;
  }
  ctx.on?.('home',id=>{if(id==='piano')pianoStart();});
  ctx.on?.('play_result',r=>{if(r?.id==='bobing'&&!r.quit)showResult('bobing',r.score,r.detail);});
  let previous = null, previousTickets = 0, clawRun = null;
  (ctx.onFrame = ctx.onFrame || []).push(()=>{
    karaoke?.frame();
    const m=ctx.mallMore, state=m?.state(); if(!state)return;
    if(state.game!==previous){
      if(state.game==='hoop')previousTickets=state.tickets;
      if(previous==='hoop'&&state.game==null){const score=Math.max(0,state.tickets-previousTickets);showResult('hoop',score,`获得 ${score} 张彩票 · 消费¥5 · 现金¥0`);}
      if(state.game==='claw')clawRun=m.CLAW.find(c=>c.game)?.game;
      if(previous==='claw'&&state.game==null&&clawRun?.done){showResult('claw',clawRun.out==='win'?1:0,clawRun.out==='win'?'抓到1只娃娃，已进原背包 · 消费¥10':'这次没带出娃娃 · 消费¥10 · 下次可以再试');clawRun=null;}
      previous=state.game;
    }
  });
  return ctx.miniGames={pianoNote,pianoEnd,ktvStart};
}
