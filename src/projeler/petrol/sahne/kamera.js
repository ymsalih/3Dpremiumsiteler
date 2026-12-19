// Kaydırmanın değiştirdiği yol nesnesi çekirdekte. Petrolün ek değerleri:
// kesik: toprağın açılması · derin: yer altı ışığı · raf: rafinerinin uzun mesafeli pusu
// kolon: kolon etiketlerinin görünürlüğü · dolum: dolum tesisi sahnede mi · tanker: tankerin yoldaki ilerlemesi
import { yol } from '@cekirdek/yol.js'
export { yol }
// Malzemelerin ortak okuduğu değer
export const uKesik = { value: 0 }

// Sahnenin ışık ve renk ayarları. Geliştirmede ?ayar ile açılan panelden değiştirilebilir.
export const AYAR = {
  gunesSapma: -7,
  gunesYukseklik: 17,
  gunesGuc: 5.5,
  dolgu: 1.4,
  ortam: 0.75,
  manzara: 0.85,
  pus: '#c47a44',
  pusBas: 16,
  pusSon: 95,
  parlama: 0.7,
  koseGolge: 0.45,
}

// Kuyunun ölçeği (bölüm yükseklikleri ayar.js'te)
// Rafineri modelinin sahnedeki yeri
export const RAFINERI = [78, 0, -8]
export const DOLUM = [28, 0, -15]
export const DIP_M = 1361
export const DIP_Y = -38.5
export const metre = (y) => Math.max(0, Math.min(1, y / DIP_Y)) * DIP_M

// Yukarıdan aşağıya; ust: katmanın başladığı y. Sıra ve kalınlıklar şematiktir.
export const KATMAN = [
  { ad: 'Şelmo', kaya: 'kumtaşı', ust: 0 },
  { ad: 'Midyat', kaya: 'kireçtaşı', ust: -7 },
  { ad: 'Gercüş', kaya: 'kızıl çamurtaşı', ust: -15 },
  { ad: 'Germav', kaya: 'şeyl', ust: -22 },
  { ad: 'Garzan', kaya: 'kireçtaşı', ust: -31 },
  { ad: 'Rezervuar', kaya: 'petrollü kireçtaşı', ust: -36.5 },
]
export const katman = (y) => KATMAN.findLast((k) => y <= k.ust) ?? KATMAN[0]

