import { useMemo } from 'react'
import * as THREE from 'three'
import { useTexture } from '@react-three/drei'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

// Projelerin ortak kullanabileceği malzeme ve model yardımcıları.
// Doku adlandırması: public/textures/<ad>-renk.webp, <ad>-normal.webp, <ad>-arm.webp

// Boyalı metal: dokudaki pas olduğu gibi kalır, boyalı yüzey verilen renge çevrilir.
// Alt kısımlara zeminden kalkan toz biner.
export function boyaliMetal(doku, { renk, pas = 1, toz = 0.5, metalness = 0.15, roughness = 1, normal = 0.6 }) {
  const m = new THREE.MeshStandardMaterial({
    map: doku.renk, normalMap: doku.normal, roughnessMap: doku.arm, aoMap: doku.arm,
    metalness, roughness, normalScale: new THREE.Vector2(normal, normal),
  })
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { uBoya: { value: new THREE.Color(renk) }, uPas: { value: pas }, uToz: { value: toz } })
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nvarying float vYuk;')
      .replace('#include <project_vertex>', '#include <project_vertex>\nvYuk = (modelMatrix * vec4(transformed, 1.0)).y;')
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying float vYuk; uniform vec3 uBoya; uniform float uPas; uniform float uToz; float gPas;')
      .replace('#include <map_fragment>', `
        vec3 t = texture2D(map, vMapUv).rgb;
        float mx = max(t.r, max(t.g, t.b)), mn = min(t.r, min(t.g, t.b));
        float doy = (mx - mn) / max(mx, 0.001);
        // Pas yalnızca dokunun en doygun lekelerinde ve geniş ölçekli bir maskenin izin verdiği yerde
        float yer = texture2D(map, vMapUv * 0.23 + 0.17).b;
        gPas = smoothstep(0.7, 0.95, doy) * smoothstep(0.3, 0.1, yer) * uPas;
        float isik = dot(t, vec3(0.3, 0.5, 0.2));
        vec3 boya = uBoya * mix(0.8, 1.12, smoothstep(0.1, 0.7, isik));
        vec3 govde = mix(boya, t * 0.75, gPas);
        float tz = uToz * (1.0 - smoothstep(0.1, 2.2, vYuk)) * step(-0.4, vYuk) * smoothstep(0.05, 0.6, isik);
        diffuseColor.rgb = mix(govde, vec3(0.40, 0.27, 0.17), tz * 0.7);`)
      .replace('#include <roughnessmap_fragment>', `float roughnessFactor = roughness * mix(0.42, 0.9, max(gPas, 0.0)) * mix(0.8, 1.2, texture2D(roughnessMap, vRoughnessMapUv).g);`)
  }
  return m
}

// Metre cinsinden kutu izdüşümü: modelde UV olmadığı için dokuyu yüzeyin baktığı yöne göre yatırır
export function kutuUV(geo, metre, kayma) {
  const g = geo.index ? geo.toNonIndexed() : geo
  const { position: p, normal: n } = g.attributes
  const uv = new Float32Array(p.count * 2)
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3()
  for (let i = 0; i < p.count; i += 3) {
    a.fromBufferAttribute(p, i); b.fromBufferAttribute(p, i + 1); c.fromBufferAttribute(p, i + 2)
    b.sub(a); c.sub(a); b.cross(c)
    const x = Math.abs(b.x), y = Math.abs(b.y), z = Math.abs(b.z)
    for (let k = i; k < i + 3; k++) {
      const [u, v] = x > y && x > z ? [p.getZ(k), p.getY(k)] : y > z ? [p.getX(k), p.getZ(k)] : [p.getX(k), p.getY(k)]
      uv[k * 2] = u / metre + kayma * 0.37
      uv[k * 2 + 1] = v / metre + kayma * 0.61
    }
  }
  const out = new THREE.BufferGeometry()
  out.setAttribute('position', p)
  out.setAttribute('normal', n)
  out.setAttribute('uv', new THREE.BufferAttribute(uv, 2))
  return out
}

export function useDoku(ad, tekrar) {
  const t = useTexture({ renk: `/textures/${ad}-renk.webp`, normal: `/textures/${ad}-normal.webp`, arm: `/textures/${ad}-arm.webp` })
  return useMemo(() => {
    Object.values(t).forEach((d) => {
      d.wrapS = d.wrapT = THREE.RepeatWrapping
      d.anisotropy = 4
      if (tekrar) d.repeat.set(tekrar, tekrar)
      d.needsUpdate = true
    })
    t.renk.colorSpace = THREE.SRGBColorSpace
    return t
  }, [t, tekrar])
}

// Sıkıştırılmış modelin 16 bitlik verisini işlenebilir ondalık sayılara açar
function ac(geo) {
  const g = new THREE.BufferGeometry()
  for (const ad of ['position', 'normal']) {
    const a = geo.attributes[ad], d = new Float32Array(a.count * 3)
    for (let i = 0; i < a.count; i++) { d[i * 3] = a.getX(i); d[i * 3 + 1] = a.getY(i); d[i * 3 + 2] = a.getZ(i) }
    g.setAttribute(ad, new THREE.BufferAttribute(d, 3))
  }
  return g.setIndex(geo.index)
}

// Modelin yüzlerce parçasını hareket grubu ve malzemeye göre birleştirir; çizim çağrısı onlarca kat azalır
export function birlestir(scene, metre) {
  const kova = {}
  scene.updateMatrixWorld(true)
  scene.traverse((o) => {
    if (!o.isMesh) return
    const ad = [o.name, o.parent?.name].find((n) => n?.includes('__'))
    const [g, m, no] = ad.split('__')
    const geo = kutuUV(ac(o.geometry).applyMatrix4(o.matrixWorld), m === 'pas' ? metre / 2 : metre, parseInt(no) || 0)
    ;((kova[g] ??= {})[m] ??= []).push(geo)
  })
  return Object.fromEntries(Object.entries(kova).map(([g, ms]) => [g, Object.entries(ms).map(([m, l]) => [m, mergeGeometries(l)])]))
}
