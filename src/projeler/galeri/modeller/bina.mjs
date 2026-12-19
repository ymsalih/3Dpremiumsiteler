// Yekar Auto showroom binası: npm run model
// Sculta koordinatı: x sağa, y binanın içine doğru (sahnede -z), z yukarı. Ön cam cephe y = 0'da.
// Çıktı kaynak/glb/bina-ham.glb: Blender'da ışığı pişirilir (modeller/blender/bina_pisir.py) → kaynak/glb/bina.glb
// Gruplar: sabit (bina), kanat (sürgülü kapının bir kanadı, sitede iki kez konur), garaj (sarmal kapı)
import { BINA, GARAJ, KAPI, LIFT, PLATFORM } from '../sahne/olcu.js'
import { HAM, box, cyl, f, p, range, uret, yanlar } from './yardimci.mjs'

const { en: EN, derin: DERIN, boy: BOY, cam: CAM } = BINA
const X = EN / 2
const ham = (x, y, z, at) => `box(${f(x)},${f(y)},${f(z)}) | move(${at.map(f).join(',')})`

// --- Zemin, kaldırım, çatı ---
p('sabit', 'zemin', box(EN, DERIN, 0.1, [0, DERIN / 2, -0.05], 0))
p('sabit', 'beton', box(EN + 10, 7, 0.14, [0, -3.5, -0.05], 0.02))
p('sabit', 'kaplama', box(EN + 0.6, DERIN + 0.6, 0.4, [0, DERIN / 2, BOY + 0.2], 0.02))

// --- Duvarlar: sağ duvarda garaj boşluğu ---
p('sabit', 'duvar', box(EN, 0.3, BOY, [0, DERIN + 0.15, BOY / 2], 0))
p('sabit', 'duvar', box(0.3, DERIN, BOY, [-X - 0.15, DERIN / 2, BOY / 2], 0))
const gy = -GARAJ.z
p('sabit', 'duvar', `${ham(0.3, DERIN, BOY, [X + 0.15, DERIN / 2, BOY / 2])} | cut(${ham(1, GARAJ.en, GARAJ.boy, [X + 0.15, gy, GARAJ.boy / 2 - 0.05])})`)
// Garaj kapısı kasası
yanlar.forEach((s) => p('sabit', 'kayit', box(0.42, 0.16, GARAJ.boy, [X + 0.15, gy + s * (GARAJ.en / 2 + 0.08), GARAJ.boy / 2], 0.01)))
p('sabit', 'kayit', box(0.42, GARAJ.en + 0.32, 0.22, [X + 0.15, gy, GARAJ.boy + 0.11], 0.01))
p('sabit', 'uyari', box(0.02, GARAJ.en, 0.12, [X + 0.31, gy, GARAJ.boy + 0.36], 0))

// --- Ön cam cephe: sabit cam, kayıtlar, kapı boşluğu ---
const kapiX = KAPI.en / 2
p('sabit', 'cam', `${ham(EN, 0.03, CAM, [0, 0, CAM / 2])} | cut(${ham(KAPI.en, 1, KAPI.boy + 0.05, [0, 0, KAPI.boy / 2])})`)
range(17).map((i) => -X + i * 2.5).filter((x) => Math.abs(x) > 2.4).forEach((x) => p('sabit', 'kayit', box(0.12, 0.22, CAM, [x, 0, CAM / 2], 0.01)))
yanlar.forEach((s) => p('sabit', 'kayit', box(0.16, 0.24, CAM, [s * (kapiX + 0.08), 0, CAM / 2], 0.01)))
p('sabit', 'kayit', box(EN, 0.24, 0.14, [0, 0, KAPI.boy + 0.12], 0.01), box(EN, 0.24, 0.12, [0, 0, 0.06], 0.01))
// Kapı rayı: kanatlar camın önünde kayar
p('sabit', 'kayit', box(KAPI.kanat * 4 + 0.4, 0.2, 0.22, [0, -0.2, KAPI.boy + 0.12], 0.01))

// --- Tabela bandı (harfler sitede drei Text ile yazılır: sahne/Yapilar.jsx) ---
p('sabit', 'kaplama', box(EN + 0.8, 0.5, BOY + 0.6 - CAM, [0, -0.15, (BOY + 0.6 + CAM) / 2], 0.02))
p('tabela', 'vurgu', box(EN + 0.8, 0.04, 0.07, [0, -0.42, CAM + 0.12], 0))
// Logo kutusu: kırmızı zemin üstünde Y
p('tabela', 'vurgu', box(1.5, 0.12, 1.5, [-11.3, -0.46, 6.55], 0.04))

// --- Giriş saçağı ---
p('sabit', 'kaplama', box(7.2, 2.4, 0.2, [0, -1.2, KAPI.boy + 0.7], 0.02))
;[-2.4, 0, 2.4].forEach((x) => p('sabit', 'isik', box(0.34, 0.34, 0.02, [x, -1.3, KAPI.boy + 0.59], 0)))

