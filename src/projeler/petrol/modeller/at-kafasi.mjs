// Raman Petrol at kafası. Parçaları Sculta diliyle yazar, GLB'ye çevirir: npm run model
// Ölçüler metre, z yukarı, kuyu ekseni x=0 y=0. Parça adı "<hareket>__<malzeme>__<sıra>".
// Hareketli gruplar mafsalları orijinde olacak şekilde modellenir; konumu site verir.
import { PI, box, cos, cyl, disk, f, iKiris, iProfil, kutu, levha, list, p, range, sin, somun, tube, uret, yanlar } from './yardimci.mjs'

// --- Temel ve şasi ---
p('sabit', 'beton', box(8.9, 2.8, 0.5, [4.5, 0, -0.1], 0.03))
yanlar.forEach((s) => p('sabit', 'koyu', iKiris(7.8, 0.32, 0.22, [4.5, s * 0.8, 0.31])))
;[0.75, 2.1, 3.3, 4.6, 5.6, 6.9, 8.2].forEach((x) => p('sabit', 'koyu', iKiris(1.6, 0.24, 0.16, [x, 0, 0.31], 'y')))
;[0.8, 3, 5, 7, 8.1].forEach((x) => yanlar.forEach((s) => p('sabit', 'celik', somun(x, s * 0.87, 0.485, 0.034))))

// --- Samson direği ---
const on = (t) => [1.75 + 1.25 * t, 0.95 - 0.68 * t, 0.47 + 4.15 * t]
const arka = (t) => [4.45 - 1.05 * t, 0.95 - 0.68 * t, 0.47 + 4.15 * t]
const y = ([a, b, c], s) => [a, b * s, c]
for (const s of yanlar) {
  for (const ayak of [on, arka]) {
    p('sabit', 'boya', `sweep(${list(iProfil(0.2, 0.18, 0.024, 0.02))},${list([y(ayak(0), s), y(ayak(1), s)])})`)
    const [x, yy] = y(ayak(0), s)
    p('sabit', 'boya', box(0.44, 0.4, 0.04, [x, yy, 0.49], 0.008))
    ;[[-0.17, -0.15], [-0.17, 0.15], [0.17, -0.15], [0.17, 0.15]].forEach(([a, b]) => p('sabit', 'celik', somun(x + a, yy + b, 0.525, 0.026)))
  }
  ;[0.28, 0.55, 0.78].forEach((t) => p('sabit', 'boya', tube([y(on(t), s), y(arka(t), s)], 0.036)))
  ;[[0.03, 0.28], [0.55, 0.28], [0.55, 0.78]].forEach(([a, b]) => p('sabit', 'boya', tube([y(on(a), s), y(arka(b), s)], 0.026)))
}
;[[0.05, 0.4], [0.4, 0.05], [0.4, 0.75], [0.75, 0.4], [0.4, 0.4], [0.75, 0.75]].forEach(([a, b]) => p('sabit', 'boya', tube([y(arka(a), -1), y(arka(b), 1)], 0.026)))
// Merdiven ve sırt koruması
const mer = (t, s) => { const [a, , c] = on(t); return [a - 0.22, s, c] }
;[-0.2, 0.2].forEach((s) => p('sabit', 'uyari', tube([mer(0, s), mer(0.98, s)], 0.02)))
range(15).forEach((i) => p('sabit', 'uyari', tube([mer(0.05 + i * 0.064, -0.2), mer(0.05 + i * 0.064, 0.2)], 0.012)))
// Tepe plakası ve yataklar
p('sabit', 'boya', box(0.9, 0.86, 0.06, [3.2, 0, 4.63]))
for (const s of yanlar) {
  p('sabit', 'koyu', box(0.52, 0.18, 0.2, [3.2, s * 0.31, 4.75], 0.02), disk(0.19, 0.18, [3.2, s * 0.31, 4.9], 'y', 0.02))
  p('sabit', 'celik', disk(0.1, 0.04, [3.2, s * 0.42, 4.9], 'y'), somun(3.0, s * 0.31, 4.865), somun(3.4, s * 0.31, 4.865))
}

