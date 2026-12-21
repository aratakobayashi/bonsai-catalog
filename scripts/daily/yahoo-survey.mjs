// Yahoo!ショッピングの盆栽の商品が、商品検索API（v3）でどれくらい取れるか・バリューコマース経由のリンクになるかを確かめる
// 手動で実行する（.github/workflows/yahoo-survey.yml）。キー・IDはログに出さない
// 必要なもの：YAHOO_CLIENT_ID（Yahoo!デベロッパーネットワークの Client ID）、VC_YAHOO_PID（バリューコマースの Yahoo!ショッピングの pid。公開の値）
// 出力：analytics-out/yahoo-survey.json（ストアごとの件数、価格の中央値、アフィリエイトのリンクになっているか）
import { mkdirSync, writeFileSync } from 'fs'

const API = 'https://shopping.yahooapis.jp/ShoppingWebService/V3/itemSearch'
const VC_SID = '3793711'
const { YAHOO_CLIENT_ID: appid, VC_YAHOO_PID: pid } = process.env
if (!appid) { console.log('YAHOO_CLIENT_ID が未登録です'); process.exit(1) }
const redact = s => String(s).split(appid).join('***')
const sleep = ms => new Promise(r => setTimeout(r, ms))

// バリューコマースの「テキストリンク」の URL に &vc_url= を付けて URL エンコードしたもの（Yahoo!のアフィリエイトの説明のとおり）
const affiliateId = pid ? encodeURIComponent(`http://ck.jp.ap.valuecommerce.com/servlet/referral?sid=${VC_SID}&pid=${pid}&vc_url=`) : null

const QUERIES = ['盆栽', 'ミニ盆栽', '黒松 盆栽', '五葉松 盆栽', '真柏 盆栽', '桜 盆栽', '梅 盆栽', 'もみじ 盆栽', '苔玉', '盆栽鉢', '盆栽 鋏']
const found = new Map()
const log = []
for (const query of QUERIES) {
  for (let start = 1; start <= 451; start += 50) {
    const q = new URLSearchParams({ appid, query, results: '50', start: String(start), in_stock: 'true', image_size: '300', sort: '-review_count' })
    // affiliate_id はエンコード済みの値をそのまま渡す（URLSearchParams で二重にエンコードしない）
    const url = `${API}?${q}${affiliateId ? `&affiliate_type=vc&affiliate_id=${affiliateId}` : ''}`
    const res = await fetch(url)
    const body = await res.json().catch(() => ({}))
    if (!res.ok) { log.push(redact(`${query} ${start}: http ${res.status} ${JSON.stringify(body).slice(0, 160)}`)); break }
    const hits = body.hits || []
    for (const h of hits) {
      if (found.has(h.code)) continue
      found.set(h.code, { code: h.code, name: (h.name || '').slice(0, 90), price: h.price, store: h.seller?.name, storeId: h.seller?.sellerId, reviewCount: h.review?.count ?? 0, affiliateRate: h.affiliateRate ?? null, url: h.url, image: h.exImage?.url ?? h.image?.medium ?? null, query })
    }
    log.push(`${query} ${start}: ${hits.length}件（全体 ${body.totalResultsAvailable ?? '?'}件）`)
    if (hits.length < 50) break
    await sleep(1200) // 1秒に1回まで
  }
  await sleep(1200)
}
const items = [...found.values()]
const byStore = {}
for (const it of items) byStore[it.store] = (byStore[it.store] || 0) + 1
const prices = items.map(i => i.price).sort((a, b) => a - b)
const affiliated = items.filter(i => /valuecommerce\.com/.test(i.url || '')).length
mkdirSync('analytics-out', { recursive: true })
writeFileSync('analytics-out/yahoo-survey.json', JSON.stringify({ checkedAt: new Date().toISOString(), count: items.length, affiliated, median: prices[prices.length >> 1] ?? null, byStore, log, items }, null, 1))
console.log(log.join('\n'))
console.log(`商品 ${items.length}件／ストア ${Object.keys(byStore).length}／アフィリエイトのリンク ${affiliated}件／価格の中央値 ${prices[prices.length >> 1] ?? '-'}`)
console.log(Object.entries(byStore).sort((a, b) => b[1] - a[1]).slice(0, 25).map(([k, v]) => `${k}: ${v}`).join('\n'))
