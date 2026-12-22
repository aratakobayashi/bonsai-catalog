// サイトが読む Supabase の表を、ファイル（src/data/db/*.json）に書き出す
// サイトの作り直し（Cloudflare Pages）はこの写しを読み、データベースには読みに行かない（src/lib/supabase-snapshot.ts）。
// 作り直しのたびにデータベースを読むと、無料枠の通信量（Egress）を使い切ってしまうため。
// 楽天の同期・盆栽園やイベントのデータの反映のあと（.github/workflows/daily-sync.yml）に実行する。
//
// 読み取り権限は、サイトが使う公開用のキー（anon）で読めるものに合わせる：
//   garden_owner_info は公開している列だけ、garden_products は公開中（published）のものだけ
// 必要な環境変数：NEXT_PUBLIC_SUPABASE_URL・SUPABASE_SERVICE_ROLE_KEY（キーはログに出さない）
import { mkdirSync, readFileSync, renameSync, rmSync, writeFileSync, existsSync, readdirSync } from 'fs'
import path from 'path'

const url = process.env.NEXT_PUBLIC_SUPABASE_URL
const key = process.env.SUPABASE_SERVICE_ROLE_KEY
if (!url || !key) {
  console.log('Supabase の設定がないため、書き出しを省きます')
  process.exit(0)
}

const OUT = path.join(process.cwd(), 'src/data/db')
const PAGE = 1000

// 表ごとの読み方（select は列、filter は PostgREST の条件、order は並び。並びを決めておくと、変わった行だけが差分になる）
const TABLES = [
  { name: 'products', select: '*', order: 'id.asc', min: 1000 },
  { name: 'gardens', select: '*', order: 'id.asc', min: 50 },
  { name: 'events', select: '*', order: 'id.asc', min: 10 },
  { name: 'event_articles', select: '*', order: 'id.asc' },
  { name: 'articles', select: '*', order: 'id.asc', min: 10 },
  { name: 'article_categories', select: '*', order: 'id.asc' },
  { name: 'article_tags', select: '*', order: 'id.asc' },
  {
    name: 'garden_owner_info',
    select: 'garden_id,description,business_hours,closed_days,visit_info,access_info,parking_info,phone,website_url,shop_url,instagram_url,taiken_info,photos,updated_at',
    order: 'garden_id.asc',
  },
  { name: 'garden_products', select: '*', filter: 'published=eq.true', order: 'id.asc' },
]

async function readTable(table) {
  const rows = []
  for (let from = 0; ; from += PAGE) {
    const query = `select=${encodeURIComponent(table.select)}&order=${table.order}${table.filter ? `&${table.filter}` : ''}`
    const res = await fetch(`${url}/rest/v1/${table.name}?${query}`, {
      headers: { apikey: key, Authorization: `Bearer ${key}`, Range: `${from}-${from + PAGE - 1}` },
    })
    if (res.status === 404) {
      const body = await res.json().catch(() => ({}))
      if (body.code === 'PGRST205' || body.code === '42P01') return null // まだ作っていない表
      throw new Error(`${table.name}: http 404 ${body.code ?? ''}`)
    }
    if (!res.ok) {
      const body = await res.text().catch(() => '')
      throw new Error(`${table.name}: http ${res.status} ${body.slice(0, 160)}`)
    }
    const page = await res.json()
    rows.push(...page)
    if (page.length < PAGE) return rows
  }
}

// 1行ずつ改行した JSON（変わった行だけが差分になるように）
const toJson = rows => (rows.length ? `[\n${rows.map(r => JSON.stringify(r)).join(',\n')}\n]\n` : '[]\n')

const tmp = `${OUT}.tmp-${process.pid}`
rmSync(tmp, { recursive: true, force: true })
mkdirSync(tmp, { recursive: true })

const counts = {}
const missing = []
try {
  for (const table of TABLES) {
    const rows = await readTable(table)
    if (rows === null) {
      missing.push(table.name)
      console.log(`${table.name}: 表がありません`)
      continue
    }
    // 件数が極端に少ないときは、読み取りの失敗とみなして書き出さない（空のサイトを作らないため）
    if (table.min && rows.length < table.min) throw new Error(`${table.name}: ${rows.length}件しかありません（${table.min}件未満）`)
    writeFileSync(path.join(tmp, `${table.name}.json`), toJson(rows))
    counts[table.name] = rows.length
    console.log(`${table.name}: ${rows.length}件`)
  }
} catch (error) {
  rmSync(tmp, { recursive: true, force: true })
  console.error(`::error::書き出しに失敗しました（いまの写しはそのまま残します）: ${String(error.message ?? error).slice(0, 300)}`)
  process.exit(1)
}

// 書き出した日時は、中身が変わったときだけ更新する（変わらなければファイルを書き換えず、コミットもしない）
let changed = !existsSync(path.join(OUT, '_meta.json'))
for (const file of readdirSync(tmp)) {
  const before = existsSync(path.join(OUT, file)) ? readFileSync(path.join(OUT, file), 'utf8') : null
  if (before !== readFileSync(path.join(tmp, file), 'utf8')) changed = true
}
if (existsSync(OUT)) {
  for (const file of readdirSync(OUT)) {
    if (file !== '_meta.json' && !existsSync(path.join(tmp, file))) changed = true
  }
}
if (!changed) {
  rmSync(tmp, { recursive: true, force: true })
  console.log('変更はありませんでした')
  process.exit(0)
}
writeFileSync(path.join(tmp, '_meta.json'), `${JSON.stringify({ exportedAt: new Date().toISOString(), tables: counts, missing }, null, 1)}\n`)
rmSync(OUT, { recursive: true, force: true })
renameSync(tmp, OUT)
console.log('src/data/db に書き出しました')
