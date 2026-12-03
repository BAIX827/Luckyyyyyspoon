"""Compress baked art + game assets into MiniGame/images for the 4MB main package.
Run after bake.cjs:  python3 tools/minigame/pack.py"""
import os, sys, glob
from PIL import Image
ROOT=os.path.abspath(os.path.join(os.path.dirname(__file__),'..','..'))
SRC=os.environ.get('BAKE_OUT','/tmp/luckybags-bake')
OUT=os.path.join(ROOT,'MiniGame','images')
ITEMS=os.path.join(ROOT,'MiniGame','items')
os.makedirs(OUT,exist_ok=True); os.makedirs(ITEMS,exist_ok=True)
OPAQUE={'home','request-ch1','counter-bg','result-bg'}
def png(im,path,colors=256):
    im=im.convert('RGBA')
    q=im.quantize(colors=colors,method=Image.Quantize.FASTOCTREE,dither=Image.Dither.NONE)
    q.save(path,optimize=True)
for f in sorted(glob.glob(os.path.join(SRC,'*.png'))):
    name=os.path.basename(f)[:-4]; im=Image.open(f)
    if name in OPAQUE or name.startswith('bay-'):
        im=im.convert('RGB').resize((im.width*2//3,im.height*2//3),Image.LANCZOS)
        im.save(os.path.join(OUT,name+'.jpg'),quality=86,optimize=True,progressive=False)
    else:
        png(im,os.path.join(OUT,name+'.png'))
A=os.path.join(ROOT,'Game','assets')
for f in glob.glob(os.path.join(A,'items','*.png')):
    png(Image.open(f),os.path.join(ITEMS,os.path.basename(f)),128)
for rel in ['counter/bead-pool.webp','counter/parcel-open.webp','counter/parcel-closed.webp']+[f'counter/band-{c}.webp' for c in ['pink','blue','purple','yellow','green','orange']]+[f'counter/roll-{c}.webp' for c in ['pink','blue','purple','yellow','green','orange']]:
    im=Image.open(os.path.join(A,rel)); png(im,os.path.join(OUT,os.path.basename(rel)[:-5]+'.png'))
total=0
for dp,_,fs in os.walk(OUT):
    for x in fs: total+=os.path.getsize(os.path.join(dp,x))
print('images total %.2f MB'%(total/1e6))

# Items live in their own subpackage, loaded at start.
open(os.path.join(ITEMS,'game.js'),'w').write('// Item pictures subpackage.\n')
# Rules are shared with the web game: copy them verbatim.
import shutil
for f in ['core.js','levels.js']: shutil.copy(os.path.join(ROOT,'Game',f),os.path.join(ROOT,'MiniGame','js',f))
# Pixel font, subset to every character the game can show.
import re
from fontTools import subset
from fontTools.ttLib import TTFont
chars=set(chr(c) for c in range(32,127))|set('“”‘’—…·×→←›★☆、，。！？：；（）《》「」％')
for d in ['Game','MiniGame/js']:
    for dp,_,fs in os.walk(os.path.join(ROOT,d)):
        for x in fs:
            if x.endswith('.js'): chars|=set(open(os.path.join(dp,x),encoding='utf8').read())
chars={c for c in chars if ord(c)>=32}
os.makedirs(os.path.join(ROOT,'MiniGame','fonts'),exist_ok=True)
font=TTFont(os.path.join(ROOT,'Game','assets','fonts','fusion-pixel-12.woff2'))
opts=subset.Options(); opts.flavor=None; opts.layout_features=['*']
sub=subset.Subsetter(opts); sub.populate(text=''.join(sorted(chars))); sub.subset(font)
font.flavor=None; out=os.path.join(ROOT,'MiniGame','fonts','fusion-pixel.ttf'); font.save(out)
shutil.copy(os.path.join(ROOT,'Game','assets','fonts','OFL.txt'),os.path.join(ROOT,'MiniGame','fonts','OFL.txt'))
print('font %d chars, %.0f KB'%(len(chars),os.path.getsize(out)/1024))