// --- Redüktör, krank mili z=2.5 ---
;[5.15, 6.5].forEach((x) => p('sabit', 'koyu', box(0.16, 0.8, 1.3, [x, 0, 1.12], 0.02)))
p('sabit', 'koyu', box(1.7, 0.95, 0.07, [5.85, 0, 1.78]), box(1.2, 0.04, 1.2, [5.85, 0, 1.12]))
p('sabit', 'boya', kutu(1.75, 0.72, 1.15, [5.85, 0, 2.38], 0.18))
p('sabit', 'boya', kutu(1.95, 0.88, 0.08, [5.85, 0, 2.5], 0.2))
range(8).forEach((i) => yanlar.forEach((s) => p('sabit', 'celik', cyl(0.024, 0.15, [5.08 + i * 0.22, s * 0.4, 2.5], 'z', 6))))
;[5.2, 5.4, 6.05, 6.4].forEach((x) => p('sabit', 'boya', box(0.035, 0.82, 0.6, [x, 0, 2.12], 0)))
p('sabit', 'koyu', disk(0.28, 0.05, [5.95, 0, 2.97]), disk(0.06, 0.14, [6.35, 0, 3.0]))
p('sabit', 'celik', cyl(0.12, 2.1, [5.7, 0, 2.5], 'y'))
yanlar.forEach((s) => p('sabit', 'koyu', disk(0.25, 0.12, [5.7, s * 0.4, 2.5], 'y', 0.02)))

// --- Motor ve kayış muhafazası ---
p('sabit', 'uyari', cyl(0.29, 0.75, [7.65, 0.08, 1.05], 'y', 40))
range(13).forEach((i) => p('sabit', 'uyari', disk(0.33, 0.018, [7.65, -0.24 + i * 0.052, 1.05], 'y', 0.004)))
p('sabit', 'koyu', disk(0.27, 0.08, [7.65, -0.33, 1.05], 'y', 0.025), disk(0.32, 0.14, [7.65, 0.51, 1.05], 'y', 0.04))
p('sabit', 'koyu', box(0.8, 0.85, 0.08, [7.65, 0.08, 0.5]), box(0.45, 0.6, 0.28, [7.65, 0.08, 0.66]), box(0.22, 0.24, 0.16, [7.65, 0.08, 1.43], 0.02))
const teker = [[6.5, 2.4, 0.42], [7.65, 1.05, 0.25]]
const aci = Math.atan2(1.05 - 2.4, 7.65 - 6.5)
const kapsul = [
  ...range(17).map((i) => { const a = aci + PI / 2 + (PI * i) / 16; return [teker[0][0] + teker[0][2] * cos(a), teker[0][1] + teker[0][2] * sin(a)] }),
  ...range(17).map((i) => { const a = aci - PI / 2 + (PI * i) / 16; return [teker[1][0] + teker[1][2] * cos(a), teker[1][1] + teker[1][2] * sin(a)] }),
]
p('sabit', 'uyari', levha(kapsul, 0.17, -0.55, null, 0.02))
teker.forEach(([x, z, r]) => p('sabit', 'koyu', disk(r * 0.35, 0.05, [x, -0.65, z], 'y')))

// --- Pano ---
p('sabit', 'boya', box(0.3, 0.62, 0.88, [8.72, 0.85, 1.5], 0.02))
p('sabit', 'koyu', box(0.02, 0.54, 0.78, [8.56, 0.85, 1.5], 0.006), ...[0.6, 1.1].map((v) => box(0.05, 0.05, 1.1, [8.72, v, 0.6], 0)))

// --- Kuyu başı ---
;[0.22, 0.3, 0.76, 0.84].forEach((z) => p('sabit', 'pas', disk(0.27, 0.07, [0, 0, z])))
range(10).forEach((i) => [0.26, 0.8].forEach((z) => p('sabit', 'celik', cyl(0.019, 0.22, [0.222 * cos(2 * PI * i / 10), 0.222 * sin(2 * PI * i / 10), z], 'z', 6))))
p('sabit', 'boya', cyl(0.17, 0.5, [0, 0, 0.53]), cyl(0.12, 0.55, [0, 0, 1.12]))
p('sabit', 'uyari', cyl(0.16, 0.16, [0, 0, 1.42], 'z', 6), disk(0.11, 0.14, [0, 0, 1.55]))
p('sabit', 'boya', tube([[0, 0, 1.08], [0, -0.95, 1.08], [0, -1.06, 1.04], [0, -1.1, 0.94], [0, -1.1, 0.3], [0.05, -1.16, 0.18], [0.2, -1.3, 0.14], [0.4, -1.65, 0.14], [0.6, -1.75, 0.14], [14, -1.75, 0.14]], 0.07))
;[-0.28, -0.33, -0.74, -0.79].forEach((v) => p('sabit', 'pas', disk(0.14, 0.04, [0, v, 1.08], 'y', 0.006)))
p('sabit', 'pas', disk(0.13, 0.3, [0, -0.535, 1.08], 'y', 0.04), cyl(0.055, 0.3, [0, -0.535, 1.27]))
p('sabit', 'uyari', `torus(0.17,0.016) | move(0,-0.535,1.43)`, box(0.33, 0.025, 0.018, [0, -0.535, 1.43], 0), box(0.025, 0.33, 0.018, [0, -0.535, 1.43], 0))

