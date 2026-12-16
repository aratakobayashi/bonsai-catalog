import Link from 'next/link'
import { AFFILIATE_LINK_REL, AMAZON_LINKS_ENABLED, BUY_LABEL, amazonKeyword, amazonSearchUrl } from '@/lib/affiliate'
import { productTrackAttrs } from '@/lib/ga-params'
import { formatPrice } from '@/lib/utils'
import type { CatalogProduct } from '@/lib/catalog-model'
import { cardTags } from '@/lib/card-tags'
import type { Season } from '@/lib/species-traits'
import { currentSeasonJst, isInSeasonNow } from '@/lib/seasons'
import { shippingLabel } from '@/lib/shipping'
import { FavoriteButton } from './FavoriteButton'
import { bonsaiShopOf, shopBadgeLabel } from '@/lib/bonsai-shops'
import { ProductThumb } from './ProductThumb'

export const SOURCE_LABELS = { amazon: 'Amazon', rakuten: '楽天市場' } as const

export function SourceBadge({ source }: { source: CatalogProduct['source'] }) {
  return (
    <span className={`inline-block rounded px-1.5 py-0.5 text-[11px] font-bold ${source === 'rakuten' ? 'bg-red-50 text-rakuten' : 'bg-orange-50 text-amazon'}`}>
      {SOURCE_LABELS[source]}
    </span>
  )
}

// 商品の小さなラベル（ショップ・分類・送料無料）
export function ProductBadges({ product }: { product: CatalogProduct }) {
  const group = product.category && !['その他', '鉢・道具'].includes(product.category) ? product.category : null
  return (
    <div className="flex flex-wrap items-center gap-1">
      <SourceBadge source={product.source} />
      {group && <span className="rounded bg-[#f1eee8] px-1.5 py-0.5 text-[11px] text-ink-soft">{group}</span>}
      {shippingLabel(product) && <span className="rounded bg-green-50 px-1.5 py-0.5 text-[11px] text-green-700">{shippingLabel(product)}</span>}
    </div>
  )
}

export function ProductRating({ product, className = '' }: { product: CatalogProduct; className?: string }) {
  if (product.reviewCount === 0) return null
  return (
    <span className={`text-xs text-ink-muted ${className}`}>
      ★{product.reviewAverage.toFixed(1)}（{product.reviewCount.toLocaleString()}件）
    </span>
  )
}

// 「今が見頃」の判定は seasons.ts に一本化（以前の import 先を壊さないよう再輸出する）
export { isInSeasonNow }
// 日本時間の今の季節（カテゴリページなどが使う）
export function currentSeason(now = new Date()): Season {
  return currentSeasonJst(now)
}

interface CatalogProductCardProps {
  product: CatalogProduct
  priority?: boolean
  // PCの一覧で、右の詳細に表示中の商品
  selected?: boolean
  // リンク先（既定は商品ページ）
  href?: string
  // PCの一覧で押したときに、右の詳細を切り替えるURL（ListSelectArea が使う）
  selectHref?: string
  sizes?: string
  // PCで「さっと見る」のボタンを出す（QuickViewHost の中に置くとき）
  quickView?: boolean
  // カードの下に、ショップの商品ページへ直接行くボタンを出す（記事・特集など、読み物の中の商品）。値は GA の click_place
  buyPlace?: string
}

