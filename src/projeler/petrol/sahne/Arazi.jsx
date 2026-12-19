import { useLayoutEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import { useTexture } from '@react-three/drei'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { kutuUV, useDoku } from './malzemeler.js'
import { DOLUM, RAFINERI, uKesik } from './kamera.js'

const R = THREE.MathUtils.degToRad
// Her yüklemede aynı arazi çıksın diye tohumlu rastgelelik
const rastgele = (t) => () => ((t = (t * 16807) % 2147483647) - 1) / 2147483646
export const izZ = (x) => 5.4 + Math.sin(x * 0.13) * 0.9
// Yer altı kesitinin yüzü; kaydırdıkça önündeki toprak bu çizgiye kadar açılır
export const KESIK_Z = 2.3
const KESIK_GLSL = `uniform float uKesik;
  float acik(vec2 w) {
    float k = 1.0 - uKesik;
    return w.y - (${KESIK_Z.toFixed(2)} + k * 24.0 + k * (sin(w.x * 1.7) * 0.5 + sin(w.x * 4.3 + 1.0) * 0.25 + sin(w.x * 0.5) * 1.2));
  }`
export const yukseklik = (x, z) => {
  const s = THREE.MathUtils.smoothstep
  // Makinenin, boru hattının ve rafinerinin altı düzdür
  const u = s(Math.hypot(x - 4.5, z), 9, 34) * (x > 0 ? s(Math.abs(z - 1.75), 2, 12) : 1) * s(Math.hypot((x - DOLUM[0] + 2) * 0.8, z - DOLUM[2]), 17, 30) * s(Math.hypot(x - RAFINERI[0], (z - RAFINERI[2] + 4) * 1.2), 34, 55)
  return u * (Math.sin(x * 0.19 + 1) * Math.cos(z * 0.16) * 0.22 + Math.sin(x * 0.06 + z * 0.08) * 0.4)
}

// Altın saat: ufka ve güneşe yaklaştıkça renk turuncuya döner, güneş diski parlama efektini besler
function altinSaat(s) {
  s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
    vec2 fark = (vMapUv - vec2(0.4596, 0.216)) * vec2(111.0, 53.0); // güneşe derece cinsinden uzaklık
    float uzak = length(fark);
    float alcak = exp(-max(vMapUv.y * 53.0 - 8.0, 0.0) / 15.0);
    float hale = exp(-uzak * uzak / 260.0);
    float ton = dot(diffuseColor.rgb, vec3(0.35, 0.45, 0.2));
    diffuseColor.rgb = mix(diffuseColor.rgb, ton * vec3(1.55, 0.66, 0.2), clamp(alcak * 0.72 + hale * 0.3, 0.0, 0.92));
    diffuseColor.rgb += vec3(0.5, 0.2, 0.04) * hale * 0.4;
    diffuseColor.rgb += vec3(1.6, 0.75, 0.2) * exp(-uzak * uzak / 9.0);
    diffuseColor.rgb += vec3(9.0, 5.6, 2.4) * smoothstep(1.5, 0.7, uzak);`)
}

// En son çizilir: önünde bir şey olan pikseller hiç hesaplanmaz.
// Fotoğrafın yalnızca görünen 110 derecelik dilimi, kamerayla birlikte taşınan bir kubbe parçasında
export function Manzara({ aci, guc }) {
  const ref = useRef()
  const t = useTexture('/sahne/manzara.webp')
  const geo = useMemo(() => {
    const g = new THREE.PlaneGeometry(1, 1, 48, 24)
    const { position: p, uv } = g.attributes
    for (let i = 0; i < p.count; i++) {
      const az = R((uv.getX(i) - 0.5) * 111), el = R(-8 + uv.getY(i) * 53)
      p.setXYZ(i, Math.sin(az) * Math.cos(el) * 200, Math.sin(el) * 200, -Math.cos(az) * Math.cos(el) * 200)
    }
    return g
  }, [])
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 1
  useFrame(({ camera }) => ref.current.position.copy(camera.position))
  return (
    <mesh ref={ref} geometry={geo} rotation-y={-R(aci)} renderOrder={3} frustumCulled={false}>
      <meshBasicMaterial map={t} color={[guc, guc, guc]} fog={false} depthWrite={false} side={THREE.DoubleSide} onBeforeCompile={altinSaat} />
    </mesh>
  )
}

export function Zemin() {
  const d = useDoku('zemin')
  const geo = useMemo(() => {
    const g = new THREE.PlaneGeometry(300, 300, 130, 110).rotateX(-Math.PI / 2)
    const p = g.attributes.position, uv = g.attributes.uv
    for (let i = 0; i < p.count; i++) {
      // Yakında sık, uzakta seyrek ağ
      const x = Math.sign(p.getX(i)) * (Math.abs(p.getX(i)) / 150) ** 1.7 * (p.getX(i) > 0 ? 260 : 150) + 3, z = Math.sign(p.getZ(i)) * (Math.abs(p.getZ(i)) / 150) ** 1.7 * 150
      p.setXYZ(i, x, yukseklik(x, z), z)
      uv.setXY(i, x / 4.2, z / 4.2)
    }
    g.computeVertexNormals()
    return g
  }, [])
  const mat = useMemo(() => {
    const m = new THREE.MeshStandardMaterial({ map: d.renk, normalMap: d.normal, roughnessMap: d.arm, normalScale: new THREE.Vector2(1.3, 1.3) })
    m.onBeforeCompile = (s) => {
      s.uniforms.uKesik = uKesik
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vYer;')
        .replace('#include <project_vertex>', '#include <project_vertex>\nvYer = (modelMatrix * vec4(transformed, 1.0)).xyz;')
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vYer;\n${KESIK_GLSL}`)
        .replace('#include <map_fragment>', `
          vec2 w = vYer.xz;
          if (uKesik > 0.001 && (acik(w) > 0.0 || (uKesik > 0.8 && abs(w.x) < 1.75 && w.y > 0.2 - sqrt(max(0.0, 3.06 - w.x * w.x))))) discard;
          vec3 a = texture2D(map, vMapUv).rgb;
          // Farklı ölçek ve açıyla ikinci örnek: döşeme tekrarı kaybolur
          vec3 b = texture2D(map, mat2(0.8, 0.6, -0.6, 0.8) * vMapUv * 0.31 + 0.4).rgb;
          float leke = texture2D(map, w * 0.011).g;
          vec3 yer = mix(a, b, smoothstep(0.25, 0.6, leke) * 0.65) * mix(0.72, 1.18, smoothstep(0.2, 0.6, leke));
          // Araç izleri
          float iz = abs(abs(w.y - (5.4 + sin(w.x * 0.13) * 0.9)) - 0.82);
          float dis = 0.82 + 0.18 * step(0.5, fract(w.x * 3.2 + iz * 1.5));
          yer *= mix(1.0, 0.62 * dis, smoothstep(0.24, 0.1, iz) * smoothstep(0.15, 0.5, leke + a.g * 0.6));
          // Kuyu başındaki yağ lekesi ve makinenin çevresinde sıkışmış toprak
          float yag = smoothstep(1.9, 0.3, length(w - vec2(-0.2, 0.5)) + (a.r - 0.5) * 1.4);
          yer = mix(yer, vec3(0.035, 0.026, 0.02), yag * 0.72);
          diffuseColor.rgb = yer;`)
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(0.95, 0.5, yag);')
    }
    return m
  }, [d])
  return <mesh geometry={geo} material={mat} receiveShadow renderOrder={2} />
}

