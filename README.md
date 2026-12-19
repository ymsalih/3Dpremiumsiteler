# Yekar Auto — 3D İnteraktif Oto Galeri Showroom

**Yekar Auto (Batman)** için geliştirilen; kaydırma (scroll) tabanlı sinematik 3D showroom deneyimi, sentezlenmiş Web Audio V8 motor & selektör efektleri, gerçek zamanlı yansıma/ışıklandırma ve tarayıcı içi ilan yönetim panelini tek çatı altında toplayan modern web uygulaması.

Çoklu proje destekli **Sahne İskeleti** mimarisi üzerine kurulmuştur: ortak 3D motor çekirdeği (`src/cekirdek/`) sabit kalırken, her galeri/müşteri kendi izole proje klasöründe (`src/projeler/<ad>/`) yaşar.

---

## Önizleme

| Gece Dış Cephe & Showroom Açılışı | Kapı Açılışı & Çift Selektör |
| :---: | :---: |
| ![Yekar Auto Dış Cephe](src/projeler/galeri/docs/olcum/acilis.jpg) | ![Çift Selektör Giriş](src/projeler/galeri/docs/olcum/giris-selektor.jpg) |

| Soldan Sağa Salon Turu (8 Araçlık Galeri) | Döner Pist — Ferrari SF90 XX |
| :---: | :---: |
| ![Soldan Sağa Salon Turu](src/projeler/galeri/docs/olcum/salon-turu.jpg) | ![Ferrari Döner Pist](src/projeler/galeri/docs/olcum/pist-ferrari.jpg) |

| Şifreli İlan Yönetim Paneli |
| :---: |
| ![İlan Yönetim Paneli](src/projeler/galeri/docs/olcum/ilan-paneli.jpg) |

---

## Öne Çıkan Özellikler

### Sinematik 3D Showroom Akışı
- **Yolda Giden Araçlı Gerçek Yükleyici (`Yukleyici.jsx`):** `THREE.DefaultLoadingManager` üzerinden gerçek model yükleme yüzdesini takip eden far huzmeli ve dönen tekerlekli spor araba animasyonu.
- **V8 Motor Çalıştırma + Çift Selektör + Piste Sürüş (`Araclar.jsx`, `ses.js`):** Sürgülü cam kapı açılırken harici ses dosyası kullanmadan **Web Audio API** ile sentezlenen tok, derin V8 marş/ateşleme kükremesi, hafif gövde titremesi, optik anamorfik far parıltısı + yumuşak huzmeli **çift selektör** ve Ferrari SF90 XX'in rampadan döner piste çıkışı.
- **8 Araçlık Gerçek Galeri Dizilişi (`kamera.js`, `Mobilya.jsx`):**
  - **Döner Pist:** Ferrari SF90 XX Stradale *(tam 360° dönüş → ekspertiz liftine ileri sürüş → yükselip inme → garaj kapısı + "tit-tit" kilit sesi → gece caddesine çıkış)*.
  - **Arka Showroom (5 Peron):** Mercedes-Benz SLR McLaren, Mercedes-Benz G-Class, Beyaz BMW M8 Competition, Yeşil SUV (`arac-5`) ve 2024 Ford F-150 Raptor R (`arac-6`, kehribar DRL farlarıyla).
  - **Sol Galeri Kanadı (2 Peron):** Gece mavisi ve koyu grafit 2 adet BMW M8 coupé, karşılama bankosu, satış ofisi ve misafir bekleme köşesi.
- **Akıcı Kamera Koreografisi (`ayar.js`, `kamera.js`):** Catmull-Rom 3D eğri durakları, kapıdan geniş açıyla giriş, soldan sağa salon taraması, Ackermann ön teker yönlendirmesi ve sinematik kamera eylemsizliği.

### Vitrin Seçkisi & Şifreli İlan Yönetim Paneli
- **Canlı Vitrin (`Sonrasi.jsx`):** 3D sahneden vitrin bölümüne saf GPU-composited (`scale` + karartma perdesi) geçiş, stüdyo 3D araç görselleri, opsiyonel fiyat rozeti, doğrudan WhatsApp & Sahibinden yönlendirmeleri ve doğrulamalı iletişim formu.
- **Şifreli İlan Paneli (`IlanPaneli.jsx`, `ilanDeposu.js`):**
  - Altbilgideki **"İlan Yönetimi"** düğmesi, `#panel` / `?panel` adresi veya `Ctrl + Shift + P` kısayoluyla açılır.
  - Sürükle-bırak fotoğraf yükleme + istemci tarafında otomatik `<canvas>` **WebP sıkıştırma** (`1080×680`, ~50–90 KB).
  - Marka, model, opsiyonel fiyat (otomatik `tr-TR` biçimlendirme: `14.500.000 ₺`), açıklama, teknik özellikler, Sahibinden linki, sıralama (`↑`/`↓`), düzenleme, silme ve tek tuşla **JSON Yedekle / Geri Yükle**.
  - `React.lazy` ile ayrı parça (`3,7 kB` gzip) olarak yüklenir ve `createPortal` ile `document.body` üstünde açılır.

