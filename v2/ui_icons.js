// 手机、导览、工具栏与画布标注共用的图标表。每张是单独的小图，按需加载。
const row=(prefix,keys)=>Object.fromEntries(keys.split(' ').map((key,i)=>[key,prefix+i]));
const icons={
 ...row('d','action lenses links play xp:market xp:call xp:parcel xp:living pin photos bag decor sport bus metro news'),
 ...row('g','tune pet palette motions firstPerson thirdPerson med hotel net office flight lotus swan yacht edu ferris'),
 ...row('h','job work clock task wallet map stamp food garage xp:avatar xp:idcard homes eshop biz trade achv'),
 ...row('i','settings fly walk car scooter phone star day dusk night sandbox sound mute compass wheel controller'),
 ...row('j','cloudy overcast drizzle storm seafog cable ferry lift help lock bank gov fuel charge door direction'),
 ...row('k','bobing cat_find cinema claw cruise dance drones drop fireworks fish fountain heli hoop ktv nightmarket obs'),
 ...row('l','piano pk run beach shuffle swim tea xmu_furong xmu_jiannan xmu_tour cook courier milktea stall waiter tour'),
 ...row('m','appl cat collect daily music plant reno snack cart kite badminton volley florist picnic book coin'),
 ...row('v','chopsticks hotpot oyster takeout mailbox bridge sailboat teddy cup nightFlight catHeart feather rod reef popcorn camera'),
 ...row('n','pause slow resume fast dawn sparkle stamina lantern wave block apartment skyline passport sight headphones stop')
};
const aliases={
 'xp:guide':'compass',home:'xp:living',shop:'eshop',trans:'bus',other:'pin',
 dist:'fly',comm:'block',peak:'dawn',hill:'plant',water:'wave',isl:'sandbox',res:'apartment',sea:'yacht',furniture:'decor',sunny:'day',rain:'drizzle',thunder:'storm',
 basketballCity:'hoop',hoop60:'hoop',basketball:'hoop',shuttleCity:'badminton',shuttle:'badminton',football:'pk',
 xmu_furong_lake:'xmu_furong',xmu_lecture:'edu',pond:'fish',sing:'ktv',paint:'palette',garden:'plant'
};
export const wavePic=id=>'../assets/ui/'+(/^[h-nr-v]\d+$/.test(id)?'studio8':'wave7')+'/'+id+'.jpg?v=1012';
const shops={huli:'u0',wuyuan:'u1',lianban:'u2',sm:'u3',mixc:'u4'};
const jobs={waiter:'u5',tour:'u6',courier:'u7',cook:'u8',milktea:'u9',stall:'u10'};
export const marketCover=id=>wavePic(shops[id]||'t11');
export const jobCover=id=>Object.hasOwn(jobs,id)?wavePic(jobs[id]):null;
export function iconURL(key){
 const name=Object.hasOwn(aliases,key)?aliases[key]:key;
 return Object.hasOwn(icons,name)?wavePic(icons[name]):null;
}
export function appIcon(key){
 const src=iconURL(key);
 return src?'<img class="isle-icon" alt="" src="'+src+'">':'';
}
export function activityIcon(id,label){
 const key=String(id).replace(/^(show|job|days)_/,'').replace(/^fish_.+/,'fish').replace(/^(run|swim)\d+$/,'$1');
 return appIcon(key)||appIcon({'🏸':'badminton','🏀':'hoop','⚽':'pk','🏊':'swim','🏃':'run'}[label]||'controller');
}
export function guideGroup(cat){
 return appIcon(cat.startsWith('地铁')?'metro':({
  '鼓浪屿':'piano','城市活动':'kite','老城 · 鹭江':'lantern','厦大 · 南普陀':'edu',
  '海边 · 环岛路':'beach','城区':'fly','海上':'cruise'
 })[cat]||'compass');
}
