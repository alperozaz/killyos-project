import sys
from PIL import Image
o,c,*f=sys.argv[1:];c=int(c);im=[Image.open(x) for x in f];w,h=im[0].size;W=Image.new('RGB',(w*c,h*-(-len(f)//c)))
for i,x in enumerate(im):W.paste(x,((i%c)*w,i//c*h))
W.thumbnail((2000,2000));W.save(o)
