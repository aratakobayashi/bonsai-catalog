import { AFFILIATE_LINK_REL } from '@/lib/affiliate'
import { ARTICLE_STAYS, rakutenAffiliateLink } from '@/lib/event-stay'

// 旅の記事の下に出す、行き先ごとの宿の一覧（楽天トラベルのエリアのページ）
export function ArticleStayLinks({ slug, className = '' }: { slug: string; className?: string }) {
  const stays = ARTICLE_STAYS[slug]
  if (!stays?.length) return null
  return (
    <section aria-label="行き先ごとの宿" className={`border border-line bg-white px-4 py-4 lg:px-5 ${className}`} data-place="article_stay">
      <p className="text-[12px] text-ink-muted"><span className="mr-1.5 border border-line px-1 text-ink-soft">PR</span>#アフィリエイト広告</p>
      <h2 className="mt-1.5 font-mincho text-[17px] font-bold tracking-[0.04em] text-ink">行き先ごとの宿（楽天トラベル）</h2>
      <ul className="mt-3 divide-y divide-line border-y border-line">
        {stays.map(s => (
          <li key={s.label} data-aff="rakuten" data-shop-name="楽天トラベル">
            <a href={rakutenAffiliateLink(s.url)} target="_blank" rel={AFFILIATE_LINK_REL} className="group flex min-h-12 items-center gap-3 py-2.5 text-ink" aria-label={`${s.label}：楽天トラベルで${s.area}の宿を見る（新しいタブで開きます）`}>
              <span className="min-w-0 flex-1">
                <span className="block text-[14.5px] font-bold leading-snug group-hover:text-gold-dark">{s.label}</span>
                <span className="mt-0.5 block text-[12.5px] leading-snug text-ink-muted">{s.area}の宿</span>
              </span>
              <span className="shrink-0 text-[12px] text-ink-soft group-hover:text-gold-dark">楽天トラベルで見る ↗</span>
            </a>
          </li>
        ))}
      </ul>
      <p className="mt-2 text-[12px] leading-relaxed text-ink-muted">料金・空室・会場や園までの行き方は、楽天トラベルと各宿のページで確かめてください。</p>
    </section>
  )
}
