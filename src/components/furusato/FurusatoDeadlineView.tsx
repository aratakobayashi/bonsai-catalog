'use client'
import { useEffect, useState } from 'react'

// 年末の締め切りの案内の中身。残りの日数は見ている日の日本時間で数え、12月でなくなっていたら消す
export function FurusatoDeadlineView({ className = '', compact = false }: { className?: string; compact?: boolean }) {
  const [left, setLeft] = useState<number | null>(null)
  useEffect(() => {
    const now = new Date(Date.now() + 9 * 3600e3)
    setLeft(now.getUTCMonth() === 11 ? 31 - now.getUTCDate() : -1)
  }, [])
  if (left === -1) return null
  const leftLabel = left === null ? '' : left === 0 ? '（今日まで）' : `（あと${left}日）`
  if (compact) {
    return <p className={`text-[12.5px] font-bold text-gold-dark ${className}`}>今年の控除になる寄付は12月31日まで{leftLabel}</p>
  }
  return (
    <div className={`border-l-4 border-gold bg-white px-4 py-3 ${className}`} role="note">
      <p className="text-[14px] font-bold text-ink">今年の控除になる寄付は12月31日まで<span className="text-gold-dark">{leftLabel}</span></p>
      <p className="mt-1 text-[12.5px] leading-[1.8] text-ink-soft">その年の控除になるのは、12月31日までに決済が済んだ寄付です。クレジットカード払いなら申し込みと同時に決済されます。年末は申し込みが集中し、返礼品の発送が遅れることもあります。</p>
    </div>
  )
}
