import { jsonLd } from '@/lib/json-ld'
import Link from 'next/link'
import type { CatalogProduct } from '@/lib/catalog-model'
import { SIZE_OPTIONS } from '@/lib/catalog'
import { formatPrice } from '@/lib/utils'
import { INDOOR_GUIDE, indoorEntryOfCategory } from '@/lib/indoor-guide'
import priceHistory from '@/data/price-history.json'

// 樹種・種類のページの「価格の目安と選び方」。掲載中の商品（楽天市場）から、価格の中央値・よくある価格帯・大きさ別の価格を出す
// 「〇〇 盆栽 値段」「〇〇 盆栽 相場」で探す人に、一覧の前提になる数字を答える。数字はビルドした時点の掲載商品から計算する
// 商品が少ないと目安にならないため、8件未満のときは出さない

const MIN_ITEMS = 8

function quantile(sorted: number[], q: number): number {
  const i = (sorted.length - 1) * q
  const lo = Math.floor(i)
  const hi = Math.ceil(i)
  return Math.round(sorted[lo] + (sorted[hi] - sorted[lo]) * (i - lo))
}

// 価格帯の表示は100円単位に丸める（細かい端数は目安として意味がないため）
const round100 = (n: number) => Math.round(n / 100) * 100

export interface PriceStats {
  count: number
  median: number
  low: number
  high: number
  min: number
  max: number
  freeShippingShare: number
  bySize: { label: string; count: number; median: number }[]
  asOf: string | null
}

export function priceStats(products: CatalogProduct[]): PriceStats | null {
  const priced = products.filter(p => p.price > 0)
  if (priced.length < MIN_ITEMS) return null
  const prices = priced.map(p => p.price).sort((a, b) => a - b)
  const bySize = SIZE_OPTIONS.map(option => {
    const list = priced.filter(p => p.sizeCategory === option.value).map(p => p.price).sort((a, b) => a - b)
    return { label: option.label, count: list.length, median: list.length ? round100(quantile(list, 0.5)) : 0 }
  }).filter(s => s.count >= 3)
  const synced = priced.map(p => p.lastSyncedAt).filter((d): d is string => Boolean(d)).sort()
  const last = synced[synced.length - 1]
  return {
    count: priced.length,
    median: round100(quantile(prices, 0.5)),
    low: round100(quantile(prices, 0.25)),
    high: round100(quantile(prices, 0.75)),
    min: prices[0],
    max: prices[prices.length - 1],
    freeShippingShare: Math.round((priced.filter(p => p.freeShipping).length / priced.length) * 100),
    bySize,
    asOf: last ? `${new Date(last).getMonth() + 1}月${new Date(last).getDate()}日` : null,
  }
}

// 価格の分布（よく見る予算の区切り）
const PRICE_BINS = [
  { label: '3,000円未満', max: 3000 },
  { label: '3,000〜5,000円', max: 5000 },
  { label: '5,000〜1万円', max: 10000 },
  { label: '1万〜2万円', max: 20000 },
  { label: '2万〜5万円', max: 50000 },
  { label: '5万円以上', max: Infinity },
]

export function priceDistribution(products: CatalogProduct[]) {
  const prices = products.filter(p => p.price > 0).map(p => p.price)
  let prev = 0
  return PRICE_BINS.map(bin => {
    const count = prices.filter(p => p >= prev && p < bin.max).length
    prev = bin.max
    return { label: bin.label, count, share: prices.length ? Math.round((count / prices.length) * 100) : 0 }
  })
}

// 記録した価格（src/data/price-history.json。scripts/analytics/price-snapshot.ts が同期のたびに追記する）から、
// いちばん古い記録と最新の記録の中央値を比べる。2週間以上あいていないときは出さない
type HistoryPoint = [count: number, median: number, low: number, high: number]
export function priceTrend(key: string) {
  const points = Object.entries(priceHistory as unknown as Record<string, Record<string, HistoryPoint>>)
    .filter(([, day]) => day[key])
    .map(([date, day]) => ({ date, count: day[key][0], median: day[key][1] }))
  if (points.length < 2) return null
  const first = points[0]
  const last = points[points.length - 1]
  if ((Date.parse(last.date) - Date.parse(first.date)) / 86400e3 < 14) return null
  return { first, last, points }
}
const shortDate = (d: string) => { const [y, m, day] = d.split('-').map(Number); return `${y}年${m}月${day}日` }

