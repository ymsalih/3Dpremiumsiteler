// npm run model → aktif projenin modeller/uret.mjs dosyası varsa çalıştırır (ör. Sculta ile model üretimi)
import { execFileSync } from 'node:child_process'
import { existsSync } from 'node:fs'
import { PROJELER, aktif } from './ortak.mjs'

const dosya = `${PROJELER}/${aktif()}/modeller/uret.mjs`
if (!existsSync(dosya)) {
  console.log(`"${aktif()}" projesinde modeller/uret.mjs yok. Modelleri Blender'dan .glb olarak public/models içine koyman yeterli.`)
  process.exit(0)
}
execFileSync(process.execPath, [dosya], { stdio: 'inherit' })
