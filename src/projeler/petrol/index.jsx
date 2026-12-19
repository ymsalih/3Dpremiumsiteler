// Projenin çekirdeğe açılan kapısı. Çekirdek yalnızca buradan dışa aktarılanları bilir.
import '@fontsource-variable/big-shoulders'
import '@fontsource-variable/instrument-sans'
import './tema.css'

// İçerik, bölümler, kamera durakları
export { default as ayar } from './ayar.js'
// 3D dünya: ayrı yüklenir ki sayfa beklemeden açılsın
export const Dunya = () => import('./sahne/Dunya.jsx')
// Yolculuktan sonra gelen bölümler (şirket, tarih, form). İstemiyorsan bu satırı sil.
export { default as Sonrasi } from './sirket/Sirket.jsx'
// Geliştirmede ?ayar ile açılan ışık paneli
export const Panel = () => import('./sahne/Panel.jsx')
