// 打工工钱的规则：同一份工每天前 3 班全额，第 4 班起打六折；每份工各算各的，过了 0 点重新算（总策划 12-17：不让人只刷一份工）
export const FULL_N = 3, CUT = .6;
export const cutPay = (full, done) => done >= FULL_N ? Math.round(full * CUT) : full;   // done：今天这份工已经做了几班
// 今天每份工做了几班，记在打工存档里（S.day = {d 第几天, n: {岗位: 班数}}）
export function shiftsOn(S, d) {
  if (!S.day || S.day.d !== d || !S.day.n || typeof S.day.n !== 'object') S.day = {d, n: {}};
  return S.day.n;
}
