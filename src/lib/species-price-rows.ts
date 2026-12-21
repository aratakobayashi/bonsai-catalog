import type { CatalogProduct } from '@/lib/catalog-model'
import { categoryFilters, filterProducts } from '@/lib/catalog'
import { SHOP_CATEGORIES } from '@/lib/shop-categories'
import { priceStats } from '@/components/catalog/CategoryPriceGuide'
import type { PriceRangeRow } from '@/components/nedan/PriceRangeChart'
import { TREE_GROUP_BY_SLUG } from '@/app/products/category/[slug]/CategoryView'

// 樹種のカテゴリだけ（ミニ盆栽・実もの盆栽は樹種ではなく、ほかの樹種と重なるため除く）
export const speciesCategories = () => SHOP_CATEGORIES.filter(c => c.group === 'tree' && c.slug !== 'mini' && c.slug !== 'mimono')

// 樹種ごとの価格帯（中央値の安い順）。値段のまとめ（/nedan）と商品一覧の相場データで使う
export function speciesPriceRows(all: CatalogProduct[]): PriceRangeRow[] {
  return speciesCategories()
    .flatMap((c): PriceRangeRow[] => {
      const stats = priceStats(filterProducts(all, categoryFilters(c.slug)))
      if (!stats) return []
      return [{
        slug: c.slug,
        name: c.name,
        group: TREE_GROUP_BY_SLUG[c.slug] ?? (c.slug === 'kokedama' ? '苔玉' : null),
        count: stats.count,
        median: stats.median,
        low: stats.low,
        high: stats.high,
        href: `/products/category/${c.slug}`,
      }]
    })
    .sort((a, b) => a.median - b.median)
}
