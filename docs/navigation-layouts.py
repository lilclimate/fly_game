"""Flight HUD layout sketches. Run with Pillow on macOS."""
from PIL import Image,ImageDraw,ImageFont
from pathlib import Path
im=Image.new('RGB',(1230,352),'#f5f1e7')
d=ImageDraw.Draw(im)
ink='#163845'; gold='#ffdd81'
for i,title in enumerate(['仅世界地图','航向条标记目的地','航向条与小地图']):
    x=15+405*i
    def poly(points,c):d.polygon([(x+a,b) for a,b in points],c)
    def label(u,v,t,n=15,c='white'):
        d.text((x+u,v),t,font=ImageFont.truetype('/System/Library/Fonts/Hiragino Sans GB.ttc',n),anchor='mm',fill=c)
    def box(u,v,w,h):d.rounded_rectangle((x+u,v,x+u+w,v+h),6,fill=ink)
    label(195,32,title,22,ink)
    d.rectangle((x,65,x+390,285),fill='#9ed2e1')
    d.ellipse((x+278,114,x+314,150),fill='#fff1bb')
    poly([(0,156),(62,119),(115,157),(177,136),(230,168),(333,132),(390,154),(390,285),(0,285)],'#688fa0')
    poly([(0,145),(122,181),(251,178),(390,142),(390,285),(0,285)],'#38736e')
    poly([(122,181),(251,178),(340,285),(0,285),(0,253),(183,209)],'#52a8b9')
    for u in [219,231,243]:
        poly([(u,175),(u+5,169),(u+10,175),(u+10,181),(u,181)],'#ffdfaa')
    for y,r in [(201,58),(218,49),(229,20)]:
        poly([(195-r,y),(195+r,y),(192+r,y+5),(198-r,y+5)],'#ffedbf')
    d.ellipse((x+189,195,x+201,233),fill='#b74732')
    box(111,75,168,25);label(195,87,'NW          N          NE')
    box(303,75,76,25);label(341,87,'晴 16:30')
    box(10,253,101,23);label(60,264,'126 km/h')
    box(277,253,103,23);label(328,264,'离地 60 m')
    if i:
        poly([(216,93),(222,81),(228,93)],gold)
        box(127,103,136,23);label(195,114,'湖畔小镇  3.2 km',15,gold)
    if i==2:
        box(10,75,89,89)
        poly([(15,80),(94,80),(94,159),(15,159)],'#67b3cb')
        poly([(15,80),(94,80),(94,116),(70,95),(15,113)],'#82a771')
        d.line((x+54,128,x+66,94),gold,3)
        d.ellipse((x+61,89,x+71,99),fill=gold)
        poly([(54,118),(46,139),(54,135),(62,139)],'white')
    label(195,317,'M  世界地图       H  隐藏信息',16,ink)
im.save(Path(__file__).with_suffix('.png'))
