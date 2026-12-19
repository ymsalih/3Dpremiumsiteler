// Raman Petrol dolum tesisi ve tanker: npm run model. Merkez sitede DOLUM noktasına konur.
// Gruplar: dolum (sabit), agiz (varil dolum ağzı), kol (tanker yükleme kolu), varil, cekici, dorse, teker.
import { PI, box, cos, cyl, disk, f, iKiris, kutu, levha, list, p, range, sin, uret, yanlar } from './yardimci.mjs'

const donel = (nokta, segs = 32) => `revolve(${list(nokta.every(([r]) => r > 0.001) ? [...nokta, nokta[0]] : nokta)},segs=${segs})`
const cubuk = (a, b, r, segs = 8) => `tube(${list([a, b])},r=${r},segs=${segs})`
const boru = (pts, r) => `tube(${list(pts)},r=${r},segs=14)`
const yazi = (metin, boy, x, y, z, d = 0.05) => `text3d("${metin}",height=${boy},depth=${d}) | rot(90,0,0) | align(x,center,${x}) | align(z,center,${z}) | align(y,center,${y})`

// ===== Varil hattı: bant x -16..-3, y = -5 =====
const Y = -5
p('dolum', 'beton', box(15.5, 7, 0.3, [-9.5, -4.6, 0.0], 0.04))
yanlar.forEach((s) => p('dolum', 'boya', iKiris(13, 0.16, 0.08, [-9.5, Y + s * 0.42, 0.62], 'x', 0.016, 0.012)))
range(9).forEach((i) => yanlar.forEach((s) => p('dolum', 'koyu', box(0.08, 0.08, 0.5, [-15.6 + i * 1.52, Y + s * 0.42, 0.38], 0), box(0.2, 0.2, 0.03, [-15.6 + i * 1.52, Y + s * 0.42, 0.16], 0))))
range(58).forEach((i) => p('dolum', 'celik', cyl(0.045, 0.78, [-15.9 + i * 0.224, Y, 0.665], 'y', 10)))
// Korkuluk rayları: varilleri bantta tutar
yanlar.forEach((s) => p('dolum', 'uyari', cubuk([-14.6, Y + s * 0.4, 1.0], [-4.4, Y + s * 0.4, 1.0], 0.022)))
range(8).forEach((i) => yanlar.forEach((s) => p('dolum', 'uyari', cubuk([-14.5 + i * 1.43, Y + s * 0.4, 0.7], [-14.5 + i * 1.43, Y + s * 0.4, 1.0], 0.018, 6))))
// Bandın iki ucundaki kabinler: variller buradan girer, buradan çıkar
for (const [x, ad] of [[-15.6, 0], [-3.4, 1]]) {
  ;[-0.72, 0.72].forEach((a) => p('dolum', 'kabin', box(1.9, 0.1, 2.1, [x, Y + a, 1.2], 0.02)))
  p('dolum', 'kabin', box(1.9, 1.54, 0.55, [x, Y, 2.0], 0.04))
  p('dolum', 'siyah', box(0.06, 1.34, 1.1, [x + (ad ? 0.85 : -0.85), Y, 1.2], 0))
  p('dolum', 'uyari', box(1.94, 0.03, 0.09, [x, Y - 0.78, 1.8], 0))
  p('dolum', 'isik', `sphere(0.07,segs=10) | move(${x},${Y},2.36)`)
}
// Çatı
;[-14.2, -9.5, -4.8].forEach((x) => [-7.4, -2.2].filter((y) => y > -7 || x !== -9.5).forEach((y) => p('dolum', 'boya', `${iKiris(4.6, 0.2, 0.2, [0, 0, 0], 'x').replace(/ \| move\(0,0,0\)$/, '')} | rot(0,90,0) | move(${x},${y},2.4)`, box(0.42, 0.42, 0.04, [x, y, 0.17], 0))))
;[-14.2, -9.5, -4.8].forEach((x) => p('dolum', 'boya', iKiris(5.6, 0.26, 0.16, [x, -4.8, 4.7], 'y')))
range(5).forEach((i) => p('dolum', 'koyu', iKiris(11.4, 0.14, 0.08, [-9.5, -7.3 + i * 1.25, 4.9], 'x', 0.014, 0.01)))
p('dolum', 'acik', box(12, 6.2, 0.1, [-9.5, -4.8, 5.03], 0.02)); range(30).forEach((i) => p('dolum', 'acik', box(0.12, 6.2, 0.05, [-15.3 + i * 0.4, -4.8, 5.1], 0)))
p('dolum', 'kabin', box(12.1, 0.12, 0.62, [-9.5, -7.95, 4.9], 0.02)); p('dolum', 'yazi', yazi('RAMAN PETROL DOLUM', 0.34, -9.5, -8.03, 4.9))
;[-12.6, -8, -5.6].forEach((x) => p('dolum', 'isik', box(1.3, 0.14, 0.05, [x, -5.9, 4.52], 0)))
// Dolum kulesi, ağız x = -9.6
const DX = -9.6
yanlar.forEach((s) => p('dolum', 'kabin', box(0.16, 0.16, 3, [DX + s * 0.75, Y + 0.75, 1.65], 0.015)))
p('dolum', 'kabin', box(1.9, 0.5, 0.6, [DX, Y + 0.7, 3.2], 0.04), box(0.7, 1.1, 0.3, [DX, Y + 0.1, 3.3], 0.03))
p('dolum', 'celik', cyl(0.05, 0.9, [DX - 0.22, Y, 2.85]), cyl(0.05, 0.9, [DX + 0.22, Y, 2.85]))
p('dolum', 'celik', boru([[DX, Y + 0.7, 3.5], [DX, Y + 0.7, 4.1], [DX, Y + 0.9, 4.3], [DX, -1.6, 4.3], [DX, -1.35, 4.15], [DX, -1.3, 3.9], [DX, -1.3, 0.2]], 0.1))
p('dolum', 'pas', disk(0.17, 0.05, [DX, Y + 0.7, 3.62]), disk(0.17, 0.05, [DX, Y + 0.7, 3.7]))
// Kumanda panosu
p('dolum', 'kabin', box(0.75, 0.4, 1.5, [-7.2, -3.5, 0.95], 0.03)); p('dolum', 'cam', box(0.5, 0.03, 0.34, [-7.2, -3.715, 1.35], 0.008)); p('dolum', 'isik', ...[-0.16, 0, 0.16].map((d) => `sphere(0.03,segs=8) | move(${-7.2 + d},-3.72,1.05)`))
// Dolum ağzı (üst ucu orijinde)
p('agiz', 'celik', box(0.62, 0.2, 0.1, [0, 0, 0], 0.015), cyl(0.055, 0.5, [0, 0, -0.28])); p('agiz', 'uyari', disk(0.09, 0.14, [0, 0, -0.42], 'z', 0.02)); p('agiz', 'celik', cyl(0.03, 0.16, [0, 0, -0.56]))