export interface CompareRow { slug: string; name: string; count: number; median: number; low: number; high: number }

export function CategoryPriceGuide({
  products,
  name,
  isTree,
  peak,
  basePath,
  bands,
  compare = [],
  compareLabel,
  giftPage = false,
}: {
  products: CatalogProduct[]
  name: string
  isTree: boolean
  peak?: string | null
  basePath: string
  // 固定のページがある価格帯（/products/category/〇〇/[band]）
  bands: { slug: string; label: string }[]
  // 同じ分類（松柏類・雑木類など）の樹種の価格。このページの樹種を含む
  compare?: CompareRow[]
  compareLabel?: string | null
  // 樹種×贈り物のページ（/products/category/〇〇/gift）があるか
  giftPage?: boolean
}) {
  const stats = priceStats(products)
  if (!stats) return null
  const subject = isTree ? `${name}の盆栽` : name
  const asOf = stats.asOf ? `${stats.asOf}時点` : '取得時点'
  const smallest = stats.bySize[0]
  const distribution = priceDistribution(products)
  const maxShare = Math.max(1, ...distribution.map(d => d.share))
  const under5000 = distribution.slice(0, 2).reduce((n, d) => n + d.share, 0)
  const slugKey = basePath.split('/').filter(Boolean).pop() ?? ''
  const trend = priceTrend(slugKey)
  const others = compare.filter(r => r.slug !== slugKey)
  // 室内に置けるか（/shitsunai の早見表と同じデータ）。カテゴリのURLの最後の部分で引く
  const slug = basePath.split('/').filter(Boolean).pop() ?? ''
  const indoor = INDOOR_GUIDE.find(e => e.key === slug) ?? indoorEntryOfCategory(slug)
  // はじめてでも育てやすい商品の割合（樹種と商品の説明から判断した level）
  const leveled = products.filter(p => p.level)
  const easyCount = leveled.filter(p => p.level === 'easy').length
  const easy = leveled.length >= 10 ? { total: leveled.length, count: easyCount, share: Math.round((easyCount / leveled.length) * 100) } : null
  const faq = [
    {
      q: `${subject}の値段の相場は？`,
      a: `掲載中の${stats.count}件では、中央値が${formatPrice(stats.median)}、半分ほどが${formatPrice(stats.low)}〜${formatPrice(stats.high)}の間に入ります（${asOf}・楽天市場）。大きさや樹齢、鉢の種類で価格が大きく変わります。`,
    },
    // 予算から見た分布（「5,000円以下で買える？」に数字で答える）
    {
      q: `${subject}は、5,000円未満の予算でも買えますか？`,
      a: `掲載中の${subject}のうち、5,000円未満は約${under5000}%です（${asOf}）。${under5000 >= 40 ? '手ごろな価格でも選びやすい種類です。' : under5000 >= 15 ? '小さめのものなら、この予算でも見つかります。' : '5,000円未満のものは少なく、1万円以上の予算を見ておくと選びやすくなります。'}`,
    },
    ...(isTree && others.length >= 1
      ? [{
          q: `${subject}は、ほかの${compareLabel ?? '樹種'}と比べて高いですか？`,
          a: `中央値で比べると、${subject}は${formatPrice(stats.median)}、${others.slice(0, 3).map(o => `${o.name}は${formatPrice(o.median)}`).join('、')}です（${asOf}・当サイト掲載分）。`,
        }]
      : []),
    ...(isTree && smallest
      ? [{
          q: `はじめての${subject}は、どれくらいの大きさがよいですか？`,
          a: `置き場所と水やりの手間を考えると、はじめは小さめのものが扱いやすいです。${smallest.label}の${subject}は、中央値${formatPrice(smallest.median)}ほどで選べます。小さいほど土が乾きやすいので、夏は水切れに気をつけます。`,
        }]
      : []),
    // 掲載件数（AIの回答や検索結果で、数字が引用されやすいように文で書く）
    {
      q: `通販で買える${subject}はどれくらいありますか？`,
      a: `当サイトに掲載している楽天市場の${subject}は${stats.count.toLocaleString('ja-JP')}件です（${asOf}）。送料込みの商品は約${stats.freeShippingShare}%で、価格は${formatPrice(stats.min)}から${formatPrice(stats.max)}まであります。`,
    },
    ...(isTree && indoor
      ? [{
          q: `${subject}は室内で育てられますか？`,
          a: indoor.kind === 'indoor'
            ? `${indoor.label}は室内で育てられる樹です。置き場所は${indoor.light}が向いていて、冬は${indoor.winter}で管理します。${indoor.note ? `気をつけたいのは、${indoor.note}ことです。` : ''}`
            : indoor.kind === 'winter'
              ? `${indoor.label}は、ふだんは屋外で育てる樹です。冬の置き場所は、${indoor.winter}が目安です。${indoor.note ? `気をつけたいのは、${indoor.note}ことです。` : ''}`
              : `${indoor.label}は屋外で育てる樹です。部屋に飾るのは${indoor.stay}にとどめ、ふだんは${indoor.light}に置きます。冬は${indoor.winter}で管理します。`,
        }]
      : []),
    ...(isTree && easy
      ? [{
          q: `${subject}は初心者でも育てられますか？`,
          a: easy.share >= 80
            ? `当サイトでは、${subject}を「はじめてでも育てやすい」樹種に分類しています。水やりと置き場所の基本を守れば、はじめての一鉢にも選びやすい樹種です。`
            : easy.share <= 20
              ? `当サイトでは、${subject}を「少し手間がかかる」樹種に分類しています。季節ごとの手入れに少し慣れが要るので、はじめてなら育て方を読んでから迎えると安心です。`
              : `掲載中の${subject}のうち約${easy.share}%を、当サイトでは「はじめてでも育てやすい」に分類しています。はじめての方は、その印がある商品から選ぶと安心です。`,
        }]
      : []),
    ...(isTree && peak
      ? [{
          q: `${subject}はいつ買うとよいですか？`,
          a: /一年中/.test(peak)
            ? `${subject}は一年中緑を楽しめるので、いつ迎えてもかまいません。植え替えや手入れのしやすさでは、真夏と真冬を避けた春か秋に迎えると、新しい環境になじみやすくなります。`
            : `見頃は${peak}です。見頃の少し前に買うと、届いてから見頃を楽しめます。植え替えや手入れのしやすさでは、春か秋に迎えるのが育てやすい時期です。`,
        }]
      : []),
  ]

  return (
    <section aria-labelledby="price-guide" className="border-t border-ink pt-6">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: jsonLd({
            '@context': 'https://schema.org',
            '@type': 'FAQPage',
            mainEntity: faq.map(f => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
          }),
        }}
      />
      <h2 id="price-guide" className="font-mincho text-[19px] font-bold tracking-[0.05em] text-ink lg:text-[22px]">{subject}の価格の目安</h2>
      <p className="mt-1.5 text-[12px] text-ink-muted">掲載中の{stats.count}件（楽天市場・{asOf}）から計算した目安です</p>

      <dl className="mt-4 grid grid-cols-2 border-l border-t border-line sm:grid-cols-4">
        {[
          { k: '中央値', v: formatPrice(stats.median) },
          { k: 'よくある価格帯', v: `${formatPrice(stats.low)}〜${formatPrice(stats.high)}` },
          { k: '価格の幅', v: `${formatPrice(stats.min)}〜${formatPrice(stats.max)}` },
          { k: '送料込みの商品', v: `約${stats.freeShippingShare}%` },
        ].map(item => (
          <div key={item.k} className="border-b border-r border-line px-3 py-3">
            <dt className="text-[11px] text-ink-muted">{item.k}</dt>
            <dd className="mt-0.5 text-[14px] font-bold text-ink lg:text-[15px]">{item.v}</dd>
          </div>
        ))}
      </dl>

      {stats.bySize.length >= 2 && (
        <div className="mt-5">
          <h3 className="text-[14px] font-bold text-ink">大きさ別の中央値</h3>
          <ul className="mt-2 border-t border-line">
            {stats.bySize.map(s => (
              <li key={s.label} className="flex items-baseline gap-3 border-b border-line py-2.5 text-[13px]">
                <span className="min-w-0 flex-1 text-ink">{s.label}</span>
                <span className="text-[11.5px] text-ink-muted">{s.count}件</span>
                <span className="w-[86px] text-right font-bold text-ink">{formatPrice(s.median)}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="mt-5">
        <h3 className="text-[14px] font-bold text-ink">価格の分布</h3>
        <ul className="mt-2 space-y-1.5">
          {distribution.map(d => (
            <li key={d.label} className="grid grid-cols-[104px_1fr_64px] items-center gap-2 text-[12.5px]">
              <span className="text-ink-soft">{d.label}</span>
              <span className="h-2.5 bg-paper-deep"><span className="block h-2.5 bg-gold-dark" style={{ width: `${(d.share / maxShare) * 100}%` }} /></span>
              <span className="text-right text-ink"><b>{d.share}%</b><span className="ml-1 text-[11px] text-ink-muted">{d.count}件</span></span>
            </li>
          ))}
        </ul>
      </div>

      {isTree && others.length >= 1 && (
        <div className="mt-6">
          <h3 className="text-[14px] font-bold text-ink">{compareLabel ? `ほかの${compareLabel}と比べる` : '似た樹種と比べる'}</h3>
          <div className="mt-2 overflow-x-auto">
            <table className="w-full min-w-[320px] border-t border-line text-[12.5px]">
              <thead>
                <tr className="text-left text-[11px] text-ink-muted">
                  <th className="py-2 font-normal">樹種</th>
                  <th className="py-2 text-right font-normal">件数</th>
                  <th className="py-2 text-right font-normal">中央値</th>
                  <th className="py-2 text-right font-normal">よくある価格帯</th>
                </tr>
              </thead>
              <tbody>
                {compare.map(r => (
                  <tr key={r.slug} className={`border-t border-line ${r.slug === slugKey ? 'bg-paper-deep font-bold' : ''}`}>
                    <td className="py-2.5">{r.slug === slugKey ? r.name : <Link href={`/products/category/${r.slug}`} className="border-b border-line text-ink hover:text-gold-dark">{r.name}</Link>}</td>
                    <td className="py-2.5 text-right text-ink-soft">{r.count}</td>
                    <td className="py-2.5 text-right text-ink">{formatPrice(r.median)}</td>
                    <td className="py-2.5 text-right text-ink-soft">{formatPrice(r.low)}〜{formatPrice(r.high)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {trend && (
        <p className="mt-5 border-l-2 border-gold-dark bg-white px-3 py-2.5 text-[13px] leading-[1.8] text-ink">
          価格の推移：中央値は{shortDate(trend.first.date)}の{formatPrice(trend.first.median)}から、{shortDate(trend.last.date)}は{formatPrice(trend.last.median)}
          {trend.last.median === trend.first.median ? 'で、変わっていません' : trend.last.median > trend.first.median ? `に上がりました（${Math.round(((trend.last.median - trend.first.median) / trend.first.median) * 100)}%）` : `に下がりました（${Math.round(((trend.first.median - trend.last.median) / trend.first.median) * 100)}%）`}。掲載件数は{trend.first.count}件→{trend.last.count}件です。
        </p>
      )}

      {(bands.length > 0 || giftPage) && (
        <div className="mt-5 flex flex-wrap gap-2">
          {giftPage && (
            <Link href={`${basePath}/gift`} className="inline-flex min-h-11 items-center border border-ink bg-white px-3.5 text-[13px] font-bold text-ink hover:border-gold-dark hover:text-gold-dark">
              贈り物に向く{subject} ›
            </Link>
          )}
          {bands.map(band => (
            <Link key={band.slug} href={`${basePath}/${band.slug}`} className="inline-flex min-h-11 items-center border border-line bg-white px-3.5 text-[13px] text-ink hover:border-ink">
              {band.label}の{subject} ›
            </Link>
          ))}
        </div>
      )}

      <Link href="/nedan" className="mt-4 inline-flex min-h-11 items-center border-b border-ink text-[13px] text-ink hover:text-gold-dark">ほかの樹種の値段と比べる（盆栽の値段・相場） ›</Link>

      <h3 className="mt-7 text-[14px] font-bold text-ink">よくある質問</h3>
      <dl className="mt-2 border-t border-line">
        {faq.map(f => (
          <div key={f.q} className="border-b border-line py-3.5">
            <dt className="text-[13.5px] font-bold text-ink">{f.q}</dt>
            <dd className="mt-1 text-[13px] leading-[1.9] text-ink-soft">{f.a}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-3 text-[11px] leading-[1.7] text-ink-muted">価格は変わることがあります。最新の価格・送料・在庫は、各ショップの商品ページでご確認ください。</p>
    </section>
  )
}