// 商品カード（グリッド表示）。画像の右下に「気になる」のハート
export function CatalogProductCard({ product, priority = false, selected = false, href, selectHref, sizes = '(max-width: 1024px) 50vw, 25vw', quickView = false, buyPlace }: CatalogProductCardProps) {
  const ship = shippingLabel(product)
  const inSeason = isInSeasonNow(product)
  const title = product.displayName || product.name
  const tags = cardTags(product)
  // 盆栽園・盆栽専門店の商品（楽天の店舗で見分ける）
  const specialist = bonsaiShopOf(product)
  return (
    <div className={`group relative flex flex-col gap-2.5 lg:gap-3 ${buyPlace ? 'h-full' : ''}`} data-card={product.id} {...productTrackAttrs(product)}>
      <Link
        href={href ?? `/products/${product.id}`}
        prefetch={false}
        data-select-href={selectHref}
        aria-current={selected ? 'true' : undefined}
        className="flex flex-col gap-2.5 text-ink hover:text-ink lg:gap-3"
      >
        <div className={`relative aspect-[4/5] overflow-hidden bg-paper-deep ${selected ? 'lg:outline lg:outline-1 lg:outline-offset-[6px] lg:outline-ink' : ''}`}>
          <ProductThumb src={product.imageUrl} alt={title} sizes={sizes} priority={priority} />
        </div>
        <div className="flex flex-col gap-1">
          {/* スマホの小さな文字は明朝の太字だと重いため、ゴシックにする（PCは明朝） */}
          <p className="line-clamp-2 text-[14px] font-medium leading-[1.5] group-hover:text-gold-dark lg:font-mincho lg:text-base lg:font-bold lg:tracking-[0.03em]">{title}</p>
          {/* 見分けるための札（樹齢・鉢の色と形・苔付きなど。見出しにないものだけ） */}
          {tags.length > 0 && (
            <div className="flex flex-wrap gap-1">
              {tags.map(tag => <span key={tag} className="border border-line bg-paper px-1.5 py-px text-[11px] leading-[1.6] text-ink-soft">{tag}</span>)}
            </div>
          )}
          <div className="flex items-baseline gap-1.5 lg:gap-2.5">
            <span className="text-[13.5px] lg:text-[15px]">{formatPrice(product.price)}</span>
            {ship && <span className="text-xs text-ink-muted">{ship}</span>}
          </div>
          {(product.reviewCount > 0 || product.heightCm) && (
            <div className="flex flex-wrap items-baseline gap-x-2 text-xs text-ink-muted">
              {product.reviewCount > 0 && (
                <span>
                  ★{product.reviewAverage.toFixed(1)}（{product.reviewCount.toLocaleString()}件）
                </span>
              )}
              {product.heightCm ? <span>約{product.heightCm}cm</span> : null}
            </div>
          )}
          {specialist && (
            <div className="flex items-center gap-1 text-xs text-[#3f5a2c]" title={`${specialist.name}（${specialist.area}）`}>
              <svg viewBox="0 0 12 12" className="h-3 w-3 flex-none" aria-hidden="true"><path d="M6 1.5 7.4 4.3l3.1.4-2.2 2.2.5 3.1L6 8.6 3.2 10l.5-3.1L1.5 4.7l3.1-.4Z" fill="currentColor" /></svg>
              {shopBadgeLabel(specialist)}
            </div>
          )}
          {inSeason && (
            <div className="flex items-center gap-1.5 text-xs text-gold-dark">
              <span className="h-[5px] w-[5px] rounded-full bg-gold" aria-hidden="true" />今が見頃
            </div>
          )}
        </div>
      </Link>
      {/* ショップへ直接（読み物の中のカードだけ。商品ページを経ずに1回で販売ページへ） */}
      {buyPlace && product.buyUrl && (
        <a
          href={product.buyUrl}
          target="_blank"
          rel={AFFILIATE_LINK_REL}
          data-place={buyPlace}
          data-product={product.id}
          aria-label={`${title}の${BUY_LABEL.replace('見る', '')}${SOURCE_LABELS[product.source]}で見る（新しいタブで開きます）`}
          className="mt-auto flex h-10 items-center justify-center gap-1.5 border border-ink text-[12.5px] tracking-[0.04em] text-ink hover:bg-ink hover:text-white lg:text-[13px]"
        >
          {BUY_LABEL} <span aria-hidden="true">↗</span>
        </a>
      )}
      {/* 楽天の商品カードの下に、同じ樹種を Amazon で探すリンク（Amazon の画像・価格は出さない。検索結果へ行くだけ）。
          楽天で買わない人の受け皿。クリックは affiliate_click（shop=amazon、click_place=〇〇_amazon）として記録される */}
      {buyPlace && product.buyUrl && product.source === 'rakuten' && AMAZON_LINKS_ENABLED && (
        <a
          href={amazonSearchUrl(amazonKeyword({ type: product.productType, species: product.speciesLabel }))}
          target="_blank"
          rel={AFFILIATE_LINK_REL}
          data-place={`${buyPlace}_amazon`}
          data-product={product.id}
          aria-label={`Amazonで「${amazonKeyword({ type: product.productType, species: product.speciesLabel })}」を探す（新しいタブで開きます）`}
          className="-mt-1 flex h-9 items-center justify-center gap-1 text-[12px] text-ink-soft underline decoration-line underline-offset-4 hover:text-gold-dark lg:text-[12.5px]"
        >
          Amazonで探す <span aria-hidden="true">↗</span>
        </a>
      )}
      {/* ハートはリンクの外に置く（リンクの中にボタンを入れない） */}
      <div className="absolute right-0 top-0 aspect-[4/5] w-full pointer-events-none">
        <FavoriteButton productId={product.id} productName={title} variant="icon" className="pointer-events-auto absolute bottom-0.5 right-0.5 lg:bottom-1 lg:right-1" />
        {quickView && (
          <button
            type="button"
            data-quick-view={product.id}
            aria-label={`${title}をさっと見る`}
            className="pointer-events-auto absolute bottom-2 left-2 hidden h-9 items-center bg-paper/95 px-3 text-[12.5px] tracking-[0.04em] text-ink opacity-0 shadow-sm transition-opacity hover:bg-sumi hover:text-white focus-visible:opacity-100 group-hover:opacity-100 lg:inline-flex"
          >
            さっと見る
          </button>
        )}
      </div>
    </div>
  )
}
