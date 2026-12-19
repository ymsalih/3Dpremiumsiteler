# Sahne İskeleti

Kaydırdıkça kameranın 3D bir sahnede ilerlediği tanıtım siteleri için ortak altyapı. Raman Petrol'den ayrıldı.
Bir kez kurulan **çekirdek** her projede aynı kalır; her müşteri için yalnızca **proje klasörü** değişir.

```
src/
  cekirdek/          ← her projede aynı, normalde dokunulmaz
    Uygulama.jsx     kaydırma (Lenis + GSAP), bölümler, menü, geçişler
    Sahne.jsx        3D tuval, kamera, kalite ayarı, çizimi durdurma
    Efektler.jsx     parlama, kenar yumuşatma, renk tonu (tek geçiş)
    yol.js           kaydırmanın değiştirdiği kamera nesnesi + durak() yardımcısı
    form.jsx         form doğrulama mantığı
    temel.css        ortak düzen; renkler projeden gelir
    araclar/         malzeme ve model yardımcıları
    gelistirme/      durak kaydedici (yalnızca geliştirmede)
  projeler/
    petrol/          Raman Petrol (tam örnek)
    sablon/          yeni projelerin kopyalandığı başlangıç şablonu
araclar/             npm run yeni / sec / model komutları
proje.json           hangi projenin çalıştığı
```

## Başlangıç

```bash
npm install
npm run dev              # aktif projeyi açar (şu an: petrol)
npm run sec              # projeleri listeler
npm run sec sablon       # başka projeye geçer
npm run yeni yildiz-konut  # şablondan yeni proje açar ve onu aktif yapar
npm run build            # aktif projeyi dist/ klasörüne derler
```

## Bir proje nelerden oluşur?

Her proje `src/projeler/<ad>/` içinde ve şu dosyalardan oluşur:

| Dosya | Ne işe yarar |
|---|---|
| `site.js` | Sayfa başlığı, açıklama, simge, önceden yüklenecek büyük dosyalar |
| `tema.css` | Renkler (`--renk-vurgu` gibi), yazı tipleri, projeye özel görünümler |
| `ayar.js` | Menü, bölümler ve metinler, kamera durakları, gösterge |
| `Dunya.jsx` | 3D dünya: ışıklar, modeller, kaydırmaya bağlı hareketler |
| `index.jsx` | Yukarıdakileri çekirdeğe tanıtır |
| `public/` | Modeller (`.glb`), dokular, simgeler. Sitede `/models/...` adresinden açılır |
| `Iletisim.jsx` | (İsteğe bağlı) yolculuktan sonra gelen normal sayfa bölümü |

Çekirdek projenin içinde ne olduğunu bilmez. Sadece `index.jsx`'in dışa aktardıklarına bakar:
`ayar`, `Dunya`, isteğe bağlı olarak `Sonrasi` (yolculuk sonrası bölüm) ve `Panel` (ışık paneli).

## Nasıl çalışır?

1. `ayar.js`'teki bölümlerin yükseklikleri sayfanın uzunluğunu belirler (svh, 100 = bir ekran boyu).
2. Kaydırma, GSAP ile `yol` nesnesini (`src/cekirdek/yol.js`) kamera durakları arasında değiştirir.
3. Çekirdek her karede kamerayı `yol`'a göre yerleştirir. `Dunya.jsx` de aynı nesneyi okur:
   duraklara koyduğun ek değerler (`kat`, `gece`, petroldeki `derin`, `tanker`...) `yol.kat` gibi okunur.
4. React kaydırma sırasında hiç yeniden çizim yapmaz, bu yüzden sahne akıcı kalır.

### Kamera durağı

```js
durak(an, [kamera x, y, z], [bakılan x, y, z], 'sine.inOut', { kat: 0.5 })
```

`an`, sayfanın en üstünden itibaren kaydırma konumudur (svh). İlk durak `0`, son durak
"toplam bölüm yüksekliği − 100"dür. `dik` listesi telefon ekranı içindir; yazılmazsa `genis` kullanılır.

## Geliştirme araçları

- **Durak kaydedici:** `npm run dev` açıkken adrese `?durak` ekle (`http://localhost:5173/?durak`).
  Sayfayı kaydır, kamerayı fareyle düzelt, **Durağı kopyala**'ya bas ve satırı `ayar.js`'e yapıştır.
- **Işık paneli:** Projede `Panel` varsa adrese `?ayar` ekle (petrolde güneş, pus ve parlama ayarları).

İkisi de yalnızca geliştirmede çalışır, yayına girmez.

## Blender modeli eklemek

1. Blender'da **File → Export → glTF 2.0** ile `.glb` olarak dışa aktar.
2. Dosyayı `src/projeler/<ad>/public/models/` içine koy.
3. `Dunya.jsx` içinde:
   ```jsx
   import { useGLTF } from '@react-three/drei'
   const { scene } = useGLTF('/models/bina.glb')
   return <primitive object={scene} />
   ```
4. Büyük dosyayı `site.js`'teki `onYukle` listesine ekle ki sayfa açılırken inmeye başlasın.

Sıkıştırma için petroldeki `modeller/sikistir.mjs` örnek alınabilir (meshopt, 16 bit konum).

## Hız

Çekirdek bunları her projede kendiliğinden yapar: ekran kartına göre başlangıç çözünürlüğü,
kare hızı düşünce çözünürlüğü indirme, yolculuk sonrası bölümde 3D çizimi durdurma, 3D kodunu ayrı yükleme,
"animasyonları azalt" ayarına uyma. Projede dikkat edilecekler: az sayıda çizim çağrısı (aynı malzemeyi
paylaşan parçaları birleştir, tekrar eden objelerde `instancedMesh`), küçük dokular, mümkünse pişirilmiş ışık.

## Yayınlama

`amplify.yml`, `proje.json`'da seçili projeyi derler. Repoyu AWS Amplify'a GitHub üzerinden bağlarsan
her push'ta site güncellenir. Başka bir projeyi yayınlamak için ya `proje.json`'ı değiştir ya da
Amplify'da `PROJE` ortam değişkenini ver (ör. `PROJE=yildiz-konut`).
