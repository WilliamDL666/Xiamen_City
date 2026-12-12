export const stationLabel = name => name.endsWith('站') ? name : name + '站';

// 保留一号线原有站序及任务下标。换乘边连接同名的两座实体站厅。
export function itineraries(mt, tables, start) {
  const costs = new Map([[start, { km: 0, changes: [], score: 0 }]]),
    open = new Set([start]);
  while (open.size) {
    const u = [...open].sort((a, b) => costs.get(a).score - costs.get(b).score)[0];
    open.delete(u);
    const prev = costs.get(u),
      line = mt.lines[u.no - 1],
      dist = tables[u.no - 1].KM;
    for (const v of [line.stations[u.idx - 1], line.stations[u.idx + 1], u.change]) {
      if (!v) continue;
      const change = v === u.change,
        km = prev.km + (change ? 0 : Math.abs(dist[v.idx] - dist[u.idx]));
      const changes = change ? [...prev.changes, { at: u.name, to: v.no, index: u.idx }] : prev.changes,
        score = km + changes.length * 0.9;
      if (!costs.has(v) || costs.get(v).score > score) {
        costs.set(v, { km, changes, score });
        open.add(v);
      }
    }
  }
  return costs;
}

export function routeStrip(g, w, h, { no, color, stations, here, hi, l1, l2 }) {
  g.save();
  g.scale(w / 1600, h / 240);
  const label = (text, x, y, size, ink, width, align = 'center') => {
    g.font = 'bold ' + size + 'px "Microsoft YaHei",sans-serif';
    g.textAlign = align;
    g.textBaseline = 'middle';
    g.fillStyle = ink;
    g.fillText(text, x, y, width);
  };
  const led = l1 != null,
    ink = led ? '#ffffff' : '#142c3e';
  g.fillStyle = led ? '#11283b' : '#fffefa';
  g.fillRect(0, 0, 1600, 240);
  g.fillStyle = color;
  g.beginPath();
  g.roundRect(24, 12, 78, 64, 14);
  g.fill();
  label(String(no), 63, 45, 52, 'white', 68);
  label(l1 || '厦门地铁 ' + no + ' 号线', 125, 42, 42, ink, 780, 'left');
  label(l2 || stations[0].name + '  ⇄  ' + stations.at(-1).name, 1560, 42, 32, ink, 650, 'right');
  g.fillStyle = color;
  g.fillRect(62, 115, 1476, 15);
  if (stations.length > 18) {
    g.fillStyle='#28a3ce';
    g.fillRect(62 + 1476 * 12 / (stations.length - 1), 115, 1476 / (stations.length - 1), 15);
  }
  stations.forEach((s, i) => {
    const x = 62 + (1476 * i) / (stations.length - 1),
      active = i === (here ?? hi),
      other = s.connections?.find((n) => n !== no);
    g.fillStyle = active ? '#ff6c2e' : color;
    g.beginPath();
    g.arc(x, 122, active ? 24 : 19, 0, 7);
    g.fill();
    g.fillStyle = 'white';
    g.beginPath();
    g.arc(x, 122, 11, 0, 7);
    g.fill();
    if (stations.length>18) {
      const sign = s.name + (other ? ' ⇄' : '');
      label(sign,x,i%2?213:168,24,active?'#e44916':ink,116);
      return;
    }
    const tw = Math.min(220, 1476 / (stations.length - 1) - 5);
    label(s.name, x, 170, Math.min(32, Math.max(21, tw / s.name.length)), active ? '#ed5e28' : ink, tw);
    if (active || other)
      label(active && here != null ? '本站' : '换乘 ' + other, x, 211, 22, active ? '#e7632a' : ink, tw);
  });
  g.restore();
}
