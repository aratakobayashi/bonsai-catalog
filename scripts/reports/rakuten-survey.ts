// 楽天の商品検索で、新しいカテゴリの候補（盆栽棚・薬剤など）がどれくらい・どんな商品で取れるかを確かめる
// データベースは変えない。キーはログに出さない。結果は analytics-out/rakuten-survey.json
import { mkdirSync, writeFileSync } from 'fs'
import { searchRakutenItems } from '../../src/lib/rakuten'

const KEYWORDS = (process.env.SURVEY_KEYWORDS || '盆栽棚,盆栽 棚,盆栽 飾り台,盆栽 台,盆栽 殺虫剤,盆栽 殺菌剤,盆栽 消毒,石灰硫黄合剤,盆栽 薬剤').split(',')

async function main() {
const out: Record<string, unknown> = {}
for (const keyword of KEYWORDS) {
  const rows: unknown[] = []
  let total = 0
  for (const sort of ['standard', '-reviewCount'] as const) {
    try {
      const r = await searchRakutenItems({ keyword, sort, hits: 30, page: 1 })
      total = r.total ?? total
      if (r.error) rows.push({ sort, error: r.error.slice(0, 120) })
      for (const i of r.items) rows.push({ sort, name: i.name.slice(0, 70), price: i.price, reviews: i.reviewCount, rate: i.affiliateRate, shop: i.shopName })
    } catch (e) {
      rows.push({ sort, error: String(e).slice(0, 120) })
    }
    await new Promise(res => setTimeout(res, 1200))
  }
  out[keyword] = { total, rows }
  console.log(`== ${keyword}: ${total}件`)
  for (const r of rows.slice(0, 12) as { name?: string; price?: number; reviews?: number }[]) console.log(`  ${r.price}円 ${r.reviews}件 ${r.name}`)
}
mkdirSync('analytics-out', { recursive: true })
writeFileSync('analytics-out/rakuten-survey.json', JSON.stringify(out, null, 1))
}

main().catch(e => { console.error(String(e).slice(0, 200)); process.exit(1) })
