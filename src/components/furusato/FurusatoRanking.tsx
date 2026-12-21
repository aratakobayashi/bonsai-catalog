import { formatPrice } from '@/lib/utils'
import { furusatoUpdatedLabel, type FurusatoItem } from '@/lib/furusato'

// レビューの多い返礼品のランキング（レビュー件数の多い順。同じ件数なら評価の高い順）。当サイトの主観は入れない
export function FurusatoRanking({ id, title, items, place, className = '' }: { id: string; title: string; items: FurusatoItem[]; place: string; className?: string }) {
  if (items.length < 3) return null
  return (
    <section aria-labelledby={id} className={className}>
      <h2 id={id} className="font-mincho text-xl font-bold tracking-[0.06em] text-ink lg:text-[24px]">{title}</h2>
      <p className="mt-2 max-w-[760px] text-[13px] leading-[1.85] text-ink-soft">楽天ふるさと納税のレビュー件数の多い順です（{furusatoUpdatedLabel}時点）。レビューの件数は、寄付した人の多さの目安になります。</p>
      <ol className="mt-4 divide-y divide-line border-y border-line bg-white" data-list={`furusato_${place}`}>
        {items.map((i, n) => (
          <li key={i.code} data-aff="rakuten" data-shop-name={i.muni}>
            <a href={i.url} target="_blank" rel="sponsored noopener" data-place={`furusato_${place}`} className="flex min-h-[76px] items-center gap-3 px-3 py-2.5 hover:bg-paper">
              <span className={`w-7 shrink-0 text-center font-mincho text-[18px] font-bold ${n < 3 ? 'text-gold-dark' : 'text-ink-muted'}`}>{n + 1}</span>
              {i.image ? <img src={i.image} alt={i.name.slice(0, 40)} loading="lazy" width={56} height={56} className="h-14 w-14 shrink-0 object-cover" /> : <span className="h-14 w-14 shrink-0 bg-paper-deep" />}
              <span className="min-w-0 flex-1">
                <span className="line-clamp-2 text-[13px] leading-snug text-ink">{i.name}</span>
                <span className="mt-0.5 block text-[11.5px] text-ink-muted">{i.muni}・レビュー{i.reviewCount}件{i.reviewAverage ? `（★${i.reviewAverage.toFixed(1)}）` : ''}</span>
              </span>
              <span className="shrink-0 text-right">
                <span className="block text-[10.5px] text-ink-muted">寄付額</span>
                <span className="font-mincho text-[15px] font-bold text-ink">{formatPrice(i.price)}</span>
              </span>
            </a>
          </li>
        ))}
      </ol>
    </section>
  )
}
