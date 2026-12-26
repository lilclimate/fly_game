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
label(357,708,'草原')
label(498,585,'河谷')
label(764,253,'火山岛')
label(759,636,'热带岛屿')
for x,y,t in [(239,313,'山顶草坡'),(286,579,'草地机场'),(540,476,'大型机场')]:
    d.ellipse((x-11,y-11,x+11,y+11),'#ef7642','white',3)
    label(x,y+30,t,21,'#fff1c6')
# World map layout study; coordinates in this mockup are illustrative.
label(645,560,'入海口',19)
gold='#f0c676'; cream='#fff1d1'; dark='#30221c'
for i in range(1,10):
    x,y=360+7*i,600-15*i
    d.ellipse((x-4,y-4,x+4,y+4),gold,ink,1)
d.polygon([(375,568),(375,621),(360,609),(337,612)],cream,ink,3)
d.ellipse((414,434,446,466),dark,gold,4)
d.ellipse((425,445,435,455),gold)
label(463,480,'湖畔小镇',20,cream)
label(337,642,'追风者',19)
label(830,49,'↑ 北',23,cream)
label(454,854,'拖动平移     ·     滚轮缩放     ·     点击选择地点',22,cream)
terrain=im
im=Image.new('RGB',(1380,946),'#241b17')
d=ImageDraw.Draw(im)
im.paste(terrain,(457,23))
def box(a,b,c,e,fill,outline='#a88454'):
    d.rounded_rectangle((a,b,c,e),10,fill,outline,2)
def txt(x,y,t,n=23,c=cream,anchor='lm'):
    d.text((x,y),t,font=ImageFont.truetype('/System/Library/Fonts/Hiragino Sans GB.ttc',n),fill=c,anchor=anchor)
d.rectangle((453,19,1361,927),outline=gold,width=3)
box(20,19,432,927,dark)
txt(49,78,'世界地图',39,gold)
txt(402,80,'已暂停',20,cream,'rm')
for j,t in enumerate(['地标','收藏','坐标']):
    x=46+121*j
    box(x,138,x+112,193,gold if not j else dark)
    txt(x+56,165,t,22,dark if not j else cream,'mm')
txt(49,241,'选择地点',20,gold)
for i,(name,region) in enumerate([('湖畔小镇','中央湖区'),('山顶草坡','西北山地'),('草地机场','南部草原'),('大型机场','东部高原'),('火山口','东北离岛')]):
    y=295+i*59
    if i==0: box(44,y-26,405,y+26,'#654228')
    txt(57,y,name,23)
    txt(388,y,region,18,gold,'rm')
d.line((47,571,404,571),'#977749',2)
txt(49,614,'当前目的地',20,gold)
txt(49,664,'湖畔小镇',29)
txt(403,664,'18.4 公里',22,cream,'rm')
for y,t in [(745,'收藏地点'),(807,'取消导航'),(878,'M   返回飞行')]:
    box(46,y-25,404,y+25,gold if y==878 else dark)
    txt(225,y,t,22,dark if y==878 else cream,'mm')
im.save(Path(__file__).with_suffix('.png'))
