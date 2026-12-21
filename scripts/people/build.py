"""Build the residents from CC0 MakeHuman HM08 anatomy and custom clothing."""

from pathlib import Path
from urllib.request import urlretrieve
from math import sin, cos, pi
import os
import numpy as np
from scipy.spatial.transform import Rotation
import fast_simplification
from rig import names, glb

ROOT = Path(__file__).resolve().parents[2]
CACHE = Path(os.environ.get("MH_CACHE", ROOT / ".village-cache" / "human"))
CACHE.mkdir(parents=True, exist_ok=True)
URL = "https://raw.githubusercontent.com/makehumancommunity/makehuman/a8bc2d54ff0ac92e78ff71431b1023eda42bf482/makehuman/data/"


def asset(key):
    path = CACHE / key.split("/")[-1]
    if not path.exists():
        urlretrieve(URL + key, path)
    text = path.read_text()
    assert "CC0" in text[:500]
    return text.splitlines()


V = []
groups = {}
for l in asset("3dobjs/base.obj"):
    p = l.split()
    if not p:
        continue
    if p[0] == "v":
        V.append([float(k) for k in p[1:]])
    if p[0] == "g":
        g = groups.setdefault(p[1], [])
    if p[0] == "f":
        g.append([int(k.split("/")[0]) - 1 for k in p[1:]])
V = np.array(V)
quads = np.array(groups["body"])
F = np.concatenate([quads[:, [0, 1, 2]], quads[:, [0, 2, 3]]])


def human(gender, age):
    v = V.copy()
    for a, f in [("young", 1 - age), ("old", age)]:
        if f == 0:
            continue
        for l in asset(f"targets/macrodetails/asian-{gender}-{a}.target"):
            if l and l[0].isdigit():
                i, *d = l.split()
                v[int(i)] += np.array(d, float) * f
    return v


def rgb(c):
    return (
        np.array([(c >> 16) & 255, (c >> 8) & 255, c & 255], float)
        if isinstance(c, int)
        else np.array(c, float)
    )


def blend(a, b, t):
    return (a, b, max(0, min(1, t)))


def torso(y):
    return blend("Hips", "Spine", (y - 0.95) / 0.19)


class Mesh:
    def __init__(self):
        self.verts = []
        self.faces = []
        self.joints = []
        self.weights = []
        self.cols = []

    def vertex(self, p, c, j):
        self.verts.append(p)
        self.cols.append(rgb(c))
        a, b, t = (j, j, 0) if isinstance(j, str) else j
        weight = round(t * 255)
        self.joints.append(
            [
                names.index(a) if weight < 255 else 0,
                names.index(b) if weight else 0,
                0,
                0,
            ]
        )
        self.weights.append([255 - weight, weight, 0, 0])
        return len(self.verts) - 1

    def bridge(self, A, B, wrap=True):
        for k in range(len(A) if wrap else len(A) - 1):
            n = (k + 1) % len(A)
            self.faces.extend([[A[k], A[n], B[n]], [A[k], B[n], B[k]]])

    def rings(self, rows, c, j, N=16, fold=0, warp=None):
        last = None
        for y, rx, rz, x, z, *tone in rows:
            ring = []
            for i in range(N):
                a = i * 2 * pi / N
                r = 1 + fold * (sin(7 * a + 2 * y) + 0.51 * cos(5 * a - y))
                p = [x + rx * sin(a) * r, y, z + rz * cos(a) * r]
                if warp:
                    p = warp(p, a)
                shade = (tone[0] if tone else 1) * (1 + (r - 1) * 1.75)
                ring.append(self.vertex(p, rgb(c) * shade, j(p) if callable(j) else j))
            if last:
                self.bridge(last, ring)
            last = ring

    def oval(self, pos, size, c, j, n=9):
        x, y, z = pos
        rx, ry, rz = size
        self.rings(
            [
                (y + ry * sin(t), rx * cos(t), rz * cos(t), x, z)
                for t in np.linspace(-1.565, 1.565, 7)
            ],
            c,
            j,
            n,
        )

    def line(self, points, r, c, j, n=6):
        last = None
        for i, p in enumerate(points):
            d = np.subtract(points[min(i + 1, len(points) - 1)], points[max(0, i - 1)])
            d = d / np.linalg.norm(d)
            a = np.cross(d, [0, 0, 1] if abs(d[2]) < 0.95 else [1, 0, 0])
            a = a / np.linalg.norm(a)
            b = np.cross(a, d)
            ring = [
                self.vertex(
                    p + r * (a * sin(t) + b * cos(t)), c, j(p) if callable(j) else j
                )
                for t in np.arange(n) * 2 * pi / n
            ]
            if last:
                self.bridge(last, ring)
            last = ring

    def anatomy(self, v, mask, limit, transform, color, j):
        src = F[mask[F].all(axis=1)]
        ids, tri = np.unique(src.flatten(), return_inverse=True)
        points, faces = fast_simplification.simplify(
            v[ids].copy(), tri.reshape(-1, 3).astype("i"), target_count=limit
        )
        start = len(self.verts)
        for raw in points:
            p = transform(raw)
            self.vertex(p, color(p) if callable(color) else color, j)
        self.faces.extend((faces + start).tolist())


