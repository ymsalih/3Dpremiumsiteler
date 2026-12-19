import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import {
  IconArrowDown, IconArrowUp, IconCheck, IconDownload, IconEdit, IconKey, IconLock,
  IconLogout, IconPhoto, IconPlus, IconRestore, IconTrash, IconUpload, IconX,
} from '@tabler/icons-react'
import {
  fiyatBicimle, gorselSikistir, ilanlariKaydet, ilanlariSifirla,
  jsonIndir, jsonYukle, oturumAcikMi, oturumAyarla, sifreDogrula, sifreGuncelle,
} from './ilanDeposu.js'

const BOS_FORM = {
  id: null,
  marka: '',
  model: '',
  fiyat: '',
  aciklama: '',
  foto: '',
  etiket: 'Güncel İlan',
  kategori: '',
  motor: '',
  guc: '',
  vites: '',
  yakit: '',
  cekis: '',
  sahibinden: '',
  tip: 'sedan',
  renk: '#20242c',
}

// Tarayıcı içi şifreli ilan yönetim paneli (lazy yüklenir: normal ziyaretçiye sıfır ek yük).
export default function IlanPaneli({ ilanlar, degistir, kapat }) {
  const [giris, setGiris] = useState(oturumAcikMi)
  const [sifre, setSifre] = useState('')
  const [sifreHata, setSifreHata] = useState('')
  const [form, setForm] = useState(BOS_FORM)
  const [durum, setDurum] = useState('')
  const [hata, setHata] = useState('')
  const [yukleniyor, setYukleniyor] = useState(false)
  const [sifreMod, setSifreMod] = useState(false)
  const [yeniSifre, setYeniSifre] = useState('')
  const [surukle, setSurukle] = useState(false)
  const fotoSec = useRef()
  const jsonSec = useRef()

  useEffect(() => {
    const tus = (e) => { if (e.key === 'Escape') kapat() }
    window.addEventListener('keydown', tus)
    return () => window.removeEventListener('keydown', tus)
  }, [kapat])

  const bildir = (mesaj, hataMi = false) => {
    if (hataMi) { setHata(mesaj); setDurum('') }
    else { setDurum(mesaj); setHata('') }
  }

  const uygula = (yeniListe, mesaj) => {
    const sonuc = ilanlariKaydet(yeniListe)
    if (!sonuc.ok) { bildir(sonuc.hata, true); return false }
    degistir(yeniListe)
    bildir(mesaj)
    return true
  }

  const girisYap = (e) => {
    e.preventDefault()
    if (sifreDogrula(sifre)) {
      oturumAyarla(true)
      setGiris(true)
      setSifre('')
      setSifreHata('')
    } else {
      setSifreHata('Şifre hatalı. Tekrar deneyin.')
    }
  }

  const cikisYap = () => {
    oturumAyarla(false)
    setGiris(false)
    setSifreMod(false)
  }

  const dosyaIsle = async (dosya) => {
    if (!dosya) return
    setYukleniyor(true)
    setHata('')
    try {
      const veri = await gorselSikistir(dosya)
      setForm((f) => ({ ...f, foto: veri }))
      bildir('Görsel otomatik sıkıştırıldı ve hazırlandı.')
    } catch (err) {
      bildir(err.message || 'Görsel yüklenemedi.', true)
    } finally {
      setYukleniyor(false)
    }
  }

  const kaydet = (e) => {
    e.preventDefault()
    const marka = form.marka.trim()
    const model = form.model.trim()
    if (!marka || !model) {
      bildir('Lütfen marka ve model alanlarını doldurun.', true)
      return
    }
    const kayit = {
      ...form,
      id: form.id ?? Date.now(),
      marka,
      model,
      fiyat: form.fiyat.trim(),
      aciklama: form.aciklama.trim(),
      etiket: form.etiket.trim() || 'Güncel İlan',
      kategori: form.kategori.trim(),
      motor: form.motor.trim(),
      guc: form.guc.trim(),
      vites: form.vites.trim(),
      yakit: form.yakit.trim(),
      cekis: form.cekis.trim(),
      sahibinden: form.sahibinden.trim(),
      foto: form.foto.trim(),
    }
    const varMi = ilanlar.some((a) => a.id === kayit.id)
    const yeniListe = varMi ? ilanlar.map((a) => (a.id === kayit.id ? kayit : a)) : [kayit, ...ilanlar]
    if (uygula(yeniListe, varMi ? `"${marka} ${model}" güncellendi.` : `"${marka} ${model}" vitrine eklendi.`)) {
      setForm(BOS_FORM)
    }
  }

  const duzenle = (a) => {
    setForm({ ...BOS_FORM, ...a, fiyat: a.fiyat ?? '' })
    setHata('')
    setDurum('')
  }

  const sil = (a) => {
    if (!window.confirm(`"${a.marka} ${a.model}" ilanını silmek istediğinize emin misiniz?`)) return
    const kalan = ilanlar.filter((x) => x.id !== a.id)
    if (kalan.length === 0) {
      bildir('Vitrinde en az 1 ilan bulunmalıdır.', true)
      return
    }
    if (uygula(kalan, `"${a.marka} ${a.model}" silindi.`) && form.id === a.id) setForm(BOS_FORM)
  }

  const tasi = (idx, yon) => {
    const hedef = idx + yon
    if (hedef < 0 || hedef >= ilanlar.length) return
    const kopya = [...ilanlar]
    ;[kopya[idx], kopya[hedef]] = [kopya[hedef], kopya[idx]]
    uygula(kopya, 'İlan sırası güncellendi.')
  }

  const sifirla = () => {
    if (!window.confirm('Tüm özel değişiklikler silinip varsayılan 4 showroom aracına dönülsün mü?')) return
    const vars = ilanlariSifirla()
    degistir(vars)
    setForm(BOS_FORM)
    bildir('Varsayılan showroom seçkisine dönüldü.')
  }

  const jsonIceAktar = async (e) => {
    const dosya = e.target.files?.[0]
    e.target.value = ''
    if (!dosya) return
    try {
      const liste = await jsonYukle(dosya)
      uygula(liste, `${liste.length} ilan JSON dosyasından yüklendi.`)
      setForm(BOS_FORM)
    } catch (err) {
      bildir(err.message || 'JSON yüklenemedi.', true)
    }
  }

  const sifreKaydet = (e) => {
    e.preventDefault()
    if (!sifreGuncelle(yeniSifre)) {
      bildir('Yeni şifre en az 4 karakter olmalıdır.', true)
      return
    }
    setYeniSifre('')
    setSifreMod(false)
    bildir('Panel şifresi güncellendi.')
  }

  const alan = (ad) => ({
    value: form[ad] ?? '',
    onChange: (e) => setForm((f) => ({ ...f, [ad]: e.target.value })),
  })

  return createPortal(
    <div className="ip-arka" role="dialog" aria-modal="true" aria-label="İlan Yönetim Paneli" onClick={(e) => { if (e.target === e.currentTarget) kapat() }} data-lenis-prevent>
      <div className={`ip-kutu ${giris ? 'genis' : 'dar'}`}>
        <header className="ip-ust">
          <div>
            <p className="ip-etiket">YEKAR AUTO · YÖNETİM</p>
            <h3>{giris ? 'İlan Yönetim Paneli' : 'Panel Girişi'}</h3>
          </div>
          <div className="ip-ust-sag">
            {giris && (
              <>
                <button type="button" className="ip-mini" onClick={() => jsonIndir(ilanlar)} title="İlanları JSON olarak yedekle">
                  <IconDownload size={16} /> Yedekle
                </button>
                <button type="button" className="ip-mini" onClick={() => jsonSec.current?.click()} title="JSON yedeğinden geri yükle">
                  <IconUpload size={16} /> Yükle
                </button>
                <input ref={jsonSec} type="file" accept="application/json,.json" hidden onChange={jsonIceAktar} />
                <button type="button" className="ip-mini" onClick={() => setSifreMod((v) => !v)} title="Panel şifresini değiştir">
                  <IconKey size={16} /> Şifre
                </button>
                <button type="button" className="ip-mini" onClick={cikisYap} title="Oturumu kapat">
                  <IconLogout size={16} />
                </button>
              </>
            )}
            <button type="button" className="ip-kapat" onClick={kapat} aria-label="Paneli kapat">
              <IconX size={20} />
            </button>
          </div>
        </header>

        {!giris ? (
          <form className="ip-giris" onSubmit={girisYap}>
            <div className="ip-kilit"><IconLock size={26} /></div>
            <p className="ip-aciklama">İlan eklemek, fotoğraf ve fiyat güncellemek için yönetim şifresini girin.</p>
            <label>
              Yönetim Şifresi
              <input
                type="password"
                value={sifre}
                onChange={(e) => { setSifre(e.target.value); setSifreHata('') }}
                placeholder="Şifrenizi yazın"
                autoFocus
              />
            </label>
            {sifreHata && <p className="ip-mesaj hata">{sifreHata}</p>}
            <button className="dugme ip-tam">Panele Gir</button>
            <p className="ip-ipucu">Varsayılan şifre <code>araclar.js</code> dosyasındaki <code>panelSifre</code> değeridir (ilk kurulumda <code>yekar2026</code>).</p>
          </form>
        ) : (
          <div className="ip-govde">
            {sifreMod && (
              <form className="ip-sifre-bar" onSubmit={sifreKaydet}>
                <input
                  type="password"
                  value={yeniSifre}
                  onChange={(e) => setYeniSifre(e.target.value)}
                  placeholder="Yeni şifre (en az 4 karakter)"
                  minLength={4}
                />
                <button className="ip-mini vurgu" type="submit"><IconCheck size={15} /> Kaydet</button>
                <button className="ip-mini" type="button" onClick={() => setSifreMod(false)}>Vazgeç</button>
              </form>
            )}

            {(durum || hata) && (
              <p className={`ip-mesaj ${hata ? 'hata' : 'basari'}`} role="status">{hata || durum}</p>
            )}

            <div className="ip-sutunlar">
              {/* Sol: Mevcut İlanlar */}
              <aside className="ip-liste-kutu">
                <div className="ip-bolum-ust">
                  <h4>Yayındaki İlanlar ({ilanlar.length})</h4>
                  <button type="button" className="ip-mini vurgu" onClick={() => { setForm(BOS_FORM); setHata(''); setDurum('') }}>
                    <IconPlus size={15} /> Yeni İlan
                  </button>
                </div>
                <ul className="ip-liste">
                  {ilanlar.map((a, idx) => (
                    <li key={a.id} className={form.id === a.id ? 'aktif' : ''}>
                      <div className="ip-kucuk-foto">
                        {a.foto ? <img src={a.foto} alt={`${a.marka} ${a.model}`} /> : <IconPhoto size={18} />}
                      </div>
                      <div className="ip-oge-bilgi">
                        <strong>{a.marka} {a.model}</strong>
                        <span>{a.fiyat ? fiyatBicimle(a.fiyat) : 'Sembolik (fiyatsız)'}</span>
                      </div>
                      <div className="ip-oge-islem">
                        <button type="button" onClick={() => tasi(idx, -1)} disabled={idx === 0} title="Yukarı taşı"><IconArrowUp size={15} /></button>
                        <button type="button" onClick={() => tasi(idx, 1)} disabled={idx === ilanlar.length - 1} title="Aşağı taşı"><IconArrowDown size={15} /></button>
                        <button type="button" onClick={() => duzenle(a)} title="Düzenle"><IconEdit size={15} /></button>
                        <button type="button" className="sil" onClick={() => sil(a)} title="Sil"><IconTrash size={15} /></button>
                      </div>
                    </li>
                  ))}
                </ul>
                <button type="button" className="ip-sifirla" onClick={sifirla}>
                  <IconRestore size={15} /> Varsayılan vitrine dön
                </button>
              </aside>

              {/* Sağ: Ekle / Düzenle Formu */}
              <form className="ip-form" onSubmit={kaydet}>
                <div className="ip-bolum-ust">
                  <h4>{form.id ? `Düzenle: ${form.marka} ${form.model}` : 'Yeni İlan Ekle'}</h4>
                  {form.id && <button type="button" className="ip-mini" onClick={() => setForm(BOS_FORM)}>İptal</button>}
                </div>

                {/* Görsel Yükleme Alanı */}
                <div
                  className={`ip-foto-alan ${surukle ? 'surukle' : ''}`}
                  onDragOver={(e) => { e.preventDefault(); setSurukle(true) }}
                  onDragLeave={() => setSurukle(false)}
                  onDrop={(e) => { e.preventDefault(); setSurukle(false); dosyaIsle(e.dataTransfer.files?.[0]) }}
                  onClick={() => fotoSec.current?.click()}
                >
                  {form.foto ? (
                    <>
                      <img src={form.foto} alt="Önizleme" />
                      <span className="ip-foto-degistir">Görseli değiştirmek için tıklayın veya sürükleyin</span>
                    </>
                  ) : (
                    <div className="ip-foto-bos">
                      <IconPhoto size={28} />
                      <strong>{yukleniyor ? 'Görsel sıkıştırılıyor…' : 'Araç görseli yükle'}</strong>
                      <span>Tıklayın veya sürükleyip bırakın (otomatik WebP sıkıştırma)</span>
                    </div>
                  )}
                  <input ref={fotoSec} type="file" accept="image/*" hidden onChange={(e) => dosyaIsle(e.target.files?.[0])} />
                </div>

                <div className="ip-ikili">
                  <label>Marka *<input {...alan('marka')} placeholder="Ör. Porsche" required /></label>
                  <label>Model *<input {...alan('model')} placeholder="Ör. 911 Carrera GTS" required /></label>
                </div>

                <div className="ip-ikili">
                  <label>
                    Fiyat (isteğe bağlı)
                    <input {...alan('fiyat')} placeholder="Ör. 14500000 (boş = sembolik)" />
                  </label>
                  <label>
                    Görsel Linki (isteğe bağlı)
                    <input {...alan('foto')} placeholder="/stok/arac-1.webp veya https://..." />
                  </label>
                </div>

                <label>
                  Açıklama
                  <textarea {...alan('aciklama')} rows={3} placeholder="Araç durumu, donanım, ekspertiz özeti ve öne çıkan detaylar…" />
                </label>

                <div className="ip-uclu">
                  <label>Etiket<input {...alan('etiket')} placeholder="Güncel İlan" /></label>
                  <label>Kategori<input {...alan('kategori')} placeholder="Süper Spor / SUV" /></label>
                  <label>Sahibinden Linki<input {...alan('sahibinden')} placeholder="https://www.sahibinden.com/..." /></label>
                </div>

                <details className="ip-detay">
                  <summary>Teknik özellikler (isteğe bağlı)</summary>
                  <div className="ip-ikili">
                    <label>Motor<input {...alan('motor')} placeholder="Ör. 3.0 Çift Turbo" /></label>
                    <label>Güç<input {...alan('guc')} placeholder="Ör. 480 BG" /></label>
                    <label>Şanzıman<input {...alan('vites')} placeholder="Ör. 8 İleri PDK" /></label>
                    <label>Yakıt<input {...alan('yakit')} placeholder="Ör. Benzin" /></label>
                    <label>Çekiş<input {...alan('cekis')} placeholder="Ör. AWD" /></label>
                  </div>
                </details>

                <div className="ip-form-alt">
                  <button type="submit" className="dugme" disabled={yukleniyor}>
                    <IconCheck size={18} /> {form.id ? 'Değişiklikleri Kaydet' : 'Vitrine Ekle'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>,
    document.body,
  )
}
