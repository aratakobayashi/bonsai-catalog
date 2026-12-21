import { jsonLd } from '@/lib/json-ld'
import Link from 'next/link'
import { AmazonSearchLink } from '@/components/catalog/AmazonSearchLink'
import { CategoryPriceGuide, priceStats, type CompareRow } from '@/components/catalog/CategoryPriceGuide'
import { BAND_MIN_ITEMS, PRICE_BANDS, bandProducts } from '@/lib/price-bands'
import { giftPages } from '@/lib/species-gift'
import {
  categoryFilters,
  filterProducts,
  nonEmptyCategorySlugs,
  optionCounts,
  paginateMore,
  parseFilters,
  type CatalogProduct,
} from '@/lib/catalog'
import { SHOP_CATEGORIES, type ShopCategory } from '@/lib/shop-categories'
import { SITE_URL } from '@/lib/site'
import { formatPrice } from '@/lib/utils'
import { BreadcrumbStructuredData } from '@/components/seo/StructuredData'
import { CatalogBrowser, buildCatalogTabs } from '@/components/catalog/CatalogBrowser'
import { CatalogEmptyState } from '@/components/catalog/CatalogFilters'
import { ChipLink } from '@/components/ui/design'
import { selectionsForCategory } from '@/lib/selections'
import { groupOf } from '@/lib/care-calendar'
import { MEISHO_ENTRIES } from '@/lib/zukan'
import { conditionLabels, speciesTraitOf } from '@/lib/catalog-menus'
import { getCareGuide } from '@/lib/care-guides'
import { MiniBonsaiGuide } from '@/components/catalog/MiniBonsaiGuide'
import { FurusatoPicks } from '@/components/furusato/FurusatoPicks'
import { SPECIES_GUIDES } from '@/lib/species-guides'
import { isInSeasonNow, jstMonth, peakLabel, peakMonths } from '@/lib/seasons'
import { ENJOY_OPTIONS, LEVEL_OPTIONS, PLACE_OPTIONS, type SpeciesTrait } from '@/lib/species-traits'


export const TREE_GROUP_BY_SLUG: Record<string, string> = {
  goyomatsu: '松柏類', kuromatsu: '松柏類', akamatsu: '松柏類', shimpaku: '松柏類',
  momiji: '雑木類', keyaki: '雑木類', sansho: '雑木類',
  sakura: '花もの', ume: '花もの', satsuki: '花もの',
  nanten: '実もの', himeringo: '実もの', mimono: '実もの',
}

// 同じ分類（松柏類・雑木類・花もの・実もの）の樹種の価格を、中央値の安い順に並べる（価格の欄の比較表）
function compareRows(all: CatalogProduct[], slug: string): CompareRow[] {
  const group = TREE_GROUP_BY_SLUG[slug]
  if (!group) return []
  return Object.entries(TREE_GROUP_BY_SLUG)
    .filter(([s, g]) => g === group && s !== 'mimono')
    .flatMap(([s]) => {
      const stats = priceStats(filterProducts(all, categoryFilters(s)))
      const name = SHOP_CATEGORIES.find(c => c.slug === s)?.name
      return stats && name ? [{ slug: s, name, count: stats.count, median: stats.median, low: stats.low, high: stats.high }] : []
    })
    .sort((a, b) => a.median - b.median)
}

// 樹種の性質の表（育てやすさ・置き場所・見頃・水やり）と、12か月の見頃の帯（見頃は seasons.ts の月単位の目安）
function SpeciesTraits({ slug, trait, group }: { slug: string; trait: SpeciesTrait; group: string | null }) {
  const label = (options: readonly { value: string; label: string }[], value: string) => options.find(o => o.value === value)?.label
  const enjoy = trait.enjoy.map(v => label(ENJOY_OPTIONS, v)).filter(Boolean).join('・')
  const peak = peakLabel(slug)
  // 水やりは分類ごとの育て方の目安（商品ページと同じ文章）から
  const water = group ? getCareGuide('tree', group)?.items.find(i => i.label === '水やり')?.text : undefined
  const facts = [
    { k: '育てやすさ', v: label(LEVEL_OPTIONS, trait.level) },
    { k: '置き場所', v: label(PLACE_OPTIONS, trait.place) },
    { k: '見頃', v: peak ?? (enjoy || undefined) },
    { k: '水やり', v: water },
  ].filter((f): f is { k: string; v: string } => Boolean(f.v))
  const months = peakMonths(slug)
  const nowMonth = jstMonth()
  const inSeason = isInSeasonNow(slug)

  return (
    <div className="text-[12.5px]">
      <dl className="flex flex-col gap-[7px]">
        {facts.map(f => (
          <div key={f.k} className="flex gap-3">
            <dt className="w-[72px] shrink-0 text-ink-muted">{f.k}</dt>
            <dd className="leading-relaxed text-ink">
              {f.v}
              {f.k === '見頃' && inSeason && <span className="ml-2 text-[11px] text-gold-dark">今が見頃</span>}
              {f.k === '置き場所' && <Link href="/shitsunai" className="ml-2 text-[11px] text-ink-muted underline decoration-line underline-offset-2 hover:text-ink">室内に置ける？</Link>}
            </dd>
          </div>
        ))}
      </dl>
      {months.length > 0 && (
        <div className="mt-3">
          <div className="grid h-2.5 grid-cols-12 items-end gap-[3px]" role="img" aria-label={`見頃の目安：${[...months].sort((a, b) => a - b).join('・')}月`}>
            {Array.from({ length: 12 }, (_, i) => i + 1).map(m => (
              <div key={m} className={`${m === nowMonth ? 'h-2.5' : 'h-1'} ${months.includes(m) ? 'bg-gold' : 'bg-line'}`} />
            ))}
          </div>
          <div className="mt-1 flex justify-between text-[10px] text-ink-muted" aria-hidden="true">
            <span>1月</span><span>6月</span><span>12月</span>
          </div>
        </div>
      )}
      <p className="mt-2 text-[10.5px] text-ink-muted">樹種の一般的な目安です</p>
    </div>
  )
}

