// 楽天の商品を Supabase に同期する（GitHub Actions から毎日実行。scripts/daily/README.md）
// 1回の同期は約40秒で区切られる（Vercel の時間制限に合わせた作り）ため、残りのカテゴリがなくなるまで繰り返す
import { syncRakutenProducts } from '../../src/lib/rakuten-sync'
import { getSupabaseAdmin } from '../../src/lib/supabase-admin'

const MAX_ROUNDS = 6

async function main() {
  const startedAt = new Date().toISOString()
  let upserted = 0
  let failedRounds = 0
  // この実行で同期したカテゴリ（同じカテゴリを何度も回らず、全カテゴリを1度ずつ同期する）
  const done = new Set<string>()
  for (let round = 1; round <= MAX_ROUNDS; round++) {
    const summary = await syncRakutenProducts({ skip: done })
    summary.processedCategories.forEach(slug => done.add(slug))
    upserted += summary.upserted
    console.log(`round ${round}: processed=${summary.processedCategories.join(',')} fetched=${summary.fetched} upserted=${summary.upserted} deactivated=${summary.deactivated} remaining=${summary.remainingCategories}`)
    if (summary.errors.length) console.log(`  errors: ${summary.errors.slice(0, 5).join(' / ')}`)
    if (!summary.ok && summary.upserted === 0) failedRounds++
    if (summary.remainingCategories === 0) break
  }
  console.log(`total upserted=${upserted}`)
  if (failedRounds > 0 && upserted === 0) process.exit(1)
  if (upserted > 0) await hideDeletedItems(startedAt)
}

// 今回の同期の検索結果に出なかった、掲載中の楽天の商品は、商品ページが残っているかを開いて確かめる。
// 楽天で削除された商品（ページが 404）はすぐ非表示にする（ふだんは10日間見えなかったら非表示にするため、
// その間、削除済みの商品へのリンクが残っていた。2026-12 の確認で約1,300件中11件）
// 404 のときだけ外す（時間切れ・503 などは、一時的なことがあるので何もしない）
async function hideDeletedItems(since: string) {
  const supabase = getSupabaseAdmin()
  if (!supabase) return
  const { data, error } = await supabase
    .from('products')
    .select('id, rakuten_url')
    .eq('source', 'rakuten')
    .eq('is_active', true)
    .lt('last_synced_at', since)
    .limit(2000)
  if (error || !data) {
    console.log(`deleted check: skipped (${error?.message ?? 'no data'})`)
    return
  }
  const gone: string[] = []
  // rakuten_url はアフィリエイトのリンク（hb.afl.rakuten.co.jp）。開くとクリックとして数えられるため、
  // リンクの中の商品ページ（pc=）を直接開く
  const itemPage = (url: unknown): string | null => {
    if (typeof url !== 'string') return null
    try {
      const u = new URL(url)
      const page = u.hostname === 'hb.afl.rakuten.co.jp' ? u.searchParams.get('pc') ?? '' : url
      return /^https:\/\/item\.rakuten\.co\.jp\/[^/]+\/[^/]+/.test(page) ? page : null
    } catch {
      return null
    }
  }
  const queue = data.map(r => ({ id: r.id as string, page: itemPage(r.rakuten_url) })).filter((r): r is { id: string; page: string } => !!r.page)
  const worker = async () => {
    for (let row = queue.shift(); row; row = queue.shift()) {
      try {
        const res = await fetch(row.page, { redirect: 'follow', signal: AbortSignal.timeout(20000) })
        if (res.status === 404) gone.push(row.id)
        await res.body?.cancel()
      } catch {
        // 時間切れなどは判断しない
      }
      await new Promise(r => setTimeout(r, 300))
    }
  }
  await Promise.all([worker(), worker(), worker(), worker()])
  if (gone.length > 0) {
    const { error: updateError } = await supabase.from('products').update({ is_active: false }).in('id', gone)
    if (updateError) console.log(`deleted check: update failed (${updateError.message})`)
  }
  console.log(`deleted check: checked=${data.length} hidden=${gone.length}`)
}

main().catch(error => {
  console.error(error instanceof Error ? error.message : error)
  process.exit(1)
})
