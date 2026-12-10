// 附近店铺的区域边界、旧按钮、楼层和忙碌状态回归，不加载Three.js或修改存档。
import assert from 'node:assert/strict';
import {nearbyKind, mallShopEntries, nearbyShopList, nearbyShopBusy, arriveNearbyShop} from '../../v2/nearby_shops.js';
globalThis.document = {body: {classList: {contains: () => false}}, getElementById: () => null};
const base = () => ({__P: {x: 0, y: 2, z: 0, yaw: 0}, getMode: () => 'walk', ground: () => 2, blocked: () => false, POI: [], city: {chunks: []}, stalls: [], game: {consume: () => {throw Error('导航不应消费');}}});
const makeMall = () => ({Y0: 2, LV: [.7, 6.5, 12.3], toW: (x, z) => [100 - z, 200 + x], surface: (x, z, y) => Math.abs(x - 100) < 95 && Math.abs(z - 200) < 95 ? [2.7, 8.5, 14.3].filter(h => h <= y + .7).at(-1) ?? null : null,
  WALK: [{spec: {id: 'food', name: '闽南菜馆', kind: 'food'}, mx: 0, mz: 20, nx: 0, nz: -1, k: 1}, {spec: {id: 'film', name: '影城', kind: 'cinema'}, mx: 0, mz: -20, nx: 0, nz: 1, k: 2}]});
const checks = [], check = (n, fn) => {fn(); checks.push(n);};
check('吃买玩分类，不把商店全当吃', () => {assert.equal(nearbyKind('cafe'), '吃'); assert.equal(nearbyKind('market'), '买'); assert.equal(nearbyKind('cinema'), '玩');});
check('地面三家起显示，距离排序，远离商圈消失', () => {const c = base(); c.stalls = [30, 10, 20].map((x, i) => ({x, z: 0, key: '' + i, name: '店' + i, kind: i % 2})); const a = nearbyShopList(c); assert.deepEqual(a.items.map(s => s.x), [10, 20, 30]); c.__P.x = 1000; assert.equal(nearbyShopList(c).items.length, 0);});
check('稀疏街区和地底不弹出地面店', () => {const c = base(); c.stalls = [10, 20].map(x => ({x, z: 0, key: '' + x, name: '店'})); assert.equal(nearbyShopList(c).items.length, 0); c.stalls.push({x: 30, z: 0, key: '30', name: '店'}); c.__P.y = -5; assert.equal(nearbyShopList(c).items.length, 0);});
check('曾厝垵可定位的烧烤柜台不被三家门槛过滤，离开后消失', () => {const c = base(); c.workShops = {nightmarket: {counter: {x: 10, z: 0, y: 2, yaw: 0}}}; assert.equal(nearbyShopList(c).items[0].name, '阿海烧烤'); c.__P.x = 500; assert.equal(nearbyShopList(c).items.length, 0);});
check('旋转后的门位、朝向与楼层准确', () => {const c = base(); c.mixcIn = makeMall(); const s = mallShopEntries(c).find(s => s.id === 'mixc:food'); assert.equal(s.x, 81.2); assert.equal(s.z, 200); assert.equal(s.y, 8.5); assert.equal(s.floorName, 'L2'); assert.equal(s.yaw, -Math.PI / 2);});
check('人在商场只列这家商场，按三维距离排序', () => {const c = base(); c.mixcIn = makeMall(); c.__P = {x: 100, z: 200, y: 2.7}; c.stalls = [0, 1, 2].map(x => ({x: 100 + x, z: 200, key: '' + x, name: '外街'})); const s = nearbyShopList(c); assert.equal(s.zone, 'mixc'); assert.equal(s.items.length, 2); assert.equal(s.items[0].name, '闽南菜馆');});
check('真实楼层传送重置跳跃，不消费或开店', () => {const c = base(); c.mixcIn = makeMall(); c.__P = {x: 100, z: 200, y: 2.7, air: true, vy: 8}; assert(arriveNearbyShop(c, 'mixc:film')); assert.equal(c.__P.y, 14.3); assert.equal(c.__P.air, false); assert.equal(c.__P.vy, 0); assert.equal(c.__P.yaw, Math.PI / 2);});
check('区域改变后旧按钮不可跨区传送', () => {const c = base(); c.mixcIn = makeMall(); const before = {...c.__P}; assert.equal(arriveNearbyShop(c, 'mixc:film'), false); assert.deepEqual(c.__P, before);});
check('有阻挡的门位拒绝传送，不挪到楼外', () => {const c = base(); c.mixcIn = makeMall(); c.__P = {x: 100, z: 200, y: 2.7}; c.blocked = () => true; const p = {...c.__P}; assert.equal(arriveNearbyShop(c, 'mixc:film'), false); assert.deepEqual(c.__P, p);});
check('开车、营业操作、手机、票窗、小游戏让出导航', () => {for (const patch of [{getMode: () => 'drive'}, {work: {cur: () => ({})}}, {phoneUI: {open: true}}, {ticketUI: {isOpen: true}}, {mallAct: {x: {busy: () => true}}}, {fishing: {busy: () => true}}]) assert(nearbyShopBusy(Object.assign(base(), patch))); assert(!nearbyShopBusy(base()));});
check('POI无已建门面则不虚构入口；无效坐标不抛异常', () => {const c = base(); c.POI = [[0, 0, '咖啡馆', 'cafe']]; assert.equal(nearbyShopList(c).items.length, 0); c.__P.x = NaN; assert.equal(nearbyShopList(c).items.length, 0);});
console.log(JSON.stringify({passed: checks.length, checks}, null, 2));
