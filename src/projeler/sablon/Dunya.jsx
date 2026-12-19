import { useLayoutEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import { yol } from '@cekirdek/yol.js'

// Projenin 3D dünyası. Tuval, kamera hareketi, kalite ve efektler çekirdekte; burada yalnızca
// bu projeye ait ışıklar ve modeller var. Kaydırmaya bağlı her şey yol nesnesinden okunur:
//   yol.kat  (0 → 1)  binanın ne kadarı yükseldi      → ayar.js'teki duraklarda tanımlı
//   yol.gece (0 → 1)  gündüzden geceye geçiş
//
// Bu şablon hiç dosya kullanmaz, her şey kutulardan. Gerçek projede Blender modeli şöyle eklenir:
//   import { useGLTF } from '@react-three/drei'
//   const { scene } = useGLTF('/models/bina.glb')   // dosya: public/models/bina.glb
//   return <primitive object={scene} />

const KAT = 12, KAT_BOY = 1.5, EN = 8, DERIN = 6
const PENCERE_X = 6, PENCERE_Z = 4

const GUNDUZ = { gok: new THREE.Color('#a9c3d6'), ufuk: new THREE.Color('#e9d7bd') }
const GECE = { gok: new THREE.Color('#0d1726'), ufuk: new THREE.Color('#1d2a3d') }
const yumusak = (a, b, x) => THREE.MathUtils.smoothstep(x, a, b)

// Binanın bir katı: döşeme, cam gövde ve köşe kolonları
function Kat({ i, malzeme }) {
  const ref = useRef()
  useFrame(() => {
    // Her kat sırası gelince aşağıdan büyüyerek yerine oturur
    const p = THREE.MathUtils.clamp(yol.kat * KAT - i, 0, 1)
    ref.current.visible = p > 0.001
    ref.current.scale.y = p
  })
  return (
    <group ref={ref} position={[0, i * KAT_BOY, 0]}>
      <mesh material={malzeme.beton} position={[0, 0.1, 0]} castShadow receiveShadow>
        <boxGeometry args={[EN + 0.4, 0.2, DERIN + 0.4]} />
      </mesh>
      <mesh material={malzeme.cam} position={[0, KAT_BOY / 2 + 0.1, 0]} castShadow receiveShadow>
        <boxGeometry args={[EN - 0.2, KAT_BOY - 0.2, DERIN - 0.2]} />
      </mesh>
      {[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([x, z]) => (
        <mesh key={`${x}${z}`} material={malzeme.beton} position={[x * (EN / 2 - 0.1), KAT_BOY / 2, z * (DERIN / 2 - 0.1)]} castShadow>
          <boxGeometry args={[0.3, KAT_BOY, 0.3]} />
        </mesh>
      ))}
    </group>
  )
}

// Bütün pencereler tek bir InstancedMesh: yüzlerce pencere = tek çizim çağrısı
function Pencereler({ malzeme }) {
  const ref = useRef()
  const liste = useMemo(() => {
    const l = []
    for (let k = 0; k < KAT; k++) {
      const y = k * KAT_BOY + KAT_BOY / 2 + 0.1
      for (let i = 0; i < PENCERE_X; i++) {
        const x = (i - (PENCERE_X - 1) / 2) * (EN / PENCERE_X)
        l.push({ k, p: [x, y, DERIN / 2 - 0.08], r: 0 }, { k, p: [x, y, -DERIN / 2 + 0.08], r: Math.PI })
      }
      for (let i = 0; i < PENCERE_Z; i++) {
        const z = (i - (PENCERE_Z - 1) / 2) * (DERIN / PENCERE_Z)
        l.push({ k, p: [EN / 2 - 0.08, y, z], r: Math.PI / 2 }, { k, p: [-EN / 2 + 0.08, y, z], r: -Math.PI / 2 })
      }
    }
    // Her pencerenin yanma sırası rastgele, akşam tek tek aydınlansınlar
    return l.map((w, n) => ({ ...w, esik: 0.15 + ((n * 0.6180339) % 1) * 0.8 }))
  }, [])
  const o = useMemo(() => new THREE.Object3D(), [])
  const renk = useMemo(() => ({ sonuk: new THREE.Color('#2a3440'), sicak: new THREE.Color('#ffc46b').multiplyScalar(1.4), r: new THREE.Color() }), [])
  useLayoutEffect(() => {
    liste.forEach((w, n) => {
      o.position.set(...w.p)
      o.rotation.set(0, w.r, 0)
      o.updateMatrix()
      ref.current.setMatrixAt(n, o.matrix)
      ref.current.setColorAt(n, renk.sonuk)
    })
    ref.current.instanceMatrix.needsUpdate = true
  }, [liste, o, renk])
  useFrame(() => {
    const m = ref.current
    liste.forEach((w, n) => {
      // Kat henüz yükselmediyse pencere görünmez (ölçek 0)
      const p = THREE.MathUtils.clamp(yol.kat * KAT - w.k, 0, 1)
      o.position.set(w.p[0], w.k * KAT_BOY + (w.p[1] - w.k * KAT_BOY) * p, w.p[2])
      o.rotation.set(0, w.r, 0)
      o.scale.set(1, p, 1)
      o.updateMatrix()
      m.setMatrixAt(n, o.matrix)
      m.setColorAt(n, renk.r.copy(renk.sonuk).lerp(renk.sicak, yumusak(w.esik, w.esik + 0.08, yol.gece)))
    })
    m.instanceMatrix.needsUpdate = true
    m.instanceColor.needsUpdate = true
  })
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, liste.length]} material={malzeme.pencere}>
      <planeGeometry args={[EN / PENCERE_X - 0.35, KAT_BOY - 0.55]} />
    </instancedMesh>
  )
}

