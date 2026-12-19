// Raman Petrol'ün bütün içerik ve kamera ayarları. Çekirdek sayfayı bu dosyaya bakarak kurar.
import { AYAR, DIP_M, katman, metre, duraklar } from './sahne/kamera.js'

export default {
  menu: [
    { etiket: 'Yolculuk', hedef: '#yuzey' },
    { etiket: 'Şirket', hedef: '#sirket' },
    { etiket: 'İş birliği', hedef: '#isbirligi', vurgu: true },
  ],

  // Sayfa yukarıdan aşağıya bu bölümlerden oluşur. yukseklik: svh (100 = bir ekran boyu).
  // Kamera durakları (kamera.js) bu yüksekliklerin toplamına göre yazılır.
  bolumler: [
    {
      tur: 'acilis', id: 'yuzey', yukseklik: 100,
      baslik: ['Raman', 'Petrol'],
      metin: "Batman'ın altındaki petrolü çıkarır, işler ve yola koyarız.",
      dugmeler: [
        // hedef bir sayıysa (svh) kamera oraya sinematik bir hızla iner
        { etiket: 'Kuyuya in', hedef: 900, sure: 11, href: '#rezervuar', ikon: 'asagi' },
        { etiket: 'Şirketi tanıyın', hedef: '#sirket', koyu: true },
      ],
    },
    {
      tur: 'metin', id: 'kuyu', yukseklik: 220,
      baslik: 'Kuyu başı',
      metin: 'Yukarıdaki her salınım, bu çelik çubukla yerin altındaki pompaya ulaşır. Petrol yüzeye buradan çıkar.',
    },
    {
      tur: 'duraklar', id: 'inis', yukseklik: 480,
      duraklar: [
        { ust: 95, baslik: 'Boru içinde boru', metin: 'Çelik muhafaza ve çimento, kuyuyu çevresindeki kayadan ayırır. En içteki borudan petrol yükselir.' },
        { ust: 215, baslik: 'Katman katman', metin: 'Kumtaşı, kireçtaşı, kızıl çamurtaşı. Her tabaka, bu toprakların başka bir çağından kalma.' },
        { ust: 345, baslik: 'Örtü kaya', metin: 'Sıkı şeyl tabakaları petrolün yukarı kaçmasını engeller. Aradığımız kaya bunun altında.' },
      ],
    },
    {
      tur: 'metin', id: 'rezervuar', yukseklik: 220,
      baslik: 'Petrol burada',
      metin: 'Yer altında bir göl yok. Petrol, kireçtaşının gözeneklerinde basınç altında bekler. Kuyu ona ulaşınca yukarı fışkırır.',
      kaynak: "1946'da Raman-8 kuyusunda petrole 1.361 metrede ulaşıldı. Kesit şematiktir, katmanlar ölçekli değildir.",
    },
    {
      tur: 'duraklar', id: 'yukselis', yukseklik: 200,
      duraklar: [{ ust: 45, baslik: 'Yüzeye doğru', metin: 'At kafası her kalktığında, borunun içindeki petrol biraz daha yükselir.' }],
    },
    {
      tur: 'duraklar', id: 'hat', yukseklik: 180,
      duraklar: [{ ust: 120, gunduz: true, baslik: 'Boru hattı', metin: 'Kuyudan çıkan ham petrol, çelik borunun içinde rafineriye akar.' }],
    },
    {
      tur: 'duraklar', id: 'rafineri', yukseklik: 500,
      duraklar: [
        { ust: 150, gunduz: true, baslik: 'Rafineri', metin: 'Ham petrol yola bu hâliyle çıkmaz. Burada ısıtılır, ayrıştırılır ve ürüne dönüşür.' },
        { ust: 325, gunduz: true, baslik: 'Isıyla ayrılır', metin: 'Fırında yaklaşık 350 derecede buharlaşır. Kolonda yükseldikçe soğur: en hafif ürünler tepede, en ağırları dipte toplanır.' },
        { ust: 462, gunduz: true, baslik: 'Tanklarda bekler', metin: 'Ayrılan her ürün kendi tankına alınır. Sırada dolum var.' },
      ],
    },
    {
      tur: 'duraklar', id: 'dolum', yukseklik: 380,
      duraklar: [
        { ust: 150, gunduz: true, baslik: 'Varile dolum', metin: 'Petrolün ölçüsü varildir: 159 litre. Banttaki çelik variller ise yaklaşık 200 litre alır.' },
        { ust: 396, gunduz: true, baslik: 'Tankere yükleme', metin: 'Dökme ürün tankere doğrudan üstten doldurulur. Kol kalkınca araç hazırdır.' },
      ],
    },
    {
      tur: 'son', id: 'dagitim', yukseklik: 320,
      baslik: 'Yola çıktı',
      metin: 'Yerin 1.361 metre altından başlayan yolculuk, artık sizin deponuza doğru sürüyor.',
      dugmeler: [
        { etiket: 'İş birliği yapın', hedef: '#isbirligi' },
        { etiket: 'Başa dön', hedef: '#yuzey', koyu: true, ikon: 'yukari' },
      ],
    },
  ],

  kamera: {
    // Yatay (masaüstü) ve dikey (telefon) ekranın ayrı kamera yolları
    genis: duraklar(false),
    dik: duraklar(true),
    // Fare paralaksı yer altında azalır
    paralaks: { x: 0.45, y: 0.18, guc: (yol) => 1 - yol.derin * 0.55 },
  },

  // Sağ üstteki derinlik göstergesi
  gosterge: (yol) => {
    const k = katman(yol.ty)
    return { sayi: Math.min(DIP_M, metre(yol.ty)), birim: 'm', alt: `${k.ad}, ${k.kaya}`, opaklik: yol.derin * 2 - 0.6 }
  },

  sahne: { fov: 38, near: 0.3, far: 400, golge: 'percentage' },

  // Işık, pus ve efekt değerleri. Geliştirmede adrese ?ayar eklenince panelden canlı değiştirilebilir.
  inceAyar: AYAR,
}
