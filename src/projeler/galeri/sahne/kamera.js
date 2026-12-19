// Kaydırmanın değiştirdiği yol nesnesi çekirdekte. Galerinin ek değerleri (ayar.js'teki duraklarda):
//   kapi       (0 → 1)  ön cam kapının açılması
//   vitrinDon  (0 → 1)  Ferrari'nin döner pistte tam 360° dönüşü
//   gecis      (0 → 1)  Ferrari'nin pistten ekspertiz liftine ileri sürüşü
//   lift       (0 → 1)  ekspertiz liftinin yüksekliği
//   garaj      (0 → 1)  yan duvardaki garaj kapısı
//   cikis      (0 → 1)  Ferrari'nin garajdan çıkıp gece caddesinde ilerlemesi
import * as THREE from 'three'
import { durak, yol } from '@cekirdek/yol.js'
import { LIFT, PLATFORM } from './olcu.js'
export { yol }

// --- Sahnedeki sembolik araçlar ---
// Ferrari pistin tek yıldızıdır; diğer üç araç arka showroom peronunda düzenli ve sabit durur.
export const VITRIN_ACI = -Math.PI / 4
export const CIKIS_ACI = 0.58 // Pistten ileri çıkarak ekspertiz koridoruna yönelme açısı (+x, -z)
export const TAM_TUR = -Math.PI * 2 // Tam 360° saat yönünde dönüş
export const FERRARI_TUR = TAM_TUR + (CIKIS_ACI - VITRIN_ACI - Math.PI * 2 > -Math.PI * 2.6 ? CIKIS_ACI - VITRIN_ACI : CIKIS_ACI - VITRIN_ACI)
// Saat yönünde tam 360° + ekspertiz çıkış yönüne hizalanma (~-312° → toplam -5.45 rad, pürüzsüz tek tur)
export const FERRARI = { no: 1, stok: 1 }
export const ARKA_ARACLAR = [
  // Arka ana showroom sırası (5 peron — gerçek galeri dizilişi: SLR köşede, G-Class, beyaz M8 Ferrari arkasında, Yeşil SUV ve yanında 2024 Ford F-150 Raptor R)
  { no: 4, stok: 4, x: -14.8, z: -25.4, aci: -1.28 },
  { no: 3, stok: 3, x: -10.4, z: -25.4, aci: -1.28 },
  { no: 2, stok: 2, x: -6.0, z: -25.4, aci: -1.28, uzak: true },
  { no: 5, stok: 5, x: -1.6, z: -25.4, aci: -1.28 },
  { no: 6, stok: 6, x: 2.8, z: -25.4, aci: -1.28 },
  // Sol galeri kanadı (banko arkasında 2 araç: gece mavisi BMW M8 ve koyu grafit coupe)
  { no: 2, stok: 2, x: -16.2, z: -11.2, aci: -0.34, uzak: true, boyaRenk: '#152744' },
  { no: 2, stok: 2, x: -16.2, z: -16.4, aci: -0.34, uzak: true, boyaRenk: '#2a2e36' },
]

// Gerçekçi sürüş hızı için ortak canlı durum (Filo, Platform ve Işıklar aynı değeri okur)
export const canli = { gelis: 0, vitrinDon: 0, gecis: 0, ilk: true }

// Döner platform çevresinde kamera yörüngesi: aci derece (0 = girişe bakan yüz), r yarıçap, h yükseklik
export const yorunge = (aci, r, h) => {
  const a = (aci * Math.PI) / 180
  return [PLATFORM.x + Math.sin(a) * r, h, PLATFORM.z + Math.cos(a) * r]
}

// --- Yumuşak eğri yardımcıları ---
export const yumusak = (a, b, x) => {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)))
  return t * t * (3 - 2 * t)
}
export const dahaYumusak = (a, b, x) => {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)))
  return t * t * t * (t * (t * 6 - 15) + 10)
}