// ===== Kiriş (mafsal orijinde) =====
p('kiris', 'boya', iKiris(5.3, 0.52, 0.3, [0.05, 0, 0.36], 'x', 0.045, 0.03))
;[-1.95, -1.2, 1.35, 2.05].forEach((x) => p('kiris', 'boya', box(0.024, 0.27, 0.43, [x, 0, 0.36], 0)))
p('kiris', 'koyu', box(0.64, 0.34, 0.1, [0, 0, 0.06], 0.015))
p('kiris', 'celik', cyl(0.085, 0.78, [0, 0, 0], 'y'))
p('kiris', 'yazi', `text3d("RAMAN PETROL",height=0.2,depth=0.02) | rot(90,0,0) | align(x,center,0.08) | align(z,center,0.36) | align(y,center,-0.022)`)
// Kafanın ön yüzü mafsal merkezli yay: halat hep kuyu ekseninde kalır
const yay = (r, a0, a1, n = 24) => range(n + 1).map((i) => { const a = PI + a0 + ((a1 - a0) * i) / n; return [r * cos(a), r * sin(a)] })
const R = 3.2
yanlar.forEach((s) => p('kiris', 'boya', levha([...yay(R - 0.05, -0.46, 0.5), [-2.42, -0.72], [-2.2, -0.05], [-2.2, 0.68], [-2.5, 1.12]], 0.03, s * 0.19)))
p('kiris', 'uyari', levha([...yay(R, -0.47, 0.51), ...yay(R - 0.05, 0.51, -0.47)], 0.5, 0))
// Kafa yanağındaki takviye kaburgaları
yanlar.forEach((s) => [[0.62, 0.02], [0.36, 0], [-0.3, 0]].forEach(([z]) => p('kiris', 'koyu', box(0.8, 0.03, 0.05, [-2.66, s * 0.215, z], 0.008))))
p('kiris', 'boya', box(0.04, 0.36, 0.7, [-2.21, 0, 0.32]), box(0.04, 0.36, 1.5, [-2.98, 0, 0.0]), box(0.45, 0.36, 0.03, [-2.72, 0, 1.0]))
;[[-2.31, 0.16], [-2.31, 0.36], [-2.31, 0.56], [-2.6, 1.05], [-2.62, -0.74], [-3.05, 0.5], [-3.05, -0.5]].forEach(([x, z]) => p('kiris', 'celik', cyl(0.026, 0.44, [x, 0, z], 'y', 6)))
;[-0.13, 0.13].forEach((v) => p('kiris', 'siyah', tube(yay(R + 0.016, -0.46, 0.0, 14).map(([a, c]) => [a, v, c]), 0.017)))
p('kiris', 'koyu', box(0.3, 2.1, 0.24, [2.5, 0, 0], 0.03), box(0.36, 0.3, 0.2, [2.5, 0, 0.1]))
p('kiris', 'celik', cyl(0.06, 2.62, [2.5, 0, 0], 'y'))

