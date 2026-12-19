import { Fragment } from 'react'
import { AFFILIATE_LINK_REL } from '@/lib/affiliate'
import { formatPrice } from '@/lib/utils'
import { EXPERIENCE_CHECKED_AT, PLATFORM_LABELS, VC_LINKS_ENABLED, experienceBookingUrl, type ExperienceListing } from '@/lib/experience-booking'

// 予約サイト（アソビュー・じゃらん）で予約できる盆栽体験の案内。文字のリンクだけ（画像・外部のスクリプトは読み込まない）
// クリックは GoogleAnalytics の affiliate_click（shop=asoview／jalan、item_id=プラン、shop_name=体験の主催者）として、data-place と一緒に記録される
export function ExperienceBookingLinks({ items, place, title = '予約サイトで申し込める盆栽体験', className = '', id, groupOf }: { items: ExperienceListing[]; place: string; title?: string; className?: string; id?: string; groupOf?: (item: ExperienceListing) => string }) {
  if (items.length === 0) return null
  return (
    <section id={id} aria-label={title} className={`scroll-mt-20 border border-line bg-white px-4 py-4 lg:px-5 ${className}`} data-place={place}>
      {/* じゃらんの規約で、掲載ページの上部にアフィリエイト広告であることを表示する */}
      <p className="text-[12px] text-ink-muted"><span className="mr-1.5 border border-line px-1 text-ink-soft">PR</span>#アフィリエイト広告</p>
      <h2 className="mt-1.5 font-mincho text-[17px] font-bold tracking-[0.04em] text-ink">{title}</h2>
      <ul className="mt-3 divide-y divide-line border-y border-line">
        {items.map((item, i) => (
          <Fragment key={item.url}>
          {groupOf && (i === 0 || groupOf(items[i - 1]) !== groupOf(item)) && (
            <li className="bg-paper-deep px-2 py-1.5 text-[12.5px] font-bold text-ink-soft">{groupOf(item)}</li>
          )}
          <li data-aff={VC_LINKS_ENABLED ? 'valuecommerce' : item.platform} data-shop-name={item.provider}>
            <a href={experienceBookingUrl(item)} target="_blank" rel={AFFILIATE_LINK_REL} className="group flex min-h-14 items-center gap-3 py-2.5 text-ink" aria-label={`${item.title}（${PLATFORM_LABELS[item.platform]}で予約。新しいタブで開きます）`}>
              <span className="min-w-0 flex-1">
                <span className="block text-[14.5px] font-bold leading-snug group-hover:text-gold-dark">{item.title}</span>
                <span className="mt-0.5 block text-[12.5px] leading-snug text-ink-muted">
                  {item.provider}・{item.prefecture}{item.city}
                  {item.priceFrom ? `・${formatPrice(item.priceFrom)}〜${item.priceNote ? `（${item.priceNote}）` : ''}` : ''}
                  {item.duration ? `・${item.duration}` : ''}
                </span>
              </span>
              <span className="shrink-0 border border-ink px-2.5 py-1.5 text-[12px] text-ink group-hover:bg-ink group-hover:text-white">{PLATFORM_LABELS[item.platform]}で見る ↗</span>
            </a>
          </li>
          </Fragment>
        ))}
      </ul>
      <p className="mt-2 text-[12px] leading-relaxed text-ink-muted">{EXPERIENCE_CHECKED_AT}時点の予約サイトの掲載です。料金・空き状況・内容は予約サイトで確かめてください。</p>
    </section>
  )
}
