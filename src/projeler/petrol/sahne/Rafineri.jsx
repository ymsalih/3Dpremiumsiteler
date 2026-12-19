import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import { Html, useGLTF } from '@react-three/drei'
import { birlestir, useMalzemeler } from './malzemeler.js'
import { RAFINERI, yol } from './kamera.js'

// Meşale alevi ve baca dumanı: kameraya dönen tek düzlemde akan gürültü
const GURULTU = `
  float h(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float g(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
  float fbm(vec2 p) { return g(p) * 0.55 + g(p * 2.1 + 3.0) * 0.3 + g(p * 4.3 + 7.0) * 0.15; }`
const ALEV = `
  float n = fbm(vec2(vUv.x * 3.0, vUv.y * 2.4 - uZaman * 1.9));
  float x = (vUv.x - 0.32 - vUv.y * 0.32 + (n - 0.5) * 0.34 * vUv.y) * 2.0;
  float en = mix(0.2, 0.03, vUv.y) + 0.34 * vUv.y * (1.0 - vUv.y);
  float a = smoothstep(en, en * 0.25, abs(x)) * smoothstep(0.0, 0.04, vUv.y) * smoothstep(1.0, 0.35, vUv.y + (n - 0.5) * 0.8);
  gl_FragColor = vec4(mix(vec3(2.6, 0.55, 0.05), vec3(4.2, 1.9, 0.35), a * (1.0 - vUv.y)), a);`
const DUMAN = `
  float n = fbm(vec2(vUv.x * 3.5 - vUv.y * 1.2, vUv.y * 3.0 - uZaman * 0.22));
  float x = vUv.x - 0.14 - pow(vUv.y, 0.75) * 0.5;
  float en = 0.05 + vUv.y * 0.24;
  float a = smoothstep(en, 0.0, abs(x + (n - 0.5) * 0.16 * vUv.y)) * smoothstep(0.25, 0.7, n + 0.28 * (1.0 - vUv.y)) * smoothstep(1.0, 0.25, vUv.y) * smoothstep(0.0, 0.02, vUv.y);
  gl_FragColor = vec4(mix(vec3(0.3, 0.2, 0.15), vec3(0.5, 0.36, 0.28), vUv.y), a * 0.8);`

function Akis({ konum, boy, kod, dur }) {
  const ref = useRef()
  const mat = useMemo(() => new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide,
    uniforms: { uZaman: { value: 3 } },
    vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `varying vec2 vUv; uniform float uZaman; ${GURULTU}\nvoid main() { ${kod}\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}`,
  }), [kod])
  const geo = useMemo(() => new THREE.PlaneGeometry(boy[0], boy[1]).translate(boy[0] * boy[2], boy[1] / 2, 0), [boy])
  useFrame(({ camera, clock }) => {
    if (!dur) mat.uniforms.uZaman.value = clock.elapsedTime
    const p = ref.current.parent.position
    ref.current.rotation.y = Math.atan2(camera.position.x - p.x - konum[0], camera.position.z - p.z - konum[2])
  })
  return <mesh ref={ref} geometry={geo} material={mat} position={konum} />
}
const ALEV_BOY = [6, 8.5, 0.18], DUMAN_BOY = [22, 15, 0.36]

// Kolonun hangi katından hangi ürünün alındığı
const URUN = [['LPG ve benzin', 18], ['Gaz yağı', 15], ['Motorin', 11.2], ['Fuel oil', 7.6]]

export default function Rafineri({ dur }) {
  const { scene } = useGLTF('/models/rafineri.glb')
  const malzeme = useMalzemeler()
  const parcalar = useMemo(() => birlestir(scene, 4).sabit, [scene])
  const etiket = useRef([])
  useFrame(() => etiket.current.forEach((e, i) => { if (e) e.style.opacity = THREE.MathUtils.clamp(yol.kolon * 4 - 2.2 - (3 - i) * 0.25, 0, 1) }))
  return (
    <group position={RAFINERI}>
      {parcalar.map(([m, geo]) => <mesh key={m} geometry={geo} material={malzeme[m]} castShadow={m !== 'isik'} receiveShadow={m !== 'isik'} />)}
      <Akis konum={[8, 29.4, -24]} boy={ALEV_BOY} kod={ALEV} dur={dur} />
      <Akis konum={[-6.2, 19.2, -3]} boy={DUMAN_BOY} kod={DUMAN} dur={dur} />
      {URUN.map(([ad, y], i) => (
        <Html key={ad} position={[2.35, y, 0.35]} zIndexRange={[1, 0]}>
          <div ref={(e) => { etiket.current[i] = e }} className="etiket">{ad}</div>
        </Html>
      ))}
    </group>
  )
}
useGLTF.preload('/models/rafineri.glb')
