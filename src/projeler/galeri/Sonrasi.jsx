import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { useGSAP } from '@gsap/react'
import {
  IconArrowRight, IconArrowUp, IconArrowsExchange, IconBrandWhatsapp, IconClock, IconCoffee,
  IconEngine, IconExternalLink, IconGasStation, IconGauge, IconLock, IconManualGearbox, IconMapPin, IconPhone, IconShieldCheck,
} from '@tabler/icons-react'
import { Hata, useBasvuru } from '@cekirdek/form.jsx'
import { iletisim } from './araclar.js'
import { fiyatBicimle, ilanlariOku } from './ilanDeposu.js'

const IlanPaneli = lazy(() => import('./IlanPaneli.jsx'))

gsap.registerPlugin(ScrollTrigger, useGSAP)

// Yolculuktan sonra gelen bölüm: premium sembolik vitrin seçkisi (fiyatsız), güven ilkeleri, iletişim ve form.

const ad = (a) => `${a.marka} ${a.model}`
const wa = (metin) => `https://wa.me/${iletisim.whatsapp}?text=${encodeURIComponent(metin)}`
const tel = `tel:${iletisim.telefon.replace(/[^\d+]/g, '')}`

const KURAL = {
  ad: (v) => v.trim().length > 1 || 'Adınızı ve soyadınızı yazın.',
  telefon: (v) => v.replace(/\D/g, '').length >= 10 || 'Size ulaşabileceğimiz bir telefon yazın. Örnek: 0532 000 00 00',
  arac: () => true,
  mesaj: (v) => v.trim().length > 4 || 'Kısaca ne istediğinizi yazın (ör. showroom randevusu, takas, bilgi).',
}

function Taslak({ a }) {
  const suv = a.tip === 'suv'
  const govde = suv
    ? 'M28 112 L30 84 Q34 70 58 66 L110 62 L142 36 Q150 30 166 30 L272 30 Q286 30 292 40 L306 64 Q330 68 332 86 L332 112 Z'
    : 'M24 112 L26 92 Q30 80 56 76 L104 72 L140 46 Q150 40 166 40 L240 40 Q256 40 268 50 L294 72 Q330 76 334 92 L336 112 Z'
  const cam = suv ? 'M150 40 L120 62 L208 62 L208 40 Z M218 40 L218 62 L296 62 L284 40 Z' : 'M152 50 L122 72 L200 72 L200 50 Z M210 50 L210 72 L282 72 L262 50 Z'
  return (
    <svg viewBox="0 0 360 150" role="img" aria-label={`${ad(a)} taslak çizimi`} className="taslak">
      <rect width="360" height="150" fill="#0d1016" />
      <ellipse cx="180" cy="128" rx="160" ry="10" fill="#000" opacity="0.55" />
      <path d={govde} fill={a.renk} stroke="#000" strokeOpacity="0.4" strokeWidth="2" />
      <path d={cam} fill="#080c12" opacity="0.9" />
      {[86, 270].map((x) => (
        <g key={x}><circle cx={x} cy="114" r="22" fill="#0d0e10" /><circle cx={x} cy="114" r="12" fill="#b9bdc3" /></g>
      ))}
      <rect x="322" y="82" width="12" height="7" rx="2" fill="#fff4dc" />
    </svg>
  )
}

function Foto({ a }) {
  const [hata, setHata] = useState(!a.foto)
  if (hata) return <Taslak a={a} />
  return <img src={a.foto} alt={ad(a)} loading="lazy" decoding="async" width="960" height="540" onError={() => setHata(true)} />
}

