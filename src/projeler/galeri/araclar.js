// Galerinin iletişim bilgileri ve sembolik vitrin araçları. Sitedeki kartlar, düğmeler ve form buradan beslenir.
// ⚠ Aşağıdaki telefon, WhatsApp ve adres YER TUTUCUDUR: yayına almadan önce gerçekleriyle değiştirin.

export const iletisim = {
  ad: 'Yekar Auto',
  telefon: '+90 488 000 00 00',      // ekranda görünen biçim
  whatsapp: '905000000000',          // ülke koduyla, boşluksuz (wa.me bağlantısı için)
  sahibinden: 'https://www.sahibinden.com/', // galeri mağaza linki (her araca özel 'sahibinden' de yazılabilir)
  adres: 'Girbereşik Mah. 4124 Sk. 14A D-2 7 AUTO STORE Merkez/Batman',
  harita: 'https://www.google.com/maps/search/?api=1&query=Girbere%C5%9Fik+Mah.+4124+Sk.+14A+D-2+7+AUTO+STORE+Merkez+Batman',
  saatler: 'Pazartesi–Cumartesi 09.00–19.00',
  panelSifre: 'yekar2026',           // #panel veya altbilgideki "İlan Yönetimi" giriş şifresi (panel içinden de değiştirilebilir)
}

// Sembolik gösterim seçkisi (fiyat bilgisi yoktur; sahnedeki 3D araçlarla birebir eşleşir).
export const stok = [
  {
    id: 1, marka: 'Ferrari', model: 'SF90 XX Stradale', kategori: 'Süper Spor', etiket: 'Pist Yıldızı',
    motor: '4.0 V8 Çift Turbo', guc: '1.030 BG', yakit: 'Hibrit', vites: '8 İleri F1 DCT', cekis: 'AWD',
    aciklama: 'Pist odaklı aerodinamik gövde, karbon detaylar ve hibrit mühendisliğin zirvesi.',
    renk: '#a3121c', tip: 'sedan', foto: '/stok/arac-1.webp',
  },
  {
    id: 2, marka: 'BMW', model: 'M8 Competition Coupé', kategori: 'Gran Coupé', etiket: 'Showroom Seçkisi',
    motor: '4.4 V8 M TwinPower', guc: '625 BG', yakit: 'Benzin', vites: '8 İleri M Steptronic', cekis: 'M xDrive',
    aciklama: 'Uzun yol zarafetini saf M performansıyla birleştiren keskin çizgili amiral coupé.',
    renk: '#d8dce2', tip: 'sedan', foto: '/stok/arac-2.webp',
  },
  {
    id: 3, marka: 'Mercedes-Benz', model: 'G-Class AMG Line', kategori: 'Lüks SUV', etiket: 'Showroom Seçkisi',
    motor: '3.0 Sıralı 6', guc: '330 BG', yakit: 'Dizel', vites: '9G-Tronic', cekis: '4MATIC',
    aciklama: 'Zamansız ikonik siluet, yüksek sürüş hâkimiyeti ve her koşula hazır seçkin kabin.',
    renk: '#16181b', tip: 'suv', foto: '/stok/arac-3.webp',
  },
  {
    id: 4, marka: 'Mercedes-Benz', model: 'SLR McLaren', kategori: 'Klasik GT', etiket: 'Koleksiyon Seçkisi',
    motor: '5.4 V8 Kompresör', guc: '626 BG', yakit: 'Benzin', vites: '5 İleri Speedshift', cekis: 'RWD',
    aciklama: 'Uzun motor kaputu, karakteristik yan çıkışlar ve koleksiyon değerinde modern klasik GT mirası.',
    renk: '#8d939a', tip: 'sedan', foto: '/stok/arac-4.webp',
  },
]
