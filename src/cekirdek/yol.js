// İskeletin kalbi: kaydırma bu nesneyi değiştirir (GSAP), sahne her karede okur. React state değildir,
// bu yüzden kaydırırken React hiç yeniden çizim yapmaz.
// x,y,z: kamera konumu · tx,ty,tz: kameranın baktığı nokta
// Projeler duraklara kendi ek değerlerini koyabilir (ör. petrolde kesik, derin, tanker). Hepsi buraya eklenir.
export const yol = { x: 0, y: 0, z: 0, tx: 0, ty: 0, tz: 0 }

// Çizim döngüsünü React'i yeniden çalıştırmadan durdurup başlatır; sahne hazır olunca dolar
export const dongu = { ayarla: () => {} }

// Bir kamera durağı yazar.
// an: sayfanın en üstünden itibaren kaydırma konumu (svh, 100 = bir ekran boyu)
// kamera: [x, y, z] · bakis: [x, y, z] · ease: önceki duraktan buraya geçiş eğrisi (GSAP)
// ekstra: projenin kendi değerleri, ör. { kat: 0.5 }
export function durak(an, kamera, bakis, ease = 'sine.inOut', ekstra = {}) {
  return { an, ease, deger: { x: kamera[0], y: kamera[1], z: kamera[2], tx: bakis[0], ty: bakis[1], tz: bakis[2], ...ekstra } }
}

// Duraklardaki bütün değerleri yol nesnesine tanıtır ve kamerayı ilk durağa koyar.
// Bir durakta yazılmayan ekstra değer önceki duraktan aynen devam eder.
export function yolHazirla(duraklar) {
  const anahtarlar = new Set(duraklar.flatMap((d) => Object.keys(d.deger)))
  const onceki = {}
  for (const d of duraklar) {
    for (const k of anahtarlar) {
      if (d.deger[k] === undefined) d.deger[k] = onceki[k] ?? 0
      onceki[k] = d.deger[k]
    }
  }
  Object.assign(yol, duraklar[0].deger)
  return duraklar
}
