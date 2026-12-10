import { jsonLd } from '@/lib/json-ld'
import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { getCatalogProducts } from '@/lib/catalog-data'
import { getShopCategory } from '@/lib/shop-categories'
import { SIZE_OPTIONS } from '@/lib/catalog'
import { GIFT_NOTES, giftPages, giftProducts } from '@/lib/species-gift'
import { SITE_URL } from '@/lib/site'
import { formatPrice } from '@/lib/utils'
import { priceStats } from '@/components/catalog/CategoryPriceGuide'
import { CatalogProductCard } from '@/components/catalog/CatalogProductCard'
import { AmazonSearchLink } from '@/components/catalog/AmazonSearchLink'
import { PrDisclosure } from '@/components/ui/PrDisclosure'
import { Breadcrumbs, CONTAINER } from '@/components/ui/design'
import { BreadcrumbStructuredData } from '@/components/seo/StructuredData'

// 樹種×贈り物の一覧（例：/products/category/goyomatsu/gift）。贈り物向けの商品が十分ある樹種だけ作る（src/lib/species-gift.ts）
// 同じ階層の [band]（価格帯）より、この固定の gift が優先される

interface Props { params: { slug: string } }

export const dynamicParams = false
const LIMIT = 40

export async function generateStaticParams() {
  return giftPages(await getCatalogProducts()).map(slug => ({ slug }))
}

const subjectOf = (name: string) => (/盆栽|苔玉|もの$/.test(name) ? name : `${name}の盆栽`)
const todayJst = () => new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10)
const buildMonth = () => { const [y, m] = todayJst().split('-').map(Number); return `${y}年${m}月` }

async function load(slug: string) {
  const category = getShopCategory(slug)
  if (!category) return null
  const products = giftProducts(await getCatalogProducts(), slug)
  const stats = priceStats(products)
  if (!stats) return null
  const wrapShare = Math.round((products.filter(p => p.wrapping).length / products.length) * 100)
  return { category, products, stats, wrapShare, subject: subjectOf(category.name) }
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const d = await load(params.slug)
  if (!d) return {}
  const { subject, products, stats, wrapShare } = d
  return {
    title: `${subject}のギフト・贈り物${products.length}件｜相場は中央値${stats.median.toLocaleString('ja-JP')}円【${buildMonth()}】 - 盆栽コレクション`,
    description: `【${buildMonth()}現在】贈り物に向く${subject}を${products.length}件掲載。価格の中央値は${formatPrice(stats.median)}、よくある価格帯は${formatPrice(stats.low)}〜${formatPrice(stats.high)}、ラッピング・のし対応は約${wrapShare}%です。贈り物としての意味と向く場面、予算の目安もまとめています。`,
    alternates: { canonical: `/products/category/${d.category.slug}/gift` },
  }
}

