import { useEffect, useMemo } from 'react'
import * as THREE from 'three'
import { FullScreenQuad } from 'three/examples/jsm/postprocessing/Pass.js'
import { useFrame, useThree } from '@react-three/fiber'

// Hazır efekt zinciri tümleşik ekran kartında karenin üçte birini yiyordu. Burada sahne bir kez çizilir;
// parlama çeyrek çözünürlükte hesaplanır, kenar yumuşatma, ton ve köşe gölgesi tek geçişte biter.
const vertexShader = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }'

const KUCULT = `
  varying vec2 vUv; uniform sampler2D t; uniform vec2 p; uniform float esik;
  vec3 o(vec2 k) { return min(texture2D(t, vUv + k * p).rgb, 12.0); }
  void main() {
    vec3 c = (o(vec2(-1, -1)) + o(vec2(1, -1)) + o(vec2(-1, 1)) + o(vec2(1, 1))) * 0.25;
    if (esik > 0.5) { float l = dot(c, vec3(0.2126, 0.7152, 0.0722)); c *= smoothstep(1.0, 1.3, l); }
    gl_FragColor = vec4(c, 1.0);
  }`

const SON = `
  varying vec2 vUv; uniform sampler2D t, b0, b1, b2, b3; uniform vec2 p; uniform float parlama, kose, keskinlik, kontrast, pozlama;
  // Güneş gibi çok parlak noktalar kenarları tırtıklamasın diye yumuşatma sıkıştırılmış renkte yapılır
  vec3 o(vec2 u) { vec3 c = texture2D(t, u).rgb; return c / (1.0 + max(c.r, max(c.g, c.b))); }
  float l(vec3 c) { return sqrt(dot(c, vec3(0.3, 0.59, 0.11))); }
  vec3 yumusak() {
    vec3 m = o(vUv);
    float a = l(o(vUv + vec2(-1, -1) * p)), b = l(o(vUv + vec2(1, -1) * p)), c = l(o(vUv + vec2(-1, 1) * p)), d = l(o(vUv + vec2(1, 1) * p)), e = l(m);
    float az = min(e, min(min(a, b), min(c, d))), cok = max(e, max(max(a, b), max(c, d)));
    if (cok - az < max(0.03, cok * 0.09)) return m;
    vec2 y = vec2(-((a + b) - (c + d)), (a + c) - (b + d));
    y = clamp(y / (min(abs(y.x), abs(y.y)) + max((a + b + c + d) * 0.03125, 0.0078)), -8.0, 8.0) * p;
    vec3 k = 0.5 * (o(vUv - y / 6.0) + o(vUv + y / 6.0));
    vec3 g = k * 0.5 + 0.25 * (o(vUv - y * 0.5) + o(vUv + y * 0.5));
    float n = l(g);
    return n < az || n > cok ? k : g;
  }
  vec3 aces(vec3 c) {
    c = mat3(0.59719, 0.07600, 0.02840, 0.35458, 0.90834, 0.13383, 0.04823, 0.01566, 0.83777) * (c / 0.6);
    c = (c * (c + 0.0245786) - 0.000090537) / (c * (0.983729 * c + 0.4329510) + 0.238081);
    return clamp(mat3(1.60475, -0.10208, -0.00327, -0.53108, 1.10813, -0.07276, -0.07367, -0.00605, 1.07602) * c, 0.0, 1.0);
  }
  void main() {
    vec3 c = yumusak();
    if (keskinlik > 0.001) {
      // Kontrast uyumlu hafif keskinleştirme (CAS benzeri): kenarları hale yapmadan netleştirir
      vec3 n = o(vUv + vec2(0.0, p.y)), s = o(vUv - vec2(0.0, p.y)), e = o(vUv + vec2(p.x, 0.0)), w = o(vUv - vec2(p.x, 0.0));
      vec3 mn = min(c, min(min(n, s), min(e, w))), mx = max(c, max(max(n, s), max(e, w)));
      float amp = clamp(min(mn.g, 1.0 - mx.g) / max(mx.g, 0.001), 0.0, 1.0);
      float k = -sqrt(amp) * keskinlik * 0.16;
      c = clamp((c + (n + s + e + w) * k) / (1.0 + 4.0 * k), 0.0, 0.999);
    }
    c /= max(1.0 - max(c.r, max(c.g, c.b)), 0.01);
    c += (texture2D(b0, vUv).rgb * 0.3 + texture2D(b1, vUv).rgb * 0.3 + texture2D(b2, vUv).rgb * 0.25 + texture2D(b3, vUv).rgb * 0.25) * parlama;
    c *= smoothstep(0.8, 0.22, distance(vUv, vec2(0.5)) * (kose + 0.28));
    c *= pozlama;
    c = aces(c);
    // Filmlik S-eğrisi kontrastı ve hafif renk derinliği: siyahlar zenginleşir, orta tonlar ve yansımalar ayrışır
    if (kontrast > 0.001) {
      vec3 s = c * c * (3.0 - 2.0 * c);
      c = mix(c, s, kontrast);
      float lum = dot(c, vec3(0.2126, 0.7152, 0.0722));
      c = clamp(mix(vec3(lum), c, 1.0 + kontrast * 0.22), 0.0, 1.0);
    }
    c = mix(1.055 * pow(c, vec3(0.41666)) - 0.055, c * 12.92, step(c, vec3(0.0031308)));
    // Gökyüzünde renk bantlarını gizleyen hafif gürültü
    c += (fract(52.9829 * fract(dot(gl_FragCoord.xy, vec2(0.06711, 0.00584)))) - 0.5) / 255.0;
    gl_FragColor = vec4(c, 1.0);
  }`

