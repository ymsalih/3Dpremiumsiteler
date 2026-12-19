// npm run sec <proje>   → hangi projenin çalışacağını seçer
// npm run sec           → projeleri listeler
import { aktif, aktifYap, projeler } from './ortak.mjs'

const ad = process.argv[2]
const liste = projeler()
if (!ad) {
  console.log('Projeler:')
  for (const p of liste) console.log(`  ${p === aktif() ? '●' : '○'} ${p}`)
  console.log('\nSeçmek için: npm run sec <proje-adi>')
  process.exit(0)
}
if (!liste.includes(ad)) {
  console.error(`"${ad}" adında proje yok. Var olanlar: ${liste.join(', ')}`)
  process.exit(1)
}
aktifYap(ad)
console.log(`Aktif proje: ${ad}. Çalıştırmak için: npm run dev`)
