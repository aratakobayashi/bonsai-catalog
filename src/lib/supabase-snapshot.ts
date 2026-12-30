// Supabase の表の写し（src/data/db/*.json）から、PostgREST の読み取りに答える（ビルド専用）
// サイトの作り直しのたびにデータベースを読むと、無料枠の通信量（Egress）を使い切ってしまうため、
// 楽天の同期などのあと（.github/workflows/daily-sync.yml）に表をファイルへ書き出し、ビルドはそのファイルを読む。
// 書き出しは scripts/daily/export-db.mjs。読み取り権限（RLS・列の権限）は書き出しの側で合わせてある。
//
// 対応しているのは、このサイトが使っている書き方だけ：
//   select（* ・列名・別名・多対一の関連 alias:table!hint(cols)）、
//   eq・neq・gt・gte・lt・lte・like・ilike・is・in・cs（jsonb の配列）・not.〇〇・or=(...)、
//   order（複数列・nullsfirst/nullslast）、limit・offset、single・maybeSingle、count=exact、HEAD
// 対応していない書き方は UnsupportedQuery を投げる（呼び出し側がデータベースに読みに行く）

import { RETIRED_ARTICLES } from './retired-articles'

type Row = Record<string, unknown>

export class UnsupportedQuery extends Error {}

// 多対一の関連（埋め込み）：表 → 関連先の表 → 自分の側の列（関連先の id を指す）
const RELATIONS: Record<string, Record<string, string>> = {
  events: { gardens: 'garden_id' },
  articles: { article_categories: 'category_id' },
  event_articles: { articles: 'article_id', events: 'event_id' },
  garden_owner_info: { gardens: 'garden_id' },
  garden_products: { gardens: 'garden_id' },
}

export const SNAPSHOT_DIR_NAME = 'src/data/db'

type NodeModules = { fs: typeof import('fs'); path: typeof import('path') }
let nodeModules: NodeModules | null = null
function node(): NodeModules {
  if (!nodeModules) {
    // ブラウザ用のバンドルに fs が入らないよう、Node の require は実行するときに読み込む
    // eslint-disable-next-line no-eval
    const req = eval('require') as NodeRequire
    nodeModules = { fs: req('fs'), path: req('path') }
  }
  return nodeModules
}

export function snapshotDir(): string {
  return node().path.join(process.cwd(), SNAPSHOT_DIR_NAME)
}

export function hasSnapshot(): boolean {
  try {
    return node().fs.existsSync(node().path.join(snapshotDir(), '_meta.json'))
  } catch {
    return false
  }
}

// 書き出しのときにデータベースになかった表（まだ作っていない表など）。読み取りには「表がない」と答える
let missingTables: Set<string> | null = null
function missing(): Set<string> {
  if (!missingTables) {
    try {
      const meta = JSON.parse(node().fs.readFileSync(node().path.join(snapshotDir(), '_meta.json'), 'utf8')) as { missing?: string[] }
      missingTables = new Set(meta.missing ?? [])
    } catch {
      missingTables = new Set()
    }
  }
  return missingTables
}

const tables = new Map<string, Row[] | null>()
function loadTable(name: string): Row[] | null {
  if (!/^[a-z_][a-z0-9_]*$/.test(name)) return null
  if (!tables.has(name)) {
    const file = node().path.join(snapshotDir(), `${name}.json`)
    try {
      const rows = JSON.parse(node().fs.readFileSync(file, 'utf8')) as Row[]
      // 別の記事にまとめた記事は、写しから外す（src/lib/retired-articles.ts）
      tables.set(name, name === 'articles' ? rows.filter(row => !(typeof row.slug === 'string' && row.slug in RETIRED_ARTICLES)) : rows)
    } catch {
      tables.set(name, null)
    }
  }
  return tables.get(name) ?? null
}

// ---- 値の比べ方 ----

const isNumeric = (s: string) => /^-?\d+(\.\d+)?$/.test(s)

function asText(value: unknown): string {
  if (value === null || value === undefined) return ''
  if (typeof value === 'object') return JSON.stringify(value)
  return String(value)
}

