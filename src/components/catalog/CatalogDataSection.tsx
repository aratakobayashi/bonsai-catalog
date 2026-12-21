import Link from 'next/link'
import type { CatalogProduct } from '@/lib/catalog-model'
import { filterProducts, parseFilters } from '@/lib/catalog'
import { formatPrice } from '@/lib/utils'
import { priceDistribution, priceStats } from '@/components/catalog/CategoryPriceGuide'
import { PriceRangeChart } from '@/components/nedan/PriceRangeChart'
import { speciesPriceRows } from '@/lib/species-price-rows'

// 商品一覧（/products）の下に出す相場データ。掲載中の商品から、ビルドした時点で計算する（自社調べ）
// 詳しい説明・FAQ・調べ方は値段のまとめ（/nedan）に置き、ここは一覧で選ぶときの目安に絞る
export function CatalogDataSection({ all }: { all: CatalogProduct[] }) {
  const trees = filterProducts(all, parseFilters({ type: 'tree' }))
  const stats = priceStats(trees)
  if (!stats) return null
  const dist = priceDistribution(trees)
  const maxShare = Math.max(...dist.map(d => d.share), 1)
  // 商品の多い樹種を12まで（図は中央値の安い順のまま）
  const rows = speciesPriceRows(all)
  const top = new Set([...rows].sort((a, b) => b.count - a.count).slice(0, 12).map(r => r.slug))
  const shown = rows.filter(r => top.has(r.slug))
  const asOf = stats.asOf ? `${stats.asOf}時点` : '取得時点'

  return (
    <section aria-labelledby="catalog-data" className="mx-auto max-w-[1280px] border-t border-line px-4 py-10 lg:px-12 lg:py-14">
      <h2 id="catalog-data" className="font-mincho text-xl font-bold tracking-[0.06em] text-ink lg:text-[26px]">盆栽の通販データ（自社調べ）</h2>
      <p className="mt-2 max-w-[760px] text-[13.5px] leading-[1.9] text-ink-soft">
        この一覧に載せている盆栽{stats.count.toLocaleString()}件の値段を集計しました。値段の中央値は{formatPrice(stats.median)}で、半分が{formatPrice(stats.low)}〜{formatPrice(stats.high)}の間に入ります。予算を決めるときの目安にしてください。
      </p>

      <dl className="mt-5 grid grid-cols-2 border-l border-t border-line bg-white lg:grid-cols-4">
        {[
          { k: '掲載中の盆栽', v: `${stats.count.toLocaleString()}件`, note: '楽天市場の盆栽・苔玉' },
          { k: '値段の中央値', v: formatPrice(stats.median), note: '真ん中の値段' },
          { k: 'よくある価格帯', v: `${formatPrice(stats.low)}〜${formatPrice(stats.high)}`, note: '中央の半分が入る範囲' },
          { k: '送料込みの商品', v: `約${stats.freeShippingShare}%`, note: '支払い額は送料で変わる' },
        ].map(item => (
          <div key={item.k} className="border-b border-r border-line px-4 py-4 lg:px-5">
            <dt className="text-[11.5px] text-ink-muted">{item.k}</dt>
            <dd className="mt-1 font-mincho text-[19px] font-bold leading-tight text-ink lg:text-[23px]">{item.v}</dd>
            <dd className="mt-1 text-[11px] text-ink-muted">{item.note}</dd>
          </div>
        ))}
      </dl>

      <div className="mt-10 grid gap-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-12">
        <div>
          <h3 className="font-mincho text-[17px] font-bold text-ink lg:text-[19px]">値段の分布</h3>
          <p className="mt-1 text-[12.5px] text-ink-muted">盆栽{stats.count.toLocaleString()}件が、どの予算に入るか</p>
          <ul className="mt-4 space-y-2.5">
            {dist.map(d => (
              <li key={d.label} className="grid grid-cols-[96px_minmax(0,1fr)_64px] items-center gap-3 text-[12.5px]">
                <span className="text-ink">{d.label}</span>
                <span className="h-3 bg-line/60" aria-hidden="true">
                  <span className="block h-full bg-gold/60" style={{ width: `${(d.share / maxShare) * 100}%` }} />
                </span>
                <span className="text-right text-ink-soft">{d.share}%<span className="ml-1 text-[11px] text-ink-muted">{d.count.toLocaleString()}件</span></span>
              </li>
            ))}
          </ul>
        </div>
        {shown.length > 0 && (
          <div>
            <h3 className="font-mincho text-[17px] font-bold text-ink lg:text-[19px]">樹種ごとの価格帯</h3>
            <p className="mt-1 mb-4 text-[12.5px] text-ink-muted">商品の多い{shown.length}樹種。押すと、その樹種の一覧と相場を見られます</p>
            <PriceRangeChart rows={shown} />
          </div>
        )}
      </div>

      <p className="mt-6 text-[11px] leading-relaxed text-ink-muted">掲載中の商品の価格（税込）から計算した目安です（{asOf}）。価格は変わることがあります。</p>
      <div className="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-[13.5px]">
        <Link href="/nedan" className="inline-flex min-h-11 items-center gap-1 border-b border-ink text-ink hover:text-gold-dark">盆栽の値段・相場をくわしく見る<span aria-hidden="true">›</span></Link>
        <Link href="/chosa" className="inline-flex min-h-11 items-center gap-1 border-b border-ink text-ink hover:text-gold-dark">盆栽の調査データの一覧<span aria-hidden="true">›</span></Link>
      </div>
    </section>
  )
}