// Kübik Bezier konum, teğet açısı ve Ackermann ön teker direksiyon açısı
function bezier(x0, z0, x1, z1, x2, z2, x3, z3, t, aks = 2.5) {
  const m = 1 - t
  const x = m * m * m * x0 + 3 * m * m * t * x1 + 3 * m * t * t * x2 + t * t * t * x3
  const z = m * m * m * z0 + 3 * m * m * t * z1 + 3 * m * t * t * z2 + t * t * t * z3
  const dx = 3 * m * m * (x1 - x0) + 6 * m * t * (x2 - x1) + 3 * t * t * (x3 - x2)
  const dz = 3 * m * m * (z1 - z0) + 6 * m * t * (z2 - z1) + 3 * t * t * (z3 - z2)
  const ddx = 6 * m * (x2 - 2 * x1 + x0) + 6 * t * (x3 - 2 * x2 + x1)
  const ddz = 6 * m * (z2 - 2 * z1 + z0) + 6 * t * (z3 - 2 * z2 + z1)
  const hiz2 = dx * dx + dz * dz
  const hiz = Math.sqrt(Math.max(hiz2, 1e-6))
  const aci = Math.atan2(-dz, dx)
  const kappa = (dx * (-ddz) - (-dz) * ddx) / Math.max(hiz * hiz2, 1e-4)
  const direksiyon = Math.max(-0.46, Math.min(0.46, Math.atan(aks * kappa)))
  return { x, z, aci, direksiyon }
}

// Ferrari'nin kapı açılırken showroom bekleme noktasından (-7.8, -18.8) döner piste (0, -11) tam ileri ve akıcı gelişi.
// Başlangıç ve bitiş açısı VITRIN_ACI (-45°): araç doğrudan kapıya ve piste dönük, motor çalıştırıp selektör atarak sahneye girer.
export function sahneyeGelis(t, aks = 2.5) {
  const px = PLATFORM.x, pz = PLATFORM.z
  const sx = -7.8, sz = -18.8
  if (t <= 1e-4) return { x: sx, y: 0, z: sz, aci: VITRIN_ACI, egim: 0, direksiyon: 0, mesafe: 0 }
  if (t >= 0.9999) return { x: px, y: PLATFORM.ust, z: pz, aci: VITRIN_ACI, egim: 0, direksiyon: 0, mesafe: 11.1 }
  const b = bezier(sx, sz, -5.0, -16.6, -2.5, -13.5, px, pz, t, aks)
  const rMesafe = Math.hypot(b.x - px, b.z - pz)
  // Ön tampon ve ön teker platform kenarına (3.9 m) değmeden rampadan temizce yükselsin
  const y = PLATFORM.ust * dahaYumusak(5.65, 4.15, rMesafe)
  const rampaIc = yumusak(5.65, 4.9, rMesafe) * (1 - yumusak(4.9, 4.1, rMesafe))
  // Piste çıkarken burun hafifçe yukarı kalkar
  const egim = rampaIc * 0.045
  return { x: b.x, y, z: b.z, aci: b.aci, egim, direksiyon: b.direksiyon, mesafe: 11.1 * t }
}