// ===== Krank (mil orijinde, kol +x) =====
const dilim = (r0, r1, a0, a1, n = 12) => [...range(n + 1).map((i) => { const a = a0 + ((a1 - a0) * i) / n; return [r1 * cos(a), r1 * sin(a)] }), ...range(5).map((i) => { const a = a1 + ((a0 - a1) * i) / 4; return [r0 * cos(a), r0 * sin(a)] })]
for (const s of yanlar) {
  p('krank', 'koyu', levha([[-0.3, -0.2], [-0.2, -0.27], [0.15, -0.28], [1.78, -0.18], [1.78, 0.18], [0.15, 0.28], [-0.2, 0.27], [-0.3, 0.2]], 0.13, s * 0.88, null, 0.015))
  p('krank', 'koyu', disk(0.22, 0.24, [0, s * 0.88, 0], 'y', 0.02))
  // İki döküm ağırlık, aralarında kol görünür
  ;[[0.14, 0.62], [-0.62, -0.14]].forEach(([a0, a1]) => p('krank', 'uyari', levha(dilim(0.95, 1.84, a0, a1), 0.34, s * 0.88, null, 0.035)))
  ;[-0.38, 0.38].forEach((a) => [1.2, 1.6].forEach((r) => p('krank', 'celik', cyl(0.042, 0.4, [r * cos(a), s * 0.88, r * sin(a)], 'y', 6))))
  p('krank', 'celik', cyl(0.07, 0.42, [0.75, s * 1.08, 0], 'y'))
}

// ===== Biyel (alt uç orijinde, boy 2.4) =====
for (const s of yanlar) {
  p('biyel', 'boya', cyl(0.06, 2.2, [0, s * 1.2, 1.2]))
  ;[0, 2.4].forEach((z) => p('biyel', 'koyu', disk(0.16, 0.13, [0, s * 1.2, z], 'y', 0.02)))
  ;[0, 2.4].forEach((z) => p('biyel', 'celik', disk(0.075, 0.17, [0, s * 1.2, z], 'y')))
}

// ===== Halat (üst ucu orijinde, boy 1; sitede uzatılır) ve cilalı çubuk =====
;[-0.13, 0.13].forEach((v) => p('halat', 'siyah', cyl(0.017, 1, [-0.016, v, -0.5], 'z', 12)))
p('cubuk', 'uyari', box(0.15, 0.44, 0.11, [0, 0, 0], 0.015))
p('cubuk', 'celik', cyl(0.06, 0.14, [0, 0, 0.12]), cyl(0.026, 2.4, [0, 0, -1.0]))

// ===== Kuyunun iç yapısı: ön yarısı kesik, z=0 yüzey, dip -39.6 =====
const yarim = (ro, ri, ust, alt, segs = 48) =>
  `pipe(${ro},${ri},${f(ust - alt)},segs=${segs}) | cut(box(4,2,${f(ust - alt + 1)}) | move(0,-1,0)) | move(0,0,${f((ust + alt) / 2)})`
p('boru', 'beton', yarim(0.82, 0.62, -0.08, -4.2), yarim(0.66, 0.5, -4.2, -14), yarim(0.52, 0.36, -14, -37.6))
p('boru', 'pas', yarim(0.62, 0.57, -0.08, -4.6))
p('boru', 'koyu', yarim(0.5, 0.455, -0.08, -14.4))
p('boru', 'celik', yarim(0.36, 0.325, -0.08, -39.6))
p('boru', 'boya', yarim(0.17, 0.14, -0.08, -38.2))
range(12).forEach((i) => p('boru', 'boya', yarim(0.205, 0.165, -1.6 - i * 3.1, -1.95 - i * 3.1)))
range(6).forEach((i) => p('boru', 'uyari', yarim(0.325, 0.2, -4 - i * 6, -4.12 - i * 6)))
// Boru içinde yükselen petrol: çubuğun arkasını doldurur
p('boru', 'petrol', `cyl(0.14,38,segs=32) | cut(box(4,2,40) | move(0,-1,0)) | move(0,0.004,-19.2)`)
p('boru', 'petrol', `cyl(0.322,2.2,segs=40) | cut(box(4,2,4) | move(0,-1,0)) | move(0,0.004,-38.5)`)
// Pompa gövdesi ve emme süzgeci
p('boru', 'uyari', yarim(0.2, 0.13, -35.6, -37.9))
p('boru', 'celik', yarim(0.15, 0.09, -38.2, -39.1), `sphere(0.07) | move(0,0,-38.05)`)
// Çubuk dizisi: at kafasıyla birlikte iner çıkar
p('dizi', 'celik', cyl(0.034, 36.6, [0, -0.02, -18.2], 'z', 16))
range(17).forEach((i) => p('dizi', 'celik', disk(0.06, 0.26, [0, -0.02, -1.5 - i * 2.05])))
p('dizi', 'uyari', disk(0.118, 0.9, [0, 0, -36.7], 'z', 0.02))
range(4).forEach((i) => p('dizi', 'siyah', disk(0.124, 0.05, [0, 0, -36.4 - i * 0.2])))

uret('at-kafasi')
