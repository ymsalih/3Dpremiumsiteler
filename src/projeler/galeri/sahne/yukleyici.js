// Modeller tek yerden yüklenir: meshopt (geometri) ve KTX2 (doku) çözücüleri burada kurulur.
// Basis çözücüsü public/basis/ içinde (three ile aynı sürüm). Draco kullanılmıyor.
import { useGLTF } from '@react-three/drei'
import { KTX2Loader } from 'three/examples/jsm/loaders/KTX2Loader.js'

const BASIS = `${import.meta.env.BASE_URL}basis/`
let ktx2 = null

function ktx2Yukleyici() {
  if (ktx2) return ktx2
  ktx2 = new KTX2Loader().setTranscoderPath(BASIS)
  // Önden yükleme renderer kurulmadan başlayabilir: ekran kartının desteklediği
  // sıkıştırma biçimlerini geçici bir WebGL bağlamından oku, sonra bağlamı bırak.
  const tuval = document.createElement('canvas')
  const gl = tuval.getContext('webgl2') || tuval.getContext('webgl')
  const al = (ad) => gl?.getExtension(ad) ?? null
  ktx2.detectSupport({ extensions: { has: (ad) => al(ad) !== null, get: al } })
  al('WEBGL_lose_context')?.loseContext()
  return ktx2
}

const uzat = (loader) => loader.setKTX2Loader(ktx2Yukleyici())

export const useModel = (yol) => useGLTF(yol, false, true, uzat)
useModel.preload = (yol) => useGLTF.preload(yol, false, true, uzat)
