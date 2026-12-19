import { useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { Environment } from '@react-three/drei'
import { Filo } from './Araclar.jsx'
import Cevre from './Cevre.jsx'
import Mobilya from './Mobilya.jsx'
import { Bina, Ekspertiz, Platform } from './Yapilar.jsx'
import { PLATFORM } from './olcu.js'
import { canli, yol } from './kamera.js'

// Yekar Auto'nun 3D dünyası. Tuval, kamera, kalite ve efektler çekirdekte (src/cekirdek/Sahne.jsx);
// burada bu projeye ait ışıklar, modeller, iç mekân mobilyaları ve kaydırmaya bağlı hareketler var.
//
// Işık sayısı hiç değişmez (değişirse gölgelendiriciler yeniden derlenir ve kaydırma takılır):
//   hemisphere + tavan (tek gölgeli ışık) + platform spotu + ofis sıcak lambası + gezici lamba (lift / çıkan Ferrari)

// Görüş açısı: yatayda 38, dik ekranda 50 derece.
function Gorus() {
  const dik = useThree((s) => s.size.width < s.size.height)
  useFrame(({ camera }) => {
    const fov = dik ? 50 : 38
    if (Math.abs(camera.fov - fov) > 0.01) { camera.fov = fov; camera.updateProjectionMatrix() }
  })
  return null
}

// Ferrari'nin piste gelişi, pistteki dönüşü ve ekspertiz liftine sürüşü gerçekçi sürüş hızıyla yumuşatılır.
function PistTakip() {
  useFrame((_, dt) => {
    const hGelis = yol.gelis ?? 0, hDon = yol.vitrinDon ?? 0, hGecis = yol.gecis ?? 0
    const d = Math.min(dt, 0.05)
    if (canli.ilk || Math.abs(hGecis - canli.gecis) > 0.95 || Math.abs(hGelis - canli.gelis) > 0.95) {
      canli.ilk = false
      canli.gelis = hGelis
      canli.vitrinDon = hDon
      canli.gecis = hGecis
      return
    }
    const gFark = hGelis - canli.gelis
    canli.gelis += Math.sign(gFark) * Math.min(Math.abs(gFark), 0.58 * d)
    if (Math.abs(hGelis - canli.gelis) < 0.002) canli.gelis = hGelis
    canli.vitrinDon += (hDon - canli.vitrinDon) * (1 - Math.exp(-d * 11))
    const fark = hGecis - canli.gecis
    canli.gecis += Math.sign(fark) * Math.min(Math.abs(fark), 0.45 * d)
    if (Math.abs(hGecis - canli.gecis) < 0.002) canli.gecis = hGecis
  })
  return null
}

function useZayifGpu() {
  const gl = useThree((s) => s.gl)
  return useMemo(() => {
    const g = gl.getContext(), e = g.getExtension('WEBGL_debug_renderer_info')
    return /intel|mali|adreno|powervr|swiftshader|basic/i.test(e ? g.getParameter(e.UNMASKED_RENDERER_WEBGL) : 'intel')
  }, [gl])
}

// Gölge haritası her karede değil, yalnızca hareketli bir şey değiştiğinde yenilenir:
// kapı, platform dönüşü, pist→lift geçişi, lift, garaj, çıkan Ferrari.
function GolgeYonetimi({ golge }) {
  const s = useRef({ iz: '', bekle: 2 }).current
  useFrame(({ gl }) => {
    gl.shadowMap.autoUpdate = false
    if (!golge) return
    const iz = [yol.kapi, canli.gelis, canli.vitrinDon, canli.gecis, yol.lift, yol.garaj, yol.cikis].map((v) => (v ?? 0).toFixed(2)).join()
    if (iz !== s.iz) { s.iz = iz; s.bekle = 1 }
    if (s.bekle-- > 0) gl.shadowMap.needsUpdate = true
  })
  return null
}

function Isiklar({ golge, zayif }) {
  const spot = useRef()
  // Ferrari piste gelince sahne spotu güçlenir, ekspertize geçince yumuşakça kısılır
  useFrame(() => {
    if (!spot.current) return
    spot.current.intensity = 22 + canli.gelis * 16 - canli.gecis * 24
  })
  return (
    <>
      {/* Düşük dolgu ışığı: gölgeler grileşmesin, derin ve yüksek kontrastlı kalsın */}
      <hemisphereLight args={['#a8b7ce', '#120f0c', 0.12]} />
      {/* Tavan ana ışığı: tümleşik GPU'da 1024, harici GPU'da 2048 gölge haritası */}
      <directionalLight
        position={[7, 21, -5]} target-position={[0, 0, -15]} intensity={0.78} color="#fff1dc" castShadow={golge}
        shadow-mapSize={zayif ? [1024, 1024] : [2048, 2048]} shadow-bias={-0.0004} shadow-normalBias={0.04}
      >
        <orthographicCamera attach="shadow-camera" args={[-22, 22, 18, -18, 1, 46]} />
      </directionalLight>
      {/* Döner pistin üstündeki odaklanmış sahne spotu */}
      <spotLight ref={spot} position={[PLATFORM.x, 6.8, PLATFORM.z]} target-position={[PLATFORM.x, 0, PLATFORM.z]} angle={0.5} penumbra={0.85} intensity={38} decay={1.6} distance={14} color="#fff5e6" />
      {/* Satış ofisi ve müşteri bekleme köşesi için sıcak ortam ışığı */}
      <pointLight position={[12.6, 2.9, -8.8]} intensity={6.5} distance={11} decay={1.5} color="#ffe0b5" />
    </>
  )
}

// Yansımalar ve ortam ışığı: gerçekçi stüdyo yansımaları verirken gölge derinliğini korur.
function Yansima() {
  return <Environment files="/sahne/studyo.hdr" environmentIntensity={0.48} />
}

export default function Dunya({ dar, dur }) {
  const golge = !dar
  const zayif = useZayifGpu()
  const gezici = useRef()
  return (
    <>
      <PistTakip />
      <Gorus />
      <Cevre dar={dar} />
      <Yansima />
      <Isiklar golge={golge} zayif={zayif} />
      <pointLight ref={gezici} intensity={8} distance={16} decay={1.4} color="#fff0dc" />
      <Bina golge={golge} dar={dar} zayif={zayif} />
      <Mobilya golge={golge} />
      <Platform golge={golge} />
      <Ekspertiz golge={golge} />
      <Filo golge={golge} isik={gezici} dur={dur} />
      <GolgeYonetimi golge={golge} />
    </>
  )
}
