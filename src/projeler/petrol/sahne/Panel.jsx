import { useEffect } from 'react'
import { Leva, useControls } from 'leva'
import { AYAR } from './kamera.js'

const a = (deger, min, max, step, label) => ({ value: deger, min, max, step, label })

export default function Panel({ degis }) {
  const v = useControls({
    gunesSapma: a(AYAR.gunesSapma, -30, 30, 0.5, 'Güneş yönü'),
    gunesYukseklik: a(AYAR.gunesYukseklik, 4, 60, 1, 'Güneş yüksekliği'),
    gunesGuc: a(AYAR.gunesGuc, 0, 12, 0.1, 'Güneş gücü'),
    dolgu: a(AYAR.dolgu, 0, 5, 0.1, 'Ön ışık'),
    ortam: a(AYAR.ortam, 0, 3, 0.05, 'Ortam ışığı'),
    manzara: a(AYAR.manzara, 0.3, 3, 0.05, 'Manzara parlaklığı'),
    pus: { value: AYAR.pus, label: 'Pus rengi' },
    pusBas: a(AYAR.pusBas, 0, 60, 1, 'Pus başlangıcı'),
    pusSon: a(AYAR.pusSon, 40, 250, 1, 'Pus sonu'),
    parlama: a(AYAR.parlama, 0, 3, 0.05, 'Parlama'),
    koseGolge: a(AYAR.koseGolge, 0, 1, 0.05, 'Köşe gölgesi'),
  })
  useEffect(() => { degis(v) }, [JSON.stringify(v)])
  return <Leva titleBar={{ title: 'Sahne ayarları' }} />
}
