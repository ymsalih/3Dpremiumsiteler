import { IconArrowUp } from '@tabler/icons-react'

// Raman Petrol'ün bütün hikâyesi kurgudur
export const METIN = {
  ad: ['Raman, Batman\'ın güneyinde sırtını güneşe veren dağ. İlk kuyumuzu onun eteğine açtık, adını da ondan aldık.', 'O gün üç kişiydik. Bugün kuyuyu açan, petrolü işleyen ve tankeri yola çıkaran tek bir ekibiz. Dağ hâlâ her sabah işe giderken karşımızda.'],
  vizyon: 'Batman\'ın petrolünü Batman\'ın emeğiyle değere dönüştüren, bölgenin en güvenilir enerji ortağı olmak.',
  misyon: 'Her varili güvenle çıkarmak, özenle işlemek ve söz verdiğimiz günde teslim etmek. Bunu yaparken toprağı, suyu ve ekibimizi korumak.',
}
export const TARIH = [
  [1968, 'Üç usta, bir kamyonet', 'Kuyu bakımı yapan üç usta paralarını birleştirip eski bir kamyonet aldı. Kapısına elle "Raman" yazdılar.'],
  [1974, 'Sabır', 'İki kuru kuyudan sonra üçüncüsünde petrole ulaştık. On dört ay süren sondajın ardından kuyunun adını Sabır koyduk.'],
  [1983, 'Altı kilometre boru', 'Sabır\'ı tanklara bağlayan hattı bir yazda döşedik. Son kaynağı, ekibin en genci attı.'],
  [1991, 'Yeşil tanker', 'İlk tankerimizi pompalardan artan boyayla boyadık. O yeşil, o günden beri rengimiz.'],
  [1998, 'İlk kolon', 'Kendi rafinerimizin ilk kolonunu ateşledik. Artık ham petrol değil, ürün satıyorduk.'],
  [2009, 'Varil hattı', 'Dolum bandı kuruldu. Elle bir günde doldurduğumuz varilleri bir saatte doldurur olduk.'],
  [2018, 'Yüz tanker', 'Filomuz yüz araca ulaştı. İlk yeşil tanker emekli oldu, şimdi fabrikanın kapısında duruyor.'],
  [2026, 'Sabır hâlâ çalışıyor', 'İlk kuyumuz elli ikinci yılında. At kafası her sabah aynı tempoyla inip kalkıyor.'],
]
export const KONULAR = ['Akaryakıt tedariki', 'Taşıma ve lojistik', 'Saha hizmetleri', 'Başka bir konu']

// Form mantığı çekirdekte (src/cekirdek/form.jsx); arşivdeki tasarımlar da buradan alsın diye yeniden dışa aktarılır
export { ADIM, Hata, useBasvuru } from '@cekirdek/form.jsx'

export function Sonuc({ b, baslik }) {
  return (
    <div className="sonuc" ref={b.sonuc} tabIndex={-1} role="status">
      <h3>{baslik}</h3>
      <p>Teşekkürler {b.gonderen.ad.trim()}, başvurunuz eksiksiz. Raman Petrol kurgusal bir şirket olduğu için bu form bir gösterimdir: yazdıklarınız hiçbir yere gönderilmedi ve kaydedilmedi.</p>
      <button type="button" className="dugme" onClick={b.sifirla}>Yeni başvuru yaz</button>
    </div>
  )
}

export function Altlik({ git }) {
  return (
    <footer className="alt">
      <p className="alt-ad">Raman Petrol</p>
      <p>Raman Petrol ve anlatılan tarihi kurgusaldır. Bu siteyi petrol-design ekibi bir hackathon için tasarladı. 1.361 metre, 1946'da petrole ulaşan gerçek Raman-8 kuyusunun derinliğidir. Dokular ve manzara: Poly Haven (CC0).</p>
      <a href="#yuzey" onClick={git}>Başa dön <IconArrowUp size={18} stroke={2.25} aria-hidden="true" /></a>
    </footer>
  )
}

// Tohumlu gürültüden doğal bir sırt çizgisi: 0..1 arası yükseklikler
export function sirt(tohum, adet, sertlik = 1) {
  return Array.from({ length: adet + 1 }, (_, i) => {
    const x = (i / adet) * 9 + tohum * 7.3
    return 0.5 + Math.sin(x) * 0.22 + Math.sin(x * 2.3 + tohum) * 0.13 + (Math.sin(x * 5.9 + tohum * 2) * 0.07 + Math.sin(x * 13.7) * 0.04 + Math.sin(x * 31.1) * 0.025) * sertlik
  })
}
