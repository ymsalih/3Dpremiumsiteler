// Projenin çekirdeğe açılan kapısı. Çekirdek yalnızca buradan dışa aktarılanları bilir.
import '@fontsource-variable/big-shoulders'
import '@fontsource-variable/instrument-sans'
import './tema.css'

// İçerik, bölümler, kamera durakları
export { default as ayar } from './ayar.js'
// 3D dünya: ayrı yüklenir ki sayfa beklemeden açılsın
export const Dunya = () => import('./sahne/Dunya.jsx')
// Yolculuktan sonra gelen bölüm: stoktaki araçlar, iletişim, form
export { default as Sonrasi } from './Sonrasi.jsx'
// İlk açılışta 3D modeller yüklenirken görünen yolda giden araçlı yükleme ekranı
export { default as Yukleyici } from './Yukleyici.jsx'
