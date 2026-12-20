// 盆栽園ごとの「紹介レポート」（毎月お送りするもの）を、印刷できる HTML で作る。
// 入力：analytics-out/ga4-garden-referral.json（scripts/analytics/report.mjs が前の月の数字を書く）
// 出力：analytics-out/garden-reports/<園のID>.html と、全園の一覧 index.html
// 対象：src/data/garden-partners.json の園。まだ提携園がないときは、見られた回数の多い園10園を見本として作る
// 成約の件数は GA4 では分からないため、園から伺った件数を「成約」欄に手で書き入れて使う
import { mkdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs'

const OUT = 'analytics-out'
const SRC = `${OUT}/ga4-garden-referral.json`
if (!existsSync(SRC)) {
  console.log(`${SRC} がないため、紹介レポートは作りませんでした`)
  process.exit(0)
}
const data = JSON.parse(readFileSync(SRC, 'utf8'))
const partners = JSON.parse(readFileSync('src/data/garden-partners.json', 'utf8')).partners.map(p => p.id)

const LABELS = { website: '公式サイト', shop: '通販サイト', product: '商品の購入先', phone: '電話', map: '地図・道順', instagram: 'Instagram', taiken: '体験・教室の案内', other: 'その他', all: '園のサイト・電話・地図など' }
const total = g => Object.values(g.clicks).reduce((a, b) => a + b, 0)
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c])
const [y, m] = data.period.startDate.split('-').map(Number)
const title = `${y}年${m}月`

const entries = Object.entries(data.gardens)
const ids = partners.length
  ? partners
  : entries.sort((a, b) => b[1].views - a[1].views).slice(0, 10).map(([id]) => id)
const sample = partners.length === 0

const STYLE = `body{font-family:"Hiragino Sans","Noto Sans JP",sans-serif;color:#222;max-width:720px;margin:32px auto;padding:0 16px;line-height:1.7}
h1{font-size:22px;margin:0 0 4px}p.sub{color:#666;margin:0 0 24px;font-size:14px}
table{border-collapse:collapse;width:100%;margin:12px 0 24px}th,td{border:1px solid #ccc;padding:8px 10px;text-align:left;font-size:15px}
th{background:#f4f1ea;width:55%}td.n{text-align:right;font-variant-numeric:tabular-nums}
.big{display:flex;gap:12px;margin:16px 0}.big div{flex:1;border:1px solid #ccc;padding:12px;text-align:center}
.big b{display:block;font-size:28px}.note{font-size:13px;color:#555}.sample{background:#fff4d6;padding:8px 12px;font-size:13px}
@media print{.noprint{display:none}body{margin:0}}`

mkdirSync(`${OUT}/garden-reports`, { recursive: true })
const index = []
for (const id of ids) {
  const g = data.gardens[id] ?? { name: '', views: 0, users: 0, clicks: {} }
  const name = g.name || id
  const rows = Object.entries(g.clicks).sort((a, b) => b[1] - a[1])
    .map(([k, v]) => `<tr><th>${esc(LABELS[k] ?? k)}へ進んだ回数</th><td class="n">${v.toLocaleString()} 回</td></tr>`).join('')
  const html = `<!doctype html><html lang="ja"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>紹介レポート ${esc(title)} ${esc(name)}</title><style>${STYLE}</style></head><body>
${sample ? '<p class="sample noprint">見本です（まだ提携園がないため、見られた回数の多い園で作っています）。園にはお送りしないでください。</p>' : ''}
<h1>${esc(name)} さま　紹介レポート（${esc(title)}）</h1>
<p class="sub">盆栽コレクション（https://www.bonsai-collection.com）　集計期間：${esc(data.period.startDate)}〜${esc(data.period.endDate)}</p>
<div class="big"><div>貴園のページが<br>見られた回数<b>${g.views.toLocaleString()}</b>回</div><div>見た人の数<br>（目安）<b>${g.users.toLocaleString()}</b>人</div><div>貴園のサイト・電話などへ<br>進んだ回数<b>${total(g).toLocaleString()}</b>回</div></div>
<table><tbody>${rows || '<tr><th>貴園のサイト・電話などへ進んだ回数</th><td class="n">0 回</td></tr>'}
<tr><th>紹介によるご注文（貴園から伺った件数）</th><td class="n">　　件</td></tr>
<tr><th>紹介によるご注文の金額（税抜・送料別）</th><td class="n">　　円</td></tr>
<tr><th>紹介手数料（10%）</th><td class="n">　　円</td></tr></tbody></table>
<p class="note">・数字は Google アナリティクスで数えたものです。広告ブロックなどで数えられない閲覧もあるため、実際より少なめに出ます。<br>
・「見た人の数」は同じ方が別の端末で見ると2人と数えるため、目安です。<br>
・個人を特定する情報は記録していません。</p>
</body></html>`
  writeFileSync(`${OUT}/garden-reports/${id}.html`, html)
  index.push(`<tr><td><a href="${id}.html">${esc(name)}</a></td><td class="n">${g.views}</td><td class="n">${total(g)}</td></tr>`)
}
writeFileSync(`${OUT}/garden-reports/index.html`, `<!doctype html><html lang="ja"><head><meta charset="utf-8"><title>紹介レポート ${esc(title)}</title><style>${STYLE}</style></head><body>
<h1>紹介レポート（${esc(title)}）</h1><p class="sub">${sample ? '見本：見られた回数の多い園10園' : `提携園 ${ids.length}園`}。クリックの数え方：${data.clicksBy === 'garden_id' ? 'サイト全体から' : '園のページの上だけ'}</p>
<table><thead><tr><th>園</th><th>見られた回数</th><th>進んだ回数</th></tr></thead><tbody>${index.join('')}</tbody></table></body></html>`)
console.log(`紹介レポート：${ids.length}園（${title}${sample ? '、見本' : ''}）を ${OUT}/garden-reports/ に作りました`)
