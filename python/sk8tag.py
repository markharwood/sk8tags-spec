"""sk8tag — reference implementation (Python, dependency-free).

The authoritative convention is defined in ../SPEC.md. Any standard geohash library
will also decode a sk8tag's payload; this module is a self-contained reference.
"""

BASE32 = "0123456789bcdefghjkmnpqrstuvwxyz"


def geohash_encode(lat, lon, precision):
    """Encode a coordinate as a geohash of the given precision (length)."""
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
    """Decode a geohash to the centre (lat, lon) of its cell, or None if invalid."""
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
    """Encode a coordinate as a sk8tag (parks: precision 7)."""
    return "#sk8" + geohash_encode(lat, lon, precision)


def decode_sk8tag(s):
    """Decode a sk8tag (or bare geohash) -> dict or None."""
    raw = s.strip().lower()
    gh = raw[4:] if raw.startswith("#sk8") else raw[3:] if raw.startswith("sk8") else raw
    if not gh or any(c not in BASE32 for c in gh):
        return None
    loc = geohash_decode(gh)
    if loc is None:
        return None
    return {"lat": loc[0], "lon": loc[1], "geohash": gh, "precision": len(gh)}
