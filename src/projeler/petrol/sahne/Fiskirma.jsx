import { useMemo } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { yol } from './kamera.js'

// Kuyu dibindeki petrol fışkırması. Bütün hareket ekran kartında hesaplanır: iki çizim çağrısı, işlemciye yük yok.
const rast = (k) => { const v = Math.sin(k * 12.9898) * 43758.5453; return v - Math.floor(v) }
// Ortak bir ağızdan çıkan iç içe huzmeler: çıkış noktası, ilk hız (m/sn), kalınlık. Ortadakiler daha yükseğe çıkar.
const HUZME = Array.from({ length: 16 }, (_, i) => {
  const a = i * 2.4, u = Math.sqrt(i / 16), x = Math.cos(a) * u, z = Math.sin(a) * u
  return [[x * 0.3, -42, 0.55 + z * 0.2], [x * 1.9, 8.3 - u * 2.6 + rast(i + 3) * 0.9, z * 0.45 + 0.1], 0.135 - u * 0.06]
})
const SURE = 1.9, DAMLA = 80

function ozellik(g, i, ek) {
  const [p, v, r] = HUZME[i], n = g.attributes.position.count
  const doldur = (ad, d) => g.setAttribute(ad, new THREE.BufferAttribute(new Float32Array(n * d.length).map((_, k) => d[k % d.length]), d.length))
  doldur('aCikis', p); doldur('aHiz', [...v, r]); doldur('aFaz', ek)
  g.deleteAttribute('uv')
  return g
}

const ORTAK = `
  attribute vec3 aCikis; attribute vec4 aHiz; attribute vec4 aFaz;
  uniform float uZaman, uGuc;
  const vec3 G = vec3(0.0, -7.2, 0.0);`

// Püsküren sütun: kameraya bakan tek düzlem. Ortada yükselen yoğun akış, tepede açılan taç, yanlarda düşen perde.
const SUTUN = `
  varying vec2 vUv; uniform float uZaman, uGuc;
  float h(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float g(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
  float fbm(vec2 p) { return g(p) * 0.5 + g(p * 2.3 + 3.0) * 0.3 + g(p * 5.1 + 7.0) * 0.2; }
  void main() {
    float y = vUv.y / max(uGuc, 0.01), x = (vUv.x - 0.5) * 2.0, t = uZaman;
    x += (fbm(vec2(y * 2.5 - t * 1.6, t * 0.4)) - 0.5) * 0.16 * y;
    float ax = abs(x);
    // Yükselen akış: dikine uzamış hızlı gürültü
    float n1 = fbm(vec2(x * 9.0, y * 3.2 - t * 3.4));
    float en = 0.15 + 0.07 * y + 0.42 * pow(clamp(y, 0.0, 1.0), 3.5);
    float tepe = 0.86 + 0.1 * sin(t * 2.1) * sin(t * 3.7) + (n1 - 0.5) * 0.35 - ax * ax * 0.9;
    float yuk = (en * (0.55 + n1 * 0.9) - ax) * 9.0;
    yuk = min(yuk, (tepe - y) * 7.0) - smoothstep(0.45, 1.0, y) * (1.0 - n1) * 0.8;
    // Düşen perde: dışa açıldıkça seyrelir
    float n2 = fbm(vec2(x * 13.0, y * 2.6 + t * 2.1 + 9.0));
    float kavis = 0.84 - ax * ax * 1.5;
    float dus = (n2 - 0.43 - ax * 0.2) * 5.0 * smoothstep(0.02, 0.12, kavis - y) * smoothstep(0.68, 0.5, ax);
    float k = max(yuk, dus);
    float a = smoothstep(0.0, 0.28, k) * smoothstep(0.0, 0.06, vUv.y);
    if (a < 0.01) discard;
    // Gürültünün eğimi ıslak yüzey normali gibi kullanılır
    float y1 = mix(n2, n1, step(dus, yuk));
    vec3 n = normalize(vec3(-dFdx(y1) / dFdx(vUv.x) * 0.085 + x * 1.6, -dFdy(y1) / dFdy(vUv.y) * 0.06, 1.0));
    float parlak = pow(max(dot(n, normalize(vec3(0.55, 0.55, 0.65))), 0.0), 18.0), yan = pow(max(dot(n, normalize(vec3(-0.8, 0.2, 0.5))), 0.0), 9.0);
    vec3 c = vec3(0.012, 0.006, 0.003) + vec3(0.2, 0.075, 0.01) * (1.0 - smoothstep(0.0, 0.45, k)) + vec3(0.95, 0.66, 0.38) * parlak + vec3(0.16, 0.07, 0.02) * yan;
    gl_FragColor = vec4(c, a * 0.97);
  }`
// Huzmeden ayrılan damlalar: hız yönünde uzar, düşerken küçülür
const TANE = `
  float yas = fract(aFaz.x + uZaman * ${(1 / SURE).toFixed(3)}), t = yas * ${SURE.toFixed(2)} * uGuc;
  vec3 v = aHiz.xyz * (0.72 + aFaz.y * 0.4) + (aFaz.zwy - 0.5) * vec3(1.7, 0.6, 1.1);
  vec3 o = aCikis + v * t + 0.5 * G * t * t, yon = normalize(v + G * t + 0.001);
  float r = (0.006 + pow(aFaz.w, 6.0) * 0.028) * smoothstep(0.0, 0.15, yas) * smoothstep(1.0, 0.8, yas) * step(0.02, uGuc);
  vec3 cev = position;
  vec3 transformed = o + (position + yon * dot(position, yon) * (1.0 + 0.45 * length(v + G * t))) * r;`

export default function Fiskirma({ dur }) {
  const d = useMemo(() => {
    const zaman = { value: 4.2 }, guc = { value: 0 }
    const tane = mergeGeometries(HUZME.flatMap((_, i) => Array.from({ length: DAMLA }, (_, j) => ozellik(new THREE.IcosahedronGeometry(1, 0), i, [1, 2, 3, 4].map((k) => rast(i * 211 + j * 7.3 + k * 31.7))))))
    const mat = (kod) => {
      const m = new THREE.MeshStandardMaterial({ color: '#0d0602', roughness: 0.2, metalness: 0.1 })
      m.onBeforeCompile = (s) => {
        s.uniforms.uZaman = zaman; s.uniforms.uGuc = guc
        s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>${ORTAK}`)
          .replace('#include <beginnormal_vertex>', `${kod}\nvec3 objectNormal = normalize(cev);`)
          .replace('#include <begin_vertex>', '')
        // İnce yerinden ışık geçen petrol kehribar rengine döner
        s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', `
          float kenar = pow(1.0 - abs(dot(normal, normalize(vViewPosition))), 2.0);
          totalEmissiveRadiance += vec3(0.6, 0.22, 0.04) * kenar * 0.16;`)
      }
      return m
    }
    const sutun = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, uniforms: { uZaman: zaman, uGuc: guc }, fragmentShader: SUTUN,
      vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    })
    return { zaman, guc, tane, sutun, mTane: mat(TANE) }
  }, [])
  useFrame(({ clock }) => {
    if (!dur) d.zaman.value = clock.elapsedTime
    // Kamera rezervuara yaklaştıkça basınç artar
    d.guc.value = THREE.MathUtils.smoothstep(-yol.ty, 33.5, 38)
  })
  return (
    <>
      <mesh material={d.sutun} position={[0.05, -39.55, 0.75]} rotation-y={-0.12}><planeGeometry args={[4.6, 5]} /></mesh>
      <mesh geometry={d.tane} material={d.mTane} frustumCulled={false} />
    </>
  )
}
