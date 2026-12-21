import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { jsonLd } from '@/lib/json-ld'
import { SITE_URL } from '@/lib/site'
import { formatPrice } from '@/lib/utils'
import { heroPhoto } from '@/lib/hero-photo'
import { FURUSATO_ITEMS, FURUSATO_KIND_PAGES, FURUSATO_BANDS, furusatoUpdatedLabel, furusatoUpdatedISO, furusatoYearMonth, median, countByMuni, furusatoGardenMatcher, furusatoGroupOf, furusatoItemListJsonLd, furusatoRanking, type FurusatoItem } from '@/lib/furusato'
import { FurusatoSummary } from '@/components/furusato/FurusatoSummary'
import { FurusatoRanking } from '@/components/furusato/FurusatoRanking'
import { FurusatoCard } from '@/components/furusato/FurusatoCard'
import { FurusatoDeadline } from '@/components/furusato/FurusatoDeadline'
import { CONTAINER, PageHeading } from '@/components/ui/design'
import { PrDisclosure } from '@/components/ui/PrDisclosure'
import { BreadcrumbStructuredData } from '@/components/seo/StructuredData'

// 盆栽のふるさと納税の種類別ページ（盆栽ばさみ・苔玉・盆栽）。種類の定義は src/lib/furusato.ts の FURUSATO_KIND_PAGES

export const dynamicParams = false
export function generateStaticParams() {
  return FURUSATO_KIND_PAGES.map(p => ({ kind: p.slug }))
}

const pageOf = (slug: string) => FURUSATO_KIND_PAGES.find(p => p.slug === slug) ?? null
const itemsOf = (slug: string) => {
  const p = pageOf(slug)
  return p ? FURUSATO_ITEMS.filter(i => p.kinds.includes(i.kind)) : []
}

export function generateMetadata({ params }: { params: { kind: string } }): Metadata {
  const p = pageOf(params.kind)
  if (!p) return {}
  const items = itemsOf(p.slug)
  const munis = new Set(items.map(i => i.muni)).size
  const prices = items.map(i => i.price)
  return {
    title: `${p.title}｜返礼品${items.length}件を寄付額・自治体で比較${furusatoYearMonth ? `【${furusatoYearMonth}】` : ''} - 盆栽コレクション`,
    description: `楽天ふるさと納税の${p.label}の返礼品${items.length}件（${munis}自治体）を、${p.groups.slice(0, 3).map(g => g.label.replace(/の苔玉|の盆栽/, '')).join('・')}などの種類ごとにまとめました。寄付額は${formatPrice(Math.min(...prices))}〜${formatPrice(Math.max(...prices))}。選び方と自治体別の件数も紹介します。`,
    alternates: { canonical: `/furusato/${p.slug}` },
  }
}

