import { readFileSync, existsSync } from 'node:fs'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// Hangi proje çalışacak? Önce PROJE ortam değişkenine, yoksa proje.json'a bakılır.
// Değiştirmek için: npm run sec <proje-adi>
const kok = fileURLToPath(new URL('.', import.meta.url))
const proje = process.env.PROJE || JSON.parse(readFileSync(`${kok}proje.json`, 'utf8')).aktif
const klasor = `${kok}src/projeler/${proje}`
if (!existsSync(klasor)) throw new Error(`"${proje}" adında proje yok: src/projeler/${proje}`)
const { default: site } = await import(pathToFileURL(`${klasor}/site.js`).href)

const kac = (s) => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;')

// index.html içindeki <!--site--> yerine projenin başlık, açıklama ve ön yükleme etiketlerini koyar
const siteEtiketleri = () => ({
  name: 'site-etiketleri',
  transformIndexHtml(html) {
    const etiket = [
      `<title>${kac(site.baslik)}</title>`,
      `<meta name="description" content="${kac(site.aciklama)}" />`,
      `<meta name="theme-color" content="${kac(site.temaRengi ?? '#000000')}" />`,
      `<meta property="og:title" content="${kac(site.paylasimBasligi ?? site.baslik)}" />`,
      `<meta property="og:description" content="${kac(site.paylasimAciklamasi ?? site.aciklama)}" />`,
      site.simge && `<link rel="icon" type="image/svg+xml" href="${kac(site.simge)}" />`,
      site.appleSimge && `<link rel="apple-touch-icon" href="${kac(site.appleSimge)}" />`,
      // Sahnenin büyük dosyaları, kod çalışmadan önce inmeye başlar
      ...(site.onYukle ?? []).map((d) => `<link rel="preload" as="fetch" crossorigin href="${kac(d)}" />`),
    ].filter(Boolean)
    return html.replace('<html lang="tr">', `<html lang="${kac(site.dil ?? 'tr')}">`).replace('<!--site-->', etiket.join('\n    '))
  },
})

export default defineConfig({
  plugins: [react(), tailwindcss(), siteEtiketleri()],
  // Her projenin modelleri, dokuları ve simgeleri kendi public klasöründe durur
  publicDir: `${klasor}/public`,
  resolve: {
    alias: { '@cekirdek': `${kok}src/cekirdek`, '@proje': klasor },
    // drei'nin bir alt paketi eski bir three sürümü getiriyor; tek kopya kullanılsın
    dedupe: ['three'],
  },
  build: {
    rollupOptions: {
      output: {
        // Büyük kütüphaneleri önbelleklenebilir paralel parçalara böl
        manualChunks(id) {
          if (!id.includes('node_modules')) return
          if (id.includes('three/examples') || id.includes('@react-three')) return 'r3f'
          if (id.includes('/three/') || id.includes('\\three\\')) return 'three'
          if (id.includes('gsap') || id.includes('lenis')) return 'hareket'
          if (id.includes('react')) return 'react'
        },
      },
    },
  },
})
