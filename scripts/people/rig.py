"""Write a Y-up, metre-scale glTF skin with shared joint names and motion."""

import json, struct
import numpy as np
from scipy.spatial.transform import Rotation
from math import sin, cos, pi, atan2, acos, sqrt

JOINTS = {
    "Hips": (None, (0, 0.943, 0)),
    "Spine": ("Hips", (0, 1.04, 0)),
    "Head": ("Spine", (0, 1.452, 0)),
}
for s, l in [(1, "L"), (-1, "R")]:
    JOINTS.update(
        {
            "UpperArm" + l: ("Spine", (0.212 * s, 1.387, 0)),
            "Forearm" + l: ("UpperArm" + l, (0.212 * s, 1.102, 0)),
            "Hand" + l: ("Forearm" + l, (0.212 * s, 0.848, 0)),
            "Thigh" + l: ("Hips", (0.093 * s, 0.943, 0)),
            "Shin" + l: ("Thigh" + l, (0.093 * s, 0.503, 0)),
            "Foot" + l: ("Shin" + l, (0.093 * s, 0.085, 0)),
        }
    )
names = list(JOINTS)


def pose(kind, t):
    walk = kind == "Walk"
    chat = kind == "Talk"
    sit = kind == "Sit"
    ride = kind == "Ride"
    wave = sin(2 * pi * t)
    cycle = cos(2 * pi * t)
    # A seated resident occasionally gets up, looks around and sits
    # again. The hips move forward before rising, over fixed ankles.
    rise = 0
    if sit:
        u = max(0, min(1, (min(t, 1 - t) - 0.29) / 0.085))
        rise = u * u * (3 - 2 * u)
        wave, cycle = sin(10 * pi * t), cos(10 * pi * t)
    rot = {}
    if walk:
        height = 0.884 - 0.021 * cos(4 * pi * t)
        rot["Spine"] = (0.045, 0.081 * cycle, -0.017 * wave)
        rot["Head"] = (-0.056, -0.058 * cycle, 0.015 * wave)
    else:
        height = (0.421 + 0.511 * rise) if sit else 0.808 if ride else 0.932
        rot["Spine"] = (
            (
                0.32
                if ride
                else (0.14 * (1 - rise) + 0.49 * sin(pi * rise)) if sit else 0.018
            )
            + 0.012 * wave,
            0.059 * wave if chat else 0.018 * wave,
            0.009 * cycle,
        )
        rot["Head"] = (
            -rot["Spine"][0] + (0.074 * sin(t * 6 * pi) if chat else 0.024 * wave),
            (0.2 if chat else 0.105) * cycle,
            0.018 * wave,
        )
    position = [
        0.024 * wave if walk else 0.006 * wave,
        height,
        0.53 * (rise + 0.12 * sin(pi * rise)),
    ]
    for s, l in [(1, "L"), (-1, "R")]:
        # Two-link IK. Foot travel through the planted half is exactly
        # half of a 1.16 m cycle. Smooth return, matching end velocities.
        q = (t + (0 if s == 1 else 0.5)) % 1
        if walk:
            u = max(0, 2 * q - 1)
            z = 0.29 - 1.16 * q + 1.16 * u * u * (3 - 2 * u)
            lift = 0.126 * sin(pi * u) ** 2
        else:
            z = 0.53 - position[2] + s * 0.051 if sit else 0.145 if ride else 0.041 * s
            lift = 0.239 if ride else 0
        dy = height - 0.085 - lift
        length = min(0.858, sqrt(dy * dy + z * z))
        knee = acos(
            max(-1, min(1, (length**2 - 0.44**2 - 0.418**2) / (2 * 0.44 * 0.418)))
        )
        thigh = -atan2(z, dy) - atan2(0.418 * sin(knee), 0.44 + 0.418 * cos(knee))
        rot["Thigh" + l] = (thigh, 0, -position[0] / max(0.6, dy))
        rot["Shin" + l] = (knee, 0, 0)
        rot["Foot" + l] = (
            -knee - thigh + 0.22 * lift / 0.126 if walk else -knee - thigh,
            0,
            0,
        )
        arm = 0.085 + 0.035 * wave
        elbow = -0.195
        spread = 0.087
        if walk:
            arm = 0.31 * cycle * s + 0.096
            elbow = -0.195 + 0.12 * cycle * s
        if chat and s == -1:
            arm = -0.27 - 0.23 * wave
            elbow = -1.05 - 0.32 * sin(4 * pi * t)
            spread = 0.28 + 0.11 * cycle
        if sit:
            arm, elbow, spread = (
                -0.44 + 0.52 * rise + 0.025 * wave,
                -0.96 + 0.77 * rise,
                -0.09 + 0.19 * rise,
            )
        if ride:
            arm, elbow, spread = -1.31, -0.52, 0.115
        rot["UpperArm" + l] = (arm, 0, spread * s)
        rot["Forearm" + l] = (elbow, 0, -0.065 * s)
        rot["Hand" + l] = (-0.05, 0.14 * s, 0)
    return position, rot


