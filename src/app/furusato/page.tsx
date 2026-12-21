import type { Metadata } from 'next'
import Link from 'next/link'
import { jsonLd } from '@/lib/json-ld'
import { SITE_URL } from '@/lib/site'
import { formatPrice } from '@/lib/utils'
import { heroPhoto } from '@/lib/hero-photo'
import { FURUSATO_ITEMS, FURUSATO_BANDS, furusatoUpdatedLabel, furusatoUpdatedISO, furusatoYearMonth, median, countByMuni, furusatoGardenMatcher, furusatoKindPageOf, furusatoItemListJsonLd, furusatoRanking, FURUSATO_KIND_PAGES, type FurusatoItem, type FurusatoKind } from '@/lib/furusato'
import { FurusatoSummary } from '@/components/furusato/FurusatoSummary'
import { FurusatoRanking } from '@/components/furusato/FurusatoRanking'
import { FurusatoCard } from '@/components/furusato/FurusatoCard'
import { FurusatoDeadline } from '@/components/furusato/FurusatoDeadline'
import { CONTAINER, PageHeading } from '@/components/ui/design'
import { PrDisclosure } from '@/components/ui/PrDisclosure'
import { BreadcrumbStructuredData } from '@/components/seo/StructuredData'

// 盆栽のふるさと納税（楽天ふるさと納税の返礼品）。返礼品は scripts/daily/sync-furusato.mjs が5日に1回取り直す
// 寄付は楽天ふるさと納税で行われ、当サイトは紹介料（アフィリエイト）を受け取る。ページの冒頭に PR を表示する

const ITEMS = FURUSATO_ITEMS
const updatedLabel = furusatoUpdatedLabel
const yearMonth = furusatoYearMonth

const SECTIONS: { kind: FurusatoKind[]; id: string; title: string; lead: string; limit: number }[] = [
  { kind: ['tree'], id: 'tree', title: '盆栽（樹）の返礼品', lead: '松・桜・藤・オリーブなど、盆栽そのものが届く返礼品です。花ものは発送の時期が決まっていることが多いので、届く時期を寄付の前に確かめてください。', limit: 40 },
  { kind: ['kokedama'], id: 'kokedama', title: '苔玉の返礼品', lead: '苔玉は場所を取らず、室内に飾りやすい返礼品です。季節の苔玉を届ける定期便もあります。', limit: 24 },
  { kind: ['tool'], id: 'tool', title: '盆栽道具（はさみ・又枝切など）の返礼品', lead: '刃物の産地（新潟県三条市・兵庫県小野市・岐阜県関市など）の盆栽ばさみや又枝切が多く、長く使える道具を選べます。', limit: 24 },
  { kind: ['kit', 'pot'], id: 'kit', title: '盆栽キット・盆栽鉢の返礼品', lead: 'これから盆栽を始める方向けのキットや、盆栽に使える鉢です。', limit: 12 },
  { kind: ['ticket'], id: 'ticket', title: '盆栽園の商品券・体験の返礼品', lead: '盆栽園で使える商品券や、盆栽・苔玉づくりの体験です。園で実物を見て選びたい方に向いています。', limit: 12 },
]

export function generateMetadata(): Metadata {
  const munis = new Set(ITEMS.map(i => i.muni)).size
  return {
    title: `盆栽のふるさと納税｜返礼品${ITEMS.length}件を寄付額・自治体で比較・人気ランキング${yearMonth ? `【${yearMonth}】` : ''} - 盆栽コレクション`,
    description: `楽天ふるさと納税の盆栽の返礼品${ITEMS.length}件（${munis}自治体）をまとめました。松・桜などの盆栽、苔玉、三条・小野などの盆栽ばさみ、盆栽園の商品券を、寄付額と自治体で比べられます。届く時期や選び方も紹介します。`,
    alternates: { canonical: '/furusato' },
  }
}

