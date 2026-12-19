import { useRef, useState } from 'react'

// İletişim / iş birliği formunun mantığı. Görünüm projeye aittir; bu dosya yalnızca doğrulama ve durumu tutar.
// Kural: alan adı → (değer) => true ya da hata metni
export const KURAL = {
  ad: (v) => v.trim().length > 1 || 'Adınızı ve soyadınızı yazın.',
  kurum: (v) => v.trim().length > 1 || 'Şirketinizin adını yazın.',
  eposta: (v) => /^\S+@\S+\.\S{2,}$/.test(v.trim()) || 'Geçerli bir e-posta yazın. Örnek: ad@sirket.com',
  mesaj: (v) => v.trim().length > 9 || 'İhtiyacınızı en az bir cümleyle anlatın.',
}
export const ADIM = Object.keys(KURAL)

// dolu: geçerli doldurulan alanlar (tasarım bunu görsele çevirebilir) · gonderen: gönderilen değerler
// gonder: isteğe bağlı, (degerler) => Promise. Verilmezse form hiçbir yere veri göndermez (gösterim).
export function useBasvuru({ kural = KURAL, gonder } = {}) {
  const adim = Object.keys(kural)
  const [hata, setHata] = useState({})
  const [dolu, setDolu] = useState([])
  const [gonderen, setGonderen] = useState(null)
  const sonuc = useRef()
  const bak = (v) => Object.fromEntries(adim.map((k) => [k, kural[k](v[k] ?? '')]).filter(([, x]) => x !== true))
  const oku = (f) => Object.fromEntries(new FormData(f))
  return {
    hata, dolu, gonderen, sonuc,
    sifirla: () => { setGonderen(null); setDolu([]) },
    form: {
      noValidate: true,
      onSubmit: async (e) => {
        e.preventDefault()
        const f = e.currentTarget, v = oku(f), h = bak(v), ilk = Object.keys(h)[0]
        setHata(h)
        if (ilk) return f.elements[ilk].focus()
        if (gonder) await gonder(v)
        setGonderen(v)
        requestAnimationFrame(() => sonuc.current?.focus({ preventScroll: true }))
      },
      onChange: (e) => {
        const h = bak(oku(e.currentTarget))
        setDolu(adim.filter((k) => !h[k]))
        // Hatalı alan düzeltildiği anda uyarısı kalkar
        setHata((o) => Object.fromEntries(Object.keys(o).filter((k) => h[k]).map((k) => [k, h[k]])))
      },
    },
    // Girdinin hata bağlantıları (ekran okuyucular için)
    alan: (ad) => ({ id: ad, name: ad, 'aria-invalid': !!hata[ad], 'aria-describedby': hata[ad] ? `${ad}-hata` : undefined }),
  }
}

export const Hata = ({ b, ad }) => b.hata[ad] ? <span id={`${ad}-hata`} className="hata">{b.hata[ad]}</span> : null
