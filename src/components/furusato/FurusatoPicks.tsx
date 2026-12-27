import Link from 'next/link'
import { FURUSATO_ITEMS, FURUSATO_KIND_PAGES, type FurusatoKind } from '@/lib/furusato'
import { FurusatoCard } from '@/components/furusato/FurusatoCard'
import { FurusatoDeadline } from '@/components/furusato/FurusatoDeadline'

// 商品一覧（カテゴリ）や道具のページに出す「ふるさと納税の返礼品」。レビューの多い順に4件まで、2件未満なら出さない
// クリックは GA4 の affiliate_click（click_place＝furusato_<place>）で、ふるさと納税ページ内のクリックと分けて数える

const PICKS: Record<string, { kinds: FurusatoKind[]; re?: RegExp; label: string; slug: string }> = {
  kokedama: { kinds: ['kokedama'], label: '苔玉', slug: 'kokedama' },
  // 盆栽展のページや贈り物の記事など、樹種を決めずに出すとき
  bonsai: { kinds: ['tree'], label: '盆栽', slug: 'bonsai' },
  sakura: { kinds: ['tree'], re: /桜|さくら/, label: '桜の盆栽', slug: 'bonsai' },
  goyomatsu: { kinds: ['tree'], re: /松/, label: '松の盆栽', slug: 'bonsai' },
  kuromatsu: { kinds: ['tree'], re: /松/, label: '松の盆栽', slug: 'bonsai' },
  akamatsu: { kinds: ['tree'], re: /松/, label: '松の盆栽', slug: 'bonsai' },
  olive: { kinds: ['tree'], re: /オリーブ/, label: 'オリーブの盆栽', slug: 'bonsai' },
  gajumaru: { kinds: ['kokedama', 'tree'], re: /ガジュマル/, label: 'ガジュマル', slug: 'kokedama' },
  momiji: { kinds: ['kokedama', 'tree'], re: /もみじ|紅葉/, label: 'もみじ', slug: 'kokedama' },
  dougu: { kinds: ['tool'], label: '盆栽ばさみ・道具', slug: 'hasami' },
  harigane: { kinds: ['tool'], re: /針金|ベンリール/, label: '針金切・針金の道具', slug: 'hasami' },
}

export const hasFurusatoPicks = (key: string) => Boolean(PICKS[key]) && picksOf(key).length >= 2

function picksOf(key: string) {
  const p = PICKS[key]
  if (!p) return []
  return FURUSATO_ITEMS.filter(i => p.kinds.includes(i.kind) && (!p.re || p.re.test(i.name)))
}

export function FurusatoPicks({ pickKey, place, className = '' }: { pickKey: string; place: string; className?: string }) {
  const p = PICKS[pickKey]
  const list = picksOf(pickKey)
  if (!p || list.length < 2) return null
  const kindPage = FURUSATO_KIND_PAGES.find(k => k.slug === p.slug)
  // 同じ返礼品の色違い（〈赤鉢〉〈白鉢〉など）は1つにまとめ、ちがう返礼品が並ぶようにする
  const baseName = (name: string) => name.replace(/[〈<（(【\[][^〉>）)】\]]*[〉>）)】\]]/g, '').replace(/\s+/g, '')
  const seen = new Set<string>()
  const shown = [...list]
    .sort((a, b) => b.reviewCount - a.reviewCount || a.price - b.price)
    .filter(i => { const k = baseName(i.name); if (seen.has(k)) return false; seen.add(k); return true })
    .slice(0, 4)
  return (
    <section aria-labelledby={`furusato-picks-${pickKey}`} className={className}>
      <p className="text-[11px] text-ink-muted"><span className="mr-1.5 text-ink-soft">PR</span>楽天ふるさと納税の返礼品へのリンクを含みます</p>
      <h2 id={`furusato-picks-${pickKey}`} className="mt-1 font-mincho text-lg font-bold tracking-[0.06em] text-ink lg:text-[22px]">{p.label}は、ふるさと納税の返礼品でも選べます<span className="ml-2 text-[13px] font-normal text-ink-muted">{list.length}件</span></h2>
      <FurusatoDeadline className="mt-2" compact />
      <ul className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4" data-list={`furusato_picks_${pickKey}`}>
        {shown.map(i => <FurusatoCard key={i.code} item={i} garden={null} place={`furusato_${place}`} />)}
      </ul>
      {kindPage && (
        <Link href={`/furusato/${kindPage.slug}`} className="mt-3 inline-flex min-h-11 items-center border-b border-ink text-[13px] text-ink hover:text-gold-dark">
          {kindPage.label}の返礼品を寄付額・自治体で比べる ›
        </Link>
      )}
    </section>
  )
}
