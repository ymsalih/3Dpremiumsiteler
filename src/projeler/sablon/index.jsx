// Projenin çekirdeğe açılan kapısı. Çekirdek yalnızca buradan dışa aktarılanları bilir.
import '@fontsource-variable/big-shoulders'
import '@fontsource-variable/instrument-sans'
import './tema.css'

// İçerik, bölümler, kamera durakları
export { default as ayar } from './ayar.js'
// 3D dünya: ayrı yüklenir ki sayfa beklemeden açılsın
export const Dunya = () => import('./Dunya.jsx')
// Yolculuktan sonra gelen bölüm (iletişim formu). İstemiyorsan bu satırı sil.
export { default as Sonrasi } from './Iletisim.jsx'
