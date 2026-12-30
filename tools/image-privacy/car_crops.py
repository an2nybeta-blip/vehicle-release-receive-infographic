from PIL import Image
D='../autoplay/img/'
def sv(src,box,size,name,q=80):
  im=Image.open('out/'+src+'.png')
  if box: im=im.crop(box)
  im=im.resize(size,Image.LANCZOS);im.save(D+name,quality=q,optimize=True,progressive=True);print(name,im.size,box)
# 8 positions (4:3)
for i,s in enumerate(['front','frontright','right','rearright','rear','rearleft','left','frontleft'],1): sv(s,None,(960,720),f'c{i}.jpg')
# close-up thumbs 16:10
T=(560,350)
sv('front',(300,700,2150,1856),T,'cu1.jpg')
sv('front',(620,180,1940,1005),T,'cu2.jpg')
sv('frontright',(1000,780,2000,1405),T,'cu3.jpg')
sv('right',(1490,1080,2458,1685),T,'cu4.jpg')
sv('right',(880,330,2000,1030),T,'cu5.jpg')
sv('rear',(280,700,2080,1825),T,'cu6.jpg')
sv('dash',(560,300,1560,925),T,'cu7.jpg')
sv('rearseat',(0,0,2016,1260),T,'cu8.jpg')
# damage near (from frontright)
sv('frontright',(1210,1230,1610,1530),(640,480),'dmg-near.jpg')
# dashboard annotated base, rfid, interior, client
sv('dash',(560,260,1600,910),(960,600),'dash.jpg')
sv('rfid',(560,120,1512,1230),(600,700),'rfid.jpg')
sv('floor',None,(800,600),'floor.jpg')
sv('rearseat',None,(800,600),'seat.jpg')
sv('client',None,(960,720),'client-ok.jpg')
