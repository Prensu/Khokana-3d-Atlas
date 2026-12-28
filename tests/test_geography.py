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
        from scripts.prepare import covered
        self.assertEqual(self.data, covered())
        base = original()
        self.assertEqual(self.data['buildings'][:930], base['buildings'])
        for key in ('roads', 'areas', 'stops'):
            self.assertEqual(self.data[key], base[key])
        self.assertEqual(len(self.data['streets']), len(self.data['roads']))
        self.assertIn([385614911, 'pedestrian', False], self.data['streets'])
        self.assertEqual((self.data['lat'], self.data['lon']), (27.63578, 85.2981))
        self.assertEqual(len(self.data['buildings']), 1014)
        self.assertEqual(len(self.data['roads']), 71)
        self.assertEqual(len(self.data['areas']), 18)
        self.assertEqual(len(self.data['stops']), 4)

    def test_frontages(self):
        houses = {str(b[-1]): b[0] for b in self.data['buildings']}
        for key, edge in self.data['fronts'].items():
            self.assertTrue(0 <= edge < len(houses[key]))
        for ring, height, basis, _, key in self.data['buildings'][930:]:
            self.assertTrue(key >= 8_000_000_000_000)
            self.assertEqual(basis, 'estimate')
            self.assertTrue(all(max(abs(x), abs(n)) <= 496 for x, n in ring))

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
        self.assertEqual(sum(item[2]=='estimate' for item in b),997)
        self.assertTrue(all(h>0 and len(p)>=3 for p,h,*_ in b))
