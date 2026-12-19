import { lazy, Suspense, useCallback, useRef, useState } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { useGSAP } from '@gsap/react'
import Lenis from 'lenis'
import { IconArrowDown, IconArrowRight, IconArrowUp, IconPlayerPause, IconPlayerPlay } from '@tabler/icons-react'
import 'lenis/dist/lenis.css'
import { dongu, yol, yolHazirla } from './yol.js'

gsap.registerPlugin(ScrollTrigger, useGSAP)
const sayi = new Intl.NumberFormat('tr-TR', { useGrouping: 'always' })
// Sahnenin kodu, sayfa çizilmeden indirilmeye başlar
const sahne = import('./Sahne.jsx')
const Sahne = lazy(() => sahne)

const IKON = { asagi: IconArrowDown, yukari: IconArrowUp, sag: IconArrowRight }

// Tarayıcının gizli modu gibi durumlarda localStorage hata verebilir
const oku = (k) => { try { return localStorage.getItem(k) } catch { return null } }
const yaz = (k, v) => { try { localStorage.setItem(k, v) } catch { /* kaydedilemezse sorun değil */ } }

function Durak({ ust, baslik, metin, gunduz }) {
  return (
    <div className={gunduz ? 'durak gunduz' : 'durak'} style={{ top: `${ust}svh` }}>
      <h2>{baslik}</h2>
      <p>{metin}</p>
    </div>
  )
}

function Dugmeler({ dugmeler = [], git, children }) {
  return (
    <div className="dugmeler">
      {dugmeler.map(({ etiket, hedef, href, koyu, ikon, sure }) => {
        const Ikon = IKON[ikon]
        return (
          <a key={etiket} href={href ?? (typeof hedef === 'string' ? hedef : '#')} className={koyu ? 'dugme koyu' : 'dugme'} onClick={(e) => git(e, hedef, sure)} data-ikon={ikon}>
            {etiket} {Ikon && <Ikon size={20} stroke={2.25} aria-hidden="true" />}
          </a>
        )
      })}
      {children}
    </div>
  )
}

// ayar.js'teki bir bölümü türüne göre çizer
function Bolum({ b, git, hareketDugmesi }) {
  const boy = { height: `${b.yukseklik}svh` }
  if (b.tur === 'acilis') {
    return (
      <section id={b.id} className="acilis">
        <h1>{b.baslik.map((s, i) => <span key={s}>{i > 0 && <br />}{s}</span>)}</h1>
        <div className="acilis-alt">
          <p>{b.metin}</p>
          <Dugmeler dugmeler={b.dugmeler} git={git}>{hareketDugmesi}</Dugmeler>
        </div>
      </section>
    )
  }
  if (b.tur === 'metin') {
    return (
      <section id={b.id} className="metin-bolum" style={boy}>
        <div className="metin-kutu">
          <h2>{b.baslik}</h2>
          <p>{b.metin}</p>
          {b.kaynak && <p className="kaynak">{b.kaynak}</p>}
        </div>
      </section>
    )
  }
  if (b.tur === 'duraklar') {
    return (
      <section id={b.id} className="relative" style={boy}>
        {b.duraklar.map((d) => <Durak key={d.baslik} {...d} />)}
      </section>
    )
  }
  if (b.tur === 'son') {
    return (
      <section id={b.id} className="metin-bolum son-bolum" style={boy}>
        <div className="son">
          <h2>{b.baslik}</h2>
          <p>{b.metin}</p>
          <Dugmeler dugmeler={b.dugmeler} git={git} />
        </div>
      </section>
    )
  }
  // Tanınmayan tür: boş bir kaydırma aralığı (kamera hareket eder, yazı yok)
  return <section id={b.id} style={boy} />
}

