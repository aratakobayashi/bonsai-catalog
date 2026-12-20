// GA4 と Search Console の数字を取り出して、analytics-out/ に JSON と要約（summary.md）を書く。
// GitHub Actions（.github/workflows/analytics-report.yml）から毎週動かす。結果は Actions の成果物（artifact）として残る。
// 認証：Google Cloud のサービスアカウントの鍵（JSON）を、環境変数 GOOGLE_SA_KEY で受け取る（閲覧だけの権限）
// 外部のライブラリは使わない（Node の crypto で署名して、Google の公式 API を直接呼ぶ）
import { createSign } from 'node:crypto'
import { mkdirSync, writeFileSync } from 'node:fs'

const OUT = 'analytics-out'
const SITE_HOST = 'bonsai-collection.com'
const MEASUREMENT_ID = 'G-J9QM571RMN'

const key = JSON.parse(process.env.GOOGLE_SA_KEY || '{}')
if (!key.client_email || !key.private_key) {
  console.error('GOOGLE_SA_KEY が登録されていないか、形が正しくありません（サービスアカウントの鍵の JSON をそのまま登録してください）')
  process.exit(1)
}
console.log(`サービスアカウント：${key.client_email}`)

const b64url = s => Buffer.from(s).toString('base64url')

async function accessToken() {
  const now = Math.floor(Date.now() / 1000)
  const header = b64url(JSON.stringify({ alg: 'RS256', typ: 'JWT' }))
  const claim = b64url(JSON.stringify({
    iss: key.client_email,
    scope: 'https://www.googleapis.com/auth/analytics.readonly https://www.googleapis.com/auth/webmasters.readonly',
    aud: 'https://oauth2.googleapis.com/token',
    iat: now,
    exp: now + 3600,
  }))
  const signer = createSign('RSA-SHA256')
  signer.update(`${header}.${claim}`)
  const jwt = `${header}.${claim}.${signer.sign(key.private_key).toString('base64url')}`
  const res = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion: jwt }),
  })
  const data = await res.json()
  if (!res.ok) throw new Error(`Google の認証に失敗しました：${JSON.stringify(data)}`)
  return data.access_token
}

const token = await accessToken()
async function api(url, body) {
  const res = await fetch(url, {
    method: body ? 'POST' : 'GET',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
  })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(`${res.status} ${url.replace(/\?.*$/, '')}：${data.error?.message ?? JSON.stringify(data).slice(0, 300)}`)
  return data
}

const ymd = d => d.toISOString().slice(0, 10)
const daysAgo = n => ymd(new Date(Date.now() + 9 * 3600e3 - n * 86400e3))
mkdirSync(OUT, { recursive: true })
const save = (name, data) => writeFileSync(`${OUT}/${name}`, JSON.stringify(data, null, 1))
const problems = []
const summary = [`# 盆栽コレクションの数字（${daysAgo(0)} 取得）`, '']

// ── GA4 ─────────────────────────────────────────────
async function ga4PropertyId() {
  if (process.env.GA4_PROPERTY_ID) return process.env.GA4_PROPERTY_ID.replace(/\D/g, '')
  // 閲覧できるプロパティから、このサイトの測定IDを持つものを探す
  const sums = await api('https://analyticsadmin.googleapis.com/v1beta/accountSummaries?pageSize=200')
  const props = (sums.accountSummaries ?? []).flatMap(a => a.propertySummaries ?? []).map(p => p.property.split('/')[1])
  for (const id of props) {
    const streams = await api(`https://analyticsadmin.googleapis.com/v1beta/properties/${id}/dataStreams`).catch(() => ({}))
    if ((streams.dataStreams ?? []).some(s => s.webStreamData?.measurementId === MEASUREMENT_ID)) return id
  }
  if (props.length === 1) return props[0]
  throw new Error(`GA4 のプロパティが見つかりません（閲覧できるプロパティ：${props.join(', ') || 'なし'}）。GA4 にサービスアカウントを招待したか確かめてください`)
}

