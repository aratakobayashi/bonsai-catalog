import Link from 'next/link'
import type { CatalogProduct } from '@/lib/catalog-model'
import { CatalogProductCard } from '@/components/catalog/CatalogProductCard'
import { hasCuratedImage } from '@/components/home/curated'
import { byBuyLikely } from '@/components/gardens/GardenShopBridge'

// 記事の前半（本文の途中）に出す、記事の樹種・特集の商品の帯。最後の「次にやること」まで読まない人にも、商品を見てもらうため
// 盆栽園のページでよく押されている案内と同じく、スマホでも2列×2段で4つを見せる（横にスクロールする形は、3つ目以降が見られにくいため）
// 並びは、写真のきれいな商品の中で、レビューがある・評価が高い・送料込みのものを先に（買われやすい順）
export function ArticleProductStrip({ products, heading, more, place = 'article_inline' }: { products: CatalogProduct[]; heading: string; more?: { href: string; label: string }; place?: string }) {
  if (products.length < 3) return null
  const shown = [...products].sort((a, b) => Number(hasCuratedImage(b)) - Number(hasCuratedImage(a)) || byBuyLikely(a, b)).slice(0, 4)
  return (
    <aside aria-label={heading} className="my-10 border-y border-line bg-white px-4 py-5 lg:my-12 lg:px-6 lg:py-6">
      <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <p className="font-mincho text-[16px] font-bold tracking-[0.04em] text-ink lg:text-[17px]">{heading}</p>
        <p className="text-[11px] text-ink-muted"><span className="mr-1.5 text-ink-soft">PR</span>楽天市場・価格は取得時点の情報です</p>
      </div>
      <div data-list={place} className="mt-4 grid grid-cols-2 gap-x-3.5 gap-y-6 lg:grid-cols-4 lg:gap-5">
        {shown.map(product => (
          <CatalogProductCard key={product.id} product={product} buyPlace={place} sizes="(max-width: 1023px) 44vw, 160px" />
        ))}
      </div>
      {more && (
        <Link href={more.href} className="mt-4 inline-flex min-h-11 items-center border-b border-ink text-[13.5px] text-ink hover:text-gold-dark">
          {more.label} ›
        </Link>
      )}
    </aside>
  )
}