// Vinç: kendi kendine yavaşça döner (hareket kapalıysa durur)
function Vinc({ dur, malzeme }) {
  const kol = useRef()
  useFrame((_, dt) => { if (!dur) kol.current.rotation.y += dt * 0.12 })
  const boy = KAT * KAT_BOY + 5
  return (
    <group position={[-EN / 2 - 3, 0, -DERIN / 2 - 2]}>
      <mesh material={malzeme.sari} position={[0, boy / 2, 0]} castShadow><boxGeometry args={[0.6, boy, 0.6]} /></mesh>
      <group ref={kol} position={[0, boy, 0]} rotation={[0, 2.2, 0]}>
        <mesh material={malzeme.sari} position={[4, 0.3, 0]} castShadow><boxGeometry args={[13, 0.5, 0.5]} /></mesh>
        <mesh material={malzeme.beton} position={[-3, 0, 0]} castShadow><boxGeometry args={[1.6, 1, 1]} /></mesh>
        <mesh material={malzeme.koyu} position={[9, -2.5, 0]}><boxGeometry args={[0.04, 5, 0.04]} /></mesh>
      </group>
    </group>
  )
}

// Çevredeki alçak binalar: yine tek InstancedMesh
function Komsular({ malzeme }) {
  const ref = useRef()
  useLayoutEffect(() => {
    const o = new THREE.Object3D()
    let n = 0
    for (let i = 0; i < 40; i++) {
      const a = i * 2.39996, r = 22 + ((i * 7.31) % 1) * 30
      const x = Math.cos(a) * r, z = Math.sin(a) * r - 8
      const h = 2 + ((i * 3.7) % 1) * 7
      o.position.set(x, h / 2, z)
      o.scale.set(4 + (i % 3), h, 4 + ((i + 1) % 3))
      o.updateMatrix()
      ref.current.setMatrixAt(n++, o.matrix)
    }
    ref.current.instanceMatrix.needsUpdate = true
  }, [])
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, 40]} material={malzeme.komsu} castShadow receiveShadow>
      <boxGeometry />
    </instancedMesh>
  )
}

// Gökyüzü, pus ve ışıkları gece değerine göre ayarlar
function Isik() {
  const gunes = useRef(), gok = useRef()
  const r = useMemo(() => new THREE.Color(), [])
  useFrame(({ scene }) => {
    const g = yol.gece
    scene.background.copy(GUNDUZ.gok).lerp(GECE.gok, g)
    scene.fog.color.copy(GUNDUZ.ufuk).lerp(GECE.ufuk, g)
    gunes.current.intensity = THREE.MathUtils.lerp(3.2, 0.25, g)
    gunes.current.color.copy(r.set('#ffe2b8')).lerp(GECE.ufuk, g * 0.6)
    gok.current.intensity = THREE.MathUtils.lerp(1.3, 0.35, g)
  })
  return (
    <>
      <color attach="background" args={['#a9c3d6']} />
      <fog attach="fog" args={['#e9d7bd', 30, 120]} />
      <hemisphereLight ref={gok} args={['#dbe8f3', '#7a6a58', 1.3]} />
      <directionalLight
        ref={gunes} position={[18, 26, 14]} intensity={3.2} castShadow
        shadow-mapSize={[2048, 2048]} shadow-bias={-0.0004} shadow-normalBias={0.03}
      >
        <orthographicCamera attach="shadow-camera" args={[-30, 30, 30, -12, 1, 90]} />
      </directionalLight>
    </>
  )
}

export default function Dunya({ dur }) {
  // Malzemeler bir kez oluşturulur ve bütün parçalarda paylaşılır
  const malzeme = useMemo(() => ({
    beton: new THREE.MeshStandardMaterial({ color: '#c9c2b6', roughness: 0.9 }),
    cam: new THREE.MeshStandardMaterial({ color: '#4d6478', roughness: 0.15, metalness: 0.6 }),
    pencere: new THREE.MeshBasicMaterial({ color: '#ffffff', toneMapped: false }),
    sari: new THREE.MeshStandardMaterial({ color: '#e8a530', roughness: 0.6, metalness: 0.2 }),
    koyu: new THREE.MeshStandardMaterial({ color: '#222222' }),
    komsu: new THREE.MeshStandardMaterial({ color: '#b5aea2', roughness: 1 }),
    zemin: new THREE.MeshStandardMaterial({ color: '#9b8f7c', roughness: 1 }),
  }), [])
  return (
    <>
      <Isik />
      <mesh material={malzeme.zemin} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[400, 400]} />
      </mesh>
      {/* Temel: bina yükselmeden önce de görünür */}
      <mesh material={malzeme.beton} position={[0, -0.15, 0]} receiveShadow>
        <boxGeometry args={[EN + 2, 0.5, DERIN + 2]} />
      </mesh>
      {Array.from({ length: KAT }, (_, i) => <Kat key={i} i={i} malzeme={malzeme} />)}
      <Pencereler malzeme={malzeme} />
      <Vinc dur={dur} malzeme={malzeme} />
      <Komsular malzeme={malzeme} />
    </>
  )
}
