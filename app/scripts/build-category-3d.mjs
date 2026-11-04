// 3D 분류 아이콘 (피그마 Components v2 'CategoryIcon3D', 2026-11-04 적용)
// design/category-3d/noshadow/*.png (three.js 렌더, 그림자 없음, 모양 기준 가운데 맞춤 512px)
//   → src/assets/category-3d/*.webp (앱에서 30px로 쓰니 128px이면 고배율 화면·PC 확대에도 충분)
// 아이콘 모양을 바꾸려면: design/category-3d/render.html을 고쳐 다시 렌더링(render-server.mjs) → 이 스크립트 실행
// 실행: npm run category-3d
import { mkdirSync, readdirSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const src = resolve(root, 'design/category-3d/noshadow')
const out = resolve(root, 'src/assets/category-3d')
mkdirSync(out, { recursive: true })
const SIZE = 128

for (const f of readdirSync(src).filter((f) => f.endsWith('.png'))) {
  const name = f.replace(/\.png$/, '')
  await sharp(resolve(src, f)).resize(SIZE, SIZE).webp({ quality: 90, alphaQuality: 100, effort: 6 }).toFile(resolve(out, `${name}.webp`))
  console.log(`  ${name}.webp`)
}
