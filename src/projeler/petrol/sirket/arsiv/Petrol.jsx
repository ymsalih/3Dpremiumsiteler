import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { useGSAP } from '@gsap/react'
import { IconArrowRight } from '@tabler/icons-react'
import { Altlik, Hata, KONULAR, METIN, Sonuc, TARIH, useBasvuru } from '../ortak.jsx'
import './petrol.css'

// Yön 2: yolculuğun son karesi alttan yükselen petrole gömülür; bütün bölümler bu canlı yüzeyin üstünde akar.

const KOD = `#version 300 es
precision highp float; out vec4 renk; uniform vec2 boyut; uniform float zaman, seviye, dalga, sedef, kayma; uniform vec3 fare;
float h(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float g(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
float yuz(vec2 p) {
  vec2 s = p; p.y -= kayma; p = p * 0.75 + vec2(p.y * 0.25, 0.0);
  vec2 q = vec2(g(p + zaman * 0.06), g(p + vec2(5.2, 1.3) - zaman * 0.05));
  float y = g(p * 0.9 + q * 2.4 + zaman * 0.04) * 0.7 + g(p * 1.9 + q * 1.6) * 0.3;
  float u = distance(s, fare.xy);
  // İmleç ve gönderim, yüzeyde halka halka yayılır
  y += sin(u * 13.0 - zaman * 5.0) * exp(-u * 2.6) * 0.09 * fare.z;
  return y + sin(u * 9.0 - dalga * 22.0) * exp(-abs(u - dalga * 3.2) * 3.0) * 0.16 * step(0.001, dalga) * (1.0 - dalga);
}
void main() {
  vec2 uv = gl_FragCoord.xy / boyut; float o = boyut.x / boyut.y; vec2 p = vec2(uv.x * o, uv.y) * 2.1;
  // Yükselen yüzün çizgisi: ortada kabarır, kenarda geriden gelir
  float kiyi = seviye * 1.35 - 0.16 + (sin(uv.x * 5.0 + zaman * 0.7) * 0.035 + sin(uv.x * 11.0 - zaman * 1.1) * 0.016 + (g(vec2(uv.x * 4.0, zaman * 0.25)) - 0.5) * 0.14) * smoothstep(1.0, 0.85, seviye);
  float ic = kiyi - uv.y; if (ic < 0.0) { renk = vec4(0); return; }
  float e = 0.012, y = yuz(p);
  vec3 n = normalize(vec3((y - yuz(p + vec2(e, 0))) / e * 0.42, (y - yuz(p + vec2(0, e))) / e * 0.42, 1.0));
  float kenar = exp(-ic * 26.0) * smoothstep(1.0, 0.9, seviye);
  n = normalize(n + vec3(0, kenar * 2.2, 0));
  // Gün batımının yansıması: ufuk bandı kehribar, gökyüzü soluk
  vec3 r = reflect(vec3(0, 0, -1), n);
  vec3 c = vec3(0.007, 0.004, 0.003);
  c += vec3(0.5, 0.2, 0.05) * smoothstep(0.1, 0.75, r.y) * 0.2 + vec3(0.1, 0.13, 0.14) * smoothstep(0.1, 0.8, -r.y) * 0.12;
  c += vec3(1.0, 0.72, 0.4) * pow(max(dot(n, normalize(vec3(-0.35, 0.5, 0.95))), 0.0), 90.0) * 0.16;
  // Petrol filminin gökkuşağı: kalınlık yüzeyin yüksekliğinden gelir
  vec3 film = 0.5 + 0.5 * cos(6.283 * (y * 3.4 + n.x * 0.8 + vec3(0.02, 0.36, 0.62)));
  float yer = smoothstep(0.42, 0.8, g((p - vec2(0, kayma)) * 0.8 + 9.0 + zaman * 0.02)) * sedef + exp(-distance(p, fare.xy) * 2.2) * 0.75 * fare.z;
  c += film * vec3(0.5, 0.42, 0.5) * yer * (0.03 + 0.42 * pow(1.0 - n.z, 0.8));
  c += vec3(1.0, 0.62, 0.25) * kenar * 0.5;
  renk = vec4(sqrt(c), 1.0);
}`

