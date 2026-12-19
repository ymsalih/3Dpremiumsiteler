import { useMemo } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import { useTexture } from '@react-three/drei'
import { KATMAN } from './kamera.js'
import { KESIK_Z, yukseklik } from './Arazi.jsx'

const ALT = -52
const HENDEK = 1.75 // kuyunun çevresindeki oyuğun yarıçapı

// Kesitin kuş bakışı çizgisi: düz yüz, kuyunun çevresinde U biçimli oyuk, yine düz yüz
function cizgi(sik) {
  const n = []
  const duz = (x0, x1, adet, us) => { for (let i = 0; i < adet; i++) { const t = i / adet; n.push([x0 + (x1 - x0) * (us > 0 ? 1 - (1 - t) ** us : t ** -us), KESIK_Z]) } }
  // Köşeler yuvarlatılır; keskin köşede girinti çıkıntılar üst üste biner
  const R = 0.45, kose = Math.round(10 * sik), yan = Math.round(10 * sik)
  duz(-46, -HENDEK - R, 60 * sik, 2.2)
  for (let i = 0; i < kose; i++) { const a = ((Math.PI / 2) * i) / kose; n.push([-HENDEK - R + Math.sin(a) * R, KESIK_Z - R + Math.cos(a) * R]) }
  for (let i = 0; i < yan; i++) n.push([-HENDEK, KESIK_Z - R - (KESIK_Z - R - 0.2) * (i / yan)])
  for (let i = 0; i < 30 * sik; i++) { const a = Math.PI + (Math.PI * i) / (30 * sik); n.push([Math.cos(a) * HENDEK, 0.2 + Math.sin(a) * HENDEK]) }
  for (let i = 0; i < yan; i++) n.push([HENDEK, 0.2 + (KESIK_Z - R - 0.2) * (i / yan)])
  for (let i = 0; i < kose; i++) { const a = ((Math.PI / 2) * i) / kose; n.push([HENDEK + R - Math.cos(a) * R, KESIK_Z - R + Math.sin(a) * R]) }
  duz(HENDEK + R, 46, 60 * sik + 1, -2.2)
  return n
}

// Katmanların aşınmaya direnci farklıdır: kimi öne çıkar, kimi içeri girer
const DIRENC = [0.05, 0.2, -0.08, -0.16, 0.14, 0.04]
function girinti(s, y) {
  const k = KATMAN.findLastIndex((l) => y <= l.ust + Math.sin(s * 0.35) * 0.35)
  const tabaka = Math.floor(y * 2.3 + Math.sin(s * 0.6) * 0.5)
  const basamak = ((Math.sin(tabaka * 12.9898) * 43758.5453) % 1) * 0.09
  const kaba = Math.sin(s * 2.1 + y * 1.3) * Math.sin(y * 2.7 - s * 0.8) * 0.06 + Math.sin(s * 5.3 - y * 4.1) * 0.025
  return (DIRENC[Math.max(0, k)] + basamak + kaba) * THREE.MathUtils.smoothstep(-y, 0.1, 1.2)
}

function kesitGeo(sik) {
  const c = cizgi(sik), satir = Math.round(190 * sik)
  const s = [0]
  for (let i = 1; i < c.length; i++) s.push(s[i - 1] + Math.hypot(c[i][0] - c[i - 1][0], c[i][1] - c[i - 1][1]))
  const orta = s[Math.floor(s.length / 2)]
  const poz = [], uv = [], ind = []
  for (let j = 0; j <= satir; j++) {
    for (let i = 0; i < c.length; i++) {
      const [x, z] = c[i], a = c[Math.max(0, i - 1)], b = c[Math.min(c.length - 1, i + 1)]
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1
      const ust = yukseklik(x, z), y = ust + (ALT - ust) * (j / satir)
      const d = girinti(s[i] - orta, y)
      poz.push(x - ((b[1] - a[1]) / l) * d, y, z + ((b[0] - a[0]) / l) * d)
      uv.push((s[i] - orta) / 5, y / 5)
      if (i && j) { const q = j * c.length + i, u = q - c.length; ind.push(u - 1, q - 1, u, u, q - 1, q) }
    }
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(poz, 3))
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
  g.setIndex(ind)
  g.computeVertexNormals()
  return g
}

const f = (n) => n.toFixed(2)
const SINIR = KATMAN.slice(1).map((k) => f(k.ust))

