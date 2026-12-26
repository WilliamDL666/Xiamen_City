// 去玩记录只来自实际互动/完成事件；传送和打开菜单不计次数。纯规则可独立验收。
import {loadMiniScores} from './mini_results.js?v=872';
const KEY = 'xm.playHistory';
const number = v => typeof v === 'number' && Number.isFinite(v) && v >= 0;
export function cleanHistory(raw) {
  const out = {};
  for (const [id, value] of Object.entries(raw && typeof raw === 'object' ? raw : {})) {
    if (!/^[a-z][a-z0-9_]*$/.test(id) || !value || typeof value !== 'object') continue;
    const best = {};
    for (const [key, score] of Object.entries(value.best || {})) if (/^[a-z0-9_]+$/.test(key) && (number(score) || (id === 'shuffle' && Number.isFinite(score) && score >= -120))) best[key] = score;
    out[id] = {count: number(value.count) ? Math.floor(value.count) : 0, best};
  }
  return out;
}
export function recordPlay(history, id, result = {}) {
  if (!/^[a-z][a-z0-9_]*$/.test(id || '')) return false;
  const row = history[id] || (history[id] = {count: 0, best: {}});
  if (result.count !== false) row.count++;
  if (number(result.score) || (id === 'shuffle' && Number.isFinite(result.score) && result.score >= -120)) {
    const key = result.key || 'score', old = row.best[key];
    row.best[key] = old == null ? result.score : result.lower ? Math.min(old, result.score) : Math.max(old, result.score);
  }
  return true;
}
const NIGHT = {show_fireworks: 100, nightmarket: 95, sea: 90, cruise: 85, show_drones: 80, fountain: 75, ferris: 65};
const DAY = {sea: 100, ferry: 95, cable: 90, fish_yanwu: 85, flight: 80, run: 75, ferris: 70};
const tie = (id, day) => [...id].reduce((n, ch) => (n * 31 + ch.charCodeAt(0)) >>> 0, (day + 1) * 2654435761);
export function recommendPlay(items, history, minutes) {
  const time = ((minutes % 1440) + 1440) % 1440, night = time >= 1140 || time < 360, day = Math.floor(minutes / 1440), weights = night ? NIGHT : DAY;
  const available = items.filter(a => !a.hidden && a.available !== false);
  const accessible = available.filter(a => !a.state?.needHome), pool = accessible.length >= 3 ? accessible : available;
  const rank = a => [(history[a.id]?.count || 0) === 0 ? 1 : 0, weights[a.id] || 0, a.state?.open === false ? 0 : 1, tie(a.id, day)];
  return [...pool].sort((a, b) => {const x = rank(a), y = rank(b); for (let i = 0; i < x.length; i++) if (x[i] !== y[i]) return y[i] - x[i]; return a.id.localeCompare(b.id);}).slice(0, 3).map(a => ({...a,
    reason: `${(history[a.id]?.count || 0) ? '再去玩一次' : '还没玩过'} · ${weights[a.id] ? (night ? '适合夜晚' : '适合白天') : '换个玩法'}`}));
}
export function makePlayHistory(ctx) {
  let history;
  try {history = cleanHistory(JSON.parse(localStorage.getItem(KEY) || '{}'));} catch {history = {};}
  const add = (id, result) => {if (!recordPlay(history, id, result)) return; try {localStorage.setItem(KEY, JSON.stringify(history));} catch (e) {console.warn('去玩记录未保存', e);} };
  const listen = (event, fn) => ctx.on?.(event, fn);
  for (const [event, id] of Object.entries({ferry: 'ferry', cable: 'cable', cruise_voyage: 'cruise', sea_trip: 'sea', flight_tour: 'flight', ferris_ride: 'ferris', movie_done: 'cinema', show_fw: 'show_fireworks', show_dr: 'show_drones', cat_play: 'cat'})) listen(event, () => add(id));
  listen('metro_ride', r => {if (r?.sea) add('metro');});
  listen('fish_catch', r => {if (['lujiang', 'yanwu', 'seaworld'].includes(r?.spot)) add('fish_' + r.spot);});
  listen('cat_feed', () => add(ctx.pet?.adopted() ? 'cat' : 'cat_find'));
  listen('home', id => {if (['piano', 'bobing0', 'ktv'].includes(id)) add(id === 'bobing0' ? 'bobing' : id);});
  listen('mini_replay', r => {if (r?.id === 'piano') add('piano');});
  listen('job_shift', r => {if (['milktea', 'cook', 'waiter', 'courier', 'tour', 'stall'].includes(r?.id)) add('job_' + r.id, {score: r.stars});});
  listen('play_result', r => {if (['tea', 'shuffle', 'ktv', 'piano', 'bobing'].includes(r?.id) && !r.quit) add(r.id, {score: r.score, count: !['ktv', 'piano', 'bobing'].includes(r.id)});});
  listen('sport', r => {
    if (!r) return;
    if (r.id === 'run' || r.id === 'swim') {if ((r.id === 'run' ? [400, 800] : [50, 100]).includes(r.dist) && number(r.time)) add(r.id, {score: r.time, key: String(r.dist), lower: true});}
    else if (r.id === 'hoop') add('hoop60', {score: r.score});
    else if (r.id === 'pk') add('pk', {score: r.goals});
    else if (r.id === 'dance') add('dance', {score: r.score});
  });
  // 世茂公开状态只提供开局状态和各机最高分；记录真正投币开局，不包装/替换别人的互动函数。
  let mallGame = null, dropping = false, fountainShow = null, fountainSong = null, fountainWatch = 0, fountainDuration = 0;
  const inside = {}, dwell = {};
  function visit(id, active, dt) {if (!active) {inside[id] = false; dwell[id] = 0; return;} dwell[id] = (dwell[id] || 0) + dt; if (!inside[id] && dwell[id] >= 2) {inside[id] = true; add(id);}}
  (ctx.onFrame = ctx.onFrame || []).push(dt => {
    const game = ctx.mallMore?.state().game || null;
    if (game !== mallGame && ['hoop', 'claw'].includes(game)) add(game);
    mallGame = game;
    const drop = !!ctx.towerA?.state().drop; if (drop && !dropping) add('drop'); dropping = drop;
    const P = ctx.__P, walking = ctx.getMode?.() === 'walk', obs = ctx.towerA?.FL.find(f => f.k === 'obs');
    const xy = P && ctx.towerA?.W2L(P.x, P.z);
    visit('obs', walking && obs && xy && Math.abs(P.y - obs.y) < 3 && Math.hypot(xy[0] - obs.c[0], xy[1] - obs.c[1]) < 25, dt);
    visit('nightmarket', walking && P && ctx.workShops?.nightmarket?.open() && Math.hypot(P.x - 3022, P.z - 1546) < 95, dt);
    const F = ctx.fountain?.F;
    if (fountainShow && (F?.show !== fountainShow || F?.song !== fountainSong) && fountainWatch >= fountainDuration * .8 && fountainDuration > 0) add('fountain');
    fountainShow = F?.show; fountainSong = F?.song; fountainWatch = F?.songWatch || 0; fountainDuration = F?.song?.dur || 0;
  });
  function get(id) {
    const row = history[id] || {count: 0, best: {}}, best = {...row.best}; let count = row.count;
    const sport = ctx.sport?.state(), keys = {run: ['run400', 'run800'], swim: ['swim50', 'swim100'], hoop60: ['hoop60'], pk: ['pk'], dance: ['dance']}[id];
    if (sport && keys) {count = Math.max(count, keys.reduce((n, k) => n + (sport.cnt[k] || 0), 0)); for (const k of keys) {const v = sport.best[k]; if (number(v)) best[id === 'run' || id === 'swim' ? k.replace(id, '') : 'score'] = v;}}
    if (id.startsWith('job_')) {const job = ctx.work?.jobs().find(j => j.id === id.slice(4)); if (job) {count = Math.max(count, job.shifts || 0); if (job.shifts) best.score = job.best;}}
    if (id === 'hoop') {const scores = (ctx.mallMore?.HOOP || []).map(h => h.best).filter(number); if (scores.length) best.score = Math.max(best.score || 0, ...scores);}
    const mini = loadMiniScores()[id]; if (mini != null) best.score = Math.max(best.score ?? mini, mini);
    return {count, best};
  }
  return {get, snapshot: () => Object.fromEntries(Object.keys(history).map(id => [id, get(id)]))};
}
export function playBestText(id, row) {
  const b = row.best;
  if (id === 'run' || id === 'swim') return Object.entries(b).map(([dist, time]) => `${dist}米 ${time.toFixed(1)}秒`).join(' · ');
  if (b.score == null) return ['tea', 'shuffle', 'ktv', 'piano', 'bobing', 'claw', 'hoop', 'hoop60', 'pk', 'dance'].includes(id) ? '最好成绩：暂无' : '';
  return `最好 ${b.score}${id.startsWith('job_') ? ' 星' : id === 'pk' ? ' 球' : ' 分'}`;
}
