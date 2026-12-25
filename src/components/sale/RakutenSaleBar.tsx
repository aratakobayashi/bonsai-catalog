'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import { AFFILIATE_LINK_REL } from '@/lib/affiliate'
import { RAKUTEN_SALE_INFO, saleDateLabel, saleStatus, saleUrl } from '@/lib/rakuten-sales'

type SaleStatus = ReturnType<typeof saleStatus>

// 楽天のセールの開催中と、始まる2日前から出す細い帯。セールがない時期は何も出さない
// 最初の表示は、サイトを作った時点（毎日作り直す）の状態を HTML に入れておき、読み込んだあとのずれ（CLS）を出さない。
// 読み込んだあとに見ている人の時計で確かめ直し、作った日から状態が変わっていたときだけ切り替える
export function RakutenSaleBar({ initial }: { initial: SaleStatus }) {
  const [status, setStatus] = useState<SaleStatus>(initial)
  useEffect(() => { setStatus(saleStatus()) }, [])
  if (!status) return null
  const info = RAKUTEN_SALE_INFO[status.sale.kind]
  return (
    <div className="border-b border-line bg-paper-deep" data-place="sale_bar">
      <p className="mx-auto flex max-w-[1184px] flex-wrap items-center gap-x-2 gap-y-0.5 px-4 py-1.5 text-[12.5px] leading-snug text-ink lg:px-12">
        <span className="border border-line px-1 text-[11px] text-ink-soft">PR</span>
        {status.state === 'now' ? (
          <>
            <span><strong>{info.name}</strong> 開催中（{saleDateLabel(status.sale.end)}まで）</span>
            <span data-aff="rakuten" data-shop-name="楽天市場">
              <a href={saleUrl(status.sale.kind)} target="_blank" rel={AFFILIATE_LINK_REL} className="underline underline-offset-2 hover:text-gold-dark">楽天の会場を見る ↗</a>
            </span>
            <Link href="/sale" className="text-ink-soft underline underline-offset-2 hover:text-gold-dark">盆栽を買うときの注意</Link>
          </>
        ) : (
          <>
            <span>まもなく<strong>{info.name}</strong>（{saleDateLabel(status.sale.start)}から）</span>
            <Link href="/sale" className="underline underline-offset-2 hover:text-gold-dark">セールで盆栽を買うときは</Link>
          </>
        )}
      </p>
    </div>
  )
}
