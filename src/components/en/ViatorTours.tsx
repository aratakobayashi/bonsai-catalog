import { AFFILIATE_LINK_REL } from '@/lib/affiliate'
import { VIATOR_ENABLED, viatorUrl, type ViatorTour } from '@/lib/viator'

// 英語のページの「ガイド付きツアー」（Viator の紹介リンク）。MCID が入るまでは出さない
export function ViatorTours({ tours }: { tours: ViatorTour[] }) {
  if (!VIATOR_ENABLED || tours.length === 0) return null
  return (
    <div data-place="en_viator">
      <p className="mt-3 text-[12px] text-ink-muted"><span className="mr-1.5 border border-line px-1 text-ink-soft">Ad</span>Affiliate links — we may earn a commission if you book through Viator.</p>
      <ul className="mt-3 divide-y divide-line border-y border-line">
        {tours.map(t => (
          <li key={t.url} data-aff="viator" data-shop-name="Viator">
            <a href={viatorUrl(t.url)} target="_blank" rel={AFFILIATE_LINK_REL} className="group flex min-h-12 items-center gap-3 py-2.5 text-ink">
              <span className="min-w-0 flex-1">
                <span className="block text-[14.5px] font-bold leading-snug group-hover:text-gold-dark">{t.title}</span>
                <span className="mt-0.5 block text-[12.5px] leading-snug text-ink-muted">{t.note}</span>
              </span>
              <span className="shrink-0 text-[12px] text-ink-soft group-hover:text-gold-dark">See prices on Viator ↗</span>
            </a>
          </li>
        ))}
      </ul>
      <p className="mt-2 text-[12px] leading-relaxed text-ink-muted">Tours are run by independent operators. Check the itinerary, price and cancellation policy on Viator before booking.</p>
    </div>
  )
}