// 行の値と、URL に書かれた値（文字列）を比べる。数値どうしは数として、それ以外は文字列として比べる
function compare(value: unknown, raw: string): number {
  if (typeof value === 'number' && isNumeric(raw)) return value - Number(raw)
  const text = asText(value)
  return text < raw ? -1 : text > raw ? 1 : 0
}

function equals(value: unknown, raw: string): boolean {
  if (typeof value === 'boolean') return String(value) === raw
  if (typeof value === 'number') return isNumeric(raw) && value === Number(raw)
  return asText(value) === raw
}

function likeToRegExp(pattern: string, insensitive: boolean): RegExp {
  let source = ''
  for (const ch of pattern) {
    if (ch === '%' || ch === '*') source += '.*'
    else if (ch === '_') source += '.'
    else source += ch.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  }
  return new RegExp(`^${source}$`, insensitive ? 'is' : 's')
}

// in.(a,"b c",d) や or=(...) の中身を、かっこ・引用符の外のカンマで分ける
function splitTopLevel(text: string): string[] {
  const parts: string[] = []
  let depth = 0
  let quoted = false
  let current = ''
  for (let i = 0; i < text.length; i++) {
    const ch = text[i]
    if (ch === '\\' && quoted) {
      current += ch + (text[i + 1] ?? '')
      i++
      continue
    }
    if (ch === '"') quoted = !quoted
    else if (!quoted && (ch === '(' || ch === '[' || ch === '{')) depth++
    else if (!quoted && (ch === ')' || ch === ']' || ch === '}')) depth--
    if (ch === ',' && depth === 0 && !quoted) {
      parts.push(current)
      current = ''
    } else {
      current += ch
    }
  }
  parts.push(current)
  return parts
}

const unquote = (s: string) => (s.startsWith('"') && s.endsWith('"') ? s.slice(1, -1).replace(/\\(.)/g, '$1') : s)

type Predicate = (row: Row) => boolean

// 「演算子.値」（not. も含む）を、行を判定する関数にする
function operatorPredicate(column: string, expression: string): Predicate {
  if (column.includes('.') || column.includes('->')) throw new UnsupportedQuery(`列の書き方: ${column}`)
  if (expression.startsWith('not.')) {
    const inner = operatorPredicate(column, expression.slice(4))
    return row => !inner(row)
  }
  const dot = expression.indexOf('.')
  if (dot < 0) throw new UnsupportedQuery(`条件の書き方: ${column}=${expression}`)
  const op = expression.slice(0, dot)
  const raw = expression.slice(dot + 1)
  switch (op) {
    case 'eq':
      return row => row[column] !== null && row[column] !== undefined && equals(row[column], raw)
    case 'neq':
      return row => row[column] !== null && row[column] !== undefined && !equals(row[column], raw)
    case 'gt':
      return row => row[column] !== null && row[column] !== undefined && compare(row[column], raw) > 0
    case 'gte':
      return row => row[column] !== null && row[column] !== undefined && compare(row[column], raw) >= 0
    case 'lt':
      return row => row[column] !== null && row[column] !== undefined && compare(row[column], raw) < 0
    case 'lte':
      return row => row[column] !== null && row[column] !== undefined && compare(row[column], raw) <= 0
    case 'like':
    case 'ilike': {
      const re = likeToRegExp(raw, op === 'ilike')
      return row => row[column] !== null && row[column] !== undefined && re.test(asText(row[column]))
    }
    case 'is': {
      const v = raw.toLowerCase()
      if (v === 'null') return row => row[column] === null || row[column] === undefined
      if (v === 'true') return row => row[column] === true
      if (v === 'false') return row => row[column] === false
      throw new UnsupportedQuery(`is の値: ${raw}`)
    }
    case 'in': {
      if (!raw.startsWith('(') || !raw.endsWith(')')) throw new UnsupportedQuery(`in の値: ${raw}`)
      const values = splitTopLevel(raw.slice(1, -1)).map(unquote)
      return row => row[column] !== null && row[column] !== undefined && values.some(v => equals(row[column], v))
    }
    case 'cs': {
      // jsonb・配列の「含む」。["a"] の形（JSON）と {a,b} の形（Postgres の配列）を受け付ける
      let wanted: unknown[]
      if (raw.startsWith('[')) wanted = JSON.parse(raw) as unknown[]
      else if (raw.startsWith('{') && raw.endsWith('}')) wanted = splitTopLevel(raw.slice(1, -1)).map(unquote)
      else throw new UnsupportedQuery(`cs の値: ${raw}`)
      return row => {
        const value = row[column]
        if (!Array.isArray(value)) return false
        return wanted.every(w => value.some(v => JSON.stringify(v) === JSON.stringify(w)))
      }
    }
    default:
      throw new UnsupportedQuery(`演算子: ${op}`)
  }
}

