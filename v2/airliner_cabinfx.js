// 客舱不再叠加玻璃面；每隔四排安装一组小电视，前后组播放不同动画。
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {makePlayer, MEDIA} from './media.js?v=1012';

export function makeCabinFX(THREE, cabin, layout) {
  const frames = [], groups = [], channels = ['caminandes2', 'wingit'].map(id => ({film: MEDIA.films.find(f => f.id === id), player: makePlayer(THREE, {volume: 0, idleText: '机上短片 · 正在加载'}), geos: [], rows: [], started: false}));
  const shellMat = new THREE.MeshStandardMaterial({color: '#333941', roughness: .65, metalness: .1}); shellMat.userData.noToy = true;
  let count = 0, inside = false;
  // 每组两块屏幕分别位于座椅上方；按真实排距定位，过道中线留空。
  for (let row = 1; row <= layout.ROWS; row += 4) {
    const channel = channels[groups.length % channels.length], z = -(layout.ROW1 + (row - 1) * layout.PITCH) + .9;
    groups.push({row, z, film: channel.film.title}); channel.rows.push(row);
    for (const x of [-.621,.621]) {
      frames.push(new THREE.BoxGeometry(.55, .32, .035).translate(x, 4.8, z)); frames.push(new THREE.BoxGeometry(.07, .26, .07).translate(x, 5.06, z));
      channel.geos.push(new THREE.PlaneGeometry(.49, .2756).rotateY(Math.PI).translate(x, 4.8, z - .022),
        new THREE.PlaneGeometry(.49, .2756).translate(x,4.8,z+.022)); count++;
    }
  }
  const group = new THREE.Group(); group.name = '客舱头顶电视'; cabin.add(group);
  const frame = new THREE.Mesh(mergeGeometries(frames), shellMat); frame.name = '客舱电视外壳'; group.add(frame); for (const g of frames) g.dispose();
  channels.forEach((c, i) => {c.mat = new THREE.MeshBasicMaterial({map: c.player.texture, toneMapped: false}); c.mat.userData.noToy = true;
    const paper=document.createElement('canvas');paper.width=512;paper.height=288;
    const g=paper.getContext('2d'), sky=g.createLinearGradient(0,0,0,288);
    sky.addColorStop(0,i?'#055890':'#18559f');sky.addColorStop(1,i?'#32cabb':'#f8a56b');
    g.fillStyle=sky;g.fillRect(0,0,512,288);g.fillStyle='#fff8e9';
    g.beginPath();g.arc(406,60,34,0,Math.PI*2);g.fill();
    g.font='bold 44px Microsoft YaHei';g.fillText(i?'欢迎乘机':'厦门 · 云端',35,130);
    g.font='23px sans-serif';g.fillText(i?'WELCOME ABOARD':'XIAMEN   /   IN FLIGHT',36,175);
    for(let j=0;j<14;j++){g.fillStyle=j%2?'#1379a6':'#19659c';g.fillRect(j*40,195+(j*53)%65,40,95);}
    c.idle=new THREE.CanvasTexture(paper);c.idle.colorSpace=THREE.SRGBColorSpace;c.mat.map=c.idle;
    const screen = new THREE.Mesh(mergeGeometries(c.geos), c.mat); screen.name = '客舱电视画面_' + i; screen.userData.rows = c.rows.slice(); group.add(screen); for (const g of c.geos) g.dispose(); c.geos.length = 0;
  });
  document.addEventListener('visibilitychange', () => {for (const c of channels) c.player.update(0, 0, inside && !document.hidden);});
  return {
    update(dt, on) {inside = on;
      for (const c of channels) {if (on && !c.started) {c.started = true; c.player.play(c.film); c.player.video.loop = true; c.player.video.muted = true; c.mat.map = c.player.texture; c.mat.needsUpdate = true;}
        c.player.update(dt, 0, on && !document.hidden);
        c.mat.map=c.player.video?.readyState>=2 && c.player.time>2.42?c.player.texture:c.idle;
      }
    },
    info: () => ({screens: count, rowInterval: 4, groups: groups.map(g => ({...g})), videoSources: channels.filter(c => c.started).length, glassPanes: 0,
      channels: channels.map(c => ({film: c.film.title, rows: c.rows.slice(), playing: c.player.playing, time: c.player.time, readyState: c.player.video ? c.player.video.readyState : 0, muted: c.player.video ? c.player.video.muted : true})),
    }),
  };
}
