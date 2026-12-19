// Model üreticilerinin ortak yapı taşları. Parça adı "<grup>__<malzeme>__<sıra>"; ölçüler metre, z yukarı.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

// Yollar bu dosyanın yerine göre: modeller/build ve projenin public/models klasörü
const BURASI = dirname(fileURLToPath(import.meta.url))
export const MODELLER = join(BURASI, '..', 'public', 'models')
// Blender'da işlenecek ham çıktılar (ör. bina: ışığı pişirilir, sonra sıkıştırılır)
export const HAM = join(BURASI, '..', 'kaynak', 'glb')
const INSA = join(BURASI, 'build')

export const f = (n) => Number(n.toFixed(4))
export const pt = (a) => `(${a.map(f).join(',')})`
export const list = (a) => `[${a.map(pt).join(',')}]`
export const { PI, cos, sin } = Math
export const range = (n) => [...Array(n).keys()]
export const lines = []
let sira = 0
export const p = (grup, malzeme, ...ifadeler) => ifadeler.flat().forEach((e) => lines.push(`${grup}__${malzeme}__${sira++} = ${e}`))

export const box = (x, y, z, at, pah = 0.012) => `box(${f(x)},${f(y)},${f(z)})${pah ? ` | bevel(all, ${pah})` : ''} | move${pt(at)}`
export const kutu = (x, y, z, at, r) => `box(${x},${y},${z}) | bevel(vertical, ${r}, segs=4) | bevel(top_rim, ${f(r * 0.4)}, segs=2) | move${pt(at)}`
export const cyl = (r, h, at, eksen = 'z', segs = 32) => `cyl(${r},${f(h)},segs=${segs},axis=${eksen}) | move${pt(at)}`
// Kenarı yuvarlatılmış silindir (döküm kapak, flanş)
export const disk = (r, h, at, eksen = 'z', c = 0.012) =>
  `revolve(${list([[0, -h / 2], [r - c, -h / 2], [r, -h / 2 + c], [r, h / 2 - c], [r - c, h / 2], [0, h / 2]])},segs=40)${eksen === 'y' ? ' | rot(90,0,0)' : ''} | move${pt(at)}`
export const tube = (pts, r) => `tube(${list(pts)},r=${r})`
// xz düzleminde çizilip y yönünde kalınlık verilen levha
export const levha = (profil, t, y, delik, pah = 0) =>
  `extrude2d(${list(profil)},${f(-t / 2)},${f(t / 2)}${delik ? `,holes=[${list(delik)}]` : ''})${pah ? ` | bevel(top_rim, ${pah}) | bevel(bottom_rim, ${pah})` : ''} | rot(90,0,0) | move(0,${f(y)},0)`
export const iProfil = (h, w, tf, tw) => [
  [-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, -h / 2 + tf], [tw / 2, -h / 2 + tf], [tw / 2, h / 2 - tf], [w / 2, h / 2 - tf],
  [w / 2, h / 2], [-w / 2, h / 2], [-w / 2, h / 2 - tf], [-tw / 2, h / 2 - tf], [-tw / 2, -h / 2 + tf], [-w / 2, -h / 2 + tf],
]
export const iKiris = (l, h, w, at, yon = 'x', tf = 0.035, tw = 0.028) =>
  `extrude2d(${list(iProfil(h, w, tf, tw))},${-l / 2},${l / 2}) | rot(90,0,0) | rot(0,0,${yon === 'x' ? 90 : 0}) | move${pt(at)}`
export const somun = (x, y, z, r = 0.03) => cyl(r, 0.035, [x, y, z], 'z', 6)
export const yanlar = [-1, 1]

const RENK = { boya: '0.9,0.9,0.9', cam: '0.1,0.12,0.14', ic: '0.12,0.11,0.1', krom: '0.8,0.8,0.82', siyah: '0.04,0.04,0.04', far: '1,0.97,0.9', stop: '0.85,0.05,0.05', ekran: '0.1,0.3,0.5', beyaz: '0.95,0.95,0.95', kayit: '0.15,0.16,0.17', kaplama: '0.12,0.13,0.15', duvar: '0.85,0.85,0.83', zemin: '0.3,0.3,0.31', beton: '0.5,0.5,0.5', isik: '1,0.95,0.85', tabela: '1,1,1', vurgu: '0.9,0.15,0.1', uyari: '0.95,0.75,0.1', lift: '0.75,0.1,0.08', platform: '0.08,0.08,0.09', koyu: '0.18,0.18,0.19' }

// Parçaları Sculta kaynağına yazar ve GLB'ye çevirir
export function uret(ad, klasor = MODELLER) {
  const kaynak = lines.map((l) => { const m = l.split('__')[1]; return `${l} | mat("${m}",color=(${RENK[m]}))` }).join('\n') + '\n'
  mkdirSync(klasor, { recursive: true })
  mkdirSync(INSA, { recursive: true })
  writeFileSync(join(INSA, `${ad}.sculta`), kaynak)
  // Sculta, iskeletin kök klasöründeki node_modules içinde
  const cli = join(BURASI, '..', '..', '..', '..', 'node_modules', 'sculta-3d')
  const { bin } = JSON.parse(readFileSync(join(cli, 'package.json'), 'utf8'))
  const giris = join(cli, bin['sculta-3d'])
  try {
    const out = execFileSync(process.execPath, [giris, 'eval', '--strict', '--scene', '--out', join(klasor, `${ad}.glb`), join(INSA, `${ad}.sculta`)], { encoding: 'utf8', maxBuffer: 1e8 })
    const sorun = out.split('\n').filter((l) => /NM=[1-9]|WT=(?!ok)|WARN/i.test(l))
    console.log(out.split('\n')[0], `| ${lines.length} parça |`, sorun.length ? `kontrol: ${sorun.length}\n${sorun.slice(0, 15).join('\n').slice(0, 2500)}` : 'tüm ağlar kapalı')
  } catch (e) { console.error(String(e.stdout).slice(-1500), String(e.stderr).slice(-1500)); process.exit(1) }
}
