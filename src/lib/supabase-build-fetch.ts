// ビルド中の Supabase の読み取りを、ディスクにためて使い回す fetch
// next build は複数の作業プロセスでページを作るため、そのままだと同じ商品・園・イベントの一覧をプロセスの数だけ読み直し、
// Supabase の通信量（無料枠の Egress）を使い切ってしまう。ビルドのたびに作る一時フォルダ（package.json の build で
// SUPABASE_BUILD_CACHE に渡す）に結果を保存し、同じ読み取りは2回目からファイルを返す。
// ・GET（読み取り）だけ。書き込みや、環境変数がないとき（開発中・ブラウザ・同期の処理）はふつうの fetch
// ・成功した応答だけ保存する（失敗は保存せず、次の読み取りでやり直す）
// ・ブラウザ用のバンドルに fs などが入らないよう、Node の require はサーバーで実行するときだけ読み込む
// ・SUPABASE_SOURCE=snapshot で表の写し（src/data/db/*.json）があれば、データベースには読みに行かず写しから答える
//   （src/lib/supabase-snapshot.ts）。写しで答えられない読み取りだけ、上のしくみでデータベースに読みに行く
// ・SUPABASE_REQUEST_LOG にファイルを指定すると、ビルド中の読み取りを1行ずつ書き残す（写しの答えの確かめ用）

import { UnsupportedQuery, answerFromSnapshot, hasSnapshot } from './supabase-snapshot'

type NodeModules = {
  fs: typeof import('fs')
  path: typeof import('path')
  crypto: typeof import('crypto')
}

let nodeModules: NodeModules | null = null
function node(): NodeModules {
  if (!nodeModules) {
    // eslint-disable-next-line no-eval
    const req = eval('require') as NodeRequire
    nodeModules = { fs: req('fs'), path: req('path'), crypto: req('crypto') }
  }
  return nodeModules
}

// 保存する応答ヘッダー（件数の Content-Range と種類だけ。圧縮・長さのヘッダーは本文を展開して保存するため外す）
const KEEP_HEADERS = ['content-type', 'content-range', 'content-profile']
// ほかのプロセスが同じ読み取りをしているときに、結果ができるのを待つ時間
const LOCK_WAIT_MS = 90_000
const LOCK_POLL_MS = 200

const inflight = new Map<string, Promise<{ status: number; headers: Record<string, string>; body: string } | null>>()
const sleep = (ms: number) => new Promise(resolve => setTimeout(resolve, ms))

function requestUrl(input: RequestInfo | URL): string {
  if (typeof input === 'string') return input
  if (input instanceof URL) return input.href
  return input.url
}

function readCached(file: string) {
  try {
    return JSON.parse(node().fs.readFileSync(file, 'utf8')) as { status: number; headers: Record<string, string>; body: string }
  } catch {
    return null
  }
}

async function fetchAndStore(dir: string, file: string, input: RequestInfo | URL, init?: RequestInit) {
  const { fs } = node()
  const lock = `${file}.lock`
  let haveLock = false
  try {
    fs.closeSync(fs.openSync(lock, 'wx'))
    haveLock = true
  } catch {
    // ほかのプロセスが読み取り中。結果ができるのを待つ（待ちきれなければ自分で読む）
    for (let waited = 0; waited < LOCK_WAIT_MS; waited += LOCK_POLL_MS) {
      await sleep(LOCK_POLL_MS)
      const cached = readCached(file)
      if (cached) return cached
      if (!fs.existsSync(lock)) break
    }
  }
  try {
    const res = await fetch(input, init)
    if (!res.ok) return null
    const body = await res.text()
    const headers: Record<string, string> = {}
    for (const name of KEEP_HEADERS) {
      const value = res.headers.get(name)
      if (value !== null) headers[name] = value
    }
    const entry = { status: res.status, headers, body }
    const tmp = `${file}.${process.pid}.tmp`
    fs.mkdirSync(dir, { recursive: true })
    fs.writeFileSync(tmp, JSON.stringify(entry))
    fs.renameSync(tmp, file)
    return entry
  } finally {
    if (haveLock) {
      try { fs.unlinkSync(lock) } catch { /* 消えていてもよい */ }
    }
  }
}

let snapshotReady: boolean | null = null
const warned = new Set<string>()

function logRequest(method: string, url: string, headers: Headers, source: string) {
  const file = process.env.SUPABASE_REQUEST_LOG
  if (!file) return
  const picked: Record<string, string> = {}
  for (const name of ['range', 'prefer', 'accept']) {
    const value = headers.get(name)
    if (value !== null) picked[name] = value
  }
  try {
    node().fs.appendFileSync(file, `${JSON.stringify({ method, url, headers: picked, source })}\n`)
  } catch {
    // 書き残せなくてもビルドは続ける
  }
}

export const supabaseFetch: typeof fetch = async (input, init) => {
  const server = typeof window === 'undefined'
  const method = (init?.method || (typeof input === 'object' && 'method' in input ? input.method : 'GET') || 'GET').toUpperCase()
  const headers = new Headers(init?.headers)

  if (server && process.env.SUPABASE_SOURCE === 'snapshot' && (method === 'GET' || method === 'HEAD')) {
    if (snapshotReady === null) snapshotReady = hasSnapshot()
    if (snapshotReady) {
      const url = requestUrl(input)
      try {
        const answer = answerFromSnapshot(method, url, headers)
        logRequest(method, url, headers, 'snapshot')
        return new Response(method === 'HEAD' ? null : answer.body, { status: answer.status, headers: answer.headers })
      } catch (error) {
        if (!(error instanceof UnsupportedQuery)) throw error
        const path = new URL(url).pathname
        if (!warned.has(error.message)) {
          warned.add(error.message)
          console.warn(`[supabase-snapshot] 写しで答えられないためデータベースに読みに行きます（${path}）: ${error.message}`)
        }
        logRequest(method, url, headers, 'network')
      }
    }
  }

  const dir = server ? process.env.SUPABASE_BUILD_CACHE : undefined
  if (!dir || method !== 'GET') return fetch(input, init)

  const key = [requestUrl(input), headers.get('range'), headers.get('prefer'), headers.get('accept'), headers.get('accept-profile')].join('\n')
  const { path, crypto } = node()
  const file = path.join(dir, `${crypto.createHash('sha1').update(key).digest('hex')}.json`)

  let entry = readCached(file)
  if (!entry) {
    let pending = inflight.get(file)
    if (!pending) {
      pending = fetchAndStore(dir, file, input, init).finally(() => inflight.delete(file))
      inflight.set(file, pending)
    }
    entry = await pending
  }
  // 保存できなかった（失敗した）読み取りは、ふつうに読み直して結果をそのまま返す
  if (!entry) return fetch(input, init)
  return new Response(entry.body, { status: entry.status, headers: entry.headers })
}