// ===== Varil (tabanı orijinde) =====
p('varil', 'kabin', donel([[0, 0.02], [0.275, 0.02], [0.275, 0], [0.295, 0], [0.295, 0.025], [0.285, 0.04], [0.285, 0.28], [0.3, 0.3], [0.285, 0.32], [0.285, 0.58], [0.3, 0.6], [0.285, 0.62], [0.285, 0.86], [0.295, 0.875], [0.295, 0.9], [0.275, 0.9], [0.275, 0.88], [0, 0.88]], 36))
p('varil', 'uyari', donel([[0.28, 0.34], [0.289, 0.34], [0.289, 0.56], [0.28, 0.56]], 36)); p('varil', 'celik', disk(0.04, 0.03, [0, 0, 0.89]), disk(0.025, 0.025, [0.18, 0, 0.885]))
// Paletler (variller sitede çoğaltılır)
range(6).forEach((i) => { const x = -14 + i * 1.55; range(5).forEach((k) => p('dolum', 'pas', box(1.3, 0.16, 0.03, [x, -3.05 + k * 0.28, 0.29], 0))); [-0.55, 0, 0.55].forEach((a) => p('dolum', 'pas', box(0.1, 1.3, 0.11, [x + a, -2.5, 0.21], 0))) })

// ===== Tanker yükleme sundurması: x 0..6, aracın arkasında =====
p('dolum', 'beton', box(22, 7.4, 0.26, [2.5, 1.6, 0.0], 0.04))
;[0, 5.6].forEach((x) => [2.6, 5].forEach((y) => p('dolum', 'boya', box(0.22, 0.22, 6.6, [x, y, 3.3], 0.015))))
p('dolum', 'koyu', box(6.2, 2.7, 0.1, [2.8, 3.8, 3.5], 0)); p('dolum', 'acik', box(8.6, 6.4, 0.14, [2.8, 2.4, 6.7], 0.02)); p('dolum', 'kabin', box(8.7, 0.12, 0.6, [2.8, -0.85, 6.6], 0.02))
p('dolum', 'yazi', yazi('RAMAN PETROL', 0.34, 2.8, -0.93, 6.6))
;[4.05, 4.55].forEach((z) => p('dolum', 'uyari', cubuk([-0.2, 2.5, z], [5.8, 2.5, z], 0.03), cubuk([-0.2, 5.1, z], [5.8, 5.1, z], 0.03)))
range(6).forEach((i) => p('dolum', 'uyari', cubuk([-0.2 + i * 1.2, 2.5, 3.5], [-0.2 + i * 1.2, 2.5, 4.55], 0.025, 6)))
range(13).forEach((i) => p('dolum', 'koyu', box(0.3, 0.9, 0.04, [6 + i * 0.26, 4.2, 3.4 - i * 0.26], 0))); yanlar.forEach((s) => p('dolum', 'uyari', cubuk([5.9, 4.2 + s * 0.46, 3.5], [9.3, 4.2 + s * 0.46, 0.15], 0.04), cubuk([5.9, 4.2 + s * 0.46, 4.5], [9.3, 4.2 + s * 0.46, 1.15], 0.028)))
;[1.4, 2.8, 4.2].forEach((x, i) => p('dolum', ['celik', 'uyari', 'boya'][i], boru([[x, 4.4, 0.1], [x, 4.4, 4.3], [x, 4.2, 4.5], [x, 3.2, 4.5]], 0.11)))
p('dolum', 'isik', ...[0.8, 2.8, 4.8].map((x) => box(1, 0.16, 0.05, [x, 0.8, 6.6], 0)))
// Yükleme kolu (mafsal orijinde, -y yönüne uzanır)
p('kol', 'uyari', cubuk([0, 0, 0], [0, -2.9, 0.35], 0.07, 12), disk(0.14, 0.24, [0, 0, 0], 'z', 0.03)); p('kol', 'celik', boru([[0, -2.9, 0.35], [0, -3.1, 0.3], [0, -3.15, 0.1], [0, -3.15, -0.75]], 0.06)); p('kol', 'pas', disk(0.13, 0.06, [0, -3.15, 0.05]))

