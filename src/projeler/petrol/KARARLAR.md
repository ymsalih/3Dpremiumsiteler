# Raman Petrol

Kurgusal bir Batman petrol şirketinin tanıtım sitesi. Ekip: petrol-design. 4 saatlik front-end hackathon projesi.

## Kararlar
- **Teknik:** gerçek 3D (React Three Fiber). Modeller Sculta ile üretilir (`npm run model`), dokular ve manzara Poly Haven'dan (CC0).
- **Görsel dünya:** "Gün batımı" yönü. Gerçek arazi, ters ışık, dev ve dar başlık (Big Shoulders + Instrument Sans).
- **Marka rengi:** petrol yeşili, vurgu kehribar. Metin koyu kahve ve krem.
- **Akış:** at kafası, iniş, rezervuar, yükseliş, rafineri, varilleme, dağıtım. Tek sahne, tek kamera, kesme yok.
- **Şirket bölümleri:** yolculuktan sonra "Karot" tasarımı: hikâye, vizyon, misyon, kurgusal tarih ve iş birliği formu. Form gösterim amaçlıdır, veri göndermez. Seçilmeyen iki tasarım `sirket/arsiv` içinde durur.
- **Hız:** tümleşik ekran kartında yaklaşık 1 megapiksel hedeflenir (çekirdekte: `src/cekirdek/Sahne.jsx` içindeki `Kalite`, `src/cekirdek/Efektler.jsx`).
- **Mobil uyum** puanlanıyor: masaüstünde özne yanda, mobilde altta durur.
- **Yayın:** https://raman-petrol.amplify.app (AWS Amplify). Kök klasördeki `amplify.yml` seçili projeyi derler.

## İçerik kuralları
- Şirket kurgusaldır; sitede açıkça belirtilir. Tarihî olaylar şirkete mal edilmez.
- Raman-8 (1946, 1.361 m) basın kaynaklarına dayanır; 1940 / 1.042 m diyen kaynak da var.
- Katman sırası şematiktir, kalınlıklar ölçekli değildir.