// Tek üçgenlik küçük bir çizici; three.js sahnesi bu sırada durur
function Yuzey({ dur, durum }) {
  const ref = useRef()
  useEffect(() => {
    const c = ref.current, gl = c.getContext('webgl2', { antialias: false, depth: false, powerPreference: 'high-performance' })
    if (!gl) return
    const pr = gl.createProgram()
    for (const [t, k] of [[gl.VERTEX_SHADER, '#version 300 es\nvoid main() { vec2 p = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 4.0 - 1.0; gl_Position = vec4(p, 0, 1); }'], [gl.FRAGMENT_SHADER, KOD]]) {
      const s = gl.createShader(t); gl.shaderSource(s, k); gl.compileShader(s); gl.attachShader(pr, s)
      if (import.meta.env.DEV && !gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(s))
    }
    gl.linkProgram(pr); gl.useProgram(pr)
    const u = Object.fromEntries(['boyut', 'zaman', 'seviye', 'dalga', 'sedef', 'fare', 'kayma'].map((a) => [a, gl.getUniformLocation(pr, a)]))
    const f = { x: 0, y: 0, hx: 0, hy: 0, g: 0, hg: 0 }
    let bas = performance.now(), son
    const boyutla = () => {
      // Yüzey yumuşak olduğu için yarım çözünürlük yeter
      const k = Math.min(0.5, Math.sqrt(4.2e5 / (innerWidth * innerHeight)))
      c.width = innerWidth * k; c.height = c.clientHeight * k; gl.viewport(0, 0, c.width, c.height); son = null
    }
    const hareket = (e) => { f.hx = (e.clientX / innerWidth) * (innerWidth / c.clientHeight) * 2.1; f.hy = (1 - e.clientY / c.clientHeight) * 2.1; f.hg = 1 }
    const ciz = () => {
      const d = durum.current
      if (d.seviye <= 0.001) return
      f.x += (f.hx - f.x) * 0.08; f.y += (f.hy - f.y) * 0.08; f.hg *= 0.985; f.g += (f.hg - f.g) * 0.06
      const anahtar = dur ? `${d.seviye.toFixed(4)}|${Math.round(scrollY)}` : null
      // Hareket kapalıyken yalnızca kaydırınca yeniden çizer
      if (anahtar && anahtar === son) return
      son = anahtar
      gl.uniform2f(u.boyut, c.width, c.height); gl.uniform1f(u.zaman, dur ? 12 : (performance.now() - bas) / 1000 + 12)
      gl.uniform1f(u.seviye, d.seviye); gl.uniform1f(u.dalga, dur ? 0 : d.dalga); gl.uniform1f(u.sedef, d.sedef); gl.uniform1f(u.kayma, ((scrollY / innerHeight) % 400) * 0.9); gl.uniform3f(u.fare, f.x, f.y, dur ? 0 : f.g)
      gl.drawArrays(gl.TRIANGLES, 0, 3)
    }
    boyutla()
    addEventListener('resize', boyutla)
    if (!dur) addEventListener('pointermove', hareket, { passive: true })
    gsap.ticker.add(ciz)
    return () => { gsap.ticker.remove(ciz); removeEventListener('resize', boyutla); removeEventListener('pointermove', hareket); gl.getExtension('WEBGL_lose_context')?.loseContext() }
  }, [dur, durum])
  return <canvas ref={ref} className="p-yuzey" aria-hidden="true" />
}

// Yılların arasından geçen tek ve kesintisiz petrol çizgisi; yolu yılların gerçek konumundan çıkarılır
function Akinti({ liste }) {
  const [y, setY] = useState(null)
  useLayoutEffect(() => {
    const olc = () => {
      const l = liste.current, en = l.clientWidth, boy = l.scrollHeight
      const n = [...l.children].map((e) => [e.offsetLeft + e.querySelector('strong').offsetLeft + (e.matches('.sag') ? -en * 0.035 : e.querySelector('strong').offsetWidth + en * 0.035), e.offsetTop + e.querySelector('strong').offsetHeight * 0.55])
      // Dar ekranda çizgi yazıların solundaki boşluktan iner
      if (en < 700) n.forEach((p, i) => { p[0] = i % 2 ? 24 : 6 })
      let d = `M ${en * 0.5} -300 `, o = [en * 0.5, -300]
      for (const p of [...n, [en * 0.5, boy + 260]]) { const m = (p[1] - o[1]) * 0.55; d += `C ${o[0]} ${o[1] + m} ${p[0]} ${p[1] - m} ${p[0]} ${p[1]} `; o = p }
      setY({ d, n, en, boy })
    }
    olc()
    const r = new ResizeObserver(olc); r.observe(liste.current)
    return () => r.disconnect()
  }, [liste])
  if (!y) return null
  return (
    <svg className="p-akinti" width={y.en} height={y.boy} aria-hidden="true">
      <path d={y.d} className="p-akinti-golge" /><path d={y.d} pathLength="1" className="p-akinti-cizgi" /><path d={y.d} pathLength="1" className="p-akinti-isik" />
    </svg>
  )
}

