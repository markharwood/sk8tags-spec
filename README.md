# sk8tags-spec — the open skate-spot tag convention

A **sk8tag** is a compact, shareable pointer to a skate spot: the literal prefix `#sk8`
followed by a standard [geohash](https://en.wikipedia.org/wiki/Geohash).

```
#sk8u10pvub  →  geohash u10pvub  →  52.0141, 0.2534   (a skate spot near Saffron Walden, England)
```

It does two things at once:

1. **An open pointer to a place** — the coordinates live *inside the tag* (as a geohash),
   so anyone can decode it to a point on the map with no proprietary database, API or
   website in the loop — offline, by pure arithmetic.
2. **A hashtag that links content** — written as `#sk8…`, social platforms automatically
   gather every post, clip and photo of the same spot under it.

**📄 Full specification → [`SPEC.md`](./SPEC.md)** · Try it live at
<https://sk8tags.com/convert> · Resolve a tag's name/location at <https://sk8tags.com/t/sk8u10pvub>

## Decode a tag

No dependency and no network is required, just geohash math. Reference implementations:
[`js/sk8tag.js`](./js/sk8tag.js) and [`python/sk8tag.py`](./python/sk8tag.py). Any standard
geohash library decodes the payload too.

**JavaScript** (from `js/`):

```js
import { decodeSk8Tag } from "./sk8tag.js";
decodeSk8Tag("#sk8u10pvub");
// → { lat: 52.0141..., lon: 0.2534..., geohash: "u10pvub", precision: 7 }
```

**Python** (from `python/`):

```python
from sk8tag import decode_sk8tag
decode_sk8tag("#sk8u10pvub")
# → {'lat': 52.0141..., 'lon': 0.2534..., 'geohash': 'u10pvub', 'precision': 7}
```

The tag is variable-length but usually geohash precision 7 (~150 m) for skateparks. Always decode every geohash character after the `#sk8` prefix — never assume a fixed length. See [`SPEC.md`](./SPEC.md) for the full rules, alphabet, and worked examples.

**Decoding vs resolving.** Decoding a tag is pure math and yields the centre of a
geohash cell which can be done offline without dependencies. Further, sk8tags.com can be used to *resolve*
within that cell: it snaps to the exact skatepark, supplies its name (not encoded in
the tag), and, since a park can be a polygon spanning more than one cell, publishes the one
canonical tag so everyone converges on a single hashtag. See [`SPEC.md` §8](./SPEC.md) for detail.

## Conformance & tests

[`conformance-vectors.json`](./conformance-vectors.json) is the shared, language-agnostic
test set — any implementation (these, your own, the sk8tags.com site, or the Python jobs)
should reproduce it exactly. That's the drift guard, not a shared dependency.

```sh
node --test js/                 # JavaScript
python3 -m unittest discover -s python   # Python
```

## Licence

Code: [MIT](./LICENSE). The sk8tag convention itself is open — implement it freely.
