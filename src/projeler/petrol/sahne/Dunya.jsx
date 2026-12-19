import { useRef } from 'react'
import * as THREE from 'three'
import { useFrame, useThree } from '@react-three/fiber'
import { Environment, Sparkles } from '@react-three/drei'
import AtKafasi from './AtKafasi.jsx'
import { Manzara, Otlar, Taslar, Zemin } from './Arazi.jsx'
import Dolum from './Dolum.jsx'
import Fiskirma from './Fiskirma.jsx'
import Rafineri from './Rafineri.jsx'
import { Kesit } from './Yeralti.jsx'
import { DOLUM, RAFINERI, uKesik, yol } from './kamera.js'

// Raman Petrol'ün 3D dünyası. Tuval, kamera, kalite ve efektler çekirdekte (src/cekirdek/Sahne.jsx);
// burada yalnızca bu projeye ait ışıklar, modeller ve kaydırmaya bağlı sahne davranışı var.

const R = THREE.MathUtils.degToRad
// Açılış karesinin baktığı yön: manzara ve güneş buna göre yerleşir
const BAKIS = 27

const PUS_ALT = new THREE.Color('#0c0704')

// Pusu ve gün ışığını kaydırma konumuna göre günceller (kamerayı çekirdek yerleştirir)
function Yonetmen({ ayar, ust, kuyu, raf, tesis, alt, gunes, dolgu, fener }) {
  const dik = useThree((s) => s.size.width < s.size.height)
  const s = useRef({ pus: new THREE.Color(), yer: null, bekle: 0, kare: 0 }).current
  useFrame(({ scene, gl }) => {
    const d = yol.derin
    uKesik.value = yol.kesik
    scene.fog.color.copy(s.pus.set(ayar.pus)).lerp(PUS_ALT, Math.min(1, d * 1.6))
    scene.fog.near = THREE.MathUtils.lerp(ayar.pusBas + (dik ? 22 : 0) + yol.raf * 14, dik ? 10 : 7, d)
    scene.fog.far = THREE.MathUtils.lerp(ayar.pusSon + (dik ? 25 : 0) + yol.raf * 95, dik ? 27 : 21, d)
    scene.environmentIntensity = THREE.MathUtils.lerp(ayar.ortam, 0.38, d)
    dolgu.current.intensity = THREE.MathUtils.lerp(ayar.dolgu, 0.12, d)
    // Tek gezici lamba: yer altında kameraya eşlik eder, dolumda çatının altını aydınlatır.
    // Işık sayısı sabit kalınca gölgelendiriciler yeniden derlenmez ve kaydırma takılmaz.
    if (yol.dolum > 0) fener.current.position.set(DOLUM[0] - 9.2, 4, DOLUM[2] + 6.4)
    else fener.current.position.set(yol.tx + (dik ? 1.2 : 2.6), yol.ty + 1.4, 5.2)
    fener.current.intensity = 46 * d + 16 * yol.dolum

    // Görünmeyen yarıyı çizmemek kare süresini yarıya indirir
    const yuzey = yol.ty > -9
    ust.current.visible = yuzey
    alt.current.visible = yol.kesik > 0.001
    kuyu.current.visible = yol.x < 44
    raf.current.visible = yuzey && yol.x > 3
    tesis.current.visible = yol.dolum > 0.001

    // Tek gölge haritası var: yolculuk ilerleyince kuyudan rafineriye taşınır.
    // Rafineride hareketli gölge yok, harita birkaç kare çizilip dondurulur.
    const yer = yol.x > 24 || yol.dolum > 0 ? 'raf' : 'kuyu'
    if (s.yer !== yer) {
      s.yer = yer
      s.bekle = 4
      const l = gunes.current, [mx, mz, u] = yer === 'raf' ? [RAFINERI[0] - 16, RAFINERI[2] - 4, 75] : [4, 0, 40]
      l.target.position.set(mx, 0, mz)
      l.position.set(mx, 0, mz).addScaledVector(l.userData.yon, u)
      l.target.updateMatrixWorld()
      Object.assign(l.shadow.camera, yer === 'raf' ? { left: -56, right: 56, top: 32, bottom: -18, far: 160 } : { left: -18, right: 18, top: 13, bottom: -9, far: 90 })
      l.shadow.camera.updateProjectionMatrix()
    }
    // Gölgeler her karede değil, iki ya da üç karede bir yenilenir; gözle fark edilmez, yükü yarılar
    gl.shadowMap.autoUpdate = false
    s.kare++
    const sira = yer === 'kuyu' ? s.kare % 2 === 0 : yol.dolum > 0.001 && s.kare % 3 === 0
    if (yuzey && (s.bekle-- > 0 || sira)) gl.shadowMap.needsUpdate = true
  })
  return null
}

