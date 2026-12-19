import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { useGLTF } from '@react-three/drei'
import { birlestir, useMalzemeler } from './malzemeler.js'

// Dört çubuk mekanizması; ölçüler models/at-kafasi.mjs ile aynı
const S = { x: 3.2, y: 4.9 }
const K = { x: 5.7, y: 2.5 }
const KUYRUK = 2.5, BIYEL = 2.4, KRANK = 0.75, KAFA = 3.2

export default function AtKafasi({ dur }) {
  const { scene } = useGLTF('/models/at-kafasi.glb')
  const ref = { kiris: useRef(), krank: useRef(), biyel: useRef(), halat: useRef(), cubuk: useRef(), dizi: useRef() }

  const malzeme = useMalzemeler()
  const gruplar = useMemo(() => birlestir(scene, 1.5), [scene])

  useFrame(({ clock }) => {
    const a = dur ?? clock.elapsedTime * 0.9
    const px = K.x + Math.cos(a) * KRANK, py = K.y + Math.sin(a) * KRANK
    const dx = px - S.x, dy = py - S.y, d = Math.hypot(dx, dy)
    const phi = Math.atan2(dy, dx) + Math.acos((KUYRUK ** 2 + d ** 2 - BIYEL ** 2) / (2 * KUYRUK * d))
    const bx = S.x + Math.cos(phi) * KUYRUK, by = S.y + Math.sin(phi) * KUYRUK
    ref.kiris.current.rotation.z = phi
    ref.krank.current.rotation.z = a
    ref.biyel.current.position.set(px, py, 0)
    ref.biyel.current.rotation.z = Math.atan2(by - py, bx - px) - Math.PI / 2
    const y = 2.85 - phi * KAFA
    ref.cubuk.current.position.y = y
    ref.dizi.current.position.y = y - 2.85
    ref.halat.current.scale.y = S.y - y
  })

  const konum = { kiris: [S.x, S.y, 0], krank: [K.x, K.y, 0], halat: [0, S.y, 0] }
  return (
    <group>
      {Object.entries(gruplar).map(([g, ms]) => (
        <group key={g} ref={ref[g]} position={konum[g]}>
          {ms.map(([m, geo]) => <mesh key={m} geometry={geo} material={malzeme[m]} castShadow={g !== 'boru' && g !== 'dizi'} receiveShadow={g !== 'boru' && g !== 'dizi'} />)}
        </group>
      ))}
    </group>
  )
}
useGLTF.preload('/models/at-kafasi.glb')
