// Blender'dan gelen modelleri siteye hazırlar: kaynak/glb/arac-N.glb → public/models/arac-N.glb,
// kaynak/glb/bina.glb (ışığı pişirilmiş bina) → public/models/bina.glb
// Geometri: meshopt + quantize. Dokular: KTX2 (renk ETC1S, normal UASTC); toktx yoksa WebP.
// Showroom araçları için uzaktan görünen düşük detaylı sürüm de üretilir: arac-N-uzak.glb
import { execFileSync } from 'node:child_process'
import { existsSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { NodeIO, PropertyType } from '@gltf-transform/core'
import { ALL_EXTENSIONS, KHRTextureBasisu } from '@gltf-transform/extensions'
import { dedup, getTextureColorSpace, listTextureSlots, meshopt, prune, simplify, textureCompress, weld } from '@gltf-transform/functions'
import { MeshoptDecoder, MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer'
import sharp from 'sharp'

const burasi = dirname(fileURLToPath(import.meta.url))
const KAYNAK = join(burasi, '..', 'kaynak', 'glb')
const CIKTI = join(burasi, '..', 'public', 'models')

// Araç no → uzak sürüm üretilsin mi (showroomdakiler evet; platform ve lift aracı hep yakında)
const ARACLAR = { 1: false, 2: true, 3: true, 4: true, 5: false }
const UZAK = { oran: 0.22, hata: 0.02, doku: 256 }

function toktxBul() {
  const adaylar = [process.env.TOKTX, 'C:/Program Files/KTX-Software/bin/toktx.exe', '/usr/local/bin/toktx', '/usr/bin/toktx'].filter(Boolean)
  for (const a of adaylar) if (existsSync(a)) return a
  try {
    execFileSync('toktx', ['--version'], { stdio: 'ignore' })
    return 'toktx'
  } catch {
    return null
  }
}
const TOKTX = toktxBul()

await Promise.all([MeshoptEncoder.ready, MeshoptDecoder.ready, MeshoptSimplifier.ready])
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder })

const kb = (b) => `${Math.round(b / 1024)} KB`

// Her dokuyu toktx ile KTX2'ye çevirir. Normal haritaları UASTC (bozulmasın), gerisi ETC1S (küçük).
async function ktx2(doc, yuksek = false) {
  const gecici = mkdtempSync(join(tmpdir(), 'ktx-'))
  doc.createExtension(KHRTextureBasisu).setRequired(true)
  let i = 0
  try {
    for (const t of doc.getRoot().listTextures()) {
      if (t.getMimeType() === 'image/ktx2') continue
      const normal = listTextureSlots(t).includes('normalTexture')
      const srgb = getTextureColorSpace(t) === 'srgb'
      // toktx her biçimi okumaz: önce PNG'ye çevir (boyut 4'ün katı olsun, sıkıştırılmış dokular bunu ister)
      const meta = await sharp(t.getImage()).metadata()
      const w = Math.max(4, Math.ceil(meta.width / 4) * 4), h = Math.max(4, Math.ceil(meta.height / 4) * 4)
      const giris = join(gecici, `${i}.png`), cikis = join(gecici, `${i}.ktx2`)
      await sharp(t.getImage()).resize(w, h, { fit: 'fill' }).png().toFile(giris)
      const ortak = ['--t2', '--genmipmap', '--assign_oetf', srgb ? 'srgb' : 'linear']
      const kip = normal
        ? ['--encode', 'uastc', '--uastc_quality', '2', '--uastc_rdo_l', '1.5', '--uastc_rdo_d', '32768', '--zcmp', '19']
        : ['--encode', 'etc1s', '--clevel', yuksek ? '4' : '2', '--qlevel', yuksek ? '255' : '128']
      execFileSync(TOKTX, [...ortak, ...kip, cikis, giris], { stdio: 'ignore' })
      t.setImage(readFileSync(cikis)).setMimeType('image/ktx2')
      if (t.getURI()) t.setURI(t.getURI().replace(/\.\w+$/, '.ktx2'))
      i++
    }
  } finally {
    rmSync(gecici, { recursive: true, force: true })
  }
}

async function dokular(doc, sinir, yuksek) {
  if (sinir) await doc.transform(textureCompress({ encoder: sharp, resize: [sinir, sinir] }))
  if (TOKTX) await ktx2(doc, yuksek)
  else await doc.transform(textureCompress({ encoder: sharp, targetFormat: 'webp', quality: 82 }))
}

// Malzemeler birleştirilmez: pişmiş binada hepsi aynı dokuyu taşır, sitede ada göre renk alırlar
async function geometri(doc) {
  await doc.transform(
    dedup({ propertyTypes: [PropertyType.ACCESSOR, PropertyType.MESH, PropertyType.TEXTURE] }),
    prune(),
    meshopt({ encoder: MeshoptEncoder, level: 'medium', quantizePosition: 14, quantizeNormal: 10, quantizeTexcoord: 12 }),
  )
}

function ucgen(doc) {
  let t = 0
  for (const m of doc.getRoot().listMeshes()) for (const p of m.listPrimitives()) {
    const n = p.getIndices() ? p.getIndices().getCount() : p.getAttribute('POSITION').getCount()
    t += n / 3
  }
  return Math.round(t)
}

console.log(`Dokular: ${TOKTX ? `KTX2 (toktx: ${TOKTX})` : 'WebP (toktx bulunamadı)'}`)
for (const [no, uzak] of Object.entries(ARACLAR)) {
  const kaynak = join(KAYNAK, `arac-${no}.glb`)
  if (!existsSync(kaynak)) {
    console.log(`arac-${no}: kaynak yok, atlandı`)
    continue
  }
  // Yakın sürüm
  const doc = await io.read(kaynak)
  const tri = ucgen(doc)
  await dokular(doc)
  await geometri(doc)
  const hedef = join(CIKTI, `arac-${no}.glb`)
  await io.write(hedef, doc)
  let satir = `arac-${no}: ${kb(statSync(kaynak).size)} -> ${kb(statSync(hedef).size)} (${tri} üçgen)`

  // Uzak sürüm: geometri sadeleşir, dokular küçülür
  if (uzak) {
    const u = await io.read(kaynak)
    await u.transform(weld(), simplify({ simplifier: MeshoptSimplifier, ratio: UZAK.oran, error: UZAK.hata, lockBorder: false }))
    await dokular(u, UZAK.doku)
    await geometri(u)
    const uh = join(CIKTI, `arac-${no}-uzak.glb`)
    await io.write(uh, u)
    satir += ` | uzak: ${kb(statSync(uh).size)} (${ucgen(u)} üçgen)`
  }
  console.log(satir)
}

// Bina: pişmiş ışık haritaları yumuşak geçişli olduğundan ETC1S en yüksek kalitede sıkıştırılır
const bina = join(KAYNAK, 'bina.glb')
if (existsSync(bina)) {
  const doc = await io.read(bina)
  await dokular(doc, 0, true)
  await geometri(doc)
  const hedef = join(CIKTI, 'bina.glb')
  await io.write(hedef, doc)
  console.log(`bina: ${kb(statSync(bina).size)} -> ${kb(statSync(hedef).size)} (${ucgen(doc)} üçgen)`)
} else console.log('bina: kaynak/glb/bina.glb yok (modeller/blender/bina_pisir.py ile pişir), atlandı')
