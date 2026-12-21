// サイト全体のナビゲーション（ヘッダー・スマホの下部タブで共通）
export const SHOP_NAV = { href: '/products', label: '盆栽を探す', match: ['/products', '/selection', '/shindan', '/okurimono', '/kumiawase', '/soroeru', '/osusume', '/nedan', '/shitsunai', '/furusato'] } as const

export const NAV_ITEMS = [
  { href: '/guides', label: '育て方', match: ['/guides', '/faq', '/teire', '/shojo', '/hajimete', '/zukan', '/note'] },
  { href: '/gardens', label: '盆栽園', match: ['/gardens'] },
  // 体験・教室（/taiken）も「出かけて楽しむ」ものとして同じ枠に入れる。スマホの下部タブは幅が狭いので2行で出す（bottomLabel）
  { href: '/events', label: 'イベント・体験', bottomLabel: 'イベント\n体験', match: ['/events', '/taiken'] },
] as const

export function isNavActive(pathname: string, match: readonly string[]): boolean {
  return match.some(prefix => pathname === prefix || pathname.startsWith(`${prefix}/`))
}