// --- Totem tabela (yol kenarı) ---
p('sabit', 'kaplama', box(1.8, 0.6, 6.4, [-16.5, -6.2, 3.2], 0.03))
p('tabela', 'vurgu', box(1.4, 0.04, 1.4, [-16.5, -6.52, 5.5], 0.02))
p('tabela', 'vurgu', box(1.4, 0.03, 0.05, [-16.5, -6.52, 3.3], 0))

// --- Tavan ışıkları ---
;[-15, -9, -3, 3, 9, 15].forEach((x) => p('sabit', 'isik', box(0.18, DERIN - 4, 0.04, [x, DERIN / 2, BOY - 0.02], 0)))
// Platformun üstündeki ışık halkası
p('sabit', 'isik', `torus(3.2,0.07,segs=64) | move(${PLATFORM.x},${-PLATFORM.z},${BOY - 0.1})`)
p('sabit', 'kayit', `pipe(3.45,2.95,0.12,segs=64) | move(${PLATFORM.x},${-PLATFORM.z},${BOY - 0.06})`)

// --- İç duvar: arka duvarda logo, zeminde ışık çizgisi ---
p('sabit', 'kaplama', box(14, 0.08, 2.4, [-4, DERIN - 0.04, 4.4], 0.01))
p('tabela', 'vurgu', box(14, 0.04, 0.06, [-4, DERIN - 0.1, 3.35], 0))
p('sabit', 'vurgu', box(0.04, DERIN - 1, 0.04, [-X + 0.04, DERIN / 2, 0.25], 0), box(EN - 1, 0.04, 0.04, [0, DERIN - 0.04, 0.25], 0))

// --- Karşılama bankosu ---
p('sabit', 'koyu', box(3.4, 0.9, 1.05, [-12.5, 6, 0.53], 0.03))
p('sabit', 'krom', box(3.5, 1.0, 0.05, [-12.5, 6, 1.08], 0.01))
p('sabit', 'vurgu', box(3.2, 0.02, 0.05, [-12.5, 5.54, 0.85], 0))
p('sabit', 'ekran', box(0.55, 0.04, 0.34, [-12.2, 6.2, 1.32], 0.005))

// --- Ekspertiz köşesi: zemin şeridi, pano, takım dolabı ---
const ly = -LIFT.z
;[[LIFT.x, ly - 3.2, 8.4, 0.12], [LIFT.x, ly + 3.2, 8.4, 0.12]].forEach(([x, y, a, b]) => p('sabit', 'uyari', box(a, b, 0.012, [x, y, 0.006], 0)))
;[LIFT.x - 4.2, LIFT.x + 4.2].forEach((x) => p('sabit', 'uyari', box(0.12, 6.4, 0.012, [x, ly, 0.006], 0)))
p('sabit', 'kaplama', box(6, 0.08, 1.4, [LIFT.x, DERIN - 0.04, 4.3], 0.01))
p('sabit', 'lift', box(1.7, 0.6, 1.0, [17.6, DERIN - 0.5, 0.5], 0.02))
range(4).forEach((i) => p('sabit', 'krom', box(1.5, 0.02, 0.02, [17.6, DERIN - 0.81, 0.2 + i * 0.22], 0)))
p('sabit', 'koyu', box(0.06, 0.06, 1.3, [10.4, DERIN - 0.7, 0.65], 0), box(0.5, 0.4, 0.04, [10.4, DERIN - 0.7, 0.02], 0))
p('sabit', 'ekran', box(0.8, 0.05, 0.5, [10.4, DERIN - 0.74, 1.45], 0.01))
p('sabit', 'isik', box(6, 0.2, 0.04, [LIFT.x, ly, BOY - 0.03], 0))

// ===== Kapı kanadı (merkezi orijinde, z = 0 zemin) =====
const K = KAPI.kanat, KB = KAPI.boy
p('kanat', 'cam', box(K - 0.08, 0.025, KB - 0.1, [0, 0, KB / 2], 0))
yanlar.forEach((s) => p('kanat', 'kayit', box(0.06, 0.06, KB, [s * (K / 2 - 0.03), 0, KB / 2], 0.008)))
;[0.03, KB - 0.03].forEach((z) => p('kanat', 'kayit', box(K, 0.06, 0.06, [0, 0, z], 0.008)))
p('kanat', 'krom', cyl(0.018, 1.2, [K / 2 - 0.16, -0.08, 1.1]), box(0.04, 0.06, 0.03, [K / 2 - 0.16, -0.05, 0.55], 0), box(0.04, 0.06, 0.03, [K / 2 - 0.16, -0.05, 1.65], 0))

// ===== Garaj kapısı (iç yüzde; sitede yukarı sarılır gibi kalkar) =====
p('garaj', 'kaplama', box(0.06, GARAJ.en + 0.2, GARAJ.boy, [0, 0, GARAJ.boy / 2], 0))
range(10).forEach((i) => p('garaj', 'kayit', box(0.08, GARAJ.en + 0.2, 0.04, [0, 0, 0.18 + i * 0.36], 0)))
p('garaj', 'uyari', box(0.08, GARAJ.en + 0.2, 0.08, [0, 0, 0.04], 0))

uret('bina-ham', HAM)