// ===== Çekici (beşinci teker orijinde, ileri +x) =====
yanlar.forEach((s) => p('cekici', 'siyah', box(6, 0.12, 0.28, [1.6, s * 0.42, 0.86], 0.01)))
p('cekici', 'siyah', disk(0.5, 0.1, [0, 0, 1.12]), box(0.5, 1.9, 0.25, [0, 0, 0.55], 0.02), box(0.3, 2, 0.2, [3.5, 0, 0.55], 0.02))
const kabin = [[2.15, 0.95], [4.55, 0.75], [4.62, 1.7], [4.5, 2.0], [4.12, 3.05], [3.85, 3.2], [2.35, 3.3], [2.15, 3.15]]
p('cekici', 'kabin', levha(kabin, 2.42, 0, null, 0.07))
// Rüzgârlık, ön panjur, tampon, farlar
p('cekici', 'kabin', levha([[2.2, 3.2], [3.75, 3.2], [2.9, 3.75], [2.2, 3.95]], 2.1, 0, null, 0.06))
p('cekici', 'cam', `box(0.05,2.16,0.98) | rot(0,-20,0) | move(4.315,0,2.52)`)
yanlar.forEach((s) => p('cekici', 'cam', levha([[3.05, 2.05], [4.3, 2.05], [4.0, 2.9], [3.05, 2.95]], 0.03, s * 1.22)))
range(5).forEach((i) => p('cekici', 'siyah', box(0.07, 1.5, 0.08, [4.6, 0, 1.08 + i * 0.14], 0.01)))
p('cekici', 'siyah', box(0.35, 2.46, 0.42, [4.6, 0, 0.56], 0.05)); p('cekici', 'uyari', box(0.02, 1.2, 0.06, [4.79, 0, 0.6], 0))
yanlar.forEach((s) => {
  p('cekici', 'isik', box(0.05, 0.36, 0.2, [4.78, s * 0.95, 0.62], 0.01))
  p('cekici', 'siyah', box(0.14, 0.2, 0.62, [4.45, s * 1.42, 2.35], 0.03), cubuk([4.3, s * 1.2, 2.6], [4.45, s * 1.42, 2.6], 0.02, 6))
  p('cekici', 'celik', cyl(0.32, 1.25, [1.45, s * 0.92, 0.72], 'x', 28)); [1.05, 1.85].forEach((x) => p('cekici', 'siyah', cyl(0.33, 0.05, [x, s * 0.92, 0.72], 'x', 28)))
  // Çamurluklar
  for (const [x, r] of [[3.5, 0.62], [0, 0.62]]) p('cekici', x ? 'siyah' : 'siyah', levha([...range(13).map((i) => { const a = (PI * i) / 12; return [x + r * cos(a), 0.52 + r * sin(a)] }), ...range(13).map((i) => { const a = PI - (PI * i) / 12; return [x + (r - 0.05) * cos(a), 0.52 + (r - 0.05) * sin(a)] })], 0.52, s * 1.0))
  p('cekici', 'celik', box(0.02, 0.4, 0.05, [2.6, s * 1.28, 0.5], 0), box(0.5, 0.22, 0.05, [2.65, s * 1.15, 0.55], 0.01))
  p('cekici', 'stop', box(0.04, 0.3, 0.12, [-1.4, s * 0.75, 0.86], 0))
})
p('cekici', 'celik', cyl(0.09, 2.6, [1.98, 0.95, 2.2], 'z', 18)); p('cekici', 'kabin', `box(1.5,0.02,0.04) | move(3.2,-1.23,1.75)`)
p('cekici', 'uyari', ...[-0.7, 0, 0.7].map((y) => `sphere(0.05,segs=8) | move(3.8,${y},3.27)`))

