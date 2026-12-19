import { useRef } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { useGSAP } from '@gsap/react'
import { IconArrowRight } from '@tabler/icons-react'
import { Altlik, Hata, KONULAR, METIN, Sonuc, TARIH, sirt, useBasvuru } from '../ortak.jsx'
import './gece.css'

// Yön 3: yolculuk gün batımında bitti; sayfa kaydırdıkça gece olur, yıllar yıldız olup at kafasını çizer, formla gün doğar.

const tepe = (tohum, taban, boy, sertlik) => {
  const s = sirt(tohum, 160, sertlik)
  return `M0 400 ${s.map((y, i) => `L${i * 10} ${(taban - y * boy).toFixed(1)}`).join(' ')} L1600 400Z`
}
const SIRT = [tepe(3.1, 250, 210, 0.7), tepe(5.4, 330, 190, 0.9), tepe(8.2, 400, 150, 1.1)]
const YILDIZ = Array.from({ length: 170 }, (_, i) => { const r = (k) => { const v = Math.sin((i + 1) * k) * 43758.5453; return v - Math.floor(v) }; return [r(12.98) * 1600, r(78.23) * 820, 0.5 + r(37.7) ** 5 * 1.9, 0.3 + r(91.3) * 0.7] })
// Her yılın yıldızı, at kafasının bir köşesi
const DUGUM = [[150, 560], [168, 318], [222, 176], [486, 216], [770, 262], [792, 436], [654, 560], [352, 560]]
const BAG = [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [3, 6], [3, 7], [6, 7], [0, 7]]

function Gok({ dur }) {
  return (
    <div className="g-gok" aria-hidden="true">
      <div className="g-kat g-aksam" /><div className="g-kat g-gece" /><div className="g-kat g-safak"><div className="g-kat g-gunduz" /></div>
      <svg className="g-yildizlar" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMin slice">{YILDIZ.map(([x, y, r, o], i) => <circle key={i} cx={x} cy={y} r={r} opacity={o} className={!dur && i % 9 === 0 ? 'kirp' : undefined} style={{ animationDelay: `${(i % 7) * -0.9}s` }} />)}</svg>
      <div className="g-gunes" />
      {SIRT.map((d, i) => <svg key={i} className={`g-sirt s${i}`} viewBox="0 0 1600 400" preserveAspectRatio="none"><path d={d} /></svg>)}
      <div className="g-kat g-ortu" />
    </div>
  )
}

function TanVakti({ git }) {
  const b = useBasvuru()
  const gun = b.gonderen ? 1 : b.dolu.length / 4
  const kok = useRef()
  // Geçerli her alanda güneş biraz daha yükselir
  useGSAP(() => { gsap.to(document.querySelector('.yon-gece'), { '--gun': gun, duration: 1.6, ease: 'power2.out' }) }, { dependencies: [gun] })
  const gir = (ad, etiket, ek = {}) => { const T = ek.rows ? 'textarea' : 'input'; return <label className={ek.rows ? 'uzun' : undefined}><span>{etiket}</span><T {...b.alan(ad)} {...ek} /><Hata b={b} ad={ad} /></label> }
  return (
    <section id="isbirligi" className="g-form" ref={kok}>
      <div className="g-dogan" aria-hidden="true" />
      <svg className="g-yamac" viewBox="0 0 1600 400" preserveAspectRatio="none" aria-hidden="true"><path d={tepe(6.6, 380, 260, 0.8)} /></svg>
      <div className="g-form-ic">
        <header><h2>Yeni güne birlikte başlayalım</h2><p>Siz yazdıkça gün ağarır. Akaryakıt, taşıma ya da saha hizmeti için sizi doğru ekiple buluşturalım.</p></header>
        {b.gonderen ? <Sonuc b={b} baslik="Günaydın" /> : (
          <form {...b.form}>
            {gir('ad', 'Adınız soyadınız', { autoComplete: 'name' })}
            {gir('kurum', 'Şirketiniz', { autoComplete: 'organization' })}
            {gir('eposta', 'E-posta adresiniz', { type: 'email', autoComplete: 'email' })}
            <label><span>Konu</span><select name="konu">{KONULAR.map((k) => <option key={k}>{k}</option>)}</select></label>
            {gir('mesaj', 'Neye ihtiyacınız var?', { rows: 2 })}
            <div className="g-gonder">
              <button className="dugme">Başvuruyu gönder <IconArrowRight size={20} stroke={2.25} aria-hidden="true" /></button>
              <p>Gösterim amaçlıdır, bilgileriniz saklanmaz.</p>
            </div>
          </form>
        )}
      </div>
      <Altlik git={git} />
    </section>
  )
}

