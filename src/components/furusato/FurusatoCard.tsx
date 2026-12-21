import Link from 'next/link'
import { formatPrice } from '@/lib/utils'
import type { FurusatoItem, GardenRef } from '@/lib/furusato'

// 返礼品のカード。リンクは楽天ふるさと納税のアフィリエイトリンク（rel=sponsored、GA4 の affiliate_click で計測）
export function FurusatoCard({ item, garden, place = 'furusato' }: { item: FurusatoItem; garden: GardenRef | null; place?: string }) {
  return (
    <li className="flex flex-col border border-line bg-white" data-aff="rakuten" data-shop-name={item.muni}>
      {item.image && <img src={item.image} alt="" loading="lazy" width={300} height={300} className="aspect-square w-full object-cover" />}
      <div className="flex flex-1 flex-col p-3">
        <span className="text-[11.5px] text-ink-muted">{item.muni}</span>
        <span className="mt-0.5 line-clamp-3 text-[13px] leading-snug text-ink">{item.name}</span>
        {garden && <Link href={`/gardens/${garden.id}`} className="mt-1 text-[11.5px] text-gold-dark underline">掲載中の盆栽園：{garden.name}</Link>}
        <span className="mt-auto pt-2 text-[12px] text-ink-muted">寄付額<span className="ml-1 font-mincho text-[16px] font-bold text-ink">{formatPrice(item.price)}</span></span>
        {item.reviewCount > 0 && <span className="text-[11px] text-ink-muted">レビュー{item.reviewCount}件</span>}
        <a href={item.url} target="_blank" rel="sponsored noopener" data-place={place} className="mt-2 inline-flex min-h-11 items-center justify-center bg-sumi px-3 text-[12.5px] font-bold text-white hover:bg-ink">楽天ふるさと納税で見る ↗</a>
      </div>
    </li>
  )
}