function rows(report) {
  const dims = (report.dimensionHeaders ?? []).map(h => h.name)
  const mets = (report.metricHeaders ?? []).map(h => h.name)
  return (report.rows ?? []).map(r => Object.fromEntries([
    ...dims.map((d, i) => [d, r.dimensionValues[i].value]),
    ...mets.map((m, i) => [m, Number(r.metricValues[i].value)]),
  ]))
}

try {
  const pid = await ga4PropertyId()
  console.log(`GA4 プロパティ：${pid}`)
  const run = body => api(`https://analyticsdata.googleapis.com/v1beta/properties/${pid}:runReport`, body).then(rows)
  const cur = { startDate: '28daysAgo', endDate: 'yesterday' }
  const prev = { startDate: '56daysAgo', endDate: '29daysAgo' }

  const totals = await run({ dateRanges: [cur, prev], metrics: [{ name: 'activeUsers' }, { name: 'sessions' }, { name: 'screenPageViews' }, { name: 'engagementRate' }] })
  save('ga4-totals.json', totals)
  const daily = await run({ dateRanges: [{ startDate: '90daysAgo', endDate: 'yesterday' }], dimensions: [{ name: 'date' }], metrics: [{ name: 'activeUsers' }, { name: 'sessions' }], orderBys: [{ dimension: { dimensionName: 'date' } }], limit: 100 })
  save('ga4-daily.json', daily)
  const pages = await run({ dateRanges: [cur], dimensions: [{ name: 'pagePath' }], metrics: [{ name: 'screenPageViews' }, { name: 'activeUsers' }, { name: 'userEngagementDuration' }], orderBys: [{ metric: { metricName: 'screenPageViews' }, desc: true }], limit: 300 })
  save('ga4-pages.json', pages)
  const channels = await run({ dateRanges: [cur, prev], dimensions: [{ name: 'sessionDefaultChannelGroup' }], metrics: [{ name: 'sessions' }], orderBys: [{ metric: { metricName: 'sessions' }, desc: true }] })
  save('ga4-channels.json', channels)
  const landing = await run({ dateRanges: [cur], dimensions: [{ name: 'landingPage' }, { name: 'sessionDefaultChannelGroup' }], metrics: [{ name: 'sessions' }], orderBys: [{ metric: { metricName: 'sessions' }, desc: true }], limit: 300 })
  save('ga4-landing.json', landing)
  const events = await run({ dateRanges: [cur, prev], dimensions: [{ name: 'eventName' }], metrics: [{ name: 'eventCount' }], orderBys: [{ metric: { metricName: 'eventCount' }, desc: true }], limit: 100 })
  save('ga4-events.json', events)
  const devices = await run({ dateRanges: [cur], dimensions: [{ name: 'deviceCategory' }], metrics: [{ name: 'sessions' }] })
  save('ga4-devices.json', devices)
  // 広告リンクのクリック：どのページから（click_place などはカスタム定義が登録されていれば取れる）
  const affPages = await run({ dateRanges: [cur], dimensions: [{ name: 'pagePath' }], metrics: [{ name: 'eventCount' }], dimensionFilter: { filter: { fieldName: 'eventName', stringFilter: { value: 'affiliate_click' } } }, orderBys: [{ metric: { metricName: 'eventCount' }, desc: true }], limit: 200 })
  save('ga4-affiliate-pages.json', affPages)
  // 通販ごと・日ごとの広告リンクのクリック（直近90日）と、Amazon のクリックが多い場所・ページ
  try {
    const byDay = await run({ dateRanges: [{ startDate: '90daysAgo', endDate: 'yesterday' }], dimensions: [{ name: 'date' }, { name: 'customEvent:shop' }], metrics: [{ name: 'eventCount' }], dimensionFilter: { filter: { fieldName: 'eventName', stringFilter: { value: 'affiliate_click' } } }, orderBys: [{ dimension: { dimensionName: 'date' } }], limit: 1000 })
    save('ga4-affiliate-daily.json', byDay)
    const amazonFilter = { andGroup: { expressions: [
      { filter: { fieldName: 'eventName', stringFilter: { value: 'affiliate_click' } } },
      { filter: { fieldName: 'customEvent:shop', stringFilter: { value: 'amazon' } } },
    ] } }
    save('ga4-amazon-place.json', await run({ dateRanges: [cur], dimensions: [{ name: 'customEvent:click_place' }], metrics: [{ name: 'eventCount' }], dimensionFilter: amazonFilter, orderBys: [{ metric: { metricName: 'eventCount' }, desc: true }], limit: 100 }))
    save('ga4-amazon-pages.json', await run({ dateRanges: [cur], dimensions: [{ name: 'pagePath' }], metrics: [{ name: 'eventCount' }], dimensionFilter: amazonFilter, orderBys: [{ metric: { metricName: 'eventCount' }, desc: true }], limit: 100 }))
  } catch (e) {
    problems.push(`GA4 の通販ごとのクリック：${e.message}`)
  }
  // 広告リンクのクリックの効果を見るための内訳（直近28日）
  try {
    const affFilter = { filter: { fieldName: 'eventName', stringFilter: { value: 'affiliate_click' } } }
    save('ga4-aff-page-shop.json', await run({ dateRanges: [cur], dimensions: [{ name: 'pagePath' }, { name: 'customEvent:shop' }], metrics: [{ name: 'eventCount' }], dimensionFilter: affFilter, orderBys: [{ metric: { metricName: 'eventCount' }, desc: true }], limit: 1000 }))
    save('ga4-aff-place-shop.json', await run({ dateRanges: [cur], dimensions: [{ name: 'customEvent:click_place' }, { name: 'customEvent:shop' }], metrics: [{ name: 'eventCount' }], dimensionFilter: affFilter, orderBys: [{ metric: { metricName: 'eventCount' }, desc: true }], limit: 300 }))
    save('ga4-aff-device.json', await run({ dateRanges: [cur], dimensions: [{ name: 'deviceCategory' }, { name: 'customEvent:shop' }], metrics: [{ name: 'eventCount' }], dimensionFilter: affFilter }))
    save('ga4-aff-channel.json', await run({ dateRanges: [cur], dimensions: [{ name: 'sessionDefaultChannelGroup' }], metrics: [{ name: 'eventCount' }], dimensionFilter: affFilter }))
    save('ga4-aff-users.json', await run({ dateRanges: [cur], metrics: [{ name: 'activeUsers' }, { name: 'eventCount' }], dimensionFilter: affFilter }))
    save('ga4-pages-all.json', await run({ dateRanges: [cur], dimensions: [{ name: 'pagePath' }], metrics: [{ name: 'screenPageViews' }, { name: 'sessions' }], orderBys: [{ metric: { metricName: 'screenPageViews' }, desc: true }], limit: 5000 }))
    save('ga4-channel-sessions.json', await run({ dateRanges: [cur], dimensions: [{ name: 'sessionDefaultChannelGroup' }, { name: 'deviceCategory' }], metrics: [{ name: 'sessions' }] }))
    save('ga4-card-click-pages.json', await run({ dateRanges: [cur], dimensions: [{ name: 'pagePath' }], metrics: [{ name: 'eventCount' }], dimensionFilter: { filter: { fieldName: 'eventName', stringFilter: { value: 'product_card_click' } } }, orderBys: [{ metric: { metricName: 'eventCount' }, desc: true }], limit: 300 }))
  } catch (e) {
    problems.push(`GA4 の広告リンクの内訳：${e.message}`)
  }
  // 盆栽体験の予約リンク（アソビュー・じゃらん／バリューコマース）：どの枠から・どのプランが押されたか
  let bookingRows = []
  const bookingFilter = { andGroup: { expressions: [
    { filter: { fieldName: 'eventName', stringFilter: { value: 'affiliate_click' } } },
    { filter: { fieldName: 'customEvent:shop', inListFilter: { values: ['asoview', 'jalan', 'valuecommerce'] } } },
  ] } }
  try {
    bookingRows = await run({ dateRanges: [cur], dimensions: [{ name: 'customEvent:click_place' }, { name: 'customEvent:shop' }, { name: 'pagePath' }], metrics: [{ name: 'eventCount' }, { name: 'activeUsers' }], dimensionFilter: bookingFilter, orderBys: [{ metric: { metricName: 'eventCount' }, desc: true }], limit: 300 })
    save('ga4-booking-place.json', bookingRows)
  } catch (e) {
    problems.push(`GA4 の体験予約リンクのクリック：${e.message}`)
  }
  try {
    save('ga4-booking-plan.json', await run({ dateRanges: [cur], dimensions: [{ name: 'customEvent:item_id' }, { name: 'customEvent:shop_name' }], metrics: [{ name: 'eventCount' }], dimensionFilter: bookingFilter, orderBys: [{ metric: { metricName: 'eventCount' }, desc: true }], limit: 100 }))
  } catch (e) {
    problems.push('GA4 のカスタム定義「item_id」「shop_name」が未登録のため、体験予約リンクのプラン別のクリックは取れませんでした')
  }
  for (const dim of ['click_place', 'shop']) {
    try {
      const r = await run({ dateRanges: [cur], dimensions: [{ name: `customEvent:${dim}` }], metrics: [{ name: 'eventCount' }], dimensionFilter: { filter: { fieldName: 'eventName', stringFilter: { value: 'affiliate_click' } } }, orderBys: [{ metric: { metricName: 'eventCount' }, desc: true }], limit: 100 })
      save(`ga4-affiliate-${dim}.json`, r)
    } catch (e) {
      problems.push(`GA4 のカスタム定義「${dim}」が未登録のため、広告クリックの内訳（${dim}）は取れませんでした`)
    }
  }

  // 盆栽園ごとの紹介の数字（前の月の1日〜末日）。園に毎月お送りする「紹介レポート」の元になる
  // （scripts/analytics/garden-report.mjs がこれを読んで、園ごとのレポートを作る）
  try {
    const now = new Date(Date.now() + 9 * 3600e3)
    const first = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 1, 1))
    const last = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 0))
    const ymd = d => d.toISOString().slice(0, 10)
    const month = { startDate: ymd(first), endDate: ymd(last) }
    const idOf = path => (String(path).match(/^\/gardens\/([0-9a-f-]{36})\/?$/) || [])[1]
    const viewRows = await run({ dateRanges: [month], dimensions: [{ name: 'pagePath' }, { name: 'pageTitle' }], metrics: [{ name: 'screenPageViews' }, { name: 'activeUsers' }], dimensionFilter: { filter: { fieldName: 'pagePath', stringFilter: { matchType: 'BEGINS_WITH', value: '/gardens/' } } }, limit: 5000 })
    const gardens = {}
    const g = id => (gardens[id] ??= { name: '', views: 0, users: 0, clicks: {} })
    viewRows.forEach(r => {
      const id = idOf(r.pagePath)
      if (!id) return
      const e = g(id)
      e.views += r.screenPageViews
      e.users += r.activeUsers
      if (!e.name && r.pageTitle) e.name = String(r.pageTitle).split(/[｜|]/)[0].trim().replace(/（[^（）]*[都道府県][^（）]*）$/, '')
    })
    const clickFilter = { filter: { fieldName: 'eventName', stringFilter: { value: 'garden_click' } } }
    let by = 'garden_id'
    let clickRows
    try {
      clickRows = await run({ dateRanges: [month], dimensions: [{ name: 'customEvent:garden_id' }, { name: 'customEvent:link_type' }], metrics: [{ name: 'eventCount' }], dimensionFilter: clickFilter, limit: 5000 })
      const valid = clickRows.filter(r => /^[0-9a-f-]{36}$/.test(r['customEvent:garden_id']))
      // 定義はあっても値が入っていない（登録前の期間など）ときは、ページの URL で数える方へ回す
      if (valid.length === 0) throw new Error('garden_id の値がありません')
      valid.forEach(r => { const c = g(r['customEvent:garden_id']).clicks; const t = r['customEvent:link_type'] || 'other'; c[t] = (c[t] ?? 0) + r.eventCount })
    } catch {
      // カスタム定義「garden_id」「link_type」が未登録のときは、園のページの上でのクリックだけを数える
      by = 'pagePath'
      problems.push('GA4 のカスタム定義「garden_id」「link_type」が未登録のため、紹介レポートのクリックは園のページの上のものだけを数えました')
      clickRows = await run({ dateRanges: [month], dimensions: [{ name: 'pagePath' }], metrics: [{ name: 'eventCount' }], dimensionFilter: clickFilter, limit: 5000 })
      clickRows.forEach(r => { const id = idOf(r.pagePath); if (id) { const c = g(id).clicks; c.all = (c.all ?? 0) + r.eventCount } })
    }
    save('ga4-garden-referral.json', { period: month, clicksBy: by, gardens })
  } catch (e) {
    problems.push(`GA4 の盆栽園ごとの紹介の数字：${e.message}`)
  }

  summary.push('## GA4（直近28日）', '')
  if (totals.length) {
    const c = totals.find(r => r.dateRange === 'date_range_0') ?? totals[0]
    const p = totals.find(r => r.dateRange === 'date_range_1')
    const pct = (a, b) => (b ? `${a >= b ? '+' : ''}${Math.round(((a - b) / b) * 100)}%` : '—')
    summary.push(`- ユーザー：${c.activeUsers.toLocaleString()}（前の28日 ${p ? pct(c.activeUsers, p.activeUsers) : '—'}）`)
    summary.push(`- セッション：${c.sessions.toLocaleString()}（${p ? pct(c.sessions, p.sessions) : '—'}）`)
    summary.push(`- 表示回数：${c.screenPageViews.toLocaleString()}（${p ? pct(c.screenPageViews, p.screenPageViews) : '—'}）`)
  }
  summary.push('', '### よく見られたページ（上位15）', '')
  pages.slice(0, 15).forEach(r => summary.push(`- ${r.pagePath}：${r.screenPageViews.toLocaleString()}`))
  summary.push('', '### 流入元（セッション）', '')
  channels.filter(r => (r.dateRange ?? 'date_range_0') === 'date_range_0').forEach(r => summary.push(`- ${r.sessionDefaultChannelGroup}：${r.sessions.toLocaleString()}`))
  summary.push('', '### 広告リンクのクリックが多いページ（上位10）', '')
  affPages.slice(0, 10).forEach(r => summary.push(`- ${r.pagePath}：${r.eventCount}`))
  summary.push('', '### 盆栽体験の予約リンク（アソビュー・じゃらん）のクリック', '')
  if (bookingRows.length === 0) summary.push('- まだありません')
  const byPlace = {}
  bookingRows.forEach(r => { const k = `${r['customEvent:click_place']}（${r['customEvent:shop']}）`; byPlace[k] = (byPlace[k] ?? 0) + r.eventCount })
  Object.entries(byPlace).sort((a, b) => b[1] - a[1]).forEach(([k, v]) => summary.push(`- ${k}：${v}`))
  summary.push('')
} catch (e) {
  problems.push(`GA4：${e.message}`)
}

