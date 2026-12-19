import { readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

export const KOK = fileURLToPath(new URL('..', import.meta.url))
export const PROJELER = `${KOK}src/projeler`
export const projeler = () => readdirSync(PROJELER, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name)
export const aktif = () => JSON.parse(readFileSync(`${KOK}proje.json`, 'utf8')).aktif
export const aktifYap = (ad) => writeFileSync(`${KOK}proje.json`, `${JSON.stringify({ aktif: ad }, null, 2)}\n`)
