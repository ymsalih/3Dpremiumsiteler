import { createRoot } from 'react-dom/client'
import './cekirdek/temel.css'
// @proje, aktif projenin klasörüdür (proje.json → vite.config.js)
import * as proje from '@proje/index.jsx'
import Uygulama from './cekirdek/Uygulama.jsx'

// 3D dünyanın kodu, sayfa çizilmeden indirilmeye başlar
proje.Dunya()

createRoot(document.getElementById('root')).render(<Uygulama proje={proje} />)
