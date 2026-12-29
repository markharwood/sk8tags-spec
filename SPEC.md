# sk8tag — specification

**A sk8tag is a compact, shareable pointer to a skate spot: the literal prefix `#sk8`
followed by a standard [geohash](https://en.wikipedia.org/wiki/Geohash). Example:
`#sk8u10pvub` → geohash `u10pvub` → latitude 52.0141, longitude 0.2534 (a skate spot near
Saffron Walden, England).**

## Why

Today skaters share spots in social media captions, DMs, video descriptions, and in print using a 
variety of formats such as postcodes, map links, town names, latitiude/longitudes, what3words etc.
There are issues with all of these approaches including ambiguity, lack of accuracy, 
verbosity, reliance on third party datasets and sites like instagram forbidding use of external site links.
A sk8tag is short, plain text code that works anywhere text does, and does two things:

1. **An open pointer to a place.** The coordinates are encoded *in the tag itself* (as a
   geohash), so anyone can decode it to a point on the map — with no proprietary database,
   API or website in the loop, offline, by pure arithmetic.
2. **A hashtag that links related content.** Written as `#sk8…`, it behaves like any
   hashtag, so social media platforms automatically gather every post, clip and photo that
   mentions the same spot when clicked.

This document is the authoritative definition, with worked examples and reference code you
can copy.

- Specification home: https://sk8tags.com/spec
- Try it live (tag ⇄ coordinate): https://sk8tags.com/convert
- Resolve a tag to its spot page (name + exact location): `https://sk8tags.com/t/<tag>`

(Decoding a tag needs none of these — it's pure geohash math; see §5–§6. The links are to
*try* the convention and to look up a spot's name.)

---

## 1. The pattern

```
#sk8 <geohash>
└┬─┘ └───┬───┘
 │       └─ a standard base-32 geohash (variable length; see §3)
 └───────── the literal, case-insensitive prefix "#sk8"
```

- The canonical written form includes the hash: **`#sk8u10pvub`**.
- Decoders SHOULD also accept the tag without the `#` (`sk8u10pvub`) and a bare geohash
  (`u10pvub`).
- The tag is case-insensitive; geohashes are conventionally lowercase.

## 2. How to decode a tag (the rule)

1. Strip a leading `#sk8` (or `sk8`) prefix. What remains is a geohash.
2. Validate it against the geohash alphabet (§3). Reject anything else.
3. Decode the geohash with any standard geohash decoder → the **centre coordinate** of a
   cell. The cell size depends on the geohash length (§3).

**Do not assume a fixed length.** Decode *however many* geohash characters follow the
prefix (see §3).

Worked example:

```
#sk8u10pvub
  → strip "#sk8"     → "u10pvub"
  → decode geohash   → 52.0141, 0.2534   (cell centre; ~150 m cell)
```

## 3. The geohash, precision and cell size

The payload is a **standard geohash** using the base-32 alphabet (digits `0-9` and
lowercase `b-z` **excluding `a`, `i`, `l`, `o`):

```
0 1 2 3 4 5 6 7 8 9 b c d e f g h j k m n p q r s t u v w x y z
```

A geohash is **variable length**: each extra character refines the cell. Valid lengths
are 3–12. Longer geohashes are prefixes of shorter ones for the same point, e.g. the three
London tags below nest: `gcpvj0d` ⊂ `gcpvj0du` ⊂ `gcpvj0duq`.

sk8tags.com mints tags at these lengths (a convention of the site, **not** a constraint of
the format — a decoder must handle any length):

| What | Geohash length | Approx cell |
|------|:--------------:|-------------|
| Park (default) | 7 | ~150 m |
| Disambiguated park (two parks collide at 7) | 8 | ~40 m |
| Street spot | 9 | ~5 m |

## 4. Worked examples

| Spot | Coordinate (in) | Length | Tag | Cell centre (decoded back) |
|------|-----------------|:------:|-----|----------------------------|
| London, UK | 51.5074, −0.1278 | 7 | `#sk8gcpvj0d` | 51.50734, −0.12840 |
| Sydney, AU | −33.8688, 151.2093 | 7 | `#sk8r3gx2f7` | −33.86879, 151.20964 |
| Rio de Janeiro, BR | −22.9068, −43.1729 | 7 | `#sk875cm9tf` | −22.90718, −43.17284 |
| Reykjavík, IS | 64.1466, −21.9426 | 7 | `#sk8ge2kutt` | 64.14711, −21.94313 |
| Null Island | 0.0, 0.0 | 7 | `#sk8s000000` | 0.00069, 0.00069 |
| London, same point | 51.5074, −0.1278 | 8 | `#sk8gcpvj0du` | 51.50743, −0.12789 |
| London, same point | 51.5074, −0.1278 | 9 | `#sk8gcpvj0duq` | 51.50740, −0.12778 |

## 5. Reference implementation — JavaScript

Dependency-free. Any standard geohash library will also decode the payload; this is a
self-contained reference.

```javascript
const BASE32 = "0123456789bcdefghjkmnpqrstuvwxyz";
const GEOHASH_RE = /^[0-9bcdefghjkmnpqrstuvwxyz]+$/;

// Encode a coordinate as a geohash of the given precision (length).
function geohashEncode(lat, lon, precision) {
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

// Decode a geohash to the centre of its cell, or null if invalid.
function geohashDecode(hash) {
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

// Encode a coordinate as a sk8tag (parks: precision 7).
function encodeSk8Tag(lat, lon, precision = 7) {
  return "#sk8" + geohashEncode(lat, lon, precision);
}

// Decode a sk8tag (or bare geohash) -> { lat, lon, geohash, precision } or null.
function decodeSk8Tag(input) {
  const raw = String(input).trim().toLowerCase();
  const gh = raw.startsWith("#sk8") ? raw.slice(4)
           : raw.startsWith("sk8")  ? raw.slice(3)
           : raw;
  if (!GEOHASH_RE.test(gh)) return null;
  const loc = geohashDecode(gh);
  return loc && { lat: loc.lat, lon: loc.lon, geohash: gh, precision: gh.length };
}

// decodeSk8Tag("#sk8u10pvub") -> { lat: 52.0141..., lon: 0.2534..., geohash: "u10pvub", precision: 7 }
```

## 6. Reference implementation — Python

```python
BASE32 = "0123456789bcdefghjkmnpqrstuvwxyz"

def geohash_encode(lat, lon, precision):
    idx = bit = 0
    even = True
    out = []
    min_lat, max_lat, min_lon, max_lon = -90.0, 90.0, -180.0, 180.0
    while len(out) < precision:
        if even:
            mid = (min_lon + max_lon) / 2
            if lon >= mid: idx = idx * 2 + 1; min_lon = mid
            else:          idx = idx * 2;     max_lon = mid
        else:
            mid = (min_lat + max_lat) / 2
            if lat >= mid: idx = idx * 2 + 1; min_lat = mid
            else:          idx = idx * 2;     max_lat = mid
        even = not even
        bit += 1
        if bit == 5:
            out.append(BASE32[idx]); idx = 0; bit = 0
    return "".join(out)

def geohash_decode(hash_):
    even = True
    min_lat, max_lat, min_lon, max_lon = -90.0, 90.0, -180.0, 180.0
    for c in hash_.lower():
        idx = BASE32.find(c)
        if idx == -1:
            return None
        for bits in range(4, -1, -1):
            bit = (idx >> bits) & 1
            if even:
                mid = (min_lon + max_lon) / 2
                if bit: min_lon = mid
                else:   max_lon = mid
            else:
                mid = (min_lat + max_lat) / 2
                if bit: min_lat = mid
                else:   max_lat = mid
            even = not even
    return ((min_lat + max_lat) / 2, (min_lon + max_lon) / 2)

def encode_sk8tag(lat, lon, precision=7):
    return "#sk8" + geohash_encode(lat, lon, precision)

def decode_sk8tag(s):
    raw = s.strip().lower()
    gh = raw[4:] if raw.startswith("#sk8") else raw[3:] if raw.startswith("sk8") else raw
    if not gh or any(c not in BASE32 for c in gh):
        return None
    loc = geohash_decode(gh)
    return None if loc is None else {"lat": loc[0], "lon": loc[1], "geohash": gh, "precision": len(gh)}

# decode_sk8tag("#sk8u10pvub") -> {'lat': 52.0141..., 'lon': 0.2534..., 'geohash': 'u10pvub', 'precision': 7}
```

## 7. Conformance test vectors

Any correct implementation reproduces these exactly. `encode(lat, lon, length)` yields the
geohash; `decode` yields the cell centre. (A machine-readable `conformance-vectors.json`
ships alongside the code.)

| lat (in) | lon (in) | length | geohash | tag | decoded centre lat | decoded centre lon |
|---------:|---------:|:------:|---------|-----|-------------------:|-------------------:|
| 51.5074 | −0.1278 | 7 | gcpvj0d | #sk8gcpvj0d | 51.50734 | −0.12840 |
| −33.8688 | 151.2093 | 7 | r3gx2f7 | #sk8r3gx2f7 | −33.86879 | 151.20964 |
| −22.9068 | −43.1729 | 7 | 75cm9tf | #sk875cm9tf | −22.90718 | −43.17284 |
| 64.1466 | −21.9426 | 7 | ge2kutt | #sk8ge2kutt | 64.14711 | −21.94313 |
| 0.0 | 0.0 | 7 | s000000 | #sk8s000000 | 0.00069 | 0.00069 |
| 51.5074 | −0.1278 | 8 | gcpvj0du | #sk8gcpvj0du | 51.50743 | −0.12789 |
| 51.5074 | −0.1278 | 9 | gcpvj0duq | #sk8gcpvj0duq | 51.50740 | −0.12778 |

Decode-only (no input coordinate): `#sk8u10pvub` → 52.0141, 0.2534.

## 8. Decoding vs resolving with sk8tags.com (what's math, what's a lookup)

A geohash denotes a **rectangular cell**, not an exact point. With a geohash of 7 characters
the cell is ≈150 m across and gives a rough location of the skatepark. The sk8tags.com site allows
tags to be further resolved.

**Decode (pure math, offline, no database).** tag → cell → the cell's centre as the single-
point answer. This is what the reference code (§5–§6) does and what any program or model can
do unaided; it is accurate to within the cell and is the authoritative, universal meaning of
a tag.

**Resolve (needs sk8tags.com's data for refinement).** On top of the
math, sk8tags.com adds three things, all *inside* the cell the math already identifies:

1. **Snap to the exact spot.** It returns the known skatepark's real coordinates instead of
   the cell centre of the geohash. The two agree to cell precision — e.g. `#sk8u10pvub` decodes
   mathematically to the centre 52.01408, 0.25337, while sk8tags.com snaps to the park at
   52.01403, 0.25336, ~6 m away and well inside the same cell.
2. **Supply the name.** The spot's human-readable name is not encoded in the tag but sk8tags.com 
   can provide it. A program can state the coordinates confidently but should look the
   name up rather than guess it.
3. **Choose the canonical tag.** Skateparks are frequently mapped as polygons (e.g. in
   OpenStreetMap, the main data source), and a large park can span more than one precision-7
   cell, so several tags could point at the same park. sk8tags.com picks the one
   **canonical** tag per spot, giving everyone a single hashtag to converge on. That
   consensus is what lets the hashtag actually gather all of a spot's posts in one place
   (objective 2); without it, a park straddling two cells would fragment into two feeds.

Two things follow: a resolved coordinate is **always inside** the mathematically-decoded
cell, so the two never truly disagree; and encoding is inherently lossy (a point collapses
to a cell), so a pure round-trip returns the cell centre while resolving is what recovers
the exact spot. Decoding is universal and needs nothing; sk8tags.com is the **resolver**
that sharpens a tag into an exact, named, canonical spot.

## 9. FAQ

- **Is it always 7 characters?** No. The format is variable length (3–12). sk8tags.com
  mints parks at 7 but can use more characters where required. Always decode every
  geohash character after the prefix.
- **Is the `#` required?** The canonical form is `#sk8…`, but decoders should also accept
  `sk8…` and a bare geohash.
- **Is it case-sensitive?** No — decode case-insensitively; geohashes are conventionally
  lowercase.
- **Do I need the sk8tags.com API?** Not to get coordinates — decoding is pure geohash math
  (accurate to the ~150 m cell). sk8tags.com is only needed to *resolve* further: the spot's
  name, its exact snapped coordinates, and the canonical tag for a park (see §8).
- **Why does sk8tags.com show slightly different coordinates than a raw decode?** It snaps to
  the real skatepark inside the cell rather than the cell centre; both are the same spot to
  within the cell (§8).
- **A big park spans two geohashes — which tag is correct?** Use sk8tags.com's canonical tag
  for the spot, so everyone converges on one hashtag (§8).

## Licence

Code in this repository is released under the **MIT License**. The sk8tag convention
itself is open — anyone may implement it freely.
