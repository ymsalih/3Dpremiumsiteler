// Raman Petrol rafinerisi: npm run model. Merkez sitede (78, 0, -8) noktasına konur.
// Kamera -x -y tarafından bakar; ana kolonun o yüzü kesiktir ve içi görünür.
import { PI, box, cos, cyl, disk, f, iKiris, list, p, range, sin, tube, uret, yanlar } from './yardimci.mjs'

// Dönel gövde: [yarıçap, yükseklik] noktaları
// Eksene değmeyen kesit halkadır; Sculta halkayı ilk nokta sonda yinelenince kapatır
const donel = (nokta, [x, y], segs = 40) => `revolve(${list(nokta.every(([r]) => r > 0.001) ? [...nokta, nokta[0]] : nokta)},segs=${segs}) | move(${f(x)},${f(y)},0)`
const halka = (r, z, at, t = 0.03, segs = 32) => donel([[r - t, z - t], [r + t, z - t], [r + t, z + t], [r - t, z + t]], at, segs)
const cubuk = (a, b, r, segs = 6) => `tube(${list([a, b])},r=${r},segs=${segs})`
const boru = (pts, r = 0.14) => p('sabit', 'celik', `tube(${list(pts)},r=${r},segs=14)`)
const kubbe = (r, z, h = 0.5) => range(7).map((i) => [r * cos((PI / 2) * i / 6), z + r * h * sin((PI / 2) * i / 6)])
// Platform: ızgara, korkuluk ve dikmeler
function platform([x, y], r, z, en = 0.95) {
  p('sabit', 'koyu', donel([[r, z - 0.09], [r + en, z - 0.09], [r + en, z], [r, z]], [x, y], 32))
  p('sabit', 'uyari', halka(r + en - 0.05, z + 1.05, [x, y], 0.028), halka(r + en - 0.05, z + 0.55, [x, y], 0.018))
  range(14).forEach((i) => { const a = (2 * PI * i) / 14, k = r + en - 0.05; p('sabit', 'uyari', cyl(0.024, 1.05, [x + k * cos(a), y + k * sin(a), z + 0.52], 'z', 5)) })
  ;[-2.5, -1.2, 0.4].forEach((a) => p('sabit', 'isik', `sphere(0.11,segs=8) | move(${f(x + (r + en) * cos(a))},${f(y + (r + en) * sin(a))},${f(z + 1.2)})`))
}
function merdiven([x, y], r, a, z0, z1) {
  const n = (u, yan, z) => [x + u * cos(a) - yan * sin(a), y + u * sin(a) + yan * cos(a), z]
  yanlar.forEach((s) => p('sabit', 'uyari', cubuk(n(r + 0.22, s * 0.24, z0), n(r + 0.22, s * 0.24, z1), 0.03)))
  range(Math.floor((z1 - z0) / 0.4)).forEach((i) => p('sabit', 'uyari', cubuk(n(r + 0.22, -0.24, z0 + 0.3 + i * 0.4), n(r + 0.22, 0.24, z0 + 0.3 + i * 0.4), 0.017)))
}

// --- Zemin döşemeleri ---
p('sabit', 'beton', box(26, 9.5, 0.3, [3, 3, 0.05], 0.05), box(14, 5, 0.3, [1, -6.4, 0.05], 0.05))

