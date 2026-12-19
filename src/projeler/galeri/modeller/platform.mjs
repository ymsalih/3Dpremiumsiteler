// Döner platform: npm run model. Merkez orijinde; sitede PLATFORM noktasına konur.
// Gruplar: sabit (taban ve ışık halkası), don (araçla birlikte dönen tabla)
import { PLATFORM } from '../sahne/olcu.js'
import { PI, cos, cyl, disk, f, p, range, sin, uret } from './yardimci.mjs'

const R = PLATFORM.r, U = PLATFORM.ust
p('sabit', 'koyu', `revolve([(0,0),(${R + 0.12},0),(${R + 0.12},0.08),(${R},0.12),(0,0.12)],segs=96)`)
p('sabit', 'isik', `pipe(${R + 0.06},${R - 0.02},0.03,segs=96) | move(0,0,0.115)`)

p('don', 'platform', disk(R - 0.08, U - 0.12, [0, 0, 0.12 + (U - 0.12) / 2], 'z', 0.02).replace('segs=40', 'segs=96'))
p('don', 'krom', `pipe(${R - 0.3},${R - 0.36},0.012,segs=96) | move(0,0,${f(U + 0.004)})`)
// Tablada ince ışınlar
range(24).forEach((i) => {
  const a = (2 * PI * i) / 24, r = (R - 0.3) * 0.62
  p('don', 'koyu', `box(${f(R * 0.7)},0.018,0.01) | rot(0,0,${f((a * 180) / PI)}) | move(${f(cos(a) * r)},${f(sin(a) * r)},${f(U + 0.003)})`)
})
p('don', 'krom', cyl(0.5, 0.012, [0, 0, U + 0.004], 'z', 48))

uret('platform')
