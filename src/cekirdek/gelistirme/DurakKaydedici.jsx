import { useEffect, useRef, useState } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'
import { yol } from '../yol.js'

// Kamera duraklarını elle sayı yazarak değil, sahnede gezerek bulmak için.
// Kullanım: npm run dev, sonra adrese ?durak ekle (ör. http://localhost:5173/?durak)
//  - Sayfayı istediğin noktaya kaydır: kamera yolu takip eder
//  - Fareyle düzelt: çevir (sol tık), kaydır (sağ tık), yaklaş (Ctrl + tekerlek). Sürükleyince kamera serbest kalır,
//    sayfayı tekrar kaydırınca yine yolu takip eder
//  - "Durağı kopyala" düğmesi ayar.js'e yapıştırılacak satırı panoya kopyalar
// Yalnızca geliştirmede çalışır, yayına girmez.

const y2 = (n) => Math.round(n * 100) / 100

// Tuvalin içinde: kamerayı serbest bırakır
export function SerbestKamera({ kayit }) {
  const camera = useThree((s) => s.camera)
  const controls = useThree((s) => s.controls)
  const elle = useRef(false)
  // Fareyle sürüklemeye başlayınca serbest; sayfa kaydırılınca yeniden yolu takip et
  useEffect(() => {
    if (!controls) return
    const basla = () => { elle.current = true }
    // Ctrl + tekerlek yakınlaştırmadır, kaydırma sayılmaz
    const kaydir = (e) => { if (!e.ctrlKey && (e.type === 'wheel' || /Arrow|Page|Home|End|^ $/.test(e.key))) elle.current = false }
    controls.addEventListener('start', basla)
    addEventListener('wheel', kaydir, { passive: true })
    addEventListener('keydown', kaydir)
    return () => { controls.removeEventListener('start', basla); removeEventListener('wheel', kaydir); removeEventListener('keydown', kaydir) }
  }, [controls])
  useFrame(() => { if (controls && !elle.current) kayit.current?.yolaGetir() })
  useEffect(() => {
    if (!controls) return
    kayit.current = {
      camera, controls,
      yolaGetir: () => {
        camera.position.set(yol.x, yol.y, yol.z)
        controls.target.set(yol.tx, yol.ty, yol.tz)
        controls.update()
      },
    }
    kayit.current.yolaGetir()
  }, [camera, controls, kayit])
  // Tekerlek sayfayı kaydırsın diye yakınlaştırma yalnızca Ctrl basılıyken çalışır
  useEffect(() => {
    if (!controls) return
    const tus = (e) => { controls.enableZoom = e.ctrlKey }
    addEventListener('keydown', tus)
    addEventListener('keyup', tus)
    controls.enableZoom = false
    return () => { removeEventListener('keydown', tus); removeEventListener('keyup', tus) }
  }, [controls])
  return <OrbitControls makeDefault enableDamping={false} />
}

// Tuvalin dışında: küçük kontrol paneli
export default function DurakKaydedici({ kayit }) {
  const [an, setAn] = useState(0)
  const [liste, setListe] = useState([])
  useEffect(() => {
    // Yazılar fareyi engellemesin, tıklamalar sahneye gitsin
    document.body.classList.add('durak-modu')
    return () => document.body.classList.remove('durak-modu')
  }, [])
  useEffect(() => {
    const guncelle = () => setAn(Math.round((scrollY / innerHeight) * 100))
    guncelle()
    addEventListener('scroll', guncelle, { passive: true })
    return () => removeEventListener('scroll', guncelle)
  }, [])
  const kopyala = () => {
    const k = kayit.current
    if (!k) return
    const p = k.camera.position, t = k.controls.target
    const satir = `durak(${an}, [${y2(p.x)}, ${y2(p.y)}, ${y2(p.z)}], [${y2(t.x)}, ${y2(t.y)}, ${y2(t.z)}]),`
    navigator.clipboard?.writeText(satir).catch(() => {})
    console.log(satir)
    setListe((l) => [...l, satir])
  }
  return (
    <div style={{ position: 'fixed', zIndex: 50, left: 12, bottom: 12, width: 'min(30rem, calc(100% - 24px))', padding: 12, borderRadius: 8, background: 'rgb(0 0 0 / 0.82)', color: '#fff', font: '13px/1.45 ui-monospace, monospace' }}>
      <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
        <strong>Durak kaydedici</strong>
        <span>kaydırma: {an} svh</span>
        <button type="button" onClick={kopyala} style={dugme}>Durağı kopyala</button>
        <button type="button" onClick={() => kayit.current?.yolaGetir()} style={dugme}>Kamerayı yola getir</button>
      </div>
      <div style={{ marginTop: 6, opacity: 0.75 }}>
        Sürükle: çevir · Sağ tık: kaydır · Ctrl + tekerlek: yaklaş. Ek değerleri (ör. {'{ kat: 1 }'}) satırın sonuna kendin ekle.
      </div>
      {liste.length > 0 && <pre style={{ margin: '8px 0 0', maxHeight: 140, overflow: 'auto', whiteSpace: 'pre-wrap' }}>{liste.join('\n')}</pre>}
    </div>
  )
}

const dugme = { padding: '4px 10px', borderRadius: 4, background: '#f2a33a', color: '#000', fontWeight: 700, cursor: 'pointer' }
