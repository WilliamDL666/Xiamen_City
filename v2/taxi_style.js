export const taxiStyle=`
#xm-taxi{font:14px/1.55 "Microsoft YaHei",sans-serif;color:#273345;--jade:#087d72;--ink:#193e47;--amber:#ff8c43}
#xm-taxi *{box-sizing:border-box}
#xm-taxi [hidden]{display:none!important}
#xm-taxi .xt-back{position:fixed;inset:0;z-index:5500;display:flex;align-items:center;justify-content:center;background:#1c304567;backdrop-filter:blur(3px)}
#xm-taxi .xt-page{display:flex;flex-direction:column;overflow:hidden;background:#fffaf0;border:3px solid #fff;border-radius:27px;box-shadow:0 12px 0 #bb8869,0 18px 50px #18284163;width:min(398px,94vw);max-height:88vh}
#xm-taxi header{display:flex;align-items:center;gap:11px;background:linear-gradient(125deg,#065b59,#1c9a82);color:white;padding:13px 19px}
#xm-taxi header .isle-icon{width:34px;height:34px}
#xm-taxi .xt-poster{display:block;width:100%;height:clamp(72px,14vh,123px);border-radius:15px;object-fit:cover;margin-top:12px}
#xm-taxi .xt-list>button img{display:block;float:left;width:55px;height:40px;margin:0 10px 2px 0;object-fit:cover;border-radius:10px}
#xm-taxi .xt-list>button img.isle-icon{width:40px}
#xm-taxi .xt-vehicle{width:74px;aspect-ratio:1.38;object-fit:cover;border-radius:12px}
#xm-taxi .xt-fare{gap:8px}
#xm-taxi .xt-fare span{flex:1;min-width:0}
@media(max-width:440px){#xm-taxi .xt-vehicle{width:52px;aspect-ratio:1}}
#xm-taxi header b{font-size:22px;letter-spacing:2px}
#xm-taxi header span{color:#e1fff0}
#xm-taxi button{background:#ffedd6;color:var(--ink);border:1.5px solid #efc594;font:inherit;font-weight:700;border-radius:14px;padding:9px 14px;box-shadow:0 2px 0 #d9ae87;cursor:pointer}
#xm-taxi button:hover{filter:brightness(.97)}
#xm-taxi button:active{transform:translateY(2px);box-shadow:none}
#xm-taxi header button{margin-left:auto;font-size:23px;border-radius:50%;width:32px;height:32px;padding:0;background:#005d59;border-color:#7aba9d;color:white;box-shadow:none;line-height:1}
#xm-taxi main{overflow-y:auto;padding:19px 21px 12px;scrollbar-width:thin}
#xm-taxi .xt-start{color:var(--jade);font-weight:700;margin-bottom:9px}
#xm-taxi .xt-start .xt-opposite{float:right;padding:2px 9px;font-size:12px;border-radius:9px;box-shadow:none}
#xm-taxi .xt-pair{display:flex;align-items:center;justify-content:space-between;gap:9px}
#xm-taxi .xt-pair label{color:var(--ink);font-size:15px}
#xm-taxi .xt-pair select{font:inherit;border:1px solid #d3c5af;border-radius:10px;padding:6px 9px;background:white;color:var(--jade)}
#xm-taxi .xt-start:before{content:"";display:inline-block;border:3px solid #19aa87;border-radius:20px;width:6px;height:6px;margin-right:7px}
#xm-taxi label,#xm-taxi h2{font-size:21px;line-height:1.4;font-weight:bolder;margin:0}
#xm-taxi input{background:white;border:2px solid #e4d5c0;border-radius:13px;user-select:text;font:inherit;font-size:16px;width:100%;margin:12px 0 8px;padding:11px;color:var(--ink)}
#xm-taxi input:focus{outline:2px solid #7fc9b8}
#xm-taxi p,#xm-taxi .xt-sub{color:#6b615b;margin:9px 0 13px}
#xm-taxi small{display:block;line-height:1.5;font-size:12px;font-weight:500;color:#596777}
#xm-taxi .xt-list>button,#xm-taxi .xt-fare{display:block;width:100%;background:#fffefa;text-align:left;margin:5px 0 9px;border-color:#ece1cf;box-shadow:0 2px #f4e2c8}
#xm-taxi .xt-tags{display:flex;flex-wrap:wrap;gap:8px}
#xm-taxi .xt-tags button{padding:6px 10px;border-radius:18px}
#xm-taxi .xt-fare{display:flex;justify-content:space-between;align-items:center}
#xm-taxi .xt-fare b{font-size:17px}
#xm-taxi .xt-fare.chosen{background:#ddf6e9;box-shadow:0 2px #087d7263;border-color:var(--jade)}
#xm-taxi .xt-fare em,#xm-taxi .xt-pay b{font-style:normal;color:#c04f1e;font-size:22px}
#xm-taxi .xt-rows,#xm-taxi .xt-ops{display:flex;gap:9px}
#xm-taxi .xt-primary{flex:1;color:white;background:linear-gradient(#ff9c55,#f47431);border-color:#fff0cf;box-shadow:0 3px #b54a20}
#xm-taxi main>.xt-primary{width:100%}
#xm-taxi output{padding:0 21px 11px;color:#974327}
#xm-taxi aside{z-index:72;position:fixed;left:18px;top:26vh;max-width:94vw;background:#fffaf3;padding:12px 15px 15px;border-radius:21px;border:2px solid #ffddb0;box-shadow:0 3px #c58964,0 7px 20px #1d30373d}
#xm-taxi aside b{color:var(--jade)}
#xm-taxi .xt-card{width:min(225px,68vw,41vh);position:relative;margin:-3px auto 7px;border-radius:13px;overflow:hidden;background:#11344e;isolation:isolate}
#xm-taxi .xt-card canvas{display:block;width:100%;height:auto;transform:scaleY(-1)}
#xm-taxi .xt-card::after{content:'';position:absolute;inset:0;pointer-events:none;background:radial-gradient(ellipse at 48% 81%,#34caff22,transparent 65%);border-radius:inherit;box-shadow:inset 0 0 23px #09193861}
#xm-taxi .xt-card span{position:absolute;left:9px;top:4px;color:#c3fffd;font-size:10px;font-weight:700;letter-spacing:1px;z-index:1}
#xm-taxi .xt-card span::before{content:'';display:inline-block;width:5px;height:5px;border-radius:50%;vertical-align:2px;margin-right:4px;background:#4bf3ec;box-shadow:0 0 6px #00fffe}
#xm-taxi .xt-card i{height:3px;position:absolute;bottom:0;left:0;right:0;transform-origin:0 0;background:linear-gradient(90deg,#26e5d1,#86eeff);transition:transform .08s linear;box-shadow:0 0 8px #46e9ff}
@media(max-height:425px){#xm-taxi:not(.ontrip) aside{top:12px;left:10px;padding:8px 10px 10px}}
@media(max-height:350px){#xm-taxi .xt-card{display:none}}
#xm-taxi .xt-ops{margin-top:6px;flex-wrap:wrap}
#xm-taxi .xt-ops button{font-size:13px;padding:6px 10px}
#xm-taxi.ontrip aside{left:24px;top:auto;bottom:104px;max-width:90vw;width:max-content;opacity:.94}
#xm-taxi .xt-pay{padding:12px 16px;background:#f9e9d1;border-radius:13px;margin-bottom:14px}
#xm-taxi .xt-stars{display:flex;justify-content:space-around;margin:9px 0 20px}
#xm-taxi .xt-stars button{background:none;color:#e57621;font-size:27px;padding:0 4px;border:0;box-shadow:none}
@media(max-height:540px){#xm-taxi.ontrip aside{left:12px;top:17vh;bottom:auto;transform:none}}
`;