// Altındaki toprak açılan taş ve otlar küçülüp kaybolur
const KAYBOL = `#ifdef USE_INSTANCING
  if (uKesik > 0.001) transformed *= 1.0 - smoothstep(-1.2, -0.3, acik(instanceMatrix[3].xz));
  #endif`

function Serpme({ geo, mat, yerler, golge = true, kirp = false }) {
  const ref = useRef()
  useLayoutEffect(() => {
    const o = new THREE.Object3D(), c = new THREE.Color()
    yerler.forEach((y, i) => {
      o.position.set(...y.p); o.rotation.set(...y.r); o.scale.set(...y.s); o.updateMatrix()
      ref.current.setMatrixAt(i, o.matrix)
      ref.current.setColorAt(i, c.set(y.c))
    })
    ref.current.instanceMatrix.needsUpdate = true
    ref.current.instanceColor.needsUpdate = true
    if (kirp) ref.current.computeBoundingSphere()
  }, [yerler, kirp])
  // Geometri ve malzeme args'ta olursa doku yenilenince ağ baştan kurulur ve yerleşim kaybolur
  return <instancedMesh key={yerler.length} ref={ref} args={[undefined, undefined, yerler.length]} geometry={geo} material={mat} castShadow={golge} receiveShadow frustumCulled={kirp} />
}

