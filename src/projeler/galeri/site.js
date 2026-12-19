// Sayfanın <head> bilgileri. vite.config.js bunları index.html'e yazar.
export default {
  dil: 'tr',
  baslik: 'Yekar Auto | Batman oto galeri',
  aciklama: "Yekar Auto: Batman'da ışıkları gece de yanan oto galeri. Showroomu 3D gezin, bizimle iletişime geçin.",
  paylasimBasligi: 'Yekar Auto',
  paylasimAciklamasi: "Batman'da ekspertiz raporlu araçlar. Showroomu 3D gezin.",
  temaRengi: '#05070c',
  simge: '/favicon.svg',
  // Sahnenin büyük dosyaları, kod çalışmadan önce inmeye başlar
  onYukle: ['/models/bina.glb', '/models/arac-1.glb', '/sahne/studyo.hdr', '/models/platform.glb', '/models/lift.glb'],
}