// ===== Dorse (kral pimi orijinde, geriye -x) =====
const TZ = 2.36, RY = 1.22, RZ = 1.12
const elips = (r, l, x, segs = 64) => `cyl(1,${l},segs=${segs},axis=x) | scale(1,${f(RY * r)},${f(RZ * r)}) | move(${f(x)},0,${TZ})`
p('dorse', 'tanker', elips(1, 11, -4.55)); [[0.95, 1], [-10.05, -1]].forEach(([x]) => p('dorse', 'tanker', `sphere(1,segs=48) | scale(0.42,${RY},${RZ}) | move(${x},0,${TZ})`))
;[0.9, -1.85, -4.6, -7.35, -10].forEach((x) => p('dorse', 'celik', elips(1.012, 0.07, x)))
p('dorse', 'kabin', elips(1.006, 0.5, 0.55), elips(1.006, 0.5, -9.65))
yanlar.forEach((s) => {
  p('dorse', 'boya', yazi('RAMAN PETROL', 0.74, -4.55, s * (RY - 0.01), 2.42, 0.12) + (s > 0 ? ' | rot(0,0,180) | move(-9.1,2.42,0)' : ''))
  p('dorse', 'siyah', box(11, 0.14, 0.24, [-4.6, s * 0.5, 1.22], 0.01)); p('dorse', 'kabin', box(4.6, 0.05, 0.42, [-4.2, s * 1.14, 0.95], 0.015))
  p('dorse', 'siyah', box(0.14, 0.14, 0.85, [-2, s * 0.8, 0.75], 0), box(0.3, 0.3, 0.04, [-2, s * 0.8, 0.33], 0))
  p('dorse', 'uyari', cubuk([0.5, s * 0.34, 4.0], [-9.6, s * 0.34, 4.0], 0.022, 8)); range(9).forEach((i) => p('dorse', 'uyari', cubuk([0.5 - i * 1.26, s * 0.34, 3.45], [0.5 - i * 1.26, s * 0.34, 4.0], 0.018, 6)))
  p('dorse', 'stop', box(0.04, 0.42, 0.14, [-10.62, s * 0.85, 0.98], 0.01)); range(5).forEach((i) => p('dorse', 'uyari', box(0.12, 0.03, 0.06, [-1 - i * 1.9, s * 1.17, 1.22], 0)))
  p('dorse', 'siyah', box(3.7, 0.5, 0.05, [-8.7, s * 1.0, 1.12], 0.01))
})
p('dorse', 'koyu', box(10.2, 0.66, 0.05, [-4.55, 0, 3.47], 0)); [-0.6, -3.2, -5.8, -8.4].forEach((x) => p('dorse', 'celik', disk(0.27, 0.16, [x, 0, 3.56], 'z', 0.03), disk(0.06, 0.1, [x, 0, 3.67])))
p('dorse', 'siyah', box(0.14, 2.3, 0.2, [-10.55, 0, 0.98], 0.02)); yanlar.forEach((s) => p('dorse', 'celik', cubuk([-10.62, s * 0.22, 1], [-10.5, s * 0.22, 3.6], 0.025))); range(8).forEach((i) => p('dorse', 'celik', cubuk([-10.61, -0.22, 1.2 + i * 0.3], [-10.61, 0.22, 1.2 + i * 0.3], 0.018, 6)))
;[-7.4, -8.7, -10].forEach((x) => p('dorse', 'siyah', cyl(0.09, 2, [x, 0, 0.52], 'y', 12)))

// ===== Teker (aks y) =====
const lastik = [[0.3, -0.24], [0.46, -0.25], [0.515, -0.2], [0.52, 0.2], [0.46, 0.25], [0.3, 0.24]]
p('teker', 'siyah', donel(lastik, 40) + ' | rot(90,0,0)', ...range(3).map((i) => donel([[0.515, -0.12 + i * 0.12 - 0.035], [0.53, -0.12 + i * 0.12 - 0.035], [0.53, -0.12 + i * 0.12 + 0.035], [0.515, -0.12 + i * 0.12 + 0.035]], 40) + ' | rot(90,0,0)'))
p('teker', 'celik', donel([[0, -0.08], [0.3, -0.16], [0.31, -0.16], [0.31, 0.16], [0.3, 0.16], [0, 0.08]], 40) + ' | rot(90,0,0)', disk(0.12, 0.36, [0, 0, 0], 'y', 0.03), ...range(10).flatMap((i) => yanlar.map((s) => cyl(0.02, 0.05, [0.19 * cos((PI * i) / 5), s * 0.135, 0.19 * sin((PI * i) / 5)], 'y', 6))))

uret('dolum')
