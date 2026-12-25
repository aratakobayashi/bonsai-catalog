// Amazon の商品を Supabase に同期する（GitHub Actions の daily-sync から。task=amazon-dry は書き込まずに確かめるだけ）
// Creators API の対象外（過去30日の売上が10件未満）のときは、何もせずに正常終了する
import { syncAmazonProducts } from '../../src/lib/amazon-sync'
import { amazonCredentialsReady } from '../../src/lib/amazon-creators'

async function main() {
  const dryRun = process.argv.includes('--dry-run')
  if (!amazonCredentialsReady()) {
    console.log('Amazon の Creators API の Secrets が未登録のため、同期を省きます')
    return
  }
  const s = await syncAmazonProducts({ dryRun })
  if (!s.eligible) {
    console.log(`::notice::${s.errors[0]}。同期を省きます`)
    return
  }
  console.log(`${dryRun ? '（確かめるだけ・保存なし）' : ''}categories=${s.processedCategories.length} fetched=${s.fetched} upserted=${s.upserted} skipped=${s.skipped} deactivated=${s.deactivated} failedRequests=${s.failedRequests}`)
  for (const line of s.sample) console.log(`- ${line}`)
  if (s.errors.length) console.log(`errors: ${s.errors.join(' / ')}`)
  if (!dryRun && s.upserted === 0 && s.failedRequests > 0) process.exit(1)
}

main().catch(error => {
  console.error(error instanceof Error ? error.message : error)
  process.exit(1)
})
