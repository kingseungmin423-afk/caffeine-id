// 토스 미니앱 전용: 토스 앱 기능(내비게이션 바 등)을 부른다.
// 반드시 `if (IS_TOSS) import('../toss/bridge')`처럼 불러서 PWA 빌드에는 들어가지 않게 한다.
// 일반 브라우저(로컬 개발)에는 토스 앱 연결이 없으므로 실패해도 화면은 그대로 둔다.
import { NavigationBar } from '@apps-in-toss/web-framework'

/** 배경이 밝은 색인지 (상대 휘도 기준). 2026-12 파스텔 컬러로 바꾼 뒤 'Dark' 화면도 배경이 밝아져서 색으로 판단한다 */
function isLight(color: string) {
  const m = color.match(/^#?([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})/i)
  if (!m) return true
  const [r, g, b] = m.slice(1, 4).map((h) => {
    const c = parseInt(h, 16) / 255
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.4
}

/** 토스 내비게이션 바를 화면 배경에 맞춘다. 배경이 밝으면 어두운 글자, 어두우면 흰 글자 */
export function matchNavigationBar(_theme: 'Light' | 'Dark', backgroundColor: string) {
  NavigationBar.setOptions({ backgroundColor, theme: isLight(backgroundColor) ? 'light' : 'dark' }).catch(() => {})
}
