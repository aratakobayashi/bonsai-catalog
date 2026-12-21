import Link from 'next/link'
import type { FurusatoItem } from '@/lib/furusato'
import { FurusatoCard } from '@/components/furusato/FurusatoCard'
import { FurusatoDeadline } from '@/components/furusato/FurusatoDeadline'

// 盆栽園・都道府県のページに出す「ふるさと納税の返礼品」（楽天ふるさと納税へのアフィリエイトリンク）
// count：見出しの件数（園の返礼品だけを数えるときなど）。省略時は items の件数
export function FurusatoLocal({ id, title, lead, items, place, count, limit = 4, className = '' }: { id: string; title: string; lead?: string; items: FurusatoItem[]; place: string; count?: number; limit?: number; className?: string }) {
  if (!items.length) return null
  return (
    <section aria-labelledby={id} className={className}>
      <p className="text-[11px] text-ink-muted"><span className="mr-1.5 text-ink-soft">PR</span>楽天ふるさと納税の返礼品へのリンクを含みます</p>
      <h2 id={id} className="mt-1 font-mincho text-lg font-bold tracking-[0.06em] text-ink lg:text-[22px]">{title}<span className="ml-2 text-[13px] font-normal text-ink-muted">{count ?? items.length}件</span></h2>
      {lead && <p className="mt-1.5 max-w-[760px] text-[13px] leading-[1.85] text-ink-soft">{lead}</p>}
      <FurusatoDeadline className="mt-2" compact />
      <ul className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4" data-list={`furusato_${place}`}>
        {items.slice(0, limit).map(i => <FurusatoCard key={i.code} item={i} garden={null} place={`furusato_${place}`} />)}
      </ul>
      <Link href="/furusato" className="mt-3 inline-flex min-h-11 items-center border-b border-ink text-[13px] text-ink hover:text-gold-dark">盆栽のふるさと納税をすべて見る ›</Link>
    </section>
  )
}
