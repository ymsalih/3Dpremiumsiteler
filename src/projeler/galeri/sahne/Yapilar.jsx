import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useFrame, useThree } from '@react-three/fiber'
import { MeshReflectorMaterial, Text } from '@react-three/drei'
import { useModel } from './yukleyici.js'
import { BINA, GARAJ, KAPI, LIFT, PLATFORM } from './olcu.js'
import { CIKIS_ACI, VITRIN_ACI, canli, yol } from './kamera.js'
import { GOLGESIZ, birlestir, useMalzemeler } from './malzemeler.js'

// Bir model grubunu malzemeleriyle çizer. degis: { cam: 'cephe' } gibi malzeme eşlemesi, atla: çizilmeyecek malzemeler
function Parcalar({ liste, golge, degis = {}, atla, statik = false }) {
  const m = useMalzemeler()
  return liste.filter(([ad]) => !atla?.has(ad)).map(([ad, geo]) => (
    <mesh
      key={ad}
      geometry={geo}
      material={m[degis[ad] ?? ad]}
      castShadow={golge && !GOLGESIZ.has(ad)}
      receiveShadow={golge && !GOLGESIZ.has(ad)}
      matrixAutoUpdate={!statik}
    />
  ))
}

// --- Tabelalar: gerçek yazı tipi dosyasıyla (public/yazi/tabela.ttf, Big Shoulders, Türkçe harfli) ---
const TABELA = '/yazi/tabela.ttf'
const BEYAZ = new THREE.Color(0.95, 0.93, 0.89)
const KIRMIZI = new THREE.Color(0.92, 0.12, 0.08)
const yazi = (metin, boy, konum, renk = BEYAZ, ek = {}) => (
  <Text key={metin + konum} font={TABELA} fontSize={boy} position={konum} color={renk} anchorX="center" anchorY="middle" letterSpacing={0.03} {...ek}>{metin}</Text>
)

function Tabelalar() {
  return (
    <>
      {/* Ön cephe bandı */}
      {yazi('YEKAR AUTO', 1.45, [-2.2, 6.55, 0.42])}
      {yazi('BATMAN', 0.55, [10.3, 6.5, 0.42], KIRMIZI)}
      {yazi('Y', 1.25, [-11.3, 6.55, 0.54])}
      {/* Yol kenarındaki totem */}
      {yazi('Y', 1.2, [-16.5, 5.5, 6.55])}
      {yazi('YEKAR', 0.44, [-16.5, 4.25, 6.54])}
      {yazi('AUTO', 0.44, [-16.5, 3.75, 6.54])}
      {/* İçeride arka duvar ve ekspertiz köşesi */}
      {yazi('YEKAR AUTO', 1.05, [-4, 4.4, -BINA.derin + 0.1], new THREE.Color(0.95, 0.94, 0.9))}
      {yazi('EKSPERTİZ', 0.62, [LIFT.x, 4.45, -BINA.derin + 0.1])}
      {yazi('Bağımsız rapor, her araçta', 0.24, [LIFT.x, 3.95, -BINA.derin + 0.1], KIRMIZI, { font: '/yazi/kart.ttf', letterSpacing: 0 })}
    </>
  )
}

// Pişmiş ışık: Blender/Cycles ile dokuya yazıldı. Duvarlarda dıştan fazla parlamaması için dengeli (0.58x),
// zeminde koyu ayna kontrastıyla (0.62x) uygulanır.
const PISMIS = Math.PI * 2
const PISMIS_DUVAR = PISMIS * 0.58

