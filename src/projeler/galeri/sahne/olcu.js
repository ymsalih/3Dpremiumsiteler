// Ortak ölçüler. Hem Sculta model üreticileri (modeller/*.mjs) hem sahne bu dosyayı okur;
// bir ölçüyü burada değiştirip `npm run model` çalıştırınca model ve sahne birlikte güncellenir.
//
// Sahne koordinatı (three.js): x sağa, y yukarı, z kameraya doğru (bina içi z < 0).
// Sculta'da z yukarıdır ve Sculta y = sahne -z. Araç modellerinde ileri yön +x.

// Bina: x -20..20, z 0..-30, ön cephe z = 0'da ve tamamen cam
export const BINA = { en: 40, derin: 30, boy: 7, cam: 5.2 }
// Ön cephenin ortasındaki sürgülü cam kapı
export const KAPI = { en: 3.3, boy: 3.05, kanat: 1.68 }
// Sağ duvardaki garaj kapısı (ekspertizden çıkan araç buradan yola çıkar)
export const GARAJ = { x: 20, z: -22, en: 4.4, boy: 3.6 }
// Döner platform ve ekspertiz lifti
export const PLATFORM = { x: 0, z: -11, r: 3.9, ust: 0.24 }
export const LIFT = { x: 14, z: -22, kalkis: 1.75 }

// Gerçek araç modellerinin ölçüleri (metre, kaynak/glb/arac-N.glb'den okundu). Modeller 4,5 m boyunda, ileri yön +x,
// orijin alt orta. on/arka: ön ve arka aksın merkezden uzaklığı, iz: tekerin yan uzaklığı, r: teker yarıçapı,
// H: tavan yüksekliği, goz: sürücünün göz hizası (ileri, yukarı, sol)
export const ARAC = {
  1: { L: 4.5, H: 1.13, r: 0.32, on: 1.1, arka: -1.39, iz: 0.79, goz: [-0.28, 0.94, 0.37] },
  2: { L: 4.5, H: 1.21, r: 0.3, on: 1.33, arka: -1.22, iz: 0.81 },
  3: { L: 4.5, H: 1.88, r: 0.39, on: 1.5, arka: -1.23, iz: 0.71 },
  4: { L: 4.5, H: 1.25, r: 0.32, on: 1.32, arka: -1.31, iz: 0.8 },
  5: { L: 4.5, H: 1.53, r: 0.34, on: 1.33, arka: -1.39, iz: 0.8 },
  6: { L: 4.84, H: 1.67, r: 0.41, on: 1.48, arka: -1.42, iz: 0.88 },
}
