import {surface} from './tutorial_native.js?v=1012';

// 练习与小测各运行一个原生实例。只有正式实例能接触结算回调。
export function offerPractice(id, title, launch, leave) {
  const key = 'xm.tutorial.' + id, ui = surface(), ac = new AbortController();
  let game, current, mode = 'menu', message = '', error = '', last = '';
  function stop() {
    current = null;
    const old = game;
    game = null;
    old?.close?.();
  }
  function close() {
    if (mode === 'closed') return;
    mode = 'closed';
    ac.abort();
    ui.close();
    stop();
  }
  function quit() {
    if (mode === 'closed') return;
    close();
    leave();
  }
  function normal() {
    if (mode === 'closed' || mode === 'normal') return;
    stop();
    ui.close();
    ac.abort();
    mode = 'normal';
    game = launch(null);
  }
  function train(phase) {
    stop();
    mode = phase;
    message = error = last = '';
    ui.point(null);
    const session = current = {
      get done() { return session !== current || mode === 'done'; },
      get guide() { return mode === 'guide'; },
      quit,
      hint(text, target, step = text) {
        if (session.done || mode === 'quiz') return;
        if (step !== last) error = '';
        last = step;
        const line = error + '↓ ' + text;
        if (message !== line) ui.text(title + ' · 教程', message = line);
        ui.point(target);
      },
      retry(why) {
        if (session.done) return;
        mode = 'guide';
        error = why + '，再试一次。';
        ui.text(title + ' · 教程', error);
        message = '';
      },
      pass() {
        if (session.done) return;
        const quiz = mode === 'quiz';
        mode = 'done';
        if (document.pointerLockElement) document.exitPointerLock();
        ui.point(null);
        if (!quiz) {
          queueMicrotask(() => { if (session === current) train('quiz'); });
          return;
        }
        try { localStorage.setItem(key, '1'); } catch {}
        ui.text('学会了 · ' + title, '小测通过。点开始正式体验，也可以重练或退出。');
      }
    };
    if (phase === 'quiz') ui.text(title + ' · 小测', '独立完成一轮。做错会回到那一步练习。');
    else ui.text(title + ' · 教程', '跟着提示操作，练习不计入成绩。');
    game = launch(session);
  }
  window.addEventListener('keydown', e => {
    if (e.code === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); quit(); }
  }, {capture:true, signal:ac.signal});
  ui.button('教程', () => train('guide'));
  ui.button('开始', normal);
  ui.button('跳过', normal);
  ui.button('退出', quit);
  let learned = false;
  try { learned = localStorage.getItem(key) === '1'; } catch {}
  if (learned) ui.text(title, '你已学会，可以正式开始或重看教程。');
  else train('guide');
  return {close, get training() {return mode !== 'normal';}};
}

export function canvasBox(cv, r, scale = 1) {
  if (!r) return null;
  const b = cv.getBoundingClientRect();
  return {x:b.left+r.x*scale,y:b.top+r.y*scale,w:r.w*scale,h:r.h*scale};
}