// 樹種・種類のページ（/products/category/〇〇）の中身。ビルド時は条件なしで、条件付きのURLではブラウザで同じ部品を描く（CategoryClient）
// カテゴリの条件（樹種・種類）は固定し、並び順・ページ・予算などは URL の条件を使う
export function CategoryView({ all, category, params }: { all: CatalogProduct[]; category: ShopCategory; params: Record<string, string | string[] | undefined> }) {
  const basePath = `/products/category/${category.slug}`
  const filters = categoryFilters(category.slug, parseFilters(params))
  const products = filterProducts(all, filters)
  const { items, page, totalPages, total } = paginateMore(products, filters.page)
  const prices = products.map(p => p.price).sort((a, b) => a - b)
  const median = prices.length ? prices[Math.floor(prices.length / 2)] : null
  const pageUrl = `${SITE_URL}${basePath}`
  // 商品が1件以上あるカテゴリだけ
  const nonEmpty = nonEmptyCategorySlugs(all)
  const related = SHOP_CATEGORIES.filter(other => other.slug !== category.slug && nonEmpty.has(other.slug))
  const group = TREE_GROUP_BY_SLUG[category.slug] ?? (category.group === 'part' ? '鉢・土・道具' : null)
  const title = category.group === 'part' || category.slug === 'kokedama' || category.slug.endsWith('mono') || category.slug === 'mini' ? category.name : `${category.name}の盆栽`
  const features = selectionsForCategory(category.slug)
  // 育て方の道具（今月の手入れ・名前の意味・ノート）。樹種のカテゴリだけ
  const careGroup = category.group === 'part' ? null : groupOf(category.slug)
  const month = jstMonth()
  const zukanEntries = careGroup ? MEISHO_ENTRIES.filter(entry => entry.species.some(sp => sp.category === category.slug)).slice(0, 2) : []

  const itemListJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: `${category.name}の商品一覧`,
    itemListElement: products.slice(0, 20).map((product, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      url: `${SITE_URL}/products/${product.id}`,
      name: product.name,
    })),
  }

  const trait = category.group === 'tree' ? speciesTraitOf(category.slug) : null
  const guides = SPECIES_GUIDES[category.slug] ?? []
  const intro = (
    <div className={trait ? 'grid gap-5 lg:grid-cols-[minmax(0,1fr)_260px] lg:items-end lg:gap-8' : ''}>
      <div className="min-w-0">
        {group && <div className="text-[10.5px] tracking-[0.08em] text-ink-muted lg:text-[11.5px]">{group}</div>}
        <h1 className="mt-0.5 font-mincho text-[25px] font-bold leading-snug tracking-[0.06em] text-ink lg:mt-1 lg:text-[34px]">
          {category.name}
          {title !== category.name && <span className="ml-1 text-base tracking-[0.04em] lg:text-lg">{title.slice(category.name.length)}</span>}
        </h1>
        <p className="mt-1.5 max-w-[440px] text-[12.5px] leading-[1.85] text-ink-soft lg:mt-2 lg:text-[13.5px] lg:leading-[1.9]">{category.intro}</p>
        {prices.length > 0 && (
          <p className="mt-2 text-[11.5px] text-ink-muted">
            価格は {formatPrice(prices[0])}〜{formatPrice(prices[prices.length - 1])}
            {median !== null && `（中央値 ${formatPrice(median)}）`}
          </p>
        )}
        {guides.length > 0 ? (
          <>
            {/* 樹種の中心の記事へ直接（検索結果のURLは検索エンジンに読ませていないため） */}
            <Link href={`/guides/${guides[0].slug}`} className="mt-2.5 inline-block border-b border-ink pb-0.5 text-[12.5px] text-ink hover:text-ink">
              {guides[0].label}を読む
            </Link>
            {guides.length > 1 && (
              <p className="mt-1.5 flex flex-wrap gap-x-3 gap-y-1 text-[11.5px] text-ink-soft">
                {guides.slice(1).map(g => (
                  <Link key={g.slug} href={`/guides/${g.slug}`} className="underline decoration-line underline-offset-4 hover:text-ink">{g.label}</Link>
                ))}
              </p>
            )}
          </>
        ) : (
          <Link href={`/guides?search=${encodeURIComponent(category.name)}`} className="mt-2.5 inline-block border-b border-ink pb-0.5 text-[12.5px] text-ink hover:text-ink">
            {category.group === 'part' ? `${category.name}の選び方を読む` : `${category.name}の育て方を読む`}
          </Link>
        )}
        {careGroup && (
          <div className="mt-3 flex flex-wrap items-baseline gap-x-3 gap-y-1.5 text-xs">
            <span className="text-[11px] text-ink-muted">育てる</span>
            <Link href={`/teire/${month}#group-${careGroup}`} className="text-ink underline decoration-line underline-offset-4 hover:decoration-ink">{month}月の手入れ</Link>
            {zukanEntries.map(entry => (
              <Link key={entry.slug} href={`/zukan/${entry.slug}`} className="text-ink underline decoration-line underline-offset-4 hover:decoration-ink">「{entry.name}」とは</Link>
            ))}
            <Link href={`/note?add=${category.slug}`} className="text-ink underline decoration-line underline-offset-4 hover:decoration-ink">盆栽ノートに登録</Link>
          </div>
        )}
        {features.length > 0 && (
          <div className="mt-3 flex flex-wrap items-baseline gap-x-3 gap-y-1.5 text-xs">
            <span className="text-[11px] text-ink-muted">特集</span>
            {features.map(f => (
              <Link key={f.slug} href={`/selection/${f.slug}`} className="text-ink underline decoration-line underline-offset-4 hover:decoration-ink">{f.shortTitle}</Link>
            ))}
          </div>
        )}
      </div>
      {trait && <SpeciesTraits slug={category.slug} trait={trait} group={TREE_GROUP_BY_SLUG[category.slug] ?? null} />}
    </div>
  )
  const speciesTabs = buildCatalogTabs(all, filters, category.slug)

  // 樹種のカテゴリは「〇〇 盆栽」、鉢・土・道具などはカテゴリ名のまま Amazon を検索する
  const amazonKeyword = /盆栽|鉢|土|道具|肥料|針金|苔玉/.test(category.name) ? category.name : `${category.name} 盆栽`
  return (
    <>
      <BreadcrumbStructuredData
        breadcrumbs={[
          { name: 'ホーム', url: SITE_URL, position: 1 },
          { name: '盆栽・鉢・道具を探す', url: `${SITE_URL}/products`, position: 2 },
          { name: category.name, url: pageUrl, position: 3 },
        ]}
      />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(itemListJsonLd) }} />
      <CatalogBrowser
        filters={filters}
        items={items}
        total={total}
        page={page}
        totalPages={totalPages}
        basePath={basePath}
        speciesTabs={speciesTabs}
        counts={optionCounts(all)}
        fixedCategory
        intro={intro}
        activeCount={conditionLabels(filters, true).length}
        emptyState={total === 0 ? <CatalogEmptyState products={all} filters={filters} basePath={basePath} category={{ slug: category.slug, name: category.name }} /> : null}
        footer={(
          <section>
            <AmazonSearchLink keyword={amazonKeyword} label={`Amazonでも「${amazonKeyword}」を探す`} place="category_amazon" className="mb-8" />
            {category.slug === 'mini' && <MiniBonsaiGuide all={all} />}
            <FurusatoPicks pickKey={category.slug} place="category" className="mb-10" />
            <CategoryPriceGuide
              products={filterProducts(all, categoryFilters(category.slug))}
              name={category.name}
              isTree={category.group === 'tree' && category.slug !== 'kokedama' && category.slug !== 'mini' && !category.slug.endsWith('mono')}
              peak={category.group === 'tree' ? peakLabel(category.slug) : null}
              basePath={basePath}
              bands={PRICE_BANDS.filter(b => bandProducts(all, category.slug, b).length >= BAND_MIN_ITEMS && category.group === 'tree')}
              compare={compareRows(all, category.slug)}
              compareLabel={TREE_GROUP_BY_SLUG[category.slug] ?? null}
              giftPage={giftPages(all).includes(category.slug)}
            />
            {related.length > 0 && <div className="mt-10">
            <h2 className="font-mincho text-lg font-bold tracking-[0.06em] text-ink">ほかのカテゴリ</h2>
            <div className="mt-3 flex flex-wrap gap-2">
              {related.map(other => (
                <ChipLink key={other.slug} href={`/products/category/${other.slug}`}>{other.name}</ChipLink>
              ))}
            </div>
            </div>}
          </section>
        )}
      />
    </>
  )
}
