'use client'
import { useEffect, useState } from 'react'
import { furusatoNoticeMode, type FurusatoNoticeMode } from '@/lib/furusato-season'

// 時期の案内の中身。残りの日数は見ている日の日本時間で数え、時期でなくなっていたら消す
export function FurusatoDeadlineView({ className = '', compact = false, mode }: { className?: string; compact?: boolean; mode: FurusatoNoticeMode }) {
  const [left, setLeft] = useState<number | null>(null)
  useEffect(() => {
    const now = new Date()
    if (furusatoNoticeMode(now) !== mode) { setLeft(-1); return }
    const jst = new Date(now.getTime() + 9 * 3600e3)
    setLeft((mode === 'deadline' ? 31 : 10) - jst.getUTCDate())
  }, [mode])
  if (left === -1) return null
  const leftLabel = left === null ? '' : left === 0 ? '（今日まで）' : `（あと${left}日）`
  const head = mode === 'deadline' ? '今年の控除になる寄付は12月31日まで' : 'ワンストップ特例の申請は1月10日必着'
  const body = mode === 'deadline'
    ? 'その年の控除になるのは、12月31日までに決済が済んだ寄付です。クレジットカード払いなら申し込みと同時に決済されます。年末は申し込みが集中し、返礼品の発送が遅れることもあります。'
    : '確定申告をしない会社員などで、寄付先が5自治体以内なら、ワンストップ特例で控除を受けられます。申請書は寄付した翌年の1月10日までに各自治体へ届くように送ります。自治体によってはオンラインでも申請できます。確定申告をする人は、確定申告で寄付を申告します。'
  if (compact) {
    return <p className={`text-[12.5px] font-bold text-gold-dark ${className}`}>{head}{leftLabel}</p>
  }
  return (
    <div className={`border-l-4 border-gold bg-white px-4 py-3 ${className}`} role="note">
      <p className="text-[14px] font-bold text-ink">{head}<span className="text-gold-dark">{leftLabel}</span></p>
      <p className="mt-1 text-[12.5px] leading-[1.8] text-ink-soft">{body}</p>
    </div>
  )
}
