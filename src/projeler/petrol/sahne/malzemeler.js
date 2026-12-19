import { useMemo } from 'react'
import * as THREE from 'three'
import { boyaliMetal, useDoku } from '@cekirdek/araclar/malzeme.js'

// Genel yardımcılar çekirdekte; burada yalnızca Raman Petrol'ün renk paleti var
export { birlestir, boyaliMetal, kutuUV, useDoku } from '@cekirdek/araclar/malzeme.js'

export function useMalzemeler() {
  const boya = useDoku('boya')
  const pas = useDoku('pas')
  return useMemo(() => ({
    boya: boyaliMetal(boya, { renk: '#0d5f63', pas: 0.85 }),
    koyu: boyaliMetal(boya, { renk: '#1d3336', pas: 0.7, toz: 0.65 }),
    uyari: boyaliMetal(boya, { renk: '#e0912a', pas: 0.9 }),
    yazi: boyaliMetal(boya, { renk: '#f3e6cb', pas: 0.5, toz: 0 }),
    beton: boyaliMetal(boya, { renk: '#8d8172', pas: 0.12, toz: 0.8, metalness: 0, roughness: 1.6 }),
    pas: new THREE.MeshStandardMaterial({ map: pas.renk, normalMap: pas.normal, roughnessMap: pas.arm, metalness: 0.3 }),
    celik: new THREE.MeshStandardMaterial({ color: '#b9b4aa', metalness: 1, roughness: 0.32 }),
    petrol: new THREE.MeshPhysicalMaterial({ color: '#0d0703', roughness: 0.12, clearcoat: 1, emissive: '#3a1803', emissiveIntensity: 0.35 }),
    acik: boyaliMetal(boya, { renk: '#cfc3ae', pas: 0.35, toz: 0.6, metalness: 0.1, roughness: 1.35 }),
    isik: new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffb454').multiplyScalar(2.4) }),
    // Kolondaki ürünler: altta koyu ve sıcak, üstte açık ve hafif
    ...Object.fromEntries(['#ffdc7a', '#ef9a22', '#9c4a0c', '#2b1006'].map((r, i) => [`u${i}`, new THREE.MeshStandardMaterial({ color: r, roughness: 0.25, emissive: r, emissiveIntensity: [0.5, 0.5, 0.45, 0.3][i] })])),
    tanker: boyaliMetal(boya, { renk: '#e2d6bf', pas: 0.06, toz: 0.35, metalness: 0.35, roughness: 0.7 }),
    kabin: boyaliMetal(boya, { renk: '#0c666b', pas: 0.12, toz: 0.3, roughness: 0.75 }),
    cam: new THREE.MeshStandardMaterial({ color: '#10181a', roughness: 0.08, metalness: 0.6 }),
    stop: new THREE.MeshBasicMaterial({ color: new THREE.Color('#ff2a12').multiplyScalar(2) }),
    siyah: new THREE.MeshStandardMaterial({ color: '#17130f', metalness: 0.4, roughness: 0.6 }),
  }), [boya, pas])
}

