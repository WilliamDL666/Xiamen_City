// 仅在独立站厅和列车画面隐藏城市 HUD。离开后恢复每个面板原来的状态。
export const expressSkin = `
body.xmRailView > :not(#app):not(#xmRail) {visibility:hidden!important;pointer-events:none!important}
body.xmRailView #app{pointer-events:none}
#xmRail{position:fixed;inset:0;z-index:2200;pointer-events:none;font:600 15px/1.42 "Microsoft YaHei",system-ui,sans-serif;color:#243750;touch-action:none;--paper:#fffaf0;--ink:#203955}
#xmRail *{box-sizing:border-box}
#xmRail button{appearance:none;display:inline-flex;align-items:center;justify-content:center;gap:7px;position:relative;cursor:pointer;min-height:43px;height:auto;width:auto;margin:0;padding:9px 17px;border-radius:15px;border:1px solid #e4d7c2;background:var(--paper);font:inherit;color:inherit;box-shadow:0 3px 0 #ccc0aa,0 6px 14px #16283a25;pointer-events:auto;transition:transform .12s}
#xmRail button:hover{filter:brightness(1.035);transform:translateY(-1px)}
#xmRail button:active{transform:translateY(2px);box-shadow:0 1px 0 #c99973}
#xmRail button:focus-visible{outline:3px solid #2e94de;outline-offset:4px}
#xmRail button.action{background:#ff8736;color:#38210d;border-color:#ffac5b;box-shadow:0 3px 0 #c85e27,0 7px 20px #62330d26}
#xmRail button.teal{background:#106856;border-color:#309782;box-shadow:0 3px 0 #084338;color:white}
#xmRail button.dark{background:#21394df0;border-color:#567186;box-shadow:0 3px 0 #142738;color:white}
#xmRail .railBar{position:absolute;left:50%;transform:translateX(-50%);bottom:max(26px,calc(11px + env(safe-area-inset-bottom)));width:max-content;max-width:96vw;display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:9px;pointer-events:none}
#xmRail .railBar.local{bottom:clamp(108px,14vh,158px)}
#xmRail kbd{background:#ffffffcf;color:#253d50;display:inline-block;padding:2px 7px;border:1px solid #c3c9ca;border-radius:7px;font:bold 14px/1.2 system-ui}
#xmRail .railShade{position:absolute;inset:0;background:linear-gradient(120deg,#122c4036,#15283891);display:grid;place-items:center;pointer-events:auto;touch-action:pan-y}
#xmRail .railCard{width:min(455px,94%);max-height:95dvh;overflow:auto;border:2px solid #f0dfc4;background:var(--paper);border-radius:25px;box-shadow:0 7px 0 #ccbba3,0 16px 65px #0a224873}
#xmRail .cap{display:flex;align-items:center;justify-content:space-between;color:#ffdfab;letter-spacing:1px;padding:14px 20px 4px;background:var(--ink)}
#xmRail button.x{padding:0;min-height:34px;width:34px;border:0;background:#ffffff22;color:white;box-shadow:none;border-radius:50%;font-size:21px}
#xmRail .railRoute{padding:5px 18px 20px;display:grid;align-items:center;grid-template-columns:1fr 77px 1fr;gap:2px;background:var(--ink);color:white;text-align:center}
#xmRail .railRoute strong{font-size:clamp(20px,5.3vw,26px);white-space:nowrap}
#xmRail .railRoute small{display:block;font-size:11px;letter-spacing:1.2px;color:#bcd7eb}
#xmRail .railRoute svg{width:100%;max-height:42px}
#xmRail .railPad{padding:18px 21px}
#xmRail .row{display:flex;align-items:center;justify-content:space-between;gap:8px}
#xmRail .seats{display:grid;grid-template-columns:1fr 1fr 16px 1fr 1fr;gap:7px;margin:14px 0 18px}
#xmRail .seats button{display:grid;gap:0;min-height:65px;padding:6px 0;font-size:19px;background:#f0ece4;color:#314962}
#xmRail .seats button:nth-child(3){grid-column:4}
#xmRail .seats small{font-size:12px;font-weight:500}
#xmRail .seats button[aria-pressed=true]{color:#744112;background:#ffe2b2;box-shadow:0 3px 0 #e68432;border:2px solid #ff8f37}
#xmRail .hint{font-size:13px;font-weight:500;color:#615e58}
#xmRail .err{color:#b14020;margin:5px 0;font-size:14px}
#xmRail .railFoot{padding:16px 20px 20px;border-top:2px dashed #d4bd9f}
#xmRail .railFoot strong{font-size:24px;color:#994e1d}
#xmRail .info{background:#183048ed;border:1px solid #e5f1f641;border-radius:20px;box-shadow:0 7px 19px #102f4138;color:#fff}
#xmRail .journey{position:absolute;top:max(16px,env(safe-area-inset-top));left:50%;transform:translateX(-50%);padding:12px 18px;max-width:94vw;width:416px}
#xmRail .info small{color:#bbdbeb;font-size:13px;display:block}
#xmRail .journey strong{font-size:18px}
#xmRail .journey b{color:#ffd89d}
#xmRail .progress{height:5px;border-radius:5px;background:#5d758c;margin:10px 0 9px;overflow:hidden}
#xmRail .progress i{height:100%;display:block;background:linear-gradient(90deg,#ffd097,#ff8a41);transform-origin:left center;border-radius:4px}
#xmRail .pan{position:absolute;inset:0;pointer-events:auto;cursor:grab;touch-action:none}
#xmRail .pan:active{cursor:grabbing}
#xmRail .banner{position:absolute;top:14px;right:18px;pointer-events:auto}
#xmRail .wait{padding:9px 16px;font-size:14px}
#xmRail .railBar .wait{pointer-events:none}
#xmRail .trip{padding:13px 19px;border-radius:14px;background:#f5e6ce;margin:12px 0}
#xmRail .railCard .trip b{font-size:18px}
@media(max-width:680px),(max-height:540px){
#xmRail{font-size:13px}
#xmRail button{padding:8px 11px;min-height:42px;border-radius:13px}
#xmRail .railBar{gap:6px;bottom:max(13px,env(safe-area-inset-bottom))}
#xmRail .railBar.local{bottom:96px}
#xmRail .railBar.local button{max-width:90vw}
#xmRail kbd{display:none}
#xmRail .wait{padding:7px 10px;font-size:12px}
#xmRail .journey{padding:10px 14px;top:9px}
#xmRail .journey strong{font-size:16px}
#xmRail .railPad,#xmRail .railFoot{padding:12px 16px}
#xmRail .cap{padding:8px 16px 3px}
#xmRail .railRoute{padding:0 12px 10px}
#xmRail .seats{margin:9px 0 12px}
#xmRail .railCard{max-height:93dvh}
}
@media (max-height:430px){
#xmRail .railCard{font-size:13px}
#xmRail .seats button{min-height:49px}
#xmRail .railRoute strong{font-size:20px}
#xmRail .railPad,#xmRail .railFoot{padding:8px 16px}
#xmRail .journey{width:310px}
}
`;
export const trainIcon = `<svg viewBox="0 0 96 42" aria-hidden="true"><path fill="#f8eddd" d="M3 7h43c14 0 22 9 29 15l9 4q9 5-1 8H3z"/><path fill="#7ec2dc" d="M44 10h6q11 1 21 11H56z"/><path fill="#142f4a" d="M3 13h36v8H3zm9 0h3v8h-3z"/><path stroke="#ff883b" stroke-width="3.4" fill="none" d="M3 27h41q6 0 10 1l20 4"/><path stroke="#aabccb" stroke-width="2" d="M0 38h94"/></svg>`;
