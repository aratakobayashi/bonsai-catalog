// 価格の記録（相場の推移を出すため）。公開中のサイトの商品データ（/data/catalog.json）から、
// 樹種ごとの件数・中央値・よくある価格帯を計算し、src/data/price-history.json に日付ごとに追記する
// 楽天の同期とサイトの作り直しのあと（daily-sync）に動かす。同じ日に2回動いたときは上書きする
import { readFileSync, writeFileSync } from 'node:fs'
import { categoryFilters, filterProducts, parseFilters } from '@/lib/catalog'
import { priceStats } from '@/components/catalog/CategoryPriceGuide'
import { SHOP_CATEGORIES } from '@/lib/shop-categories'

const FILE = 'src/data/price-history.json'
const SITE = process.env.SITE ?? 'https://www.bonsai-collection.com'

type Point = [count: number, median: number, low: number, high: number]

async function main() {
  const res = await fetch(`${SITE}/data/catalog.json?t=${Date.now()}`)
  if (!res.ok) throw new Error(`商品データを取得できませんでした：${res.status}`)
  const all = await res.json()
  if (!Array.isArray(all) || all.length < 500) throw new Error(`商品データが少なすぎます：${Array.isArray(all) ? all.length : 'なし'}`)
  const day: Record<string, Point> = {}
  const put = (key: string, products: Parameters<typeof priceStats>[0]) => {
    const s = priceStats(products)
    if (s) day[key] = [s.count, s.median, s.low, s.high]
  }
  put('_tree', filterProducts(all, parseFilters({ type: 'tree' })))
  for (const c of SHOP_CATEGORIES) put(c.slug, filterProducts(all, categoryFilters(c.slug)))
  const date = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10)
  const history = JSON.parse(readFileSync(FILE, 'utf8')) as Record<string, Record<string, Point>>
  history[date] = day
  const sorted = Object.fromEntries(Object.entries(history).sort(([a], [b]) => a.localeCompare(b)))
  writeFileSync(FILE, `${JSON.stringify(sorted, null, 0).replace(/\},"/g, '},\n"')}\n`)
  console.log(`${date} の価格を記録しました（${Object.keys(day).length}カテゴリ・盆栽の中央値 ${day._tree?.[1]}円）`)
}

main().catch(e => { console.error(e); process.exit(1) })
