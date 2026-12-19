// Web Audio ile tok, derin ve güçlü Ferrari V8 motor çalıştırma sesi + garaj çıkışı "tit-tit" sesi.
// Sürekli çalışan osilatör yoktur: her ses kendi süresi bitince tamamen durur (arka planda asla açık kalmaz).

let ctx = null
let gurultuTampon = null
let egrilik = null
let cikisKat = null

function hazirCtx() {
  if (!ctx) return null
  if (ctx.state === 'suspended') {
    ctx.resume().catch(() => {})
    return null
  }
  return ctx.state === 'running' ? ctx : null
}

// Kırpma (clipping) olmadan güçlü, dolgun ve tok alt frekans çıkışı sağlayan ana bas + kompresör katı
function anaCikis(c) {
  if (cikisKat) return cikisKat
  const altRaf = c.createBiquadFilter()
  altRaf.type = 'lowshelf'
  altRaf.frequency.value = 135
  altRaf.gain.value = 7.5

  const govde = c.createBiquadFilter()
  govde.type = 'peaking'
  govde.frequency.value = 88
  govde.Q.value = 1.05
  govde.gain.value = 6.5

  const tizKes = c.createBiquadFilter()
  tizKes.type = 'lowpass'
  tizKes.frequency.value = 950
  tizKes.Q.value = 0.7

  const comp = c.createDynamicsCompressor()
  comp.threshold.value = -14
  comp.knee.value = 12
  comp.ratio.value = 4.5
  comp.attack.value = 0.008
  comp.release.value = 0.16

  altRaf.connect(govde)
  govde.connect(tizKes)
  tizKes.connect(comp)
  comp.connect(c.destination)
  cikisKat = altRaf
  return cikisKat
}

function egzozGurultusu(c) {
  if (gurultuTampon) return gurultuTampon
  const len = Math.floor(c.sampleRate * 2.2)
  const buf = c.createBuffer(1, len, c.sampleRate)
  const d = buf.getChannelData(0)
  let son = 0
  for (let i = 0; i < len; i++) {
    son = son * 0.88 + (Math.random() * 2 - 1) * 0.18
    d[i] = Math.max(-1, Math.min(1, son * 2.4))
  }
  gurultuTampon = buf
  return buf
}

function doygunlukEgrisi() {
  if (egrilik) return egrilik
  const n = 512
  const k = new Float32Array(n)
  for (let i = 0; i < n; i++) {
    const x = (i * 2) / n - 1
    k[i] = Math.tanh(x * 3.2 + 0.18 * x * x)
  }
  egrilik = k
  return k
}

function uyandir() {
  if (typeof window === 'undefined') return
  const AC = window.AudioContext || window.webkitAudioContext
  if (!AC) return
  if (!ctx) ctx = new AC()
  if (ctx.state === 'suspended') ctx.resume().catch(() => {})
  if (ctx.state === 'running') {
    window.removeEventListener('pointerdown', uyandir)
    window.removeEventListener('keydown', uyandir)
    window.removeEventListener('touchstart', uyandir)
    window.removeEventListener('click', uyandir)
  }
}

if (typeof window !== 'undefined') {
  window.addEventListener('pointerdown', uyandir, { passive: true })
  window.addEventListener('keydown', uyandir, { passive: true })
  window.addEventListener('touchstart', uyandir, { passive: true })
  window.addEventListener('click', uyandir, { passive: true })
}

