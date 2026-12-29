"""Build the opt-in regional ride from OSM XML extracts. See docs/roads.md."""

from pathlib import Path
import xml.etree.ElementTree as ET
import sys, json, math
import networkx as nx
from shapely.geometry import Polygon, LineString, Point
from shapely.ops import unary_union

nodes, ways, tags = {}, {}, {}
for f in sorted(Path(sys.argv[1]).glob("*.xml")):
    for obj in ET.parse(f).getroot():
        i = int(obj.get("id", 0))
        if obj.tag == "node":
            nodes[i] = [
                round((float(obj.get("lon")) - 85.2981) * 98625, 2),
                round((float(obj.get("lat")) - 27.63578) * 110810, 2),
            ]
        elif obj.tag == "way":
            ways[i] = [int(n.get("ref")) for n in obj.findall("nd")]
            tags[i] = {e.get("k"): e.get("v") for e in obj.findall("tag")}

stops = {
    "Khokana Bus Park": 4796457021,
    "Khokana Dobato": 3568824293,
    "DishHome": 5171499026,
    "Bungamati": 3155824509,
    "Radio Nepal Tower": 1459806145,
    "Bhaisepati": 3432933474,
}
graph = nx.Graph()
for i, ids in ways.items():
    t = tags[i]
    road = t.get("highway")
    if road not in (
        "primary",
        "secondary",
        "tertiary",
        "residential",
        "unclassified",
        "living_street",
    ):
        continue
    if (
        t.get("oneway", "no") not in ("no", "false", "0")
        or t.get("junction") == "roundabout"
    ):
        continue
    if any(
        t.get(k) in ("no", "private", "restricted", "destination")
        for k in ("access", "motorcycle", "motor_vehicle", "vehicle")
    ):
        continue
    for a, b in zip(ids, ids[1:]):
        d = math.dist(nodes[a], nodes[b])
        if d > 0:
            graph.add_edge(
                a,
                b,
                weight=d * (1 if road in ("primary", "secondary", "tertiary") else 1.7),
                way=i,
            )

main = max(nx.connected_components(graph), key=len)
start = None
paths = nx.Graph()
dest = []
for name, key in stops.items():
    p = nodes[key]
    end = min(main, key=lambda v: math.dist(nodes[v], p))
    if start is None:
        start = end
    route = nx.shortest_path(graph, start, end, weight="weight")
    print(
        name,
        nodes[end],
        "offset",
        round(math.dist(nodes[end], p)),
        "metres",
        round(sum(math.dist(nodes[a], nodes[b]) for a, b in zip(route, route[1:]))),
    )
    for a, b in zip(route, route[1:]):
        paths.add_edge(a, b, **graph[a][b])
    dest.append([name, end, key, p])
# Clip scenery, never stretch a road through a gap between different ways.
edges = []
lines = []
for a, b, v in paths.edges(data=True):
    i = v["way"]
    w = {"secondary": 9, "tertiary": 6.5}.get(tags[i]["highway"], 4.8)
    edges.append([a, b, w, i])
    lines.append(LineString([nodes[a], nodes[b]]))
roads = unary_union(lines)
band = roads.buffer(100)
houses, water = [], []
for i, ids in ways.items():
    t = tags[i]
    wet = t.get("natural") == "water" or t.get("waterway") == "riverbank"
    if (not wet and "building" not in t) or len(ids) < 4 or ids[0] != ids[-1]:
        continue
    pts = [nodes[j] for j in ids[:-1]]
    if not band.contains(Point(pts[0])):
        continue
    poly = Polygon(pts)
    if not poly.is_valid or poly.area < 8:
        continue
    if wet:
        water.append(pts)
        continue
    levels = t.get("building:levels", "")
    known = levels.isdigit() and 0 < int(levels) <= 15
    h = 3.1 * (int(levels) if known else (2, 3, 3, 4, 2, 1)[i % 6])
    houses.append([pts, round(h, 1), "levels" if known else "estimate", "flat", i])

out = {
    "points": {i: nodes[i] for i in paths},
    "edges": edges,
    "stops": dest,
    "houses": houses,
    "water": water,
}
print(
    len(edges),
    "edges",
    len(houses),
    "buildings",
    len(water),
    "water bodies",
    round(roads.length),
    "m",
)
root = Path(__file__).resolve().parents[1]
(root / "public/roads").mkdir(exist_ok=True)
(root / "public/roads/region.json").write_text(
    json.dumps(out, separators=(",", ":")) + "\n"
)
