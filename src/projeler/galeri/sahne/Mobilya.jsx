import { useEffect, useMemo } from 'react'
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

// Galerinin iç mekân düzeni: satış danışmanı masası, müşteri bekleme salonu, karşılama ekleri,
// saksı bitkileri, ahşap çıtalı bölme ve arka showroom park halısı.
// Performans: ~175 parça kurulumda malzeme bazlı tek geometriye birleştirilir (~16 çizim çağrısı).

const GOLGESIZ = new Set(['hali', 'bayHali', 'serit', 'vurgu', 'camMasa', 'toprak', 'ekran', 'abajur'])

function useMobilyaMalzemeleri() {
  return useMemo(() => ({
    ceviz: new THREE.MeshStandardMaterial({ color: '#462e20', roughness: 0.46, metalness: 0.05, envMapIntensity: 0.45 }),
    antrasit: new THREE.MeshStandardMaterial({ color: '#1b1d22', roughness: 0.58, metalness: 0.25, envMapIntensity: 0.45 }),
    deri: new THREE.MeshStandardMaterial({ color: '#1e1d20', roughness: 0.44, metalness: 0.05, envMapIntensity: 0.4 }),
    deriSicak: new THREE.MeshStandardMaterial({ color: '#6b3e26', roughness: 0.48, metalness: 0.04, envMapIntensity: 0.4 }),
    krom: new THREE.MeshStandardMaterial({ color: '#cfd3d9', roughness: 0.22, metalness: 0.88, envMapIntensity: 0.6 }),
    hali: new THREE.MeshStandardMaterial({ color: '#222429', roughness: 0.94, metalness: 0.02, envMapIntensity: 0.12 }),
    bayHali: new THREE.MeshStandardMaterial({ color: '#1c1e23', roughness: 0.9, metalness: 0.04, envMapIntensity: 0.14 }),
    serit: new THREE.MeshStandardMaterial({ color: '#585c64', roughness: 0.45, metalness: 0.35, envMapIntensity: 0.35 }),
    vurgu: new THREE.MeshStandardMaterial({ color: '#b5201b', roughness: 0.45, metalness: 0.15 }),
    camMasa: new THREE.MeshPhysicalMaterial({ color: '#11161d', roughness: 0.08, metalness: 0.05, transparent: true, opacity: 0.62, envMapIntensity: 0.65 }),
    yaprak: new THREE.MeshStandardMaterial({ color: '#24422a', roughness: 0.78, metalness: 0 }),
    yaprakKoyu: new THREE.MeshStandardMaterial({ color: '#18301d', roughness: 0.84, metalness: 0 }),
    govde: new THREE.MeshStandardMaterial({ color: '#3b2b20', roughness: 0.92, metalness: 0 }),
    toprak: new THREE.MeshStandardMaterial({ color: '#201813', roughness: 0.96, metalness: 0 }),
    kagit: new THREE.MeshStandardMaterial({ color: '#e6e4de', roughness: 0.8 }),
    seramik: new THREE.MeshStandardMaterial({ color: '#f0eee8', roughness: 0.25 }),
    ekran: new THREE.MeshBasicMaterial({ color: new THREE.Color('#6ba6dc').multiplyScalar(0.75) }),
    abajur: new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffe4be').multiplyScalar(1.12) }),
  }), [])
}