def head(
    m,
    v,
    skin,
    hair,
):
    eye = v[np.array(groups["joint-l-eye"]).flatten()].mean(axis=0)
    scale = 0.105

    def local(p):
        return (p - [0, eye[1], eye[2]]) * scale + [0, 1.59, 0.085]

    def shade(p):
        x, y, z = p
        tint = rgb(skin) * (1 - 0.24 * max(0, min(1, (1.504 - y) * 28)))
        if (
            y > 1.63
            or (z < 0.009 and y > 1.511)
            or (abs(x) > 0.061 and z < 0.061 and y > 1.585)
        ):
            return rgb(hair)
        if z > 0.086 and abs(y - 1.527) < 0.008 and abs(x) < 0.029:
            return tint * [0.79, 0.55, 0.58]
        if z > 0.071 and abs(y - 1.59) < 0.014:
            return tint * 0.83
        return tint

    m.anatomy(v, v[:, 1] > eye[1] - 1.74, 2400, local, shade, "Head")
    # Dark hair surrounds the temples. Iris and eyebrows sit on the face.
    for s in [-1, 1]:
        x = eye[0] * scale * s
        m.oval((x, 1.59, 0.085), (0.014, 0.0135, 0.019), 0xD7C5A9, "Head", 12)
        m.oval((x, 1.59, 0.103), (0.0054, 0.0056, 0.0023), 0x281B16, "Head")
        m.line(
            [
                (s * x1, y, z)
                for x1, y, z in [
                    (0.014, 1.608, 0.109),
                    (0.028, 1.611, 0.107),
                    (0.042, 1.611, 0.101),
                    (0.052, 1.607, 0.096),
                ]
            ],
            0.0026,
            hair,
            "Head",
        )
    m.rings(
        [
            (1.362, 0.058, 0.061, 0, 0.003),
            (1.45, 0.053, 0.05, 0, 0.009),
            (1.506, 0.054, 0.048, 0, 0.019),
        ],
        skin,
        lambda p: blend("Spine", "Head", (p[1] - 1.411) / 0.052),
    )


def hat(m):
    # Diamond bands in a woven Dhaka-inspired palette.
    def point(t, v):
        return [
            (0.080 - 0.008 * v) * sin(t) + 0.012 * v,
            1.626 + v * (0.107 + 0.016 * cos(2 * t)) - 0.011 * v * sin(t),
            0.012 + (0.107 - 0.015 * v) * cos(t),
        ]

    m.rings(
        [(1.622, 0.081, 0.109, 0, 0.012), (1.634, 0.081, 0.109, 0, 0.012)],
        0x352636,
        "Head",
        32,
    )
    tones = [
        0x3D2835,
        0xD78A62,
        0x952F37,
        0xF0D4AB,
        0x9F3834,
        0x3E2F46,
        0xD0B17B,
        0x713241,
    ]
    for i in range(64):
        for j in range(10):
            k = (abs(i % 8 - 4) + abs(j - 5)) % 8
            c = tones[k] if j not in [0, 9] else 0x542735
            f = [
                m.vertex(point(a * pi / 32, b / 10), c, "Head")
                for a, b in [(i, j), (i + 1, j), (i + 1, j + 1), (i, j + 1)]
            ]
            m.faces.extend([f[:3], [f[0], f[2], f[3]]])
    m.line([point(a, 1) for a in np.linspace(0, 2 * pi, 41)], 0.0032, 0x552835, "Head")
    center = m.vertex([0.012, 1.715, 0.012], 0x6C333B, "Head")
    for i in range(64):
        m.faces.append(
            [center]
            + [m.vertex(point(a * pi / 32, 1), 0x854454, "Head") for a in (i + 1, i)]
        )


