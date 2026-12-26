import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { CATALOG, productArt, stockPic } from '../v2/life_catalog.js';
import { itemArt } from '../v2/item_art.js';
import { menuPicture } from '../v2/product_cards.js';
import { TYPES, STYLE_ORDER } from '../v2/decor_data.js';
import { ITEM_IMG, itemImgUrl } from '../v2/pet_breeds.js';

const root = new URL('../v2/', import.meta.url);
const read = name=>readFileSync(new URL(name,root),'utf8');
const files = new Set(readdirSync(new URL('../assets/ui/stock9/',root)));
function check(url) {
  assert.ok(url.startsWith('../assets/ui/stock9/'), '未使用统一商品图 '+url);
  assert.ok(files.has(url.split('/').pop()),'缺少 '+url);
  return url;
}
function distinct(urls) {
  assert.ok(urls.length > 0);
  assert.equal(new Set(urls.map(check)).size,urls.length);
}

test('网购与商超的货号各有独立配图，同款商品跨渠道复用',()=>{
  const shop=JSON.parse(read('data/content/shop_items.json'));
  const online=Object.values(shop).filter(Array.isArray).flat();
  const ids=new Set([...online,...CATALOG].map(o=>o.id));
  distinct([...ids].map(productArt));
  for(const o of CATALOG){
    assert.equal(o.pic,productArt(o.id));
    assert.ok(!o.modelPic.includes('/stock9/'));
  }
  distinct(Object.keys(ITEM_IMG).map(itemImgUrl));
  distinct([...Object.keys(TYPES),...STYLE_ORDER].map(id=>stockPic('dk_'+id)));
  assert.equal(productArt('unknown_asset'),'');
});
test('夜市 14 个摊位按菜名和短码取到同一张图',()=>{
  const list=read('market_carts.js').split('const nightOffers=[')[1].split('];')[0];
  const dishes=Array.from(list.matchAll(/\['([^']+)','([^']+)',\d+,/g),m=>[m[1],'zeng_'+m[2]]);
  assert.equal(dishes.length,14);
  distinct(dishes.map(([name,id])=>{
    assert.equal(itemArt(id),itemArt('',name),name);
    return itemArt(id);
  }));
  assert.equal(menuPicture('','麦乐鸡 5 块'),menuPicture('','麦乐鸡5块'));
  assert.equal(itemArt('scm'),itemArt('zeng_noodle'));
});
test('五缘湾六间饮品店及各酒店餐厅菜单按菜名配图',()=>{
  const specials=read('wuyuan_wharf.js').split('const specials=[')[1].split('];')[0];
  const drinks=Array.from(specials.matchAll(/\['\w+','([^']+)',\d+,\d+\]/g),m=>m[1]);
  assert.equal(drinks.length,18);
  distinct(drinks.map(n=>menuPicture('',n)));
  const inns=Array.from(read('kempinski_decor.js').matchAll(/food:\[\['([^']+)',\d+,\d+\],\['([^']+)',/g),m=>[m[1],m[2]]).flat();
  assert.equal(inns.length,8);
  distinct(inns.map(n=>menuPicture('',n)));
  const buffet=read('stay_dining.js').split('export const dining={')[1].split('};')[0];
  const counters=Array.from(buffet.matchAll(/\['([^']+)','([^']+)','([^']+)'\]/g),m=>m.slice(1)).flat();
  assert.equal(counters.length,15);
  distinct(counters.map(n=>menuPicture('',n)));
});
