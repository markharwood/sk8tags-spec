// sk8tag — reference implementation (JavaScript, ESM, dependency-free).
// The authoritative convention is defined in ../SPEC.md. Any standard geohash
// library will also decode a sk8tag's payload; this file is a self-contained reference.

export const BASE32 = "0123456789bcdefghjkmnpqrstuvwxyz";
const GEOHASH_RE = /^[0-9bcdefghjkmnpqrstuvwxyz]+$/;

/** Encode a coordinate as a geohash of the given precision (length). */
export function geohashEncode(lat, lon, precision) {
  let idx = 0, bit = 0, evenBit = true, hash = "";
  let minLat = -90, maxLat = 90, minLon = -180, maxLon = 180;
  while (hash.length < precision) {
    if (evenBit) {
      const mid = (minLon + maxLon) / 2;
      if (lon >= mid) { idx = idx * 2 + 1; minLon = mid; } else { idx = idx * 2; maxLon = mid; }
    } else {
      const mid = (minLat + maxLat) / 2;
      if (lat >= mid) { idx = idx * 2 + 1; minLat = mid; } else { idx = idx * 2; maxLat = mid; }
    }
    evenBit = !evenBit;
    if (++bit === 5) { hash += BASE32[idx]; idx = 0; bit = 0; }
  }
  return hash;
}

/** Decode a geohash to the centre of its cell, or null if invalid. */
export function geohashDecode(hash) {
  let evenBit = true, minLat = -90, maxLat = 90, minLon = -180, maxLon = 180;
  for (const c of hash.toLowerCase()) {
    const idx = BASE32.indexOf(c);
    if (idx === -1) return null;
    for (let bits = 4; bits >= 0; bits--) {
      const bitN = (idx >> bits) & 1;
      if (evenBit) { const mid = (minLon + maxLon) / 2; if (bitN) minLon = mid; else maxLon = mid; }
      else         { const mid = (minLat + maxLat) / 2; if (bitN) minLat = mid; else maxLat = mid; }
      evenBit = !evenBit;
    }
  }
  return { lat: (minLat + maxLat) / 2, lon: (minLon + maxLon) / 2 };
}

/** Encode a coordinate as a sk8tag (parks: precision 7). */
export function encodeSk8Tag(lat, lon, precision = 7) {
  return "#sk8" + geohashEncode(lat, lon, precision);
}

/** Decode a sk8tag (or bare geohash) → { lat, lon, geohash, precision } or null. */
export function decodeSk8Tag(input) {
  const raw = String(input).trim().toLowerCase();
  const gh = raw.startsWith("#sk8") ? raw.slice(4)
           : raw.startsWith("sk8")  ? raw.slice(3)
           : raw;
  if (!GEOHASH_RE.test(gh)) return null;
  const loc = geohashDecode(gh);
  return loc && { lat: loc.lat, lon: loc.lon, geohash: gh, precision: gh.length };
}
