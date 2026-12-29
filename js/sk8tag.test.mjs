import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { geohashEncode, geohashDecode, encodeSk8Tag, decodeSk8Tag } from "./sk8tag.js";

const here = dirname(fileURLToPath(import.meta.url));
const V = JSON.parse(readFileSync(join(here, "..", "conformance-vectors.json"), "utf8"));

test("encode vectors", () => {
  for (const v of V.encode) {
    assert.equal(geohashEncode(v.lat, v.lon, v.length), v.geohash);
    assert.equal(encodeSk8Tag(v.lat, v.lon, v.length), v.tag);
  }
});

test("decode centres + geohash", () => {
  for (const v of [...V.encode, ...V.decode]) {
    const d = decodeSk8Tag(v.tag);
    assert.ok(d, `decoded ${v.tag}`);
    assert.ok(Math.abs(d.lat - v.center.lat) < 1e-5, `${v.tag} lat`);
    assert.ok(Math.abs(d.lon - v.center.lon) < 1e-5, `${v.tag} lon`);
    assert.equal(d.geohash, v.geohash);
    assert.equal(d.precision, v.geohash.length);
  }
});

test("prefix / hashless / case all equivalent", () => {
  const a = decodeSk8Tag("#sk8gcpvj0d"), b = decodeSk8Tag("sk8gcpvj0d"), c = decodeSk8Tag("GCPVJ0D");
  assert.equal(a.lat, b.lat);
  assert.equal(b.lat, c.lat);
});

test("invalid inputs → null", () => {
  for (const bad of V.invalid) assert.equal(decodeSk8Tag(bad), null);
});