function mobilyaGeometrileri() {
  const kova = {}
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), s = new THREE.Vector3(1, 1, 1), p = new THREE.Vector3()
  const yigin = [new THREE.Matrix4()]
  const aktif = () => yigin[yigin.length - 1]
  const grup = (pos = [0, 0, 0], rot = [0, 0, 0], fn) => {
    p.set(pos[0], pos[1], pos[2]); e.set(rot[0], rot[1], rot[2]); q.setFromEuler(e)
    m4.compose(p, q, s)
    yigin.push(aktif().clone().multiply(m4))
    fn()
    yigin.pop()
  }
  const ekle = (malz, geo, pos = [0, 0, 0], rot = [0, 0, 0]) => {
    const g = geo.index ? geo.toNonIndexed() : geo
    if (geo.index) geo.dispose()
    // Tüm öznitelikleri eşitle (yalnızca position ve normal; UV gerekmiyor)
    if (g.attributes.uv) g.deleteAttribute('uv')
    p.set(pos[0], pos[1], pos[2]); e.set(rot[0], rot[1], rot[2]); q.setFromEuler(e)
    m4.compose(p, q, s)
    g.applyMatrix4(aktif().clone().multiply(m4))
    ;(kova[malz] ??= []).push(g)
  }
  const kutu = (malz, [w, h, d], pos, rot) => ekle(malz, new THREE.BoxGeometry(w, h, d), pos, rot)
  const sil = (malz, [rt, rb, h, seg = 12, acik = false], pos, rot) => ekle(malz, new THREE.CylinderGeometry(rt, rb, h, seg, 1, acik), pos, rot)
  const duzlem = (malz, [w, h], pos, rot) => ekle(malz, new THREE.PlaneGeometry(w, h), pos, rot)

  const fincan = (pos) => grup(pos, [0, 0, 0], () => {
    sil('seramik', [0.065, 0.055, 0.012, 12], [0, 0.006, 0])
    sil('seramik', [0.038, 0.03, 0.062, 12], [0, 0.042, 0])
  })

  const ofisSandalyesi = (pos, donus = 0, yuksek = true) => grup(pos, [0, donus, 0], () => {
    const sirt = yuksek ? 0.66 : 0.42
    sil('krom', [0.3, 0.32, 0.03, 10], [0, 0.04, 0])
    sil('krom', [0.028, 0.032, 0.38, 10], [0, 0.23, 0])
    kutu('deri', [0.52, 0.09, 0.5], [0, 0.45, 0])
    kutu('deri', [0.5, sirt, 0.08], [0, 0.48 + sirt / 2, -0.22], [-0.1, 0, 0])
    for (const x of [-0.27, 0.27]) {
      kutu('antrasit', [0.04, 0.04, 0.36], [x, 0.59, -0.02])
      kutu('krom', [0.025, 0.14, 0.03], [x, 0.52, -0.1])
    }
  })

  const misafirSandalyesi = (pos, donus = 0) => grup(pos, [0, donus, 0], () => {
    for (const x of [-0.24, 0.24]) {
      kutu('antrasit', [0.03, 0.03, 0.52], [x, 0.02, 0])
      kutu('antrasit', [0.03, 0.42, 0.03], [x, 0.22, 0.24])
      kutu('antrasit', [0.03, 0.42, 0.03], [x, 0.22, -0.24])
      kutu('antrasit', [0.035, 0.035, 0.4], [x, 0.57, -0.02])
    }
    kutu('deriSicak', [0.52, 0.08, 0.48], [0, 0.44, 0])
    kutu('deriSicak', [0.5, 0.42, 0.07], [0, 0.67, -0.22], [-0.12, 0, 0])
  })

  const saksi = (pos, boy = 1) => grup(pos, [0, 0, 0], () => {
    const r = 0.26 * boy, h = 0.52 * boy
    sil('antrasit', [r, r * 0.82, h, 14], [0, h / 2, 0])
    sil('toprak', [r * 0.9, r * 0.9, 0.04, 12], [0, h - 0.02, 0])
    sil('govde', [0.022 * boy, 0.034 * boy, 0.72 * boy, 8], [0, h + 0.34 * boy, 0])
    ekle('yaprak', new THREE.DodecahedronGeometry(0.38 * boy, 1), [0, h + 0.82 * boy, 0])
    ekle('yaprakKoyu', new THREE.DodecahedronGeometry(0.25 * boy, 1), [0.18 * boy, h + 0.62 * boy, 0.12 * boy])
    ekle('yaprakKoyu', new THREE.DodecahedronGeometry(0.26 * boy, 1), [-0.17 * boy, h + 0.66 * boy, -0.1 * boy])
    ekle('yaprak', new THREE.DodecahedronGeometry(0.24 * boy, 1), [0.05 * boy, h + 1.06 * boy, -0.04 * boy])
  })

  // 1) Arka showroom 5 peronlu park halısı + sol kanat 2 peronlu halı (gerçek galeri dizilişi)
  grup([-6.0, 0.012, -25.4], [0, 0, 0], () => {
    kutu('bayHali', [22.6, 0.012, 5.8], [0, 0, 0])
    kutu('vurgu', [22.6, 0.004, 0.06], [0, 0.008, 2.86])
    for (const x of [-11.0, -6.6, -2.2, 2.2, 6.6, 11.0]) kutu('serit', [0.05, 0.004, 5.6], [x, 0.008, 0])
  })
  grup([-16.2, 0.012, -13.8], [0, 0, 0], () => {
    kutu('bayHali', [5.6, 0.012, 10.6], [0, 0, 0])
    kutu('vurgu', [0.06, 0.004, 10.6], [2.76, 0.008, 0])
    for (const z of [-5.2, 0, 5.2]) kutu('serit', [5.4, 0.004, 0.05], [0, 0.008, z])
  })

  // 2) Satış danışmanı ofis masası
  grup([12.4, 0, -6.4], [0, -0.2, 0], () => {
    kutu('ceviz', [2.5, 0.06, 1.05], [0, 0.75, 0])
    kutu('antrasit', [2.3, 0.7, 0.06], [0, 0.37, 0.36])
    kutu('vurgu', [2.1, 0.022, 0.015], [0, 0.62, 0.395])
    for (const x of [-1.18, 1.18]) kutu('antrasit', [0.08, 0.72, 0.98], [x, 0.37, 0])
    kutu('antrasit', [0.58, 0.68, 1.1], [1.48, 0.35, -0.58])
    kutu('ceviz', [0.62, 0.04, 1.14], [1.48, 0.71, -0.58])
    kutu('deri', [0.82, 0.01, 0.44], [-0.1, 0.785, -0.1])
    // Monitör
    grup([-0.12, 0.78, 0.2], [0, 0, 0], () => {
      kutu('krom', [0.24, 0.015, 0.16], [0, 0.01, 0])
      kutu('krom', [0.04, 0.25, 0.03], [0, 0.14, 0.02])
      kutu('antrasit', [0.68, 0.38, 0.025], [0, 0.32, 0])
      duzlem('ekran', [0.64, 0.34], [0, 0.32, -0.014])
    })
    // Dizüstü
    grup([0.66, 0.785, 0.04], [0, -0.32, 0], () => {
      kutu('krom', [0.34, 0.012, 0.24], [0, 0, 0])
      kutu('antrasit', [0.34, 0.22, 0.01], [0, 0.11, 0.11], [-0.2, 0, 0])
      duzlem('ekran', [0.31, 0.19], [0, 0.11, 0.104], [-0.2, 0, 0])
    })
    // Masa lambası
    grup([-0.95, 0.78, 0.15], [0, 0, 0], () => {
      sil('antrasit', [0.09, 0.1, 0.03, 12], [0, 0.015, 0])
      sil('krom', [0.012, 0.012, 0.4, 8], [0, 0.22, 0])
      sil('antrasit', [0.13, 0.16, 0.12, 14], [0.04, 0.42, -0.04], [0, 0, -0.2])
      ekle('abajur', new THREE.CircleGeometry(0.14, 14), [0.04, 0.37, -0.04], [Math.PI / 2, 0, 0])
    })
    kutu('kagit', [0.24, 0.022, 0.32], [-0.78, 0.79, -0.18], [0, 0.14, 0])
    kutu('vurgu', [0.23, 0.014, 0.31], [-0.76, 0.808, -0.17], [0, 0.05, 0])
    fincan([0.36, 0.78, -0.22])
    ofisSandalyesi([-0.1, 0, -0.82], 0.05, true)
    misafirSandalyesi([-0.58, 0, 1.02], Math.PI + 0.12)
    misafirSandalyesi([0.52, 0, 1.02], Math.PI - 0.12)
  })

  // 3) Müşteri bekleme alanı ve ahşap çıtalı bölme
  grup([12.8, 0, -11.6], [0, 0, 0], () => {
    duzlem('hali', [6.8, 5.2], [0, 0.006, 0.2], [-Math.PI / 2, 0, 0])
    // 3'lü deri koltuk
    grup([2.0, 0, -0.1], [0, -Math.PI / 2, 0], () => {
      kutu('deri', [2.4, 0.34, 0.92], [0, 0.24, 0])
      kutu('deri', [2.4, 0.42, 0.22], [0, 0.56, -0.36])
      for (const x of [-1.12, 1.12]) kutu('deri', [0.18, 0.32, 0.84], [x, 0.44, 0.04])
      for (const x of [-1.06, 1.06]) for (const z of [-0.36, 0.36]) sil('krom', [0.02, 0.02, 0.08, 8], [x, 0.04, z])
    })
    // Tekli berjer
    grup([-0.3, 0, -1.85], [0, 0.2, 0], () => {
      kutu('deriSicak', [0.9, 0.34, 0.86], [0, 0.24, 0])
      kutu('deriSicak', [0.9, 0.4, 0.2], [0, 0.56, -0.34])
      for (const x of [-0.4, 0.4]) kutu('deriSicak', [0.14, 0.3, 0.78], [x, 0.43, 0.04])
      for (const x of [-0.36, 0.36]) for (const z of [-0.34, 0.34]) sil('krom', [0.02, 0.02, 0.08, 8], [x, 0.04, z])
    })
    // Orta sehpa
    grup([-0.1, 0, 0.1], [0, 0, 0], () => {
      kutu('ceviz', [1.42, 0.04, 0.82], [0, 0.39, 0])
      kutu('camMasa', [1.32, 0.015, 0.72], [0, 0.415, 0])
      for (const x of [-0.62, 0.62]) for (const z of [-0.32, 0.32]) kutu('antrasit', [0.04, 0.38, 0.04], [x, 0.19, z])
      kutu('kagit', [0.3, 0.022, 0.22], [-0.24, 0.435, 0.06], [0, 0.18, 0])
      fincan([0.26, 0.425, -0.1])
      fincan([0.38, 0.425, 0.12])
    })
    // Lambader
    grup([2.25, 0, -1.85], [0, 0, 0], () => {
      sil('antrasit', [0.2, 0.22, 0.04, 14], [0, 0.02, 0])
      sil('antrasit', [0.018, 0.022, 1.8, 8], [0, 0.92, 0])
      sil('abajur', [0.2, 0.26, 0.32, 16, true], [0, 1.78, 0])
    })
    // Ceviz dikey çıtalı bölme
    grup([0, 0, -3.7], [0, 0, 0], () => {
      kutu('antrasit', [5.8, 0.08, 0.14], [0, 0.04, 0])
      kutu('antrasit', [5.8, 0.08, 0.14], [0, 3.06, 0])
      for (let i = 0; i < 19; i++) kutu('ceviz', [0.075, 2.98, 0.11], [-2.7 + i * 0.3, 1.55, 0])
    })
  })

  // 4) Karşılama bankosu ekleri
  ofisSandalyesi([-12.5, 0, -7.1], 0, false)
  grup([-13.65, 1.105, -5.9], [0, 0, 0], () => {
    sil('antrasit', [0.075, 0.085, 0.024, 12], [0, 0.012, 0])
    sil('krom', [0.01, 0.01, 0.32, 8], [0, 0.18, 0])
    sil('abajur', [0.1, 0.13, 0.12, 12], [0, 0.34, 0])
  })
  grup([-10.0, 0, -5.9], [0, 0.22, 0], () => {
    kutu('antrasit', [0.42, 0.04, 0.34], [0, 0.02, 0])
    kutu('antrasit', [0.05, 1.2, 0.05], [0, 0.62, -0.06])
    for (const y of [0.58, 0.9, 1.2]) {
      grup([0, y, 0.04], [-0.32, 0, 0], () => {
        kutu('antrasit', [0.36, 0.24, 0.02], [0, 0, 0])
        kutu('kagit', [0.28, 0.2, 0.012], [0, 0.02, 0.018])
      })
    }
  })

  // 5) İç mekân saksı bitkileri
  saksi([-5.4, 0, -2.2], 0.95)
  saksi([5.4, 0, -2.2], 0.95)
  saksi([-17.8, 0, -3.2], 1.25)
  saksi([-15.2, 0, -6.1], 1.0)
  saksi([17.5, 0, -3.2], 1.25)
  saksi([17.3, 0, -14.7], 1.15)

  return Object.entries(kova).map(([ad, liste]) => {
    const birlesik = mergeGeometries(liste, false)
    liste.forEach((g) => g.dispose())
    return [ad, birlesik]
  })
}

export default function Mobilya({ golge }) {
  const m = useMobilyaMalzemeleri()
  const parcalar = useMemo(mobilyaGeometrileri, [])
  useEffect(() => () => {
    parcalar.forEach(([, g]) => g.dispose())
    Object.values(m).forEach((mat) => mat.dispose())
  }, [parcalar, m])

  return (
    <group matrixAutoUpdate={false}>
      {parcalar.map(([ad, geo]) => (
        <mesh
          key={ad}
          geometry={geo}
          material={m[ad]}
          castShadow={golge && !GOLGESIZ.has(ad)}
          receiveShadow={!GOLGESIZ.has(ad)}
          matrixAutoUpdate={false}
        />
      ))}
    </group>
  )
}