// --- Ana damıtma kolonu ---
const C = [2, 1.5], RC = 1.75, ALT = 6.2, UST = 19.6, ACI = -30
p('sabit', 'koyu', donel([[0, 0.2], [2.15, 0.2], [2.15, 0.5], [1.85, 0.6], [1.8, 3], [0, 3]], C))
p('sabit', 'acik', donel([[0, 3], [RC, 3], [RC, ALT], [0, ALT]], C, 56))
p('sabit', 'acik', `pipe(${RC},${RC - 0.12},${f(UST - ALT)},segs=72) | cut(box(2.5,4,${f(UST - ALT + 1)}) | move(0,-2,0)) | rot(0,0,${ACI}) | move(${C[0]},${C[1]},${f((UST + ALT) / 2)})`)
p('sabit', 'acik', donel([[0, UST], [RC, UST], [RC, 21.6], ...kubbe(RC, 21.6).slice(1)], C, 56))
;[3, 4.6, UST + 0.1, 21.55].forEach((z) => p('sabit', 'celik', halka(RC + 0.03, z, C, 0.05, 56)))
// Kesitin kenar çerçevesi
const yon = (u, z, v = 0) => { const a = (ACI * PI) / 180; return [C[0] + u * cos(a) + v * sin(a), C[1] + u * sin(a) - v * cos(a), z] }
yanlar.forEach((s) => p('sabit', 'uyari', cubuk(yon(s * 1.25, ALT - 0.05, 1.18), yon(s * 1.25, UST + 0.05, 1.18), 0.07, 8)))
// Katlar: ısı yukarı doğru azalır, ürün hafifler
const KAT = 11
range(KAT).forEach((i) => {
  const z = ALT + 0.15 + i * ((UST - ALT - 0.5) / KAT), urun = ['u3', 'u3', 'u3', 'u2', 'u2', 'u2', 'u1', 'u1', 'u1', 'u0', 'u0'][i]
  p('sabit', 'celik', donel([[0, z], [RC - 0.13, z], [RC - 0.13, z + 0.06], [0, z + 0.06]], C, 48))
  p('sabit', urun, donel([[0, z + 0.06], [RC - 0.16, z + 0.06], [RC - 0.16, z + 0.3], [0, z + 0.3]], C, 48))
  // Kabarcık başlıkları
  ;[-0.85, -0.3, 0.3, 0.85].forEach((u) => p('sabit', 'celik', disk(0.15, 0.2, yon(u, z + 0.38, 0.55), 'z', 0.04)))
})
// Kolon platformları kesiği kapatmasın diye tepede ve dipte
platform(C, RC, 21.4); platform(C, RC, 5.2)
merdiven(C, RC, 0.2, 5.2, 21.4)
p('sabit', 'celik', disk(0.3, 0.6, [C[0], C[1], 22.7]))
boru([[C[0], C[1], 22.6], [C[0], C[1], 23.6], [C[0] + 0.3, C[1] + 0.3, 24], [C[0] + 2.4, C[1] + 1.1, 24], [C[0] + 2.7, C[1] + 1.2, 23.6], [C[0] + 2.7, C[1] + 1.2, 7]], 0.26)
// Yan çekişler: her ürün kendi hattından iner
;[8.5, 12, 15.6].forEach((z, i) => boru([[C[0] + 1.5, C[1] + 0.4, z], [C[0] + 3.3 + i * 0.45, C[1] + 0.1, z], [C[0] + 3.5 + i * 0.45, C[1] + 0.1, z - 0.3], [C[0] + 3.5 + i * 0.45, C[1] + 0.1, 6.2]], 0.12))

// --- Yardımcı kolonlar ---
for (const [at, r, h, kat] of [[[8.6, 3.6], 1.1, 16.5, [5.5, 11, 16]], [[12.2, 3], 0.8, 19.5, [7, 13, 19]], [[15, 4.4], 0.95, 12, [6, 11.5]]]) {
  p('sabit', 'koyu', donel([[0, 0.2], [r + 0.3, 0.2], [r + 0.3, 0.45], [r + 0.05, 0.55], [r + 0.05, 2.2], [0, 2.2]], at))
  p('sabit', 'acik', donel([[0, 2.2], [r, 2.2], [r, h], ...kubbe(r, h).slice(1)], at))
  range(Math.floor((h - 2) / 2.6)).forEach((i) => p('sabit', 'celik', halka(r + 0.015, 2.2 + i * 2.6, at, 0.035)))
  kat.forEach((z) => platform(at, r, z, 0.8))
  merdiven(at, r, -1.9, 2.4, kat.at(-1))
  boru([[at[0], at[1], h + r * 0.45], [at[0], at[1], h + 1.1], [at[0] + 0.3, at[1] + 0.2, h + 1.4], [at[0] + r + 0.5, at[1] + 0.3, h + 1.4], [at[0] + r + 0.7, at[1] + 0.3, h + 1.1], [at[0] + r + 0.7, at[1] + 0.3, 6]], 0.15)
}

