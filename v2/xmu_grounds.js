import {basketballArea,stadium} from './yanwu_plan.js?v=1012';
// 厦大楼群轴线同 jg_songen.json。地面、植被留白和玩家脚下用同一套坐标。
const c=Math.cos(.4014),s=Math.sin(.4014);
const qs=new URLSearchParams(location.search);
export const newSquare=!(qs.has('oldxmu')||qs.has('oldjiageng'));
export const fromSongen=(u,v)=>[221+u*c-v*s,341+u*s+v*c];
export const toSongen=(x,z)=>[(x-221)*c+(z-341)*s,(z-341)*c-(x-221)*s];
export function inner(v){return 23.35+Math.max(0,Math.min(1,(Math.abs(v)-31)/7))*24.65;}
export function bank(v){return 104.15-.00356*v*v;}
export function marbleSquare(u,v,m=0){
  return Math.abs(v)<=54+m&&u>=inner(v)-m&&u<=bank(v)+m;
}
export const newSportsGround=!qs.has('oldxmu')&&!qs.has('oldyanwufield');
export const palmDrive=!qs.has('oldxmu')&&!qs.has('oldpalmwalk');
export const newFurong=!qs.has('oldxmu')&&!qs.has('oldxmudetail')&&!qs.has('oldfurong');
export const driveLine=x=>429.5+x*(x<0?.516:.495);
import {onXianchang} from './curb_clear.js?v=1012';
// 室内与校道路树分时加载，先按同一处轴线为舞台、柱廊和正门台阶留出树冠宽度。
export const jiannanPlan={c:[292.11,656.26],face:-.192};
const cf=Math.cos(jiannanPlan.face),sf=Math.sin(jiannanPlan.face);
export function clearJiannan(x,z){
  const dx=x-jiannanPlan.c[0],dz=z-jiannanPlan.c[1];
  if(Math.abs(dx)>40||Math.abs(dz)>44||qs.has('oldxmu'))return false;
  const u=Math.abs(dx*cf-dz*sf),v=dx*sf+dz*cf;
  return v>=-30&&((u<29.4&&v<33)||(u<24.2&&v<37.3)||(u<14.8&&v<40));
}
export function plazaTree(x,z){
  if(clearJiannan(x,z))return true;
  if(newFurong&&x>354&&x<428&&z>345&&z<402&&z>346+.29*(x-380))return true;
  if(onXianchang(x,z))return true;
  if(newSportsGround&&z>391&&z<684&&x>-191&&x<144&&(stadium(x,z,1.64)||basketballArea(x,z)))return true;
  if(palmDrive&&x>-68&&x<125&&z>381&&z<501&&Math.abs(z-driveLine(x))<9.51)return true;
  if(!newSquare||x<211||x>354||z<291||z>441)return false;
  const [u,v]=toSongen(x,z);
  return marbleSquare(u,v,1.87);
}
