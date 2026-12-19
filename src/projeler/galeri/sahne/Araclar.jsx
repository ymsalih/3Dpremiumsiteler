import { forwardRef, useEffect, useImperativeHandle, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useFrame, useThree } from '@react-three/fiber'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { useModel } from './yukleyici.js'
import { ARAC, LIFT, PLATFORM } from './olcu.js'
import { ARKA_ARACLAR, CIKIS_ACI, CIKIS_BOY, FERRARI, VITRIN_ACI, canli, pisttenLifte, sahneyeGelis, yol, yolda } from './kamera.js'
import { aracMalzemesi } from './malzemeler.js'
import { motorCalistir, titTit } from './ses.js'

// Sembolik showroom araçları:
// - Ferrari SF90 XX döner pistte tek başına sergilenir (tam 360° dönüş), sonra ekspertiz liftine sürer ve gece caddesine çıkar.
// - Kapı açılırken ve garaj çıkışında çift selektör ışığı + "tit-tit" kilit açma sesi çalışır.
// - Diğer 6 araç (BMW M8, G-Class, SLR McLaren, Yeşil SUV, sol kanat coupé'lar) arka ve sol showroomda düzenli sergilenir.

const TEKER = /^teker_(on|arka)_(sol|sag)$/
const ON_TEKER = /^teker_on_(sol|sag)$/
const DOKU_ALAN = ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'aoMap', 'emissiveMap']
const SABIT_IC_ATLA = new Set(['seats', 'leather_grey', 'BMW_M8RewardRecycled_2020InteriorA_Material'])
const kutu = new THREE.Box3(), farKutu = new THREE.Box3(), v = new THREE.Vector3()

// Kuantize GLB özniteliklerini Float32'ye açıp dünya matrisini uygulayarak araç parçalarını malzeme başına tek mesh'te birleştirir.
// tekerKoru=true ise teker_* düğümleri hareketli kalır, yalnızca gövde + kapılar birleştirilir (Ferrari'de ~27 çizim çağrısı tasarrufu).
function govdeBirlestir(kok, { tekerKoru = false, golge = false } = {}) {
  kok.updateMatrixWorld(true)
  const kovalar = new Map()
  const tekerKokler = new Set()
  const tekerler = [], onTekerler = []
  if (tekerKoru) {
    kok.traverse((o) => {
      if (TEKER.test(o.name) && !TEKER.test(o.parent?.name)) {
        tekerKokler.add(o)
        o.rotation.order = 'YXZ'
        tekerler.push(o)
        if (ON_TEKER.test(o.name)) onTekerler.push(o)
      }
    })
  }
  const tekerIcinde = (o) => {
    for (let p = o; p; p = p.parent) if (tekerKokler.has(p)) return true
    return false
  }
  const golgeDuzlemler = []
  kok.traverse((o) => {
    if (!o.isMesh || !o.geometry || !o.material) return
    if (tekerKoru && tekerIcinde(o)) return
    const ad = o.material.name.replace(/\.\d+$/, '')
    if (ad === 'golge') { golgeDuzlemler.push(o); return }
    if (!golge && SABIT_IC_ATLA.has(ad)) return
    const g0 = o.geometry
    const g = g0.index ? g0.toNonIndexed() : g0.clone()
    for (const [k, attr] of Object.entries(g.attributes)) {
      if (!(attr.array instanceof Float32Array)) {
        const arr = new Float32Array(attr.count * attr.itemSize)
        const s = attr.normalized
          ? (attr.array instanceof Uint16Array ? 1 / 65535 : attr.array instanceof Int16Array ? 1 / 32767 : attr.array instanceof Uint8Array ? 1 / 255 : attr.array instanceof Int8Array ? 1 / 127 : 1)
          : 1
        for (let i = 0; i < arr.length; i++) arr[i] = attr.array[i] * s
        g.setAttribute(k, new THREE.BufferAttribute(arr, attr.itemSize))
      }
    }
    if (g.attributes.tangent) g.deleteAttribute('tangent')
    g.applyMatrix4(o.matrixWorld)
    const imza = Object.keys(g.attributes).sort().join(',')
    const icParca = ad.startsWith('PLASTIC_INT')
    const cast = golge && !icParca && ad !== 'cam' && ad !== 'cam_ic'
    const recv = golge && !icParca
    const anahtar = `${o.material.uuid}|${imza}|${cast ? 1 : 0}|${recv ? 1 : 0}`
    let kova = kovalar.get(anahtar)
    if (!kova) { kova = { mat: o.material, geolar: [], cast, recv }; kovalar.set(anahtar, kova) }
    kova.geolar.push(g)
  })
  const birlesik = new THREE.Group()
  for (const o of golgeDuzlemler) {
    const m = new THREE.Mesh(o.geometry, o.material)
    m.applyMatrix4(o.matrixWorld)
    m.renderOrder = -1
    m.matrixAutoUpdate = false
    m.updateMatrix()
    birlesik.add(m)
  }
  for (const { mat, geolar, cast, recv } of kovalar.values()) {
    const merged = geolar.length === 1 ? geolar[0] : mergeGeometries(geolar, false)
    if (geolar.length > 1) geolar.forEach((g) => g.dispose())
    if (!merged) continue
    const m = new THREE.Mesh(merged, mat)
    m.castShadow = cast
    m.receiveShadow = recv
    m.matrixAutoUpdate = false
    m.updateMatrix()
    birlesik.add(m)
  }
  // Hareketli araçlarda (Ferrari) 4 teker düğümünü dünya dönüşümüyle koruyarak ekle
  for (const t of tekerKokler) {
    const pos = new THREE.Vector3(), quat = new THREE.Quaternion(), scl = new THREE.Vector3()
    t.matrixWorld.decompose(pos, quat, scl)
    t.position.copy(pos)
    t.quaternion.copy(quat)
    t.scale.copy(scl)
    t.rotation.order = 'YXZ'
    birlesik.add(t)
  }
  if (!tekerKoru) {
    birlesik.matrixAutoUpdate = false
    birlesik.updateMatrix()
  }
  return { k: birlesik, tekerler, onTekerler }
}

