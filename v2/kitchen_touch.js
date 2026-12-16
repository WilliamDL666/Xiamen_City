// 鹭岛生活 · 家庭厨房与摊位，共用原有桌面画布、暖色器具及厨房音量。
// 以握持点为原点。左手镜像扶稳锅沿，右手沿现有器具的旋转坐标移动。
export function grip(g, x, y, size, angle = 0, left = false) {
  if (!(size > 0)) return;
  g.save();
  g.translate(x, y);
  g.rotate(angle);
  g.scale((left ? -1 : 1) * size / 50, size / 50);
  const box = (x,y,w,h,r,col,line='#884422') => {
    g.beginPath(); g.roundRect(x,y,w,h,r);
    g.fillStyle=col; g.fill();
    if(line){g.strokeStyle=line; g.lineWidth=1.25; g.stroke();}
  };
  const tone = g.createLinearGradient(0,-12,7,20);
  tone.addColorStop(0,'#ffe7c8'); tone.addColorStop(.55,'#ffca96'); tone.addColorStop(1,'#e59163');
  g.rotate(-.45);
  g.shadowColor='#52240c45'; g.shadowOffsetY=3; g.shadowBlur=5;
  box(0,-10,34,26,12,tone);
  box(24,-13,29,32,8,'#27726f','#4a3028');
  g.shadowColor='transparent';
  box(21,-14,10,34,5,'#ffefca');
  box(24,-12,2,30,1,'#ddb177',null);
  for(let i=0;i<4;i++) box(-10+Math.abs(i-1)*2,-11+i*6,16-i,8,4,tone);
  g.rotate(.34);
  box(-6,-14,21,10,5,tone);
  box(-4,-13,7,5,3,'#ffedcf',null);
  g.restore();
}

export function wisps(g,x,y,w,t,intensity=1,burnt=false) {
  if(intensity<=0)return;
  g.save();g.lineCap='round';g.lineJoin='round';
  for(let j=0;j<5;j++){
    const phase=(.32*t+j*.41)%1;
    g.globalAlpha=Math.sin(Math.PI*phase)*.46*intensity;
    const cx=x+(j-2)*w*.16+Math.sin(phase*5+j)*w*.06, cy=y-w*phase*.58;
    g.beginPath();g.moveTo(cx,cy);
    g.bezierCurveTo(cx+w*.14,cy-w*.14,cx-w*.16,cy-w*.23,cx+w*.02,cy-w*.38);
    g.strokeStyle=burnt?'#53453a':'#fffbea';
    g.lineWidth=w*(.016+phase*.025);g.stroke();
  }
  g.restore();
}

export const ticketInk = id => ['#b1402c','#236584','#35755e','#824f92'][id%4];

export function badge(g,x,y,text,col,size=12,maxWidth=180) {
  g.save();
  g.font='bold '+size+'px "Microsoft YaHei",sans-serif';
  const width=Math.min(maxWidth,g.measureText(text).width+15),h=size+9;
  g.beginPath();g.roundRect(x-width/2,y-h/2,width,h,h*.42);
  g.fillStyle=col;g.strokeStyle='#fff0d0';g.lineWidth=1.6;g.fill();g.stroke();
  g.fillStyle='#fffaf0';g.textAlign='center';g.textBaseline='middle';
  g.fillText(text,x,y+.6,width-8);g.restore();
}