export default async function FurusatoKindPage({ params }: { params: { kind: string } }) {
  const p = pageOf(params.kind)
  if (!p) notFound()
  const items = itemsOf(p.slug)
  const gardenOf = await furusatoGardenMatcher()

  // 名前で小分けする（上の group から順に当てはめる）
  const buckets = new Map<string, FurusatoItem[]>()
  for (const i of items) {
    const id = furusatoGroupOf(p, i).id
    buckets.set(id, [...(buckets.get(id) ?? []), i])
  }
  const groups = [...p.groups, { ...p.rest, re: /$^/ }]
    .map(g => ({ ...g, list: (buckets.get(g.id) ?? []).sort((a, b) => a.price - b.price || b.reviewCount - a.reviewCount) }))
    .filter(g => g.list.length)

  const prices = items.map(i => i.price)
  const munis = countByMuni(items)
  const withGarden = items.filter(i => gardenOf(i))
  const cheapest = groups.map(g => ({ label: g.label, min: Math.min(...g.list.map(i => i.price)), n: g.list.length }))
  const topGroups = (list: FurusatoItem[], n = 2) => {
    const c = new Map<string, number>()
    for (const i of list) { const l = furusatoGroupOf(p, i).label; c.set(l, (c.get(l) ?? 0) + 1) }
    return [...c.entries()].sort((a, b) => b[1] - a[1]).slice(0, n)
  }
  const bands = FURUSATO_BANDS.map(b => ({ ...b, list: items.filter(i => b.test(i.price)) }))
  const biggestGroup = [...groups].sort((a, b) => b.list.length - a.list.length)[0]
  const under1 = bands[0].list.length
  const points = [
    `楽天ふるさと納税の${p.label}の返礼品は${items.length}件（${munis.length}自治体）。寄付額は${formatPrice(Math.min(...prices))}〜${formatPrice(Math.max(...prices))}、中央値は${formatPrice(median(prices))}です。`,
    `いちばん多いのは${biggestGroup.label}（${biggestGroup.list.length}件）。${groups.length > 1 ? `ほかに${groups.filter(g => g !== biggestGroup).sort((a, b) => b.list.length - a.list.length).slice(0, 3).map(g => `${g.label}（${g.list.length}件）`).join('、')}があります。` : ''}`,
    `返礼品が多い自治体は${munis.slice(0, 3).map(m => `${m.muni}（${m.count}件）`).join('、')}です。`,
    `寄付額1万円までの返礼品は${under1}件${under1 ? `、いちばん多い価格帯は${[...bands].sort((a, b) => b.list.length - a.list.length)[0].label}（${[...bands].sort((a, b) => b.list.length - a.list.length)[0].list.length}件）` : ''}です。`,
  ]
  // 産地（自治体）ごとの件数・多い種類・作り手（返礼品の名前の［］にある名前）
  const makersOf = (list: FurusatoItem[]) => {
    const c = new Map<string, number>()
    for (const i of list) for (const m of i.name.matchAll(/[\[［]([^\]］\d]{2,8})[\]］]/g)) c.set(m[1], (c.get(m[1]) ?? 0) + 1)
    return [...c.entries()].sort((a, b) => b[1] - a[1]).slice(0, 4)
  }
  const origins = p.origins ? munis.filter(m => p.origins![m.muni]).map(m => {
    const list = items.filter(i => i.muni === m.muni)
    return { ...m, note: p.origins![m.muni], kinds: topGroups(list), makers: makersOf(list) }
  }) : []

  const faq = [
    { q: `${p.label}のふるさと納税の返礼品はいくつありますか？`, a: `楽天ふるさと納税では${items.length}件（${munis.length}自治体）ありました（${furusatoUpdatedLabel}時点・当サイト調べ）。寄付額は${formatPrice(Math.min(...prices))}〜${formatPrice(Math.max(...prices))}、中央値は${formatPrice(median(prices))}です。` },
    { q: `${p.label}の返礼品が多い自治体はどこですか？`, a: `件数が多いのは${munis.slice(0, 4).map(m => `${m.muni}（${m.count}件）`).join('、')}です。` },
    { q: '種類ごとの寄付額はいくらからですか？', a: cheapest.map(c => `${c.label}は${formatPrice(c.min)}から（${c.n}件）`).join('、') + `でした（${furusatoUpdatedLabel}時点）。` },
    { q: `寄付額1万円以下で選べる${p.label}の返礼品はありますか？`, a: under1 ? `${under1}件ありました（${furusatoUpdatedLabel}時点）。寄付額別では、${bands.map(b => `${b.label}が${b.list.length}件`).join('、')}です。` : `寄付額1万円以下の返礼品は見つかりませんでした（${furusatoUpdatedLabel}時点）。寄付額別では、${bands.map(b => `${b.label}が${b.list.length}件`).join('、')}です。` },
    { q: '寄付はいつまでにすればよいですか？', a: 'ふるさと納税の控除は、1月1日〜12月31日に寄付した分がその年の分になります。控除の上限額は、収入や家族構成によって変わります。' },
  ]
  const pageUrl = `${SITE_URL}/furusato/${p.slug}`
  const others = FURUSATO_KIND_PAGES.filter(x => x.slug !== p.slug)

  return (
    <div className={`${CONTAINER} pb-16 lg:pb-24`}>
      <BreadcrumbStructuredData breadcrumbs={[{ name: 'ホーム', url: SITE_URL, position: 1 }, { name: '盆栽のふるさと納税', url: `${SITE_URL}/furusato`, position: 2 }, { name: p.title, url: pageUrl, position: 3 }]} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(furusatoItemListJsonLd(items, `${p.title}の返礼品`)) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd({ '@context': 'https://schema.org', '@type': 'WebPage', name: p.title, url: pageUrl, ...(furusatoUpdatedISO ? { dateModified: furusatoUpdatedISO } : {}), description: points[0] }) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd({ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: faq.map(f => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })) }) }} />
      <PageHeading
        eyebrow="ふるさと納税"
        photo={heroPhoto(p.photo.src, p.photo.alt)}
        crumbs={[{ label: 'ホーム', href: '/' }, { label: '盆栽のふるさと納税', href: '/furusato' }, { label: p.label }]}
        title={p.title}
        lead={p.lead(items.length, munis.length)}
      />
      <PrDisclosure className="mt-5" />
      <FurusatoDeadline className="mt-4" />
      <FurusatoSummary points={points} className="mt-5" />

      <dl className="mt-6 grid grid-cols-2 border-l border-t border-line bg-white lg:grid-cols-4">
        {[
          { k: '返礼品', v: `${items.length}件`, note: `${munis.length}の自治体` },
          { k: '寄付額の中央値', v: formatPrice(median(prices)), note: '真ん中の寄付額' },
          { k: '寄付額の幅', v: `${formatPrice(Math.min(...prices))}〜`, note: `最高 ${formatPrice(Math.max(...prices))}` },
          { k: '掲載中の盆栽園の返礼品', v: `${withGarden.length}件`, note: withGarden.length ? '園のページへ移れます' : '—' },
        ].map(x => (
          <div key={x.k} className="border-b border-r border-line px-4 py-4">
            <dt className="text-[11.5px] text-ink-muted">{x.k}</dt>
            <dd className="mt-1 font-mincho text-[18px] font-bold leading-tight text-ink lg:text-[22px]">{x.v}</dd>
            <dd className="mt-1 text-[11px] text-ink-muted">{x.note}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-2 text-[11px] text-ink-muted">楽天ふるさと納税の返礼品から当サイトが集計しました（{furusatoUpdatedLabel}時点）。寄付額や受付の状況は変わることがあります。</p>

      <nav aria-label="種類" className="mt-6 flex flex-wrap gap-2">
        {groups.map(g => (
          <a key={g.id} href={`#${g.id}`} className="inline-flex min-h-10 items-center border border-line bg-white px-3 text-[12.5px] text-ink hover:border-ink">{g.label}<span className="ml-1 text-ink-muted">{g.list.length}</span></a>
        ))}
      </nav>

      <FurusatoRanking id="ranking" title={`レビューの多い${p.label}の返礼品`} items={furusatoRanking(items, 5)} place="ranking" className="pt-10 lg:pt-14" />

      <section aria-labelledby="kifugaku" className="pt-10 lg:pt-14">
        <h2 id="kifugaku" className="font-mincho text-xl font-bold tracking-[0.06em] text-ink lg:text-[24px]">寄付額別の{p.label}の返礼品</h2>
        <div className="mt-4 max-w-[760px] overflow-x-auto">
          <table className="w-full border-collapse bg-white text-[13px]">
            <thead>
              <tr className="border-b border-line text-left text-[12px] text-ink-muted">
                <th scope="col" className="px-3 py-2 font-normal">寄付額</th>
                <th scope="col" className="px-3 py-2 text-right font-normal">件数</th>
                <th scope="col" className="px-3 py-2 font-normal">多い種類</th>
              </tr>
            </thead>
            <tbody>
              {bands.map(b => (
                <tr key={b.id} className="border-b border-line">
                  <th scope="row" className="whitespace-nowrap px-3 py-2 text-left font-normal text-ink">{b.label}</th>
                  <td className="px-3 py-2 text-right text-ink">{b.list.length}件</td>
                  <td className="px-3 py-2 text-ink-soft">{b.list.length ? topGroups(b.list).map(([l, n]) => `${l}（${n}）`).join('、') : '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-2 text-[11.5px] text-ink-muted">下の一覧は、種類ごとに寄付額の安い順に並べています。</p>
      </section>

      {origins.length > 0 && (
        <section aria-labelledby="sanchi" className="pt-10 lg:pt-14">
          <h2 id="sanchi" className="font-mincho text-xl font-bold tracking-[0.06em] text-ink lg:text-[24px]">{p.label}の産地と返礼品</h2>
          <div className="mt-4 grid gap-3 lg:grid-cols-3">
            {origins.map(o => (
              <div key={o.muni} className="border border-line bg-white px-4 py-4">
                <h3 className="text-[15px] font-bold text-ink">{o.muni}<span className="ml-2 text-[12px] font-normal text-ink-muted">{o.count}件</span></h3>
                <p className="mt-1.5 text-[13px] leading-[1.85] text-ink-soft">{o.note}</p>
                <dl className="mt-2 space-y-0.5 text-[12.5px] text-ink-soft">
                  <div className="flex gap-2"><dt className="shrink-0 text-ink-muted">寄付額</dt><dd>{o.min === o.max ? formatPrice(o.min) : `${formatPrice(o.min)}〜${formatPrice(o.max)}`}</dd></div>
                  <div className="flex gap-2"><dt className="shrink-0 text-ink-muted">多い種類</dt><dd>{o.kinds.map(([l, n]) => `${l}（${n}）`).join('、')}</dd></div>
                  {o.makers.length > 0 && <div className="flex gap-2"><dt className="shrink-0 text-ink-muted">作り手</dt><dd>{o.makers.map(([m, n]) => `${m}（${n}）`).join('、')}</dd></div>}
                </dl>
              </div>
            ))}
          </div>
          <p className="mt-2 text-[11.5px] text-ink-muted">件数・種類・作り手は、楽天ふるさと納税の返礼品の名前から当サイトが数えたものです（{furusatoUpdatedLabel}時点）。</p>
        </section>
      )}

      <section aria-labelledby="erabikata" className="pt-10 lg:pt-14">
        <h2 id="erabikata" className="font-mincho text-xl font-bold tracking-[0.06em] text-ink lg:text-[24px]">{p.label}の返礼品の選び方</h2>
        <div className="mt-4 grid gap-3 lg:grid-cols-3">
          {p.tips.map(t => (
            <div key={t.h} className="border border-line bg-white px-4 py-4">
              <h3 className="text-[14px] font-bold text-ink">{t.h}</h3>
              <p className="mt-1.5 text-[13px] leading-[1.85] text-ink-soft">{t.p}</p>
            </div>
          ))}
        </div>
      </section>

      {groups.map(g => (
        <section key={g.id} aria-labelledby={g.id} className="pt-12 lg:pt-16">
          <h2 id={g.id} className="font-mincho text-xl font-bold tracking-[0.06em] text-ink lg:text-[24px]">{g.label}<span className="ml-2 text-[13px] font-normal text-ink-muted">{g.list.length}件</span></h2>
          <p className="mt-2 max-w-[760px] text-[13.5px] leading-[1.9] text-ink-soft">{g.note}寄付額の安い順に並べています。</p>
          <ul className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5" data-list={`furusato_${p.slug}_${g.id}`}>
            {g.list.map(i => <FurusatoCard key={i.code} item={i} garden={gardenOf(i)} />)}
          </ul>
        </section>
      ))}

      <section aria-labelledby="jichitai" className="pt-12 lg:pt-16">
        <h2 id="jichitai" className="font-mincho text-xl font-bold tracking-[0.06em] text-ink lg:text-[24px]">自治体別の{p.label}の返礼品</h2>
        <div className="mt-4 max-w-[760px] overflow-x-auto">
          <table className="w-full border-collapse bg-white text-[13px]">
            <thead>
              <tr className="border-b border-line text-left text-[12px] text-ink-muted">
                <th scope="col" className="px-3 py-2 font-normal">自治体</th>
                <th scope="col" className="px-3 py-2 text-right font-normal">件数</th>
                <th scope="col" className="px-3 py-2 text-right font-normal">寄付額</th>
              </tr>
            </thead>
            <tbody>
              {munis.map(m => (
                <tr key={m.muni} className="border-b border-line">
                  <th scope="row" className="px-3 py-2 text-left font-normal text-ink">{m.muni}</th>
                  <td className="px-3 py-2 text-right text-ink">{m.count}件</td>
                  <td className="whitespace-nowrap px-3 py-2 text-right text-ink-soft">{m.min === m.max ? formatPrice(m.min) : `${formatPrice(m.min)}〜${formatPrice(m.max)}`}</td>
                </tr>
              ))}
            </tbody>
          </table>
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
        <Link href="/furusato" className="inline-flex min-h-11 items-center border-b border-ink text-ink hover:text-gold-dark">盆栽のふるさと納税（すべての返礼品） ›</Link>
        {others.map(o => (
          <Link key={o.slug} href={`/furusato/${o.slug}`} className="inline-flex min-h-11 items-center border-b border-ink text-ink hover:text-gold-dark">{o.label}のふるさと納税 ›</Link>
        ))}
        {p.links.map(l => (
          <Link key={l.href} href={l.href} className="inline-flex min-h-11 items-center border-b border-ink text-ink hover:text-gold-dark">{l.label} ›</Link>
        ))}
      </div>
    </div>
  )
}
