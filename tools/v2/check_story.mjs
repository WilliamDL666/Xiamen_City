// 检查主线剧本（总策划 12-17）：node tools/v2/check_story.mjs
// 地点要在导览里，事件要真有人发，编号不重复，台词不超长。「待做」的事件只提醒，不算错
import {readFileSync, readdirSync} from 'node:fs';
const R = new URL('../../v2/', import.meta.url), D = JSON.parse(readFileSync(new URL('data/content/story.json', R), 'utf8'));
const src = readdirSync(R).filter(f => f.endsWith('.js')).map(f => readFileSync(new URL(f, R), 'utf8')).join('\n');
const guide = readFileSync(new URL('guide.js', R), 'utf8'), TODO = new Set(['trade_trip', 'trade_contract', 'play_done', 'life_place']);
const bad = [], todo = new Set(), ids = new Set(), place = n => n && !guide.includes(`['${n}'`) && bad.push('导览里没有：' + n);
const goal = (g, id) => {
  if (g.of) return g.of.forEach(x => goal(x, id));
  place(g.at);
  if (g.k === 'talk' && !D.who[g.who]) bad.push(id + ' 没有这个人 ' + g.who);
  if (g.k === 'ev' && !new RegExp(`emit\\??\\.?\\(\\s*'${g.ev}'`).test(src)) TODO.has(g.ev) ? todo.add(g.ev) : bad.push(id + ' 没人发事件 ' + g.ev);
};
for (const c of D.chapters) {
  place(c.card);
  for (const s of c.steps) {
    if (ids.has(s.id)) bad.push('编号重复 ' + s.id); ids.add(s.id);
    if (!D.who[s.who]) bad.push(s.id + ' 没有这个人'); place(s.at); goal(s.g, s.id);
    if (s.say.length > 60 || s.done.length > 40) bad.push(`${s.id} 台词太长 ${s.say.length}/${s.done.length}`);
    if (!(s.r > 0)) bad.push(s.id + ' 没奖励');
  }
  if (!c.steps.at(-1).end) bad.push(c.id + ' 没有章末场面');
}
console.log(`${D.chapters.length} 章 ${ids.size} 步；待做的事件：${[...todo].join('、') || '无'}`);
if (bad.length) {console.error(bad.join('\n')); process.exit(1);}
console.log('剧本检查通过');
