// 通知去重回归：执行实际notify函数，覆盖卡片入口及缺省回退。
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const s=readFileSync(new URL('../../v2/daily.js',import.meta.url),'utf8');
const fn=s.slice(s.indexOf('  function notify('),s.indexOf('  function progress('));
for(const bonus of [false,true])for(const banner of [false,true]){
 const calls=[],ctx={toast:(...a)=>calls.push(['toast',...a]),quests:banner?{banner:(...a)=>calls.push(['banner',...a])}:null};
 const notify=new Function('ctx','let notice="";const BONUS=60;'+fn+';return notify;')(ctx);
 notify({t:'尝一份没吃过的姜母鸭',r:20},bonus);
 assert.equal(calls.length,1);assert.equal(calls[0][0],banner?'banner':'toast');
 if(banner){assert.equal(calls[0][2],'尝一份没吃过的姜母鸭');assert.equal(calls[0][3],bonus?80:20);}
}
console.log('4组通知检查通过：单条/全完成 × 卡片/降级提示，每次只发一条。');
