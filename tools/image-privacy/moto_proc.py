from PIL import Image,ImageOps,ImageFilter,ImageDraw,ImageFont
import os
B={'left':[(1120,270,1285,420)],'front':[(0,855,105,915)],'rear':[(1265,425,1410,490),(150,475,215,535)]}
os.makedirs('out',exist_ok=True)
for n in ['dash','front','left','rear','right']:
  im=ImageOps.exif_transpose(Image.open(f'raw/{n}.jpg')).convert('RGB')
  for b in B.get(n,[]):
    r=im.crop(b);w,h=r.size;r=r.resize((max(1,w//14),max(1,h//14))).resize((w,h),Image.NEAREST).filter(ImageFilter.GaussianBlur(6));im.paste(r,b[:2])
  im.save(f'out/{n}.png')
D='../autoplay/img/'
C={1:('front',(330,1050,1170,1680)),2:('front',(240,250,1260,1015)),3:('rear',(300,30,1200,705)),4:('dash',(250,150,1810,1320)),5:('right',(300,450,1300,1200)),6:('left',None),7:('rear',(330,480,1170,1110)),8:('right',(100,800,800,1325)),9:('left',(1150,850,1750,1300)),10:('rear',(100,870,1407,1850))}
for k,(s,b) in C.items():
  im=Image.open(f'out/{s}.png')
  if b: im=im.crop(b)
  im=im.resize((960,720),Image.LANCZOS)
  if k==4:
    F=lambda z:ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',z);d=ImageDraw.Draw(im);G=(245,184,0);K=(0,0,0)
    sx=960/1560;sy=720/1170;T=lambda x,y:((x-250)*sx,(y-150)*sy)
    def bx(a,c):d.rounded_rectangle((*T(a[0],a[1]),*T(a[2],a[3])),8,outline=c,width=5)
    def lab(x,y,t):f=F(30);bb=d.textbbox((0,0),t,font=f);w,h=bb[2]-bb[0],bb[3]-bb[1];d.rounded_rectangle((x,y,x+w+20,y+h+16),8,fill=G);d.text((x+10,y+8-bb[1]),t,font=f,fill=K)
    bx((1170,610,1425,700),G);bx((570,520,690,710),G)
    x,y=T(1150,712);lab(x,y,'ODO (TOTAL) = 8,652 km');x,y=T(330,735);lab(x,y,'FUEL: FULL')
  im.save(D+f'm{k}.jpg',quality=80,optimize=True,progressive=True)
