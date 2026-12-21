import { FurusatoDeadlineView } from '@/components/furusato/FurusatoDeadlineView'

// 年末の締め切りの案内（12月に作ったページだけ）。サイトは12月25日・1月1日などに作り直す（switch-rebuild.yml）ので、
// 1月になれば消える。作り直しの前に見られても、画面側（FurusatoDeadlineView）で12月でなければ消す
export function isFurusatoDeadlineSeason(now = new Date()) {
  return new Date(now.getTime() + 9 * 3600e3).getUTCMonth() === 11
}

export function FurusatoDeadline(props: { className?: string; compact?: boolean }) {
  if (!isFurusatoDeadlineSeason()) return null
  return <FurusatoDeadlineView {...props} />
}
