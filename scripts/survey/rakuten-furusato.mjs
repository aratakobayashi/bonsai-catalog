// 楽天ふるさと納税の「盆栽」の返礼品が、楽天の商品検索APIでどれくらい取れるかを調べる（手動で実行。キーはログに出さない）
// 出力：analytics-out/rakuten-furusato.json（返礼品の一覧と、自治体ごとの件数）
import { mkdirSync, writeFileSync } from 'fs'

const URL_ = 'https://openapi.rakuten.co.jp/ichibams/api/IchibaItem/Search/20260701'
const SITE = 'https://www.bonsai-collection.com'
const { RAKUTEN_APP_ID: applicationId, RAKUTEN_ACCESS_KEY: accessKey, RAKUTEN_AFFILIATE_ID: affiliateId } = process.env
if (!applicationId || !accessKey) { console.log('楽天のキーが未登録です'); process.exit(1) }
const secrets = [applicationId, accessKey, affiliateId].filter(Boolean)
const redact = s => secrets.reduce((t, k) => t.split(k).join('***'), String(s))
const sleep = ms => new Promise(r => setTimeout(r, ms))

// 楽天ふるさと納税の店（自治体）の店舗コードは「f」＋全国地方公共団体コード6桁で始まる（例：f372013-takamatsu）
const isFurusato = code => /^f\d{6}/.test(code)

const KEYWORDS = ['ふるさと納税 盆栽', '返礼品 盆栽', 'ふるさと納税 苔玉', 'ふるさと納税 盆栽鉢']
const found = new Map()
const log = []
for (const keyword of KEYWORDS) {
  for (let page = 1; page <= 10; page++) {
    const q = new URLSearchParams({ applicationId, accessKey, format: 'json', formatVersion: '2', keyword, hits: '30', page: String(page), availability: '1', NGKeyword: '造花 フェイク 人工' })
    if (affiliateId) q.set('affiliateId', affiliateId)
    const res = await fetch(`${URL_}?${q}`, { headers: { Referer: `${SITE}/`, Origin: SITE } })
    const body = await res.json().catch(() => ({}))
    if (!res.ok || body.errors || body.error) { log.push(`${keyword} p${page}: ${redact(res.status + ' ' + JSON.stringify(body).slice(0, 160))}`); break }
    const items = body.Items || []
    let furusato = 0
    for (const it of items) {
      const shop = it.itemCode.split(':')[0]
      if (!isFurusato(shop)) continue
      furusato++
      found.set(it.itemCode, {
        code: it.itemCode, shop, shopName: it.shopName, name: it.itemName, price: it.itemPrice,
        reviewCount: it.reviewCount ?? 0, affiliateRate: it.affiliateRate ?? null,
        url: it.itemUrl, image: it.mediumImageUrls?.[0] ?? null, keyword,
      })
    }
    log.push(`${keyword} p${page}: ${items.length}件中 返礼品${furusato}件（全体${body.count ?? '?'}件）`)
    if (items.length < 30 || page >= (body.pageCount ?? 1)) break
    await sleep(1100)
  }
  await sleep(1100)
}
const items = [...found.values()]
const byShop = {}
for (const it of items) { byShop[it.shopName] = (byShop[it.shopName] || 0) + 1 }
const prices = items.map(i => i.price).sort((a, b) => a - b)
const median = prices.length ? prices[prices.length >> 1] : null
mkdirSync('analytics-out', { recursive: true })
writeFileSync('analytics-out/rakuten-furusato.json', JSON.stringify({ checkedAt: new Date().toISOString(), count: items.length, median, byShop, log, items }, null, 1))
console.log(log.join('\n'))
console.log(`返礼品 ${items.length}件／自治体 ${Object.keys(byShop).length}／寄付額の中央値 ${median}`)
console.log(Object.entries(byShop).sort((a, b) => b[1] - a[1]).slice(0, 30).map(([k, v]) => `${k}: ${v}`).join('\n'))
