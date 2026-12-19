// Sayfanın <head> bilgileri. vite.config.js bunları index.html'e yazar.
export default {
  dil: 'tr',
  baslik: 'Örnek Yapı | Temelden çatıya',
  aciklama: 'Örnek Yapı: kaydırdıkça yükselen bir binanın 3D hikâyesi.',
  temaRengi: '#9fb7c9',
  simge: '/favicon.svg',
  // Büyük dosyaları (model, HDR) buraya yazarsan sayfa açılırken hemen inmeye başlar
  // ör. onYukle: ['/models/bina.glb'],
  onYukle: [],
}
