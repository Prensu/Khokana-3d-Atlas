"""Bake Chwe Lachi's paving and ground contact shading from geometry, in metres.
Run with python3 scripts/paving.py. No photographs or map imagery are inputs.
"""
import json
import math
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

ROOT = Path(__file__).resolve().parents[1]
SIZE = 3072
SCALE = SIZE / 72
rng = np.random.default_rng(127)
data = json.loads((ROOT / 'public/village.json').read_text())
y,x = np.ogrid[:SIZE,:SIZE]
x = x.astype('f') / SCALE - 36
n = 36 - y.astype('f') / SCALE


def grain(size):
    noise = rng.normal(size=(size, size)).astype('f')
    return np.asarray(Image.fromarray(noise).resize((SIZE, SIZE), Image.Resampling.BICUBIC))


def courses(theta, length, depth, color, mortar):
    """Offset courses with chipped edges, bevels and small alignment errors."""
    co, si = math.cos(theta), math.sin(theta)
    v = (-si*x + co*n + grain(142)*.004 + grain(SIZE)*.002)/depth
    row = np.floor(v).astype('i')
    u = (co*x + si*n + grain(230)*.004)/length + .5*(row%2)
    u += rng.uniform(-.05,.05,2048)[row]
    col = np.floor(u).astype('i')
    sx = (u-col)*length
    sy = (v-row)*depth
    joint = np.minimum(np.minimum(sx,length-sx), np.minimum(sy,depth-sy))
    bevel = (np.abs(joint-.023)<.008)*9
    variation = rng.normal(0,9,(2048,2048)).astype('f')[row,col]
    tone = variation + bevel - np.maximum(0,1-joint/.018)*mortar
    return np.clip(np.array(color,'f') + tone[:,:,None],0,255).astype('uint8')


def stamp(draw, pts, fill):
    draw.polygon([((u+36)*SCALE,(36-v)*SCALE) for u,v in pts], fill)


def rect(draw, cx, cy, a, w, d, fill):
    c,s = math.cos(a),math.sin(a)
    stamp(draw,[(cx+i*w*c-j*d*s,cy+i*w*s+j*d*c)
                for i,j in [(-1,-1),(1,-1),(1,1),(-1,1)]], fill)


def blurred(mask, radius):
    return np.asarray(mask.filter(ImageFilter.GaussianBlur(radius*SCALE)),dtype='f')/255


# OSM approach segments meet at the same node. Vary the visible wearing
# course and round the corners where the four streets open onto the square.
mask = Image.new('L',(SIZE,SIZE))
draw = ImageDraw.Draw(mask)
hub = [-.79,8.44]
def rounded(points):
    # Same short quadratic fillets as streetLine in src/world/data.ts.
    for i, p in enumerate(points):
        if not i or i == len(points)-1 or math.hypot(*p) > 36:
            yield p
            continue
        def tangent(q):
            f = min(.35, 3.2/max(.01, math.dist(q,p)))
            return [a+f*(b-a) for a,b in zip(p,q)]
        a,b = tangent(points[i-1]), tangent(points[i+1])
        for k in range(9):
            t = k/8
            yield [(1-t)**2*l+2*(1-t)*t*m+t*t*r for l,m,r in zip(a,p,b)]


for path, width in data['roads']:
    if hub not in path:
        continue
    if path[-1] == hub:
        path = path[::-1]
    path=list(rounded(path))
    for (a,b),(c,d) in zip(path,path[1:]):
        distance=math.hypot(c-a,d-b)
        if max(abs(a),abs(b))>40:
            break
        for i in range(math.ceil(distance*8)):
            f=i/(distance*8)
            px,pn=a+(c-a)*f,b+(d-b)*f
            r=width/2+1.52*max(0,1-math.hypot(px-hub[0],pn-hub[1])/15)**2
            if c>20 and d<0:
                r+=.31*max(0,1-abs(px-13)/13)
            u,v=(px+36)*SCALE,(36-pn)*SCALE
            draw.ellipse((u-r*SCALE,v-r*SCALE,u+r*SCALE,v+r*SCALE),255)
stamp(draw,[(1,8),(7,12),(14,9),(21,1),(17,-5),(9,-1)],255)
wear = blurred(mask,1.05)
pavers = courses(-.49,.246,.123,[177,127,102],43)
walk = courses(1.08,.22,.11,[162,106,84],57)
street = walk*(1-wear[:,:,None])+pavers*wear[:,:,None]
# Dust reduces contrast in the centre of the lanes.
dust = np.clip(wear*.54+grain(41)*.055+grain(340)*.025,0,.72)[:,:,None]
street = street*(1-dust) + [198,162,131]*dust
apron = Image.new('L',mask.size)
draw=ImageDraw.Draw(apron)
rect(draw,-.17,.19,.49,5.68,5.7,255)
rect(draw,9.55,-3.55,1.15,2.87,4.47,255)
rect(draw,18.7,28.9,-.56,6.16,10.15,255)
stone=courses(-.44,.55,.345,[154,144,132],58)
street[np.asarray(apron)>0]=stone[np.asarray(apron)>0]
# Baked occlusion under the eaves and foundations. No directional shadows
# baked here, so the live clock can change sun direction.
footprints = Image.new('L',mask.size)
draw=ImageDraw.Draw(footprints)
for p,_,_,_,i in data['buildings']:
    if i!=359250126:
        stamp(draw,p,255)
for args in [(-.17,.19,.49,4.96,4.96),(9.55,-3.55,1.15,1.85,2.08),
             (14.5,16.65,-.56,3.82,1.97),(16.2,-10.7,-.44,3.45,1.82),
             (-.4,20.1,-.49,3.88,2.84),(12.58,-4.91,1.15,.54,.54)]:
    rect(draw,*args,255)
shade = 1-.31*blurred(footprints,1.4)-.36*blurred(footprints,.24)-.17*blurred(footprints,.065)
texture = grain(26)*4 + grain(103)*3 + grain(510)*2.8 + grain(SIZE)*5.6
image=Image.fromarray(np.clip((street+texture[:,:,None])*shade[:,:,None],0,255).astype('uint8'))
image.resize((2560,2560),Image.Resampling.LANCZOS).save(ROOT/'public/chwe.webp',quality=77,method=5)
image.resize((1536,1536),Image.Resampling.LANCZOS).save(ROOT/'public/chwe-small.webp',quality=78,method=5)
