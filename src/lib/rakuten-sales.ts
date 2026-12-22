// 楽天市場の大きなセール（楽天スーパーSALE・お買い物マラソン）の日程と、セール会場へのリンク
// 日程は src/data/rakuten-sales.json（楽天の告知で確かめたものだけ）。予想の日程はここに入れない
import data from '@/data/rakuten-sales.json'
import { rakutenAffiliateLink } from '@/lib/event-stay'

export type RakutenSaleKind = 'supersale' | 'marathon'

export interface RakutenSale {
  kind: RakutenSaleKind
  start: string
  end: string
}

export const RAKUTEN_SALE_INFO: Record<RakutenSaleKind, { name: string; url: string }> = {
  supersale: { name: '楽天スーパーSALE', url: 'https://event.rakuten.co.jp/campaign/supersale/' },
  marathon: { name: '楽天お買い物マラソン', url: 'https://event.rakuten.co.jp/campaign/point-up/marathon/' },
}

export const RAKUTEN_SALES: RakutenSale[] = ((data as { sales: RakutenSale[] }).sales).slice().sort((a, b) => a.start.localeCompare(b.start))

// セールの開始の何日前から「まもなく」と出すか
const SOON_DAYS = 2

export function saleStatus(now: Date = new Date()): { sale: RakutenSale; state: 'now' | 'soon' } | null {
  const t = now.getTime()
  for (const sale of RAKUTEN_SALES) {
    const start = Date.parse(sale.start)
    const end = Date.parse(sale.end)
    if (t >= start && t <= end) return { sale, state: 'now' }
    if (t < start && start - t <= SOON_DAYS * 86400000) return { sale, state: 'soon' }
  }
  return null
}

export function upcomingSales(now: Date = new Date()): RakutenSale[] {
  return RAKUTEN_SALES.filter(s => Date.parse(s.end) >= now.getTime())
}

export function pastSales(year: number): RakutenSale[] {
  return RAKUTEN_SALES.filter(s => s.start.startsWith(String(year)))
}

export function saleUrl(kind: RakutenSaleKind): string {
  return rakutenAffiliateLink(RAKUTEN_SALE_INFO[kind].url)
}

// 日本時間の「3月4日（水）20:00」
export function saleDateLabel(iso: string): string {
  const d = new Date(Date.parse(iso) + 9 * 3600000)
  const w = '日月火水木金土'[d.getUTCDay()]
  return `${d.getUTCMonth() + 1}月${d.getUTCDate()}日（${w}）${d.getUTCHours()}:${String(d.getUTCMinutes()).padStart(2, '0')}`
}
