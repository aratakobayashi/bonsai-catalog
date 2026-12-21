import { FurusatoDeadlineView } from '@/components/furusato/FurusatoDeadlineView'
import { furusatoNoticeMode } from '@/lib/furusato-season'

// ふるさと納税の時期の案内。12月は「今年の控除になる寄付は12月31日まで」、1月1日〜10日は「ワンストップ特例の申請は1月10日必着」。
// サイトは1月1日・1月11日・12月の切り替え日に作り直す（.github/workflows/switch-rebuild.yml）ので、時期を過ぎれば消える。
// 作り直しの前に見られても、画面側（FurusatoDeadlineView）で時期でなければ消す
export function isFurusatoDeadlineSeason(now = new Date()) {
  return furusatoNoticeMode(now) !== null
}

export function FurusatoDeadline(props: { className?: string; compact?: boolean }) {
  const mode = furusatoNoticeMode(new Date())
  if (!mode) return null
  // 商品一覧などの小さな表示（compact）は年末の締め切りだけ。ワンストップ特例はふるさと納税のページだけに出す
  if (props.compact && mode !== 'deadline') return null
  return <FurusatoDeadlineView {...props} mode={mode} />
}