function Kart({ a }) {
  const ilan = a.sahibinden || iletisim.sahibinden
  const fiyat = fiyatBicimle(a.fiyat)
  const yakitCekis = [a.yakit, a.cekis].filter(Boolean).join(' · ')
  const teknik = [
    a.motor && { ad: 'Motor', deger: a.motor, Ikon: IconEngine },
    a.guc && { ad: 'Güç', deger: a.guc, Ikon: IconGauge },
    a.vites && { ad: 'Şanzıman', deger: a.vites, Ikon: IconManualGearbox },
    yakitCekis && { ad: 'Yakıt · Çekiş', deger: yakitCekis, Ikon: IconGasStation },
  ].filter(Boolean)
  const parilti = (e) => {
    const r = e.currentTarget.getBoundingClientRect()
    e.currentTarget.style.setProperty('--mx', `${e.clientX - r.left}px`)
    e.currentTarget.style.setProperty('--my', `${e.clientY - r.top}px`)
  }
  return (
    <article className="kart" onMouseMove={parilti}>
      <div className="kart-foto">
        <Foto key={a.foto || 'bos'} a={a} />
        <div className="kart-etiketler">
          {a.etiket && <span className="rozet vurgu">{a.etiket}</span>}
          {a.kategori && <span className="rozet">{a.kategori}</span>}
        </div>
      </div>
      <div className="kart-govde">
        <div className="kart-ust">
          <p className="kart-marka">{a.marka}</p>
          <h3>{a.model}</h3>
          {fiyat && <p className="kart-fiyat">{fiyat}</p>}
          {a.aciklama && <p className="kart-aciklama">{a.aciklama}</p>}
        </div>
        {teknik.length > 0 && (
          <dl className="kart-teknik">
            {teknik.map(({ ad: tAd, deger, Ikon }) => (
              <div key={tAd}>
                <dt><Ikon size={15} aria-hidden="true" /> {tAd}</dt>
                <dd>{deger}</dd>
              </div>
            ))}
          </dl>
        )}
        <div className="kart-dugme">
          <a className="dugme" href={wa(`Merhaba, ${ad(a)}${fiyat ? ` (${fiyat})` : ''} hakkında bilgi almak istiyorum.`)} target="_blank" rel="noopener noreferrer">
            <IconBrandWhatsapp size={19} aria-hidden="true" /> Bilgi Al
          </a>
          <a className="dugme sahibinden" href={ilan} target="_blank" rel="noopener noreferrer">
            Sahibinden <IconExternalLink size={16} stroke={2} aria-hidden="true" />
          </a>
        </div>
      </div>
    </article>
  )
}

const ILKELER = [
  { no: '01', ikon: IconShieldCheck, baslik: 'Bağımsız Ekspertiz', metin: 'Her araç teslimden önce bağımsız ekspertizden geçer; detaylı rapor anahtarla birlikte sunulur.' },
  { no: '02', ikon: IconArrowsExchange, baslik: 'Değerinde Takas', metin: 'Mevcut aracınız showroomumuzda şeffaf biçimde değerlendirilir, hızlı takas çözümleri hazırlanır.' },
  { no: '03', ikon: IconCoffee, baslik: 'Birebir Showroom Sunumu', metin: 'Batman galerimizde randevulu özel sunum ve kahve eşliğinde sakin, güvenilir danışmanlık.' },
]

