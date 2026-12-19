# Yekar Auto (Batman)

Kaydırdıkça kameranın gece vakti galeriye girdiği 3D tanıtım sitesi. Tek sahne, tek kamera, kesme yok.

```bash
npm run sec galeri
npm run dev        # ?durak ile durak kaydedici
npm run model      # bina, platform, lift ve stilize araçları Sculta ile yeniden üretir
npm run build
```

## Hikâye ve kamera durakları (`ayar.js`)

| an (svh) | Bölüm | Ne olur |
|---|---|---|
| 0 | Açılış | Gece, cam cephe, ışıklı tabela |
| 100–260 | Kapımız açık | Sürgülü kapı açılır, kamera içeri girer |
| 260–930 | Vitrin | Platformdaki aracın çevresinde tur, jant ve farda bekleme, sürücü kapısı açılır, kamera koltuğa oturur |
| 930–1180 | Showroom | Araçların yanından kayarak geçiş |
| 1180–1440 | Ekspertiz | Lift kalkar, "ekspertiz raporlu araç" |
| 1440–1760 | Sizin olsun | Garaj açılır, araç yan yoldan caddeye çıkıp kameraya doğru gelir |

`genis` masaüstü, `dik` telefon durakları. Vitrin durakları araca göre yazılır (`A(ileri, yukarı, sol)`),
araç platformda başka yere konsa da onunla gider. Ek değerlerin anlamı `sahne/kamera.js` başında.

## Dosyalar

| Dosya | İçerik |
|---|---|
| `araclar.js` | İletişim bilgileri (⚠ yer tutucu) ve stoktaki araçlar: kartlar buradan |
| `Sonrasi.jsx` | Stok kartları, WhatsApp / telefon, adres, form (çekirdekteki `useBasvuru`, kendi kurallarıyla) |
| `sahne/olcu.js` | Ortak ölçüler: hem modeller hem sahne okur |
| `sahne/kamera.js` | Araçların yerleri (`ARACLAR`), çıkış yolu, durak yardımcıları |
| `sahne/Araclar.jsx` | Gerçek / stilize araç seçimi, showroom instancedMesh'i |
| `sahne/Yapilar.jsx` | Bina (kapı, garaj), döner platform, lift |
| `sahne/Cevre.jsx` | Cadde, lambalar, karşı binalar (hepsi instancedMesh) |
| `modeller/*.mjs` | Sculta model kaynakları |

## Gerçek araç modeli koymak

`public/models/arac-1.glb` … `arac-6.glb` dosyasını bırakman yeterli: sahne açılırken dosyanın varlığına bakar,
varsa stilize modelin yerine onu yükler, en uzun kenarını aracın boyuna ölçekler ve zemine oturtur.
Numaralar: 1 platform, 2–5 showroom, 6 lift (yola çıkan araç). Model ters bakıyorsa `sahne/kamera.js` içindeki
`ARACLAR` satırına `model: { donus: Math.PI }`, boyu farklıysa `model: { uzunluk: 4.5 }` ekle.
Gerçek modelde kapı açılma ve teker dönme animasyonu yoktur (modelin parça adları bilinmediği için).

## Hız

- Model parçaları grup ve malzemeye göre birleştirilir (`birlestir`): bina ~15, bir araç ~10 çizim çağrısı.
- Showroomdaki stilize araçlar tip başına instancedMesh: dört araç ≈ bir aracın maliyeti.
- Lambalar, şerit çizgileri, pencereler, karşı binalar: instancedMesh.
- Tek gölgeli ışık; gölge haritası yalnızca kapı, platform, lift, garaj ya da çıkan araç hareket edince yenilenir.
- Telefonda gölge kapalı, parlama ve köşe gölgesi hafif, daha az lamba ve bina. Doku dosyası yok.
- Yazı tipinde Türkçe harf olmadığından "EKSPERTİZ" panosu tuvale çizilen dokudur.