export default async function SpeciesGiftPage({ params }: Props) {
  const d = await load(params.slug)
  if (!d) notFound()
  const { category, products, stats, wrapShare, subject } = d
  const note = GIFT_NOTES[category.slug]
  const sizes = SIZE_OPTIONS.map(o => ({ label: o.label, count: products.filter(p => p.sizeCategory === o.value).length })).filter(s => s.count > 0).sort((a, b) => b.count - a.count)
  const basePath = `/products/category/${category.slug}`
  const pageUrl = `${SITE_URL}${basePath}/gift`
  const shown = products.slice(0, LIMIT)
  const asOf = stats.asOf ? `${stats.asOf}時点` : '取得時点'
  const faq = [
    { q: `${subject}の贈り物の相場はいくらですか？`, a: `当サイトに掲載している贈り物向けの${subject}${products.length}件では、中央値が${formatPrice(stats.median)}、半分ほどが${formatPrice(stats.low)}〜${formatPrice(stats.high)}の間に入ります（${asOf}・楽天市場）。` },
    { q: `ラッピングやのしに対応した${subject}はありますか？`, a: `贈り物向けの${subject}のうち、商品名にラッピング・のし・メッセージカードの対応が書かれているものは約${wrapShare}%です。対応の内容は商品ページで確かめてください。` },
    ...(note ? [{ q: `${subject}は、どんな贈り物に向いていますか？`, a: `${note.meaning}よく選ばれる場面は、${note.scenes.join('、')}などです。` }] : []),
    ...(sizes[0] ? [{ q: `贈り物の${subject}は、どれくらいの大きさが多いですか？`, a: `掲載中の贈り物向けの${subject}では、${sizes[0].label}が${sizes[0].count}件でいちばん多くなっています。置き場所が分からない相手には、小さめのものが飾りやすく喜ばれます。` }] : []),
  ]

  return (
    <>
      <BreadcrumbStructuredData
        breadcrumbs={[
          { name: 'ホーム', url: SITE_URL, position: 1 },
          { name: '盆栽・鉢・道具を探す', url: `${SITE_URL}/products`, position: 2 },
          { name: category.name, url: `${SITE_URL}${basePath}`, position: 3 },
          { name: '贈り物', url: pageUrl, position: 4 },
        ]}
      />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd({ '@context': 'https://schema.org', '@type': 'ItemList', name: `贈り物に向く${subject}`, itemListElement: shown.slice(0, 20).map((p, i) => ({ '@type': 'ListItem', position: i + 1, url: `${SITE_URL}/products/${p.id}`, name: p.name })) }) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd({ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: faq.map(f => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })) }) }} />
      <div className={`${CONTAINER} pb-16 lg:pb-24`}>
        <Breadcrumbs items={[{ label: 'ホーム', href: '/' }, { label: '盆栽を探す', href: '/products' }, { label: category.name, href: basePath }, { label: '贈り物' }]} />
        <h1 className="mt-3 font-mincho text-[24px] font-bold leading-snug tracking-[0.06em] text-ink lg:text-[32px]">贈り物に向く{subject}</h1>
        {note && <p className="mt-3 max-w-[760px] text-[14px] leading-[2] text-ink-soft lg:text-[15px]">{note.meaning}</p>}

        <dl className="mt-5 grid max-w-[760px] grid-cols-2 border-l border-t border-line sm:grid-cols-4">
          {[
            { k: '掲載中', v: `${products.length.toLocaleString()}件` },
            { k: '中央値', v: formatPrice(stats.median) },
            { k: 'よくある価格帯', v: `${formatPrice(stats.low)}〜${formatPrice(stats.high)}` },
            { k: 'ラッピング・のし', v: `約${wrapShare}%` },
          ].map(item => (
            <div key={item.k} className="border-b border-r border-line px-3 py-3">
              <dt className="text-[11px] text-ink-muted">{item.k}</dt>
              <dd className="mt-0.5 text-[14px] font-bold text-ink">{item.v}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-2 text-[11px] text-ink-muted">楽天市場の掲載商品から計算した目安です（{asOf}）。価格は変わることがあります。</p>

        {note && (
          <div className="mt-5 flex max-w-[760px] flex-wrap items-baseline gap-2 text-[13px]">
            <span className="text-[11.5px] text-ink-muted">よく選ばれる場面</span>
            {note.scenes.map(s => <span key={s} className="border border-line bg-white px-2.5 py-1 text-ink">{s}</span>)}
          </div>
        )}

        <section aria-labelledby="gift-list" className="pt-8 lg:pt-12">
          <h2 id="gift-list" className="font-mincho text-[18px] font-bold tracking-[0.05em] text-ink lg:text-[21px]">贈り物向けの{subject}（{products.length}件）</h2>
          <PrDisclosure compact className="mt-2" />
          <div data-list="species_gift" className="mt-4 grid grid-cols-[repeat(2,minmax(0,1fr))] gap-x-3.5 gap-y-7 md:grid-cols-[repeat(3,minmax(0,1fr))] lg:grid-cols-[repeat(4,minmax(0,1fr))] lg:gap-6">
            {shown.map((product, i) => <CatalogProductCard key={product.id} product={product} priority={i < 2} />)}
          </div>
          {products.length > LIMIT && (
            <Link href={`${basePath}?use=gift`} className="mt-6 flex min-h-[52px] items-center justify-center border border-ink text-[14px] text-ink hover:border-gold-dark hover:text-gold-dark">
              残りの{(products.length - LIMIT).toLocaleString()}件も見る（並べ替え・絞り込み）
            </Link>
          )}
          <AmazonSearchLink keyword={`${category.name.split('・')[0]} 盆栽 ギフト`} label={`Amazonでも「${category.name.split('・')[0]} 盆栽 ギフト」を探す`} place="species_gift_amazon" className="mt-6" />
        </section>

        <section aria-labelledby="gift-faq" className="mt-12 border-t border-ink pt-6 lg:mt-16">
          <h2 id="gift-faq" className="font-mincho text-[18px] font-bold tracking-[0.05em] text-ink lg:text-[21px]">よくある質問</h2>
          <dl className="mt-3 border-t border-line">
            {faq.map(f => (
              <div key={f.q} className="border-b border-line py-3.5">
                <dt className="text-[14px] font-bold text-ink">{f.q}</dt>
                <dd className="mt-1 text-[13.5px] leading-[1.9] text-ink-soft">{f.a}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-[13.5px]">
            <Link href="/okurimono" className="border-b border-ink text-ink hover:text-gold-dark">相手・場面・予算から選ぶ（贈り物ナビ）</Link>
            <Link href={basePath} className="border-b border-ink text-ink hover:text-gold-dark">すべての{category.name}を見る</Link>
          </p>
        </section>
      </div>
    </>
  )
}
