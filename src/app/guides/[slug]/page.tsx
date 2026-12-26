import { Fragment } from 'react'
import { ArticleStayLinks } from '@/components/article/ArticleStayLinks'
import { FurusatoPicks } from '@/components/furusato/FurusatoPicks'
import { byBuyLikely, seasonBridge } from '@/components/gardens/GardenShopBridge'
import { LOCAL_ARTICLES } from '@/lib/local-articles'
import { priceStats } from '@/components/catalog/CategoryPriceGuide'
import { formatPrice } from '@/lib/utils'
import { AmazonInline, AmazonPicks } from '@/components/catalog/AmazonPicks'
import { amazonPicksForArticle } from '@/lib/amazon-picks'
import { Metadata } from 'next'
import { cache } from 'react'
import { notFound, permanentRedirect } from 'next/navigation'
import Image from 'next/image'
import Link from 'next/link'
import { getArticleBySlug, getArticleLinkContext, getRelatedArticles } from '@/lib/database/articles'
import { supabaseServer } from '@/lib/supabase-server'
import { AMAZON_ENABLED } from '@/lib/affiliate'
import { ShareButtons } from '@/components/features/ShareButtons'
import { TableOfContents, MobileTableOfContents } from '@/components/features/TableOfContents'
import { ArticleSummary } from '@/components/article/ArticleSummary'
import { ArticleNextSteps, type NextStepLink } from '@/components/article/ArticleNextSteps'
import { ArticleProductStrip } from '@/components/article/ArticleProductStrip'
import { articleToolLinks, insertToolCard } from '@/lib/article-tools'
import { jstMonth } from '@/lib/seasons'
import { byCuratedThenReviews } from '@/components/home/curated'
import { RelatedArticleRows, type ArticleCardItem } from '@/components/article/RelatedArticleRows'
import { ArticleStructuredData, BreadcrumbStructuredData } from '@/components/seo/StructuredData'
import { generateArticleSEO } from '@/lib/seo-utils'
import { formatDate } from '@/lib/date-utils'
import { processMarkdown, extractTableOfContents } from '@/lib/markdown'
import { detectArticleSpecies, fallbackSelectionSlug, normalizeForMatch, stripLeadingTitleHeading } from '@/lib/article-content'
import { applyArticleOverride, canOptimizeImage, getArticleOverride, thumbnailPath } from '@/lib/article-overrides'
import { getSelection, pickSelectionProducts, selectionsForCategory } from '@/lib/selections'
import { ArticleBudgetPicks, budgetBands } from '@/components/article/ArticleBudgetPicks'
import { categoryFilters, filterProducts, type CatalogProduct } from '@/lib/catalog'
import { getCatalogProducts } from '@/lib/catalog-data'
import { getShopCategory } from '@/lib/shop-categories'
import { SITE_URL, absoluteUrl } from '@/lib/site'
import { PrDisclosure } from '@/components/ui/PrDisclosure'
import { CONTAINER, Breadcrumbs } from '@/components/ui/design'
import { isArticleHidden, isArticleIndexable, isArticleListable } from '@/lib/content-policy'
import type { Article, Product } from '@/types'

interface ArticlePageProps {
  params: {
    slug: string
  }
}

// 関連商品を取得（樹種のわからない記事の「次にやること」で使う）
async function getRelatedProducts(productIds?: string[], article?: Article): Promise<Product[]> {
  // 手動設定の商品IDがある場合は優先
  if (productIds && productIds.length > 0) {
    let query = supabaseServer.from('products').select('*').in('id', productIds)
    // Amazon の掲載を止めている間は楽天市場の商品だけ（src/lib/affiliate.ts）
    if (!AMAZON_ENABLED) query = query.eq('source', 'rakuten')
    const { data, error } = await query.limit(4)

    if (!error && data && data.length > 0) {
      return data
    }
  }

  // 記事のタイトル・本文から推薦
  if (article) {
    try {
      const { getRecommendedProducts } = await import('@/lib/product-recommendation')
      return await getRecommendedProducts(article.title, article.content, 4)
    } catch (error) {
      console.error('商品推薦エラー:', error)
    }
  }

  return []
}

