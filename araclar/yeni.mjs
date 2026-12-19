// npm run yeni <proje-adi>  → şablondan yeni bir proje klasörü açar ve onu aktif yapar
import { cpSync, existsSync, readFileSync, writeFileSync } from 'node:fs'
import { PROJELER, aktifYap } from './ortak.mjs'

const ad = process.argv[2]
if (!ad || !/^[a-z0-9][a-z0-9-]*$/.test(ad)) {
  console.error('Kullanım: npm run yeni <proje-adi>   (küçük harf, rakam ve tire; ör. yildiz-konut)')
  process.exit(1)
}
const hedef = `${PROJELER}/${ad}`
if (existsSync(hedef)) {
  console.error(`"${ad}" zaten var: src/projeler/${ad}`)
  process.exit(1)
}
cpSync(`${PROJELER}/sablon`, hedef, { recursive: true })
// Başlığı proje adıyla değiştir, sonra site.js'ten düzeltirsin
const site = `${hedef}/site.js`
writeFileSync(site, readFileSync(site, 'utf8').replace(/Örnek Yapı/g, ad))
aktifYap(ad)
console.log(`Yeni proje hazır: src/projeler/${ad}
Aktif proje artık "${ad}". Başlamak için: npm run dev

Sıradaki adımlar:
  1. site.js      → başlık ve açıklama
  2. tema.css     → renkler ve yazı tipleri
  3. ayar.js      → bölümler, metinler, kamera durakları
  4. Dunya.jsx    → 3D modeller ve ışıklar`)
