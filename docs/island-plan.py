"""Editable terrain proposal. Run with Pillow on macOS."""
from PIL import Image,ImageDraw,ImageFont
from pathlib import Path
from math import sin,cos,pi
im=Image.new('RGB',(900,900),'#236681')
d=ImageDraw.Draw(im)
ink='#153d43'
def label(x,y,s,size=23,c='white'):
    f=ImageFont.truetype('/System/Library/Fonts/Hiragino Sans GB.ttc',size)
    d.text((x,y),s,font=f,fill=c,anchor='mm',stroke_width=2,stroke_fill=ink)
def patch(x,y,w,h,c,phase=0):
    pts=[]
    for i in range(120):
        a=i*pi/60
        r=1+.09*sin(5*a+phase)+.045*cos(11*a)+.04*sin(18*a)
        pts.append((x+w*r*cos(a),y+h*r*sin(a)))
    d.polygon(pts,c)
for x,y,w,h in [(365,427,285,324),(762,211,78,74),(762,614,76,62),(655,752,45,46),(802,735,25,23)]:
    for margin,col in [(29,'#297f94'),(15,'#44a6ad'),(6,'#f6d390'),(0,'#acce7f')]:
        patch(x,y,w+margin,h+margin,col)
patch(337,262,172,95,'#799574')
patch(235,407,104,105,'#438463')
patch(518,407,86,92,'#549660')
patch(513,555,92,38,'#b59f66')
for x,y in [(225,249),(305,217),(364,245),(430,226),(764,224)]:
    d.polygon([(x-46,y),(x,y-72),(x+46,y)],'#786f60')
    d.polygon([(x,y-72),(x+46,y),(x+6,y)],'#524f47')
    d.polygon([(x-23,y-36),(x,y-72),(x+23,y-36),(x,y-46),(x-7,y-34)],'#fff7e8' if x<700 else '#ef7747')
for x,y in [(174,402),(201,382),(224,406),(257,378),(233,480),(503,389),(531,378),(554,400),(727,604),(755,585),(789,603)]:
    d.polygon([(x-13,y),(x,y-33),(x+13,y)],'#225c48')
water='#348fb1'
d.line([(335,242),(367,315),(332,353),(369,413),(373,469),(415,523),(468,517),(516,560),(547,553),(602,593),(661,600)],water,13,joint='curve')
patch(374,435,61,54,water)
label(354,269,'雪山')
label(428,336,'峡谷瀑布')
label(214,436,'森林')
label(375,437,'湖泊')
label(531,425,'高原')
label(350,662,'草原')
label(498,585,'河谷')
label(764,253,'火山岛')
label(759,636,'热带岛屿')
for x,y,t in [(239,313,'山顶草坡'),(286,579,'草地机场'),(540,476,'大型机场')]:
    d.ellipse((x-11,y-11,x+11,y+11),'#ef7642','white',3)
    label(x,y+30,t,21,'#fff1c6')
label(450,43,'主岛与离岸小岛  ·  自然景观分布',29)
label(645,560,'入海口',19)
label(447,854,'100 × 100 公里     /     橙点为起飞点     /     上北下南',21)
im.save(Path(__file__).with_suffix('.png'))