export default function Efektler({ parlama, kose, keskinlik = 0, kontrast = 0, pozlama = 1 }) {
  const gl = useThree((s) => s.gl)
  const d = useMemo(() => {
    // 32 bitlik HDR biçimi, 64 bitliğin yarısı kadar bellek trafiği yapar
    const hafif = gl.extensions.has('EXT_color_buffer_float')
    const hdr = hafif ? { format: THREE.RGBFormat, type: THREE.UnsignedInt101111Type } : { type: THREE.HalfFloatType }
    const sahne = new THREE.WebGLRenderTarget(1, 1, hdr)
    const b = Array.from({ length: 4 }, () => new THREE.WebGLRenderTarget(1, 1, { ...hdr, depthBuffer: false }))
    const mat = (fragmentShader, uniforms) => new THREE.ShaderMaterial({ vertexShader, fragmentShader, uniforms, depthTest: false, depthWrite: false })
    const kucult = mat(KUCULT, { t: { value: null }, p: { value: new THREE.Vector2() }, esik: { value: 0 } })
    const son = mat(SON, { t: { value: sahne.texture }, p: { value: new THREE.Vector2() }, parlama: { value: 0 }, kose: { value: 0 }, keskinlik: { value: 0 }, kontrast: { value: 0 }, pozlama: { value: 1 }, ...Object.fromEntries(b.map((x, i) => [`b${i}`, { value: x.texture }])) })
    return { sahne, b, kucult, son, quad: new FullScreenQuad(), boyut: new THREE.Vector2() }
  }, [gl])
  useEffect(() => () => { d.sahne.dispose(); d.b.forEach((x) => x.dispose()); d.kucult.dispose(); d.son.dispose(); d.quad.dispose() }, [d])

  useFrame(({ scene, camera }) => {
    gl.getDrawingBufferSize(d.boyut)
    const { x: w, y: h } = d.boyut
    if (d.sahne.width !== w || d.sahne.height !== h) {
      d.sahne.setSize(w, h)
      d.b.forEach((t, i) => t.setSize(Math.max(1, w >> (i + 2)), Math.max(1, h >> (i + 2))))
    }
    gl.setRenderTarget(d.sahne)
    gl.render(scene, camera)
    d.quad.material = d.kucult
    d.b.forEach((hedef, i) => {
      const k = i ? d.b[i - 1] : d.sahne
      d.kucult.uniforms.t.value = k.texture
      d.kucult.uniforms.p.value.set(1 / k.width, 1 / k.height)
      d.kucult.uniforms.esik.value = i ? 0 : 1
      gl.setRenderTarget(hedef)
      d.quad.render(gl)
    })
    d.son.uniforms.p.value.set(1 / w, 1 / h)
    d.son.uniforms.parlama.value = parlama
    d.son.uniforms.kose.value = kose
    d.son.uniforms.keskinlik.value = keskinlik
    d.son.uniforms.kontrast.value = kontrast
    d.son.uniforms.pozlama.value = pozlama
    d.quad.material = d.son
    gl.setRenderTarget(null)
    d.quad.render(gl)
  }, 1)
  return null
}
