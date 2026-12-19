# Araçları Blender'da hazırlama

Ham modeller `kaynak/arabalar/aracN.glb`, düzenlenmiş hâlleri `kaynak/arac-N.blend`, çıktılar `public/models/arac-N.glb`.
Yardımcılar `arac_hazirla.py` içinde. Blender'ın Python konsolunda (ya da Blender MCP ile):

```python
import sys; sys.path.insert(0, r'<proje>/src/projeler/galeri/modeller/blender')
from arac_hazirla import *
sifirla(); ice_al('arac2.glb')      # AYRI çağrı: sıfırlamadan sonra Blender bağlamı aynı çağrıda tazelenmez
```

Sonraki çağrıda: `duzlestir()` → `yerlestir(on)` → `sil(desen)` → `oranla(kurallar)` → `teker_ayir(desen)` →
`adlandir({...})` → `bitir(N)` (temizlik, malzeme sadeleştirme, gövde birleştirme, doku küçültme, gölge pişirme,
görsel, GLB ve .blend).

## Sözleşme (site bu adlara güvenir)

| Ad | Anlamı |
|---|---|
| `govde` | Gövde, tek obje, malzeme başına bir primitive |
| `teker_on_sol`, `teker_on_sag`, `teker_arka_sol`, `teker_arka_sag` | Pivotu aks merkezinde; sol = +y (three'de −z) |
| `kapi_sol`, `kapi_sag` | Yalnızca arac-1; pivot menteşede |
| `golge` | Altta pişmiş yumuşak gölge düzlemi (siyah, alfa dokuda) |
| malzeme `boya` | Gövde boyası (arac-1, 2, 5); site rengini ve cilasını kendi ayarlar |
| malzeme `far`, `stop` | Ön ve arka lambalar; site emissive şiddetini ayarlar |
| malzeme `cam`, `cam_ic` | Dış ve iç camlar |
| malzeme `atlas` | arac-3 ve arac-4'ün tek dokusu (boya da bunun içinde) |
| animasyon `kapi_ac` | arac-1, 0–1 sn, iki kapı 62° açılır |
| animasyon `teker_don` | arac-5, 0–1 sn, dört teker bir tam tur |

Ön +x, boy 4,5 m, orijin alt orta.

## Araç başına yapılanlar

| | Yön | Silinen | Hafifletme | Not |
|---|---|---|---|---|
| arac-1 Ferrari | −y | Motorun alt kısmı, süspansiyon, menteşeler, kapı stopları | Grup başına oran, 80 bin | Arka camdan görünen motor üstü %4'e inerek kaldı. Kapılar ayrı, `kapi_ac` |
| arac-2 BMW | +y | Motor/alt şasi (EngineA) | Malzeme başına oran, 30 bin | Lastik, disk ve göbek kapağı dört tekeri tek objede tutuyordu: köşelere bölündü |
| arac-3 G-Class | −x | — | Gerek yok (1,5 bin) | Tek parça; tekerler gevşek adalardan, far/stop dokudaki konumdan ayrıldı |
| arac-4 SLR | +x | — | Gerek yok (1,5 bin) | arac-3 gibi; doku 4096 → 1024 |
| arac-5 SUV | −y | — | Malzeme başına oran, 30 bin | `teker_don` eklendi |

Hafifletme öncesi köşeler kaynaklanır (Sketchfab mesh'leri ayrık üçgenlerden gelir; kaynaklamadan decimate delik açar),
sonra gölgeleme orijinal yüzeyden aktarılır (`DATA_TRANSFER` özel normal), en sonda sıfır alanlı üçgenler temizlenir.