// 樹種の商品（/products/category/<slug> と同じ条件）から4件。写真のきれいな上位12件の中で、買われやすい順（レビュー・評価・送料込み）
async function getSpeciesProducts(slug: string): Promise<CatalogProduct[]> {
  try {
    // 記事の中では、文字やバナーのない写真の商品を先に出す
    return filterProducts(await getCatalogProducts(), categoryFilters(slug)).sort(byCuratedThenReviews).slice(0, 12).sort(byBuyLikely).slice(0, 4)
  } catch (error) {
    console.error('樹種の商品取得エラー:', error)
    return []
  }
}

// DB の記事に、リポジトリの書き直し版（src/content/articles/<slug>.md）を重ねる。メタデータと本文で1回だけ読む
const loadArticle = cache(async (slug: string) => {
  const article = await getArticleBySlug(slug)
  return article ? applyArticleOverride(article) : null
})

// 一覧・本文の説明に使える要約か（Markdown の記号や見出しが残っているものは出さない）
function cleanLead(text?: string): string | null {
  const t = text?.replace(/\s+/g, ' ').trim()
  if (!t || t.length < 20 || t.length > 200 || /[#*|<>\[\]]/.test(t)) return null
  return t
}

// 記事カードの画像（作ったサムネイル → DB のアイキャッチ。SVG は使わない）
function cardImage(slug: string, dbImage?: string | null): string | undefined {
  return thumbnailPath(slug) ?? (dbImage && !/\.svg(\?|$)/i.test(dbImage) ? dbImage : undefined)
}

// 初回アクセス時に生成してキャッシュし、1日ごとに再生成（ISR）
// ビルド時に、すべての記事のページを作り置きする
// 贈り物向けの特集（記事の最後に「予算から選ぶ」を出す）
const GIFT_SELECTIONS = new Set(['bonsai-gift', 'celebration-bonsai', 'choju-bonsai', 'kaiten-bonsai', 'oseibo-bonsai', 'christmas-bonsai', 'new-year-bonsai'])


// ふるさと納税の返礼品を出す記事（記事の slug → 返礼品の種類）。検索からよく読まれていて、返礼品と相性のよい記事だけ
const ARTICLE_FURUSATO: Record<string, string> = {
  'article-25': 'kokedama',
  'bonsai-winter-care-failure-prevention': 'bonsai',
  'kanreki-gift-bonsai': 'bonsai',
  'opening-gift-bonsai': 'bonsai',
}

export const dynamicParams = false

export async function generateStaticParams() {
  const { data, error } = await supabaseServer.from('articles').select('slug').eq('status', 'published').limit(5000)
  if (error) throw new Error(`記事の一覧の取得エラー: ${error.message}`)
  const slugs = new Set([...((data || []) as { slug: string }[]).map(row => row.slug), ...Object.keys(LOCAL_ARTICLES)])
  // 削除扱いの記事は作らず、_redirects で記事一覧へ転送する（src/app/redirects.txt/route.ts）
  return Array.from(slugs).filter(slug => slug && !isArticleHidden(slug)).map(slug => ({ slug }))
}

export async function generateMetadata({ params }: ArticlePageProps): Promise<Metadata> {
  // 削除扱いの記事はページ側で /guides へリダイレクトする
  if (isArticleHidden(params.slug)) {
    return { title: '育て方 | 盆栽コレクション', robots: { index: false, follow: true } }
  }

  const article = await loadArticle(params.slug)

  if (!article) {
    return {
      title: '記事が見つかりません',
      description: 'お探しの記事は見つかりませんでした。'
    }
  }

  const seo = generateArticleSEO(article)

  return {
    title: seo.title,
    description: seo.description,
    keywords: seo.keywords,
    openGraph: {
      ...seo.openGraph,
      images: article.featuredImage ? [{ url: absoluteUrl(typeof article.featuredImage === 'string' ? article.featuredImage : article.featuredImage.url) }] : [],
      publishedTime: article.publishedAt,
      modifiedTime: article.updatedAt,
      authors: ['盆栽コレクション'],
    },
    twitter: {
      ...seo.twitter,
      images: article.featuredImage ? [absoluteUrl(typeof article.featuredImage === 'string' ? article.featuredImage : article.featuredImage.url)] : [],
    },
    alternates: {
      canonical: `https://www.bonsai-collection.com/guides/${params.slug}`,
    },
    ...(!isArticleIndexable(params.slug) && { robots: { index: false, follow: true } }),
  }
}


// 樹種が分かり、重ならないものを先に並べ、足りなければ残り（樹種が分からない飾り物などを含む）で埋める
function diversifySpecies(list: CatalogProduct[], n: number): CatalogProduct[] {
  const first: CatalogProduct[] = []
  const rest: CatalogProduct[] = []
  for (const p of list) (!p.speciesKey || first.some(x => x.speciesKey === p.speciesKey) ? rest : first).push(p)
  return [...first, ...rest].slice(0, n)
}

const TOP_ENTRY: Record<string, { href: string; label: string }> = {
  'article-25': { href: '/selection/indoor-bonsai', label: '室内で育てやすい盆栽を見る（特集・樹種ごとに比較）' },
  'indoor-bonsai-winter-care': { href: '/selection/indoor-bonsai', label: '室内で育てやすい盆栽を見る（特集・樹種ごとに比較）' },
  'indoor-bonsai-watering': { href: '/selection/indoor-bonsai', label: '室内で育てやすい盆栽を見る（特集・樹種ごとに比較）' },
  'bonsai-indoor-cultivation-success-guide': { href: '/selection/indoor-bonsai', label: '室内で育てやすい盆栽を見る（特集・樹種ごとに比較）' },
}

export default async function ArticlePage({ params }: ArticlePageProps) {
  // 盆栽と無関係な記事（削除扱い）は記事一覧へ恒久リダイレクト
  if (isArticleHidden(params.slug)) {
    permanentRedirect('/guides')
  }

  const article = await loadArticle(params.slug)

  if (!article) {
    notFound()
  }

  // 樹種（front matter の species。なければタイトルから判定）
  const detected = detectArticleSpecies(article.title)
  const speciesSlug = (article.speciesSlug && getShopCategory(article.speciesSlug) ? article.speciesSlug : null) ?? detected?.category ?? null
  const speciesLabel = speciesSlug ? getShopCategory(speciesSlug)?.name ?? detected?.label ?? null : null
  // 樹種ではなく用品のカテゴリ（土・道具・肥料など）のときは「〜の盆栽」と書かない
  const isSupply = speciesSlug ? getShopCategory(speciesSlug)?.group === 'part' : false
  const productsNoun = speciesLabel ? (isSupply ? speciesLabel : `${speciesLabel}の盆栽`) : null

  // 並行してデータを取得（樹種がわかる記事はその樹種の商品、わからない記事は記事に関連する商品）
  const [speciesProducts, relatedProductRows, relatedCandidates, linkContext] = await Promise.all([
    speciesSlug ? getSpeciesProducts(speciesSlug) : Promise.resolve([] as CatalogProduct[]),
    speciesSlug ? Promise.resolve([] as Product[]) : getRelatedProducts(article.relatedProducts, article),
    getRelatedArticles(article, 12),
    getArticleLinkContext().catch(() => undefined),
  ])

  // 本文（先頭の「記事タイトルと同じ見出し」は h1 と重複するので外す）
  // 記事へのリンクだけの段落は、サムネイルつきのカードにする
  const linked = new Map((linkContext?.articles ?? []).map(a => [a.slug, a]))
  const articleCard = (slug: string) => {
    const target = linked.get(slug)
    if (!target || slug === article.slug || !isArticleListable(slug)) return null
    return { title: getArticleOverride(slug)?.title ?? target.title, image: cardImage(slug, target.image) }
  }
  // 内容に合う「選ぶ・育てる」の道具（いちばん合うものは本文の途中にもカードで出す）
  const toolLinks = articleToolLinks({ slug: article.slug, title: article.title, speciesSlug, month: jstMonth() })
  const bodyHtml = insertToolCard(processMarkdown(stripLeadingTitleHeading(article.content, article.title), { links: linkContext, articleCard }), toolLinks[0])

  // 目次を生成（大見出しだけを並べる。大見出しがない記事はすべての見出し）
  const titleKey = normalizeForMatch(article.title)
  // （記事タイトルと同じ見出しと、本文中の「目次」見出しは目次に入れない）
  const allHeadings = extractTableOfContents(bodyHtml).filter(item => {
    const key = normalizeForMatch(item.text)
    return key !== titleKey && key !== '目次'
  })
  const h2Headings = allHeadings.filter(item => item.level === 2)
  const tableOfContents = h2Headings.length > 0 ? h2Headings : allHeadings

  // タイトルから樹種が分からない総合的な記事（室内向きの選び方など）で特集があるときは、特集の商品を出す（いろいろな樹種から）
  // 「椿の盆栽の育て方」「柿の盆栽」「椿の品種」のように、タイトルが樹の名前で始まる記事は樹種の記事として扱う
  const speciesTitle = /^(?!盆栽|室内|初心者|はじめて|ミニ|多肉|山野草)[^｜|]{1,14}?(の盆栽|の品種)/.test(article.title)
  const productSelection = !detected && !speciesTitle && !isSupply && article.selectionSlug ? getSelection(article.selectionSlug) ?? null : null
  const selectionProducts = productSelection
    ? diversifySpecies(pickSelectionProducts(productSelection, await getCatalogProducts().catch(() => [] as CatalogProduct[])).sort(byCuratedThenReviews), 6)
    : []
  // 記事ごとの関連商品は DB から直接読むため、同期で外れた（販売終了・掲載対象外の）商品が混ざることがある。
  // 商品ページがあるのは一覧の商品（getCatalogProducts）だけなので、そこにある商品だけを、一覧の最新のデータで出す
  const catalogById = new Map((await getCatalogProducts()).map(p => [p.id, p]))
  const relatedCatalog = relatedProductRows.map(r => catalogById.get(r.id)).filter((p): p is CatalogProduct => !!p)
  const products = selectionProducts.length >= 3 ? selectionProducts : speciesSlug ? speciesProducts : relatedCatalog.slice(0, 3)
  const hasRakuten = products.some(product => product.source === 'rakuten')
  // 贈り物の記事（特集が贈り物向けで、樹種の育て方の記事でないもの）は、最後に予算の帯ごとの商品を出す
  const giftSelection = !speciesTitle && !isSupply && article.selectionSlug && GIFT_SELECTIONS.has(article.selectionSlug) ? getSelection(article.selectionSlug) ?? null : null
  const budgetPicks = giftSelection
    ? budgetBands(pickSelectionProducts(giftSelection, await getCatalogProducts().catch(() => [] as CatalogProduct[])).sort(byCuratedThenReviews), new Set(products.slice(0, 4).map(p => p.id)))
    : []
  const productsHeading = selectionProducts.length >= 3 && productSelection ? `特集「${productSelection.shortTitle}」から` : productsNoun ? `${productsNoun}を見てみる` : undefined
  // 記事の冒頭の入り口を、樹種の一覧ではなく特集にする記事（樹種より話題が広い記事。例：室内で育てやすい盆栽）
  const topEntry = TOP_ENTRY[article.slug] ?? null
  // 樹種の一覧の件数と価格の目安（記事の冒頭の入り口に出す）
  const speciesStats = speciesSlug && !isSupply ? priceStats(filterProducts(await getCatalogProducts(), categoryFilters(speciesSlug))) : null
  const speciesSubject = speciesLabel ? (/盆栽|苔玉|もの$/.test(speciesLabel) ? speciesLabel : `${speciesLabel}の盆栽`) : ''
  const productsMore = selectionProducts.length >= 3 && productSelection ? { href: `/selection/${productSelection.slug}`, label: `「${productSelection.shortTitle}」の特集を見る` } : speciesSlug && speciesLabel ? { href: `/products/category/${speciesSlug}`, label: `${productsNoun}をすべて見る` } : undefined
  // 樹種・特集の商品がない記事（冬越し・盆栽展の見方など）は、いまの時期の盆栽（正月飾りなど）を本文の途中に出す
  const fallbackStrip = !(productsHeading && products.length >= 3) && !isSupply
    ? seasonBridge(await getCatalogProducts().catch(() => [] as CatalogProduct[]), { seasonTitle: label => `${label}の盆栽も通販で`, fallbackTitle: 'はじめてでも育てやすい盆栽', note: '' })
    : null
  const strip = productsHeading && products.length >= 3
    ? { products, heading: productsHeading, more: productsMore, place: 'article_inline' }
    : fallbackStrip && fallbackStrip.products.length >= 4 ? { products: fallbackStrip.products, heading: fallbackStrip.title, more: fallbackStrip.more, place: 'article_season_inline' } : null
  // 本文の前半に商品の帯を入れる位置：3つ目の大見出しの前（大見出しが2つなら2つ目の前）
  const h2Positions = [...bodyHtml.matchAll(/<h2[\s>]/g)].map(m => m.index ?? -1).filter(i => i >= 0)
  const stripAt = strip ? (h2Positions.length >= 3 ? h2Positions[2] : h2Positions.length === 2 ? h2Positions[1] : -1) : -1
  // 記事の途中（2つ目の大見出しの前）に、この記事で使う道具の小さな案内を入れる
  const amazonSet = amazonPicksForArticle(article.slug, Boolean(giftSelection), { category: article.category.slug, speciesLabel, isSupply })
  // 商品の帯と同じ位置になるときは、ほかの大見出しの前にずらす（4つ目→1つ目の順）。Amazon の成約を増やすため、道具の案内を落とさない
  const inlineCandidates = [h2Positions[1], h2Positions[3], h2Positions[0]].filter((at): at is number => typeof at === 'number' && at > 0 && at !== stripAt)
  const inlineAt = amazonSet && inlineCandidates.length > 0 ? inlineCandidates[0] : -1
  // 長い記事（大見出し6つ以上）は、後半（終わりから2つ目の大見出しの前）にも道具の案内をもう1つ入れる。前半と違う道具を出す（4つ目から）
  const lateAt = amazonSet && amazonSet.picks.length > 3 && h2Positions.length >= 6 ? h2Positions[h2Positions.length - 2] : -1
  const lateOk = lateAt > 0 && lateAt !== stripAt && lateAt !== inlineAt
  const cuts = [...(inlineAt > 0 ? [{ at: inlineAt, kind: 'amazon' as const }] : []), ...(lateOk ? [{ at: lateAt, kind: 'amazon2' as const }] : []), ...(stripAt > 0 ? [{ at: stripAt, kind: 'strip' as const }] : [])].sort((a, b) => a.at - b.at)
  const bodySegments = cuts.reduce<{ html: string; after?: 'amazon' | 'amazon2' | 'strip' }[]>((segs, cut, i) => {
    const start = i === 0 ? 0 : cuts[i - 1].at
    segs.push({ html: bodyHtml.slice(start, cut.at), after: cut.kind })
    return segs
  }, [])
  bodySegments.push({ html: bodyHtml.slice(cuts.length ? cuts[cuts.length - 1].at : 0) })

  // 同じ樹種の育て方の記事（育て方・手入れの記事を先に）
  const speciesGuides: ArticleCardItem[] = speciesSlug && linkContext
    ? linkContext.articles
        .filter(a => a.slug !== article.slug && isArticleListable(a.slug))
        .map(a => ({ slug: a.slug, title: getArticleOverride(a.slug)?.title ?? a.title, image: a.image }))
        .filter(a => detectArticleSpecies(a.title)?.category === speciesSlug)
        .sort((a, b) => Number(/育て方|手入れ|管理/.test(b.title)) - Number(/育て方|手入れ|管理/.test(a.title)))
        .slice(0, 4)
        .map(a => ({ href: `/guides/${a.slug}`, title: a.title, image: cardImage(a.slug, a.image) }))
    : []

  // 関連記事（「次にやること」に出した記事は除く）
  const guideHrefs = new Set(speciesGuides.map(guide => guide.href))
  const relatedArticles = relatedCandidates
    .filter(related => !guideHrefs.has(`/guides/${related.slug}`))
    .slice(0, 6)
    .map(related => applyArticleOverride(related))
    .map(related => ({
      href: `/guides/${related.slug}`,
      title: related.title,
      image: related.featuredImage?.url,
      readingTime: related.readingTime,
    }))

  // 特集（front matter の selection → 樹種向けの特集 → 話題から）
  const selection =
    (article.selectionSlug && getSelection(article.selectionSlug)) ||
    (speciesSlug && selectionsForCategory(speciesSlug)[0]) ||
    getSelection(fallbackSelectionSlug(article.title))
  const nextLinks: NextStepLink[] = [
    ...(selection ? [{ href: `/selection/${selection.slug}`, title: selection.shortTitle, note: selection.tagline }] : []),
    { href: '/shindan', title: 'かんたん盆栽診断', note: '置き場所・予算など4つの質問で、合いそうな盆栽を探す' },
  ]

  const crumbs = [
    { label: '育て方', href: '/guides' },
    { label: article.category.name, href: `/guides?category=${article.category.slug}` },
  ]
  const articleUrl = `${SITE_URL}/guides/${article.slug}`
  // 記事ページの上は文字なしの写真（書き直した記事）。なければこれまでの画像
  const featuredImageUrl = article.heroPhoto ?? article.featuredImage?.url ?? null
  const featuredImageAlt = article.featuredImage?.alt || article.title
  const lead = cleanLead(article.overridden ? article.excerpt : article.excerpt || article.seoDescription)
  const updated = article.updatedAt && formatDate(article.updatedAt) !== formatDate(article.publishedAt)

  // パンくずリスト構造化データ（画面のパンくずと同じ「ホーム › 育て方 › カテゴリ › 記事」）
  const breadcrumbs = [
    { name: 'ホーム', url: SITE_URL, position: 1 },
    { name: '育て方', url: `${SITE_URL}/guides`, position: 2 },
    { name: article.category.name, url: `${SITE_URL}/guides?category=${encodeURIComponent(article.category.slug)}`, position: 3 },
    { name: article.title, url: articleUrl, position: 4 },
  ]

  return (
    <>
      <ArticleStructuredData
        article={article}
        baseUrl="https://www.bonsai-collection.com"
      />
      <BreadcrumbStructuredData breadcrumbs={breadcrumbs} />

      <div className={`${CONTAINER} pb-16 pt-6 lg:pb-24 lg:pt-6`}>
        <Breadcrumbs items={[{ label: 'ホーム', href: '/' }, ...crumbs]} className="hidden lg:block" />
        <div className="lg:mt-10 lg:grid lg:grid-cols-[minmax(0,640px)_220px] lg:justify-center lg:gap-16 xl:gap-24">
          <article className="min-w-0">
            {/* 記事ヘッダー：カテゴリ・タイトル・一言の要約・更新日と読む時間 */}
            <header>
              <p className="text-[12px] tracking-[0.1em] text-gold-dark">
                <Link href={`/guides?category=${article.category.slug}`} className="hover:text-ink">{article.category.name}</Link>
              </p>
              <h1 className="mt-2.5 font-mincho text-[23px] font-bold leading-[1.5] tracking-[0.05em] text-ink lg:mt-3 lg:text-[32px] lg:leading-[1.45]">
                {article.title}
              </h1>
              {lead && <p className="mt-4 text-[15px] leading-[1.9] text-ink-soft lg:mt-5 lg:text-base">{lead}</p>}
              <p className="mt-4 flex flex-wrap gap-x-4 gap-y-1 text-[12px] text-ink-muted lg:mt-5">
                {updated ? (
                  <span>更新 <time dateTime={article.updatedAt}>{formatDate(article.updatedAt)}</time></span>
                ) : (
                  <span>公開 <time dateTime={article.publishedAt}>{formatDate(article.publishedAt)}</time></span>
                )}
                {article.readingTime ? <span>約{article.readingTime}分で読めます</span> : null}
              </p>
            </header>

            {/* アイキャッチ画像（SPは画面幅いっぱい） */}
            {featuredImageUrl && (
              <div className="relative -mx-4 mt-6 aspect-[16/9] overflow-hidden bg-paper-deep lg:mx-0 lg:mt-8">
                <Image
                  src={featuredImageUrl}
                  alt={featuredImageAlt}
                  fill
                  sizes="(max-width: 1023px) 100vw, 640px"
                  className="object-cover"
                  priority
                  unoptimized={!canOptimizeImage(featuredImageUrl)}
                />
              </div>
            )}
            {/* 写真の出典（CC BY などは撮影者名とライセンスを表示する） */}
            {article.heroPhoto && article.photoCredit && (
              <p className="mt-1.5 text-right text-[11px] text-ink-muted">
                写真：
                {article.photoCredit.source ? (
                  <a href={article.photoCredit.source} target="_blank" rel="noopener noreferrer" className="underline">
                    {article.photoCredit.creator || '出典'}
                  </a>
                ) : (
                  article.photoCredit.creator
                )}
                {article.photoCredit.license && ` / ${article.photoCredit.license}`}
              </p>
            )}

            <PrDisclosure compact className="mt-3" />

            <ArticleSummary items={article.summary} />

            {/* 樹種の記事：読み始めの位置にも、その樹種の一覧への短い入り口（掲載件数と価格の目安つき） */}
            {topEntry ? (
              <>
                <Link href={topEntry.href} className="mt-5 flex min-h-11 items-center gap-2 border-b border-line pb-2 text-[13px] text-ink hover:text-gold-dark">
                  <span className="text-[11px] text-ink-muted">PR</span>
                  <span className="min-w-0 flex-1">{topEntry.label}</span>
                  <span aria-hidden="true">›</span>
                </Link>
                {topEntry.href === '/selection/indoor-bonsai' && (
                  <Link href="/shitsunai" className="flex min-h-11 items-center gap-2 border-b border-line pb-2 text-[13px] text-ink hover:text-gold-dark">
                    <span className="min-w-0 flex-1">樹種ごとに見る：室内で育てられる盆栽の早見表</span>
                    <span aria-hidden="true">›</span>
                  </Link>
                )}
              </>
            ) : speciesSlug && speciesLabel && !isSupply && speciesStats && (
              <Link href={`/products/category/${speciesSlug}`} className="mt-5 flex min-h-11 items-center gap-2 border-b border-line pb-2 text-[13px] text-ink hover:text-gold-dark">
                <span className="text-[11px] text-ink-muted">PR</span>
                <span className="min-w-0 flex-1">{speciesSubject}を通販で見る（掲載{speciesStats.count}件・中央値{formatPrice(speciesStats.median)}）</span>
                <span aria-hidden="true">›</span>
              </Link>
            )}

            {/* SP：目次（開閉できる） */}
            {tableOfContents.length > 0 && (
              <div className="mt-8 lg:hidden">
                <MobileTableOfContents items={tableOfContents} />
              </div>
            )}

            {/* 記事本文 */}
            {/* 記事本文（前半のあとに、樹種・特集の商品の帯） */}
            <div id="article-body" className="mt-10 lg:mt-12">
              {bodySegments.map((seg, i) => (
                <Fragment key={i}>
                  <div className="article-body" dangerouslySetInnerHTML={{ __html: seg.html }} />
                  {seg.after === 'strip' && strip && <ArticleProductStrip products={strip.products} heading={strip.heading} more={strip.more} place={strip.place} />}
                  {seg.after === 'amazon' && <AmazonInline set={amazonSet} place="article_amazon_inline" />}
                  {seg.after === 'amazon2' && <AmazonInline set={amazonSet} place="article_amazon_inline_late" title="あわせて使う道具" offset={3} />}
                </Fragment>
              ))}
            </div>

            <ArticleStayLinks slug={article.slug} className="mt-12" />

            {/* ふるさと納税の返礼品（よく読まれている室内・冬越し・贈り物の記事だけ） */}
            {ARTICLE_FURUSATO[article.slug] && <FurusatoPicks pickKey={ARTICLE_FURUSATO[article.slug]} place="article" className="mt-12" />}

            {/* 贈り物の記事：予算から選ぶ */}
            {giftSelection && <ArticleBudgetPicks bands={budgetPicks} more={{ href: `/selection/${giftSelection.slug}`, label: `「${giftSelection.shortTitle}」の特集を見る` }} />}

            {/* 樹種の記事：その樹種の一覧（価格の目安・大きさ別の価格）へ */}
            {speciesSlug && speciesLabel && !isSupply && (
              <Link href={`/products/category/${speciesSlug}`} className="mt-12 flex min-h-[56px] items-center gap-3 border border-ink bg-white px-4 py-3 text-ink hover:border-gold-dark hover:text-gold-dark lg:mt-16">
                <span className="min-w-0 flex-1">
                  <span className="block font-mincho text-[15.5px] font-bold">{/盆栽|苔玉|もの$/.test(speciesLabel) ? speciesLabel : `${speciesLabel}の盆栽`}の値段・相場を見る</span>
                  <span className="block text-[12px] text-ink-muted">価格の目安・大きさ別の価格と、掲載中の商品</span>
                </span>
                <span aria-hidden="true">›</span>
              </Link>
            )}

            <AmazonPicks set={amazonSet} place="article_amazon" className="mt-12 lg:mt-16" />

            {/* 次にやること（商品・同じ樹種の記事・特集・診断） */}
            <ArticleNextSteps
              products={speciesSlug && selectionProducts.length < 3 ? products.slice(0, 3) : products}
              productsHeading={productsHeading}
              productsMore={productsMore}
              guides={speciesGuides}
              guidesHeading={speciesLabel && !isSupply ? `${speciesLabel}の育て方をもっと読む` : undefined}
              links={nextLinks}
              tools={toolLinks}
              hasRakuten={hasRakuten}
            />

            <RelatedArticleRows items={relatedArticles} />

            <ShareButtons url={articleUrl} title={article.title} className="mt-10 border-t border-line pt-3" />
          </article>

          {/* PC：サイドバーの目次（スクロールしても追従） */}
          <aside className="hidden lg:block">
            {tableOfContents.length > 0 && (
              <div className="sticky top-24 pt-1">
                <TableOfContents items={tableOfContents} />
              </div>
            )}
          </aside>
        </div>
      </div>
    </>
  )
}
