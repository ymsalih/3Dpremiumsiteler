import { useRef } from 'react'
import gsap from 'gsap'
import { useGSAP } from '@gsap/react'
import { IconArrowRight } from '@tabler/icons-react'
import { ADIM, Altlik, Hata, KONULAR, METIN, Sonuc, TARIH, sirt, useBasvuru } from './ortak.jsx'
import './karot.css'

// Yön 1: sayfa, yerden çıkarılmış bir kaya numunesi (karot) boyunca aşağı iner. Derinleştikçe geçmişe gidilir.

// Katmanın kırık üst kenarı
const kirik = (tohum) => {
  const s = sirt(tohum, 90, 0.9)
  return `polygon(${s.map((y, i) => `${((i / 90) * 100).toFixed(2)}% calc(var(--kirik) * ${(1 - y).toFixed(3)})`).join(',')}, 100% 100%, 0 100%)`
}

function Katman({ doku, tohum, karot = true, className = '', children, ...ek }) {
  return (
    <section className={`katman ${className}`} style={{ '--doku': `url(/textures/${doku}-renk.webp)`, clipPath: kirik(tohum) }} {...ek}>
      <div className="katman-kaya" aria-hidden="true" />
      {karot && <div className="karot" aria-hidden="true"><div className="karot-doku" /></div>}
      {children}
    </section>
  )
}

function Fis() {
  const b = useBasvuru()
  return (
    <div className="fis">
      {/* Boş karot sandığı: geçerli her alan numunenin bir parçasını yerine koyar */}
      <div className="sandik" aria-hidden="true">
        {['kumtasi', 'kirectasi', 'seyl', 'petrollu'].map((d, i) => (
          <div key={d} className="sandik-goz"><div className="sandik-parca" data-dolu={!!b.gonderen || b.dolu.includes(ADIM[i])} style={{ backgroundImage: `url(/textures/${d}-renk.webp)` }} /></div>
        ))}
      </div>
      {b.gonderen ? <Sonuc b={b} baslik="Numune tamam" /> : (
        <form {...b.form}>
          <fieldset>
            <legend>Konu</legend>
            <div className="fis-konular">
              {KONULAR.map((k, i) => <label key={k}><input type="radio" name="konu" value={k} defaultChecked={!i} /><span>{k}</span></label>)}
            </div>
          </fieldset>
          <label>Ad soyad<input {...b.alan('ad')} autoComplete="name" /><Hata b={b} ad="ad" /></label>
          <label>Şirket<input {...b.alan('kurum')} autoComplete="organization" /><Hata b={b} ad="kurum" /></label>
          <label>E-posta<input {...b.alan('eposta')} type="email" autoComplete="email" /><Hata b={b} ad="eposta" /></label>
          <label>İhtiyacınız<textarea {...b.alan('mesaj')} rows={3} /><Hata b={b} ad="mesaj" /></label>
          <div className="fis-gonder">
            <button className="dugme">Başvuruyu gönder <IconArrowRight size={20} stroke={2.25} aria-hidden="true" /></button>
            <p>Gösterim amaçlıdır, bilgileriniz saklanmaz.</p>
          </div>
        </form>
      )}
    </div>
  )
}

export default function Karot({ git, dur }) {
  const kok = useRef()
  useGSAP(() => {
    // Karot kaydırdıkça kendi ekseninde döner: geniş doku silindirin içinde yana kayar
    gsap.fromTo('.karot-doku', { xPercent: 0 }, { xPercent: -50, ease: 'none', scrollTrigger: { trigger: kok.current, start: 'top bottom', end: 'bottom bottom', scrub: true } })
    if (dur) return
    gsap.utils.toArray('.yil').forEach((el) => gsap.from(el.querySelector('.yil-cizgi'), { scaleX: 0, ease: 'power2.out', scrollTrigger: { trigger: el, start: 'top 85%', end: 'top 50%', scrub: true } }))
  }, { scope: kok, dependencies: [dur], revertOnUpdate: true })
  return (
    <div className="yon-karot" ref={kok}>
      <Katman id="sirket" doku="kumtasi" tohum={1} className="k-ad">
        <h2><span>Adımız</span> <span>Raman</span> <span>Dağı'ndan</span></h2>
        <div className="k-ad-metin">{METIN.ad.map((p) => <p key={p}>{p}</p>)}</div>
      </Katman>
      <Katman id="vizyon" doku="kirectasi" tohum={2} className="k-amac">
        <div><h2>Vizyonumuz</h2><p>{METIN.vizyon}</p></div>
        <div><h2>Misyonumuz</h2><p>{METIN.misyon}</p></div>
      </Katman>
      <Katman id="tarih" doku="seyl" tohum={3} className="k-tarih">
        <header><h2>Tarihimiz</h2><p>Kayada en derindeki tabaka en eskisidir. Aşağı indikçe ilk güne yaklaşırsınız.</p></header>
        <ol reversed>
          {[...TARIH].reverse().map(([yil, ad, metin]) => (
            <li key={yil} className="yil"><span className="yil-cizgi" aria-hidden="true" /><div><strong>{yil}</strong><h3>{ad}</h3><p>{metin}</p></div></li>
          ))}
        </ol>
      </Katman>
      <Katman id="isbirligi" doku="petrollu" tohum={4} karot={false} className="k-form">
        <header><h2>Sıradaki kuyuyu birlikte açalım</h2><p>Dört alanı doldurun, numune tamamlansın. Akaryakıt, taşıma ya da saha hizmeti için sizi doğru ekiple buluşturalım.</p></header>
        <Fis />
      </Katman>
      <Altlik git={git} />
    </div>
  )
}