// ── Search Console ─────────────────────────────────────
try {
  const sites = (await api('https://www.googleapis.com/webmasters/v3/sites')).siteEntry ?? []
  const site = (process.env.GSC_SITE || '').trim()
    || sites.find(s => s.siteUrl === `sc-domain:${SITE_HOST}`)?.siteUrl
    || sites.find(s => s.siteUrl.includes(SITE_HOST))?.siteUrl
  if (!site) throw new Error(`Search Console のプロパティが見つかりません（閲覧できるもの：${sites.map(s => s.siteUrl).join(', ') || 'なし'}）。Search Console にサービスアカウントを招待したか確かめてください`)
  console.log(`Search Console：${site}`)
  const q = body => api(`https://www.googleapis.com/webmasters/v3/sites/${encodeURIComponent(site)}/searchAnalytics/query`, body).then(d => d.rows ?? [])
  // Search Console は2〜3日遅れて数字が入るため、3日前までの28日間
  const cur = { startDate: daysAgo(30), endDate: daysAgo(3) }
  const prev = { startDate: daysAgo(58), endDate: daysAgo(31) }
  const flat = (list, dims) => list.map(r => ({ ...Object.fromEntries(dims.map((d, i) => [d, r.keys[i]])), clicks: r.clicks, impressions: r.impressions, ctr: Math.round(r.ctr * 10000) / 100, position: Math.round(r.position * 10) / 10 }))

  const queries = flat(await q({ ...cur, dimensions: ['query'], rowLimit: 1000 }), ['query'])
  save('gsc-queries.json', queries)
  const pages = flat(await q({ ...cur, dimensions: ['page'], rowLimit: 1000 }), ['page'])
  save('gsc-pages.json', pages)
  const pagesPrev = flat(await q({ ...prev, dimensions: ['page'], rowLimit: 1000 }), ['page'])
  save('gsc-pages-prev.json', pagesPrev)
  const queryPage = flat(await q({ ...cur, dimensions: ['query', 'page'], rowLimit: 5000 }), ['query', 'page'])
  save('gsc-query-page.json', queryPage)
  const daily = flat(await q({ startDate: daysAgo(93), endDate: daysAgo(3), dimensions: ['date'], rowLimit: 100 }), ['date'])
  save('gsc-daily.json', daily)
  const devices = flat(await q({ ...cur, dimensions: ['device'] }), ['device'])
  save('gsc-devices.json', devices)
  // 記事の書き直しの前後を比べるため、記事（/guides/）の日ごとの数字（ページ別・ページ×検索語別、90日）
  const guidesFilter = [{ filters: [{ dimension: 'page', operator: 'contains', expression: '/guides/' }] }]
  save('gsc-guides-daily.json', flat(await q({ startDate: daysAgo(93), endDate: daysAgo(3), dimensions: ['date', 'page'], dimensionFilterGroups: guidesFilter, rowLimit: 25000 }), ['date', 'page']))
  save('gsc-guides-query-daily.json', flat(await q({ startDate: daysAgo(93), endDate: daysAgo(3), dimensions: ['date', 'page', 'query'], dimensionFilterGroups: guidesFilter, rowLimit: 25000 }), ['date', 'page', 'query']))

  const sum = list => list.reduce((a, r) => ({ clicks: a.clicks + r.clicks, impressions: a.impressions + r.impressions }), { clicks: 0, impressions: 0 })
  const c = sum(pages), p = sum(pagesPrev)
  summary.push(`## Search Console（${cur.startDate}〜${cur.endDate}）`, '')
  summary.push(`- クリック：${c.clicks.toLocaleString()}（前の28日 ${p.clicks.toLocaleString()}）`)
  summary.push(`- 表示回数：${c.impressions.toLocaleString()}（前の28日 ${p.impressions.toLocaleString()}）`)
  summary.push('', '### クリックの多い検索語（上位20）', '')
  queries.slice(0, 20).forEach(r => summary.push(`- ${r.query}：クリック ${r.clicks}・表示 ${r.impressions}・順位 ${r.position}`))
  summary.push('', '### 表示は多いのにクリックが少ない検索語（伸びしろ）', '')
  queries.filter(r => r.impressions >= 100 && r.ctr < 2).sort((a, b) => b.impressions - a.impressions).slice(0, 20)
    .forEach(r => summary.push(`- ${r.query}：表示 ${r.impressions}・クリック率 ${r.ctr}%・順位 ${r.position}`))
  summary.push('', '### 順位 8〜20位（もう少しで上位）', '')
  queries.filter(r => r.position >= 8 && r.position <= 20 && r.impressions >= 30).sort((a, b) => b.impressions - a.impressions).slice(0, 20)
    .forEach(r => summary.push(`- ${r.query}：順位 ${r.position}・表示 ${r.impressions}`))
  summary.push('')
} catch (e) {
  problems.push(`Search Console：${e.message}`)
}

if (problems.length) summary.push('## 取れなかったもの', '', ...problems.map(p => `- ${p}`), '')
writeFileSync(`${OUT}/summary.md`, summary.join('\n'))
console.log(summary.join('\n'))
// 両方とも取れなかったときだけ失敗にする
if (problems.some(p => p.startsWith('GA4：')) && problems.some(p => p.startsWith('Search Console：'))) process.exit(1)
