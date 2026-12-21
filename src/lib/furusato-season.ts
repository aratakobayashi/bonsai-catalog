// ふるさと納税の時期の案内を出す時期（日本時間）。12月は年末の締め切り、1月1日〜10日はワンストップ特例の申請
export type FurusatoNoticeMode = 'deadline' | 'onestop'

export function furusatoNoticeMode(now: Date): FurusatoNoticeMode | null {
  const jst = new Date(now.getTime() + 9 * 3600e3)
  const m = jst.getUTCMonth() + 1
  const d = jst.getUTCDate()
  if (m === 12) return 'deadline'
  if (m === 1 && d <= 10) return 'onestop'
  return null
}
