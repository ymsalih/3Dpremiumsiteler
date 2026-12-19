import { useEffect, useRef, useState } from 'react'

// Sayfa ilk açıldığında 3D showroom ve modeller yüklenirken görünen yolda giden araçlı yükleme çubuğu.
// THREE.DefaultLoadingManager'dan gerçek ilerlemeyi okur, hiç geri sarma yapmadan 100%'e akıp kaybolur.
export default function Yukleyici({ hazir }) {
  const [yuzde, setYuzde] = useState(4)
  const [bitti, setBitti] = useState(false)
  const [kaldir, setKaldir] = useState(false)
  const hedef = useRef(8)
  const anlik = useRef(4)

  // Gerçek 3D dosya yükleme ilerlemesini dinle (three ana paket yüklenince otomatik bağlanır)
  useEffect(() => {
    let iptal = false
    let oncekiProg = null
    let oncekiLoad = null
    let mgr = null

    // İlk anda JS/HDR inerken araba hemen hareket etsin diye yumuşak başlangıç ivmesi
    const bas = setInterval(() => {
      if (hedef.current < 28) hedef.current = Math.min(28, hedef.current + 1.8)
    }, 180)

    import('three').then(({ DefaultLoadingManager }) => {
      if (iptal) return
      mgr = DefaultLoadingManager
      oncekiProg = mgr.onProgress
      oncekiLoad = mgr.onLoad
      mgr.onProgress = (url, yuklenen, toplam) => {
        oncekiProg?.(url, yuklenen, toplam)
        if (toplam > 0) {
          const oran = 16 + (yuklenen / toplam) * 78
          if (oran > hedef.current) hedef.current = Math.min(94, oran)
        }
      }
      mgr.onLoad = () => {
        oncekiLoad?.()
        if (hedef.current < 95) hedef.current = 95
      }
    }).catch(() => {})

    return () => {
      iptal = true
      clearInterval(bas)
      if (mgr) {
        mgr.onProgress = oncekiProg
        mgr.onLoad = oncekiLoad
      }
    }
  }, [])

  // Sahne hazır olunca hedef %100'e çıkar
  useEffect(() => {
    if (hazir) hedef.current = 100
  }, [hazir])

  // Akıcı animasyon döngüsü: araba yolda pürüzsüz kayar, %100'e varınca perde kalkar
  useEffect(() => {
    let raf = 0
    let son = performance.now()
    const adim = (simdi) => {
      const dt = Math.min((simdi - son) / 1000, 0.05)
      son = simdi
      const h = hedef.current
      const hiz = h >= 100 ? 7.5 : 3.2
      anlik.current += (h - anlik.current) * (1 - Math.exp(-dt * hiz))
      if (h >= 100 && anlik.current > 99.4) anlik.current = 100
      setYuzde(anlik.current)
      if (anlik.current >= 100) {
        setBitti(true)
        return
      }
      raf = requestAnimationFrame(adim)
    }
    raf = requestAnimationFrame(adim)
    return () => cancelAnimationFrame(raf)
  }, [])

  // Kapanış geçişi bittikten sonra DOM'dan tamamen çıkar
  useEffect(() => {
    if (!bitti) return
    const t = setTimeout(() => setKaldir(true), 820)
    return () => clearTimeout(t)
  }, [bitti])

  if (kaldir) return null
  const tam = Math.round(yuzde)

  return (
    <div className={bitti ? 'yukleyici bitti' : 'yukleyici'} role="status" aria-live="polite" aria-label="Showroom yükleniyor">
      <div className="yukleyici-ic">
        <p className="yukleyici-ust">BATMAN · OTO GALERİ</p>
        <div className="yukleyici-logo">
          <span>YEKAR</span>
          <span className="vurgu">AUTO</span>
        </div>

        {/* Yolda ilerleyen spor araçlı yükleme çubuğu */}
        <div className="yukleyici-yol-kutu">
          <div className="yukleyici-arac-iz" style={{ left: `${yuzde}%` }}>
            {/* İleriye vuran sıcak far huzmesi */}
            <span className="yukleyici-far" aria-hidden="true" />
            {/* Alçak kırmızı spor araba silueti + dönen tekerlekler */}
            <svg viewBox="0 0 96 34" className="yukleyici-arac" aria-hidden="true">
              {/* Arka stop ışığı halesi */}
              <ellipse cx="7" cy="19" rx="5" ry="3.5" fill="#ff2b1c" opacity="0.55" />
              {/* Gövde */}
              <path
                d="M8 24 L10 17 L18 14 L32 8 Q42 5 55 7 L68 12 L84 15 Q91 16.5 92 21 L92 24.5 L8 24.5 Z"
                fill="#c81622"
                stroke="#ff5a4f"
                strokeWidth="0.7"
              />
              {/* Cam kabin */}
              <path d="M33 9.2 L53 8.4 L63 13 L30 13.4 Z" fill="#090d14" />
              {/* Arka spoyler */}
              <path d="M9 14.5 L16 14 L14 11.5 L7.5 11.8 Z" fill="#181c24" />
              {/* Far & stop */}
              <rect x="85.5" y="16.5" width="5.5" height="2.4" rx="1.2" fill="#fff5df" />
              <rect x="7.5" y="17.2" width="3.5" height="2.2" rx="1" fill="#ff2b1c" />
              {/* Tekerlekler */}
              {[25, 73].map((cx) => (
                <g key={cx} className="yukleyici-teker" style={{ transformOrigin: `${cx}px 25px` }}>
                  <circle cx={cx} cy="25" r="7" fill="#0d0f14" stroke="#2c313b" strokeWidth="1.2" />
                  <circle cx={cx} cy="25" r="3.8" fill="#1b2029" stroke="#cfd5df" strokeWidth="0.9" />
                  <line x1={cx - 3.2} y1="25" x2={cx + 3.2} y2="25" stroke="#cfd5df" strokeWidth="0.8" />
                  <line x1={cx} y1="21.8" x2={cx} y2="28.2" stroke="#cfd5df" strokeWidth="0.8" />
                </g>
              ))}
            </svg>
          </div>

          {/* Asfalt yol + kırmızı ilerleme şeridi + kesikli yol çizgileri */}
          <div className="yukleyici-yol">
            <div className="yukleyici-serit" />
            <div className="yukleyici-dolgu" style={{ width: `${yuzde}%` }} />
          </div>
        </div>

        <div className="yukleyici-alt">
          <span>{tam >= 100 ? 'Showroom hazır' : 'Showroom hazırlanıyor…'}</span>
          <strong className="yukleyici-yuzde">{tam}%</strong>
        </div>
      </div>
    </div>
  )
}
