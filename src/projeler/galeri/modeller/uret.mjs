// npm run model: Sculta modellerini üretip sıkıştırır, Blender'dan gelen araçları (kaynak/glb) sıkıştırıp public/models'a yazar
import { execFileSync } from 'node:child_process'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const burasi = dirname(fileURLToPath(import.meta.url))
for (const dosya of ['bina.mjs', 'platform.mjs', 'lift.mjs', 'sikistir.mjs', 'araclar-sikistir.mjs']) {
  execFileSync(process.execPath, [join(burasi, dosya)], { stdio: 'inherit' })
}
