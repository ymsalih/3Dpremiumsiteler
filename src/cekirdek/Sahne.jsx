import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { Preload } from '@react-three/drei'
import Efektler from './Efektler.jsx'
import { dongu, yol } from './yol.js'

// Geliştirme araçları yalnızca `npm run dev` sırasında ve adreste istendiğinde yüklenir; yayına girmez
const adres = new URLSearchParams(location.search)
const kaydedici = import.meta.env.DEV && adres.has('durak') ? () => import('./gelistirme/DurakKaydedici.jsx') : null
const DurakKaydedici = kaydedici && lazy(kaydedici)
const SerbestKamera = kaydedici && lazy(() => kaydedici().then((m) => ({ default: m.SerbestKamera })))

const hPoz = new THREE.Vector3(), hBak = new THREE.Vector3()

// Kamerayı her karede yol nesnesine göre yerleştirir. Fare hafif bir paralaks katar;
// yumusatma > 0 ise sinematik kamera eylemsizliğiyle köşe kırılmalarını giderir.
function Kamera({ dar, dur, paralaks, yumusatma = 0 }) {
  const s = useRef({ x: 0, y: 0, ilk: true, p: new THREE.Vector3(), t: new THREE.Vector3() }).current
  useFrame(({ camera, pointer }, dt) => {
    const k = 1 - Math.exp(-dt * 2.5)
    const ac = dar || dur ? 0 : (paralaks.guc?.(yol) ?? 1)
    s.x += (pointer.x * ac - s.x) * k
    s.y += (pointer.y * ac - s.y) * k
    hPoz.set(yol.x + s.x * paralaks.x, yol.y + s.y * paralaks.y, yol.z)
    hBak.set(yol.tx, yol.ty, yol.tz)
    if (s.ilk || !yumusatma || s.p.distanceToSquared(hPoz) > 400) {
      s.ilk = false
      s.p.copy(hPoz)
      s.t.copy(hBak)
    } else {
      const a = 1 - Math.exp(-Math.min(dt, 0.05) * yumusatma)
      s.p.lerp(hPoz, a)
      s.t.lerp(hBak, a)
    }
    camera.position.copy(s.p)
    camera.lookAt(s.t)
  })
  return null
}

// Ekran kartına göre başlangıç çözünürlüğü: tümleşik kartta ~1,8 MP, güçlü kartta ~3,2 MP.
// Projeler ayar.sahne içinde maxDpr / minDpr / piksel ile netliği yükseltebilir.
function ilkDpr(gl, sahne = {}) {
  const g = gl.getContext(), e = g.getExtension('WEBGL_debug_renderer_info')
  const zayif = /intel|mali|adreno|powervr|swiftshader|basic/i.test(e ? g.getParameter(e.UNMASKED_RENDERER_WEBGL) : 'intel')
  const tavan = sahne.maxDpr ?? 2
  const taban = sahne.minDpr ?? 0.7
  const piksel = sahne.piksel ?? (zayif ? 1.8e6 : 3.2e6)
  return Math.max(taban, Math.min(devicePixelRatio, tavan, Math.sqrt(piksel / (innerWidth * innerHeight))))
}

// Kare hızı düşük kalırsa çözünürlüğü kademeli indirir. Tek bir takılma yetmez, iki ölçüm üst üste kötü olmalı.
function Kalite({ dpr, setDpr, sahne }) {
  const gl = useThree((s) => s.gl)
  const s = useRef({ t: 0, n: 0, kotu: 0, basla: 0 }).current
  useEffect(() => { setDpr(ilkDpr(gl, sahne)) }, [gl, setDpr, sahne])
  useFrame((_, dt) => {
    if (dt > 0.2 || (s.basla += dt) < 2.5) return
    s.t += dt
    if (++s.n < 40) return
    s.kotu = s.t / s.n > 1 / 50 ? s.kotu + 1 : 0
    s.t = s.n = 0
    const alt = sahne.minDpr ?? 0.62
    if (s.kotu > 1 && dpr > alt + 0.02) { s.kotu = 0; setDpr(Math.max(alt, dpr * 0.88)) }
  })
  return null
}

// Yolculuktan sonraki bölümler ekranı kaplayınca çizimi durdurur
function Dongu() {
  const setFrameloop = useThree((s) => s.setFrameloop)
  useEffect(() => { dongu.ayarla = (acik) => setFrameloop(acik ? 'always' : 'never') }, [setFrameloop])
  return null
}