// Çift selektör için hafif anamorfik far parıltısı ve yumuşak koni huzme dokusu (harici görsel gerektirmez)
let _pariltiDoku = null
let _huzmeDoku = null
function pariltiDokusu() {
  if (_pariltiDoku || typeof document === 'undefined') return _pariltiDoku
  const c = document.createElement('canvas')
  c.width = 128; c.height = 128
  const ctx = c.getContext('2d')
  const r = ctx.createRadialGradient(64, 64, 1, 64, 64, 62)
  r.addColorStop(0, 'rgba(255,255,255,1)')
  r.addColorStop(0.18, 'rgba(255,246,225,0.88)')
  r.addColorStop(0.45, 'rgba(255,224,175,0.28)')
  r.addColorStop(1, 'rgba(255,210,150,0)')
  ctx.fillStyle = r
  ctx.fillRect(0, 0, 128, 128)
  // İnce yatay optik çizgi (gerçek LED far parlaması hissi)
  const h = ctx.createLinearGradient(0, 64, 128, 64)
  h.addColorStop(0, 'rgba(255,244,218,0)')
  h.addColorStop(0.32, 'rgba(255,248,232,0.36)')
  h.addColorStop(0.5, 'rgba(255,255,255,0.85)')
  h.addColorStop(0.68, 'rgba(255,248,232,0.36)')
  h.addColorStop(1, 'rgba(255,244,218,0)')
  ctx.fillStyle = h
  ctx.fillRect(0, 60, 128, 8)
  _pariltiDoku = new THREE.CanvasTexture(c)
  _pariltiDoku.colorSpace = THREE.SRGBColorSpace
  return _pariltiDoku
}
function huzmeDokusu() {
  if (_huzmeDoku || typeof document === 'undefined') return _huzmeDoku
  const c = document.createElement('canvas')
  c.width = 8; c.height = 64
  const ctx = c.getContext('2d')
  // ConeGeometry UV: v=1 (tepe / far ucu) → v=0 (uzak uç, sıfıra erir)
  const g = ctx.createLinearGradient(0, 0, 0, 64)
  g.addColorStop(0, 'rgba(255,248,232,0.95)')
  g.addColorStop(0.28, 'rgba(255,235,198,0.42)')
  g.addColorStop(0.7, 'rgba(255,222,175,0.08)')
  g.addColorStop(1, 'rgba(255,215,160,0)')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, 8, 64)
  _huzmeDoku = new THREE.CanvasTexture(c)
  _huzmeDoku.colorSpace = THREE.SRGBColorSpace
  return _huzmeDoku
}

