// 设计依据：现有 three.js 桌面游戏、米白/深墨色 DOM 覆盖层、简体中文、沿用静音设置。
// 真实面板提供只在训练实例存在的状态适配器；练习和小测从不调用正式工资回调。
const copy = (v) => JSON.parse(JSON.stringify(v));
const learned = (id) => {
  try {
    return localStorage.getItem('xm.tutorial.' + id) === '1';
  } catch {
    return false;
  }
};

export function surface() {
  const el = document.createElement('section');
  el.className = 'skillLesson';
  el.style.cssText =
    'position:fixed;z-index:150;right:14px;top:14px;width:min(405px,60vw);box-sizing:border-box;background:var(--ui-cream,#fff8ec);color:var(--ui-ink,#354853);border:3px solid var(--ui-rim2,#dac5a6);border-radius:18px;padding:12px 16px;font:14px/1.6 var(--ui-font,sans-serif);box-shadow:0 4px 0 #0002';
  el.innerHTML = '<b></b><p style="margin:5px 0"></p><nav style="display:flex;gap:8px"></nav>';
  const ring = document.createElement('div');
  ring.style.cssText =
    'position:fixed;z-index:149;pointer-events:none;border:4px solid #b55b25;border-radius:14px;box-shadow:0 0 0 4px #fff8;display:none';
  el.onpointerdown = (e) => e.stopPropagation();
  document.body.append(el, ring);
  return {
    el,
    ring,
    close() {
      el.remove();
      ring.remove();
    },
    text(title, text) {
      el.querySelector('b').textContent = title;
      el.querySelector('p').textContent = text;
    },
    button(text, f) {
      const b = document.createElement('button');
      b.textContent = text;
      b.style.cssText =
        'font:inherit;font-weight:700;min-height:40px;border:2px solid var(--ui-rim2,#dac5a6);border-radius:10px;background:var(--ui-cream2,#fff0d7);color:var(--ui-ink,#354853);padding:5px 10px;cursor:pointer';
      b.onclick = f;
      el.querySelector('nav').append(b);
      return b;
    },
    point(target) {
      let r = typeof target === 'function' ? target() : target;
      if (typeof r === 'string') r = document.querySelector(r);
      if (r?.getBoundingClientRect) r = r.getBoundingClientRect();
      if (!r) {
        ring.style.display = 'none';
        return;
      }
      Object.assign(ring.style, {
        display: 'block',
        left: r.x - 5 + 'px',
        top: r.y - 5 + 'px',
        width: Math.max(25, r.width ?? r.w ?? 45) + 'px',
        height: Math.max(25, r.height ?? r.h ?? 45) + 'px',
      });
    },
  };
}
// 公共接口：steps [{text,target,check}]，check 返回 true 才推进，字符串表示错误重试。
export function runTutorial(id, steps) {
  const ui = surface();
  let index = 0,
    frame = 0,
    closed = false;
  let resolve;
  const promise = new Promise((r) => (resolve = r));
  function close(ok = false) {
    if (closed) return;
    closed = true;
    cancelAnimationFrame(frame);
    ui.close();
    resolve(ok);
  }
  ui.button('退出教程', () => close(false));
  function tick() {
    if (closed) return;
    const s = steps[index];
    if (!s) {
      close(true);
      return;
    }
    const result = s.check?.();
    if (result === true) {
      index++;
    } else {
      ui.text('教程 · ' + (index + 1) + ' / ' + steps.length, typeof result === 'string' ? result : s.text);
      ui.point(s.target);
    }
    frame = requestAnimationFrame(tick);
  }
  frame = requestAnimationFrame(tick);
  return {
    close,
    promise,
    get step() {
      return index;
    },
  };
}
export function offerKitchenLesson(id, opts, launch) {
  const ui = surface(),
    key = 'xm.tutorial.' + id;
  let native = null,
    raf = 0,
    closed = false,
    mode = '',
    index = 0,
    checkpoint = null,
    retry = '';
  const events = new AbortController();
  const finish = () => {
    if (closed) return;
    closed = true;
    events.abort();
    cancelAnimationFrame(raf);
    native?.close();
    native = null;
    ui.close();
    opts.onEnd?.({ training: true, quit: true, served: 0, tips: 0 });
  };
  const stopNative = () => {
    cancelAnimationFrame(raf);
    native?.close();
    native = null;
  };
  const normal = () => {
    stopNative();
    events.abort();
    ui.close();
    mode = 'normal';
    native = launch({ ...opts, _lesson: true, training: false });
  };
  const train = () => {
    stopNative();
    mode = 'guide';
    index = 0;
    retry = '';
    native = launch({
      ...opts,
      _lesson: true,
      training: true,
      upgrades: [],
      onCustomer: () => {},
      toast: () => {},
      onEnd: finish,
    });
    checkpoint = copy(native.lesson.read());
    loop();
  };
  window.addEventListener(
    'keydown',
    (e) => {
      if (e.code === 'Escape') {
        e.stopImmediatePropagation();
        e.preventDefault();
        finish();
      }
    },
    { capture: true, signal: events.signal },
  );
  // 在真实面板处理动作之前拦住误点，拖动和松开仍由游戏判定。
  window.addEventListener(
    'pointerdown',
    (e) => {
      if (!native || ui.el.contains(e.target) || e.target.tagName !== 'CANVAS') return;
      if (mode === 'done') return e.stopImmediatePropagation();
      const step = native.lesson.steps[index],
        r = step?.start?.() || step?.target?.();
      if (
        !r ||
        e.clientX < r.x - 5 ||
        e.clientX > r.x + r.w + 5 ||
        e.clientY < r.y - 5 ||
        e.clientY > r.y + r.h + 5
      ) {
        e.stopImmediatePropagation();
        mode = 'guide';
        retry = '再试一次 · ' + (step?.text || '');
      }
    },
    { capture: true, signal: events.signal },
  );
  ui.button('教程', train);
  ui.button('开始', normal);
  ui.button('跳过', normal);
  ui.button('退出', finish);
  function loop() {
    if (closed || !native || mode === 'normal') return;
    const a = native.lesson,
      s = a.read(),
      steps = a.steps,
      step = steps[index];
    if (!step) {
      if (mode === 'guide') {
        stopNative();
        mode = 'quiz';
        index = 0;
        native = launch({
          ...opts,
          _lesson: true,
          training: true,
          upgrades: [],
          onCustomer: () => {},
          toast: () => {},
          onEnd: finish,
        });
        checkpoint = copy(native.lesson.read());
        ui.text('小测 · 自己完整做一单', '照订单完成一单，做错会回到对应步骤练习。');
      } else {
        try {
          localStorage.setItem(key, '1');
        } catch {}
        // 保留最后一帧，直到退出、重练或正式开始。
        mode = 'done';
        ui.text('学会了', '完整一单小测通过。点开始正式上班，也可随时重看教程。');
        ui.ring.style.display = 'none';
        return;
      }
    } else {
      const error = step.error?.(s) || (s.noteBad ? s.note : '');
      if (error) {
        a.restore(copy(checkpoint));
        mode = 'guide';
        retry = error + ' · ' + step.text;
      } else if (step.check(s)) {
        index++;
        checkpoint = copy(a.read());
        retry = '';
      }
      if (mode === 'guide') {
        ui.text(
          '教程 · ' + Math.min(index + 1, steps.length) + ' / ' + steps.length,
          retry || '↓ ' + (steps[index]?.text || '完成，准备小测'),
        );
        ui.point(steps[index]?.target);
      } else ui.point(null);
    }
    raf = requestAnimationFrame(loop);
  }
  ui.text(
    '操作练习',
    '教程不扣体力、不计工资、不限完成时间。' +
      (learned(id) ? '你已学会，可以再练习。' : '首次默认进入教程。'),
  );
  if (!learned(id))
    queueMicrotask(() => {
      if (!closed && mode === '') train();
    });
  return {
    close() {
      closed = true;
      events.abort();
      cancelAnimationFrame(raf);
      native?.close();
      ui.close();
    },
    get training() {
      return mode !== 'normal';
    },
  };
}
export function kitchenAdapter(id, S, layout, sideReady) {
  const box = (name) => () => layout(name),
    st = (text, name, check, error) => ({ text, target: box(name), check, error });
  let steps;
  if (id === 'milktea')
    steps = [
      st('点左上角小票选单', 'ticket', (s) => !!s.sel),
      st(
        '按订单拿中杯',
        'cup',
        (s) => !!s.cup,
        (s) => (s.cup && s.cup.size !== 0 ? '杯型不对' : ''),
      ),
      st(
        '按住奶茶茶底，倒到茶刻度线松手',
        'tea',
        (s) => s.cup?.fill >= 0.6 && s.cup?.fill <= 0.8 && s.pourJar < 0,
        (s) => (s.cup && (s.cup.tea > 0 || s.cup.fill > 0.8) ? '茶底或茶量不对' : ''),
      ),
      st(
        '点糖浆一次：半糖',
        'sugar',
        (s) => s.cup?.sugar === 1,
        (s) => (s.cup?.sugar > 1 ? '糖多了' : ''),
      ),
      st(
        '点冰桶一次：少冰',
        'ice',
        (s) => s.cup?.ice === 1,
        (s) => (s.cup?.ice > 1 ? '冰多了' : ''),
      ),
      st(
        '点珍珠一次',
        'top',
        (s) => s.cup?.top.join() === '0',
        (s) => (s.cup?.top.some((x) => x !== 0) || s.cup?.top.length > 1 ? '小料不对' : ''),
      ),
      st('点雪克杯，把饮料放进去', 'shake', (s) => s.cup?.inShaker),
      st('按住杯身左右摇，在绿色区间累计 3 秒', 'held', (s) => s.cup?.shake >= 1),
      st('点封口机封口', 'seal', (s) => s.cup?.sealed),
      {
        ...st(
          '把封好的杯子拖到出杯口',
          'serve',
          (s) => s.served > 0 && s.satisfied > 0,
          (s) => (s.served > s.satisfied ? '这一杯没有按单做好' : ''),
        ),
        start: box('held'),
      },
    ];
  else if (id === 'cook')
    steps = [
      st('点左上角订单篮', 'ticket', (s) => !!s.sel),
      st('点油面，放进漏勺', 'noodle', (s) => s.slots.some((x) => x.items.some((y) => y.kind === 'noodle'))),
      st('点订单里的鸭血配料', 'top', (s) =>
        s.slots.some((x) => x.items.some((y) => y.kind === 'top' && y.idx === 2)),
      ),
      st('点装好料的漏勺，放进汤锅烫熟', 'slot', (s) => s.slots.some((x) => x.cooking)),
      st(
        '看熟度条，两样都刚好时点漏勺捞起',
        'slot',
        (s) => !!s.bowl?.items.length,
        (s) => (s.bowl && !s.bowl.good ? '捞早或烫老了' : ''),
      ),
      st('点汤勺浇汤', 'soup', (s) => s.bowl?.soup),
      st('点葱花', 'scallion', (s) => s.bowl?.scallion),
      st(
        '点出餐铃交付完整一碗',
        'serve',
        (s) => s.served > 0 && s.satisfied > 0,
        (s) => (s.served > s.satisfied ? '火候不合格' : ''),
      ),
    ];
  else
    steps = [
      st('把鱿鱼串从托盘拖到烤炉空位', 'tray', (s) => s.slots.some(Boolean)),
      st(
        '第一面金黄后点串翻面',
        'slot',
        (s) => s.slots.some((x) => x?.flipped),
        (s) => (s.slots.some((x) => x?.flipped && !sideReady(x)) ? '第一面还没金黄' : ''),
      ),
      st('把酱刷拖到串上', 'sauce', (s) => s.slots.some((x) => x?.sauce)),
      st('把辣椒罐拖到串上', 'chili', (s) => s.slots.some((x) => x?.chili)),
      {
        ...st(
          '两面都金黄后，把串拖到右边出餐盘',
          'serve',
          (s) => s.served > 0 && s.satisfied > 0,
          (s) => (s.served > s.satisfied ? '火候或调料不对' : ''),
        ),
        start: box('slot'),
      },
    ];
  return {
    steps,
    read: () => S,
    restore: (s) => {
      Object.assign(S, s);
      S.noteBad = false;
      S.drag = null;
      S.tool = null;
      S.pourJar = -1;
      S.shakeHold = false;
      S.noteT = 0;
    },
  };
}