// --- Zemin: koyu ama cilalı. Masaüstünde bulanık gerçek yansıma (tümleşik GPU'da 256px, haricide 512px);
// araç dışarıdaki caddeye çıkınca (iç yansıma görünmezken) yansıtıcı geçiş kapatılıp GPU yükü yarıya indirilir. ---
function Zemin({ dar, zayif, geo, harita }) {
  const yatik = useMemo(() => geo?.clone().rotateX(Math.PI / 2), [geo])
  const yansimaRef = useRef()
  const yedekRef = useRef()
  const ortak = { color: '#222429', lightMap: harita ?? null, lightMapIntensity: PISMIS * 0.62, envMapIntensity: 0.14 }
  useFrame(() => {
    if (dar || !yansimaRef.current || !yedekRef.current) return
    const disarida = (yol.cikis ?? 0) > 0.18
    if (yansimaRef.current.visible === disarida) {
      yansimaRef.current.visible = !disarida
      yedekRef.current.visible = disarida
    }
  })
  if (dar) {
    return (
      <mesh geometry={yatik} rotation-x={-Math.PI / 2} position-y={0.001} onUpdate={(m) => { m.updateMatrix(); m.matrixAutoUpdate = false }}>
        {!yatik && <planeGeometry args={[BINA.en, BINA.derin]} />}
        <meshStandardMaterial {...ortak} metalness={0.1} roughness={0.28} envMapIntensity={0.26} />
      </mesh>
    )
  }
  return (
    <>
      <mesh ref={yansimaRef} geometry={yatik} rotation-x={-Math.PI / 2} position-y={0.001}>
        {!yatik && <planeGeometry args={[BINA.en, BINA.derin]} />}
        <MeshReflectorMaterial
          {...ortak} metalness={0.12} roughness={0.28} resolution={zayif ? 256 : 512} blur={zayif ? [96, 32] : [140, 45]} mixBlur={1}
          mixStrength={1.4} mixContrast={1.22} depthScale={0} mirror={0} reflectorOffset={0.002}
        />
      </mesh>
      {/* Dış cadde finalinde yansıtıcı kapatıldığında boşluk kalmaması için hafif mat zemin */}
      <mesh ref={yedekRef} visible={false} geometry={yatik} rotation-x={-Math.PI / 2} position-y={0.001}>
        {!yatik && <planeGeometry args={[BINA.en, BINA.derin]} />}
        <meshStandardMaterial {...ortak} metalness={0.1} roughness={0.34} envMapIntensity={0.24} />
      </mesh>
    </>
  )
}

// Sıkıştırılmış (KHR_mesh_quantization) ağı düz Float32'ye açar ve dünya konumuna taşır.
// Konumlar 16 bit normalize tamsayı gelir (-1..1); ölçek düğüm matrisindedir. Matris doğrudan
// bu özniteliğe uygulanırsa sonuç yine -1..1'e kırpılır ve ağ 2 metrelik bir kutuya çöker.
function dunyaya(geo, matris) {
  const g = new THREE.BufferGeometry()
  for (const [ad, a] of Object.entries(geo.attributes)) {
    const d = new Float32Array(a.count * a.itemSize)
    for (let i = 0; i < a.count; i++) for (let k = 0; k < a.itemSize; k++) d[i * a.itemSize + k] = a.getComponent(i, k)
    g.setAttribute(ad, new THREE.BufferAttribute(d, a.itemSize))
  }
  if (geo.index) g.setIndex(geo.index.clone())
  return g.applyMatrix4(matris)
}

// Binayı ayırır: pişmiş parçalar (pisir_bina, pisir_zemin) ve canlı çizilen geri kalan
function useBina(scene, m, aniso) {
  return useMemo(() => {
    const k = scene.clone(true)
    k.updateMatrixWorld(true)
    const pismis = [], cikar = []
    let zemin = null
    k.traverse((o) => {
      const ad = [o.name, o.parent?.name].find((n) => n?.startsWith('pisir'))
      if (!o.isMesh || !ad) return
      cikar.push(o)
      const geo = dunyaya(o.geometry, o.matrixWorld)
      const harita = o.material.map
      if (harita && harita.anisotropy < aniso) { harita.anisotropy = aniso; harita.needsUpdate = true }
      if (ad.startsWith('pisir_zemin')) { zemin = { geo, harita }; return }
      const renk = m[o.material.name.replace(/\.\d+$/, '')]?.color ?? new THREE.Color('#888888')
      pismis.push([geo, new THREE.MeshBasicMaterial({ color: renk, lightMap: harita, lightMapIntensity: PISMIS_DUVAR })])
    })
    cikar.forEach((o) => o.removeFromParent())
    return { g: birlestir(k, 2), pismis, zemin }
  }, [scene, m, aniso])
}