---

## Teknoloji Yığını

| Alan | Teknolojiler |
| :--- | :--- |
| **Arayüz & Derleme** | React 19, Vite 8 (Rolldown), Tailwind CSS v4, Tabler Icons |
| **3D Grafik & Post-Processing** | Three.js `0.187`, React Three Fiber 9, `@react-three/drei`, Özel GLSL Tek-Geçiş Efekt Hattı (Filmlik S-eğrisi kontrast, bloom, CAS keskinleştirme, vinyet) |
| **Kaydırma & Hareket** | GSAP + ScrollTrigger (`@gsap/react`), Lenis Smooth Scroll |
| **Ses Mühendisliği** | Saf Web Audio API (çok harmonikli V8 marş/ateşleme sentezi, WaveShaper doygunluk, bas rafı + `DynamicsCompressor`, elektronik kilit sesi) |
| **3D Varlık & Sıkıştırma Hattı** | Blender (Cycles Lightmap Baking), Sculta 3D, `@gltf-transform/core`, `meshoptimizer` (`KHR_mesh_quantization`), KTX2 / Basis Universal (`toktx`, UASTC & ETC1S), Sharp |
| **Tipografi** | Big Shoulders Variable & Instrument Sans Variable (`@fontsource-variable`, SIL OFL 1.1) |

---

## Performans & Mühendislik Optimizasyonları

Tümleşik **Intel UHD Graphics (1920×900)** üzerinde **8 adet 3D araç + gerçek zamanlı zemin yansıması + post-processing** açıkken **54–60 FPS** akıcılık hedeflenerek şu optimizasyonlar uygulanmıştır:

- **Geometri & Çizim Çağrısı Birleştirme:** Mobilyalar (~175 parça → ~16 mesh), arka showroom araçları ve Ferrari'nin sabit gövde/kapı parçaları malzeme bazlı `mergeGeometries` ile birleştirildi; toplam sahne **236 mesh**, **32 gölge atan parça**, **~194k üçgen** düzeyinde tutuldu.
- **Varlık Sıkıştırma:**
  - `2024_ford_f-150_raptor_r.glb`: `25,1 MB / 380k üçgen` → **`1,25 MB / 39,5k üçgen`**
  - `arac-1.glb` (Ferrari): `3,66 MB` → **`2,73 MB`** (1024px KTX2, kayıpsız geometri)
  - `arac-5.glb` (Yeşil SUV): `990 KB` → **`450 KB`** (512px KTX2)
  - `studyo.hdr`: `1,58 MB` → **`404 KB`** (`512×256` PMREM eşleniği)
- **Akıllı GPU Yönetimi:**
  - Tümleşik GPU'da adaptif DPR, `1024px` gölge haritası ve `256px` bulanık zemin yansıması; dış cadde finalinde görünmeyen iç yansıtıcı geçişi otomatik kapatılır.
  - Gölge haritası her kare değil yalnızca hareketli öğe değiştiğinde (`shadowMap.needsUpdate`) yenilenir.
  - Vitrin Seçkisi bölümüne inildiğinde 3D çizim döngüsü durdurulur (`frameloop: never`).
  - Statik dış mekân ve bina matrisleri dondurulur (`matrixAutoUpdate = false`).
- **WebGL Güvenlik Sigortası:** WebGL desteklemeyen veya `webglcontextlost` yaşayan eski cihazlarda yükleme ekranı takılmadan yüksek çözünürlüklü yedek kapak (`/sahne/kapak.webp`) ve yeniden başlatma düğmesi devreye girer.
- **Paralel JS Kod Bölme:** Ana giriş paketi **`36 kB`** (`14 kB` gzip); `react`, `hareket` (`gsap`+`lenis`), `r3f`, `Dunya` ve `IlanPaneli` ayrı önbelleklenebilir parçalarda yüklenir.

---

## Proje Yapısı

