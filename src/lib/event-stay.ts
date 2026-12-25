// 盆栽展の近くの宿（楽天トラベル）への案内。遠くから泊まりがけで見に行く人が多い、大きな盆栽展だけに出す
// 宿の一覧は楽天トラベルのエリアのページ。楽天アフィリエイトのリンク（計測ID付き）で開く
import { RAKUTEN_TRACKING_LINK } from '@/lib/affiliate'

// 楽天アフィリエイトID（リンクの URL に出る公開の値。商品のリンクと同じ）
const RAKUTEN_AFFILIATE_ID = 'g00u3vfn.t38s86c4.g00u3vfn.t38s9d94'

export interface EventStay {
  area: string // 宿のエリアの名前（楽天トラベルのページ名に合わせる）
  url: string // 楽天トラベルのエリアのページ
  note: string // 会場との位置関係（一般的な案内だけ。所要時間は書かない）
}

// 楽天トラベルのエリアのページ（2026-12-22 にページ名を確かめたもの）
export const STAY_AREAS = {
  ueno: { area: '上野・浅草', url: 'https://travel.rakuten.co.jp/yado/tokyo/I.html' },
  nagahama: { area: '長浜・米原', url: 'https://travel.rakuten.co.jp/yado/shiga/kohoku.html' },
  chikusa: { area: '金山・熱田・千種', url: 'https://travel.rakuten.co.jp/yado/aichi/C.html' },
  higashiyama: { area: '祇園・東山・北白川', url: 'https://travel.rakuten.co.jp/yado/kyoto/C.html' },
  kyobashi: { area: '京橋・淀屋橋・本町', url: 'https://travel.rakuten.co.jp/yado/osaka/C.html' },
  omiya: { area: '大宮・浦和', url: 'https://travel.rakuten.co.jp/yado/saitama/saitama.html' },
  utsunomiya: { area: '宇都宮', url: 'https://travel.rakuten.co.jp/yado/tochigi/utsunomiya.html' },
  nara: { area: '奈良・大和高原', url: 'https://travel.rakuten.co.jp/yado/nara/nara.html' },
  kurume: { area: '久留米・原鶴温泉', url: 'https://travel.rakuten.co.jp/yado/fukuoka/kurume.html' },
  takamatsu: { area: '高松・さぬき', url: 'https://travel.rakuten.co.jp/yado/kagawa/takamatsu.html' },
} as const

const UENO_GREEN_CLUB = { ...STAY_AREAS.ueno, note: '会場の上野グリーンクラブは上野公園の中にあります。上野駅の周辺に宿が集まっています。' }
const MIYAKOMESSE = { ...STAY_AREAS.higashiyama, note: '会場のみやこめっせは京都・岡崎（平安神宮の近く）にあります。祇園・東山のあたりが近くです。' }
const KURUME = { ...STAY_AREAS.kurume, note: '会場は久留米市の百年公園の中です。久留米駅の周辺のほか、原鶴温泉などの宿もあります。' }

// 盆栽展の URL の slug（年を外したもの）→ 宿のエリア。遠くから泊まりがけで来る人が多い、全国規模・大きな盆栽展だけ
const STAYS: Record<string, EventStay> = {
  'kokufu-bonsai-ten': { ...STAY_AREAS.ueno, note: '会場の東京都美術館は上野公園の中にあります。上野駅の周辺に宿が集まっています。' },
  'zenkoku-shohin-bonsai-meihin-ten': UENO_GREEN_CLUB,
  'nihon-suiseki-meihin-ten': { ...STAY_AREAS.ueno, note: '会場の東京都美術館は上野公園の中にあります。上野駅の周辺に宿が集まっています。' },
  'risshun-bonsai-oichi-ueno': UENO_GREEN_CLUB,
  'nagahama-bonbai-ten': { ...STAY_AREAS.nagahama, note: '会場の慶雲館は長浜駅のすぐ近くです。長浜駅・米原駅の周辺のほか、湖北の温泉宿もあります。' },
  'meifu-bonsai-ten': { ...STAY_AREAS.chikusa, note: '会場の吹上ホールは名古屋市千種区にあります。千種・金山のあたりのほか、名古屋駅や栄の周辺にも宿が多くあります。' },
  'gafu-ten': MIYAKOMESSE,
  'taikan-ten': MIYAKOMESSE,
  'shunga-ten': { ...STAY_AREAS.kyobashi, note: '会場は大阪市鶴見区の鶴見緑地の中です。京橋のあたりのほか、大阪市内の各地に宿があります。' },
  'omiya-dai-bonsai-matsuri': { ...STAY_AREAS.omiya, note: '会場の大宮盆栽村は、さいたま市北区の盆栽町にあります。大宮駅の周辺に宿が集まっています。' },
  'kanuma-satsuki-matsuri': { ...STAY_AREAS.utsunomiya, note: '会場の鹿沼市花木センターは栃木県鹿沼市にあります。となりの宇都宮の駅の周辺に宿が多くあります。' },
  'seiju-ten': KURUME,
  'kyushu-miyabi-ten': KURUME,
}

export function eventStayFor(urlSlug: string): EventStay | null {
  return STAYS[urlSlug] ?? null
}

// 楽天のページ（楽天トラベル・楽天市場の検索結果）を、楽天アフィリエイトのリンク（計測ID付き）で開く
export function rakutenAffiliateLink(url: string): string {
  return `https://hb.afl.rakuten.co.jp/hgc/${RAKUTEN_AFFILIATE_ID}/${RAKUTEN_TRACKING_LINK}?pc=${encodeURIComponent(url)}`
}

export function eventStayUrl(stay: EventStay): string {
  return rakutenAffiliateLink(stay.url)
}

// 記事（/guides/[slug]）の下に出す、宿の案内（旅の記事だけ）
export const ARTICLE_STAYS: Record<string, { label: string; area: string; url: string }[]> = {
  'bonsai-trip-guide': [
    { label: '大宮盆栽村・安行', ...STAY_AREAS.omiya },
    { label: '鬼無・国分寺（高松）', ...STAY_AREAS.takamatsu },
    { label: '鹿沼', ...STAY_AREAS.utsunomiya },
    { label: '上野の盆栽展', ...STAY_AREAS.ueno },
    { label: '京都の盆栽展（みやこめっせ）', ...STAY_AREAS.higashiyama },
    { label: '長浜盆梅展', ...STAY_AREAS.nagahama },
  ],
  'bonbai-ten-guide': [
    { label: '長浜盆梅展', ...STAY_AREAS.nagahama },
    { label: '大和郡山・菅原天満宮の盆梅展', ...STAY_AREAS.nara },
  ],
}
