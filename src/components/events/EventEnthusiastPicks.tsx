import { AFFILIATE_LINK_REL, AMAZON_LINKS_ENABLED, amazonSearchUrl } from '@/lib/affiliate'
import { ENTHUSIAST_CHECKED_AT, ENTHUSIAST_PICKS, enthusiastPickUrl } from '@/lib/event-enthusiast'

// 盆栽展のページの「愛好家向けの本・道具」（楽天市場の検索結果への文字のリンク）
export function EventEnthusiastPicks({ className = '' }: { className?: string }) {
  return (
    <section aria-label="盆栽展が好きな方に、本と道具" className={`border border-line bg-white px-4 py-4 lg:px-5 ${className}`} data-place="event_enthusiast">
      <p className="text-[12px] text-ink-muted"><span className="mr-1.5 border border-line px-1 text-ink-soft">PR</span>#アフィリエイト広告</p>
      <h2 className="mt-1.5 font-mincho text-[17px] font-bold tracking-[0.04em] text-ink">盆栽展が好きな方に、本と道具</h2>
      <ul className="mt-3 divide-y divide-line border-y border-line">
        {ENTHUSIAST_PICKS.map(pick => (
          <li key={pick.keyword} className="flex flex-col gap-2 py-2.5 sm:flex-row sm:items-center sm:gap-3">
            <span className="min-w-0 flex-1">
              <span className="block text-[14.5px] font-bold leading-snug text-ink">{pick.label}</span>
              <span className="mt-0.5 block text-[12.5px] leading-snug text-ink-muted">{pick.note}</span>
            </span>
            {/* 楽天とAmazon、ふだん使っているほうで探せるように並べる */}
            <span className="flex shrink-0 gap-2">
              <span data-aff="rakuten" data-shop-name="楽天市場">
                <a href={enthusiastPickUrl(pick)} target="_blank" rel={AFFILIATE_LINK_REL} className="inline-flex min-h-10 items-center border border-line px-2.5 text-[12px] text-ink hover:border-gold-dark hover:text-gold-dark" aria-label={`${pick.label}を楽天市場で探す（新しいタブで開きます）`}>
                  楽天市場 ↗
                </a>
              </span>
              {AMAZON_LINKS_ENABLED && pick.amazon && (
                <span data-aff="amazon">
                  <a href={amazonSearchUrl(pick.keyword)} target="_blank" rel={AFFILIATE_LINK_REL} className="inline-flex min-h-10 items-center border border-line px-2.5 text-[12px] text-ink hover:border-gold-dark hover:text-gold-dark" aria-label={`${pick.label}をAmazonで探す（新しいタブで開きます）`}>
                    Amazon ↗
                  </a>
                </span>
              )}
            </span>
          </li>
        ))}
      </ul>
      <p className="mt-2 text-[12px] leading-relaxed text-ink-muted">楽天市場・Amazonの検索結果が開きます。値段の目安は、{ENTHUSIAST_CHECKED_AT}に楽天市場で確かめたものです。</p>
    </section>
  )
}