export function Kesit({ sik, dur }) {
  const adlar = ['kumtasi', 'kirectasi', 'seyl', 'petrollu']
  const t = useTexture(adlar.flatMap((a) => [`/textures/${a}-renk.webp`, `/textures/${a}-normal.webp`]))
  const geo = useMemo(() => kesitGeo(sik), [sik])
  const zaman = useMemo(() => ({ value: 0 }), [])
  const mat = useMemo(() => {
    t.forEach((d, i) => { d.wrapS = d.wrapT = THREE.RepeatWrapping; d.anisotropy = 4; if (i % 2 === 0) d.colorSpace = THREE.SRGBColorSpace; d.needsUpdate = true })
    const m = new THREE.MeshStandardMaterial({ map: t[0], normalMap: t[1], roughness: 0.95, normalScale: new THREE.Vector2(1.5, 1.5) })
    m.onBeforeCompile = (s) => {
      adlar.forEach((_, i) => { s.uniforms[`r${i}`] = { value: t[i * 2] }; s.uniforms[`n${i}`] = { value: t[i * 2 + 1] } })
      s.uniforms.uZaman = zaman
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vYer;')
        .replace('#include <project_vertex>', '#include <project_vertex>\nvYer = (modelMatrix * vec4(transformed, 1.0)).xyz;')
      s.fragmentShader = s.fragmentShader
        .replace('#include <common>', `#include <common>
          varying vec3 vYer; uniform float uZaman;
          uniform sampler2D r0, r1, r2, r3, n0, n1, n2, n3;
          float wK, wC, wS, wP, gYag; vec2 gx, gy;`)
        .replace('#include <map_fragment>', `
          vec2 u = vMapUv;
          vec3 kum = texture2D(r0, u).rgb, kir = vec3(0.0), sey = vec3(0.0), pet = vec3(1.0);
          gx = dFdx(u); gy = dFdy(u);
          float isik = dot(kum, vec3(0.4));
          // Sınırlar hafif dalgalı ve pürüzlü: cetvelle çizilmiş gibi durmaz
          float y = vYer.y + sin(u.x * 1.75) * 0.35 + sin(u.x * 5.3) * 0.1 + (isik - 0.2) * 0.45;
          float a1 = smoothstep(0.07, -0.07, y - (${SINIR[0]})), a2 = smoothstep(0.07, -0.07, y - (${SINIR[1]}));
          float a3 = smoothstep(0.07, -0.07, y - (${SINIR[2]})), a4 = smoothstep(0.07, -0.07, y - (${SINIR[3]}));
          float a5 = smoothstep(0.07, -0.07, y - (${SINIR[4]}));
          wK = (1.0 - a1) + a2 * (1.0 - a3); wC = a1 * (1.0 - a2) + a4 * (1.0 - a5); wS = a3 * (1.0 - a4); wP = a5;
          // Her pikselde yalnızca o katmanın dokusu okunur
          if (wC > 0.0) kir = textureGrad(r1, u * 0.9 + 0.3, gx * 0.9, gy * 0.9).rgb;
          if (wS > 0.0) sey = textureGrad(r2, u * vec2(0.7, 1.1), gx * vec2(0.7, 1.1), gy * vec2(0.7, 1.1)).rgb;
          if (wP > 0.0) pet = textureGrad(r3, u * 1.2, gx * 1.2, gy * 1.2).rgb;
          vec3 c = mix(vec3(isik), kum, 0.35) * vec3(1.75, 1.35, 0.9);
          c = mix(c, kir * vec3(1.25, 1.13, 0.9), a1);
          c = mix(c, kum * vec3(1.15, 0.78, 0.72), a2);
          c = mix(c, sey * vec3(2.6, 3.3, 3.5) + vec3(0.014, 0.024, 0.028), a3);
          c = mix(c, kir * vec3(0.95, 0.8, 0.58), a4);
          c = mix(c, pet * vec3(0.95, 0.8, 0.6), a5);
          // Tabaka çizgileri ve üstteki toprak
          float tabaka = texture2D(r0, vec2(u.x * 0.06, u.y * 0.9)).g;
          c *= mix(0.72, 1.18, smoothstep(0.05, 0.4, tabaka));
          float sinir = min(min(min(abs(y - (${SINIR[0]})), abs(y - (${SINIR[1]}))), min(abs(y - (${SINIR[2]})), abs(y - (${SINIR[3]})))), abs(y - (${SINIR[4]})));
          c *= 1.0 - 0.5 * exp(-sinir * 14.0);
          c = mix(vec3(0.13, 0.066, 0.034) * (0.6 + isik), c, smoothstep(0.35, 0.75, -y));
          gYag = a5 * smoothstep(0.2, 0.04, dot(pet, vec3(0.33)));
          diffuseColor.rgb = mix(c, vec3(0.012, 0.007, 0.004), gYag * 0.8);`)
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(0.95, 0.16, gYag);')
        .replace('#include <normal_fragment_maps>', `
          vec3 mapN = vec3(0.0);
          if (wK > 0.0) mapN += textureGrad(n0, vMapUv, gx, gy).xyz * wK;
          if (wC > 0.0) mapN += textureGrad(n1, vMapUv * 0.9 + 0.3, gx * 0.9, gy * 0.9).xyz * wC;
          if (wS > 0.0) mapN += textureGrad(n2, vMapUv * vec2(0.7, 1.1), gx * vec2(0.7, 1.1), gy * vec2(0.7, 1.1)).xyz * wS;
          if (wP > 0.0) mapN += textureGrad(n3, vMapUv * 1.2, gx * 1.2, gy * 1.2).xyz * wP;
          mapN = mapN * 2.0 - 1.0;
          mapN.xy *= normalScale;
          normal = normalize(tbn * mapN);`)
        // Güneş yer altına ulaşmaz: gölge düşüren ilk ışığı bu yüzeyde kapat
        .replace('#include <lights_fragment_begin>', THREE.ShaderChunk.lights_fragment_begin.replace(
          'getDirectionalLightInfo( directionalLight, directLight );',
          'getDirectionalLightInfo( directionalLight, directLight );\nif (UNROLLED_LOOP_INDEX == 0) directLight.color = vec3(0.0);'))
        .replace('#include <emissivemap_fragment>', `
          // Petrol gözeneklerden kuyuya doğru akar
          float kuyu = length(vec2(vYer.x, (vYer.y + 38.4) * 1.3));
          float dalga = pow(0.5 + 0.5 * sin(kuyu * 2.4 + uZaman * 1.5 + sin(vMapUv.x * 9.0)), 6.0);
          totalEmissiveRadiance += vec3(0.95, 0.36, 0.05) * gYag * dalga * exp(-kuyu * 0.3) * 0.4;`)
    }
    return m
  }, [t, zaman])
  useFrame(({ clock }) => { if (!dur) zaman.value = clock.elapsedTime })
  return <mesh geometry={geo} material={mat} frustumCulled={false} renderOrder={2} />
}