export default async function FurusatoPage() {
  const gardenOf = await furusatoGardenMatcher()
  const munis = new Set(ITEMS.map(i => i.muni)).size
  const trees = ITEMS.filter(i => i.kind === 'tree')
  const tools = ITEMS.filter(i => i.kind === 'tool')
  const topMunis = Object.entries(ITEMS.reduce<Record<string, number>>((m, i) => ({ ...m, [i.muni]: (m[i.muni] || 0) + 1 }), {}))
    .sort((a, b) => b[1] - a[1]).slice(0, 5)
  const withGarden = ITEMS.map(i => ({ item: i, garden: gardenOf(i) })).filter(x => x.garden)

  const prices = ITEMS.map(i => i.price)
  const kindCounts = FURUSATO_KIND_PAGES.map(k => ({ label: k.label, n: ITEMS.filter(i => k.kinds.includes(i.kind)).length }))
  const otherCount = ITEMS.length - kindCounts.reduce((a, k) => a + k.n, 0)
  const bands = FURUSATO_BANDS.map(b => ({ ...b, list: ITEMS.filter(i => b.test(i.price)).sort((a, c) => c.reviewCount - a.reviewCount || a.price - c.price) }))
  const muniRank = countByMuni(ITEMS)
  const points = [
    `楽天ふるさと納税の盆栽の返礼品は${ITEMS.length}件（${munis}自治体）。内訳は${kindCounts.map(k => `${k.label}${k.n}件`).join('、')}${otherCount ? `、商品券・体験・キット・鉢${otherCount}件` : ''}です。`,
    `寄付額の中央値は${formatPrice(median(prices))}。寄付額別では${bands.map(b => `${b.label}が${b.list.length}件`).join('、')}です。`,
    `返礼品が多い自治体は${muniRank.slice(0, 3).map(m => `${m.muni}（${m.count}件）`).join('、')}です。`,
    ...(trees.length ? [`盆栽そのものが届く返礼品は寄付額${formatPrice(Math.min(...trees.map(t => t.price)))}から。桜や藤など花の盆栽は、花の時期に合わせて届く季節限定のものが多くあります。`] : []),
  ]
  const shownItems = SECTIONS.flatMap(sec => ITEMS.filter(i => sec.kind.includes(i.kind)).slice(0, sec.limit))

  const faq = [
    { q: '盆栽はふるさと納税でもらえますか？', a: `もらえます。楽天ふるさと納税では、盆栽・苔玉・盆栽道具・盆栽園の商品券などの返礼品が${ITEMS.length}件ほどあります（${updatedLabel}時点・当サイト調べ）。` },
    { q: '盆栽の返礼品が多い自治体はどこですか？', a: `件数が多いのは${topMunis.map(([m, n]) => `${m}（${n}件）`).join('、')}です。盆栽ばさみなど刃物の産地や、盆栽園のある自治体が中心です。` },
    ...(trees.length ? [{ q: '盆栽の返礼品は、寄付額いくらくらいからありますか？', a: `盆栽（樹）の返礼品は寄付額${formatPrice(Math.min(...trees.map(t => t.price)))}から、中央値は${formatPrice(median(trees.map(t => t.price)))}でした（${updatedLabel}時点）。` }] : []),
    { q: '寄付額1万円以下で選べる盆栽の返礼品はありますか？', a: `${bands[0].list.length}件ありました（${updatedLabel}時点）。寄付額別では、${bands.map(b => `${b.label}が${b.list.length}件`).join('、')}です。` },
    ...(() => { const top = furusatoRanking(ITEMS, 3); return top.length === 3 ? [{ q: '人気の盆栽の返礼品はどれですか？', a: `楽天ふるさと納税のレビュー件数が多いのは、${top.map(t => `${t.muni}の「${t.name.slice(0, 24)}」（レビュー${t.reviewCount}件）`).join('、')}です（${updatedLabel}時点）。` }] : [] })(),
    { q: '寄付はいつまでにすればよいですか？', a: 'ふるさと納税の控除は、1月1日〜12月31日に寄付した分がその年の分になります。年末は申し込みが集中するため、早めの寄付がおすすめです。控除の上限額は、収入や家族構成によって変わります。' },
  ]
  const pageUrl = `${SITE_URL}/furusato`

  const card = (item: FurusatoItem) => <FurusatoCard key={item.code} item={item} garden={gardenOf(item)} />

  return (
    <div className={`${CONTAINER} pb-16 lg:pb-24`}>
      <BreadcrumbStructuredData breadcrumbs={[{ name: 'ホーム', url: SITE_URL, position: 1 }, { name: '盆栽のふるさと納税', url: pageUrl, position: 2 }]} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(furusatoItemListJsonLd(shownItems, '盆栽のふるさと納税の返礼品')) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd({ '@context': 'https://schema.org', '@type': 'WebPage', name: '盆栽のふるさと納税', url: pageUrl, ...(furusatoUpdatedISO ? { dateModified: furusatoUpdatedISO } : {}), description: points[0] }) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd({ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: faq.map(f => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })) }) }} />
      <PageHeading
        eyebrow="ふるさと納税"
        photo={heroPhoto('/images/selections/photos/celebration-bonsai.jpg', '鉢に植えられた松の盆栽')}
        crumbs={[{ label: 'ホーム', href: '/' }, { label: '盆栽のふるさと納税' }]}
        title="盆栽のふるさと納税"
        lead={`楽天ふるさと納税の返礼品から、盆栽・苔玉・盆栽道具など${ITEMS.length}件（${munis}自治体）をまとめました。寄付額と自治体で比べられます。`}
      />
      <PrDisclosure className="mt-5" />
      <FurusatoDeadline className="mt-4" />
      <FurusatoSummary points={points} className="mt-5" />

      <dl className="mt-6 grid grid-cols-2 border-l border-t border-line bg-white lg:grid-cols-4">
        {[
          { k: '盆栽の返礼品', v: `${ITEMS.length}件`, note: `${munis}の自治体` },
          { k: '盆栽（樹）の寄付額', v: trees.length ? `中央値 ${formatPrice(median(trees.map(t => t.price)))}` : '—', note: trees.length ? `${trees.length}件` : '' },
          { k: '盆栽道具の寄付額', v: tools.length ? `中央値 ${formatPrice(median(tools.map(t => t.price)))}` : '—', note: tools.length ? `${tools.length}件` : '' },
          { k: '掲載中の盆栽園の返礼品', v: `${withGarden.length}件`, note: '園のページへ移れます' },
        ].map(x => (
          <div key={x.k} className="border-b border-r border-line px-4 py-4">
            <dt className="text-[11.5px] text-ink-muted">{x.k}</dt>
            <dd className="mt-1 font-mincho text-[18px] font-bold leading-tight text-ink lg:text-[22px]">{x.v}</dd>
            <dd className="mt-1 text-[11px] text-ink-muted">{x.note}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-2 text-[11px] text-ink-muted">楽天ふるさと納税の返礼品から当サイトが集計しました（{updatedLabel}時点）。寄付額や受付の状況は変わることがあります。</p>

      <nav aria-label="返礼品の種類" className="mt-6 flex flex-wrap gap-2">
        {SECTIONS.filter(s => ITEMS.some(i => s.kind.includes(i.kind))).map(s => (
          <a key={s.id} href={`#${s.id}`} className="inline-flex min-h-10 items-center border border-line bg-white px-3 text-[12.5px] text-ink hover:border-ink">{s.title.replace('の返礼品', '')}</a>
        ))}
      </nav>

      <div className="mt-4 border border-line bg-white px-4 py-3">
        <p className="text-[12.5px] font-bold text-ink">種類別にくわしく比べる</p>
        <ul className="mt-1.5 flex flex-wrap gap-x-5 gap-y-1">
          {FURUSATO_KIND_PAGES.map(p => (
            <li key={p.slug}><Link href={`/furusato/${p.slug}`} className="inline-flex min-h-11 items-center text-[13px] text-ink underline hover:text-gold-dark">{p.label}のふるさと納税（{ITEMS.filter(i => p.kinds.includes(i.kind)).length}件）</Link></li>
          ))}
        </ul>
      </div>

      <FurusatoRanking id="ranking" title="レビューの多い盆栽の返礼品ランキング" items={furusatoRanking(ITEMS, 10)} place="ranking" className="pt-12 lg:pt-16" />

      {SECTIONS.map(s => {
        const list = ITEMS.filter(i => s.kind.includes(i.kind))
        if (!list.length) return null
        return (
          <section key={s.id} aria-labelledby={s.id} className="pt-12 lg:pt-16">
            <h2 id={s.id} className="font-mincho text-xl font-bold tracking-[0.06em] text-ink lg:text-[24px]">{s.title}<span className="ml-2 text-[13px] font-normal text-ink-muted">{list.length}件</span></h2>
            <p className="mt-2 max-w-[760px] text-[13.5px] leading-[1.9] text-ink-soft">{s.lead}</p>
            <ul className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5" data-list={`furusato_${s.id}`}>
              {list.slice(0, s.limit).map(card)}
            </ul>
            {list.length > s.limit && <p className="mt-3 text-[12px] text-ink-muted">ほかに{list.length - s.limit}件あります（レビューの多い順に{s.limit}件を表示）。</p>}
            {(() => { const kp = furusatoKindPageOf(s.kind[0]); return kp ? <Link href={`/furusato/${kp.slug}`} className="mt-3 inline-flex min-h-11 items-center border-b border-ink text-[13px] text-ink hover:text-gold-dark">{kp.label}の返礼品をすべて見る（{list.length}件・種類別） ›</Link> : null })()}
          </section>
        )
      })}

      <section aria-labelledby="kifugaku" className="pt-12 lg:pt-16">
        <h2 id="kifugaku" className="font-mincho text-xl font-bold tracking-[0.06em] text-ink lg:text-[24px]">寄付額別に選ぶ</h2>
        <p className="mt-2 max-w-[760px] text-[13.5px] leading-[1.9] text-ink-soft">寄付額の区切りごとに、レビューの多い返礼品を6件ずつ挙げました。</p>
        <nav aria-label="寄付額" className="mt-4 flex flex-wrap gap-2">
          {bands.map(b => (
            <a key={b.id} href={`#${b.id}`} className="inline-flex min-h-10 items-center border border-line bg-white px-3 text-[12.5px] text-ink hover:border-ink">{b.label}<span className="ml-1 text-ink-muted">{b.list.length}</span></a>
          ))}
        </nav>
        <div className="mt-4 grid gap-4 lg:grid-cols-2">
          {bands.filter(b => b.list.length).map(b => (
            <div key={b.id} className="border border-line bg-white px-4 py-4">
              <h3 id={b.id} className="text-[15px] font-bold text-ink">寄付額{b.label}の盆栽の返礼品<span className="ml-2 text-[12px] font-normal text-ink-muted">{b.list.length}件</span></h3>
              <ul className="mt-2 divide-y divide-line" data-list={`furusato_band_${b.id}`}>
                {b.list.slice(0, 6).map(i => (
                  <li key={i.code} data-aff="rakuten" data-shop-name={i.muni}>
                    <a href={i.url} target="_blank" rel="sponsored noopener" data-place="furusato_band" className="flex min-h-12 items-center gap-3 py-2 text-[13px] text-ink hover:text-gold-dark">
                      <span className="min-w-0 flex-1"><span className="line-clamp-1">{i.name}</span><span className="block text-[11.5px] text-ink-muted">{i.muni}{i.reviewCount > 0 ? `・レビュー${i.reviewCount}件` : ''}</span></span>
                      <span className="shrink-0 font-mincho font-bold">{formatPrice(i.price)}</span>
                      <span aria-hidden="true" className="shrink-0 text-ink-muted">↗</span>
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>

      <section aria-labelledby="faq" className="pt-12 lg:pt-16">
        <h2 id="faq" className="font-mincho text-xl font-bold tracking-[0.06em] text-ink lg:text-[24px]">よくある質問</h2>
        <dl className="mt-4 max-w-[860px] border-t border-line">
          {faq.map(f => (
            <div key={f.q} className="border-b border-line py-3.5">
              <dt className="text-[14px] font-bold text-ink">{f.q}</dt>
              <dd className="mt-1 text-[13px] leading-[1.85] text-ink-soft">{f.a}</dd>
            </div>
          ))}
        </dl>
      </section>

      <div className="mt-10 flex flex-wrap gap-x-6 gap-y-2 text-[13.5px]">
        <Link href="/products" className="inline-flex min-h-11 items-center border-b border-ink text-ink hover:text-gold-dark">通販の盆栽を値段で比べる ›</Link>
        <Link href="/nedan" className="inline-flex min-h-11 items-center border-b border-ink text-ink hover:text-gold-dark">盆栽の値段・相場 ›</Link>
        <Link href="/gardens" className="inline-flex min-h-11 items-center border-b border-ink text-ink hover:text-gold-dark">盆栽を買える盆栽園を探す ›</Link>
      </div>
    </div>
  )
}
