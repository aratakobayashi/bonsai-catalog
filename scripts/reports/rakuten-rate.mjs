// 楽天の商品の料率（affiliate_rate）の分布を読み取って表示する（何も変えない。キーはログに出さない）
// 必要な環境変数：NEXT_PUBLIC_SUPABASE_URL・SUPABASE_SERVICE_ROLE_KEY
import { mkdirSync, writeFileSync } from 'fs'

const url = process.env.NEXT_PUBLIC_SUPABASE_URL
const key = process.env.SUPABASE_SERVICE_ROLE_KEY
if (!url || !key) { console.error('Supabase の設定がありません'); process.exit(1) }

const rows = []
for (let from = 0; ; from += 1000) {
  const res = await fetch(`${url}/rest/v1/products?select=external_id,name,shop_name,price,product_type,review_count,affiliate_rate&source=eq.rakuten&is_active=eq.true&order=id`, {
    headers: { apikey: key, Authorization: `Bearer ${key}`, Range: `${from}-${from + 999}` },
  })
  if (!res.ok) { console.error('読み取りに失敗しました', res.status); process.exit(1) }
  const page = await res.json()
  rows.push(...page)
  if (page.length < 1000) break
}

const dist = (list) => {
  const m = {}
  for (const r of list) { const k = r.affiliate_rate ?? 'null'; m[k] = (m[k] || 0) + 1 }
  return Object.fromEntries(Object.entries(m).sort((a, b) => b[1] - a[1]))
}
const byType = {}
for (const r of rows) (byType[r.product_type ?? 'null'] ||= []).push(r)

const shops = {}
for (const r of rows) {
  const s = (shops[r.shop_name] ||= { shop: r.shop_name, items: 0, rates: new Set(), reviews: 0 })
  s.items++; s.rates.add(r.affiliate_rate); s.reviews += r.review_count || 0
}
const shopList = Object.values(shops).map(s => ({ ...s, rates: [...s.rates].sort((a, b) => a - b) })).sort((a, b) => b.items - a.items)

const report = {
  total: rows.length,
  overall: dist(rows),
  byType: Object.fromEntries(Object.entries(byType).map(([t, l]) => [t, { count: l.length, rates: dist(l) }])),
  topShops: shopList.slice(0, 40),
  highRateShops: shopList.filter(s => s.rates.some(r => r >= 5)).slice(0, 40),
}
console.log(JSON.stringify({ total: report.total, overall: report.overall, byType: report.byType }, null, 1))
console.log('ショップ（商品数の多い順）')
for (const s of report.topShops) console.log(`${s.items}\t${s.rates.join('/')}%\t${s.reviews}\t${s.shop}`)
mkdirSync('analytics-out', { recursive: true })
writeFileSync('analytics-out/rakuten-rate.json', JSON.stringify(report, null, 1))