function Cumle({ dalgala }) {
  const b = useBasvuru()
  useEffect(() => { if (b.gonderen) dalgala() }, [b.gonderen, dalgala])
  if (b.gonderen) return <Sonuc b={b} baslik="Cümleniz tamam" />
  const gir = (ad, etiket, ek) => <span className="p-bosluk"><input {...b.alan(ad)} aria-label={etiket} placeholder={etiket.toLocaleLowerCase('tr')} {...ek} /><Hata b={b} ad={ad} /></span>
  return (
    <form {...b.form} className="p-cumle">
      <div>
        Merhaba, ben {gir('ad', 'Adınız soyadınız', { autoComplete: 'name' })}. {gir('kurum', 'Şirketiniz', { autoComplete: 'organization' })} adına yazıyorum.{' '}
        <span className="p-bosluk"><select name="konu" aria-label="Konu" defaultValue={KONULAR[0]}>{KONULAR.map((k) => <option key={k} value={k}>{k.toLocaleLowerCase('tr')}</option>)}</select></span> için sizinle çalışmak istiyoruz. Kısaca,{' '}
        {gir('mesaj', 'İhtiyacınızı yazın', { className: 'uzun' })}. Bana {gir('eposta', 'E-posta adresiniz', { type: 'email', autoComplete: 'email' })} üzerinden ulaşabilirsiniz.
      </div>
      <div className="p-gonder">
        <button className="dugme">Cümleyi gönder <IconArrowRight size={20} stroke={2.25} aria-hidden="true" /></button>
        <p>Gösterim amaçlıdır, bilgileriniz saklanmaz.</p>
      </div>
    </form>
  )
}

export default function Petrol({ git, dur }) {
  const kok = useRef(), liste = useRef()
  const durum = useRef({ seviye: 0, dalga: 0, sedef: 0.25 })
  const dalgala = useRef(() => gsap.fromTo(durum.current, { dalga: 0.01 }, { dalga: 1, duration: 2.4, ease: 'power1.out', overwrite: 'auto' })).current
  useGSAP(() => {
    const d = durum.current
    gsap.fromTo(d, { seviye: 0 }, { seviye: 1, ease: 'none', scrollTrigger: { trigger: kok.current, start: 'top bottom', end: 'top 15%', scrub: true } })
    // Petrol filmi bölümlere göre belirir ve söner
    gsap.timeline({ scrollTrigger: { trigger: kok.current, start: 'top top', end: 'bottom bottom', scrub: true } }).to(d, { sedef: 0.8, duration: 2 }).to(d, { sedef: 0.2, duration: 1 }).to(d, { sedef: 0.2, duration: 3 }).to(d, { sedef: 1, duration: 1.5 })
    // Çizgi, ekranın ortasıyla aynı hizada ilerler
    ScrollTrigger.create({ trigger: liste.current, start: 'top 60%', end: 'bottom 60%', onUpdate: (t) => liste.current.parentNode.style.setProperty('--ak', t.progress), onRefresh: (t) => liste.current.parentNode.style.setProperty('--ak', t.progress) })
  }, { scope: kok, dependencies: [dur], revertOnUpdate: true })
  return (
    <div className="yon-petrol" ref={kok}>
      <Yuzey dur={dur} durum={durum} />
      <section id="sirket" className="p-ad">
        <h2><span>Adımız</span> <span>Raman</span> <span>Dağı'ndan</span></h2>
        <div>{METIN.ad.map((p) => <p key={p}>{p}</p>)}</div>
      </section>
      <section id="vizyon" className="p-amac">
        <div><h2>Vizyonumuz</h2><p>{METIN.vizyon}</p></div>
        <div><h2>Misyonumuz</h2><p>{METIN.misyon}</p></div>
      </section>
      <section id="tarih" className="p-tarih">
        <h2>Tarihimiz</h2>
        <div className="p-liste">
          <ol ref={liste}>{TARIH.map(([yil, ad, metin], i) => <li key={yil} className={i % 2 ? 'sag' : 'sol'}><strong>{yil}</strong><div><h3>{ad}</h3><p>{metin}</p></div></li>)}</ol>
          <Akinti liste={liste} />
        </div>
      </section>
      <section id="isbirligi" className="p-form">
        <h2>Bize bir cümle kurun</h2>
        <Cumle dalgala={dalgala} />
      </section>
      <Altlik git={git} />
    </div>
  )
}