export default function Sonrasi({ git, dur }) {
  const b = useBasvuru({ kural: KURAL })
  const kok = useRef()
  const [ilanlar, setIlanlar] = useState(ilanlariOku)
  const [panelAcik, setPanelAcik] = useState(() => (
    typeof window !== 'undefined' && (window.location.hash === '#panel' || new URLSearchParams(window.location.search).has('panel'))
  ))

  useEffect(() => {
    const hashKontrol = () => { if (window.location.hash === '#panel') setPanelAcik(true) }
    const kisayol = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 'p') {
        e.preventDefault()
        setPanelAcik((v) => !v)
      }
    }
    window.addEventListener('hashchange', hashKontrol)
    window.addEventListener('keydown', kisayol)
    return () => {
      window.removeEventListener('hashchange', hashKontrol)
      window.removeEventListener('keydown', kisayol)
    }
  }, [])

  const panelKapat = () => {
    setPanelAcik(false)
    if (window.location.hash === '#panel') {
      window.history.replaceState(null, '', window.location.pathname + window.location.search)
    }
  }

  useGSAP(() => {
    if (dur) return
    const sahne = document.querySelector('.sahne')
    const son = document.querySelector('.son')
    const secki = kok.current?.querySelector('.stok')
    if (!secki) return

    // 1) 3D sahne saf GPU transform (scale) + karartma perdesi (opacity) ile kadife karanlığa çekilir (blur jank'ı yok)
    if (sahne) {
      gsap.fromTo(
        sahne,
        { scale: 1 },
        {
          scale: 0.96,
          ease: 'none',
          scrollTrigger: { trigger: secki, start: 'top 95%', end: 'top 5%', scrub: true },
        },
      )
    }
    gsap.fromTo(
      '.sahne-karart',
      { opacity: 0 },
      {
        opacity: 0.82,
        ease: 'none',
        scrollTrigger: { trigger: secki, start: 'top 95%', end: 'top 5%', scrub: true },
      },
    )
    // "Sizin olsun" yazısı yeni bölüm yükselirken zarifçe yukarı erir
    if (son) {
      gsap.fromTo(
        son,
        { opacity: 1, y: 0 },
        {
          opacity: 0,
          y: -44,
          ease: 'none',
          scrollTrigger: { trigger: secki, start: 'top 92%', end: 'top 42%', scrub: true },
        },
      )
    }

    // 2) Kırmızı mimari çizgi ve başlık akışı
    gsap.from('.secki-cizgi', {
      scaleX: 0,
      duration: 1.1,
      ease: 'power3.out',
      scrollTrigger: { trigger: secki, start: 'top 82%', once: true },
    })
    gsap.from('.stok-baslik > *', {
      y: 38,
      opacity: 0,
      duration: 0.95,
      stagger: 0.14,
      ease: 'power3.out',
      scrollTrigger: { trigger: secki, start: 'top 80%', once: true },
    })

    // 3) Vitrin kartları dalga halinde sinematik yükselişle belirir
    gsap.from('.kart', {
      y: 52,
      scale: 0.96,
      opacity: 0,
      duration: 0.9,
      stagger: 0.11,
      ease: 'power3.out',
      clearProps: 'transform',
      scrollTrigger: { trigger: '.kartlar', start: 'top 84%', once: true },
    })
    gsap.from('.kart-foto img', {
      scale: 1.12,
      duration: 1.2,
      stagger: 0.11,
      ease: 'power2.out',
      clearProps: 'transform',
      scrollTrigger: { trigger: '.kartlar', start: 'top 84%', once: true },
    })

    // 4) Güven ilkeleri sırayla açılır
    gsap.from('.ilke', {
      y: 34,
      opacity: 0,
      duration: 0.85,
      stagger: 0.12,
      ease: 'power3.out',
      scrollTrigger: { trigger: '.guven', start: 'top 86%', once: true },
    })
  }, { scope: kok, dependencies: [dur] })

  return (
    <div ref={kok} className="sonrasi-ic">
      <div className="sahne-karart" aria-hidden="true" />
      <section id="secki" className="stok">
        <div className="secki-gecis" aria-hidden="true" />
        <div className="secki-cizgi" aria-hidden="true" />
        <header className="stok-baslik">
          <div>
            <p className="ust-etiket">YEKAR AUTO · SEMBOLİK VİTRİN</p>
            <h2>Vitrin Seçkisi</h2>
          </div>
          <p className="stok-ozet">
            3D showroom sahnesindeki modeller galerimizin sembolik tanıtım seçkisidir. Güncel ilanlarımızı Sahibinden mağazamızdan inceleyebilir veya doğrudan iletişime geçebilirsiniz.
          </p>
        </header>

        <div className="kartlar">{ilanlar.map((a) => <Kart key={a.id} a={a} />)}</div>

        <div className="guven">
          {ILKELER.map(({ no, ikon: Ikon, baslik, metin }) => (
            <div key={no} className="ilke">
              <div className="ilke-ust">
                <span className="ilke-no">{no}</span>
                <Ikon size={22} stroke={1.7} aria-hidden="true" />
              </div>
              <h3>{baslik}</h3>
              <p>{metin}</p>
            </div>
          ))}
        </div>
      </section>

      <section id="iletisim" className="iletisim">
        <div className="iletisim-bilgi">
          <p className="ust-etiket">BATMAN SHOWROOM</p>
          <h2>Bize Ulaşın</h2>
          <p>Güncel araçlarımızı yerinde görmek, kahvemizi içmek ya da takas ve test sürüşü için galerimize bekleriz.</p>
          <div className="dugmeler">
            <a className="dugme whatsapp" href={wa('Merhaba, güncel araçlarınız hakkında bilgi almak istiyorum.')} target="_blank" rel="noopener noreferrer">
              <IconBrandWhatsapp size={22} aria-hidden="true" /> WhatsApp
            </a>
            <a className="dugme koyu" href={tel}><IconPhone size={20} aria-hidden="true" /> {iletisim.telefon}</a>
          </div>
          <ul className="adres">
            <li><IconMapPin size={22} aria-hidden="true" /><span>{iletisim.adres}<br /><a href={iletisim.harita} target="_blank" rel="noopener noreferrer">Haritada aç</a></span></li>
            <li><IconClock size={22} aria-hidden="true" /><span>{iletisim.saatler}</span></li>
          </ul>
        </div>

        <div id="form" className="iletisim-form">
          {b.gonderen ? (
            <div className="sonuc" ref={b.sonuc} tabIndex={-1} role="status">
              <h3>Teşekkürler {b.gonderen.ad.trim()}</h3>
              <p>Bu form şimdilik gösterim amaçlıdır ve veri göndermez. Hemen dönüş için WhatsApp'tan yazabilirsiniz.</p>
              <button type="button" className="dugme" onClick={b.sifirla}>Yeni mesaj yaz</button>
            </div>
          ) : (
            <form {...b.form}>
              <label>Ad soyad<input {...b.alan('ad')} autoComplete="name" /><Hata b={b} ad="ad" /></label>
              <label>Telefon<input {...b.alan('telefon')} type="tel" autoComplete="tel" inputMode="tel" /><Hata b={b} ad="telefon" /></label>
              <label>İlgilendiğiniz kategori
                <select {...b.alan('arac')} defaultValue="Genel bilgi">
                  <option>Genel bilgi</option>
                  {ilanlar.map((a) => <option key={a.id}>{ad(a)}</option>)}
                </select>
              </label>
              <label>Mesajınız<textarea {...b.alan('mesaj')} rows={4} placeholder="Showroom randevusu, takas, güncel araç bilgisi…" /><Hata b={b} ad="mesaj" /></label>
              <button className="dugme">Gönder <IconArrowRight size={20} stroke={2.25} aria-hidden="true" /></button>
            </form>
          )}
        </div>
      </section>

      <footer className="altbilgi">
        <p>{iletisim.ad} · Batman</p>
        <div className="altbilgi-sag">
          <button type="button" className="altbilgi-yonetim" onClick={() => setPanelAcik(true)}>
            <IconLock size={15} aria-hidden="true" /> İlan Yönetimi
          </button>
          <a href="#acilis" onClick={git}>Başa dön <IconArrowUp size={18} stroke={2.25} aria-hidden="true" /></a>
        </div>
      </footer>

      {panelAcik && (
        <Suspense fallback={null}>
          <IlanPaneli ilanlar={ilanlar} degistir={setIlanlar} kapat={panelKapat} />
        </Suspense>
      )}
    </div>
  )
}