// Projeyi alır ve sayfayı kurar. Projeye özel hiçbir şey bilmez; her şey proje.ayar'dan gelir.
export default function Uygulama({ proje }) {
  const { ayar, Sonrasi, Yukleyici } = proje
  const main = useRef()
  const lenisRef = useRef()
  const perde = useRef()
  const gosterge = useRef()
  const gostergeSayi = useRef()
  const gostergeAlt = useRef()
  const [hazir, setHazir] = useState(false)
  const bildir = useCallback(() => setHazir(true), [])
  // Sistemde animasyonlar kapalıysa sahne durağan açılır; ziyaretçi isterse düğmeyle başlatır
  const [azHareket] = useState(() => matchMedia('(prefers-reduced-motion: reduce)').matches)
  const [dur, setDur] = useState(() => azHareket && oku('hareket') !== 'acik')
  const hareketDegistir = () => {
    yaz('hareket', dur ? 'acik' : 'kapali')
    setDur(!dur)
  }

  useGSAP(() => {
    // Kaydırma yumuşatması "animasyonları azalt" ayarında da açık kalır: ziyaretçinin kendi hareketidir
    // ve kapalıyken kamera her tekerlek adımında sıçrar. Kendi kendine oynayan hareketler yine durur.
    const lenis = lenisRef.current = new Lenis({ lerp: 0.11, respectReducedMotion: false })
    const raf = (t) => lenis.raf(t * 1000)
    lenis.on('scroll', ScrollTrigger.update)
    gsap.ticker.add(raf)
    gsap.ticker.lagSmoothing(0)
    // Yolculuktan sonraki bölümler ekranı kaplayınca 3D sahne durur; form ve metinler akıcı kalır
    if (Sonrasi) ScrollTrigger.create({ trigger: '.sonrasi', start: 'top top', end: 'max', onToggle: (t) => dongu.ayarla(!t.isActive) })
    const guncelle = () => {
      const g = ayar.gosterge?.(yol)
      if (!g) return
      gostergeSayi.current.textContent = `${sayi.format(Math.round(g.sayi))}${g.birim ? ` ${g.birim}` : ''}`
      gostergeAlt.current.textContent = g.alt ?? ''
      gosterge.current.style.opacity = gsap.utils.clamp(0, 1, g.opaklik ?? 1)
    }
    // Dik ve yatay ekranın kamera durakları farklı olabilir; ekran dönünce yol yeniden kurulur
    const mm = gsap.matchMedia()
    const kur = (dik) => () => {
      const d = yolHazirla((dik && ayar.kamera.dik) || ayar.kamera.genis)
      gsap.set(yol, d[0].deger)
      const tl = gsap.timeline({ onUpdate: guncelle, scrollTrigger: { trigger: main.current, start: 'top top', end: 'bottom bottom', scrub: true } })
      d.slice(1).forEach(({ an, ease, deger }, i) => tl.to(yol, { ...deger, ease, duration: an - d[i].an }, d[i].an))
      guncelle()
    }
    // Durak yazıları kaydırdıkça belirir ve kaybolur
    gsap.utils.toArray('.durak').forEach((el) => {
      gsap.timeline({ scrollTrigger: { trigger: el, start: 'top 92%', end: el.matches('.gunduz') ? 'top 38%' : 'top 8%', scrub: true } })
        .fromTo(el, { autoAlpha: 0 }, { autoAlpha: 1, duration: 2, ease: 'none' })
        .to(el, { autoAlpha: 0, duration: 2, ease: 'none' }, 6)
    })
    mm.add('(orientation: portrait)', kur(true))
    mm.add('(orientation: landscape)', kur(false))
    return () => {
      gsap.ticker.remove(raf)
      lenis.destroy()
    }
  })

  // Uzak bölüme geçiş: aradaki binlerce pikseli sarmak yerine ekran kararır, yeni yerde açılır
  const atla = (hedef) => {
    const el = typeof hedef === 'string' ? document.querySelector(hedef) : null
    gsap.timeline()
      .to(perde.current, { autoAlpha: 1, duration: 0.3, ease: 'power2.in' })
      .call(() => {
        lenisRef.current.scrollTo(el ?? hedef, { immediate: true, force: true })
        ScrollTrigger.update()
        el?.setAttribute('tabindex', '-1')
        el?.focus({ preventScroll: true })
      })
      .to(perde.current, { autoAlpha: 0, duration: 0.6, ease: 'power2.out' }, '+=0.25')
  }
  // hedef '#id' ise o bölüme atlar. Sayı ise (svh) oraya yavaşça kayar: "kuyuya in" gibi
  // sinematik bir iniş. Ziyaretçi kaydırınca kayma durur.
  const git = (e, hedef = e?.currentTarget?.getAttribute('href'), sure = 4) => {
    if (typeof e === 'string') return atla(e)
    e?.preventDefault()
    if (typeof hedef === 'number') {
      const y = (innerHeight * hedef) / 100
      if (dur) atla(y)
      else lenisRef.current.scrollTo(y, { duration: sure, easing: (t) => -(Math.cos(Math.PI * t) - 1) / 2 })
      return
    }
    atla(hedef)
  }

  const hareketDugmesi = azHareket && (
    <button type="button" className="hareket" onClick={hareketDegistir}>
      {dur ? <IconPlayerPlay size={18} aria-hidden="true" /> : <IconPlayerPause size={18} aria-hidden="true" />}
      {dur ? 'Hareketi başlat' : 'Hareketi durdur'}
    </button>
  )

  return (
    <>
      <div className="sahne" data-hazir={hazir} aria-hidden="true">
        <Suspense fallback={null}><Sahne proje={proje} dur={dur} onHazir={bildir} /></Suspense>
      </div>
      {Yukleyici && <Yukleyici hazir={hazir} />}

      {ayar.gosterge && (
        <div ref={gosterge} className="gosterge" aria-hidden="true">
          <div ref={gostergeSayi} className="gosterge-sayi" />
          <div ref={gostergeAlt} />
        </div>
      )}

      {ayar.menu && (
        <nav className="menu" aria-label="Ana menü">
          {ayar.menu.map(({ etiket, hedef, vurgu }) => (
            <a key={hedef} href={hedef} onClick={git} className={vurgu ? 'menu-vurgu' : undefined}>{etiket}</a>
          ))}
        </nav>
      )}
      <div ref={perde} className="perde" aria-hidden="true" />

      <main className="relative z-[1]">
        <div ref={main}>
          {ayar.bolumler.map((b) => <Bolum key={b.id} b={b} git={git} hareketDugmesi={hareketDugmesi} />)}
        </div>
        {Sonrasi && <div className="sonrasi"><Sonrasi git={git} dur={dur} /></div>}
      </main>
    </>
  )
}
