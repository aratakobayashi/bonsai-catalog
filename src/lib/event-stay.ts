// 盆栽展の近くの宿（楽天トラベル）への案内。遠くから泊まりがけで見に行く人が多い、大きな盆栽展だけに小さく試す
// 宿の一覧は楽天トラベルのエリアのページ（2026-12-22 に開けることを確かめたもの）。楽天アフィリエイトのリンク（計測ID付き）で開く
import { RAKUTEN_TRACKING_LINK } from '@/lib/affiliate'

// 楽天アフィリエイトID（リンクの URL に出る公開の値。商品のリンクと同じ）
const RAKUTEN_AFFILIATE_ID = 'g00u3vfn.t38s86c4.g00u3vfn.t38s9d94'

export interface EventStay {
  area: string // 宿のエリアの名前（楽天トラベルのページ名に合わせる）
  url: string // 楽天トラベルのエリアのページ
  note: string // 会場との位置関係（一般的な案内だけ。所要時間は書かない）
}

// 盆栽展の URL の slug（年を外したもの）→ 宿のエリア
const STAYS: Record<string, EventStay> = {
  'kokufu-bonsai-ten': {
    area: '上野・浅草',
    url: 'https://travel.rakuten.co.jp/yado/tokyo/I.html',
    note: '会場の東京都美術館は上野公園の中にあります。上野駅の周辺に宿が集まっています。',
  },
  'nagahama-bonbai-ten': {
    area: '長浜・米原',
    url: 'https://travel.rakuten.co.jp/yado/shiga/kohoku.html',
    note: '会場の慶雲館は長浜駅のすぐ近くです。長浜駅・米原駅の周辺のほか、湖北の温泉宿もあります。',
  },
}

export function eventStayFor(urlSlug: string): EventStay | null {
  return STAYS[urlSlug] ?? null
}

export function eventStayUrl(stay: EventStay): string {
  return `https://hb.afl.rakuten.co.jp/hgc/${RAKUTEN_AFFILIATE_ID}/${RAKUTEN_TRACKING_LINK}?pc=${encodeURIComponent(stay.url)}`
}
