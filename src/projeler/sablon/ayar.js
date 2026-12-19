// Projenin bütün içerik ve kamera ayarları. Çekirdek sayfayı bu dosyaya bakarak kurar.
// Yeni bir müşteri için çoğunlukla yalnızca bu dosyayı, Dunya.jsx'i ve tema.css'i değiştirirsin.
import { durak } from '@cekirdek/yol.js'

export default {
  // Sağ üstteki menü. hedef: bölümün id'si
  menu: [
    { etiket: 'Proje', hedef: '#acilis' },
    { etiket: 'İletişim', hedef: '#iletisim', vurgu: true },
  ],

  // Sayfa yukarıdan aşağıya bu bölümlerden oluşur. yukseklik: svh (100 = bir ekran boyu).
  // Bölüm türleri:
  //   acilis   → büyük başlık, kısa metin, düğmeler (her zaman 100 svh)
  //   metin    → sol altta duran başlık + metin (+ isteğe bağlı kaynak notu)
  //   duraklar → kaydırdıkça belirip kaybolan yazılar; ust: bölümün içindeki konumu (svh)
  //   son      → kapanış yazısı ve düğmeler
  // Toplam yükseklik: 100 + 320 + 220 + 160 = 800 svh. Kaydırma aralığı bundan bir ekran eksik: 700 svh.
  bolumler: [
    {
      tur: 'acilis', id: 'acilis', yukseklik: 100,
      baslik: ['Örnek', 'Yapı'],
      metin: 'Kaydırdıkça temelden çatıya yükselen bir bina. Bu sayfa yeni projeler için başlangıç şablonudur.',
      dugmeler: [
        // hedef bir sayıysa (svh) sayfa oraya yavaşça kayar; sure: saniye
        { etiket: 'İnşaatı izle', hedef: 400, sure: 5, ikon: 'asagi' },
        { etiket: 'İletişim', hedef: '#iletisim', koyu: true },
      ],
    },
    {
      tur: 'duraklar', id: 'insaat', yukseklik: 320,
      duraklar: [
        { ust: 90, gunduz: true, baslik: 'Temel', metin: 'Her yapı sağlam bir temelle başlar. Kaydırmaya devam edin, katlar yükselsin.' },
        { ust: 220, gunduz: true, baslik: 'Kat kat', metin: 'Her kaydırma bir kat daha demek. Kamera binanın çevresinde döner.' },
      ],
    },
    {
      tur: 'metin', id: 'gece', yukseklik: 220,
      baslik: 'Işıklar yandı',
      metin: 'Akşam olunca pencereler tek tek aydınlanır. Gece görünümü de aynı kaydırmaya bağlı.',
    },
    {
      tur: 'son', id: 'teslim', yukseklik: 160,
      baslik: 'Teslime hazır',
      metin: 'Bu bölümün altına projenize özel içerik ve iletişim formu gelir.',
      dugmeler: [
        { etiket: 'İletişime geç', hedef: '#iletisim', ikon: 'sag' },
        { etiket: 'Başa dön', hedef: '#acilis', koyu: true, ikon: 'yukari' },
      ],
    },
  ],

  kamera: {
    // durak(an, kamera [x,y,z], bakış [x,y,z], geçiş eğrisi, { ek değerler })
    //   an: kaydırma konumu (svh). İlk durak 0, son durak kaydırma aralığının sonu (burada 700).
    //   Ek değerler (kat, gece) Dunya.jsx'te yol.kat ve yol.gece olarak okunur.
    // Durakları sahnede gezerek bulmak için: npm run dev, adrese ?durak ekle.
    genis: [
      durak(0, [15, 5, 24], [0, 4.5, 0], 'none', { kat: 0.08, gece: 0 }),
      durak(200, [9, 3, 13], [0, 2, 0], 'sine.inOut', { kat: 0.3 }),
      durak(420, [19, 17, 17], [0, 10, 0], 'sine.inOut', { kat: 1 }),
      durak(560, [-13, 10, 17], [0, 10, 0], 'sine.inOut', { gece: 1 }),
      durak(700, [-3, 8, 34], [2, 10, 0], 'sine.out'),
    ],
    // Telefonda (dikey ekran) kamera daha geride durur ki bina sığsın. Yazmazsan genis kullanılır.
    dik: [
      durak(0, [20, 7, 36], [0, 7, 0], 'none', { kat: 0.08, gece: 0 }),
      durak(200, [13, 5, 20], [0, 4, 0], 'sine.inOut', { kat: 0.3 }),
      durak(420, [26, 20, 28], [0, 12, 0], 'sine.inOut', { kat: 1 }),
      durak(560, [-18, 12, 26], [0, 12, 0], 'sine.inOut', { gece: 1 }),
      durak(700, [-4, 10, 46], [1, 12, 0], 'sine.out'),
    ],
    // Fare paralaksı: kamera fareyi biraz takip eder
    paralaks: { x: 0.6, y: 0.25 },
  },

  // Sağ üstte kaydırmaya bağlı bir gösterge istersen (petrolde derinlik). İstemiyorsan sil.
  gosterge: (yol) => ({ sayi: Math.round(yol.kat * 12), birim: 'kat', opaklik: (yol.kat - 0.15) * 4 }),

  sahne: { fov: 38, near: 0.3, far: 300 },

  // Dunya.jsx'e "ince" olarak gelir. Efekt değerleri çekirdekte kullanılır.
  inceAyar: { parlama: 0.6, koseGolge: 0.4 },
}