// --- Fırın ve baca ---
const F = [-6.2, 3]
p('sabit', 'koyu', ...[-2.6, 0, 2.6].flatMap((a) => [-1.7, 1.7].map((b) => box(0.28, 0.28, 2, [F[0] + a, F[1] + b, 1.1]))))
p('sabit', 'acik', box(6, 4.2, 4.6, [F[0], F[1], 4.3], 0.06))
range(6).forEach((i) => yanlar.forEach((s) => p('sabit', 'koyu', box(0.12, 0.12, 4.6, [F[0] - 2.75 + i * 1.1, F[1] + s * 2.14, 4.3], 0))))
range(4).forEach((i) => yanlar.forEach((s) => p('sabit', 'koyu', box(0.12, 0.12, 4.6, [F[0] + s * 3.04, F[1] - 1.8 + i * 1.2, 4.3], 0))))
;[2.3, 4.3, 6.4].forEach((z) => p('sabit', 'koyu', box(6.2, 4.4, 0.13, [F[0], F[1], z], 0)))
p('sabit', 'isik', ...range(5).map((i) => box(0.34, 0.06, 0.34, [F[0] - 2.2 + i * 1.1, F[1] - 2.12, 3.1], 0)))
p('sabit', 'acik', `revolve([(0,6.5),(3,6.5),(1.41,8.2),(0,8.2)],segs=6) | move(${F[0]},${F[1]},0)`)
p('sabit', 'acik', box(2, 2, 2.2, [F[0], F[1], 9.2], 0.03))
p('sabit', 'koyu', donel([[0, 10.2], [0.95, 10.2], [0.72, 11], [0.66, 19], [0.74, 19.05], [0.74, 19.3], [0.5, 19.3], [0.5, 18.6], [0, 18.6]], F))
p('sabit', 'uyari', donel([[0.5, 16.6], [0.71, 16.6], [0.695, 17.6], [0.5, 17.6]], F), donel([[0.5, 14.6], [0.73, 14.6], [0.71, 15.6], [0.5, 15.6]], F))
platform(F, 0.75, 12.4, 0.8)
boru([[F[0] + 3, F[1] - 0.6, 5.6], [-1.6, F[1] - 0.6, 5.6], [-0.9, 2.1, 5.6], [0.4, 1.6, 5.6]], 0.24)

// --- Boru köprüsü ---
const KY = -3.1
range(7).forEach((i) => {
  const x = -15 + i * 5.2
  yanlar.forEach((s) => p('sabit', 'boya', iKiris(5.8, 0.26, 0.26, [0, 0, 0], 'x').replace(/ \| move\(0,0,0\)$/, '') + ` | rot(0,90,0) | move(${f(x)},${f(KY + s * 1.6)},2.95)`))
  ;[3.9, 5.7].forEach((z) => p('sabit', 'boya', iKiris(3.6, 0.26, 0.2, [x, KY, z], 'y')))
  yanlar.forEach((s) => p('sabit', 'beton', box(0.6, 0.6, 0.5, [x, KY + s * 1.6, 0.15], 0.03)))
  if (i < 6 && i % 2 === 0) yanlar.forEach((s) => p('sabit', 'boya', cubuk([x, KY + s * 1.6, 0.6], [x + 5.2, KY + s * 1.6, 3.8], 0.05), cubuk([x, KY + s * 1.6, 3.8], [x + 5.2, KY + s * 1.6, 0.6], 0.05)))
})
yanlar.forEach((s) => [3.9, 5.7].forEach((z) => p('sabit', 'boya', iKiris(31.4, 0.22, 0.16, [0.6, KY + s * 1.6, z], 'x'))))
;[[-1.25, 0.16, 'celik'], [-0.75, 0.11, 'uyari'], [-0.3, 0.2, 'celik'], [0.25, 0.13, 'boya'], [0.7, 0.16, 'celik'], [1.2, 0.1, 'pas']].forEach(([y, r, m], i) => {
  p('sabit', m, cyl(r, 32, [0.6, KY + y, 4.03 + r], 'x', 14))
  if (i < 5) p('sabit', m === 'pas' ? 'celik' : m, cyl(r * 0.9, 32, [0.6, KY + y + 0.1, 5.83 + r], 'x', 14))
})
// Hava soğutucuları köprünün üstünde
;[-11, -6.4, 9.6, 14].forEach((x) => {
  p('sabit', 'acik', box(3.8, 3.5, 0.5, [x, KY, 7.4], 0.03))
  ;[[-1.7, -1.5], [1.7, -1.5], [-1.7, 1.5], [1.7, 1.5]].forEach(([a, b]) => p('sabit', 'koyu', box(0.14, 0.14, 1.4, [x + a, KY + b, 6.5], 0)))
  ;[-0.95, 0.95].forEach((a) => p('sabit', 'koyu', donel([[0.72, 7.6], [0.82, 7.6], [0.9, 8.1], [0.8, 8.1]], [x + a, KY], 28), disk(0.14, 0.2, [x + a, KY, 7.85]), box(1.4, 0.16, 0.03, [x + a, KY, 7.9], 0), box(0.16, 1.4, 0.03, [x + a, KY, 7.9], 0)))
})

