import { AFFILIATE_LINK_REL } from '@/lib/affiliate'
import { eventStayFor, eventStayUrl } from '@/lib/event-stay'

// 大きな盆栽展のページに出す「近くの宿」の案内（楽天トラベル）。対象の盆栽展だけ（src/lib/event-stay.ts）
export function EventStayLink({ urlSlug, title, className = '' }: { urlSlug: string; title: string; className?: string }) {
  const stay = eventStayFor(urlSlug)
  if (!stay) return null
  return (
    <section aria-label={`${title}の近くの宿`} className={`border border-line bg-white px-4 py-4 lg:px-5 ${className}`} data-place="event_stay">
      <p className="text-[12px] text-ink-muted"><span className="mr-1.5 border border-line px-1 text-ink-soft">PR</span>#アフィリエイト広告</p>
      <h2 className="mt-1.5 font-mincho text-[17px] font-bold tracking-[0.04em] text-ink">泊まりがけで見に行くなら</h2>
      <p className="mt-2 text-[13.5px] leading-relaxed text-ink-soft">{stay.note}</p>
      <div data-aff="rakuten" data-shop-name="楽天トラベル" className="mt-3">
        <a href={eventStayUrl(stay)} target="_blank" rel={AFFILIATE_LINK_REL} className="group inline-flex min-h-11 items-center gap-2 border border-ink px-3 py-2 text-[13.5px] text-ink hover:bg-ink hover:text-white" aria-label={`楽天トラベルで${stay.area}の宿を見る（新しいタブで開きます）`}>
          楽天トラベルで{stay.area}の宿を見る <span aria-hidden="true">↗</span>
        </a>
      </div>
      <p className="mt-2 text-[12px] leading-relaxed text-ink-muted">料金・空室・会場までの行き方は、楽天トラベルと各宿のページで確かめてください。</p>
    </section>
  )
}
