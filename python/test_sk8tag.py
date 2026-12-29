import json
import os
import sys
import unittest

sys.path.insert(0, os.path.dirname(__file__))
from sk8tag import geohash_encode, encode_sk8tag, decode_sk8tag  # noqa: E402

_V = json.load(open(os.path.join(os.path.dirname(__file__), "..", "conformance-vectors.json")))


class Conformance(unittest.TestCase):
    def test_encode(self):
        for v in _V["encode"]:
            self.assertEqual(geohash_encode(v["lat"], v["lon"], v["length"]), v["geohash"])
            self.assertEqual(encode_sk8tag(v["lat"], v["lon"], v["length"]), v["tag"])

    def test_decode(self):
        for v in _V["encode"] + _V["decode"]:
            d = decode_sk8tag(v["tag"])
            self.assertIsNotNone(d)
            self.assertAlmostEqual(d["lat"], v["center"]["lat"], places=5)
            self.assertAlmostEqual(d["lon"], v["center"]["lon"], places=5)
            self.assertEqual(d["geohash"], v["geohash"])
            self.assertEqual(d["precision"], len(v["geohash"]))

    def test_prefix_case(self):
        a = decode_sk8tag("#sk8gcpvj0d")
        b = decode_sk8tag("sk8gcpvj0d")
        c = decode_sk8tag("GCPVJ0D")
        self.assertEqual(a["lat"], b["lat"])
        self.assertEqual(b["lat"], c["lat"])

    def test_invalid(self):
        for bad in _V["invalid"]:
            self.assertIsNone(decode_sk8tag(bad))


if __name__ == "__main__":
    unittest.main()
