"""Build the village data and a deterministic land cover texture."""
import argparse
import json
import math
import random
import re
import sys
from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "source"))
from village import process


def original():
    html = (ROOT / 'source/Khokana.html').read_text()
    return json.loads(re.search(r'id="data">(.+?)</script>', html).group(1))


def street_tags(raw, roads):
    ways = [w for w in raw['elements'] if w['type'] == 'way'
            and w.get('tags', {}).get('highway') not in (None, 'proposed', 'construction')
            and w['tags'].get('tunnel') != 'yes']
    if len(ways) != len(roads):
        raise ValueError('Road geometry changed. Review the OSM snapshot before merging.')
    streets = []
    for w in ways:
        tags = w['tags']
        kind = tags['highway']
        access = next((tags[k] for k in ('motorcycle', 'motor_vehicle', 'vehicle', 'access')
                       if k in tags), 'yes')
        allowed = (kind in ('residential', 'unclassified', 'service', 'tertiary', 'primary')
                   and access in ('yes', 'permissive', 'designated')
                   and not any('conditional' in k or 'oneway' in k for k in tags))
        streets.append([w['id'], kind, allowed])
    return streets


def covered():
    data = original()
    overlay = json.loads((ROOT/'source/coverage.json').read_bytes())
    data['buildings'].extend(overlay['buildings'])
    data['streets'] = overlay['streets']
    data['fronts'] = overlay['fronts']
    data['credit'] += ' · Microsoft Global ML Building Footprints (CDLA Permissive 2.0)'
    data['schema'] += (' IDs >= 8000000000000 are locally assigned to inferred Microsoft footprints.'
                       ' Fronts = inferred street-facing edge by building ID. Streets parallel roads = [OSM way ID, highway, motor candidate].')
    return data


def elevation(city):
    # AWS Terrain Tiles (Terrarium). Pixel centres in Web Mercator.
    raw = Image.open(ROOT / 'source/terrarium-12-3018-1720.png')
    lat, lon = city['lat'], city['lon']
    x = (4096 * (lon + 180) / 360 - 3018) * 256 - .5
    y = (2048 * (1 - math.asinh(math.tan(math.radians(lat))) / math.pi) - 1720) * 256 - .5
    spacing = 40075016.686 * math.cos(math.radians(lat)) / 2**20
    return dict(x=x-58, y=y-87, spacing=spacing, rows=[
        [round(r * 256 + g + b / 256 - 32768, 2) for r, g, b in
         (raw.getpixel((i, j)) for i in range(58, 199))] for j in range(87, 227)])


def ground(city):
    rng = random.Random(4288)
    im = Image.new('RGB', (4096, 4096), '#858947')
    draw = ImageDraw.Draw(im)
    def points(path):
        return [(round(2048 + x*3.2), round(2048 - y*3.2)) for x,y in path]
    # Irregular illustrative plot boundaries over unmapped land.
    colors = ['#a9b15c','#cfb446','#81974c','#858f44','#b69a54','#d2c257','#abc064','#889347','#778d45','#b7b861']
    def field(poly):
        draw.polygon(poly, rng.choice(colors), '#747d40', width=3)
        a,b,c,d=poly
        for n in range(6,97,6):
            def along(s,t): return tuple(i+(j-i)*n/100 for i,j in zip(s,t))
            draw.line([along(a,b),along(d,c)], '#92944a', 1)
    for row in range(-1,36):
        x = rng.randint(-230,0)
        y = row*122
        while x<4130:
            w = rng.randint(48,210)
            h = rng.randint(-14,14)
            field([(x,y),(x+w,y),(x+w+36+h,y+122),(x+36,y+122)])
            x += w
    im = im.rotate(-24,Image.Resampling.BILINEAR,fillcolor='#8f9946')
    draw=ImageDraw.Draw(im)
    for path,kind in city['areas']:
        if kind=='trees':draw.polygon(points(path),'#71814d')
        if kind=='town':draw.polygon(points(path),'#bda880')
        if kind=='field':draw.line(points(path+[path[0]]),'#787932',6)
    for path,*_ in city['buildings']:
        draw.line(points(path+[path[0]]),'#b2a176',16,joint='curve')
    for path,w in city['roads']:
        draw.line(points(path),'#c8b493',round(w*3.2+4),joint='curve')
    # Soften the crop pattern and add seeded soil variation.
    grain=Image.frombytes('L',(1024,1024),rng.randbytes(1024**2)).resize(im.size)
    return Image.blend(im.filter(ImageFilter.GaussianBlur(.75)),grain.convert('RGB'),.09)


def main():
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument('--osm',type=Path, help='Optional local OSM API map JSON at the original bounds')
    args = ap.parse_args()
    data = covered()
    if args.osm:
        raw = json.loads(args.osm.read_bytes())
        data = process(raw,data['lat'],data['lon'],data['size'],
                       111320*math.cos(math.radians(data['lat'])),data['name'])
        data['streets'] = street_tags(raw, data['roads'])
    if not data['buildings'] or len(data['stops']) != 4:
        ap.error('Use a complete Khokana extract with all four landmarks.')
    out=ROOT/'public'
    out.mkdir(exist_ok=True)
    for key, value in [('village',data), ('height',elevation(data))]:
        (out/(key+'.json')).write_text(json.dumps(value,separators=(',',':')))
    ground(data).save(out/'land.webp',quality=80,method=4)
    print(len(data['buildings']), 'buildings,',len(data['roads']),'roads and paths')


if __name__ == '__main__':
    main()
