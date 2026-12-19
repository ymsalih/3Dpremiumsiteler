// Yekar Auto'nun bütün içerik ve kamera ayarları. Çekirdek sayfayı bu dosyaya bakarak kurar.
import { egriDuraklar, yorunge } from './sahne/kamera.js'

export default {
  menu: [
    { etiket: 'Galeri', hedef: '#acilis' },
    { etiket: 'Seçki', hedef: '#secki' },
    { etiket: 'İletişim', hedef: '#iletisim', vurgu: true },
  ],

  // Toplam: 100 + 130 + 410 + 270 + 440 = 1350 svh. Kaydırma aralığı bir ekran eksik: 1250 svh.
  bolumler: [
    {
      tur: 'acilis', id: 'acilis', yukseklik: 100,
      baslik: ['Yekar', 'Auto'],
      metin: "Batman'da ışıkları gece de yanan galeri. Kaydırın, kapıdan birlikte girelim.",
      dugmeler: [
        { etiket: 'İçeri gir', hedef: 265, sure: 4.2, href: '#vitrin', ikon: 'asagi' },
        { etiket: 'Vitrin seçkisi', hedef: '#secki', koyu: true },
      ],
    },
    {
      tur: 'metin', id: 'giris', yukseklik: 130,
      baslik: 'Kapımız açık',
      metin: 'Cam kapıdan buyurun. Kahveniz hazır, masada konuşalım.',
    },
    {
      // an 230 → 640. Ferrari döner pistte tek başına tam tur döner; diğer araçlar arka showroomda düzenli sergidedir
      tur: 'duraklar', id: 'vitrin', yukseklik: 410,
      duraklar: [
        { ust: 30, baslik: 'Ferrari SF90 XX', metin: 'Döner pistte gecenin yıldızı. Akıcı çizgiler ve kontrollü ışık altında tam tur vitrin sunumu.' },
        { ust: 235, baslik: 'Seçkin galeri atmosferi', metin: 'Arka sırada düzenli showroom seçkisi, sağda satış danışmanı masası ve misafir bekleme köşesi.' },
      ],
    },
    {
      tur: 'metin', id: 'ekspertiz', yukseklik: 270,
      baslik: 'Ekspertiz raporlu araç',
      metin: 'Her araç teslimden önce bağımsız ekspertizden geçer. Şeffaf rapor, anahtarla birlikte elinize verilir.',
    },
    {
      tur: 'son', id: 'teslim', yukseklik: 440,
      baslik: 'Sizin olsun',
      metin: 'Beğendiğiniz aracı yerinde görün, kahvemizi için, test sürüşüne birlikte çıkalım.',
      dugmeler: [
        { etiket: 'Vitrin seçkisi', hedef: '#secki', ikon: 'sag' },
        { etiket: 'Başa dön', hedef: '#acilis', koyu: true, ikon: 'yukari' },
      ],
    },
  ],

  kamera: {
    // Catmull-Rom 3D eğri durakları. Yalnızca Ferrari döner pistte tam tur döner, ardından ekspertiz liftine
    // ileri sürer ve gece caddesine çıkar; BMW, G-Class ve SLR arka showroomda sabit sergilenir.
    genis: egriDuraklar([
      // Açılış ve cam kapıdan içeri süzülüş: kapıda geniş açıyla tüm salonu açar,
      // ardından Ferrari'nin piste geliş açısını kesintisiz ve eksiksiz kadrajda takip ederek döner piste bağlanır
      [0, [7.5, 2.2, 26.5], [0.4, 3.5, -4.0], { kapi: 0, gelis: 0, vitrinDon: 0, gecis: 0, lift: 0, garaj: 0, cikis: 0 }],
      [75, [1.4, 1.85, 12.2], [-0.4, 1.85, -8.5], { kapi: 0.42, gelis: 0.04 }],
      [125, [0.0, 1.78, -1.0], [-2.4, 1.15, -15.5], { kapi: 1, gelis: 0.28 }],
      // Soldan sağa akıcı geçişte Ferrari'nin geliş açısını tam merkezde takip eder, arka sıradaki araçlar eksiksiz kadrajda kalır
      [175, [-2.4, 1.65, -4.6], [-2.2, 0.95, -14.5], { kapi: 1, gelis: 0.56 }],
      [225, [0.4, 1.52, -4.8], [-0.6, 0.82, -12.4], { kapi: 0.55, gelis: 0.86 }],
      // Ferrari SF90 XX döner pistte tam tur sunum
      [265, yorunge(16, 6.4, 1.38), [0, 0.72, -11.0], { kapi: 0.15, gelis: 1, vitrinDon: 0 }],
      [355, yorunge(-14, 5.8, 1.2), [0, 0.68, -11.0], { vitrinDon: 0.52 }, 'duz'],
      [445, yorunge(-32, 6.3, 1.42), [-1.2, 0.78, -12.5], { vitrinDon: 1 }, 'duz'],
      // Ferrari'yi pistten ekspertiz liftine kadar doğrudan takip eden akıcı geçiş
      [545, [2.6, 2.05, -7.8], [5.4, 0.9, -15.2], { vitrinDon: 1, gecis: 0.35 }, 'duz'],
      [645, [5.4, 1.95, -11.6], [9.8, 0.95, -19.8], { gecis: 0.72 }, 'duz'],
      [740, [8.0, 1.8, -14.8], [14.0, 1.05, -22.0], { gecis: 1, lift: 0 }],
      // Ekspertiz: Ferrari liftte yükselir
      [830, [9.5, 1.42, -16.5], [14.0, 2.02, -22.0], { gecis: 1, lift: 1 }],
      [900, [10.0, 1.48, -16.8], [14.0, 2.02, -22.0], { gecis: 1, lift: 1 }],
      // Lift iner, garaj açılır, Ferrari sokak direği engeli olmadan kadraj merkezinde caddeye çıkar
      [970, [11.2, 1.65, -14.8], [16.8, 0.95, -22.0], { lift: 0, garaj: 0 }],
      [1020, [12.8, 1.65, -15.6], [19.2, 1.0, -22.0], { garaj: 1 }],
      [1075, [19.5, 1.65, -21.2], [27.6, 0.85, -20.0], { cikis: 0.14 }, 'duz'],
      [1135, [24.8, 2.1, -15.5], [29.0, 0.85, -4.8], { cikis: 0.3 }, 'duz'],
      [1190, [37.5, 1.8, 15.6], [29.0, 1.05, 8.8], { cikis: 0.44 }, 'duz'],
      [1250, [48.2, 1.68, 15.5], [34.5, 1.35, 10.4], { cikis: 0.56 }, 'duz'],
    ]),

    // Telefon (dikey ekran)
    dik: egriDuraklar([
      [0, [8.5, 2.9, 36.0], [0, 4.0, -3.0], { kapi: 0, gelis: 0, vitrinDon: 0, gecis: 0, lift: 0, garaj: 0, cikis: 0 }],
      [75, [2.0, 2.2, 18.0], [-0.4, 1.9, -8.5], { kapi: 0.42, gelis: 0.04 }],
      [125, [0.0, 1.95, 0.4], [-2.4, 1.15, -15.5], { kapi: 1, gelis: 0.28 }],
      [175, [-2.4, 1.88, -3.2], [-2.2, 0.95, -14.5], { kapi: 1, gelis: 0.56 }],
      [225, [0.4, 1.8, -3.0], [-0.6, 0.82, -12.4], { kapi: 0.55, gelis: 0.86 }],
      [265, yorunge(16, 9.0, 1.75), [0, 0.7, -11.0], { kapi: 0.15, gelis: 1, vitrinDon: 0 }],
      [355, yorunge(-14, 8.2, 1.5), [0, 0.68, -11.0], { vitrinDon: 0.52 }, 'duz'],
      [445, yorunge(-32, 8.8, 1.75), [-1.2, 0.78, -12.5], { vitrinDon: 1 }, 'duz'],
      [545, [2.4, 2.3, -7.0], [5.4, 0.9, -15.2], { vitrinDon: 1, gecis: 0.35 }, 'duz'],
      [645, [4.8, 2.2, -10.8], [9.8, 0.95, -19.8], { gecis: 0.72 }, 'duz'],
      [740, [6.6, 2.05, -13.0], [14.0, 1.15, -22.0], { gecis: 1, lift: 0 }],
      [830, [8.8, 1.52, -15.2], [14.0, 2.05, -22.0], { gecis: 1, lift: 1 }],
      [900, [9.2, 1.56, -15.5], [14.0, 2.05, -22.0], { gecis: 1, lift: 1 }],
      [970, [10.4, 1.95, -12.4], [16.5, 1.0, -22.0], { lift: 0, garaj: 0 }],
      [1020, [11.6, 1.95, -13.0], [18.5, 1.0, -22.0], { garaj: 1 }],
      [1075, [18.2, 1.8, -20.8], [27.6, 0.85, -20.0], { cikis: 0.14 }, 'duz'],
      [1135, [24.2, 2.6, -18.0], [29.0, 0.85, -4.8], { cikis: 0.3 }, 'duz'],
      [1190, [40.0, 2.15, 15.8], [29.0, 1.05, 8.8], { cikis: 0.44 }, 'duz'],
      [1250, [52.0, 2.1, 15.8], [34.5, 1.35, 10.4], { cikis: 0.56 }, 'duz'],
    ]),
    paralaks: { x: 0.42, y: 0.16 },
  },

  // Dengeli netlik + akıcı kare hızı (tümleşik GPU'da otomatik adapte olur, harici GPU'da 1.75x'e kadar çıkar)
  sahne: { fov: 38, near: 0.08, far: 260, minDpr: 0.82, maxDpr: 1.75, piksel: 1.85e6, yumusatma: 8.5, yedekGorsel: '/sahne/kapak.webp' },

  // Filmlik S-eğrisi kontrastı, dengeli pozlama, düşük bloom ve net keskinleştirme
  inceAyar: typeof innerWidth !== 'undefined' && innerWidth < 768
    ? { parlama: 0.14, koseGolge: 0.28, keskinlik: 0.42, kontrast: 0.34, pozlama: 0.9 }
    : { parlama: 0.16, koseGolge: 0.34, keskinlik: 0.55, kontrast: 0.36, pozlama: 0.88 },
}
