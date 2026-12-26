// 电竞房电脑小游戏：「白鹭飞飞」——横版飞行捞鱼（原创，玩法设计）
// 白鹭是厦门市鸟。黄昏的鹭江上，按住 ↑ / 空格往上飞，松开慢慢滑翔下降；
// 躲开渔船的桅杆（从水面伸上来）和风筝线（从天上垂下来），捞起跳出水面的小鱼；碰到水面也会被浪打一下。
// 一局 90 秒，3 颗心。得分 = 每条鱼 10 分 + 飞过的距离（每 10 米 1 分）。
import {FONT, bestStore, pill, bigText, resultCard, blip, rng} from './pccommon.js?v=1012';

export function makeEgret(W = 640, H = 360) {
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const g = cv.getContext('2d'), store = bestStore('egret');
  const BX = 150, SEA = H - 46, PXM = 6;            // 白鹭固定在 x=150；PXM：每米多少像素
  const S = {mode:1,playing: false, over: false, t: 90, y: H * .45, vy: 0, dist: 0, fish: 0, hearts: 3, inv: 0, score: 0, best: store.get(), isNew: false, msg: '', msgT: 0, flap: 0};
  let r = rng(9), cols = [], fishes = [], nextCol = 0, nextFish = 0, scroll = 0, up = false;
  const speed = () => 150 + Math.min(80, S.dist / 25);   // 像素 / 秒，越飞越快
  function start() {r = rng(Math.floor(performance.now()) % 9973 + 1); Object.assign(S, {playing: true, over: false, t: 90, y: H * .45, vy: 0, dist: 0, fish: 0, hearts: 3, inv: 0, score: 0, isNew: false, msg: '起飞！', msgT: 1.2}); cols = []; fishes = []; nextCol = W + 60; nextFish = W + 200;}
  function finish(quit) {S.playing = false; S.over = !quit; S.score = S.fish * 10 + Math.floor(S.dist / 10); S.isNew = S.score > 0 && store.put(S.score); S.best = store.get();}
  function key(code, down) {
    if (code === 'Enter') {if (down && !S.playing) start(); return true;}
    if (code === 'ArrowUp' || code === 'Space' || code === 'KeyW') {up = down; return true;}
    return false;
  }
  // 一组障碍：下面一根桅杆 + 上面一根风筝线，中间留个空当
  function addCol(x) {
    const gap = [156,120,102][S.mode] - Math.min(30, S.dist / 60), mid = 90 + r() * (SEA - 180);
    cols.push({x, top: mid - gap / 2, bot: mid + gap / 2, kite: r() < .7, boat: r() < .85});
    if (r() < .6) fishes.push({x: x + 20, y: mid, vy: 0, jump: false});        // 空当里飘着一条鱼
  }
  function hitHeart(auto, why) {if (S.inv > 0) return; S.inv = 1.4; if (!auto) {S.hearts--; S.msg = why; S.msgT = .9; blip(150, .3, 'sawtooth', .06); if (S.hearts <= 0) finish(false);}}
  function update(dt, auto) {
    if (!S.playing && !auto) return;
    let lift = up;
    if (auto) {const c = cols.find(c => c.x + 30 > BX - 10); const target = c ? (c.top + c.bot) / 2 : H * .45; lift = S.y > target + 6 || (S.vy > 120 && S.y > target - 20);}
    S.vy += (lift ? -560 : 330) * dt; S.vy = Math.max(-230, Math.min(200, S.vy)); S.y += S.vy * dt;
    if (lift) S.flap += dt * 14; else S.flap += dt * 3;
    if (S.y < 18) {S.y = 18; S.vy = 0;}
    if (S.y > SEA - 10) {S.y = SEA - 10; S.vy = -220; hitHeart(auto, '被浪打到了！');}
    const sp = speed(); S.dist += sp / PXM * dt; scroll += sp * dt;
    for (const c of cols) c.x -= sp * dt;
    for (const f of fishes) {f.x -= sp * dt; if (f.jump) {f.vy += 420 * dt; f.y += f.vy * dt;}}
    cols = cols.filter(c => c.x > -60); fishes = fishes.filter(f => f.x > -30 && f.y < SEA + 30);
    nextCol -= sp * dt; if (nextCol <= W + 60) {addCol(W + 80); nextCol = W + 80 + 230 + r() * 80;}
    nextFish -= sp * dt; if (nextFish <= W) {fishes.push({x: W + 30, y: SEA, vy: -260 - r() * 120, jump: true}); nextFish = W + 160 + r() * 260;}   // 跳出水面的鱼
    if (S.inv > 0) S.inv -= dt;
    // 碰撞：白鹭身体约 26×14
    for (const c of cols) if (Math.abs(c.x - BX) < 18) {if ((c.boat && S.y + 7 > c.bot) || (c.kite && S.y - 7 < c.top)) hitHeart(auto, c.boat && S.y + 7 > c.bot ? '撞到桅杆了！' : '被风筝线缠住了！');}
    for (const f of fishes) if (!f.got && Math.abs(f.x - BX) < 20 && Math.abs(f.y - S.y) < 18) {f.got = true; S.fish++; if (!auto) {S.msg = '+1 小鱼'; S.msgT = .6; blip(1400, .08, 'sine', .05);}}
    fishes = fishes.filter(f => !f.got);
    if (S.playing && !auto) {S.t -= dt; if (S.t <= 0) {S.t = 0; finish(false);}}
    if (S.msgT > 0) S.msgT -= dt;
    if (auto && S.dist > 2500) {S.dist = 0; S.fish = 0;}
  }
  // ---- 画面：黄昏的鹭江，远处双子塔（两栋帆形顶的塔）和演武大桥 ----
  function draw(tt, auto) {
    const sk = g.createLinearGradient(0, 0, 0, SEA); sk.addColorStop(0, '#3a4a92'); sk.addColorStop(.6, '#ee9aa9'); sk.addColorStop(1, '#ffd29a'); g.fillStyle = sk; g.fillRect(0, 0, W, SEA);
    g.fillStyle = 'rgba(255,240,210,.95)'; g.beginPath(); g.arc(W * .7, SEA - 60, 26, 0, 7); g.fill();
    // 远景（慢慢滚）：双子塔 + 城市天际线
    const far = (scroll * .15) % (W + 300);
    for (const base of [W - far, W * 2 + 300 - far]) {
      g.fillStyle = '#5b4f80';
      for (let k = 0; k < 9; k++) {const h = 30 + ((k * 37) % 50); g.fillRect(base - 300 + k * 34, SEA - 20 - h, 28, h + 20);}
      for (const dx of [0, 46]) {const x = base - 30 + dx; g.beginPath(); g.moveTo(x, SEA - 20); g.lineTo(x, SEA - 150); g.quadraticCurveTo(x + 14, SEA - 190, x + 30, SEA - 200); g.lineTo(x + 30, SEA - 20); g.fill();}   // 双子塔的帆形顶
    }
    // 演武大桥：贴着海面的长桥
    g.fillStyle = '#7a6a96'; g.fillRect(0, SEA - 16, W, 5); for (let x = -((scroll * .4) % 60); x < W; x += 60) g.fillRect(x, SEA - 12, 4, 12);
    // 海
    const sea = g.createLinearGradient(0, SEA, 0, H); sea.addColorStop(0, '#4e6fa8'); sea.addColorStop(1, '#2b4170'); g.fillStyle = sea; g.fillRect(0, SEA, W, H - SEA);
    for (let k = 0; k < 16; k++) {g.fillStyle = `rgba(255,220,190,${.15 + (k % 3) * .07})`; g.fillRect(((k * 71 - scroll * .9) % W + W) % W, SEA + 6 + (k % 4) * 9, 24, 2);}
    // 障碍：桅杆（白色小渔船 + 竖杆 + 小旗）、风筝线（细线 + 菱形风筝）
    for (const c of cols) {
      if (c.boat) {g.fillStyle = '#e9e6de'; g.fillRect(c.x - 3, c.bot, 6, SEA - c.bot); g.fillStyle = '#e8433a'; g.beginPath(); g.moveTo(c.x + 3, c.bot); g.lineTo(c.x + 24, c.bot + 9); g.lineTo(c.x + 3, c.bot + 18); g.fill();
        g.fillStyle = '#f4f2ea'; g.beginPath(); g.moveTo(c.x - 30, SEA - 2); g.lineTo(c.x + 30, SEA - 2); g.lineTo(c.x + 22, SEA + 10); g.lineTo(c.x - 22, SEA + 10); g.fill();}
      if (c.kite) {g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = 2; g.beginPath(); g.moveTo(c.x, 0); g.lineTo(c.x, c.top); g.stroke();
        g.fillStyle = ['#ffcf4a', '#7cd6b8', '#ff8a7a'][Math.abs(Math.floor(c.x / 97)) % 3]; g.beginPath(); g.moveTo(c.x, c.top - 26); g.lineTo(c.x + 14, c.top - 8); g.lineTo(c.x, c.top + 6); g.lineTo(c.x - 14, c.top - 8); g.fill();}
    }
    // 小鱼
    for (const f of fishes) {g.fillStyle = '#c8d8e8'; g.beginPath(); g.ellipse(f.x, f.y, 9, 5, f.jump ? Math.atan2(f.vy, -150) : 0, 0, 7); g.fill(); g.beginPath(); g.moveTo(f.x + 8, f.y); g.lineTo(f.x + 15, f.y - 5); g.lineTo(f.x + 15, f.y + 5); g.fill();}
    if(!auto&&S.mode===0){
      const c=cols.find(c=>c.x>BX&&c.x<W);
      if(c){
        g.save();g.setLineDash([4,7]);g.strokeStyle='#fffddd';g.lineWidth=2;
        g.beginPath();g.moveTo(BX+38,S.y);g.lineTo(c.x,(c.top+c.bot)/2);g.stroke();g.restore();
      }
    }
    // 白鹭：白身子、长脖子、黄嘴、扇动的翅膀
    if (!(S.inv > 0 && Math.floor(tt * 12) % 2)) {
      const x = BX, y = S.y, wing = Math.sin(S.flap) * 12;
      g.fillStyle = '#ffffff'; g.beginPath(); g.ellipse(x, y, 16, 7, -.1, 0, 7); g.fill();
      g.beginPath(); g.moveTo(x + 10, y - 3); g.quadraticCurveTo(x + 18, y - 16, x + 24, y - 14); g.lineWidth = 4; g.strokeStyle = '#fff'; g.stroke();
      g.fillStyle = '#f2b84a'; g.beginPath(); g.moveTo(x + 24, y - 16); g.lineTo(x + 36, y - 13); g.lineTo(x + 24, y - 11); g.fill();
      g.fillStyle='#fff';g.beginPath();g.arc(x+22,y-14,4,0,7);g.fill();
      g.fillStyle='#263645';g.beginPath();g.arc(x+23,y-15,1.5,0,7);g.fill();
      g.fillStyle=S.medal?'#ffdc84':'#e9f2ff';
      for(let k=0;k<4;k++){
        g.beginPath();g.moveTo(x+6,y-2);
        g.quadraticCurveTo(x-9,y-8-wing,x-25+k*3,y-10-wing+k*3);
        g.quadraticCurveTo(x-15,y-1,x-4,y+2);g.fill();
      }
      g.save();g.globalAlpha=.4;g.strokeStyle=S.medal?'#ffe070':'#fff';
      for(let k=0;k<3;k++){
        const d=34+((tt*85+k*28)%85);g.beginPath();g.moveTo(x-d,y+k*4);g.lineTo(x-d-18,y+k*4+S.vy*.024);g.stroke();
      }g.restore();
      g.strokeStyle = '#2b2a33'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x - 14, y + 3); g.lineTo(x - 26, y + 6); g.stroke();
    }
    if (auto) {bigText(g, '白鹭飞飞', W / 2, 64, 34, '#fff', '#3a7ab8'); g.font = `15px ${FONT}`; g.fillStyle = '#fff'; g.textAlign = 'center'; if (Math.floor(tt * 2) % 2) g.fillText('选这台电脑 · 回车开始', W / 2, 94); g.fillText('最高 ' + S.best + ' 分', W / 2, 118); return;}
    pill(g, 10, 10, 120, `⏱ ${S.t.toFixed(1)} 秒`, S.t < 10 ? '#ff8080' : '#fff'); pill(g, 10, 42, 120, `小鱼 ${S.fish} 条`, '#bfe3ff'); pill(g, 10, 74, 120, `${Math.round(S.dist)} 米`);
    pill(g, W - 120, 10, 110, `${'♥'.repeat(Math.max(0, S.hearts))}${'♡'.repeat(3 - Math.max(0, S.hearts))}`, '#ffb3a8');
    if (S.msgT > 0 && S.msg && !S.over) bigText(g, S.msg, W / 2, H * .3, 26);
    if (S.over) resultCard(g, W, H, {title: '白鹭飞飞 · ' + (S.hearts <= 0 ? '飞累了' : '天黑了'), score: S.score, best: S.best, isNew: S.isNew, lines: [`捞到 ${S.fish} 条小鱼 · 飞了 ${Math.round(S.dist)} 米`]});
    else if (!S.playing) {bigText(g, '白鹭飞飞', W / 2, H * .4, 32); g.font = `15px ${FONT}`; g.fillStyle = '#fff'; g.textAlign = 'center'; g.fillText('回车开始', W / 2, H * .4 + 30);}
  }
  let T = 0;
  return {
    id: 'egret', name: '白鹭飞飞', sub: '鹭江上空飞行 · 躲桅杆和风筝线、捞小鱼', unit: '分', canvas: cv, S, key, get best() {return S.best;},
    get cols() {return cols;},   // 调试 / 测试用（只读）
    help: '按住 <b>↑</b> 或 <b>空格</b> 往上飞 · 松开滑翔下降 · <b>回车</b> 再来一局',
    frame(dt, auto) {T += dt; dt = Math.min(dt, .05); update(dt, auto && !S.playing); draw(T, auto && !S.playing);},
    setMode(mode,medal) {S.mode=mode;S.medal=medal;S.best=store.select(mode);},
    start, stop() {if (S.playing) finish(true); up = false;},
  };
}