export default function Gece({ git, dur }) {
  const kok = useRef()
  useGSAP(() => {
    const q = gsap.utils.selector(kok)
    // Gökyüzü tek bir zaman çizelgesi: gün batımı, akşam, gece, şafak
    const st = (trigger, start, end) => ({ trigger, start, end, scrub: true })
    gsap.fromTo('.g-gok', { autoAlpha: 0 }, { autoAlpha: 1, ease: 'none', scrollTrigger: st(kok.current, 'top 95%', 'top 25%') })
    // Çizilen güneş, 3D sahnedeki güneşin tam üstünde belirir ve oradan batar
    gsap.fromTo('.g-gunes', { y: 0 }, { y: () => innerHeight * 0.62, ease: 'power1.in', scrollTrigger: { ...st(kok.current, 'top 60%', 'top -75%'), invalidateOnRefresh: true } })
    gsap.fromTo('#dagitim', { '--ort': 1 }, { '--ort': 0, ease: 'none', scrollTrigger: st(kok.current, 'top bottom', 'top 65%') })
    gsap.fromTo('#dagitim .son', { opacity: 1 }, { opacity: 0, ease: 'none', scrollTrigger: st(kok.current, 'top 85%', 'top 55%') })
    gsap.fromTo('.g-ortu', { opacity: 0 }, { opacity: 0.72, ease: 'none', scrollTrigger: st('#vizyon', 'top 90%', 'bottom 60%') })
    gsap.to('.g-ortu', { opacity: 0.35, ease: 'none', immediateRender: false, scrollTrigger: st('#isbirligi', 'top 120%', 'top 30%') })
    gsap.fromTo('.g-gece', { opacity: 0 }, { opacity: 1, ease: 'none', scrollTrigger: st('#vizyon', 'top 90%', 'bottom 60%') })
    gsap.fromTo('.g-yildizlar', { opacity: 0 }, { opacity: 1, ease: 'none', scrollTrigger: st('#vizyon', 'top 50%', 'bottom 40%') })
    gsap.fromTo('.g-safak', { opacity: 0 }, { opacity: 1, ease: 'none', scrollTrigger: st('#isbirligi', 'top 130%', 'top 30%') })
    gsap.to('.g-yildizlar', { opacity: 0.15, ease: 'none', immediateRender: false, scrollTrigger: st('#isbirligi', 'top 110%', 'top 30%') })
    // Sırtlar farklı hızlarda yükselir
    ;[6, 12, 22].forEach((y, i) => gsap.fromTo(`.s${i}`, { yPercent: y }, { yPercent: -y * 0.5, ease: 'none', scrollTrigger: st(kok.current, 'top bottom', 'bottom bottom') }))

    const yillar = q('.g-yil'), yildiz = q('.g-dugum'), bag = q('.g-bag'), n = TARIH.length
    ScrollTrigger.create({
      trigger: '.g-tarih', start: 'top top', end: 'bottom bottom',
      onUpdate: (t) => goster(t.progress), onRefresh: (t) => goster(t.progress),
    })
    function goster(p) {
      const k = p * n
      q('.g-govde')[0].style.opacity = gsap.utils.clamp(0, 1, (k - n + 0.9) * 2)
      yillar.forEach((el, i) => {
        // İlk yıl baştan görünür, son yıl sonda kalır
        const gir = i ? gsap.utils.clamp(0, 1, (k - i + 0.14) * 5) : 1, cik = i < n - 1 ? gsap.utils.clamp(0, 1, (k - i - 0.84) * 7) : 0
        el.style.opacity = gir * (1 - cik); el.style.transform = `translateY(${(1 - gir) * 2.2 - cik * 2.2}rem)`
      })
      yildiz.forEach((el, i) => { el.dataset.yanik = k >= i - 0.02; el.dataset.simdi = Math.min(n - 1, Math.floor(k)) === i })
      bag.forEach((el, i) => { const son = Math.max(...BAG[i]); el.style.strokeDashoffset = 1 - gsap.utils.clamp(0, 1, (k - son + 0.35) * 2.6) })
    }
  }, { scope: kok, dependencies: [dur], revertOnUpdate: true })
  return (
    <div className="yon-gece" ref={kok}>
      <Gok dur={dur} />
      <section id="sirket" className="g-ad">
        <h2>Adımız Raman Dağı'ndan</h2>
        <div>{METIN.ad.map((p) => <p key={p}>{p}</p>)}</div>
      </section>
      <section id="vizyon" className="g-amac">
        <div><h2>Vizyonumuz</h2><p>{METIN.vizyon}</p></div>
        <div><h2>Misyonumuz</h2><p>{METIN.misyon}</p></div>
      </section>
      <section id="tarih" className="g-tarih">
        <div className="g-sahne">
          <h2>Tarihimiz</h2>
          <ol>{TARIH.map(([yil, ad, metin]) => <li key={yil} className="g-yil"><strong>{yil}</strong><h3>{ad}</h3><p>{metin}</p></li>)}</ol>
          <svg className="g-takim" viewBox="90 110 780 500" aria-hidden="true">
            {/* Takımyıldız tamamlanınca arkasında makinenin gövdesi belirir */}
            <path className="g-govde" d="M168 318 C150 262 176 204 222 176 L262 182 L246 300 Z M222 176 L770 250 L770 278 L240 214 Z M486 216 L500 216 L672 560 L636 560 Z M486 216 L472 216 L334 560 L370 560 Z M700 560 L700 470 L860 470 L860 560 Z M792 436 m-52 0 a52 52 0 1 0 104 0 a52 52 0 1 0 -104 0 M330 560 H880 V578 H330 Z" />
            {BAG.map(([a, c]) => <line key={`${a}${c}`} className="g-bag" pathLength="1" x1={DUGUM[a][0]} y1={DUGUM[a][1]} x2={DUGUM[c][0]} y2={DUGUM[c][1]} />)}
            {DUGUM.map(([x, y], i) => <g key={x} className="g-dugum" transform={`translate(${x} ${y})`}><circle r="22" className="hale" /><circle r="5" /><text x={i === 1 || i === 2 ? -14 : 14} y={y > 500 ? 34 : -16} textAnchor={i === 1 || i === 2 ? 'end' : 'start'}>{TARIH[i][0]}</text></g>)}
          </svg>
        </div>
      </section>
      <TanVakti git={git} />
    </div>
  )
}
