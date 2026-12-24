import Link from 'next/link'
import { AFFILIATE_LINK_REL, AMAZON_LINKS_ENABLED, amazonSearchUrl } from '@/lib/affiliate'
import { productTrackAttrs } from '@/lib/ga-params'
import { formatPrice } from '@/lib/utils'
import { ProductThumb } from '@/components/catalog/ProductThumb'
import { CatalogProductCard } from '@/components/catalog/CatalogProductCard'
import { CareIcon } from '@/components/catalog/CareIcon'
import { PrDisclosure } from '@/components/ui/PrDisclosure'
import { byCuratedThenReviews, hasCuratedImage } from '@/components/home/curated'
import type { CatalogProduct } from '@/lib/catalog-model'
import { promoSeason } from '@/lib/gift-seasons'
import { getSelection, pickSelectionProducts } from '@/lib/selections'

// 買われやすさの順：レビューがある・評価が高い・送料込みを先に（クリックのあとに買われやすい商品を出すため）
// 写真がきれいな商品だけを候補にしたうえで並べる
function buyScore(p: CatalogProduct): number {
  return (p.reviewCount > 0 ? 2 : 0) + (p.reviewCount >= 10 ? 1 : 0) + (p.reviewAverage >= 4.3 ? 1 : 0) + (p.freeShipping ? 1 : 0)
}
export const byBuyLikely = (a: CatalogProduct, b: CatalogProduct) => buyScore(b) - buyScore(a) || byCuratedThenReviews(a, b)

function distinctSpecies(pool: CatalogProduct[], n: number): CatalogProduct[] {
  const picked: CatalogProduct[] = []
  for (const p of pool) {
    if (p.speciesKey && picked.some(x => x.speciesKey === p.speciesKey)) continue
    picked.push(p)
    if (picked.length === n) break
  }
  // 樹種が足りないときは、同じ樹種でも埋める
  for (const p of pool) {
    if (picked.length >= n) break
    if (!picked.includes(p)) picked.push(p)
  }
  return picked
}

// 盆栽園のページから通販への案内：はじめてでも育てやすい盆栽を、樹種が重ならないように4つ
export function pickBridgeProducts(products: CatalogProduct[], n = 4): CatalogProduct[] {
  const pool = products
    .filter(p => p.source === 'rakuten' && p.productType === 'tree' && p.imageUrl && hasCuratedImage(p))
    .filter(p => p.level === 'easy' && p.price >= 3000 && p.price <= 12000)
    .sort(byBuyLikely)
  return distinctSpecies(pool, n)
}

// 贈り物の時期は、その時期の特集（正月飾りなど）から、樹種が重ならないように選ぶ
export function pickSeasonBridgeProducts(products: CatalogProduct[], n = 4): CatalogProduct[] {
  const pool = products.filter(p => p.source === 'rakuten' && p.productType === 'tree' && p.imageUrl && hasCuratedImage(p)).sort(byBuyLikely)
  return distinctSpecies(pool, n)
}

// 時期の盆栽（なければ、はじめてでも育てやすい盆栽）を n 件と、見出し・説明・特集へのリンク
export function seasonBridge(products: CatalogProduct[], opts: { n?: number; seasonTitle: (label: string) => string; fallbackTitle: string; note: string }) {
  const n = opts.n ?? 4
  const season = promoSeason()
  const selection = season?.selection ? getSelection(season.selection) : undefined
  const seasonal = selection ? pickSeasonBridgeProducts(pickSelectionProducts(selection, products), n) : []
  if (season && selection && seasonal.length >= Math.min(n, 4)) {
    return {
      products: seasonal,
      season,
      title: opts.seasonTitle(season.label),
      lead: `楽天市場の掲載商品から、${season.label}に向く盆栽を、レビューの多いもの・送料込みのものを中心に選びました。${opts.note}`,
      more: { href: `/selection/${selection.slug}`, label: `「${season.selectionLabel ?? selection.shortTitle}」の特集を見る` },
    }
  }
  return {
    products: pickBridgeProducts(products, n),
    season: undefined,
    title: opts.fallbackTitle,
    lead: `楽天市場の掲載商品から、はじめてでも育てやすい盆栽を選びました。${opts.note}`,
    more: undefined,
  }
}

const LINKS = [
  { href: '/shindan', label: 'かんたん盆栽診断', icon: 'question' },
  { href: '/selection/beginner-mini-bonsai', label: 'はじめての一鉢', icon: 'check' },
  { href: '/okurimono', label: '贈り物ナビ', icon: 'gift' },
  { href: '/products?type=tree', label: '盆栽を探す', icon: 'bonsai' },
]

