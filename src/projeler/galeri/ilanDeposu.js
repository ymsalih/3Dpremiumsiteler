// Tarayıcı içi ilan veri katmanı: localStorage kalıcılığı, otomatik WebP görsel sıkıştırma,
// fiyat biçimlendirme, JSON yedekleme/geri yükleme ve şifre doğrulama.
import { iletisim, stok as VARSAYILAN_STOK } from './araclar.js'

const DEPO_ANAHTAR = 'yekar_ilanlar_v1'
const SIFRE_ANAHTAR = 'yekar_panel_sifre_v1'
const OTURUM_ANAHTAR = 'yekar_panel_oturum_v1'

export function ilanlariOku() {
  if (typeof window === 'undefined') return VARSAYILAN_STOK
  try {
    const ham = localStorage.getItem(DEPO_ANAHTAR)
    if (!ham) return VARSAYILAN_STOK
    const liste = JSON.parse(ham)
    return Array.isArray(liste) && liste.length > 0 ? liste : VARSAYILAN_STOK
  } catch {
    return VARSAYILAN_STOK
  }
}

export function ilanlariKaydet(liste) {
  try {
    localStorage.setItem(DEPO_ANAHTAR, JSON.stringify(liste))
    return { ok: true }
  } catch {
    return {
      ok: false,
      hata: 'Tarayıcı depolama alanı doldu. Eski ilanları silebilir veya daha küçük görseller kullanabilirsiniz.',
    }
  }
}

export function ilanlariSifirla() {
  try { localStorage.removeItem(DEPO_ANAHTAR) } catch {}
  return VARSAYILAN_STOK
}

// Fiyat biçimleyici: saf rakam girilirse "4.850.000 ₺" biçimine çevirir, özel metin varsa korur
export function fiyatBicimle(deger) {
  if (deger === undefined || deger === null) return ''
  const s = String(deger).trim()
  if (!s) return ''
  const rakam = s.replace(/[.\s,₺TLtl]/g, '')
  if (/^\d+$/.test(rakam)) {
    return `${Number(rakam).toLocaleString('tr-TR')} ₺`
  }
  return s
}

// Yüklenen fotoğrafı tarayıcıda 1080×680 sınırında WebP'ye sıkıştırır (~45–90 KB, hızlı açılış)
export function gorselSikistir(dosya, maxEn = 1080, maxBoy = 680) {
  return new Promise((resolve, reject) => {
    const okuyucu = new FileReader()
    okuyucu.onerror = () => reject(new Error('Görsel dosyası okunamadı.'))
    okuyucu.onload = () => {
      const img = new Image()
      img.onerror = () => reject(new Error('Geçerli bir görsel dosyası seçin (JPG, PNG, WebP).'))
      img.onload = () => {
        const oran = Math.min(1, maxEn / img.width, maxBoy / img.height)
        const w = Math.max(1, Math.round(img.width * oran))
        const h = Math.max(1, Math.round(img.height * oran))
        const canvas = document.createElement('canvas')
        canvas.width = w
        canvas.height = h
        const ctx = canvas.getContext('2d')
        ctx.drawImage(img, 0, 0, w, h)
        let veri = canvas.toDataURL('image/webp', 0.82)
        if (!veri.startsWith('data:image/webp')) veri = canvas.toDataURL('image/jpeg', 0.84)
        resolve(veri)
      }
      img.src = okuyucu.result
    }
    okuyucu.readAsDataURL(dosya)
  })
}

export function jsonIndir(liste) {
  const blob = new Blob([JSON.stringify(liste, null, 2)], { type: 'application/json;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = 'yekar-ilanlar.json'
  document.body.appendChild(a)
  a.click()
  a.remove()
  URL.revokeObjectURL(url)
}

export function jsonYukle(dosya) {
  return new Promise((resolve, reject) => {
    const r = new FileReader()
    r.onerror = () => reject(new Error('JSON dosyası okunamadı.'))
    r.onload = () => {
      try {
        const veri = JSON.parse(String(r.result || ''))
        if (!Array.isArray(veri) || veri.length === 0) {
          reject(new Error('Dosyada geçerli ilan listesi bulunamadı.'))
          return
        }
        const temiz = veri
          .filter((x) => x && typeof x === 'object' && (x.marka || x.model))
          .map((x, i) => ({
            id: x.id ?? Date.now() + i,
            marka: String(x.marka || '').trim(),
            model: String(x.model || '').trim(),
            fiyat: x.fiyat ? String(x.fiyat).trim() : '',
            kategori: String(x.kategori || '').trim(),
            etiket: String(x.etiket || 'Vitrin İlanı').trim(),
            aciklama: String(x.aciklama || '').trim(),
            motor: String(x.motor || '').trim(),
            guc: String(x.guc || '').trim(),
            vites: String(x.vites || '').trim(),
            yakit: String(x.yakit || '').trim(),
            cekis: String(x.cekis || '').trim(),
            sahibinden: String(x.sahibinden || '').trim(),
            foto: String(x.foto || '').trim(),
            renk: String(x.renk || '#1c2028'),
            tip: x.tip === 'suv' ? 'suv' : 'sedan',
          }))
        if (!temiz.length) {
          reject(new Error('İlan kayıtlarında marka veya model alanı eksik.'))
          return
        }
        resolve(temiz)
      } catch {
        reject(new Error('Geçersiz JSON biçimi.'))
      }
    }
    r.readAsText(dosya, 'utf-8')
  })
}

export function aktifSifre() {
  try {
    return localStorage.getItem(SIFRE_ANAHTAR) || iletisim.panelSifre || 'yekar2026'
  } catch {
    return iletisim.panelSifre || 'yekar2026'
  }
}

export function sifreDogrula(girilen) {
  return String(girilen || '').trim() === aktifSifre()
}

export function sifreGuncelle(yeni) {
  const s = String(yeni || '').trim()
  if (s.length < 4) return false
  try {
    localStorage.setItem(SIFRE_ANAHTAR, s)
    return true
  } catch {
    return false
  }
}

export function oturumAcikMi() {
  try { return sessionStorage.getItem(OTURUM_ANAHTAR) === '1' } catch { return false }
}

export function oturumAyarla(acik) {
  try {
    if (acik) sessionStorage.setItem(OTURUM_ANAHTAR, '1')
    else sessionStorage.removeItem(OTURUM_ANAHTAR)
  } catch {}
}