def limbs(m, v, skin, sleeve, pants, width):
    for s, l in [(1, "L"), (-1, "R")]:

        def leg(p):
            y = p[1]
            if y > 0.825:
                return blend("Thigh" + l, "Hips", (y - 0.825) / 0.12)
            return blend("Shin" + l, "Thigh" + l, (y - 0.427) / 0.145)

        x = 0.093 * s
        if pants is not None:
            m.rings(
                [
                    (y, w * width, d, x, z, t)
                    for y, w, d, z, t in [
                        (0.108, 0.042, 0.045, 0, 0.7),
                        (0.144, 0.047, 0.053, 0, 1),
                        (0.207, 0.048, 0.064, 0, 0.87),
                        (0.22, 0.053, 0.067, 0, 1),
                        (0.375, 0.065, 0.077, -0.011, 0.9),
                        (0.45, 0.063, 0.072, 0, 1),
                        (0.498, 0.064, 0.078, 0, 0.88),
                        (0.527, 0.074, 0.085, 0, 1),
                        (0.56, 0.075, 0.079, -0.006, 0.77),
                        (0.63, 0.087, 0.106, -0.005, 1),
                        (0.77, 0.092, 0.118, 0, 0.98),
                        (0.887, 0.098, 0.115, 0, 0.8),
                        (0.966, 0.082, 0.096, 0, 0.65),
                    ]
                ],
                pants,
                leg,
                22,
                0.037,
            )
        m.rings(
            [
                (0.002, 0.052, 0.136, x, 0.059),
                (0.023, 0.055, 0.14, x, 0.06),
                (0.045, 0.056, 0.137, x, 0.06),
                (0.071, 0.051, 0.122, x, 0.049),
                (0.093, 0.049, 0.073, x, 0.016),
                (0.13, 0.051, 0.056, x, 0),
                (0.135, 0.04, 0.05, x, 0),
            ],
            0x342621,
            "Foot" + l,
        )
        m.rings(
            [(0.003, 0.055, 0.137, x, 0.061), (0.022, 0.056, 0.143, x, 0.06)],
            0x1C1819,
            "Foot" + l,
        )

        def arm(p):
            y = p[1]
            if y > 1.352:
                return blend("UpperArm" + l, "Spine", (y - 1.352) / 0.107)
            return blend("Forearm" + l, "UpperArm" + l, (y - 1.045) / 0.115)

        ax = 0.212 * s
        m.rings(
            [
                (y, w, d, ax + shift * s, 0, t)
                for y, w, d, shift, t in [
                    (0.843, 0.039, 0.041, 0, 0.8),
                    (0.877, 0.039, 0.043, 0, 1),
                    (0.888, 0.05, 0.05, 0, 0.89),
                    (0.989, 0.052, 0.055, 0, 1),
                    (1.055, 0.047, 0.049, 0, 0.93),
                    (1.09, 0.054, 0.058, 0, 0.75),
                    (1.122, 0.051, 0.056, 0, 1),
                    (1.136, 0.057, 0.06, 0, 0.89),
                    (1.26, 0.062, 0.069, -0.007, 1),
                    (1.359, 0.072, 0.085, -0.017, 1),
                    (1.398, 0.064, 0.069, -0.026, 1),
                    (1.426, 0.035, 0.041, -0.038, 1),
                    (1.432, 0.002, 0.002, -0.043, 1),
                ]
            ],
            sleeve,
            arm,
            18,
            0.025,
        )

        def joint(key):
            return v[np.array(groups["joint-" + l.lower() + "-" + key]).flatten()].mean(
                axis=0
            )

        wrist = joint("hand")
        d = wrist - joint("elbow")
        d /= np.linalg.norm(d)
        rot = Rotation.align_vectors([[0, -1, 0]], [d])[0]
        m.anatomy(
            v,
            ((v - wrist) @ d > -0.35) & (v[:, 0] * s > 3.58),
            490,
            lambda p: rot.apply(p - wrist) * 0.098 + [ax, 0.845, 0],
            skin,
            "Hand" + l,
        )


