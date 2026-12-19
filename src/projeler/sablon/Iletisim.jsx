import { IconArrowRight, IconArrowUp } from '@tabler/icons-react'
import { Hata, useBasvuru } from '@cekirdek/form.jsx'

// Yolculuktan sonra gelen bölüm. 3D sahne burada durur, sayfa normal bir web sayfası gibi akar.
// Form mantığı (doğrulama, hata mesajları) çekirdekte; burada yalnızca görünüm var.
// Gerçek gönderim için useBasvuru({ gonder: async (v) => fetch('/api/iletisim', { method: 'POST', body: JSON.stringify(v) }) })
export default function Iletisim({ git }) {
  const b = useBasvuru()
  return (
    <>
      <section id="iletisim" className="iletisim">
        <header>
          <h2>Projenizi konuşalım</h2>
          <p>Dört alanı doldurun, size iki iş günü içinde dönelim.</p>
        </header>
        {b.gonderen ? (
          <div className="sonuc" ref={b.sonuc} tabIndex={-1} role="status">
            <h3>Teşekkürler {b.gonderen.ad.trim()}</h3>
            <p>Bu bir şablon olduğu için form hiçbir yere veri göndermedi.</p>
            <button type="button" className="dugme" onClick={b.sifirla}>Yeni mesaj yaz</button>
          </div>
        ) : (
          <form {...b.form}>
            <label>Ad soyad<input {...b.alan('ad')} autoComplete="name" /><Hata b={b} ad="ad" /></label>
            <label>Şirket<input {...b.alan('kurum')} autoComplete="organization" /><Hata b={b} ad="kurum" /></label>
            <label>E-posta<input {...b.alan('eposta')} type="email" autoComplete="email" /><Hata b={b} ad="eposta" /></label>
            <label>Mesajınız<textarea {...b.alan('mesaj')} rows={4} /><Hata b={b} ad="mesaj" /></label>
            <button className="dugme">Gönder <IconArrowRight size={20} stroke={2.25} aria-hidden="true" /></button>
          </form>
        )}
      </section>
      <footer className="altbilgi">
        <p>Örnek Yapı · Bu sayfa sahne iskeletinin başlangıç şablonudur.</p>
        <a href="#acilis" onClick={git}>Başa dön <IconArrowUp size={18} stroke={2.25} aria-hidden="true" /></a>
      </footer>
    </>
  )
}