// --- Bina: cam cephe, sürgülü kapı, tabela, garaj kapısı ---
export function Bina({ golge, dar, zayif }) {
  const { scene } = useModel('/models/bina.glb')
  const gl = useThree((s) => s.gl)
  const m = useMalzemeler()
  const aniso = Math.min(8, gl.capabilities.getMaxAnisotropy())
  const { g, pismis, zemin } = useBina(scene, m, aniso)
  const sol = useRef(), sag = useRef(), garaj = useRef()
  useFrame(() => {
    const k = KAPI.kanat
    const x = k / 2 + yol.kapi * (k - 0.06)
    sol.current.position.x = -x
    sag.current.position.x = x
    garaj.current.position.y = yol.garaj * (GARAJ.boy - 0.25)
    garaj.current.visible = yol.garaj < 0.999
  })
  return (
    <>
      {pismis.map(([geo, malz], i) => <mesh key={i} geometry={geo} material={malz} matrixAutoUpdate={false} />)}
      <Parcalar liste={g.sabit} golge={golge} degis={{ cam: 'cephe' }} atla={ZEMINSIZ} statik />
      <Zemin dar={dar} zayif={zayif} geo={zemin?.geo} harita={zemin?.harita} />
      <Parcalar liste={g.tabela} golge={false} statik />
      <Tabelalar />
      {/* Kanatlar sabit camın önündeki rayda iki yana kayar */}
      <group ref={sol} position={[-KAPI.kanat / 2, 0, 0.2]}><Parcalar liste={g.kanat} golge={false} degis={{ cam: 'cephe' }} /></group>
      <group ref={sag} position={[KAPI.kanat / 2, 0, 0.2]} scale={[-1, 1, 1]}><Parcalar liste={g.kanat} golge={false} degis={{ cam: 'cephe' }} /></group>
      <group ref={garaj} position={[GARAJ.x - 0.3, 0, GARAJ.z]}><Parcalar liste={g.garaj} golge={golge} /></group>
    </>
  )
}
const ZEMINSIZ = new Set(['zemin'])
useModel.preload('/models/bina.glb')

const PIST_TOPLAM_ACI = CIKIS_ACI - Math.PI * 2 - VITRIN_ACI

// --- Döner platform (pahlı çelik rampa halkası + Ferrari ile birebir senkronize dönüş) ---
export function Platform({ golge }) {
  const { scene } = useModel('/models/platform.glb')
  const g = useMemo(() => birlestir(scene, 2), [scene])
  const rampaMalz = useMemo(() => new THREE.MeshStandardMaterial({ color: '#1b1d22', metalness: 0.55, roughness: 0.34, envMapIntensity: 0.4 }), [])
  const don = useRef()
  useFrame(() => {
    don.current.rotation.y = PIST_TOPLAM_ACI * (canli.gecis > 0.001 ? 1 : canli.vitrinDon)
  })
  return (
    <group position={[PLATFORM.x, 0, PLATFORM.z]}>
      <Parcalar liste={g.sabit} golge={golge} />
      {/* Araçların piste gerçekçi tırmanması için alçak pahlı giriş rampa eteği */}
      <mesh position-y={0.1} material={rampaMalz} receiveShadow>
        <cylinderGeometry args={[PLATFORM.r + 0.14, PLATFORM.r + 0.85, 0.2, 64, 1, true]} />
      </mesh>
      <group ref={don}><Parcalar liste={g.don} golge={golge} /></group>
    </group>
  )
}
useModel.preload('/models/platform.glb')

// --- Ekspertiz lifti (finalde Ferrari bu lifte gelir, kalkar ve garajdan çıkar) ---
export function Ekspertiz({ golge }) {
  const { scene } = useModel('/models/lift.glb')
  const g = useMemo(() => birlestir(scene, 2), [scene])
  const kol = useRef()
  useFrame(() => {
    kol.current.position.y = (yol.lift ?? 0) * LIFT.kalkis
  })
  return (
    <group position={[LIFT.x, 0, LIFT.z]}>
      <Parcalar liste={g.sabit} golge={golge} />
      <group ref={kol}><Parcalar liste={g.kol} golge={golge} /></group>
    </group>
  )
}
useModel.preload('/models/lift.glb')
