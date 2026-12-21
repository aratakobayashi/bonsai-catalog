import { furusatoUpdatedFull } from '@/lib/furusato'

// ページ冒頭の「要点」。数字はすべて返礼品のデータ（5日に1回更新）から数える。AI検索・強調スニペットに引用されやすい短い答えにする
export function FurusatoSummary({ points, className = '' }: { points: string[]; className?: string }) {
  return (
    <section aria-labelledby="youten" className={`border border-line bg-white px-4 py-4 lg:px-6 ${className}`}>
      <h2 id="youten" className="text-[14px] font-bold text-ink">要点<span className="ml-2 text-[11.5px] font-normal text-ink-muted">{furusatoUpdatedFull}時点・当サイト調べ</span></h2>
      <ul className="mt-2 space-y-1.5 text-[13.5px] leading-[1.85] text-ink-soft">
        {points.map(p => (
          <li key={p} className="flex gap-2"><span aria-hidden="true" className="mt-[0.7em] h-1 w-1 shrink-0 bg-gold" />{p}</li>
        ))}
      </ul>
    </section>
  )
}