// 1) Yalnızca çalıştırma anı: ağır marş + derin, tok Ferrari V8 ateşleme kükremesi (~1.85 sn sonra tamamen durur)
export function motorCalistir() {
  const c = hazirCtx()
  if (!c) return
  const t0 = c.currentTime + 0.015

  const anaKazanc = c.createGain()
  anaKazanc.gain.setValueAtTime(0.0001, t0)
  // 0..0.24s marş vuruşları → 0.24..0.75s güçlü derin V8 kükremesi → 1.85s'de yumuşakça sıfıra sönüş
  anaKazanc.gain.linearRampToValueAtTime(0.22, t0 + 0.05)
  anaKazanc.gain.setValueAtTime(0.14, t0 + 0.11)
  anaKazanc.gain.linearRampToValueAtTime(0.24, t0 + 0.17)
  anaKazanc.gain.setValueAtTime(0.16, t0 + 0.22)
  anaKazanc.gain.linearRampToValueAtTime(0.46, t0 + 0.3)
  anaKazanc.gain.exponentialRampToValueAtTime(0.32, t0 + 0.72)
  anaKazanc.gain.exponentialRampToValueAtTime(0.11, t0 + 1.35)
  anaKazanc.gain.exponentialRampToValueAtTime(0.0001, t0 + 1.82)
  anaKazanc.gain.setValueAtTime(0, t0 + 1.85)

  const sekil = c.createWaveShaper()
  sekil.curve = doygunlukEgrisi()
  sekil.oversample = '2x'

  const filtre = c.createBiquadFilter()
  filtre.type = 'lowpass'
  filtre.Q.setValueAtTime(2.0, t0)
  filtre.frequency.setValueAtTime(135, t0)
  filtre.frequency.linearRampToValueAtTime(190, t0 + 0.22)
  filtre.frequency.exponentialRampToValueAtTime(720, t0 + 0.39)
  filtre.frequency.exponentialRampToValueAtTime(280, t0 + 0.95)
  filtre.frequency.exponentialRampToValueAtTime(150, t0 + 1.8)

  sekil.connect(filtre)
  filtre.connect(anaKazanc)
  anaKazanc.connect(anaCikis(c))

  const harmonikler = [
    { tip: 'sine', oran: 0.5, seviye: 0.74 },
    { tip: 'triangle', oran: 1.0, seviye: 0.58 },
    { tip: 'sawtooth', oran: 1.0, seviye: 0.38 },
    { tip: 'sawtooth', oran: 1.5, seviye: 0.18 },
    { tip: 'triangle', oran: 2.0, seviye: 0.22 },
  ]
  for (const h of harmonikler) {
    const osc = c.createOscillator()
    const g = c.createGain()
    osc.type = h.tip
    g.gain.setValueAtTime(h.seviye, t0)
    osc.frequency.setValueAtTime(28 * h.oran, t0)
    osc.frequency.linearRampToValueAtTime(36 * h.oran, t0 + 0.22)
    osc.frequency.exponentialRampToValueAtTime(116 * h.oran, t0 + 0.37)
    osc.frequency.exponentialRampToValueAtTime(86 * h.oran, t0 + 0.62)
    osc.frequency.exponentialRampToValueAtTime(46 * h.oran, t0 + 1.15)
    osc.frequency.exponentialRampToValueAtTime(36 * h.oran, t0 + 1.82)
    osc.connect(g)
    g.connect(sekil)
    osc.start(t0)
    osc.stop(t0 + 1.86)
  }

  // Tok egzoz patlaması
  const src = c.createBufferSource()
  src.buffer = egzozGurultusu(c)
  const bp = c.createBiquadFilter()
  bp.type = 'bandpass'
  bp.Q.setValueAtTime(1.1, t0)
  bp.frequency.setValueAtTime(125, t0)
  bp.frequency.exponentialRampToValueAtTime(380, t0 + 0.36)
  bp.frequency.exponentialRampToValueAtTime(135, t0 + 1.75)
  const ng = c.createGain()
  ng.gain.setValueAtTime(0.001, t0)
  ng.gain.linearRampToValueAtTime(0.32, t0 + 0.25)
  ng.gain.exponentialRampToValueAtTime(0.55, t0 + 0.37)
  ng.gain.exponentialRampToValueAtTime(0.12, t0 + 1.15)
  ng.gain.exponentialRampToValueAtTime(0.0001, t0 + 1.8)
  src.connect(bp)
  bp.connect(ng)
  ng.connect(anaKazanc)
  src.start(t0)
  src.stop(t0 + 1.86)
}

// 2) Garaj çıkışı için tok ve temiz elektronik "tit-tit" kilit açma sesi
export function titTit() {
  const c = hazirCtx()
  if (!c) return
  const t0 = c.currentTime + 0.012
  ;[0, 0.22].forEach((gecikme) => {
    const bas = t0 + gecikme
    const g = c.createGain()
    const osc1 = c.createOscillator()
    const osc2 = c.createOscillator()
    osc1.type = 'triangle'
    osc2.type = 'sine'
    osc1.frequency.setValueAtTime(1880, bas)
    osc1.frequency.exponentialRampToValueAtTime(1760, bas + 0.068)
    osc2.frequency.setValueAtTime(940, bas)

    g.gain.setValueAtTime(0.0001, bas)
    g.gain.linearRampToValueAtTime(0.09, bas + 0.006)
    g.gain.exponentialRampToValueAtTime(0.0001, bas + 0.075)

    osc1.connect(g)
    osc2.connect(g)
    g.connect(c.destination)
    osc1.start(bas)
    osc2.start(bas)
    osc1.stop(bas + 0.082)
    osc2.stop(bas + 0.082)
  })
}
