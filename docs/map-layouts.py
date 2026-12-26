"""Generate the editable PRD layout comparison with Pillow on macOS."""
from PIL import Image, ImageDraw, ImageFont
from pathlib import Path
im=Image.new('RGB',(1200,514),'#f6f2e7')
d=ImageDraw.Draw(im)
ink='#173a43'
def label(x,y,s,size,color=ink):
    font=ImageFont.truetype('/System/Library/Fonts/Hiragino Sans GB.ttc',size)
    d.text((x,y),s,font=font,fill=color,anchor='mm')
def island(x,y,w,h):
    shape=[(-1,-.1),(-.83,-.58),(-.52,-.65),(-.4,-1),(.12,-.91),(.4,-.68),(.74,-.71),(1,-.18),(.73,.05),(.93,.33),(.66,.68),(.3,.59),(.02,1),(-.42,.87),(-.69,.5),(-.93,.46),(-.77,.1)]
    points=[(X+x+a*w,68+y+b*h) for a,b in shape]
    d.line(points+[points[0]],fill='#77c8c4',width=16,joint='curve')
    d.line(points+[points[0]],fill='#ffde99',width=6,joint='curve')
    d.polygon(points,fill='#99bd79')
for i,(name,areas,ports) in enumerate([
('主岛与离岸小岛',[(143,171,120,144),(302,234,26,33),(291,61,29,30),(253,310,22,20)],[(104,107),(118,224),(233,165)]),
('群岛',[(90,88,65,57),(245,90,74,60),(95,254,63,74),(197,199,32,32),(270,272,56,58),(36,163,16,15)],[(90,88),(95,254),(245,90)]),
('双岛与海峡',[(85,178,69,146),(261,183,65,141),(180,296,16,18)],[(74,105),(85,235),(258,169)])]):
    X=30+i*400
    label(X+170,33,name,25)
    d.rounded_rectangle((X,68,X+340,408),12,fill='#348698')
    for area in areas: island(*area)
    for j,(x,y) in enumerate(ports):
        x+=X;y+=68
        d.ellipse((x-17,y-17,x+17,y+17),fill=ink,outline='white',width=2)
        label(x,y-1,str(j+1),20,'white')
    label(X+170,436,['沿河谷入海，再飞向小岛','沿途多次跨海，逐岛探索','跨过海峡，往返两岸'][i],19)
label(600,485,'1  山顶草坡       2  草地机场       3  大型机场         每格 100 × 100 公里',20)
im.save(Path(__file__).with_suffix('.png'))