// --- Isı değiştiriciler ---
;[-4, -1.4, 1.2, 3.8, 6.4].forEach((x, i) => {
  const z = 1.35, r = 0.52, m = i % 2 ? 'boya' : 'acik'
  p('sabit', m, cyl(r, 3.3, [x, -6.5, z], 'y', 32), `sphere(${r},segs=24) | scale(1,0.5,1) | move(${x},-8.15,${z})`)
  ;[-7.95, -7.8, -5.1, -4.95].forEach((y) => p('sabit', 'celik', disk(r + 0.12, 0.09, [x, y, z], 'y', 0.015)))
  ;[-7.2, -5.7].forEach((y) => p('sabit', 'beton', box(0.9, 0.3, 0.85, [x, y, 0.55], 0.02)))
  boru([[x, -7.4, z + 0.4], [x, -7.4, 2.6], [x, -7.1, 2.85], [x, -4.6, 2.85], [x, -4.3, 3.1], [x, -4.3, 4.1]], 0.12)
  p('sabit', 'pas', disk(0.2, 0.06, [x, -7.4, 2.1]), disk(0.2, 0.06, [x, -7.4, 2.2]))
})

// --- Depolama tankları ---
const harfEn = { R: 1, A: 1.02, M: 1.2, N: 1.06, ' ': 0.6, P: 0.96, E: 0.92, T: 0.92, O: 1.02, L: 0.86 }
function tank([x, y], r, h, yazi) {
  p('sabit', 'beton', donel([[0, -0.2], [r + 0.5, -0.2], [r + 0.5, 0.25], [0, 0.25]], [x, y], 48))
  p('sabit', 'acik', donel([[0, 0.25], [r, 0.25], [r, h], [0, h + r * 0.13]], [x, y], 72))
  ;[0.32, h * 0.28, h * 0.56, h].forEach((z) => p('sabit', 'celik', halka(r + 0.02, z, [x, y], 0.04, 72)))
  p('sabit', 'boya', donel([[r - 0.1, h - 1], [r + 0.015, h - 1], [r + 0.015, h - 0.2], [r - 0.1, h - 0.2]], [x, y], 72))
  ;[0.5, 1].forEach((d) => p('sabit', 'uyari', halka(r - 0.12, h + d, [x, y], 0.025, 48)))
  range(26).forEach((i) => { const a = (2 * PI * i) / 26; p('sabit', 'uyari', cyl(0.025, 1, [x + (r - 0.12) * cos(a), y + (r - 0.12) * sin(a), h + 0.5], 'z', 5)) })
  // Gövdeyi saran merdiven
  const a0 = -1.15, n = 30
  range(n).forEach((i) => { const a = a0 + i * 0.045 * (5.5 / r); p('sabit', 'koyu', `box(0.85,0.26,0.05) | rot(0,0,${f((a * 180) / PI)}) | move(${f(x + (r + 0.45) * cos(a))},${f(y + (r + 0.45) * sin(a))},${f(0.4 + (i * (h - 0.4)) / n)})`) })
  const sar = (d) => range(13).map((i) => { const a = a0 + (i / 12) * n * 0.045 * (5.5 / r); return [x + (r + 0.86) * cos(a), y + (r + 0.86) * sin(a), 0.4 + d + (i / 12) * (h - 0.4)] })
  p('sabit', 'uyari', `tube(${list(sar(1))},r=0.03,segs=6)`, `tube(${list(sar(0))},r=0.05,segs=6)`)
  ;[-2.4, -1.4, 2].forEach((a) => p('sabit', 'isik', `sphere(0.11,segs=8) | move(${f(x + r * cos(a))},${f(y + r * sin(a))},${f(h + 1.15)})`))
  if (!yazi) return
  const boy = 1, metin = [...'RAMAN PETROL'], en = metin.map((c) => harfEn[c] * boy * 0.86), top = en.reduce((a, b) => a + b, 0)
  let u = -top / 2
  metin.forEach((c, i) => {
    const a = yazi + (u + en[i] / 2) / r; u += en[i]
    if (c !== ' ') p('sabit', 'boya', `text3d("${c}",height=${boy},depth=0.06) | rot(90,0,0) | align(x,center,0) | align(z,center,${f(h * 0.72)}) | align(y,center,${f(-r - 0.02)}) | rot(0,0,${f((a * 180) / PI + 90)}) | move(${f(x)},${f(y)},0)`)
  })
}
tank([-16.5, 6.5], 5.6, 7.6, -2.04); tank([-17, 20.5], 5.6, 7.6); tank([23.5, 11], 5.2, 7)

