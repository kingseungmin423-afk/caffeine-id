// 검색엔진용 페이지 미리 만들기 (PWA 빌드만, 2026-11-01).
// 이 앱은 화면을 브라우저가 자바스크립트로 그려서, 자바스크립트를 거의 실행하지 않는 수집기(네이버 Yeti)는 빈 화면만 받았다.
// 빌드가 끝난 index.html을 틀로, 주소마다 제목·설명·대표 주소와 본문 글(음식 이름·카페인·커피 환산·출처)을 넣은 HTML을 만든다.
// - 사람이 보는 화면은 그대로: 앱이 뜨면(React createRoot) #root 안의 이 글을 앱 화면으로 바꾼다
// - 주소 → 파일 연결은 vercel.json rewrites (/item/:id → /item/:id.html 등)
// - 서비스 워커는 이 파일들을 받아 두지 않는다 (vite.config.ts globIgnores)
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { copy } from '../src/copy'
import { coffeeCups, coffeeRatio, dailyRatio } from '../src/data/calc'
import { CATEGORIES } from '../src/data/categories'
import { mgLabel, servingLabel, type Item } from '../src/data/db'
import { issuer } from '../src/data/issuer'
import { SITE_URL } from '../src/config/site'

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
const href = (path: string) => encodeURI(path)

type Page = { path: string; file: string; title: string; description: string; body: string }

/** 틀(index.html)에 한 페이지의 제목·설명·주소·본문을 넣는다 */
function fill(template: string, p: Page) {
  const url = SITE_URL + href(p.path)
  return template
    .replace(/<title>[^<]*<\/title>/, `<title>${esc(p.title)}</title>`)
    .replace(/(<meta name="description" content=")[^"]*/, `$1${esc(p.description)}`)
    .replace(/(<meta property="og:title" content=")[^"]*/, `$1${esc(p.title)}`)
    .replace(/(<meta property="og:description" content=")[^"]*/, `$1${esc(p.description)}`)
    .replace(/(<meta property="og:url" content=")[^"]*/, `$1${url}`)
    .replace(/(<link rel="canonical" href=")[^"]*/, `$1${url}`)
    .replace('<div id="root"></div>', `<div id="root"><main class="prerender">${p.body}</main></div>`)
}

const categoryNav = () =>
  `<nav><h2>${esc(copy.main.category)}</h2><ul>${CATEGORIES.map((c) => `<li><a href="${href(`/category/${c}`)}">${esc(c)}</a></li>`).join('')}</ul></nav>`

export function prerender(outDir: string, items: Item[]) {
  const template = readFileSync(resolve(outDir, 'index.html'), 'utf8')
  const pages: Page[] = []
  const home = copy.seo.home

  // 홈: index.html 자체 (다른 주소의 기본 틀이기도 해서 짧게)
  pages.push({
    path: '/', file: 'index.html', title: home.title, description: home.description,
    body: `<h1>${esc(copy.appName)}</h1><p>${esc(home.description)}</p>${categoryNav()}<p><a href="/info">${esc(copy.seo.info.title)}</a></p>`,
  })
  // 분류 목록
  pages.push({
    path: '/category', file: 'category.html', title: copy.seo.category.title + copy.seo.titleSuffix, description: copy.seo.category.description,
    body: `<h1>${esc(copy.seo.category.title)}</h1><p>${esc(copy.seo.category.description)}</p>${categoryNav()}`,
  })
  const t = copy.seo.page
  const link = (i: Item) => `<li><a href="/item/${i.id}">${esc(i.name)}</a> ${esc(mgLabel(i.mg))}</li>`
  // 분류마다 카페인 많은 순 (같은 함량은 가나다순)
  const byMg = new Map(
    CATEGORIES.map((c) => [c, items.filter((i) => i.app === c).sort((a, b) => b.mg - a.mg || a.name.localeCompare(b.name, 'ko'))]),
  )
  // 분류별: 카페인 많은 순 TOP 10 + 전체 목록 (주소는 앱 화면 /category/:분류 그대로)
  for (const c of CATEGORIES) {
    const m = copy.seo.categoryDetail(c)
    const ranked = byMg.get(c)!
    const list = [...ranked].sort((a, b) => a.name.localeCompare(b.name, 'ko'))
    pages.push({
      path: `/category/${c}`, file: `category/${c}.html`, title: m.title + copy.seo.titleSuffix, description: m.description,
      body: `<h1>${esc(m.title)}</h1><p>${esc(m.description)}</p><h2>${esc(t.top(c))}</h2><ol>${ranked.slice(0, 10).map(link).join('')}</ol><h2>${esc(
        t.all(c, list.length),
      )}</h2><ul>${list.map(link).join('')}</ul><p><a href="/">${esc(copy.appName)}</a></p>`,
    })
  }
  // 음식 하나하나
  for (const i of items) {
    const mg = mgLabel(i.mg)
    const cups = coffeeCups(i.mg)
    const m = copy.seo.item(i.name, mg, cups)
    const serving = servingLabel(i.serving)
    const rows: [string, string][] = [
      ...(serving ? ([[copy.idCardBack.serving, serving]] as [string, string][]) : []),
      [copy.idCard.caffeineAmount, mg],
      [copy.idCard.coffeeCups, copy.result.coffeeCups(cups)],
      [copy.dailyRatio.label, copy.result.percent(dailyRatio(i.mg) * 100)],
      [copy.idCardBack.issuer, issuer(i)],
    ]
    // 같은 분류 안에서의 순위와 비교 문장, 카페인이 비슷한 음식 6개 (페이지마다 다른 내용 + 서로 연결)
    const ranked = i.app ? byMg.get(i.app)! : []
    const facts: string[] = []
    if (i.app) facts.push(i.mg > 0 ? t.rank(i.app, ranked.length, ranked.filter((o) => o.mg > i.mg).length + 1) : t.rankZero(i.app))
    if (i.mg > 0) facts.push(t.vsCoffee(copy.result.percent(coffeeRatio(i.mg) * 100)))
    const similar = ranked
      .filter((o) => o.id !== i.id && o.name !== i.name)
      .sort((a, b) => Math.abs(a.mg - i.mg) - Math.abs(b.mg - i.mg) || a.name.localeCompare(b.name, 'ko'))
      .slice(0, 6)
    pages.push({
      path: `/item/${i.id}`, file: `item/${i.id}.html`, title: m.title + copy.seo.titleSuffix, description: m.description,
      body: `<h1>${esc(m.heading)}</h1><p>${esc(m.description)}</p><dl>${rows
        .map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`)
        .join('')}</dl>${facts.map((f) => `<p>${esc(f)}</p>`).join('')}${
        similar.length ? `<h2>${esc(t.similar)}</h2><ul>${similar.map(link).join('')}</ul>` : ''
      }${i.app ? `<p><a href="${href(`/category/${i.app}`)}">${esc(copy.seo.categoryDetail(i.app).title)}</a></p>` : ''}<p><a href="/">${esc(copy.appName)}</a></p>`,
    })
  }
  // 발급 규정
  pages.push({
    path: '/info', file: 'info.html', title: copy.seo.info.title + copy.seo.titleSuffix, description: copy.seo.info.description,
    body: `<h1>${esc(copy.seo.info.title)}</h1><p>${esc(copy.seo.info.description)}</p><p><a href="/">${esc(copy.appName)}</a></p>`,
  })

  for (const p of pages) {
    const file = resolve(outDir, p.file)
    mkdirSync(dirname(file), { recursive: true })
    writeFileSync(file, fill(template, p))
  }
  return pages.length
}