// --- Tek bir araç. ref ile: teker(donme, direksiyon), golge(0..1), far(0..1), selektor(0..1) ---
export const GercekArac = forwardRef(function GercekArac({ a, golge = false, far = 0.35, uzak = false, boyaRenk, selektorlu = false }, ref) {
  const { scene } = useModel(`/models/arac-${a.no}${uzak ? '-uzak' : ''}.glb`)
  const gl = useThree((s) => s.gl)
  const p = useMemo(() => {
    const aniso = Math.min(8, gl.capabilities.getMaxAnisotropy())
    const k = scene.clone(true)
    const tekerler = [], onTekerler = [], golgeler = [], isiklar = []
    const matKopya = new Map()
    k.traverse((o) => {
      if (golge && TEKER.test(o.name) && !TEKER.test(o.parent?.name)) {
        o.rotation.order = 'YXZ'
        tekerler.push(o)
        if (ON_TEKER.test(o.name)) onTekerler.push(o)
      }
      if (!o.isMesh) return
      let m = matKopya.get(o.material)
      if (!m) {
        m = aracMalzemesi(o.material)
        const ad = m.name.replace(/\.\d+$/, '')
        if (boyaRenk && ad === 'boya') m.color.set(boyaRenk)
        for (const alan of DOKU_ALAN) {
          const t = m[alan]
          if (t && t.anisotropy < aniso) { t.anisotropy = aniso; t.needsUpdate = true }
        }
        if (ad === 'golge') golgeler.push(m)
        if (m.userData.isik) {
          m.emissiveIntensity = m.userData.isik * far
          isiklar.push(m)
        }
        matKopya.set(o.material, m)
      }
      o.material = m
      const ad = m.name.replace(/\.\d+$/, '')
      if (ad === 'golge') { o.renderOrder = -1; return }
      // Kabin içindeki küçük plastik parçalar dış gölgeyi etkilemez: gölge geçişinden düşürülür
      const icParca = ad.startsWith('PLASTIC_INT')
      o.castShadow = golge && !icParca && ad !== 'cam' && ad !== 'cam_ic'
      o.receiveShadow = golge && !icParca
    })
    k.updateMatrixWorld(true)
    kutu.makeEmpty()
    k.traverse((o) => { if (o.isMesh && o.material.name !== 'golge') kutu.expandByObject(o) })
    kutu.getCenter(v)
    k.position.set(-v.x, -kutu.min.y, -v.z)
    k.updateMatrixWorld(true)

    // Selektörlü araçta (Ferrari) sol ve sağ LED farların tam konumunu bulup parıltı + huzme ekle
    let selGrup = null, selPariltiMat = null, selHuzmeMat = null
    if (selektorlu) {
      farKutu.makeEmpty()
      k.traverse((o) => {
        if (o.isMesh && o.material?.name?.replace(/\.\d+$/, '') === 'far') farKutu.expandByObject(o)
      })
      const fx = farKutu.isEmpty() ? 2.05 : farKutu.max.x + 0.04
      const fy = farKutu.isEmpty() ? 0.62 : (farKutu.min.y + farKutu.max.y) * 0.5
      const fz = farKutu.isEmpty() ? 0.72 : Math.max(0.55, farKutu.max.z * 0.86)
      selGrup = new THREE.Group()
      selGrup.visible = false
      selPariltiMat = new THREE.SpriteMaterial({
        map: pariltiDokusu(),
        color: '#fff6e4',
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
      selHuzmeMat = new THREE.MeshBasicMaterial({
        map: huzmeDokusu(),
        color: '#ffe9c4',
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
      })
      const huzmeGeo = new THREE.ConeGeometry(0.95, 3.6, 16, 1, true)
      huzmeGeo.rotateZ(Math.PI / 2)
      huzmeGeo.translate(1.85, 0, 0)
      for (const yon of [-1, 1]) {
        const sp = new THREE.Sprite(selPariltiMat)
        sp.position.set(fx, fy, fz * yon)
        sp.scale.set(1.55, 0.85, 1)
        selGrup.add(sp)
        const koni = new THREE.Mesh(huzmeGeo, selHuzmeMat)
        koni.position.set(fx, fy - 0.02, fz * yon)
        koni.rotation.z = -0.08
        selGrup.add(koni)
      }
    }

    const birlesik = govdeBirlestir(k, { tekerKoru: golge || selektorlu, golge })
    return {
      k: birlesik.k,
      tekerler: birlesik.tekerler,
      onTekerler: birlesik.onTekerler,
      golgeler,
      isiklar,
      selGrup,
      selPariltiMat,
      selHuzmeMat,
      son: { far, sel: 0 },
    }
  }, [scene, gl, golge, far, boyaRenk, selektorlu])

  useImperativeHandle(ref, () => ({
    teker: (donme, direksiyon = 0) => {
      p.tekerler.forEach((t) => { t.rotation.z = donme })
      p.onTekerler.forEach((t) => { t.rotation.y = direksiyon })
    },
    golge: (g) => p.golgeler.forEach((m) => { m.opacity = g }),
    far: (f) => {
      if (Math.abs(f - p.son.far) < 1e-3) return
      p.son.far = f
      p.isiklar.forEach((m) => { m.emissiveIntensity = m.userData.isik * f })
    },
    selektor: (s) => {
      if (!p.selGrup || Math.abs(s - p.son.sel) < 1e-3) return
      p.son.sel = s
      const acik = s > 0.01
      p.selGrup.visible = acik
      if (acik) {
        p.selPariltiMat.opacity = Math.min(1, s * 0.95)
        p.selHuzmeMat.opacity = Math.min(0.24, s * 0.18)
        const olcek = 0.72 + s * 0.62
        p.selGrup.children.forEach((c) => { if (c.isSprite) c.scale.set(1.55 * olcek, 0.85 * olcek, 1) })
      }
    },
  }), [p])

  return (
    <>
      <primitive object={p.k} />
      {p.selGrup && <primitive object={p.selGrup} />}
    </>
  )
})

// Pistte saat yönünde tam 360° + ekspertiz yönüne hizalanma toplam açısı
export const FERRARI_DONUS = -Math.PI * 2 + (CIKIS_ACI - VITRIN_ACI) - Math.PI * 2 + Math.PI * 2
// VITRIN_ACI (-0.785) → saat yönünde tam tur (-2π) + çıkış açısına (0.58) denk açı (-5.703) = toplam -4.918 rad
const PIST_TOPLAM_ACI = CIKIS_ACI - Math.PI * 2 - VITRIN_ACI

// Çift selektör (kilit açma) ışık eğrisi: 0..0.62 sn arasında iki net, sinematik parlayış
function selektorGuc(t) {
  if (t < 0 || t > 0.62) return 0
  if (t < 0.11) return Math.sin((t / 0.11) * Math.PI)
  if (t < 0.22) return 0
  if (t < 0.37) return Math.sin(((t - 0.22) / 0.15) * Math.PI) * 1.15
  return Math.max(0, 1 - (t - 0.37) / 0.25) * 0.28
}

// --- Showroom araç filosu: Ferrari kapı açılırken V8 motor sesi + selektörle piste gelir; 7 araç arka ve sol showroomda düzenli sergide ---
export function Filo({ golge, isik, dur }) {
  const ferrariGrup = useRef()
  const ferrariRef = useRef()
  const sel = useRef({ kapi: false, garaj: false, t: -1, motorT: -1, sabit: 0 }).current

  useEffect(() => {
    if (!import.meta.env.DEV) return
    window.__selektor = (guc = 1) => { sel.sabit = guc; sel.t = guc > 0 ? 0.295 : -1 }
    return () => { delete window.__selektor }
  }, [sel])

  useFrame((_, dt) => {
    const g = ferrariGrup.current, ref = ferrariRef.current
    if (!g) return
    const olcu = ARAC[FERRARI.no]
    const r = olcu.r, aks = olcu.on - olcu.arka
    const gelis = canli.gelis
    const vitrinDon = canli.vitrinDon
    const gecis = canli.gecis
    const lift = yol.lift ?? 0
    const cikis = yol.cikis ?? 0
    const kapi = yol.kapi ?? 0
    const garaj = yol.garaj ?? 0
    const l = isik.current
    const adim = Math.min(dt, 0.05)

    // 1) Kapı açılmaya başlarken: yalnızca çalıştırma anında derin V8 motor kükremesi + gövde titremesi,
    // 0.36 sn sonra çift selektör patlar ve ses kendi süresi (~1.85 sn) bitince tamamen durur
    if (kapi > 0.14 && !sel.kapi && gecis < 0.1) {
      sel.kapi = true
      sel.motorT = 0
      sel.t = -0.36
      if (!dur) motorCalistir()
    } else if (kapi < 0.04) {
      sel.kapi = false
    }
    // 2) Garaj açılırken çift selektör + "tit-tit" kilit açma sesi
    if (garaj > 0.45 && !sel.garaj && cikis < 0.05) {
      sel.garaj = true
      sel.t = 0
      if (!dur) titTit()
    } else if (garaj < 0.1) {
      sel.garaj = false
    }

    let flas = sel.sabit || 0
    if (!sel.sabit && sel.t > -0.9) {
      flas = sel.t >= 0 ? selektorGuc(sel.t) : 0
      sel.t += adim
      if (sel.t > 0.64) sel.t = -1
    }
    let titreme = 0
    if (sel.motorT >= 0) {
      const m = sel.motorT
      // Marş ve gaz verme anında hissedilen gerçekçi V8 gövde titremesi (0..1.2 sn)
      const zarf = m < 0.24 ? m / 0.24 : Math.max(0, 1 - (m - 0.24) / 0.96)
      titreme = zarf * (m > 0.22 && m < 0.55 ? 1.35 : 0.7)
      sel.motorT += adim
      if (sel.motorT > 1.25) sel.motorT = -1
    }

    // 1) Final: Ferrari garajdan çıkıp gece caddesinde ilerliyor
    if (cikis > 0.0005) {
      const s = cikis * CIKIS_BOY
      const [x, z, aci, direksiyon] = yolda(s)
      g.position.set(x, 0, z)
      g.rotation.set(0, aci, 0, 'YXZ')
      ref?.teker(-s / r, direksiyon)
      ref?.golge(1)
      ref?.far(1.4)
      ref?.selektor(0)
      if (l) {
        l.position.set(x + Math.cos(aci) * 5.2, 1.15, z - Math.sin(aci) * 5.2)
        l.intensity = 28
      }
      return
    }

    // 2) Ekspertiz: Ferrari lift üzerinde yükselip iniyor
    if (gecis >= 0.999) {
      const h = lift * LIFT.kalkis
      g.position.set(LIFT.x, h, LIFT.z)
      g.rotation.set(0, 0, 0, 'YXZ')
      ref?.teker(0, 0)
      ref?.golge(Math.max(0, 1 - lift * 4))
      ref?.far(0.85 + flas * 3.8)
      ref?.selektor(flas)
      if (l) {
        if (flas > 0.02) {
          l.position.set(LIFT.x + 2.8, h + 0.85, LIFT.z)
          l.intensity = 10 + flas * 26
        } else {
          l.position.set(LIFT.x - 2.5, 4.5, LIFT.z + 3)
          l.intensity = 10
        }
      }
      return
    }

    // 3) Pistten ekspertiz liftine sakin ve tamamen ileri sürüş
    if (gecis > 0.001) {
      const k = pisttenLifte(gecis, aks)
      g.position.set(k.x, k.y, k.z)
      g.rotation.set(0, k.aci, k.egim, 'YXZ')
      ref?.teker(-k.mesafe / r, k.direksiyon)
      ref?.golge(gecis < 0.25 ? 0.6 : 1)
      ref?.far(1.25)
      ref?.selektor(0)
      if (l) {
        l.position.set(LIFT.x - 2.5, 4.5, LIFT.z + 3)
        l.intensity = 8
      }
      return
    }

    // 4) Giriş: Kapı açılırken Ferrari motorunu çalıştırıp selektör atarak döner piste sürer
    if (gelis < 0.999) {
      const k = sahneyeGelis(gelis, aks)
      const vibY = titreme > 0 ? Math.sin((sel.motorT || 0) * 96) * 0.0042 * titreme : 0
      const vibX = titreme > 0 ? Math.sin((sel.motorT || 0) * 78) * 0.0032 * titreme : 0
      g.position.set(k.x, k.y + vibY, k.z)
      g.rotation.set(vibX, k.aci, k.egim, 'YXZ')
      ref?.teker(-k.mesafe / r, k.direksiyon)
      ref?.golge(1)
      const surusFar = gelis > 0.02 ? 1.3 : 0.72
      ref?.far(surusFar + flas * 4.2)
      ref?.selektor(flas)
      if (l) {
        if (flas > 0.02 || gelis > 0.02) {
          l.position.set(k.x + Math.cos(k.aci) * 3.1, k.y + 0.88, k.z - Math.sin(k.aci) * 3.1)
          l.intensity = (gelis > 0.02 ? 11 : 0) + flas * 28
        } else {
          l.position.set(LIFT.x - 2.5, 4.5, LIFT.z + 3)
          l.intensity = 7
        }
      }
      return
    }

    // 5) Vitrin: Ferrari döner pistte saat yönünde tam tur dönüyor
    const aci = VITRIN_ACI + PIST_TOPLAM_ACI * vitrinDon
    g.position.set(PLATFORM.x, PLATFORM.ust, PLATFORM.z)
    g.rotation.set(0, aci, 0, 'YXZ')
    ref?.teker(0, 0)
    ref?.golge(1)
    ref?.far(0.95 + flas * 4.2)
    ref?.selektor(flas)
    if (l) {
      if (flas > 0.02) {
        l.position.set(PLATFORM.x + Math.cos(aci) * 3.0, 0.88, PLATFORM.z - Math.sin(aci) * 3.0)
        l.intensity = flas * 28
      } else {
        l.position.set(LIFT.x - 2.5, 4.5, LIFT.z + 3)
        l.intensity = 7
      }
    }
  })

  return (
    <>
      <group ref={ferrariGrup}>
        <GercekArac ref={ferrariRef} a={FERRARI} golge={golge} far={0.95} selektorlu />
      </group>
      {/* Arka (5 peron: SLR, G-Class, beyaz M8, yeşil SUV, Raptor R) ve sol showroomdaki 7 sabit araç */}
      {ARKA_ARACLAR.map((a, idx) => (
        <group key={`${a.no}-${idx}`} position={[a.x, 0, a.z]} rotation-y={a.aci}>
          <GercekArac a={a} golge={false} far={0.32} uzak={!!a.uzak} boyaRenk={a.boyaRenk} />
        </group>
      ))}
    </>
  )
}

useModel.preload(`/models/arac-${FERRARI.no}.glb`)
;[...new Set(ARKA_ARACLAR.map((a) => `/models/arac-${a.no}${a.uzak ? '-uzak' : ''}.glb`))].forEach((yol_) => useModel.preload(yol_))
