import verification from '@/data/garden-verification.json'
import { HIDDEN_ARTICLE_SLUGS } from '@/lib/content-policy'
import { supabaseServer } from '@/lib/supabase-server'
import { getGardenList } from '@/lib/gardens-list'
import { prefectureAreaHref } from '@/lib/prefectures'
import { eventHref } from '@/lib/event-url'
import { getCatalogProducts } from '@/lib/catalog-data'
import { SHOP_CATEGORIES } from '@/lib/shop-categories'

// 掲載をやめた園・削除扱いの記事・年つきの盆栽展のURLの転送（Cloudflare Pages の _redirects の書式）。
// ビルドのあと scripts/build/finish-export.mjs が out/_redirects に足し、このファイルは消す
export const dynamic = 'force-static'

// 掲載をやめた園は、その都道府県のまとめページへ（その県に掲載中の園がなければ盆栽園一覧へ）
async function gardenTargets(ids: string[]): Promise<Map<string, string>> {
  const targets = new Map<string, string>()
  const published = new Set((await getGardenList()).map(g => g.prefecture).filter(Boolean))
  const { data, error } = await supabaseServer.from('gardens').select('id, prefecture').in('id', ids)
  if (error) throw new Error(`盆栽園の都道府県の取得エラー: ${error.message}`)
  for (const row of (data || []) as { id: string; prefecture: string | null }[]) {
    if (row.prefecture && published.has(row.prefecture)) targets.set(row.id, prefectureAreaHref(row.prefecture))
  }
  return targets
}

// 掲載から外れた商品（販売終了・楽天で削除など）のページは、その商品の分類の一覧へ転送する。
// 消えたページの古い写しが Cloudflare に残り、外れた商品のページが表示され続けることがあったため（2026-12 の点検）。
// 外れてから60日以内の商品だけ（転送の行数には上限があるため）。いま掲載中の商品は転送しない
const PRODUCT_REDIRECT_DAYS = 60
const PRODUCT_REDIRECT_MAX = 1500
async function productLines(): Promise<string[]> {
  const listed = new Set((await getCatalogProducts()).map(p => p.id))
  const categories = new Set(SHOP_CATEGORIES.map(c => c.slug))
  const since = new Date(Date.now() - PRODUCT_REDIRECT_DAYS * 24 * 60 * 60 * 1000).toISOString()
  const rows: { id: string; sync_category: string | null }[] = []
  for (let from = 0; from < 20000; from += 1000) {
    const { data, error } = await supabaseServer
      .from('products')
      .select('id, sync_category')
      .gte('last_synced_at', since)
      .order('last_synced_at', { ascending: false })
      .range(from, from + 999)
    if (error) throw new Error(`商品の一覧の取得エラー: ${error.message}`)
    rows.push(...((data || []) as { id: string; sync_category: string | null }[]))
    if (!data || data.length < 1000) break
  }
  return rows
    .filter(row => !listed.has(row.id))
    .slice(0, PRODUCT_REDIRECT_MAX)
    .map(row => `/products/${row.id} ${row.sync_category && categories.has(row.sync_category) ? `/products/category/${row.sync_category}` : '/products'} 301`)
}

export async function GET() {
  const hidden = verification.hiddenIds as string[]
  const targets = await gardenTargets(hidden)
  // 盆栽展：年つきの古いURL（/events/〇〇-2026）を、年を外したURLへ
  const { data: events, error } = await supabaseServer.from('events').select('slug').limit(5000)
  if (error) throw new Error(`イベントの一覧の取得エラー: ${error.message}`)
  const eventLines = ((events || []) as { slug: string | null }[])
    .map(row => row.slug)
    .filter((slug): slug is string => Boolean(slug) && eventHref(slug as string) !== `/events/${slug}`)
    .map(slug => `/events/${slug} ${eventHref(slug)} 301`)
  const lines = [
    ...eventLines,
    ...(await productLines()),
    ...hidden.map(id => `/gardens/${id} ${targets.get(id) ?? '/gardens'} 301`),
    ...Array.from(HIDDEN_ARTICLE_SLUGS).map(slug => `/guides/${slug} /guides 301`),
  ]
  return new Response(lines.join('\n') + '\n', { headers: { 'Content-Type': 'text/plain; charset=utf-8' } })
}
