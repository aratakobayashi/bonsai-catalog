// データベースの写し（src/data/db）の答えが、本物のデータベースの答えと同じかを確かめる（何も変えない。キーはログに出さない）
// ビルド中の読み取りの記録（SUPABASE_REQUEST_LOG）を1件ずつ、写しと本物の両方に聞いて比べる。
// 必要な環境変数：SUPABASE_REQUEST_LOG・NEXT_PUBLIC_SUPABASE_URL・SUPABASE_SERVICE_ROLE_KEY
import { readFileSync, writeFileSync, mkdirSync } from 'fs'
import { answerFromSnapshot, UnsupportedQuery } from '../../src/lib/supabase-snapshot'

type Logged = { method: string; url: string; headers: Record<string, string>; source: string }

const sortKeys = (v: unknown): unknown =>
  Array.isArray(v) ? v.map(sortKeys) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v as object).sort(([a], [b]) => a.localeCompare(b)).map(([k, x]) => [k, sortKeys(x)])) : v
const canon = (body: string) => { try { return JSON.stringify(sortKeys(JSON.parse(body || 'null'))) } catch { return body } }
const asSet = (body: string) => { try { const v = JSON.parse(body || 'null'); return Array.isArray(v) ? JSON.stringify(v.map(x => JSON.stringify(sortKeys(x))).sort()) : canon(body) } catch { return body } }
const total = (range: string | null) => range?.split('/')[1] ?? null

async function main() {
  const base = process.env.NEXT_PUBLIC_SUPABASE_URL!
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY!
  const lines = readFileSync(process.env.SUPABASE_REQUEST_LOG!, 'utf8').split('\n').filter(Boolean)
  const unique = new Map<string, Logged>()
  for (const line of lines) {
    const r = JSON.parse(line) as Logged
    unique.set(JSON.stringify([r.method, new URL(r.url).pathname + new URL(r.url).search, r.headers]), r)
  }
  const result = { requests: lines.length, unique: unique.size, network: 0, same: 0, orderOnly: 0, different: [] as unknown[] }
  for (const r of unique.values()) {
    const u = new URL(r.url)
    const path = u.pathname + u.search
    if (r.source === 'network') result.network++
    let mine
    try {
      mine = answerFromSnapshot(r.method, `${base}${path}`, new Headers(r.headers))
    } catch (e) {
      result.different.push({ path, reason: e instanceof UnsupportedQuery ? `写しで答えられない: ${e.message}` : String(e) })
      continue
    }
    const res = await fetch(`${base}${path}`, { method: r.method, headers: { ...r.headers, apikey: key, Authorization: `Bearer ${key}` } })
    const body = r.method === 'HEAD' ? '' : await res.text()
    const sameStatus = res.status === mine.status
    const sameCount = total(res.headers.get('content-range')) === total(mine.headers['content-range'] ?? null) || !/count=/.test(r.headers.prefer ?? '')
    if (sameStatus && sameCount && canon(body) === canon(mine.body)) result.same++
    else if (sameStatus && sameCount && asSet(body) === asSet(mine.body)) result.orderOnly++
    else result.different.push({ path, status: [res.status, mine.status], count: [res.headers.get('content-range'), mine.headers['content-range']], real: body.slice(0, 300), snapshot: mine.body.slice(0, 300) })
    await new Promise(x => setTimeout(x, 50))
  }
  console.log(JSON.stringify({ ...result, different: result.different.length }, null, 1))
  for (const d of result.different.slice(0, 40)) console.log(JSON.stringify(d))
  mkdirSync('analytics-out', { recursive: true })
  writeFileSync('analytics-out/snapshot-verify.json', JSON.stringify(result, null, 1))
}
main().catch(e => { console.error(String(e).slice(0, 300)); process.exit(1) })
