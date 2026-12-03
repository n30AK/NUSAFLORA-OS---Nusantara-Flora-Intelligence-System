"""Arahkan twa-manifest.json ke keystore yang sebenarnya.

Bubblewrap menolak `signingKey.path` yang tidak ada, dan kegagalannya berupa
prompt interaktif yang menggantung di CI. Skrip ini menimpa path-nya dengan
lokasi mutlak sebelum build, sehingga tidak ada yang perlu ditanyakan.
"""

import json
import os

manifest = "twa-manifest.json"
with open(manifest, encoding="utf-8") as f:
    data = json.load(f)

data["signingKey"] = {
    "path": os.path.join(os.environ["GITHUB_WORKSPACE"], "keystore.jks"),
    "alias": os.environ.get("ANDROID_ALIAS") or "nusaflora",
}

with open(manifest, "w", encoding="utf-8") as f:
    json.dump(data, f, indent=2, ensure_ascii=False)

print("signingKey ->", data["signingKey"]["path"])
