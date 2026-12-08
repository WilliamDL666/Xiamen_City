// 邮轮航线、弧长和统一时刻表；A/B编号兼容旧船票。
export const ROUTES = {
  A: {name: '环鼓浪屿海上观光', price: 128, deps: [600, 840, 990], drink: false, desc: '海沧大桥 → 鼓浪屿西岸 → 菽庄花园 → 皓月园',
    // 东渡 → 掉头去海沧大桥前 → 沿西港南下 → 鼓浪屿西 → 鼓浪屿南 → 皓月园 → 鹭江 → 回东渡（世界坐标 x 东、z 南）
    pts: [[-2090, -4987], [-2170, -4720], [-2320, -4470], [-2500, -4380], [-2650, -4620], [-2600, -5000], [-2420, -5330], [-2330, -5500], [-2250, -5640], [-2140, -5580], [-2170, -5350], [-2320, -5000], [-2380, -4500], [-2480, -3800], [-2650, -3000], [-3000, -2200], [-3700, -1600], [-3880, -900], [-3880, -400], [-3800, 300], [-3300, 600], [-2700, 600], [-2100, 500], [-1650, 220], [-1650, -250], [-1800, -650], [-2060, -1100], [-2380, -1700], [-2530, -2400], [-2520, -3300], [-2400, -4300], [-2300, -4700]],
    // [航点序号, 广播稿 id, 望远镜看的方向点]
    stops: [[7, 'haicang', [-2420, -5960]], [18, 'gly_west', [-2765, -178]], [21, 'shuzhuang', [-2589, 143]], [23, 'zcg', [-1835, -160]], [26, 'lujiang', [-1900, -1450]]]},
  B: {name: '鹭江夜游', price: 168, deps: [1170, 1260], drink: true, desc: '鹭江道灯火 → 双子塔 → 鼓浪屿夜景',
    // 东渡 → 海沧大桥 → 鹭江道天际线 → 双子塔前 → 鼓浪屿南 → 绕鼓浪屿西回东渡
    pts: [[-2090, -4987], [-2170, -4720], [-2320, -4470], [-2500, -4380], [-2650, -4620], [-2600, -5000], [-2420, -5330], [-2330, -5500], [-2250, -5640], [-2140, -5580], [-2170, -5350], [-2320, -5000], [-2380, -4500], [-2520, -3300], [-2530, -2400], [-2380, -1700], [-2060, -1100], [-1800, -650], [-1650, -250], [-1450, 250], [-1100, 650], [-1250, 950], [-1800, 850], [-2400, 700], [-3000, 650], [-3600, 450], [-3880, -200], [-3880, -900], [-3700, -1600], [-3000, -2200], [-2650, -3000], [-2480, -3800], [-2380, -4500], [-2300, -4700]],
    stops: [[7, 'haicang', [-2420, -5960]], [15, 'skyline', [-1800, -1750]], [20, 'twin', [-580, 470]], [23, 'gly_night', [-2765, -178]]]},
  C: {name: '金厦海域', price: 158, deps: [660, 930], drink: false,
    desc: '演武大桥 → 胡里山近海 → 金厦方向海面（厦门侧观光）',
    // 当前地图只建到厦门南岸；在已有海面航行、远眺金厦方向，不虚构金门港或登岛。
    pts: [[-2090,-4987],[-2170,-4720],[-2320,-4470],[-2500,-4380],[-2650,-4620],[-2600,-5000],[-2420,-5330],[-2330,-5500],[-2250,-5640],[-2140,-5580],[-2170,-5350],[-2320,-5000],[-2380,-4500],[-2520,-3300],[-2530,-2400],[-2380,-1700],[-2060,-1100],[-1800,-650],[-1650,-250],[-1450,250],[-1100,650],[-650,1150],[0,1550],[800,1700],[1500,1750],[1900,1800],[2000,1900],[1650,1900],[800,1850],[0,1800],[-1100,1500],[-2100,1000],[-3000,650],[-3600,450],[-3880,-200],[-3880,-900],[-3700,-1600],[-3000,-2200],[-2650,-3000],[-2480,-3800],[-2380,-4500],[-2300,-4700]],
    stops: [[21,'yanwu',[-580,470]],[24,'hulishan',[1170,1310]],[26,'jinxia',[6500,1500]]]},
};

export function prepareRoutes(routes = ROUTES) {
  for (const k in routes) {const r = routes[k], P = [r.pts[0], ...r.pts, r.pts[r.pts.length - 1]], S = [], segStart = [];
    for (let i = 1; i < P.length - 2; i++) {segStart.push(S.length); const [p0, p1, p2, p3] = [P[i - 1], P[i], P[i + 1], P[i + 2]], n = Math.max(2, Math.ceil(Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) / 8));
      for (let q = 0; q < n; q++) {const t = q / n, t2 = t * t, t3 = t2 * t; S.push([0, 1].map(j => .5 * (2 * p1[j] + (-p0[j] + p2[j]) * t + (2 * p0[j] - 5 * p1[j] + 4 * p2[j] - p3[j]) * t2 + (-p0[j] + 3 * p1[j] - 3 * p2[j] + p3[j]) * t3)));}}
    segStart.push(S.length); S.push(r.pts[r.pts.length - 1]);
    const L = [0]; for (let i = 1; i < S.length; i++) L.push(L[i - 1] + Math.hypot(S[i][0] - S[i - 1][0], S[i][1] - S[i - 1][1]));
    r.S = S; r.L = L; r.len = L[L.length - 1]; r.stopS = r.stops.map(([i]) => L[segStart[i]]);}
  return routes;
}
export const posAt = (r, s) => {const L = r.L, S = r.S; s = Math.max(0, Math.min(r.len, s)); let lo = 0, hi = L.length - 1; while (hi - lo > 1) {const m = (lo + hi) >> 1; if (L[m] <= s) lo = m; else hi = m;} const t = (s - L[lo]) / ((L[hi] - L[lo]) || 1); return [S[lo][0] + (S[hi][0] - S[lo][0]) * t, S[lo][1] + (S[hi][1] - S[lo][1]) * t];};

export const minuteOfDay = m => ((m % 1440) + 1440) % 1440;
export const hhmm = m => {m = minuteOfDay(m); return `${String(Math.floor(m / 60)).padStart(2,'0')}:${String(Math.floor(m % 60)).padStart(2,'0')}`;};
export const dayText = (at, now) => {const d = Math.floor(at / 1440) - Math.floor(now / 1440); return d === 0 ? '今天' : d === 1 ? '明天' : `第${Math.floor(at / 1440) + 1}天`;};
export function sailings(now, only, days = 2) {
  const base = Math.floor(now / 1440) * 1440, out = [];
  for (let d = 0; d < days; d++) for (const [id, r] of Object.entries(ROUTES)) if (!only || only === id)
    for (const dep of r.deps) out.push({r: id, at: base + d * 1440 + dep});
  return out.sort((a,b) => a.at - b.at);
}
export const nextDeparture = (now, only) => sailings(now, only).find(t => t.at >= now) || null;
// 真正以现有9m/s航行、包含景点停留与起停的现实分钟；按Shift快进约为六分之一。
export const duration = r => Math.ceil((r.len / 9 + r.stops.length * 40 + (r.stops.length + 1) * 36) / 60);
export function validTicket(t) {return t && ROUTES[t.r] && Number.isSafeInteger(t.at) && t.at >= 0 && ROUTES[t.r].deps.includes(minuteOfDay(t.at)) ? {...t, buffet: !!t.buffet, drink: !!t.drink} : null;}
