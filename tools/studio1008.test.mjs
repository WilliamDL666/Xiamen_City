import {test} from 'node:test';
import assert from 'node:assert/strict';
import {existsSync,readFileSync} from 'node:fs';
import {appIcon,iconURL,activityIcon,marketCover,jobCover} from '../v2/ui_icons.js';
import {mapSymbol} from '../v2/task_map.js';
import {siteArt,guideArt,spotPic} from '../v2/wave_art.js';
const root=new URL('../v2/',import.meta.url);
const source=n=>readFileSync(new URL(n,root),'utf8');
const verify=path=>{
 assert.ok(path&&existsSync(new URL(path,root)),path||'无资源');
 return path
};
test('手机桌面全部应用有独立图标，底栏同功能同图',()=>{
 const apps=source('phone_ui.js').split('const APPS = ')[1].split(';')[0];
 const keys=Array.from(apps.matchAll(/\['([^']+)',\s*'[^']+'\]/g),m=>m[1]);
 assert.equal(keys.length,33);
 assert.equal(new Set(keys.map(k=>verify(iconURL(k)))).size,33);
 const html=source('index.html');
 for(const [data,k] of [['go','xp:guide'],['qs','task'],['map','map'],['gar','garage']]){
  const url=html.split('data-'+data+'="1"')[1].match(/src="([^"]+)"/)[1];
  assert.equal(url,iconURL(k));
 }
 assert.equal(appIcon('no-such-app'),'')
});
test('去玩和运动共用标识，应对变体名称、季节天气和扩展面板',()=>{
 for(const [event,k] of Object.entries({basketballCity:'hoop',shuttleCity:'badminton',days_volley:'volley',days_picnic:'picnic',fish_yanwu:'fish',show_drones:'drones',job_waiter:'waiter',swim3:'swim',run1:'run',football:'pk'})){
  assert.equal(activityIcon(event),appIcon(k));verify(iconURL(k))
 }
 for(const k of 'sunny cloudy overcast drizzle rain storm thunder seafog stamp xp:living xp:market xp:parcel links settings'.split(' '))verify(iconURL(k));
 for(const k of 'shop food hotel med bank trans door fuel charge gov sight edu cable ferry'.split(' '))verify(mapSymbol(k));
 assert.equal(mapSymbol('__proto__'),null);
});
test('酒店同址同图，五家商超和六种老岗位均有独立插画',()=>{
 assert.equal(siteArt({art:'venue999_kempinski'}),spotPic('venue998_kempinski'));
 for(const n of ['风浪冒险乐园','日光岩','厦门文化艺术中心'])verify(guideArt({n}));
 assert.equal(new Set(['huli','wuyuan','lianban','sm','mixc'].map(k=>verify(marketCover(k)))).size,5);
 assert.equal(new Set(['cook','tour','milktea','stall','courier','waiter'].map(k=>verify(jobCover(k)))).size,6)
});
test('每项成就有可加载的图标，列表和解锁共用',()=>{
 const code=source('achv.js');
 const icons=Object.fromEntries([...code.split('const BADGES=')[1].split('};')[0].matchAll(/(\w+):'([^']+)'/g)].map(m=>[m[1],m[2]]));
 const ids=[...code.matchAll(/id: ?'(\w+)', ?cat: ?'[^']+'/g)].map(m=>m[1]);
 assert.equal(ids.length,86);
 for(const id of ids){assert.ok(icons[id],id);verify(iconURL(icons[id]))}
});
