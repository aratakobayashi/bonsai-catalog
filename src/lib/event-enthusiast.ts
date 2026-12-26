// 盆栽展のページに出す、愛好家向けの本・道具の案内（楽天市場の検索結果への文字のリンク）
// 盆栽展を調べに来る人は、すでに盆栽をしている人が多いので、初心者向けの道具や贈り物ではなく、
// 専門誌・展示会の記念帳・本職用の道具・作家ものの鉢を出す。
// どの言葉も、2026-12-22 に楽天市場の商品検索で商品が並ぶことと、値段の幅を確かめた（scripts/reports/rakuten-survey.ts）
import { rakutenAffiliateLink } from '@/lib/event-stay'

export interface EnthusiastPick {
  label: string
  keyword: string
  note: string
  // Amazon の検索にも出すか（中古の図録など、Amazon では見つけにくいものは出さない）
  amazon?: boolean
}

export const ENTHUSIAST_CHECKED_AT = '2026年12月'

export const ENTHUSIAST_PICKS: EnthusiastPick[] = [
  { label: '月刊「近代盆栽」', keyword: '近代盆栽', note: '盆栽の専門誌。紙の雑誌と電子書籍があります', amazon: true },
  { label: '盆栽展の記念帳・作品集', keyword: '盆栽 作品集', note: '日本盆栽作風展・銘風盆栽展などの、出品作の写真をまとめた本', amazon: true },
  { label: '国風盆栽展の図録（過去の回）', keyword: '国風盆栽展', note: '過去の回の図録が、おもに中古で出ています。状態と値段をよく見てください' },
  { label: '本職用の盆栽ばさみ', keyword: '盆栽鋏 本職', note: '青紙の刃のものなど。5千〜1万5千円ほど', amazon: true },
  { label: '又枝切り', keyword: '又枝切り', note: '太い枝を、幹の際でえぐるように切る道具。1万円前後が多い', amazon: true },
  { label: '常滑焼などの盆栽鉢', keyword: '常滑焼 盆栽鉢', note: '数百円の駄温鉢から、作家ものの鉢まで', amazon: true },
]

export function enthusiastPickUrl(pick: EnthusiastPick): string {
  return rakutenAffiliateLink(`https://search.rakuten.co.jp/search/mall/${encodeURIComponent(pick.keyword)}/`)
}
