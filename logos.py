import json,re,io,urllib.request as U,os
from PIL import Image,ImageFilter
L=json.load(open('data/logos.json'));os.makedirs('site/logos',exist_ok=True)
for k,(u,c,a) in L.items():
    lg=k.split('|')[0];f=f'site/logos/{lg}-{a}.webp'.lower()
    if not os.path.exists(f):
        u=re.sub(r'https://a.espncdn.com','https://a.espncdn.com',u)
        im=Image.open(io.BytesIO(U.urlopen(U.Request(u,headers={'User-Agent':'Mozilla/5.0'})).read())).convert('RGBA')
        im=im.crop(im.getbbox());im.thumbnail((136,136),Image.LANCZOS)
        o=Image.new('RGBA',(160,160),(255,255,255,0));o.paste(im,((160-im.width)//2,(160-im.height)//2))
        m=o.getchannel('A').point(lambda v:255 if v>60 else 0).filter(ImageFilter.MaxFilter(15)).filter(ImageFilter.GaussianBlur(3)).point(lambda v:max(0,min(255,(v-90)*4)))
        w=Image.new('RGBA',(160,160),(255,255,255,0));w.putalpha(m);w=Image.composite(Image.new('RGBA',(160,160),(255,255,255,255)),w,m);w.putalpha(m)
        w.alpha_composite(o);w.save(f,quality=84)
print(len(os.listdir('site/logos')))