// --- Küresel gaz tankları ---
for (const at of [[21.5, -2], [29, -1]]) {
  p('sabit', 'acik', `sphere(2.9,segs=40) | move(${at[0]},${at[1]},4.9)`)
  p('sabit', 'boya', halka(2.91, 4.9, at, 0.07, 48))
  range(8).forEach((i) => { const a = (2 * PI * i) / 8, b = a + PI / 4, k = 2.75; p('sabit', 'koyu', cyl(0.15, 4.9, [at[0] + k * cos(a), at[1] + k * sin(a), 2.45], 'z', 12), cubuk([at[0] + k * cos(a), at[1] + k * sin(a), 0.6], [at[0] + k * cos(b), at[1] + k * sin(b), 3.4], 0.035)) })
  platform(at, 0.3, 7.85, 0.8)
}

// --- Meşale bacası ---
const M = [8, 24], mz = 29
p('sabit', 'celik', cyl(0.28, mz, [M[0], M[1], mz / 2], 'z', 16)); p('sabit', 'koyu', disk(0.45, 1.1, [M[0], M[1], mz], 'z', 0.1))
const ayak = (i, z) => { const a = (2 * PI * i) / 3 + 0.4, k = 2.3 - (1.6 * z) / mz; return [M[0] + k * cos(a), M[1] + k * sin(a), z] }
range(3).forEach((i) => {
  p('sabit', 'uyari', cubuk(ayak(i, 0), ayak(i, mz - 1), 0.1, 8))
  range(9).forEach((k) => { const z = k * 3.1, z2 = z + 3.1; p('sabit', 'uyari', cubuk(ayak(i, z2), ayak(i + 1, z2), 0.05), cubuk(ayak(i, z), ayak(i + 1, z2), 0.045)) })
})

// --- Kumanda binası ve aydınlatma direkleri ---
p('sabit', 'acik', box(6, 3.6, 3, [-11.5, -7.4, 1.6], 0.04)); p('sabit', 'koyu', box(6.5, 4.1, 0.22, [-11.5, -7.4, 3.2], 0.03), box(1.1, 0.8, 0.7, [-10.5, -7, 3.65], 0.03))
p('sabit', 'isik', ...[-13.6, -12.1, -9.2].map((x) => box(1.1, 0.06, 0.95, [x, -9.2, 1.95], 0))); p('sabit', 'boya', box(0.95, 0.08, 2.1, [-10.65, -9.2, 1.15], 0.01))
;[-18, -6.6, 9.5, 17].forEach((x) => {
  p('sabit', 'koyu', cyl(0.08, 7, [x, -9, 3.5], 'z', 8), cubuk([x, -9, 6.9], [x, -10.2, 7.1], 0.05))
  p('sabit', 'isik', box(0.3, 0.6, 0.09, [x, -10.2, 7.05], 0))
})

// --- Kuyudan gelen boru hattı: at kafasının borusu x=14'te biter (burada -64) ---
const BY = -9.75
p('sabit', 'pas', disk(0.2, 0.07, [-64.05, BY, 0.14], 'x').replace(/ \| move/, ' | rot(0,90,0) | move'))
p('sabit', 'boya', `tube(${list([[-64.1, BY, 0.14], [-63.2, BY, 0.14], [-62.8, BY, 0.2], [-62.2, BY, 0.5], [-61.8, BY, 0.56], [-21, BY, 0.56]])},r=0.17,segs=16)`)
range(9).forEach((i) => { const x = -60 + i * 4.8; p('sabit', 'beton', box(0.35, 1, 0.42, [x, BY, 0.16], 0.03)); p('sabit', 'koyu', box(0.1, 0.44, 0.2, [x, BY, 0.4], 0)) })
;[-53, -38, -25].forEach((x) => {
  ;[-0.35, -0.27, 0.27, 0.35].forEach((d) => p('sabit', 'pas', `cyl(0.28,0.07,segs=24,axis=x) | move(${x + d},${BY},0.56)`))
  p('sabit', 'pas', `cyl(0.25,0.5,segs=24,axis=x) | move(${x},${BY},0.56)`, cyl(0.07, 0.6, [x, BY, 1]))
  p('sabit', 'uyari', halka(0.3, 1.32, [x, BY], 0.025, 24), box(0.58, 0.04, 0.03, [x, BY, 1.32], 0), box(0.04, 0.58, 0.03, [x, BY, 1.32], 0))
})
p('sabit', 'boya', `tube(${list([[-21.1, BY, 0.56], [-20, BY, 0.56], [-19.6, BY, 0.75], [-19.4, BY, 1.2], [-19.4, BY, 3.7], [-19.4, BY + 0.2, 4.1], [-19.4, BY + 0.6, 4.25], [-19.4, KY - 0.8, 4.25], [-19.2, KY - 0.4, 4.25], [-18.7, KY - 0.3, 4.25], [-15.2, KY - 0.3, 4.25]])},r=0.17,segs=16)`)

uret('rafineri')
