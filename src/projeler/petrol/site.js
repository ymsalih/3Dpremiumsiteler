// Sayfanın <head> bilgileri. vite.config.js bunları index.html'e yazar.
export default {
  dil: 'tr',
  baslik: 'Raman Petrol | Kuyudan yola',
  aciklama: "Raman Petrol: Batman'da kuyudan tankere petrolün yolculuğu.",
  paylasimBasligi: 'Raman Petrol',
  paylasimAciklamasi: "Batman'da kuyudan tankere, petrolün 3D yolculuğu.",
  temaRengi: '#b9b6ae',
  simge: '/favicon.svg',
  appleSimge: '/apple-touch-icon.png',
  // Sahnenin büyük dosyaları, kod çalışmadan önce inmeye başlar
  onYukle: ['/sahne/isik.hdr', '/models/at-kafasi.glb', '/models/rafineri.glb', '/models/dolum.glb'],
}
