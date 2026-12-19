// Modelleri sıkıştırır: konumlar 16 bite iner, veri meshopt ile paketlenir. Parça adları korunur.
import { statSync } from 'node:fs'
import { join } from 'node:path'
import { MODELLER } from './yardimci.mjs'
import { NodeIO } from '@gltf-transform/core'
import { EXTMeshoptCompression, KHRMeshQuantization } from '@gltf-transform/extensions'
import { meshopt, weld } from '@gltf-transform/functions'
import { MeshoptEncoder, MeshoptDecoder } from 'meshoptimizer'

await Promise.all([MeshoptEncoder.ready, MeshoptDecoder.ready])
const io = new NodeIO().registerExtensions([EXTMeshoptCompression, KHRMeshQuantization]).registerDependencies({ 'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder })
for (const ad of ['at-kafasi', 'rafineri', 'dolum']) {
  const yol = join(MODELLER, `${ad}.glb`), once = statSync(yol).size
  const d = await io.read(yol)
  if (d.getRoot().listExtensionsUsed().some((e) => e.extensionName === 'EXT_meshopt_compression')) continue
  await d.transform(weld(), meshopt({ encoder: MeshoptEncoder, level: 'medium', quantizePosition: 16, quantizeNormal: 10 }))
  await io.write(yol, d)
  console.log(ad, `${Math.round(once / 1024)} KB -> ${Math.round(statSync(yol).size / 1024)} KB`)
}