```text
sahne-iskelet/
├── index.html                        # Dinamik meta/preload giriş şablonu
├── vite.config.js                    # Proje seçimi (PROJE / proje.json), HTML enjeksiyonu, chunk bölme
├── proje.json                        # Varsayılan aktif proje ("galeri")
├── araclar/                          # CLI yardımcıları (yeni / sec / model)
└── src/
    ├── cekirdek/                     # Tüm projelerde ortak 3D & scroll çekirdeği
    │   ├── Uygulama.jsx              # Lenis + GSAP ScrollTrigger akışı, menü, bölüm yönetimi
    │   ├── Sahne.jsx                 # R3F Canvas, adaptif DPR, kamera, WebGL fallback, frameloop
    │   ├── Efektler.jsx              # Özel tek-geçiş WebGL post-processing
    │   ├── yol.js                    # Kaydırma durum nesnesi + durak() yardımcısı
    │   ├── form.jsx                  # Form doğrulama hook'u
    │   └── temel.css                 # Ortak temel stiller
    └── projeler/
        ├── galeri/                   # Yekar Auto (Aktif Proje)
        │   ├── site.js               # SEO meta bilgileri ve preload listesi
        │   ├── ayar.js               # Bölümler, masaüstü/mobil kamera eğrileri, sahne ayarları
        │   ├── araclar.js            # İletişim bilgileri, panel şifresi ve varsayılan vitrin seçkisi
        │   ├── ilanDeposu.js         # localStorage kalıcılığı, WebP sıkıştırıcı, JSON yedekleme
        │   ├── IlanPaneli.jsx        # Şifreli ilan yönetim paneli (lazy + portal)
        │   ├── Sonrasi.jsx           # Vitrin seçkisi, güven ilkeleri, iletişim & form
        │   ├── Yukleyici.jsx         # Yolda giden araçlı yükleme ekranı
        │   ├── tema.css              # Yekar Auto koyu tema & panel stilleri
        │   ├── sahne/                # 3D dünya bileşenleri
        │   │   ├── Dunya.jsx         # Işıklar, ortam, gölge yönetimi, canlı hız takibi
        │   │   ├── Araclar.jsx       # 8 araçlık filo, parça birleştirme, selektör, sürüş
        │   │   ├── Yapilar.jsx       # Pişmiş bina, akıllı zemin yansıması, platform, lift, tabelalar
        │   │   ├── Mobilya.jsx       # Birleştirilmiş ofis, bekleme salonu, bitkiler, park halıları
        │   │   ├── Cevre.jsx         # Instanced gece caddesi, sokak lambaları, şehir silueti
        │   │   ├── kamera.js         # Bezier sürüş eğrileri, Catmull-Rom kamera üreticisi
        │   │   ├── malzemeler.js     # Fiziksel otomotiv boya, cam, far ve bina malzemeleri
        │   │   ├── olcu.js           # Bina, kapı, platform, lift ve araç ölçü sabitleri
        │   │   └── ses.js            # Web Audio V8 motor çalıştırma & kilit sesi sentezleyici
        │   └── public/               # Sitede sunulan optimize varlıklar (.glb, .hdr, .wasm, .webp, .ttf)
        ├── petrol/                   # Örnek proje (Raman Petrol)
        └── sablon/                   # Yeni proje başlangıç şablonu
```

---

## Kurulum ve Komutlar

```bash
# 1. Bağımlılıkları kur
npm install

# 2. Geliştirme sunucusunu başlat (varsayılan aktif proje: galeri)
npm run dev

# 3. Üretim derlemesi (dist/ klasörüne yalnızca aktif projeyi üretir)
npm run build

# 4. Derlenen siteyi yerelde önizle
npm run preview
```

### Çoklu Proje & Geliştirme Araçları
```bash
npm run sec                  # Mevcut projeleri listeler
npm run sec galeri           # Aktif projeyi değiştirir
npm run yeni <proje-adi>     # Şablondan yeni proje oluşturur
```
- **Durak Kaydedici (yalnızca dev):** `http://localhost:5173/?durak` — serbest kamerayla gezip yeni kamera durağı kopyalamak için.
- **İlan Yönetim Paneli:** `/#panel` adresi, sayfa altındaki **İlan Yönetimi** düğmesi veya `Ctrl + Shift + P` *(varsayılan şifre: `araclar.js` içindeki `panelSifre` → `yekar2026`)*.

---

## Vercel ile Yayınlama (Sadece Galeri Sitesi)

### Seçenek 1 — Tek Komutla Doğrudan Yayın
```bash
npm run build
npx vercel --prod dist
```

### Seçenek 2 — GitHub + Vercel Otomatik Yayın
1. `.gitignore` dosyasına ağır ham Blender/kaynak dosyalarını hariç tutmak için ekleyin:
   ```text
   src/projeler/*/kaynak/**
   !src/projeler/*/kaynak/lisanslar.txt
   ```
2. Repoyu GitHub'a gönderip Vercel'de **New Project** ile bağlayın:
   - **Framework Preset:** `Vite`
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
   - **Environment Variable:** `PROJE` = `galeri`

---

## Lisanslar ve Kaynaklar

Projede kullanılan 3D araç modelleri (CC BY 4.0) ve yazı tipleri (**Big Shoulders**, **Instrument Sans** — SIL OFL 1.1) için tam telif ve lisans metinleri [src/projeler/galeri/kaynak/lisanslar.txt](src/projeler/galeri/kaynak/lisanslar.txt) dosyasında yer alır.
