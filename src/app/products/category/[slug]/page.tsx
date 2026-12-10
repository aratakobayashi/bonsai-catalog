import type { Metadata } from 'next'
import { Suspense } from 'react'
import { notFound } from 'next/navigation'
import { SHOP_NAMES, SHOP_NAMES_AND } from '@/lib/affiliate'
import { getCatalogProducts } from '@/lib/catalog-data'
import { categoryFilters, filterProducts } from '@/lib/catalog'
import { priceStats } from '@/components/catalog/CategoryPriceGuide'
import { SHOP_CATEGORIES, getShopCategory } from '@/lib/shop-categories'
import { CategoryView } from './CategoryView'
import { CategoryClient } from './CategoryClient'

interface CategoryPageProps {
  params: { slug: string }
}

// すべてのカテゴリのページをビルド時に作り置きする
export const dynamicParams = false

export function generateStaticParams() {
  return SHOP_CATEGORIES.map(category => ({ slug: category.slug }))
}

// 価格を「2.2万円」「4,980円」のように短く書く（タイトル用）
function shortYen(n: number): string {
  if (n >= 10000) return `${(Math.round(n / 1000) / 10).toString().replace(/\.0$/, '')}万円`
  return `${n.toLocaleString('ja-JP')}円`
}

// 作った日の年月（日本時間）。タイトルと説明文に入れて、いつの数字かを示す
function buildMonth(): { ym: string; label: string } {
  const d = new Date(Date.now() + 9 * 3600e3)
  return { ym: `${d.getUTCFullYear()}年${d.getUTCMonth() + 1}月`, label: `【${d.getUTCFullYear()}年${d.getUTCMonth() + 1}月現在】` }
}

// タイトルと説明文に、掲載件数・価格の中央値・よくある価格帯・作った年月を入れる（検索結果とAIの回答で数字が見えるように）
export async function generateMetadata({ params }: CategoryPageProps): Promise<Metadata> {
  const category = getShopCategory(params.slug)
  if (!category) return {}
  const isTree = category.group === 'tree'
  const subject = isTree && !/盆栽|苔玉|もの$/.test(category.name) ? `${category.name}の盆栽` : category.name
  const all = await getCatalogProducts().catch(() => [])
  const stats = priceStats(filterProducts(all, categoryFilters(category.slug)))
  const { ym, label } = buildMonth()
  const fallbackTitle = isTree && !/盆栽|苔玉|もの$/.test(category.name)
    ? `${category.name}の盆栽の値段・相場と通販｜価格帯・大きさ別に比較 - 盆栽コレクション`
    : `${category.name}の通販・価格比較｜${SHOP_NAMES}の人気商品 - 盆栽コレクション`
  const title = stats
    ? isTree
      ? `${subject}の値段・相場と通販${stats.count.toLocaleString('ja-JP')}件｜中央値${shortYen(stats.median)}【${ym}】 - 盆栽コレクション`
      : `${subject}の通販${stats.count.toLocaleString('ja-JP')}件｜価格の相場は中央値${shortYen(stats.median)}【${ym}】 - 盆栽コレクション`
    : fallbackTitle
  const description = stats
    ? `${label}${subject}を${SHOP_NAMES}の${stats.count.toLocaleString('ja-JP')}件から比較。中央値は${stats.median.toLocaleString('ja-JP')}円、よくある価格帯は${stats.low.toLocaleString('ja-JP')}〜${stats.high.toLocaleString('ja-JP')}円、送料込みは約${stats.freeShippingShare}%です。${category.intro}`.slice(0, 160)
    : `${category.name}を${SHOP_NAMES_AND}の商品から比較。価格帯・送料込・レビュー件数で選べます。${category.intro}`.slice(0, 160)
  return { title, description, alternates: { canonical: `/products/category/${category.slug}` } }
}

// 条件なしの一覧を作り置きし、条件付きのURL（?sort=price_asc など）はブラウザで描き直す
export default async function CategoryPage({ params }: CategoryPageProps) {
  const category = getShopCategory(params.slug)
  if (!category) notFound()
  const all = await getCatalogProducts()
  const view = <CategoryView all={all} category={category} params={{}} />
  return (
    <Suspense fallback={view}>
      <CategoryClient slug={category.slug}>{view}</CategoryClient>
    </Suspense>
  )
}