function Hazir({ bildir }) {
  useEffect(() => { bildir() }, [bildir])
  return null
}

// Cihazda WebGL2/WebGL desteği var mı hızlıca kontrol eder (eski/kısıtlı cihazda siyah ekran yerine yedek kapak gösterilir)
function webglVarMi() {
  try {
    const c = document.createElement('canvas')
    const g = c.getContext('webgl2') || c.getContext('webgl')
    if (!g) return false
    g.getExtension('WEBGL_lose_context')?.loseContext()
    return true
  } catch {
    return false
  }
}

function YedekSahne({ gorsel, kayip, onHazir }) {
  useEffect(() => { onHazir?.() }, [onHazir])
  return (
    <div className="sahne-yedek" role="region" aria-label="Showroom görseli">
      {gorsel && <img src={gorsel} alt="" decoding="async" />}
      {kayip && (
        <button type="button" className="sahne-yedek-dugme" onClick={() => window.location.reload()}>
          3D sahneyi yeniden başlat
        </button>
      )}
    </div>
  )
}

// 3D tuvali kurar. İçine projenin <Dunya /> bileşenini koyar: ışıklar, modeller, projeye özel efektler.
export default function Sahne({ proje, dur, onHazir }) {
  const { ayar } = proje
  const sahne = ayar.sahne ?? {}
  const [dar] = useState(() => innerWidth < 768)
  const [dpr, setDpr] = useState(() => Math.min(devicePixelRatio, sahne.minDpr ?? 1))
  const [webglDurum, setWebglDurum] = useState(() => (webglVarMi() ? 'acik' : 'yok'))
  // İnce ayarlar (ışık, pus, parlama...) projenin Panel'inden canlı değiştirilebilir
  const [ince, setInce] = useState(ayar.inceAyar ?? {})
  const [Dunya] = useState(() => lazy(proje.Dunya))
  const [Panel] = useState(() => (import.meta.env.DEV && adres.has('ayar') && proje.Panel ? lazy(proje.Panel) : null))
  const serbest = !!DurakKaydedici
  const kayit = useRef()
  const tuvalTemiz = useRef(null)

  useEffect(() => () => { tuvalTemiz.current?.() }, [])

  if (webglDurum !== 'acik') {
    return <YedekSahne gorsel={sahne.yedekGorsel} kayip={webglDurum === 'kayip'} onHazir={onHazir} />
  }

  return (
    <>
      <Canvas
        flat linear shadows={sahne.golge ?? 'percentage'} dpr={dpr}
        camera={{ fov: sahne.fov ?? 38, near: sahne.near ?? 0.3, far: sahne.far ?? 400 }}
        gl={{ antialias: false, stencil: false, depth: false, powerPreference: 'high-performance' }}
        onCreated={(d) => {
          if (import.meta.env.DEV) window.__sahne = d
          const el = d.gl.domElement
          const kayboldu = (e) => { e.preventDefault(); setWebglDurum('kayip') }
          const dondu = () => { setWebglDurum('acik') }
          el.addEventListener('webglcontextlost', kayboldu)
          el.addEventListener('webglcontextrestored', dondu)
          tuvalTemiz.current = () => {
            el.removeEventListener('webglcontextlost', kayboldu)
            el.removeEventListener('webglcontextrestored', dondu)
          }
        }}
      >
        <Suspense fallback={null}>
          <Dunya dar={dar} dur={dur} ince={ince} />
          {!serbest && <Kamera dar={dar} dur={dur} paralaks={{ x: 0.45, y: 0.18, ...ayar.kamera.paralaks }} yumusatma={sahne.yumusatma ?? 0} />}
          {serbest && <SerbestKamera kayit={kayit} />}
          {/* Görünmeyen bölümleri de ekran kartına baştan yükler */}
          <Preload all />
          <Hazir bildir={onHazir} />
        </Suspense>
        <Efektler parlama={ince.parlama ?? 0.7} kose={ince.koseGolge ?? 0.45} keskinlik={ince.keskinlik ?? 0} kontrast={ince.kontrast ?? 0} pozlama={ince.pozlama ?? 1} />
        <Dongu />
        <Kalite dpr={dpr} setDpr={setDpr} sahne={sahne} />
      </Canvas>
      {Panel && <Suspense fallback={null}><Panel degis={setInce} /></Suspense>}
      {serbest && <Suspense fallback={null}><DurakKaydedici kayit={kayit} /></Suspense>}
    </>
  )
}