// or=(a.eq.1,b.ilike.%x%) の中身
function orPredicate(body: string): Predicate {
  if (!body.startsWith('(') || !body.endsWith(')')) throw new UnsupportedQuery(`or の書き方: ${body}`)
  const parts = splitTopLevel(body.slice(1, -1)).map(part => {
    if (/^(and|or|not\.and|not\.or)\(/.test(part)) throw new UnsupportedQuery(`入れ子の条件: ${part}`)
    const dot = part.indexOf('.')
    if (dot < 0) throw new UnsupportedQuery(`or の条件: ${part}`)
    return operatorPredicate(part.slice(0, dot), part.slice(dot + 1))
  })
  return row => parts.some(p => p(row))
}

// ---- 並べ替え ----

interface OrderTerm {
  column: string
  desc: boolean
  nullsFirst: boolean
}

function parseOrder(value: string): OrderTerm[] {
  return value.split(',').map(term => {
    const [column, ...mods] = term.split('.')
    if (!column || column.includes('->')) throw new UnsupportedQuery(`order の書き方: ${term}`)
    const desc = mods.includes('desc')
    // PostgreSQL の既定：昇順は null が最後、降順は null が最初
    const nullsFirst = mods.includes('nullsfirst') ? true : mods.includes('nullslast') ? false : desc
    return { column, desc, nullsFirst }
  })
}

function orderValue(a: unknown, b: unknown): number {
  if (typeof a === 'number' && typeof b === 'number') return a - b
  if (typeof a === 'boolean' && typeof b === 'boolean') return Number(a) - Number(b)
  const x = asText(a)
  const y = asText(b)
  return x < y ? -1 : x > y ? 1 : 0
}

function sortRows(rows: Row[], terms: OrderTerm[]): Row[] {
  return rows
    .map((row, index) => ({ row, index }))
    .sort((p, q) => {
      for (const t of terms) {
        const a = p.row[t.column]
        const b = q.row[t.column]
        const aNull = a === null || a === undefined
        const bNull = b === null || b === undefined
        if (aNull || bNull) {
          if (aNull && bNull) continue
          return aNull === t.nullsFirst ? -1 : 1
        }
        const c = orderValue(a, b)
        if (c !== 0) return t.desc ? -c : c
      }
      return p.index - q.index
    })
    .map(x => x.row)
}

// ---- 列の選び方（select） ----

interface SelectItem {
  kind: 'all' | 'column' | 'embed'
  name?: string // 列名・関連先の表
  alias?: string
  children?: SelectItem[]
}

function parseSelect(text: string): SelectItem[] {
  if (!text) return [{ kind: 'all' }]
  return splitTopLevel(text).filter(Boolean).map(part => {
    if (part === '*') return { kind: 'all' } as SelectItem
    let alias: string | undefined
    let rest = part
    const colon = rest.indexOf(':')
    const paren = rest.indexOf('(')
    if (colon > 0 && (paren < 0 || colon < paren) && rest[colon + 1] !== ':') {
      alias = rest.slice(0, colon)
      rest = rest.slice(colon + 1)
    }
    if (rest.includes('::') || rest.includes('->')) throw new UnsupportedQuery(`select の書き方: ${part}`)
    const open = rest.indexOf('(')
    if (open >= 0) {
      if (!rest.endsWith(')')) throw new UnsupportedQuery(`select の書き方: ${part}`)
      const head = rest.slice(0, open)
      const name = head.split('!')[0]
      return { kind: 'embed', name, alias, children: parseSelect(rest.slice(open + 1, -1)) } as SelectItem
    }
    return { kind: 'column', name: rest, alias } as SelectItem
  })
}

function project(table: string, row: Row, items: SelectItem[]): Row {
  const out: Row = {}
  for (const item of items) {
    if (item.kind === 'all') Object.assign(out, row)
    else if (item.kind === 'column') out[item.alias ?? item.name!] = row[item.name!] ?? null
  }
  for (const item of items) {
    if (item.kind !== 'embed') continue
    const target = item.name!
    const local = RELATIONS[table]?.[target]
    if (!local) throw new UnsupportedQuery(`関連: ${table} → ${target}`)
    const related = loadTable(target)
    if (!related) throw new UnsupportedQuery(`関連先の表の写しがありません: ${target}`)
    const key = row[local]
    const match = key === null || key === undefined ? undefined : related.find(r => r.id === key)
    out[item.alias ?? target] = match ? project(target, match, item.children!) : null
  }
  return out
}

// ---- 応答 ----

export interface SnapshotResponse {
  status: number
  headers: Record<string, string>
  body: string
}

const json = (status: number, body: unknown, headers: Record<string, string> = {}): SnapshotResponse => ({
  status,
  headers: { 'content-type': 'application/json; charset=utf-8', ...headers },
  body: JSON.stringify(body),
})

const RESERVED = new Set(['select', 'order', 'limit', 'offset', 'or', 'and', 'columns', 'on_conflict'])

// GET・HEAD の読み取りに答える。写しのない表や、対応していない書き方は UnsupportedQuery を投げる
export function answerFromSnapshot(method: string, url: string, headers: Headers): SnapshotResponse {
  const u = new URL(url)
  const match = u.pathname.match(/\/rest\/v1\/([a-z_][a-z0-9_]*)$/)
  if (!match) throw new UnsupportedQuery(`パス: ${u.pathname}`)
  const table = match[1]
  if (missing().has(table)) {
    return json(404, { code: 'PGRST205', details: null, hint: null, message: `Could not find the table 'public.${table}' in the schema cache` })
  }
  const rows = loadTable(table)
  if (!rows) throw new UnsupportedQuery(`表の写しがありません: ${table}`)

  const predicates: Predicate[] = []
  let order: OrderTerm[] = []
  let limit: number | undefined
  let offset = 0
  for (const [key, value] of u.searchParams.entries()) {
    if (key === 'select') continue
    if (key === 'order') order = parseOrder(value)
    else if (key === 'limit') limit = Number(value)
    else if (key === 'offset') offset = Number(value)
    else if (key === 'or') predicates.push(orPredicate(value))
    else if (RESERVED.has(key) || key.includes('.')) throw new UnsupportedQuery(`パラメーター: ${key}`)
    else predicates.push(operatorPredicate(key, value))
  }
  const range = headers.get('range')
  if (range) {
    const m = range.match(/^(\d+)-(\d+)?$/)
    if (!m) throw new UnsupportedQuery(`Range: ${range}`)
    offset = Number(m[1])
    if (m[2] !== undefined) limit = Number(m[2]) - offset + 1
  }

  let result = rows.filter(row => predicates.every(p => p(row)))
  const total = result.length
  if (order.length) result = sortRows(result, order)
  result = result.slice(offset, limit === undefined ? undefined : offset + limit)

  const items = parseSelect(u.searchParams.get('select') ?? '*')
  const data = result.map(row => project(table, row, items))

  const wantsCount = /count=exact/.test(headers.get('prefer') ?? '')
  const contentRange = `${data.length ? `${offset}-${offset + data.length - 1}` : '*'}/${wantsCount ? total : '*'}`

  if ((headers.get('accept') ?? '').includes('application/vnd.pgrst.object+json')) {
    if (data.length !== 1) {
      return json(406, {
        code: 'PGRST116',
        details: `The result contains ${data.length} rows`,
        hint: null,
        message: 'JSON object requested, multiple (or no) rows returned',
      }, { 'content-range': contentRange })
    }
    return method === 'HEAD' ? { status: 200, headers: { 'content-range': contentRange }, body: '' } : json(200, data[0], { 'content-range': contentRange })
  }
  if (method === 'HEAD') return { status: 200, headers: { 'content-range': contentRange }, body: '' }
  return json(200, data, { 'content-range': contentRange })
}
