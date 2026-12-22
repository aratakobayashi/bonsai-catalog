// Viator（トリップアドバイザー系のツアー・体験の予約サイト）の紹介リンク。英語のページだけで使う
// PID は登録済みのパートナーID（リンクの URL に出る公開の値）。MCID はリンク作成ツールで出る値で、本人確認が済んでから入れる
// MCID が入るまでは、ツアーの案内を出さない（紹介料がつかないリンクを出さないため）
export const VIATOR_PID = 'P00339068'
export const VIATOR_MCID: string | null = null

export interface ViatorTour {
  title: string
  url: string // viator.com のツアーのページ（2026-12-22 に検索で掲載を確かめたもの）
  note: string
}

export const OMIYA_TOURS: ViatorTour[] = [
  { title: 'Omiya Bonsai Village Tour from Tokyo', url: 'https://www.viator.com/tours/Tokyo/Omiya-Bonsai-Village-Tour-from-Tokyo/d334-13441P202', note: 'Day trip with hotel pickup in central Tokyo, the bonsai museum and time in the village.' },
  { title: 'Private Tour – The BONSAI tour', url: 'https://www.viator.com/tours/Saitama-Prefecture/Private-Tour-The-BONSAI-tour/d50155-85886P32', note: 'Private guided walk from Omiya Station through the museum and several gardens.' },
  { title: 'Bonsai tour and hands-on experience near Tokyo', url: 'https://www.viator.com/tours/Tokyo/Hands-on-Bonsai-Experience-in-Bonsai-Mecca-near-Tokyo/d334-59185P57', note: 'Visit the bonsai village and try a hands-on session.' },
]

export const VIATOR_ENABLED = Boolean(VIATOR_MCID)

export function viatorUrl(url: string): string {
  if (!VIATOR_MCID) return url
  const u = new URL(url)
  u.searchParams.set('pid', VIATOR_PID)
  u.searchParams.set('mcid', VIATOR_MCID)
  u.searchParams.set('medium', 'link')
  u.searchParams.set('campaign', 'bonsai-collection')
  return u.toString()
}