def daura():
    skin = 0xAD6C48
    hair = 0x372F2B
    v = human("male", 0.49)
    m = Mesh()
    head(m, v, skin, hair)
    hat(m)
    for s in [-1, 1]:
        m.line(
            [
                (s * 0.002, 1.54, 0.118),
                (s * 0.014, 1.539, 0.115),
                (s * 0.027, 1.532, 0.109),
                (s * 0.032, 1.525, 0.104),
            ],
            0.0048,
            hair,
            "Head",
        )
    cream = 0xEEE0C1
    limbs(m, v, skin, cream, 0xE3D7BF, 1)

    def cloth(p):
        if p[1] < 0.945:
            return blend(
                "Hips", "ThighL" if p[0] > 0 else "ThighR", (0.945 - p[1]) / 0.178
            )
        return torso(p[1])

    m.rings(
        [
            (y, w, d, 0, z, t)
            for y, w, d, z, t in [
                (0.763, 0.198, 0.154, 0.004, 0.83),
                (0.773, 0.197, 0.152, 0.004, 1),
                (0.857, 0.19, 0.146, 0, 0.95),
                (0.967, 0.176, 0.126, 0, 0.85),
                (1.08, 0.16, 0.115, 0, 1),
                (1.27, 0.183, 0.121, 0, 1),
                (1.371, 0.170, 0.093, 0, 1),
                (1.435, 0.093, 0.067, 0, 1),
                (1.44, 0.066, 0.066, 0, 0.89),
                (1.474, 0.064, 0.064, 0.006, 1),
            ]
        ],
        cream,
        cloth,
        32,
        0.022,
    )
    m.rings(
        [
            (y, w, d, 0, 0, t)
            for y, w, d, t in [
                (0.949, 0.187, 0.145, 0.77),
                (0.964, 0.187, 0.145, 1),
                (1.071, 0.176, 0.14, 0.87),
                (1.214, 0.182, 0.136, 0.95),
                (1.314, 0.195, 0.134, 1),
                (1.398, 0.175, 0.114, 0.97),
                (1.433, 0.11, 0.085, 1),
                (1.438, 0.085, 0.079, 0.8),
            ]
        ],
        0x40404A,
        cloth,
        26,
        0.01,
    )
    # Crossed front, welt pockets, gilt buttons
    collar = [
        (-0.086, 1.442, 0.063),
        (-0.066, 1.41, 0.123),
        (0, 1.25, 0.148),
        (0.066, 1.41, 0.123),
        (0.086, 1.442, 0.063),
    ]
    for i in range(4):
        m.faces.append(
            [
                m.vertex(p, cream, "Spine")
                for p in (collar[i], collar[i + 1], (0, 1.441, 0.12))
            ]
        )
    m.line(collar, 0.008, 0x2C2930, "Spine")
    m.line([(0.053, 1.436, 0.128), (-0.04, 1.357, 0.135)], 0.003, 0xBA9A79, "Spine")
    m.line([(0, 0.955, 0.148), (0, 1.25, 0.14)], 0.003, 0x202126, "Spine")
    for i in range(5):
        m.oval(
            (0.009, 1 + i * 0.054, 0.144),
            (0.007, 0.007, 0.004),
            0xC39C63,
            cloth((0, 1 + i * 0.054, 0)),
            7,
        )
    for s in [-1, 1]:
        m.line(
            [
                (s * 0.064, 1.058, 0.136),
                (s * 0.108, 1.066, 0.114),
                (s * 0.146, 1.085, 0.087),
            ],
            0.006,
            0x282735,
            "Spine",
        )
    return m