function Gunes({ ayar, dar, gunes, dolgu }) {
  const az = R(BAKIS + ayar.gunesSapma), el = R(ayar.gunesYukseklik)
  const yon = [Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el)]
  return (
    <>
      <directionalLight
        ref={gunes} position={[4 + yon[0] * 40, yon[1] * 40, yon[2] * 40]} target-position={[4, 0, 0]} userData={{ yon: new THREE.Vector3(...yon) }}
        intensity={ayar.gunesGuc} color="#ffb765" castShadow
        shadow-mapSize={dar ? [1024, 1024] : [2048, 2048]} shadow-bias={-0.0005} shadow-normalBias={0.03}
      >
        <orthographicCamera attach="shadow-camera" args={[-18, 18, 13, -9, 1, 90]} />
      </directionalLight>
      {/* Karşıdan gelen yumuşak dolgu: ters ışıkta makinenin boyası kaybolmasın */}
      <directionalLight ref={dolgu} position={[-9, 8, 14]} intensity={ayar.dolgu} color="#ffd9ae" />
    </>
  )
}

export default function Dunya({ dar, dur, ince: ayar }) {
  const ust = useRef(), kuyu = useRef(), raf = useRef(), tesis = useRef(), alt = useRef(), gunes = useRef(), dolgu = useRef(), fener = useRef()
  return (
    <>
      <fog attach="fog" args={[ayar.pus, ayar.pusBas, ayar.pusSon]} />
      <Environment files="/sahne/isik.hdr" environmentIntensity={ayar.ortam} environmentRotation={[0, R(132 - BAKIS - ayar.gunesSapma), 0]} />
      <Gunes ayar={ayar} dar={dar} gunes={gunes} dolgu={dolgu} />
      <pointLight ref={fener} color="#ffe9cf" intensity={0} decay={1.7} distance={30} />
      <group ref={ust}>
        <Manzara aci={BAKIS + ayar.gunesSapma + 4.5} guc={ayar.manzara} />
        <Zemin />
        <group ref={kuyu}>
          <Taslar adet={dar ? 50 : 110} />
          <Otlar adet={dar ? 450 : 1150} dur={dur} />
          {!dur && <Sparkles count={dar ? 25 : 70} position={[2, 2, 4]} scale={[18, 4, 10]} size={1.6} speed={0.25} opacity={0.5} color="#ffdf9e" />}
        </group>
      </group>
      <AtKafasi dur={dur ? 0.5 : undefined} />
      <group ref={raf}>
        <Rafineri dur={dur} />
        <Taslar adet={dar ? 30 : 70} uzakta />
        <Otlar adet={dar ? 350 : 800} dur={dur} uzakta />
      </group>
      <group ref={tesis}><Dolum dur={dur} /></group>
      <group ref={alt}>
        <Kesit sik={dar ? 0.6 : 1} dur={dur} />
        <Fiskirma dur={dur} />
      </group>
      <Yonetmen ayar={ayar} ust={ust} kuyu={kuyu} raf={raf} tesis={tesis} alt={alt} gunes={gunes} dolgu={dolgu} fener={fener} />
    </>
  )
}
