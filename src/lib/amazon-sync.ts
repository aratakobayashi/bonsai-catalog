// Amazon の商品を products テーブルに同期する（Creators API。楽天の同期 src/lib/rakuten-sync.ts と同じ形）
// 楽天と同じカテゴリ（shop-categories）の検索語で探し、盆栽・鉢・道具に当てはまる商品だけを source='amazon' で保存する
// サイトに出すかどうかは src/lib/affiliate.ts の AMAZON_ENABLED で切り替える（同期だけでは公開されない）
// Creators API はレビュー件数・評価を返さないため、review_count / review_average は 0 のまま
import { AmazonNotEligibleError, searchAmazonItems, type AmazonItem, type AmazonSort } from '@/lib/amazon-creators'
import { keepAnyGenreItem } from '@/lib/rakuten-sync'
import { SHOP_CATEGORIES, type ShopCategory } from '@/lib/shop-categories'
import { getSupabaseAdmin } from '@/lib/supabase-admin'
import {
  detectBonsaiCategory,
  detectClaims,
  detectHeightCm,
  detectProductType,
  detectSizeCategory,
  detectTags,
} from '@/lib/product-classify'

// カテゴリごとに「おすすめ順」の1〜2ページ（20件）を取る。API の上限（1回10件・10ページまで）の範囲で、人気の商品に絞る
const REQUESTS_PER_CATEGORY: { sort: AmazonSort; page: number }[] = [
  { sort: 'Featured', page: 1 },
  { sort: 'Featured', page: 2 },
]
// 1秒1回程度に抑える（API の上限を超えないため）
const REQUEST_INTERVAL_MS = 1100
// Amazon の価格は変わりやすいため、楽天（10日）より短い3日で、見つからなくなった商品を非表示にする
const DEACTIVATE_AFTER_DAYS = 3
// 在庫がない・売っていない商品は保存しない
const UNAVAILABLE = new Set(['OUT_OF_STOCK', 'UNAVAILABLE'])

export interface AmazonSyncSummary {
  ok: boolean
  eligible: boolean
  processedCategories: string[]
  fetched: number
  upserted: number
  skipped: number
  deactivated: number
  failedRequests: number
  errors: string[]
}

const sleep = (ms: number) => new Promise(resolve => setTimeout(resolve, ms))

// 盆栽の木のカテゴリは、商品名に「盆栽」「苔玉」があり、大きな鉢植え・種・造花ではないものだけ（楽天のジャンル外検索と同じ条件）
export function keepAmazonItem(item: AmazonItem, category: ShopCategory): boolean {
  if (!item.title || !item.imageUrl || !item.price || item.price <= 0) return false
  if (item.availability && UNAVAILABLE.has(item.availability)) return false
  if (category.group === 'tree' && !keepAnyGenreItem(item.title)) return false
  if (category.keep && !category.keep.test(item.title)) return false
  if (category.drop?.test(item.title)) return false
  return true
}

export function toAmazonRow(item: AmazonItem, category: ShopCategory, now: string) {
  const text = `${item.title} ${item.features.join(' ')}`
  const productType = detectProductType(item.title, category)
  const heightCm = detectHeightCm(text)
  const claims = detectClaims(item.title)
  return {
    source: 'amazon',
    external_id: item.asin,
    name: item.title.slice(0, 255),
    description: item.features.join('\n').slice(0, 600),
    price: item.price,
    category: detectBonsaiCategory(item.title, productType),
    tags: detectTags(item.title),
    size_category: detectSizeCategory(item.title, heightCm),
    height_cm: heightCm,
    image_url: item.imageUrl,
    rakuten_url: null,
    amazon_url: item.url,
    shop_name: item.merchant ?? 'Amazon',
    product_type: productType,
    review_count: 0,
    review_average: 0,
    free_shipping: false,
    affiliate_rate: null,
    is_active: true,
    last_synced_at: now,
    sync_category: category.slug,
    indoor_suitable: claims.indoor,
    gift_suitable: claims.gift,
    beginner_friendly: claims.beginner,
    difficulty_level: null,
  }
}

// dryRun：データベースに書かず、件数と商品名だけを返す（初回の確かめ用）
export async function syncAmazonProducts(options: { dryRun?: boolean; only?: string[] } = {}): Promise<AmazonSyncSummary & { sample: string[] }> {
  const errors: string[] = []
  const sample: string[] = []
  const summary = { ok: false, eligible: true, processedCategories: [] as string[], fetched: 0, upserted: 0, skipped: 0, deactivated: 0, failedRequests: 0 }
  const supabase = options.dryRun ? null : getSupabaseAdmin()
  if (!options.dryRun && !supabase) return { ...summary, errors: ['SUPABASE_SERVICE_ROLE_KEY が設定されていません'], sample }

  const categories = SHOP_CATEGORIES.filter(c => !options.only || options.only.includes(c.slug))
  const seen = new Set<string>()
  let requestCount = 0

  for (const category of categories) {
    const rows: ReturnType<typeof toAmazonRow>[] = []
    for (const { sort, page } of REQUESTS_PER_CATEGORY) {
      if (requestCount > 0) await sleep(REQUEST_INTERVAL_MS)
      requestCount++
      try {
        const { items } = await searchAmazonItems({ keywords: category.keyword, sort, page })
        const now = new Date().toISOString()
        for (const item of items) {
          if (seen.has(item.asin)) continue
          if (!keepAmazonItem(item, category)) { summary.skipped++; continue }
          seen.add(item.asin)
          rows.push(toAmazonRow(item, category, now))
          if (sample.length < 40) sample.push(`[${category.slug}] ${item.title.slice(0, 60)}（${item.price?.toLocaleString()}円）`)
        }
        if (items.length < 10) break
      } catch (error) {
        if (error instanceof AmazonNotEligibleError) {
          return { ...summary, eligible: false, errors: [error.message], sample }
        }
        summary.failedRequests++
        errors.push(`${category.slug}/p${page}: ${error instanceof Error ? error.message : String(error)}`)
      }
    }
    summary.fetched += rows.length
    if (rows.length > 0 && supabase) {
      const { error } = await supabase.from('products').upsert(rows, { onConflict: 'source,external_id' })
      if (error) errors.push(`upsert(${category.slug}): ${error.message}`)
      else summary.upserted += rows.length
    }
    summary.processedCategories.push(category.slug)
  }

  // 全カテゴリを回り、取得に失敗しなかった回だけ、見つからなくなった Amazon の商品を非表示にする。
  // 2025年に手入力した古い Amazon の商品（同期したことがない＝last_synced_at が空、別サイトのタグ付き）も、ここで非表示になる
  if (supabase && !options.only && summary.failedRequests === 0 && summary.upserted > 0) {
    const threshold = new Date(Date.now() - DEACTIVATE_AFTER_DAYS * 24 * 60 * 60 * 1000).toISOString()
    const { data, error } = await supabase
      .from('products')
      .update({ is_active: false })
      .eq('source', 'amazon')
      .eq('is_active', true)
      .or(`last_synced_at.is.null,last_synced_at.lt.${threshold}`)
      .select('id')
    if (error) errors.push(`deactivate: ${error.message}`)
    summary.deactivated = data?.length ?? 0
  }

  return { ...summary, ok: errors.length === 0, errors: errors.slice(0, 10), sample }
}
