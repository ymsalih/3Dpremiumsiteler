import { useLayoutEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import { useGLTF } from '@react-three/drei'
import { yukseklik } from './Arazi.jsx'
import { birlestir, useDoku, useMalzemeler } from './malzemeler.js'
import { DOLUM, yol } from './kamera.js'

const { smoothstep } = THREE.MathUtils

// --- Tankerin yolu: düz, sola kavis, sonra güneşe doğru düz (yerel x, y; y ileri) ---
const DONUS = 10.5, YARI = 10, ACI = THREE.MathUtils.degToRad(65.5)
export function yolda(s) {
  if (s <= DONUS) return [s, 0, 0]
  const a = Math.min((s - DONUS) / YARI, ACI)
  const kalan = Math.max(0, s - DONUS - YARI * ACI)
  return [DONUS + Math.sin(a) * YARI + Math.cos(a) * kalan, YARI - Math.cos(a) * YARI + Math.sin(a) * kalan, a]
}
const yer = (x, y) => yukseklik(DOLUM[0] + x, DOLUM[2] - y)

function Yol() {
  const d = useDoku('zemin')
  const geo = useMemo(() => {
    const poz = [], uv = [], ind = [], n = 260
    for (let i = 0; i <= n; i++) {
      const s = -34 + (i / n) ** 1.4 * 235, [x, y, a] = yolda(s)
      ;[-4.4, 4.4].forEach((w, k) => {
        const px = x - Math.sin(a) * w, py = y + Math.cos(a) * w
        poz.push(px, yer(x, y) + 0.1, -py); uv.push(k, s)
      })
      if (i) { const q = i * 2; ind.push(q - 2, q, q - 1, q, q + 1, q - 1) }
    }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(poz, 3))
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
    g.setIndex(ind); g.computeVertexNormals()
    return g
  }, [])
  const mat = useMemo(() => {
    const m = new THREE.MeshStandardMaterial({ map: d.renk, roughness: 0.82, transparent: true, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })
    m.onBeforeCompile = (s) => {
      s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', `
        float e = (vMapUv.x - 0.5) * 8.8, k = abs(e);
        vec3 t = texture2D(map, vec2(e, vMapUv.y) * 0.45).rgb;
        float tz = texture2D(map, vec2(e, vMapUv.y) * 0.07).g;
        vec3 c = vec3(0.075, 0.066, 0.06) * (0.55 + t.g * 1.5);
        float cizgi = smoothstep(0.085, 0.06, k) * step(0.45, fract(vMapUv.y / 6.0)) + smoothstep(0.07, 0.045, abs(k - 3.3));
        c = mix(c, vec3(0.75, 0.6, 0.36), cizgi * smoothstep(0.12, 0.4, t.r) * 0.85);
        // Kenarlardan yola taşan kum
        float kum = smoothstep(2.6, 4.0, k + (t.r - 0.4) * 1.6 + (tz - 0.35) * 2.0);
        diffuseColor.rgb = mix(c, t * vec3(1.0, 0.86, 0.7), kum);
        diffuseColor.a = smoothstep(4.4, 3.7, k + (t.r - 0.4) * 0.8) * smoothstep(-34.0, -26.0, vMapUv.y);`)
    }
    return m
  }, [d])
  return <mesh geometry={geo} material={mat} receiveShadow />
}

// --- Varil hattı ---
const ARALIK = 1.4, KAPI = 4, AGIZ_X = -9.6, BANT_Y = 0.71, HAT_Z = 5, TUR = 3.6, ADET = 9
const obje = new THREE.Object3D()
const PALET = Array.from({ length: 6 }, (_, i) => [-0.32, 0.32].flatMap((a) => [-0.32, 0.32].flatMap((b) => (i % 3 === 1 ? [0] : [0, 0.93]).map((k) => [-14 + i * 1.55 + a, 0.31 + k, 2.5 + b])))).flat()

function Variller({ parca, malzeme, agiz, akis, dur }) {
  const govde = useRef([]), cam = useRef(), seviye = useRef()
  const toplam = ADET + PALET.length
  useLayoutEffect(() => {
    PALET.forEach((p, i) => {
      obje.position.set(...p); obje.rotation.set(0, i * 1.7, 0); obje.scale.setScalar(1); obje.updateMatrix()
      govde.current.forEach((m) => m.setMatrixAt(ADET + i, obje.matrix))
    })
    ciz(TUR * 0.7)
  }, [parca])
  const ciz = (t) => {
    const f = (t / TUR) % 1
    const ilerle = smoothstep(f, 0, 0.32), dolu = smoothstep(f, 0.46, 0.9)
    for (let i = 0; i < ADET; i++) {
      const x = AGIZ_X + (i + ilerle - KAPI) * ARALIK
      const d = i >= KAPI ? 1 : i === KAPI - 1 ? dolu : 0
      obje.rotation.set(0, 0, 0); obje.scale.setScalar(1)
      obje.position.set(x, BANT_Y, HAT_Z); obje.updateMatrix()
      govde.current.forEach((m) => m.setMatrixAt(i, obje.matrix))
      obje.position.set(x, BANT_Y + 0.46, HAT_Z + 0.292); obje.updateMatrix()
      cam.current.setMatrixAt(i, obje.matrix)
      obje.position.set(x, BANT_Y + 0.08, HAT_Z + 0.3); obje.scale.set(1, Math.max(d * 0.74, 0.001), 1); obje.updateMatrix()
      seviye.current.setMatrixAt(i, obje.matrix)
    }
    ;[...govde.current, cam.current, seviye.current].forEach((m) => { m.instanceMatrix.needsUpdate = true })
    const inik = smoothstep(f, 0.32, 0.44) * (1 - smoothstep(f, 0.92, 1))
    if (agiz.current) agiz.current.position.y = 2.62 - inik * 0.36
    if (akis.current) akis.current.visible = f > 0.45 && f < 0.91
  }
  useFrame(({ clock }) => { if (!dur && yol.dolum > 0.001) ciz(clock.elapsedTime) })
  return (
    <>
      {parca.map(([m, geo], i) => <instancedMesh key={m} ref={(r) => { if (r) govde.current[i] = r }} args={[undefined, undefined, toplam]} geometry={geo} material={malzeme[m]} castShadow receiveShadow frustumCulled={false} />)}
      {/* Seviye göstergesi: varilin ön yüzünde dolan şerit */}
      <instancedMesh ref={cam} args={[undefined, undefined, ADET]} material={malzeme.cam} frustumCulled={false}><boxGeometry args={[0.1, 0.8, 0.02]} /></instancedMesh>
      <instancedMesh ref={seviye} args={[undefined, undefined, ADET]} frustumCulled={false}>
        <primitive object={SERIT} attach="geometry" /><meshBasicMaterial color={SERIT_RENK} />
      </instancedMesh>
    </>
  )
}
const SERIT = new THREE.BoxGeometry(0.066, 1, 0.02).translate(0, 0.5, 0)
const SERIT_RENK = new THREE.Color('#ff9d24').multiplyScalar(1.5)

// --- Tanker ---
const TEKER = { cekici: [3.5, 0], dorse: [-7.4, -8.7, -10] }
const PARK = 6, MENZIL = 88

function Tanker({ gruplar, malzeme, kol }) {
  const cekici = useRef(), dorse = useRef(), tekerler = useRef([])
  const koy = (g, s0, s1) => {
    // Grubun orijini s0'da, yönü s1'e bakar
    const [x0, y0] = yolda(s0), [x1, y1] = yolda(s1)
    g.position.set(x0, yer(x0, y0) + 0.12, -y0)
    g.rotation.y = Math.atan2(y1 - y0, x1 - x0)
  }
  useFrame(() => {
    const t = yol.tanker, s = PARK + MENZIL * Math.max(0, (t - 0.12) / 0.88) ** 1.7
    koy(cekici.current, s, s + 3.5)
    koy(dorse.current, s, s - 8.7)
    dorse.current.rotation.y += Math.PI
    tekerler.current.forEach((m) => { if (m) m.rotation.z = -s / 0.52 })
    if (kol.current) kol.current.rotation.x = smoothstep(t, 0, 0.12) * 0.95
  })
  let no = 0
  return Object.entries({ cekici, dorse }).map(([ad, ref]) => (
    <group key={ad} ref={ref}>
      {gruplar[ad].map(([m, geo]) => <mesh key={m} geometry={geo} material={malzeme[m]} castShadow receiveShadow />)}
      {TEKER[ad].flatMap((x) => [-0.98, 0.98].map((z) => {
        const i = no++
        return (
          <group key={`${x}${z}`} ref={(r) => { tekerler.current[i] = r }} position={[x, 0.52, z]}>
            {gruplar.teker.map(([m, geo]) => <mesh key={m} geometry={geo} material={malzeme[m]} castShadow={m === 'siyah'} receiveShadow />)}
          </group>
        )
      }))}
    </group>
  ))
}

export default function Dolum({ dur }) {
  const { scene } = useGLTF('/models/dolum.glb')
  const malzeme = useMalzemeler()
  const gruplar = useMemo(() => birlestir(scene, 2), [scene])
  const agiz = useRef(), kol = useRef(), akis = useRef()
  const ciz = (g) => gruplar[g].map(([m, geo]) => <mesh key={m} geometry={geo} material={malzeme[m]} castShadow={m !== 'isik'} receiveShadow={m !== 'isik'} />)
  return (
    <group position={DOLUM}>
      <Yol />
      {ciz('dolum')}
      <group ref={agiz} position={[AGIZ_X, 2.62, HAT_Z]}>{ciz('agiz')}</group>
      <mesh ref={akis} position={[AGIZ_X, 1.63, HAT_Z]} material={malzeme.petrol}><cylinderGeometry args={[0.018, 0.022, 0.14, 12]} /></mesh>
      <group ref={kol} position={[2.8, 4.5, -3.15]}>{ciz('kol')}</group>
      <Variller parca={gruplar.varil} malzeme={malzeme} agiz={agiz} akis={akis} dur={dur} />
      <Tanker gruplar={gruplar} malzeme={malzeme} kol={kol} />
    </group>
  )
}
useGLTF.preload('/models/dolum.glb')