// Kaydırma konumu (svh), kamera, bakılan nokta, kesik, derin, geçiş eğrisi, raf, kolon, dolum, tanker
const GENIS = [
  [0, [-5.6, 1.15, 13.2], [1.0, 3.75, 0], 0, 0],
  [190, [-3.1, 1.75, 4.6], [-0.95, 1.5, 0], 0, 0, 'sine.inOut'],
  [290, [-3.4, 0.9, 12.5], [-1.9, -1.1, 0], 1, 0, 'sine.inOut'],
  [390, [-2.9, -5.2, 9.2], [-1.9, -5.6, 0], 1, 1, 'sine.in'],
  [690, [-2.0, -29, 9.2], [-1.9, -29.4, 0], 1, 1, 'none'],
  [800, [-2.6, -37.4, 7.4], [-1.45, -38.1, 0], 1, 1, 'sine.out'],
  [920, [-1.2, -37.9, 6.4], [-1.15, -38.5, 0], 1, 1, 'sine.inOut'],
  [1010, [-2.2, -32, 9.2], [-1.7, -32, 0], 1, 1, 'power1.in'],
  [1120, [-2.6, -5.5, 10.5], [-1.5, -5, 0], 1, 1, 'none'],
  [1200, [-1.5, 2.2, 13], [3.2, 1.4, 0], 1, 0, 'sine.out'],
  [1290, [9, 1.7, 9.5], [14.5, 1.0, 0], 0, 0, 'sine.inOut', 0.3],
  [1370, [30, 2.2, 16], [42, 2.6, -6], 0, 0, 'power1.in', 1],
  [1480, [50, 3.6, 36], [68.5, 9.8, -8], 0, 0, 'sine.out', 1],
  [1640, [66.5, 12.5, 18], [75.2, 12.6, -9], 0, 0, 'sine.inOut', 1, 1],
  [1720, [67, 12.8, 17.4], [75.4, 12.8, -9], 0, 0, 'none', 1, 1],
  [1820, [46, 9, 22], [60.5, 8.4, -14], 0, 0, 'sine.inOut', 1],
  [1970, [15.4, 2.5, 1], [18.6, 1.75, -10], 0, 0, 'sine.inOut', 1, 0, 1],
  [2090, [17, 1.95, -3.6], [18.8, 1.5, -10], 0, 0, 'sine.inOut', 1, 0, 1],
  [2220, [29, 2.5, 2.6], [30.6, 2.5, -15], 0, 0, 'sine.inOut', 1, 0, 1],
  [2290, [30.5, 2.6, 2.6], [32.4, 2.6, -15], 0, 0, 'none', 1, 0, 1, 0.14],
  [2500, [37.5, 5, -1], [55, 6.2, -40], 0, 0, 'sine.inOut', 1, 0, 1, 1],
]
const DIK = [
  [0, [-10, 2.2, 31], [4.1, 4.9, 0], 0, 0],
  [190, [-3.2, 1.9, 6.2], [0.1, 1.0, 0], 0, 0, 'sine.inOut'],
  [290, [-2.6, 1.6, 17], [0.4, -0.6, 0], 1, 0, 'sine.inOut'],
  [390, [-0.1, -6, 12], [1.0, -6.6, 0], 1, 1, 'sine.in'],
  [690, [1.3, -29, 12], [1.0, -29.6, 0], 1, 1, 'none'],
  [800, [-0.2, -38, 9.5], [0.8, -39.2, 0], 1, 1, 'sine.out'],
  [920, [1.2, -38.4, 8.6], [0.8, -39.4, 0], 1, 1, 'sine.inOut'],
  [1010, [1.1, -32, 12], [0.9, -32.6, 0], 1, 1, 'power1.in'],
  [1120, [-0.1, -5.5, 13], [0.6, -6.1, 0], 1, 1, 'none'],
  [1200, [0, 2.4, 17], [2.2, 0.2, 0], 1, 0, 'sine.out'],
  [1290, [9, 2.2, 13], [14, 0.6, 0], 0, 0, 'sine.inOut', 0.3],
  [1370, [30, 3, 26], [44, 2, -6], 0, 0, 'power1.in', 1],
  [1480, [50, 5, 56], [78, 7.5, -8], 0, 0, 'sine.out', 1],
  [1640, [64, 12, 29], [80.6, 10, -9], 0, 0, 'sine.inOut', 1, 1],
  [1720, [64.4, 12.3, 28.4], [80.8, 10.2, -9], 0, 0, 'none', 1, 1],
  [1820, [42, 9, 38], [62.5, 4.5, -14], 0, 0, 'sine.inOut', 1],
  [1970, [14.6, 3, 5], [18.6, 0.9, -10], 0, 0, 'sine.inOut', 1, 0, 1],
  [2090, [16.2, 2.3, 0], [18.6, 1.1, -10], 0, 0, 'sine.inOut', 1, 0, 1],
  [2220, [24, 4.2, 18], [31, 0.6, -15], 0, 0, 'sine.inOut', 1, 0, 1],
  [2290, [25, 4.3, 18], [32, 0.6, -15], 0, 0, 'none', 1, 0, 1, 0.14],
  [2380, [32, 4.6, 12], [47, 2, -22], 0, 0, 'sine.in', 1, 0, 1, 0.5],
  [2500, [38, 5.5, 2], [54.5, 1.5, -40], 0, 0, 'sine.out', 1, 0, 1, 1],
]
export const duraklar = (dik) => (dik ? DIK : GENIS).map(([an, k, b, kesik, derin, ease, raf = 0, kolon = 0, dolum = 0, tanker = 0]) => ({
  an, ease, deger: { x: k[0], y: k[1], z: k[2], tx: b[0], ty: b[1], tz: b[2], kesik, derin, raf, kolon, dolum, tanker },
}))
