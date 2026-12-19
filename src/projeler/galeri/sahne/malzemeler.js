import { useMemo } from 'react'
import * as THREE from 'three'

// Genel model yardımcısı çekirdekte (parçaları grup ve malzemeye göre birleştirir)
export { birlestir } from '@cekirdek/araclar/malzeme.js'

const parlak = (renk, guc) => new THREE.MeshBasicMaterial({ color: new THREE.Color(renk).multiplyScalar(guc) })
// Saydam yüzeyler derinlik yazmaz ki arkalarındaki parçalar kesilmesin
const saydam = (renk, opaklik, ek = {}) => new THREE.MeshStandardMaterial({ color: renk, roughness: 0.04, metalness: 0.9, transparent: true, opacity: opaklik, depthWrite: false, ...ek })

// Yekar Auto'nun renk paleti. Sculta modellerindeki malzeme adları bu anahtarlarla eşleşir.
// Bina, platform ve liftte doku yok: renkler buradan gelir. Araçların malzemeleri aracMalzemesi() ile uyarlanır.
export function useMalzemeler() {
  return useMemo(() => ({
    cam: saydam('#0a0f14', 0.42),
    cephe: saydam('#0d151f', 0.24, { side: THREE.DoubleSide }),
    ic: new THREE.MeshStandardMaterial({ color: '#3a332d', roughness: 0.85 }),
    krom: new THREE.MeshStandardMaterial({ color: '#dfe2e6', metalness: 1, roughness: 0.16 }),
    siyah: new THREE.MeshStandardMaterial({ color: '#111214', metalness: 0.3, roughness: 0.6 }),
    ekran: parlak('#3f8fdc', 0.72),
    beyaz: new THREE.MeshStandardMaterial({ color: '#f1f1ee', roughness: 0.5 }),
    kayit: new THREE.MeshStandardMaterial({ color: '#2b2e33', metalness: 0.7, roughness: 0.35 }),
    kaplama: new THREE.MeshStandardMaterial({ color: '#16191e', metalness: 0.45, roughness: 0.45 }),
    duvar: new THREE.MeshStandardMaterial({ color: '#b4b0a8', roughness: 0.92 }),
    zemin: new THREE.MeshStandardMaterial({ color: '#2f3034', metalness: 0.25, roughness: 0.16 }),
    beton: new THREE.MeshStandardMaterial({ color: '#47484c', roughness: 0.95 }),
    isik: parlak('#fff1d8', 1.02),
    tabela: parlak('#f5f5f2', 0.95),
    vurgu: parlak('#e52418', 0.96),
    uyari: new THREE.MeshStandardMaterial({ color: '#e8b21a', roughness: 0.5 }),
    lift: new THREE.MeshStandardMaterial({ color: '#b3141a', metalness: 0.3, roughness: 0.45 }),
    platform: new THREE.MeshStandardMaterial({ color: '#141519', metalness: 0.6, roughness: 0.22 }),
    koyu: new THREE.MeshStandardMaterial({ color: '#2a2b2f', metalness: 0.3, roughness: 0.6 }),
  }), [])
}

// Işık saçan ya da saydam malzemeler gölge düşürmez
export const GOLGESIZ = new Set(['ekran', 'isik', 'tabela', 'vurgu', 'cam', 'cephe'])

// --- Gerçek araç modellerinin malzemeleri (adlar Blender'da verildi: modeller/blender/OKUBENI.md) ---
// Parlak noktalar 1'in üstüne çıkınca parlama (bloom) başlar; farlar ve stoplar bunun hemen üstünde tutulur.
const KOPYALA = ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'aoMap', 'aoMapIntensity', 'emissiveMap', 'alphaMap', 'roughness', 'metalness', 'side', 'transparent', 'opacity', 'alphaTest', 'vertexColors']
function fiziksel(m, ek) {
  const p = new THREE.MeshPhysicalMaterial({ name: m.name })
  for (const k of KOPYALA) if (m[k] !== undefined) p[k] = m[k]
  p.color.copy(m.color); p.emissive.copy(m.emissive); p.normalScale.copy(m.normalScale)
  return Object.assign(p, ek)
}
const camMalzeme = (opaklik) => new THREE.MeshPhysicalMaterial({
  color: '#030508', metalness: 0.04, roughness: 0.04, clearcoat: 0.65, clearcoatRoughness: 0.05, transparent: true, opacity: opaklik, depthWrite: false, envMapIntensity: 0.62,
})

// Modelden gelen malzemeyi sahneye uyarlar: patlamayan, gölgeli ve yüksek kontrastlı gerçekçi otomotiv yüzeyi.
export function aracMalzemesi(m) {
  const ad = m.name.replace(/\.\d+$/, '')
  if (ad === 'boya') {
    const p = fiziksel(m, { metalness: 0.52, roughness: 0.28, clearcoat: 0.82, clearcoatRoughness: 0.08, envMapIntensity: 0.62, emissive: new THREE.Color(0x000000), emissiveIntensity: 0 })
    const hsl = { h: 0, s: 0, l: 0 }
    p.color.getHSL(hsl)
    // Beyaz boya (BMW M8) patlamasın diye gerçekçi sedef beyazına indirilir; kromatik boyalara derinlik verilir
    if (hsl.s < 0.1 && hsl.l > 0.78) p.color.multiplyScalar(0.76)
    else if (hsl.s > 0.15) p.color.setHSL(hsl.h, Math.min(1, hsl.s * 1.1), hsl.l * 0.94)
    return p
  }
  // Tek dokulu araçlarda (G-Class, SLR) lastikler mat siyah kalsın diye cila düşük tutulur, gövde derinliği korunur
  if (ad === 'atlas') return fiziksel(m, { metalness: 0.18, roughness: 0.46, clearcoat: 0.14, clearcoatRoughness: 0.26, envMapIntensity: 0.52, emissive: new THREE.Color(0x000000), emissiveIntensity: 0 })
  if (ad === 'cam') return camMalzeme(0.84)
  if (ad === 'cam_ic') return camMalzeme(0.45)
  if (ad === 'golge') return new THREE.MeshBasicMaterial({ name: ad, map: m.map, color: 0x000000, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 })
  if (ad === 'far' || ad === 'stop') {
    const k = m.clone()
    k.emissive.set(ad === 'far' ? '#fff3e0' : '#ff2214')
    k.userData.isik = ad === 'far' ? 0.95 : 0.8
    k.emissiveIntensity = k.userData.isik
    return k
  }
  const k = m.clone()
  if (k.roughness !== undefined) k.roughness = Math.max(k.roughness, 0.22)
  if (k.envMapIntensity !== undefined) k.envMapIntensity = 0.56
  return k
}