// Makineye, boruya ve araç izine denk gelmeyen rastgele bir nokta
function bosYer(r, enYakin, enUzak, uzakta) {
  // Rafinerinin önündeki açıklık
  if (uzakta) {
    for (;;) {
      const x = 28 + r() * 90, z = 2.8 + r() ** 1.3 * 34
      if (Math.abs(Math.abs(z - izZ(x)) - 0.82) < 0.5) continue
      return [x, z]
    }
  }
  for (;;) {
    const a = r() * Math.PI * 2, u = enYakin + r() ** 1.8 * (enUzak - enYakin)
    const x = 3.5 + Math.cos(a) * u * 1.25, z = Math.sin(a) * u
    if (x > -1.6 && x < 15 && Math.abs(z) < 2.5) continue
    if (x > 0 && Math.abs(z - 1.75) < 1.7) continue
    // Dolum tesisi ve önündeki yol
    if (x > 9.5 && z < -4 && z > -22) continue
    if (Math.abs(Math.abs(z - izZ(x)) - 0.82) < 0.4) continue
    return [x, z]
  }
}

export function Taslar({ adet, uzakta }) {
  const d = useDoku('zemin')
  const geo = useMemo(() => [11, 37, 83].map((tohum) => {
    const r = rastgele(tohum)
    const g = new THREE.IcosahedronGeometry(1, uzakta ? 2 : 3)
    const yuz = Array.from({ length: 11 }, () => [new THREE.Vector3(r() - 0.5, r() - 0.5, r() - 0.5).normalize(), 0.55 + r() * 0.35])
    const p = g.attributes.position, v = new THREE.Vector3()
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i)
      // Düzlemlerle kırpmak, yuvarlak bir topu kırık kaya hâline getirir
      yuz.forEach(([n, k]) => { const m = v.dot(n); if (m > k) v.addScaledVector(n, (k - m) * 0.92) })
      p.setXYZ(i, v.x, v.y, v.z)
    }
    g.computeVertexNormals()
    return kutuUV(g, 1.4, tohum)
  }), [uzakta])
  const mat = useMemo(() => {
    const m = new THREE.MeshStandardMaterial({ map: d.renk, normalMap: d.normal, roughness: 0.95 })
    m.onBeforeCompile = (s) => {
      s.uniforms.uKesik = uKesik
      s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\n${KESIK_GLSL}`)
        .replace('#include <begin_vertex>', `vec3 transformed = position;\n${KAYBOL}`)
    }
    return m
  }, [d])
  const gruplar = useMemo(() => [5, 6, 7].map((t) => {
    const r = rastgele(t * 991)
    return Array.from({ length: adet }, () => {
      const [x, z] = bosYer(r, 4, 42, uzakta)
      // Kuyu başı ile kamera arasına büyük kaya düşmesin
      const onde = uzakta || (z > 0 && x < 9)
      const s = 0.04 + r() ** 5 * (onde ? 0.16 : 0.6)
      return { p: [x, yukseklik(x, z) + s * 0.12, z], r: [r() * 0.5, r() * 6.3, r() * 0.5], s: [s * (1 + r() * 0.6), s * (0.55 + r() * 0.35), s], c: ['#d9c3a6', '#b99a78', '#c9ad8c'][Math.floor(r() * 3)] }
    })
  }), [adet, uzakta])
  return gruplar.map((y, i) => <Serpme key={i} geo={geo[i]} mat={mat} yerler={y} />)
}

// Otları karelere böler; kameranın arkasında kalan kareler hiç çizilmez
const KARE = 22
function Kareler({ yerler, ...ozellik }) {
  const gruplar = useMemo(() => {
    const k = {}
    yerler.forEach((y) => (k[`${Math.floor(y.p[0] / KARE)},${Math.floor(y.p[2] / KARE)}`] ??= []).push(y))
    return Object.entries(k)
  }, [yerler])
  return gruplar.map(([ad, l]) => <Serpme key={ad} yerler={l} kirp {...ozellik} />)
}

export function Otlar({ adet, dur, uzakta }) {
  const geo = useMemo(() => {
    const r = rastgele(4242), saplar = []
    for (let i = 0; i < 36; i++) {
      const g = new THREE.PlaneGeometry(0.007, 1, 1, 2).translate(0, 0.5, 0)
      const boy = 0.25 + r() ** 1.5 * 0.75, yat = 0.25 + r() * 0.75, yon = r() * 6.3, p = g.attributes.position
      const renk = new Float32Array(p.count * 3)
      for (let k = 0; k < p.count; k++) {
        const t = p.getY(k)
        p.setXYZ(k, p.getX(k) * (1 - t * 0.85) * 1.6, t * boy * (1 - yat * t * 0.35), t * t * yat * boy)
        const c = 0.35 + t * 0.75
        renk.set([c, c, c], k * 3)
      }
      g.setAttribute('color', new THREE.BufferAttribute(renk, 3))
      g.rotateY(yon).translate(Math.cos(yon * 3) * 0.16 * r(), 0, Math.sin(yon * 3) * 0.16 * r())
      saplar.push(g)
    }
    const g = mergeGeometries(saplar)
    // Işığı zemin gibi alsın, yaprak yönüne göre kararmasın
    const n = g.attributes.normal
    for (let i = 0; i < n.count; i++) n.setXYZ(i, 0, 1, 0)
    return g
  }, [])
  const zaman = useMemo(() => ({ value: 0 }), [])
  const mat = useMemo(() => {
    const m = new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.9, emissive: '#7a4d16', emissiveIntensity: 0.22 })
    m.onBeforeCompile = (s) => {
      s.uniforms.uZaman = zaman
      s.uniforms.uKesik = uKesik
      s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nuniform float uZaman;\n${KESIK_GLSL}`)
        .replace('#include <begin_vertex>', `vec3 transformed = position;
          #ifdef USE_INSTANCING
          float f = instanceMatrix[3].x * 0.5 + instanceMatrix[3].z * 0.3;
          transformed.x += sin(uZaman * 1.3 + f) * 0.07 * position.y * position.y;
          #endif
          ${KAYBOL}`)
    }
    return m
  }, [zaman])
  useFrame(({ clock }) => { if (!dur) zaman.value = clock.elapsedTime })
  const yerler = useMemo(() => {
    const r = rastgele(777), y = []
    while (y.length < adet) {
      const [x, z] = bosYer(r, 4.5, 40, uzakta)
      // Otlar öbek öbek çıkar
      if (Math.sin(x * 0.55 + 2) * Math.cos(z * 0.48) + r() * 0.9 < 0.45) continue
      if (Math.hypot(x + 0.8, z - 1.5) < 3.2) continue
      const s = 0.3 + r() * 0.5
      y.push({ p: [x, yukseklik(x, z) - 0.02, z], r: [0, r() * 6.3, 0], s: [s * 1.2, s, s * 1.2], c: ['#d8a95c', '#c48f45', '#e2bd78', '#a98845'][Math.floor(r() * 4)] })
    }
    return y
  }, [adet, uzakta])
  return <Kareler geo={geo} mat={mat} yerler={yerler} golge={false} />
}