export function GardenShopBridge({
  products,
  title = '近くに盆栽園がないときは、通販でも選べます',
  lead = '楽天市場の掲載商品から、はじめてでも育てやすい盆栽を選びました。盆栽園の商品ではありません。',
  place = 'garden_bridge',
  more,
  className = '',
}: {
  products: CatalogProduct[]
  title?: string
  lead?: string
  // クリックの記録に使う場所の名前（盆栽園のページ：garden_bridge、盆栽展のページ：event_bridge）
  place?: string
  // 一覧の下に出す特集へのリンク（時期の盆栽を並べたとき）
  more?: { href: string; label: string }
  className?: string
}) {
  if (products.length === 0) return null
  return (
    <section aria-labelledby="garden-shop-bridge" className={`border border-line bg-white px-4 py-5 lg:px-6 lg:py-6 ${className}`}>
      <p className="flex items-center gap-3 text-[11px] tracking-[0.2em] text-gold-dark">
        通販で探す<span className="h-px w-8 bg-gold" aria-hidden="true" />
      </p>
      <h2 id="garden-shop-bridge" className="mt-1.5 font-mincho text-[18px] font-bold leading-[1.5] tracking-[0.05em] text-ink lg:text-[20px]">{title}</h2>
      <p className="mt-1.5 text-[12.5px] leading-[1.8] text-ink-soft">{lead}</p>
      <PrDisclosure compact className="mt-2" />
      <div className="mt-4 grid grid-cols-2 gap-x-3.5 gap-y-6 md:grid-cols-4 lg:gap-5" data-list={place}>
        {products.map(product => <CatalogProductCard key={product.id} product={product} buyPlace={place} sizes="(max-width: 767px) 46vw, 200px" />)}
      </div>
      {more && (
        <Link href={more.href} className="mt-5 flex min-h-11 items-center justify-center border border-ink bg-white px-4 text-[13.5px] font-bold text-ink hover:bg-ink hover:text-white">{more.label} ›</Link>
      )}
      <ul className="mt-5 grid grid-cols-2 gap-2 xl:grid-cols-4">
        {LINKS.map(l => (
          <li key={l.href} className="min-w-0">
            <Link href={l.href} className="flex min-h-11 items-center gap-2 border border-line bg-paper px-3 text-[13px] text-ink hover:border-ink">
              <CareIcon name={l.icon} className="h-4 w-4 flex-none text-gold-dark" />
              <span className="min-w-0 truncate">{l.label}</span>
              <span className="ml-auto text-ink-muted" aria-hidden="true">›</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}

// 小さな1段の案内（盆栽展のページの開催情報のすぐ下など、読む流れを止めたくない場所）
// 写真・価格・レビューだけを4つ並べ、押すとショップの商品ページへ直接行く
export function BridgeStrip({ products, title, place, more, className = '' }: { products: CatalogProduct[]; title: string; place: string; more?: { href: string; label: string }; className?: string }) {
  if (products.length < 4) return null
  return (
    <section aria-label={title} className={`border-y border-line py-3.5 ${className}`}>
      <div className="flex items-baseline justify-between gap-3">
        <p className="text-[13px] font-bold text-ink">{title}<span className="ml-2 border border-line px-1 text-[10px] font-normal text-ink-muted">PR</span></p>
        {more && <Link href={more.href} className="shrink-0 text-[12px] text-ink-soft underline decoration-line underline-offset-4 hover:text-gold-dark">もっと見る ›</Link>}
      </div>
      <ul className="mt-2.5 grid grid-cols-4 gap-2 lg:gap-3" data-list={place}>
        {products.slice(0, 4).map(p => (
          <li key={p.id} className="min-w-0" {...productTrackAttrs(p)}>
            <a href={p.buyUrl ?? `/products/${p.id}`} target="_blank" rel={AFFILIATE_LINK_REL} data-place={place} data-product={p.id} className="group block text-ink" aria-label={`${p.displayName || p.name}（${formatPrice(p.price)}）を楽天市場で見る（新しいタブで開きます）`}>
              <span className="relative block aspect-square overflow-hidden bg-paper-deep">
                <ProductThumb src={p.imageUrl} alt="" sizes="(max-width: 767px) 22vw, 120px" size={240} />
              </span>
              <span className="mt-1 block text-[12px] font-bold leading-tight group-hover:text-gold-dark">{formatPrice(p.price)}</span>
              {p.reviewCount > 0
                ? <span className="block truncate text-[10.5px] text-ink-muted">★{p.reviewAverage.toFixed(1)}（{p.reviewCount}）</span>
                : p.freeShipping ? <span className="block text-[10.5px] text-ink-muted">送料込</span> : null}
            </a>
          </li>
        ))}
      </ul>
      {/* 写真が小さい帯なので、Amazon は帯の下にボタンで（Amazon の画像・価格は出さない）。
          Amazon の成約を増やして Creators API の条件（30日で10件）を安定して満たすため、文字のリンクではなく楽天の写真と並ぶ目立ち方にする */}
      {AMAZON_LINKS_ENABLED && (
        <a href={amazonSearchUrl('盆栽')} target="_blank" rel={AFFILIATE_LINK_REL} data-place={`${place}_amazon`} data-aff="amazon" className="mt-2.5 flex min-h-10 w-full items-center justify-center gap-1.5 border border-ink bg-white text-[12.5px] text-ink hover:border-gold-dark hover:text-gold-dark" aria-label="Amazonで盆栽を探す（新しいタブで開きます）">
          Amazonで盆栽を探す <span aria-hidden="true">↗</span>
        </a>
      )}
    </section>
  )
}
