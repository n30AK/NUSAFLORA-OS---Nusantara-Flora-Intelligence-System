"""Hapus `signingKey` dari twa-manifest.json bila keystore tidak tersedia.

Membiarkan kunci itu menunjuk berkas yang tidak ada membuat Bubblewrap
berhenti untuk menanyakan lokasinya. Di CI, berhenti = gagal tanpa pesan.
Tanpa `signingKey`, Bubblewrap membangun proyek lalu menandatanganinya dengan
kunci debug — tidak ideal, tetapi berjalan.
"""

import json

with open("twa-manifest.json", encoding="utf-8") as f:
    data = json.load(f)

dihapus = data.pop("signingKey", None)

with open("twa-manifest.json", "w", encoding="utf-8") as f:
    json.dump(data, f, indent=2, ensure_ascii=False)

print("signingKey dihapus:", dihapus or "<tidak ada>")
