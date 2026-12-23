import json
import math
import unittest
from pathlib import Path
from scripts.prepare import ROOT, original, elevation


class GeographyTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.data = json.loads((ROOT / 'public/village.json').read_text())

    def test_snapshot_unchanged(self):
        self.assertEqual(self.data, original())
        self.assertEqual((self.data['lat'], self.data['lon']), (27.63578, 85.2981))
        self.assertEqual(len(self.data['buildings']), 930)
        self.assertEqual(len(self.data['roads']), 71)
        self.assertEqual(len(self.data['areas']), 18)
        self.assertEqual(len(self.data['stops']), 4)

    def test_temple_position(self):
        node, x, n, *_ = self.data['stops'][0]
        self.assertEqual(node, 4344434602)
        lat = self.data['lat'] + n / 110820
        lon = self.data['lon'] + x / (111320 * math.cos(math.radians(self.data['lat'])))
        self.assertAlmostEqual(lat, 27.6357817, places=7)
        self.assertAlmostEqual(lon, 85.2980983, places=7)

    def test_height_grid(self):
        h = elevation(self.data)
        self.assertEqual(h, json.loads((ROOT/'public/height.json').read_text()))
        self.assertTrue(30 < h['spacing'] < 35)
        self.assertGreater(h["x"] * h["spacing"], 1242 + 150)
        self.assertGreater(h["y"] * h["spacing"], 860 + 150)
        self.assertTrue(1300 < h['rows'][round(h['y'])][round(h['x'])] < 1400)
        self.assertTrue(all(1000 < z < 2000 for row in h['rows'] for z in row))

    def test_heights_and_ids(self):
        b = self.data['buildings']
        self.assertEqual(len({item[-1] for item in b}),len(b))
        self.assertEqual(sum(item[2]=='estimate' for item in b),913)
        self.assertTrue(all(h>0 and len(p)>=3 for p,h,*_ in b))
