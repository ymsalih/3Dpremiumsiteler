import { useLayoutEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'

// Binanın dışı: zemin, ön cadde, yan yol, sokak lambaları, karşıdaki binalar.
// Tekrar eden her şey (şerit çizgisi, lamba, pencere, bina) tek bir instancedMesh: onlarca obje, tek çizim çağrısı.

const CADDE = { z: 11, en: 8 } // ön cadde: z 7..15, araç sağ şeritte (z = 13)
const obje = new THREE.Object3D()

// Verilen konumlarla instancedMesh doldurur: [[x, y, z, sx, sy, sz, ry], ...]
function Coklu({ liste, children, renkler, ...ek }) {
  const ref = useRef()
  useLayoutEffect(() => {
    const m = ref.current
    liste.forEach(([x, y, z, sx = 1, sy = 1, sz = 1, ry = 0], i) => {
      obje.position.set(x, y, z); obje.rotation.set(0, ry, 0); obje.scale.set(sx, sy, sz); obje.updateMatrix()
      m.setMatrixAt(i, obje.matrix)
      if (renkler) m.setColorAt(i, renkler[i])
    })
    m.instanceMatrix.needsUpdate = true
    if (m.instanceColor) m.instanceColor.needsUpdate = true
    m.computeBoundingSphere()
    m.updateMatrix()
    m.matrixAutoUpdate = false
  }, [liste, renkler])
  return <instancedMesh ref={ref} args={[undefined, undefined, liste.length]} {...ek}>{children}</instancedMesh>
}

// Lamba altındaki ışık havuzu: yumuşak daire dokusu, toplamalı karışım
function useHavuz() {
  return useMemo(() => {
    const c = document.createElement('canvas')
    c.width = c.height = 128
    const g = c.getContext('2d'), r = g.createRadialGradient(64, 64, 0, 64, 64, 64)
    r.addColorStop(0, 'rgba(255,214,160,0.34)'); r.addColorStop(0.5, 'rgba(255,190,120,0.1)'); r.addColorStop(1, 'rgba(255,180,110,0)')
    g.fillStyle = r; g.fillRect(0, 0, 128, 128)
    const t = new THREE.CanvasTexture(c)
    t.colorSpace = THREE.SRGBColorSpace
    return t
  }, [])
}

const rastgele = (i) => ((Math.sin(i * 127.1 + 31.7) * 43758.5453) % 1 + 1) % 1

export default function Cevre({ dar }) {
  const havuz = useHavuz()
  const v = useMemo(() => {
    // Sokak lambaları: caddenin karşı kaldırımında ve yan yolun kenarında
    const lamba = [
      // [x, z, kolun yönü x, kolun yönü z]
      ...Array.from({ length: dar ? 8 : 12 }, (_, i) => [-68 + i * 16, 16.6, 0, -1]),
      ...[-20, -8].map((z) => [34.2, z, -1, 0]),
    ]
    const serit = Array.from({ length: 44 }, (_, i) => [-110 + i * 7, 0.012, CADDE.z, 3, 1, 0.14])
    // Karşı sıradaki alçak binalar ve pencereleri
    const bina = [], pencere = [], penRenk = []
    const sicak = new THREE.Color('#ffc47a').multiplyScalar(1.6), soguk = new THREE.Color('#9cc4ff').multiplyScalar(1.2)
    const adet = dar ? 14 : 24
    for (let i = 0; i < adet; i++) {
      const x = -95 + i * 10 + rastgele(i) * 3, h = 5 + rastgele(i + 9) * 11, w = 7 + rastgele(i + 3) * 2.5
      bina.push([x, h / 2, 44 + rastgele(i + 5) * 6, w, h, 7])
      for (let k = 1.5; k < h - 1; k += 2.6) for (let j = -w / 2 + 1.2; j < w / 2 - 0.8; j += 1.8) {
        const n = pencere.length
        if (rastgele(n * 1.7 + i) < 0.32) { pencere.push([x + j, k, bina.at(-1)[2] - 3.52, 0.9, 1.1, 1, Math.PI]); penRenk.push(rastgele(n) < 0.8 ? sicak : soguk) }
      }
    }
    // Showroomun arkasında birkaç koyu blok (içeriden bakınca camdan uzak şehir görünmesin diye yalnızca arkada)
    ;[[-30, -48, 16, 9], [2, -52, 22, 12], [34, -46, 14, 8], [58, -20, 12, 7]].forEach(([x, z, w, h]) => bina.push([x, h / 2, z, w, h, 10]))
    return { lamba, serit, bina, pencere, penRenk }
  }, [dar])

  const kaldirim = useMemo(() => new THREE.MeshStandardMaterial({ color: '#4a4b4f', roughness: 0.95 }), [])
  const lambaRenk = useMemo(() => new THREE.Color('#ffd9a8').multiplyScalar(1.35), [])
  return (
    <>
      <color attach="background" args={['#05070c']} />
      <fog attach="fog" args={['#090d15', 40, 170]} />
      {/* Zemin, cadde, yan yol, karşı kaldırım */}
      <mesh rotation-x={-Math.PI / 2} position={[0, -0.03, 0]} receiveShadow onUpdate={(m) => { m.updateMatrix(); m.matrixAutoUpdate = false }}>
        <planeGeometry args={[500, 500]} />
        <meshStandardMaterial color="#101114" roughness={1} />
      </mesh>
      <mesh rotation-x={-Math.PI / 2} position={[40, 0.004, CADDE.z]} receiveShadow onUpdate={(m) => { m.updateMatrix(); m.matrixAutoUpdate = false }}>
        <planeGeometry args={[320, CADDE.en]} />
        <meshStandardMaterial color="#17181b" roughness={0.55} metalness={0.1} />
      </mesh>
      <mesh rotation-x={-Math.PI / 2} position={[26.5, 0.004, -9.5]} receiveShadow onUpdate={(m) => { m.updateMatrix(); m.matrixAutoUpdate = false }}>
        <planeGeometry args={[13, 33]} />
        <meshStandardMaterial color="#17181b" roughness={0.55} metalness={0.1} />
      </mesh>
      <mesh rotation-x={-Math.PI / 2} position={[40, 0.06, 17.2]} material={kaldirim} receiveShadow onUpdate={(m) => { m.updateMatrix(); m.matrixAutoUpdate = false }}>
        <planeGeometry args={[320, 4.4]} />
      </mesh>
      {/* Kenar çizgileri ve kesik orta şerit */}
      {[CADDE.z - CADDE.en / 2 + 0.3, CADDE.z + CADDE.en / 2 - 0.3].map((z) => (
        <mesh key={z} rotation-x={-Math.PI / 2} position={[40, 0.01, z]} onUpdate={(m) => { m.updateMatrix(); m.matrixAutoUpdate = false }}>
          <planeGeometry args={[320, 0.14]} />
          <meshBasicMaterial color="#8d8a82" />
        </mesh>
      ))}
      <Coklu liste={v.serit}>
        <boxGeometry args={[1, 0.004, 1]} />
        <meshBasicMaterial color="#c9a75a" />
      </Coklu>
      {/* Sokak lambaları: direk, kol, ışık başı ve yerdeki ışık havuzu */}
      <Coklu liste={v.lamba.map(([x, z]) => [x, 3.5, z, 1, 7, 1])} castShadow={false}>
        <cylinderGeometry args={[0.07, 0.1, 1, 8]} />
        <meshStandardMaterial color="#25272b" metalness={0.6} roughness={0.5} />
      </Coklu>
      <Coklu liste={v.lamba.map(([x, z, dx, dz]) => [x + dx * 0.9, 6.95, z + dz * 0.9, 0.3, 0.12, 1.4, dx ? Math.PI / 2 : 0])}>
        <boxGeometry />
        <meshBasicMaterial color={lambaRenk} />
      </Coklu>
      <Coklu liste={v.lamba.map(([x, z, dx, dz]) => [x + dx * 2.2, 0.02, z + dz * 2.2, 11, 1, 11])}>
        <boxGeometry args={[1, 0.001, 1]} />
        <meshBasicMaterial map={havuz} transparent depthWrite={false} blending={THREE.AdditiveBlending} />
      </Coklu>
      {/* Karşıdaki binalar */}
      <Coklu liste={v.bina} receiveShadow>
        <boxGeometry />
        <meshStandardMaterial color="#0d0f13" roughness={0.9} />
      </Coklu>
      <Coklu liste={v.pencere} renkler={v.penRenk}>
        <planeGeometry />
        <meshBasicMaterial color="#ffffff" />
      </Coklu>
    </>
  )
}
