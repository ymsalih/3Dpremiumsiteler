// İki direkli ekspertiz lifti: npm run model. Araç ekseni x, direkler yanlarda (y = ±1.6).
// Gruplar: sabit (direkler, üst kiriş), kol (araçla birlikte yükselen taşıyıcı ve kollar)
import { box, cyl, f, p, tube, uret, yanlar } from './yardimci.mjs'

const Y = 1.62
for (const s of yanlar) {
  p('sabit', 'lift', box(0.34, 0.4, 3.9, [0, s * Y, 1.95], 0.02))
  p('sabit', 'koyu', box(0.7, 0.7, 0.03, [0, s * Y, 0.015], 0.005))
  p('sabit', 'uyari', box(0.36, 0.42, 0.12, [0, s * Y, 3.3], 0))
  // Direğin iç yüzündeki ray
  p('sabit', 'krom', box(0.12, 0.04, 3.5, [0, s * (Y - 0.22), 1.95], 0))
}
p('sabit', 'lift', box(0.24, Y * 2 + 0.4, 0.24, [0, 0, 4.0], 0.02))
p('sabit', 'koyu', box(0.3, 0.32, 0.7, [0, Y + 0.38, 1.1], 0.02), box(0.42, Y * 2, 0.025, [0, 0, 0.0125], 0))
p('sabit', 'siyah', tube([[0, Y + 0.38, 1.45], [0, Y + 0.3, 3.95], [0, 0, 4.15], [0, -Y, 3.95]], 0.025))

// ===== Taşıyıcı ve kollar (z = 0 dinlenme konumu) =====
for (const s of yanlar) {
  p('kol', 'koyu', box(0.42, 0.22, 0.9, [0, s * (Y - 0.33), 0.5], 0.02))
  for (const d of yanlar) {
    // Taşıyıcıdan aracın altına uzanan kol
    const y0 = s * (Y - 0.33), y1 = s * 0.5, x1 = d * 1.24
    const ax = x1 / 2, ay = (y0 + y1) / 2, a = Math.atan2(y1 - y0, x1) * 180 / Math.PI
    p('kol', 'lift', `box(${f(Math.hypot(x1, y1 - y0))},0.14,0.1) | bevel(all,0.01) | rot(0,0,${f(a)}) | move(${f(ax)},${f(ay)},0.12)`)
    p('kol', 'siyah', cyl(0.1, 0.06, [d * 1.24, s * 0.5, 0.2], 'z', 20))
  }
}

uret('lift')