def resident(style, gender, age, skin, hair, shirt, pants, width):
    m = Mesh()
    v = human(gender, age)
    head(m, v, skin, hair)
    female = gender == "female"
    wrap = style in ["Haku", "Sari"]
    long = style == "Kurta"
    # Crown, swept sides, gathered hair and small jewellery
    m.oval((0, 1.626, 0.002), (0.084, 0.083, 0.104), hair, "Head", 22)
    for s in (-1, 1):
        m.oval(
            (s * 0.046, 1.649, 0.049),
            (0.042, 0.042, 0.062),
            rgb(hair) * 1.1,
            "Head",
            12,
        )
        if female:
            m.oval((s * 0.082, 1.531, 0.025), (0.006, 0.011, 0.006), 0xF0B64C, "Head")
    if female:
        m.oval((0, 1.58, -0.052), (0.083, 0.091, 0.073), hair, "Head", 16)
        m.oval(
            (0, 1.532 if long else 1.596, -0.121),
            (0.062, 0.058, 0.059),
            rgb(hair) * 0.92,
            "Head",
            16,
        )
        if wrap:
            m.oval((0, 1.616, 0.114), (0.004, 0.006, 0.004), 0xB2261A, "Head")
    if style == "Rider":
        m.oval((0, 1.658, 0), (0.109, 0.096, 0.127), 0x29313A, "Head", 20)
        m.line(
            [
                (0.104 * sin(t), 1.636, 0.131 * cos(t))
                for t in np.linspace(-1.58, 1.58, 16)
            ],
            0.008,
            0x93949A,
            "Head",
        )
        for s in (-1, 1):
            m.oval((s * 0.091, 1.585, 0.005), (0.018, 0.06, 0.06), 0x29282A, "Head")
    limbs(m, v, skin, shirt, None if wrap else pants, width)

    def cloth(p):
        return torso(p[1])

    def skirt(p):
        x, y, z = p
        if y >= 0.94:
            return torso(y)
        side = "L" if x > 0 else "R"
        if y > 0.81:
            return blend("Thigh" + side, "Hips", (y - 0.81) / 0.13)
        if abs(x) < 0.064:
            key = "Shin" if y < 0.51 else "Thigh"
            return blend(key + "R", key + "L", 0.5 + x / 0.128)
        return blend("Shin" + side, "Thigh" + side, (y - 0.41) / 0.18)

    depth = width * (1.035 if female else 1)
    chest = [
        (0.862, 0.215, 0.152, 0, 0.78),
        (0.875, 0.214, 0.152, 0, 1),
        (0.95, 0.194, 0.144, 0, 1),
        (1.018, 0.174, 0.133, 0, 0.8),
        (1.06, 0.162, 0.133, 0.003, 1),
        (1.15, 0.154 if female else 0.167, 0.121, 0, 0.9),
        (1.231, 0.176, 0.134, 0.01, 1),
        (1.278, 0.18, 0.136, 0.012, 1),
        (1.328, 0.187, 0.127, 0.004, 0.98),
        (1.387, 0.21, 0.103, 0.001, 1),
        (1.433, 0.115, 0.077, 0, 1),
        (1.445, 0.054, 0.053, 0.004, 0.83),
    ]
    m.rings(
        [(y, w * width, d * depth, 0, z, t) for y, w, d, z, t in chest],
        shirt,
        cloth,
        32,
        0.021,
    )
    gold = 0xE4B775
    if wrap or long:
        border = 0xC62028 if style == "Haku" else gold
        color = pants if wrap else shirt
        hem = 0.14 if wrap else 0.584

        def tube(rows, c):
            m.rings(
                [(y, w * width, d * depth, 0, 0, t) for y, w, d, t in rows],
                c,
                skirt,
                48,
                0.048,
            )

        tube(
            [
                (hem, 0.227, 0.167, 0.86),
                (hem + 0.07, 0.225, 0.168, 1),
                (0.69, 0.215, 0.164, 0.95),
                (0.81, 0.211, 0.162, 1),
                (0.956, 0.199, 0.153, 0.9),
                (1.036, 0.184, 0.146, 1),
            ],
            color,
        )
        tube(
            [
                (hem, 0.229, 0.17, 0.78),
                (hem + 0.023, 0.23, 0.172, 1),
                (hem + 0.076, 0.228, 0.172, 0.86),
            ],
            border,
        )
        tube([(hem + 0.083, 0.228, 0.172, 1), (hem + 0.09, 0.228, 0.172, 1)], gold)
        if wrap:
            band = 0xF1E7CC if style == "Haku" else border
            tube(
                [
                    (1.004, 0.193, 0.154, 0.85),
                    (1.024, 0.193, 0.154, 1),
                    (1.073, 0.185, 0.149, 0.89),
                    (1.085, 0.184, 0.148, 1),
                ],
                band,
            )

        # Bias-cut drape goes over the left shoulder, follows the chest
        # and falls to the opposite hip, with a double border and folds.
        def drape(rows, c):
            last = None
            for x, y, z, w in rows:
                r = []
                for i in range(17):
                    u = i / 8 - 1
                    p = [
                        (x + w * u) * width,
                        y - 0.044 * u,
                        z * depth + 0.005 * sin(u * 13),
                    ]
                    tint = border if i in (1, 15) else gold if i in (0, 16) else c
                    r.append(
                        m.vertex(p, rgb(tint) * (0.91 + 0.09 * cos(13 * u)), cloth(p))
                    )
                if last:
                    m.bridge(last, r, False)
                last = r

        drape(
            [
                (-0.147, 1.005, 0.118, 0.038),
                (-0.119, 1.08, 0.142, 0.055),
                (-0.051, 1.157, 0.139, 0.067),
                (0.022, 1.227, 0.16, 0.074),
                (0.087, 1.31, 0.151, 0.064),
                (0.123, 1.391, 0.106, 0.052),
                (0.128, 1.437, 0.033, 0.044),
                (0.125, 1.421, -0.076, 0.044),
                (0.094, 1.345, -0.128, 0.054),
                (0.028, 1.22, -0.135, 0.073),
                (-0.077, 1.08, -0.141, 0.059),
                (-0.147, 1.005, -0.117, 0.038),
            ],
            color if wrap else pants,
        )
        m.line(
            [
                (-0.07, 1.428, 0.075),
                (-0.06, 1.384, 0.117),
                (0, 1.333, 0.149),
                (0.067, 1.39, 0.105),
            ],
            0.003,
            gold,
            "Spine",
        )
    else:
        # Knit waistband, shirt opening and raised collar
        m.rings(
            [
                (0.854, 0.22 * width, 0.152 * depth, 0, 0),
                (0.896, 0.22 * width, 0.152 * depth, 0, 0),
            ],
            rgb(shirt) * 0.77,
            "Hips",
            26,
        )
        m.rings(
            [(1.421, 0.093, 0.084, 0, 0), (1.459, 0.066, 0.072, 0, 0.003)],
            rgb(shirt) * 0.88,
            "Spine",
            24,
        )
        m.line(
            [
                (0, y, z * depth + 0.007)
                for y, w, z in [
                    (0.886, 0, 0.15),
                    (1.08, 0, 0.136),
                    (1.152, 0, 0.123),
                    (1.283, 0, 0.152),
                    (1.387, 0, 0.106),
                    (1.44, 0, 0.08),
                ]
            ],
            0.004,
            0x332929,
            cloth,
        )
        for s in [-1, 1]:
            m.line(
                [(s * 0.08, 0.966, 0.137 * depth), (s * 0.131, 1.045, 0.103 * depth)],
                0.006,
                rgb(shirt) * 0.76,
                cloth,
            )
    return m


if __name__ == "__main__":
    glb(
        ROOT / "public/residents.glb",
        {
            "Daura": daura(),
            "Haku": resident(
                "Haku", "female", 0.74, 0xAD6747, 0x514442, 0x93232D, 0x22212B, 1.074
            ),
            "Kurta": resident(
                "Kurta", "female", 0.05, 0xB97351, 0x271C1B, 0x15787B, 0xE9C885, 0.945
            ),
            "Sari": resident(
                "Sari", "female", 0.42, 0x9F5E41, 0x2B1D20, 0x5D2341, 0xBC4038, 1.028
            ),
            "Jacket": resident(
                "Jacket", "male", 0, 0xB97551, 0x241919, 0x2D556A, 0x323039, 0.963
            ),
            "Elder": resident(
                "Elder", "male", 1, 0x99583F, 0xA59C94, 0x82553E, 0x50473E, 1.105
            ),
            "Rider": resident(
                "Rider", "male", 0.18, 0xA76745, 0x201715, 0x473D3A, 0x364058, 1.02
            ),
        },
    )
