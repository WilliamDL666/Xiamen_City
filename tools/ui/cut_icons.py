from PIL import Image, ImageFilter
import numpy as np
from collections import deque
im=np.asarray(Image.open('参考图/UI/UI_20_图标.png').convert('RGB')).astype(np.int16)
X=[(45,235),(244,429),(437,624),(632,817),(826,1013),(1022,1211)]
Y=[(246,437),(441,632),(636,826),(830,1027)]
names=['home','walk','car','scooter','garage','task','phone','map','compass','day','dusk','night','sound','wallet','stamp','food','bag','ferry','cable','lift','star','lock','gear','help']
sheet=Image.new('RGBA',(6*140,4*140),(255,248,236,255)); k=0
for j,(y0,y1) in enumerate(Y):
  for i,(x0,x1) in enumerate(X):
    # 裁成正方形：以格子中心为中心，边长取宽高较大者 + 2，超出本格的部分刷成白色
    cx,cy=(x0+x1)//2,(y0+y1)//2; s=max(x1-x0,y1-y0)//2+2
    c=np.full((2*s,2*s,3),255,np.int16)
    ya,yb=max(cy-s,y0-2),min(cy+s,y1+2); xa,xb=max(cx-s,x0-2),min(cx+s,x1+2)
    c[ya-(cy-s):yb-(cy-s), xa-(cx-s):xb-(cx-s)]=im[ya:yb,xa:xb]
    h,w,_=c.shape; mn=c.min(2); mx=c.max(2)
    neutral=(mn>185)&((mx-mn)<14)
    bg=np.zeros((h,w),bool); q=deque()
    for yy in range(h):
      for xx in range(w):
        if (yy in (0,h-1) or xx in (0,w-1)) and neutral[yy,xx]: bg[yy,xx]=1; q.append((yy,xx))
    while q:
      yy,xx=q.popleft()
      for dy,dx in ((1,0),(-1,0),(0,1),(0,-1)):
        a,b=yy+dy,xx+dx
        if 0<=a<h and 0<=b<w and not bg[a,b] and neutral[a,b]: bg[a,b]=1; q.append((a,b))
    alpha=np.where(bg, np.clip((250-c.mean(2))/255*3.2,0,0.45), 1.0)
    am=Image.fromarray((alpha*255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(0.6))
    rgb=np.where(bg[...,None], np.array([120,96,70]), c).astype(np.uint8)
    out=Image.fromarray(rgb,'RGB').convert('RGBA'); out.putalpha(am)
    out=out.resize((128,128),Image.LANCZOS); out.save(f'assets/ui/icons/{names[k]}.png')
    sheet.alpha_composite(out,(i*140+6,j*140+6)); k+=1
sheet.save(r'C:\Users\18458\AppData\Local\Temp\claude\d4e24f5848c2fff1\7d43f0e6-703f-46ff-a347-cf26d2c60015\scratchpad\icons_check.png')
