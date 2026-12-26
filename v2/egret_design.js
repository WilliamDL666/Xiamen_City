// 与原手机共用奶油纸色、粗体圆角和日夜模式。图标是白鹭侧影、金色日落和鹭江。
export const egretSVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96">
<defs><linearGradient id="a" x2=".3" y2="1"><stop stop-color="#86edff"/><stop offset=".5" stop-color="#21b5d1"/><stop offset="1" stop-color="#0766ab"/></linearGradient><linearGradient id="b" x2=".2" y2="1"><stop stop-color="#fff"/><stop offset="1" stop-color="#d8f4ff"/></linearGradient></defs>
<rect x="3" y="4" width="90" height="89" rx="24" fill="#064d86"/><rect x="3" y="2" width="90" height="87" rx="24" fill="url(#a)"/>
<path d="M9 25Q11 7 30 7H65" stroke="white" stroke-opacity=".52" stroke-width="3.4" stroke-linecap="round" fill="none"/>
<circle cx="63" cy="33" r="17" fill="#ffdb80"/><path fill="#98f4f7" d="M8 67q16-9 36 1t42-4q-12 20-39 13T8 67"/>
<path fill="#127298" d="M20 47c13-4 20-16 25-19q23-12 22 13c-1 8-21 12-17 18q6 6 21-2-2 23-30 20c-33-6 2-29 6-33-9-1-19 7-27 3"/>
<path fill="url(#b)" d="M13 42c18-3 23-19 37-19 15 0 20 13 12 21-3 3-17 8-16 14q1 5 10 3 8-2 17-8c-2 14-12 21-28 20-16-1-21-14-13-23 5-6 15-9 15-13-8-1-24 13-34 5Z"/>
<path fill="#b2e2f3" d="M33 61q11 11 29 3-11 8-22 5z"/><path fill="#ef851a" d="M63 34l22 9-24-1z"/><path fill="#ffca49" d="M63 33l22 10-23-5z"/>
<circle cx="55" cy="34" r="4.2" fill="#113858"/><circle cx="56" cy="32.5" r="1.5" fill="#fff"/>
<path stroke="#b5feff" stroke-width="3" fill="none" stroke-linecap="round" d="M21 74q10-1 24 3t27-2"/></svg>`;
export const icon='data:image/svg+xml;base64,'+btoa(egretSVG);
export const skin=`
#gphone.xp[data-page=egret] .bd{min-height:0;padding:0 10px 3px;overflow:hidden}
#gphone.xp[data-page=egret] .ft{display:none}
#gphone.xp .eg{--water:#007d80;--deep:#075367;--sand:#fdf5e5;--tint:#dcf5f1;--stone:#597078;--line:#e5dfd2;--b:#213c4c;--card:#fffefd;--hot:#db5526;--white:white;--shade:#064b50;--warm:#fff0d4;--gold:#905119;display:flex;flex:1;flex-direction:column;overflow:hidden;min-height:0;border-radius:17px;color:var(--b);background:var(--sand);font:600 13px/1.55 var(--ui-font);text-align:left}
html[data-tod=night] #gphone.xp .eg{--b:#fcf8e9;--card:#233d58;--deep:#b8f2f1;--line:#405971;--tint:#144e57;--stone:#beccd4;--sand:#172b44;--warm:#513c29;--gold:#ffce85;--water:#147678}
#gphone .eg *{box-sizing:border-box}
#gphone .eg button,#gphone .eg input{font:inherit;margin:0;color:inherit;min-width:0;border:0;text-shadow:none}
#gphone .eg button{cursor:pointer;padding:0;background:transparent;display:inline-flex;align-items:center;justify-content:center;gap:5px;transition:transform .14s;line-height:1.4}
#gphone .eg button:focus-visible,#gphone .eg input:focus-visible{outline:2px solid var(--hot);outline-offset:-2px}
#gphone .eg button:active{transform:translateY(2px);box-shadow:none}
#gphone .eg button:hover{filter:brightness(.96)}
#gphone .eg button:disabled{opacity:.55;cursor:default}
#gphone .eg b{font-weight:900}
#gphone .eg small{display:block;color:var(--stone);font-size:11px;font-weight:600;line-height:1.65}
#gphone .eg .eg-tabs{display:grid;grid-template-columns:repeat(4,1fr);background:var(--card);padding:4px;gap:3px;border-radius:15px;box-shadow:inset 0 0 0 1px var(--line)}
#gphone .eg .eg-tabs button{font-size:13px;height:32px;position:relative;font-weight:850;border-radius:12px}
#gphone .eg .eg-tabs .yes,#gphone .eg .eg-primary{background:var(--water);color:var(--white);box-shadow:0 2px var(--shade)}
#gphone .eg em{font:800 10px/16px system-ui;color:var(--white);background:var(--hot);border-radius:16px;min-width:16px;padding:0 4px;text-align:center}
#gphone .eg .eg-head{display:flex;align-items:center;gap:9px;padding:10px 7px 8px}
#gphone .eg .eg-portrait{width:40px;height:40px;flex:none;object-fit:cover;border-radius:14px;box-shadow:0 2px 3px #12578c28;background:var(--tint)}
#gphone .eg .eg-head b{display:block;font-size:15px;line-height:1.35}
#gphone .eg .eg-one{flex:1;min-width:0}
#gphone .eg .eg-scope{font-size:11px;border-radius:10px;background:var(--tint);color:var(--deep);min-height:30px;padding:3px 9px}
#gphone .eg .eg-scroll{min-height:0;flex:1;overflow:auto;scrollbar-width:thin;scrollbar-color:var(--line) transparent;overscroll-behavior:contain;padding:6px 5px}
#gphone .eg .eg-strip{display:flex;gap:5px;flex-wrap:wrap;align-items:center}
#gphone .eg .eg-entry{min-width:0;display:flex;gap:6px;background:var(--card);padding:6px;box-shadow:inset 0 0 0 1.5px var(--line);border-radius:17px}
#gphone .eg .eg-entry input{width:0;flex:1;background:transparent;padding:6px 8px;caret-color:var(--water);font-size:14px;border-radius:11px;user-select:text;pointer-events:auto}
#gphone .eg .eg-entry input::placeholder{color:var(--stone)}
#gphone .eg .eg-primary,#gphone .eg .eg-flat{font-size:12px;font-weight:800;padding:8px 12px;border-radius:11px;min-height:34px}
#gphone .eg .eg-flat{color:var(--deep);background:var(--tint);box-shadow:0 1.5px var(--line)}
#gphone .eg .eg-suggest{display:flex;gap:4px;padding:6px 2px 8px}
#gphone .eg .eg-suggest button{flex:1;padding:6px 1px;border-radius:11px;font-size:12px;min-height:31px;color:var(--deep);border:1px solid var(--line);background:var(--card)}
#gphone .eg .eg-note{display:flex;flex-direction:column;gap:3px;margin:0 0 10px;align-items:flex-start;overflow-wrap:anywhere}
#gphone .eg .eg-note.me{align-items:flex-end}
#gphone .eg .eg-say{max-width:91%;border-radius:4px 15px 15px;padding:9px 12px;background:var(--card);border:1px solid var(--line);box-shadow:0 2px #2b413409;font-size:13px;font-weight:580;white-space:pre-wrap}
#gphone .eg .me .eg-say{background:var(--tint);color:var(--deep);border-radius:15px 4px 15px 15px;border-color:transparent}
#gphone .eg .eg-tag{font-size:10.5px;color:var(--stone);padding:0 3px}
#gphone .eg .eg-card{padding:12px;border:1px solid var(--line);border-radius:17px;background:var(--card);box-shadow:0 2px #5640160d;margin-bottom:9px;overflow-wrap:anywhere}
#gphone .eg .eg-title{font-size:16px;font-weight:900;line-height:1.45;display:block;margin:2px 0 5px}
#gphone .eg .eg-info{background:var(--warm);color:var(--gold);font-size:12px;padding:7px 10px;border-radius:11px;margin:0 1px 5px;line-height:1.5}
#gphone .eg .eg-list{width:100%;justify-content:flex-start;text-align:left;gap:10px;padding:9px;margin-bottom:6px;border:1px solid var(--line);border-radius:14px;background:var(--card)}
#gphone .eg .eg-list small{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#gphone .eg .eg-label{display:flex;align-items:center;gap:6px;margin-bottom:3px}
#gphone .eg .eg-label img{height:20px;width:20px;border-radius:6px}
#gphone .eg .eg-pick{display:flex;gap:10px;align-items:center;margin:7px 0 4px;padding:0 3px}
#gphone .eg .eg-pick:after{content:'';height:1px;flex:1;background:var(--line)}
#gphone .eg .eg-tip img{width:34px;height:34px;border-radius:10px}
#gphone .eg .eg-tip{padding:8px 10px}
#gphone .eg .eg-tip b{font-size:13px}
#gphone .eg .eg-pick small{letter-spacing:1px}
#gphone .eg .eg-head img.eg-portrait,#gphone .eg .eg-list img.eg-portrait{object-fit:contain}
#gphone .eg .eg-avatar-npc{border-radius:50%;background:transparent}
#gphone .eg .eg-art{position:relative;overflow:hidden;isolation:isolate;border-radius:17px;background:linear-gradient(140deg,#066779,#1797ab);color:var(--white);padding:13px;margin-bottom:10px;min-height:91px;display:flex;flex-direction:column;justify-content:flex-end;text-shadow:0 1px 3px #13304580}
#gphone .eg .eg-art img{position:absolute;inset:0;width:100%;height:100%;z-index:-2;object-fit:cover;object-position:center 52%}
#gphone .eg .eg-art:after{position:absolute;content:'';inset:0;z-index:-1;background:linear-gradient(100deg,#04364dd9 5%,#0339508a 46%,#032e5014)}
#gphone .eg .eg-art b{font-size:18px;line-height:1.35}
#gphone .eg .eg-art small{color:var(--white)}
#gphone .eg .eg-card p{margin:4px 0 10px;font-size:13px}
#gphone .eg .eg-strip button{margin:4px 0}
#gphone .eg .eg-chip{color:var(--deep);font-size:11px;font-weight:800}
#gphone .eg .eg-stat:empty{display:none}
#gphone .eg .eg-stat{font-size:11px;text-align:center;color:var(--stone);padding-top:3px}
@media(max-height:610px){#gphone .eg .eg-head{padding:3px 6px}#gphone .eg .eg-portrait{width:32px;height:32px;border-radius:9px}#gphone .eg .eg-suggest{padding:3px 0}#gphone .eg .eg-art{min-height:64px}}
@media(max-width:710px){#gphone.xp[data-page=egret]{right:50%;transform:translateX(50%);max-width:calc(100vw - 18px);bottom:12px;height:min(724px,calc(100dvh - 26px))}}
@media(prefers-reduced-motion:reduce){#gphone .eg button{transition:none}}
`;
