// 客机客舱：贴合内窗框的浅色玻璃，以及共用一个视频源的头顶小电视。
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {makePlayer, MEDIA} from './media.js?v=650';

export function makeCabinFX(THREE, cabin) {
  const oldGlass = /[?&]oldairglass(?:&|$)/.test(location.search), panes = [], frames = [], screens = [];
  const glass = new THREE.MeshBasicMaterial({color: '#daeaf0', transparent: true, opacity: .035, side: THREE.DoubleSide, depthWrite: false}); glass.userData.noToy = true;
  // 和客舱内衬的窗洞共用尺寸、曲率与排列，避免外层深色窗板在里面看起来悬浮错位。
  function pane(side, z) {const s = new THREE.Shape(), w = .15, h = .215, r = .075;
    s.moveTo(-w + r, -h); s.lineTo(w - r, -h); s.quadraticCurveTo(w, -h, w, -h + r); s.lineTo(w, h - r); s.quadraticCurveTo(w, h, w - r, h);
    s.lineTo(-w + r, h); s.quadraticCurveTo(-w, h, -w, h - r); s.lineTo(-w, -h + r); s.quadraticCurveTo(-w, -h, -w + r, -h);
    const g = new THREE.ShapeGeometry(s, 5), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {const dz = p.getX(i), y = 3.96 + p.getY(i); p.setXYZ(i, side * Math.sqrt(1.889 ** 2 - (y - 3.4) ** 2), y, z + dz);}
    g.computeVertexNormals(); return g;
  }
  if (!oldGlass) {for (let y = -15.2; y < 6.6; y += .76) {if ((y > -6 && y < -5) || (y > 2.2 && y < 3.2)) continue; for (const side of [-1, 1]) panes.push(pane(side, -y));}
    const me = new THREE.Mesh(mergeGeometries(panes), glass); me.name = '客舱透明舷窗'; cabin.add(me); for (const g of panes) g.dispose();}

  // 小屏安装在座椅上方，过道中线留空；所有屏幕共用解码器和纹理，不增加实时光源。
  const film = MEDIA.films.find(f => f.id === 'caminandes2'), player = makePlayer(THREE, {volume: 0, idleText: '机上短片 · 正在加载'});
  const shellMat = new THREE.MeshStandardMaterial({color: '#333941', roughness: .65, metalness: .1}); shellMat.userData.noToy = true;
  const screenMat = new THREE.MeshBasicMaterial({map: player.texture, toneMapped: false}); screenMat.userData.noToy = true;
  let count = 0, started = false, inside = false;
  for (let z = 15.8; z > -3; z -= 4.68) for (const x of [-.78, .78]) {
    frames.push(new THREE.BoxGeometry(.55, .32, .035).translate(x, 4.8, z)); frames.push(new THREE.BoxGeometry(.07, .14, .07).translate(x, 5.01, z));
    screens.push(new THREE.PlaneGeometry(.49, .2756).rotateY(Math.PI).translate(x, 4.8, z - .022)); count++;
  }
  const group = new THREE.Group(); group.name = '客舱头顶电视'; cabin.add(group);
  const frame = new THREE.Mesh(mergeGeometries(frames), shellMat), screen = new THREE.Mesh(mergeGeometries(screens), screenMat); group.add(frame, screen);
  for (const g of [...frames, ...screens]) g.dispose();
  document.addEventListener('visibilitychange', () => player.update(0, 0, inside && !document.hidden));
  return {
    update(dt, on) {inside = on;
      if (on && !started && film) {started = true; player.play(film); player.video.loop = true; player.video.muted = true; screenMat.map = player.texture; screenMat.needsUpdate = true;}
      player.update(dt, 0, on && !document.hidden);
    },
    info: () => ({screens: count, videoSources: started ? 1 : 0, film: film && film.title, playing: player.playing, time: player.time, readyState: player.video ? player.video.readyState : 0, muted: player.video ? player.video.muted : true, glassOpacity: oldGlass ? .22 : glass.opacity, glassPanes: oldGlass ? 0 : panes.length}),
  };
}
