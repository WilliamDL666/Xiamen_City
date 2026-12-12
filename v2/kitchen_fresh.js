// 食材图集保持透明，画布直接使用分格坐标。每次进厨房只加载用到的鱼种。
const cache = new Map();
let foodLayer;
// 食材图集的空白格有半透明底雾。像 3D 材质的 alphaTest 一样，只在首次绘制时作透明度测试。
function foodTexture(image) {
  if (!image.naturalWidth) return null;
  if (foodLayer) return foodLayer;
  const canvas = document.createElement('canvas');
  canvas.width=image.width;canvas.height=image.height;
  const c = canvas.getContext('2d');
  c.drawImage(image,0,0);
  const pixels = c.getImageData(0,0,image.width,image.height);
  for (let i=3; i<pixels.data.length; i+=4) pixels.data[i]=(pixels.data[i]-156)*3;
  c.putImageData(pixels,0,0);
  return foodLayer=canvas;
}
const raw = ['squid','shrimp','clam','tomato','egg','greens','aromatics','noodle','pork'];
function picture(url) {
  if (!cache.has(url)) {
    const im = new Image();
    im.src = new URL('../assets/ui/' + url + '.webp', import.meta.url).href;
    cache.set(url, im);
  }
  return cache.get(url);
}

export function freshKitchen(fishId) {
  const ingredients = picture('minigame/home/fresh_ingredients');
  const bass = fishId === 'luyu' && picture('minigame/home/bass_stages');
  const catchArt = fishId && !bass && picture('fish/fish_' + fishId);
  const steamer = fishId && picture('minigame/home/steamer_open');
  function sprite(g,im,x,y,width,idx=0,cols=1,rows=1,angle=0,lift=false) {
    if (!im?.width) return false;
    const w = im.width/cols, h = im.height/rows, height = width*h/w;
    g.save(); g.translate(x,y); g.rotate(angle);
    g.shadowColor = lift ? '#3519075c' : '#421c0d70';
    g.shadowBlur = width*(lift ? .08 : .022);
    g.shadowOffsetY = width*(lift ? .08 : .016);
    g.drawImage(im,idx%cols*w,Math.floor(idx/cols)*h,w,h,-width/2,-height/2,width,height);
    g.restore();
    return true;
  }
  function draw(g,id,x,y,w,stage=0,lift=false,angle=0) {
    if (id === 'fish') {
      if (bass) return sprite(g,bass,x,y,w,stage,1,4,angle,lift);
      if (catchArt) return sprite(g,catchArt,x,y,w,0,1,1,angle,lift);
    }
    const idx = raw.indexOf(id);
    return idx >= 0 && sprite(g,foodTexture(ingredients),x,y,w,idx,3,3,angle,lift);
  }
  function board(g,b,cuts) {
    if (!bass?.naturalWidth) return false;
    const x=b.cx, y=b.cy+b.h*.1, w=b.w*.89;
    draw(g,'fish',x,y,w);
    // 三次落刀依次露出真实鱼身上的切口和姜丝。
    if (cuts>0) {
      g.save();g.beginPath();g.rect(x-w/2,y-w*.2,w*([0,.454,.59,1][Math.min(cuts,3)]),w*.4);g.clip();
      draw(g,'fish',x,y,w,1);g.restore();
    }
    draw(g,'aromatics',b.x+b.w*.19,b.y+b.h*.23,b.w*.185);
    return true;
  }
  function steam(g,r,S) {
    if (!bass?.naturalWidth || !steamer?.naturalWidth) return false;
    const x=r.cx, y=r.cy-r.h*.05, w=r.w*.8, st=S.act;
    sprite(g,steamer,x,r.cy,r.w);
    if (!st || S.plateFood || S.drag?.plate) return true;
    if (st.k==='order' && S.ord.got) draw(g,'aromatics',x,y,w*.32);
    if (!['heat','season','plate'].includes(st.k)) return true;
    const heat=st.k==='heat' ? S.h.cook/st.secs : S.pan.cook;
    g.save();
    if (heat>1.2) g.filter='brightness('+Math.max(.46,1-(heat-1.2)*.62)+') saturate(.76)';
    if (heat<.87) draw(g,'fish',x,y,w,1);
    if (heat>.45) {
      g.globalAlpha=Math.min(1,(heat-.45)/.42);
      draw(g,'fish',x,y,w,2);
    }
    g.restore();
    if (st.k==='season' || st.k==='plate') {
      const oil = st.k==='plate'?1:(S.se.cnt.oil || 0), soy = st.k==='plate'?2:(S.se.cnt.soy || 0);
      if (oil || soy) {
        g.save(); g.translate(x,y); g.scale(w,w);
        g.fillStyle=soy?'rgba(117,47,9,.39)':'rgba(255,188,42,.27)';
        g.beginPath();g.ellipse(0,.04,.37+.03*soy,.085+.024*soy,0,0,Math.PI*2);g.fill();
        g.restore();draw(g,'fish',x,y,w,2);
      }
    }
    return true;
  }
  return {draw,board,steam,get plated(){return !!bass?.naturalWidth && !!steamer?.naturalWidth;}};
}
