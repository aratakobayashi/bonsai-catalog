import Link from 'next/link'
import type { CatalogProduct } from '@/lib/catalog-model'
import { SPECIES_OPTIONS, categoryFilters, filterProducts } from '@/lib/catalog'
import { SHOP_CATEGORIES } from '@/lib/shop-categories'
import { formatPrice } from '@/lib/utils'

// ミニ盆栽のページ（/products/category/mini）だけに出す、はじめての人向けの選び方。
// 樹種ごとの件数と中央値は、掲載中のミニ盆栽から計算する（ビルドした時点）
const median = (prices: number[]) => {
  const s = [...prices].sort((a, b) => a - b)
  const m = s.length >> 1
  return Math.round((s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2) / 100) * 100
}

const TIPS = [
  { title: '置き場所は、基本は屋外の日なた', body: 'ほとんどの盆栽は屋外で育つ木です。室内に飾るのは数日にとどめ、ふだんは日当たりと風通しのよいベランダなどに置きます。室内で育てたいときは、ガジュマルなど室内に向く種類を選びます。' },
  { title: '水やりは、土が乾いたらたっぷり', body: 'ミニ盆栽は鉢が小さく、土がすぐ乾きます。表面が乾いたら鉢底から流れ出るまで与えます。夏は乾きやすいので、朝夕の2回になることもあります。' },
  { title: 'はじめては、丈夫で変化が見える樹種', body: '芽吹き・紅葉・花など季節の変化が見える樹種は、育てる楽しさを感じやすくおすすめです。値段は3,000〜5,000円ほどのものから始めると、気軽に試せます。' },
]

export function MiniBonsaiGuide({ all }: { all: CatalogProduct[] }) {
  const minis = filterProducts(all, categoryFilters('mini')).filter(p => p.price > 0)
  if (minis.length < 20) return null
  // 樹種のページがあるものだけ（「松柏類（すべて）」などのまとめや、ミニ・実もの・苔玉は除く）
  const pageSlugs = new Set(SHOP_CATEGORIES.filter(c => c.group === 'tree' && !['mini', 'mimono', 'kokedama'].includes(c.slug)).map(c => c.slug))
  const rows = SPECIES_OPTIONS
    .filter(o => pageSlugs.has(o.value))
    .map(o => {
      const list = minis.filter(o.match)
      return { value: o.value, label: o.label, count: list.length, median: list.length ? median(list.map(p => p.price)) : 0 }
    })
    .filter(r => r.count >= 5)
    .sort((a, b) => b.count - a.count)
    .slice(0, 8)
  const under3000 = minis.filter(p => p.price <= 3000).length
  const mid = minis.filter(p => p.price > 3000 && p.price <= 5000).length

  return (
    <section aria-labelledby="mini-guide" className="mb-10">
      <h2 id="mini-guide" className="font-mincho text-[19px] font-bold tracking-[0.05em] text-ink lg:text-[22px]">はじめてのミニ盆栽の選び方</h2>
      <p className="mt-2 max-w-[760px] text-[13.5px] leading-[1.9] text-ink-soft">
        掲載中のミニ盆栽{minis.length.toLocaleString()}件のうち、3,000円以下が{under3000}件、3,000〜5,000円が{mid}件あります。手のひらに乗る大きさでも、育て方は大きな盆栽と同じです。選ぶ前に、次の3つを確かめておくと失敗しにくくなります。
      </p>
      <ol className="mt-4 grid grid-cols-[minmax(0,1fr)] gap-3 lg:grid-cols-3">
        {TIPS.map((t, i) => (
          <li key={t.title} className="border border-line bg-white px-4 py-4">
            <p className="text-[14px] font-bold text-ink"><span className="mr-1.5 font-mincho text-gold-dark">{i + 1}</span>{t.title}</p>
            <p className="mt-1.5 text-[12.5px] leading-[1.85] text-ink-soft">{t.body}</p>
          </li>
        ))}
      </ol>
      {rows.length > 0 && (
        <>
          <h3 className="mt-7 text-[14px] font-bold text-ink">ミニ盆栽で多い樹種と値段</h3>
          <p className="mt-1 text-[12px] text-ink-muted">掲載中のミニ盆栽の件数と、値段の中央値（自社調べ）</p>
          <ul className="mt-3 grid grid-cols-2 gap-2 lg:grid-cols-4">
            {rows.map(r => {
              const body = (
                <>
                  <span className="block text-[13.5px] font-bold text-ink">{r.label}</span>
                  <span className="mt-0.5 block text-[12px] text-ink-soft">{r.count}件・中央値 {formatPrice(r.median)}</span>
                </>
              )
              return (
                <li key={r.value} className="border border-line bg-white px-3.5 py-3">
                  <Link href={`/products/category/${r.value}`} className="block hover:text-gold-dark">{body}</Link>
                </li>
              )
            })}
          </ul>
        </>
      )}
      <p className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-[13px]">
        <Link href="/shindan" className="inline-flex min-h-11 items-center border-b border-ink text-ink hover:text-gold-dark">自分に合う盆栽を診断する ›</Link>
        <Link href="/hajimete" className="inline-flex min-h-11 items-center border-b border-ink text-ink hover:text-gold-dark">はじめての1か月の育て方 ›</Link>
      </p>
    </section>
  )
}
