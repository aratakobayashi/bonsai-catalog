// 盆栽体験の予約サイト（アソビュー・じゃらん遊び・体験）への案内。バリューコマース経由のアフィリエイトリンク
// 掲載するのは、src/data/experience-listings.json に確かめて載せたプランだけ（予約サイトのページを見て、名前・場所・料金を写したもの）
// じゃらんの規約で、掲載ページの上部に「#アフィリエイト広告」などの表示が必要（ExperienceBookingLinks に表示する）
import listings from '@/data/experience-listings.json'

// バリューコマースのサイトID（盆栽コレクション）とプログラムごとのリンク用 pid。どちらもリンクの URL に出る公開の値
const VC_SID = '3793711'
const VC_PIDS = { asoview: '892781104', jalan: '892781106' } as const

export type ExperiencePlatform = keyof typeof VC_PIDS
export const PLATFORM_LABELS: Record<ExperiencePlatform, string> = { asoview: 'アソビュー！', jalan: 'じゃらん' }

export interface ExperienceListing {
  platform: ExperiencePlatform
  url: string
  title: string
  provider: string
  prefecture: string
  city: string
  priceFrom: number | null
  duration?: string | null
  // 料金に含まれないものがあるとき（例：受講料だけで苗・鉢代は別）
  priceNote?: string | null
  // 当サイトに載せている盆栽園のID（同じ園のプランのとき）
  gardenId?: string | null
}

export const EXPERIENCE_CHECKED_AT: string = (listings as { checkedAt: string }).checkedAt
export const EXPERIENCE_LISTINGS = (listings as { items: ExperienceListing[] }).items

// バリューコマース経由のリンクを使うか。2026-12-19 時点では、サイトの審査中のためか、リンクが予約サイトではなく
// NAINS AFFILIATE の汎用ページ（valuecommerce.ne.jp/default_banner.html）に飛んでしまう。審査が通り、
// リンクがプランのページに飛ぶのを確かめてから true にする（それまでは予約サイトのプランへ直接リンクする）
export const VC_LINKS_ENABLED = false

export function experienceBookingUrl(item: Pick<ExperienceListing, 'platform' | 'url'>): string {
  if (!VC_LINKS_ENABLED) return item.url
  const params = new URLSearchParams({ sid: VC_SID, pid: VC_PIDS[item.platform], vc_url: item.url })
  return `https://ck.jp.ap.valuecommerce.com/servlet/referral?${params.toString()}`
}

// その園のプランがあればそれだけ（ほかの主催者のプランを、園の名前の見出しの下に混ぜない）。なければ同じ都道府県のプラン
export function experiencesFor({ gardenId, prefecture, limit = 3 }: { gardenId?: string; prefecture?: string | null; limit?: number }): ExperienceListing[] {
  const own = gardenId ? EXPERIENCE_LISTINGS.filter(x => x.gardenId === gardenId) : []
  if (own.length > 0) return own.slice(0, limit)
  return prefecture ? EXPERIENCE_LISTINGS.filter(x => x.prefecture === prefecture).slice(0, limit) : []
}
