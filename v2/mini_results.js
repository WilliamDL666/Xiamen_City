// 统一小游戏成绩；只记纪录，不发钱。奖励仍由各玩法原有接口结算。
export const MINI_RULES = {
  hoop: ['投篮机', '绿区按空格投篮，30秒；最后10秒每球3分。', '¥5一局；每分1张彩票，现金¥0'],
  hoop60: ['60秒投篮', '先锁定绿区角度，再按住空格蓄力，在绿区松开。', '免费；首次建立纪录后，首次破纪录一次¥20'],
  pk: ['点球大战', '选球门格子，按住空格蓄力后松开；换方向更容易进。', '免费；首次建立纪录后，首次破纪录一次¥20'],
  claw: ['抓娃娃', '按F投币，观看下爪；本机为运气玩法，不用移动瞄准。', '¥10一次，成功带走娃娃，活动奖金最高 ¥18'],
  bobing: ['博饼', '按F掷六颗骰子，红四点和相同点数组合决定名次。', '免费；每种饼每天1块，现金¥0'],
  shuffle: ['沙狐球', '左右移鼠标选起点，按住左键蓄力，约65%～78%松开。', '¥10一局，三回合获胜，活动奖金最高 ¥40'],
  ktv: ['KTV', '跟亮点按J或点拍，24拍后可结算本段，也可继续听整首。', '免费，只计节奏，70 分起有活动奖金'],
  piano: ['钢琴', '照谱按数字键，弹错可以接着弹，弹完8音记一次成绩。', '免费，按准确率计分，70 分起有活动奖金'],
  run: ['跑圈计时', '选400或800米，沿跑道W前进、鼠标转向，Shift冲刺。', '免费；400米、800米各限首次破纪录一次¥20'],
  dance: ['广场舞', '箭头到判定线时按相应方向键；先跟正拍，再练连击。', '免费；首次建立纪录后，首次破纪录一次¥20'],
  tea: ['功夫茶', '按提示完成五步，水位绿区松手，三杯均匀分茶。', '免费，每天最多回体三次，70 分起有活动奖金'],
};
export function loadMiniScores(storage = globalThis.localStorage) {
  try {
    const raw = JSON.parse(storage.getItem('xm.miniScores') || '{}'), out = {};
    for (const id of Object.keys(MINI_RULES)) if (Number.isFinite(raw[id]) && raw[id] >= (id === 'shuffle' ? -120 : 0)) out[id] = raw[id];
    return out;
  } catch {return {};}
}
export function miniResult(id, score, storage = globalThis.localStorage) {
  if (!Object.hasOwn(MINI_RULES, id) || !Number.isFinite(score) || score < (id === 'shuffle' ? -120 : 0)) return null;
  const all = loadMiniScores(storage), old = all[id];
  const best = Math.max(old ?? score, score); all[id] = best;
  try {storage.setItem('xm.miniScores', JSON.stringify(all));} catch (e) {console.warn('小游戏纪录未保存', e);}
  return {id, score, best, money: 0, record: old != null && score > old};
}
export function miniBill(r) {return `本局 ${r.score} 分 · 最好 ${r.best} 分 · 奖金见「生活」收支`;}
export const PIANO_SCORE = (correct, attempts) => attempts > 0 ? Math.round(100 * correct / attempts) : 0;
export const KTV_BEATS = 24, KTV_BEAT = .6, KTV_START = 3;
export function ktvHit(error) {const d = Math.abs(error); return d <= .09 ? 1 : d <= .24 ? .7 : 0;}