// Ferrari'nin döner pistten (0, -11) tam ileri sürüşle ekspertiz liftine (14, -22) yumuşak geçişi.
// Başlangıç teğeti CIKIS_ACI, bitiş teğeti 0 (+x): geri vites yok, yan kayma yok, bölme çıtalarının arkasından geçer.
export function pisttenLifte(t, aks = 2.5) {
  const px = PLATFORM.x, pz = PLATFORM.z
  if (t <= 1e-4) return { x: px, y: PLATFORM.ust, z: pz, aci: CIKIS_ACI, egim: 0, direksiyon: 0, mesafe: 0 }
  if (t >= 0.9999) return { x: LIFT.x, y: 0, z: LIFT.z, aci: 0, egim: 0, direksiyon: 0, mesafe: 19.2 }
  const x1 = px + Math.cos(CIKIS_ACI) * 6.4, z1 = pz - Math.sin(CIKIS_ACI) * 6.4
  const x2 = LIFT.x - 6.8, z2 = LIFT.z
  const b = bezier(px, pz, x1, z1, x2, z2, LIFT.x, LIFT.z, t, aks)
  const rMesafe = Math.hypot(b.x - px, b.z - pz)
  const y = PLATFORM.ust * dahaYumusak(4.85, 3.35, rMesafe)
  const rampaIc = yumusak(4.9, 4.15, rMesafe) * (1 - yumusak(4.15, 3.3, rMesafe))
  // Pistten aşağı inerken burun hafifçe öne eğilir
  const egim = -rampaIc * 0.04
  return { x: b.x, y, z: b.z, aci: b.aci, egim, direksiyon: b.direksiyon, mesafe: 19.2 * t }
}

// --- Garajdan çıkış yolu: garajdan çıkar, sağa dönüp yan yoldan öne gelir, sola dönüp ön caddeye girer ---
const R = 5
const PARCA = [[10, 0], [(R * Math.PI) / 2, -1 / R], [25, 0], [(R * Math.PI) / 2, 1 / R], [400, 0]]
export const CIKIS_BOY = 100
export function yolda(s) {
  let x = LIFT.x, z = LIFT.z, a = 0, kappa = 0
  for (const [boy, k] of PARCA) {
    const d = Math.min(s, boy)
    kappa = s <= boy ? k : 0
    if (k === 0) { x += Math.cos(a) * d; z -= Math.sin(a) * d }
    else { const a1 = a + k * d; x += (Math.sin(a1) - Math.sin(a)) / k; z += (Math.cos(a1) - Math.cos(a)) / k; a = a1 }
    s -= d
    if (s <= 0) break
  }
  const direksiyon = Math.max(-0.45, Math.min(0.45, Math.atan(2.5 * kappa)))
  return [x, z, a, direksiyon]
}

// --- Sinematik kamera eğrisi üretici (Catmull-Rom 3D spline) ---
export function egriDuraklar(ana, adim = 20) {
  const anahtarlar = [...new Set(ana.flatMap((d) => Object.keys(d[3] ?? {})))]
  const dolgu = []
  let son = {}
  for (const [an, kam, bak, ek = {}, egri = 'yumusak'] of ana) {
    const tam = {}
    for (const k of anahtarlar) tam[k] = ek[k] !== undefined ? ek[k] : (son[k] ?? 0)
    son = tam
    dolgu.push({ an, kam: new THREE.Vector3(...kam), bak: new THREE.Vector3(...bak), ek: tam, egri })
  }
  const kamEgri = new THREE.CatmullRomCurve3(dolgu.map((d) => d.kam), false, 'centripetal', 0.5)
  const bakEgri = new THREE.CatmullRomCurve3(dolgu.map((d) => d.bak), false, 'centripetal', 0.5)
  const n = dolgu.length - 1
  const cikti = [durak(dolgu[0].an, dolgu[0].kam.toArray(), dolgu[0].bak.toArray(), 'none', dolgu[0].ek)]

  for (let i = 0; i < n; i++) {
    const a = dolgu[i], b = dolgu[i + 1]
    const sure = b.an - a.an
    const bol = Math.max(1, Math.round(sure / adim))
    for (let j = 1; j <= bol; j++) {
      const f = j / bol
      const u = (i + f) / n
      const p = kamEgri.getPoint(u), t = bakEgri.getPoint(u)
      const w = b.egri === 'duz' ? f : dahaYumusak(0, 1, f)
      const ek = {}
      for (const k of anahtarlar) ek[k] = a.ek[k] + (b.ek[k] - a.ek[k]) * w
      cikti.push(durak(a.an + sure * f, [p.x, p.y, p.z], [t.x, t.y, t.z], 'none', ek))
    }
  }
  return cikti
}
