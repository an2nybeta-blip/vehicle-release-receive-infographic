from PIL import Image,ImageOps,ImageFilter,ImageDraw
import sys,os
B={ # raw-coordinate blur boxes
 'client':[(1630,410,1820,650),(0,960,40,1040)],
 'front':[(95,50,255,225),(485,695,635,775),(2260,580,2340,655)],
 'rearleft':[(2280,25,2425,235)],
 'frontleft':[(2025,160,2150,300)],
 'leftrear':[(990,600,1070,660)],
 'rearright':[(0,745,110,810),(2120,615,2235,670),(990,0,1170,175)],
 'rfid':[(920,880,1220,1025),(840,435,1165,765)],
}
os.makedirs('out',exist_ok=True)
for f in sorted(os.listdir('raw')):
  n=f[:-4];im=ImageOps.exif_transpose(Image.open('raw/'+f)).convert('RGB')
  for b in B.get(n,[]):
    r=im.crop(b);w,h=r.size;r=r.resize((max(1,w//14),max(1,h//14))).resize((w,h),Image.NEAREST).filter(ImageFilter.GaussianBlur(6))
    im.paste(r,b[:2])
  im.save('out/'+n+'.png')
