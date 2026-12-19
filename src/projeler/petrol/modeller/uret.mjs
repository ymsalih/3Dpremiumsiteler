// npm run model: Raman Petrol'ün modellerini Sculta ile üretir ve sıkıştırır
import { execFileSync } from 'node:child_process'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const burasi = dirname(fileURLToPath(import.meta.url))
for (const dosya of ['at-kafasi.mjs', 'rafineri.mjs', 'dolum.mjs', 'sikistir.mjs']) {
  execFileSync(process.execPath, [join(burasi, dosya)], { stdio: 'inherit' })
}
