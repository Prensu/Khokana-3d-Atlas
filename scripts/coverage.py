"""Screen supplementary footprints and align OSM street tags with the frozen atlas."""
import argparse
import gzip
import hashlib
import json
import math

from shapely import LineString, Point, Polygon, STRtree, box
from prepare import ROOT, original, process, street_tags

BASE_ID = 8_000_000_000_000  # Separate namespace for inferred outlines.


def frontages(houses, roads):
    """Pick one visible approach per outer building without crossing another lot."""
    walls = STRtree([Polygon(p) for p, *_ in houses])
    lanes = STRtree([LineString(p) for p, _ in roads])
    result = {}
    for index, (ring, _, basis, _, key) in enumerate(houses):
        if basis != 'estimate' or Polygon(ring).centroid.distance(Point(0, 0)) < 85:
            continue
        choices = []
        for edge, a in enumerate(ring):
            b = ring[(edge+1) % len(ring)]
            side = LineString([a, b])
            if side.length < 2.6:
                continue
            mid = side.centroid
            lane = lanes.geometries[lanes.nearest(mid)]
            approach = LineString([mid, lane.interpolate(lane.project(mid))])
            if not .5 < approach.length < 15:
                continue
            # Reject tangential approaches and paths going back through the house.
            dx, dy = b[0]-a[0], b[1]-a[1]
            x, y = approach.coords[-1]
            alignment = abs(dx*(y-mid.y)-dy*(x-mid.x))/(side.length*approach.length)
            if alignment < .65 or any(i != index for i in walls.query(approach, predicate='intersects')):
                continue
            if approach.intersection(walls.geometries[index]).length > .01:
                continue
            choices.append((approach.length/alignment, edge))
        if choices:
            result[str(key)] = min(choices)[1]
    return result


def build(osm, buildings):
    data = original()
    lat, lon = data['lat'], data['lon']
    scale = 111320 * math.cos(math.radians(lat))
    raw = json.loads(osm.read_bytes())
    fresh = process(raw, lat, lon, data['size'], scale, data['name'])
    if fresh['roads'] != data['roads']:
        raise ValueError('Review changed road geometry before merging.')
    streets = street_tags(raw, data['roads'])

    # Preserve the historic centre, tour stops, pavement, pond edges and existing lots.
    excluded = [Polygon(p).buffer(.8) for p, *_ in data['buildings']]
    excluded.extend(LineString(p).buffer(w / 2 + .85) for p, w in data['roads'])
    excluded.extend(Polygon(p).buffer(3) for p, kind in data['areas'] if kind == 'water')
    excluded.extend(Point(x, y).buffer(12) for _, x, y, *_ in data['stops'])
    excluded.extend([Point(0, 0).buffer(85), Point(362, -225).buffer(16)])
    tree = STRtree(excluded)
    bounds = box(-496, -496, 496, 496)
    extras = []
    accepted = []

    def clear(p):
        return (p.is_valid and bounds.contains(p) and not len(tree.query(p, predicate='intersects'))
                and all(p.distance(q) > .8 for q in accepted))

    existing = {b[-1] for b in data['buildings']}
    for house in fresh['buildings']:
        if house[-1] not in existing and clear(p := Polygon(house[0])):
            extras.append(house)
            accepted.append(p)

    candidates = []
    with gzip.open(buildings) as f:
        for line in f:
            feature = json.loads(line)
            confidence = feature['properties']['confidence']
            geom = feature['geometry']
            if confidence < .90 or geom['type'] != 'Polygon' or len(geom['coordinates']) != 1:
                continue
            coords = geom['coordinates'][0]
            if abs(coords[0][0] - lon) > .006 or abs(coords[0][1] - lat) > .005:
                continue
            ring = [[round((x-lon)*scale, 2), round((y-lat)*110820, 2)]
                    for x, y in coords[:-1]]
            candidates.append((confidence, ring))

    for confidence, ring in sorted(candidates, reverse=True):
        p = Polygon(ring)
        if not 24 <= p.area <= 260 or not clear(p) or p.area < .8*p.minimum_rotated_rectangle.area:
            continue
        key = int(hashlib.sha256(json.dumps(ring).encode()).hexdigest()[:10], 16)
        # No ground survey. Low-rise massing only, with conservative roof heights.
        floors = 1 if p.area < 42 else 2 + (key % 4 == 0)
        extras.append([ring, round(floors*3.1, 1), 'estimate', '', BASE_ID+key])
        accepted.append(p)
    fronts = frontages(data['buildings'] + extras, data['roads'])
    return dict(buildings=extras, streets=streets, fronts=fronts)


if __name__ == '__main__':
    from pathlib import Path
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('osm', type=Path)
    parser.add_argument('buildings', type=Path)
    args = parser.parse_args()
    overlay = build(args.osm, args.buildings)
    print(len(overlay['buildings']), 'additional buildings')
    (ROOT/'source/coverage.json').write_text(json.dumps(overlay, separators=(',', ':'))+'\n')