def glb(path, meshes):
    buf = bytearray()
    doc = {
        "asset": {
            "version": "2.0",
            "generator": "Khokana Village Atlas",
            "copyright": "MakeHuman HM08 portions CC0 1.0. See docs/residents.md.",
        },
        "scene": 0,
        "scenes": [{"nodes": [0]}],
        "nodes": [],
        "skins": [],
        "meshes": [],
        "bufferViews": [],
        "accessors": [],
        "animations": [],
        "materials": [
            {
                "doubleSided": True,
                "pbrMetallicRoughness": {"metallicFactor": 0, "roughnessFactor": 0.83},
            }
        ],
    }

    def pack(values, typ="VEC3", dtype="f", norm=False):
        a = np.asarray(values, dtype=dtype)
        view = len(doc["bufferViews"])
        doc["bufferViews"].append(
            {"buffer": 0, "byteOffset": len(buf), "byteLength": a.nbytes}
        )
        buf.extend(a.tobytes())
        buf.extend(b"\x00" * (-len(buf) % 4))
        acc = {
            "bufferView": view,
            "componentType": {"f": 5126, "B": 5121, "H": 5123}[dtype],
            "type": typ,
            "count": len(a),
        }
        if norm:
            acc["normalized"] = True
        if typ == "VEC3" and dtype == "f" or typ == "SCALAR" and dtype == "f":
            acc.update(
                min=np.atleast_1d(a.min(0)).tolist(),
                max=np.atleast_1d(a.max(0)).tolist(),
            )
        doc["accessors"].append(acc)
        return view

    matrices = []
    for name, (parent, pos) in JOINTS.items():
        xyz = np.array(pos) - np.array(JOINTS[parent][1] if parent else [0, 0, 0])
        node = {"name": name, "translation": xyz.tolist()}
        children = [i for i, k in enumerate(names) if JOINTS[k][0] == name]
        if children:
            node["children"] = children
        doc["nodes"].append(node)
        m = np.eye(4)
        m[:3, 3] = -np.array(pos)
        matrices.append(m.T.flatten())
    doc["skins"].append(
        {
            "joints": list(range(len(names))),
            "inverseBindMatrices": pack(matrices, "MAT4"),
            "skeleton": 0,
        }
    )
    for name, m in meshes.items():
        pos = np.array(m.verts)
        f = np.array(m.faces)
        u, v, w = pos[f].transpose(1, 0, 2)
        normals = np.cross(v - u, w - u)
        N = np.zeros_like(pos)
        for k in range(3):
            np.add.at(N, f[:, k], normals)
        norms = np.linalg.norm(N, axis=1)
        N[norms < 1e-12] = [0, 1, 0]
        N /= np.linalg.norm(N, axis=1)[:, None]
        col = np.clip(np.array(m.cols), 0, 255) / 255
        rgba = np.column_stack(
            (
                np.where(col < 0.04045, col / 12.92, ((col + 0.055) / 1.055) ** 2.4),
                np.ones(len(col)),
            )
        )
        attrs = {
            "POSITION": pack(pos),
            "NORMAL": pack(N),
            "COLOR_0": pack(np.round(rgba * 65535), "VEC4", "H", True),
            "JOINTS_0": pack(m.joints, "VEC4", "B"),
            "WEIGHTS_0": pack(m.weights, "VEC4", "B", True),
        }
        indices = pack(f.flatten(), "SCALAR", "H")
        for attribute in attrs.values():
            doc["bufferViews"][attribute]["target"] = 34962
        doc["bufferViews"][indices]["target"] = 34963
        doc["scenes"][0]["nodes"].append(len(doc["nodes"]))
        doc["nodes"].append({"name": name, "mesh": len(doc["meshes"]), "skin": 0})
        doc["meshes"].append(
            {
                "name": name,
                "primitives": [
                    {
                        "material": 0,
                        "attributes": attrs,
                        "indices": indices,
                    }
                ],
            }
        )
        print(name, len(pos), "vertices", len(f), "triangles")
    for kind, seconds in [
        ("Idle", 3.8),
        ("Walk", 1.05),
        ("Talk", 2.42),
        ("Sit", 24),
        ("Ride", 2.5),
    ]:
        times = np.linspace(
            0, 1, 41 if kind == "Walk" else 161 if kind == "Sit" else 19
        )
        samples = [pose(kind, t) for t in times]
        anim = {"name": kind, "channels": [], "samplers": []}
        inp = pack(times * seconds, "SCALAR")
        for j, name in enumerate(names):
            if not j:
                data = [p for p, r in samples]
                typ = "VEC3"
            else:
                data = Rotation.from_euler(
                    "xyz", [r[name] for p, r in samples]
                ).as_quat()
                typ = "VEC4"
            anim["samplers"].append({"input": inp, "output": pack(data, typ)})
            anim["channels"].append(
                {
                    "sampler": j,
                    "target": {"node": j, "path": "rotation" if j else "translation"},
                }
            )
        doc["animations"].append(anim)
    doc["buffers"] = [{"byteLength": len(buf)}]
    j = json.dumps(doc, separators=(",", ":")).encode()
    j += b" " * (-len(j) % 4)
    path.write_bytes(
        struct.pack("<4sIII4s", b"glTF", 2, len(buf) + len(j) + 28, len(j), b"JSON")
        + j
        + struct.pack("<I4s", len(buf), b"BIN\0")
        + buf
    )
