import type { Metadata } from 'next'
import Link from 'next/link'
import { jsonLd } from '@/lib/json-ld'
import { SITE_URL } from '@/lib/site'
import { heroPhoto } from '@/lib/hero-photo'
import { getGardenList } from '@/lib/gardens-list'
import { PROGRAM_TYPE_LABEL, TAIKEN_CHECKED_AT, TAIKEN_DETAIL_PLACE_COUNT, TAIKEN_REGIONS, buildTaikenPlaces, durationMinutes, priceRows } from '@/lib/taiken'
import { BreadcrumbStructuredData } from '@/components/seo/StructuredData'
import { CONTAINER, PageHeading, SectionTitle } from '@/components/ui/design'
import { ResearchDatasetJsonLd, ResearchSummary, formatResearchDate, type ResearchInfo } from '@/components/research/ResearchSummary'

// 自社調べ：盆栽体験・盆栽教室の料金相場（/taiken のデータを、調査として集計する）
const PATH = '/chosa/taiken-ryokin'

const quantile = (sorted: number[], q: number) => {
  if (sorted.length === 0) return 0
  const pos = (sorted.length - 1) * q
  const lo = Math.floor(pos)
  const hi = Math.ceil(pos)
  return Math.round(sorted[lo] + (sorted[hi] - sorted[lo]) * (pos - lo))
}
const yen = (n: number) => `${n.toLocaleString('ja-JP')}円`
const minutesLabel = (m: number) => (m % 60 === 0 ? `${m / 60}時間` : m > 60 ? `${Math.floor(m / 60)}時間${m % 60}分` : `${m}分`)

async function study() {
  const gardens = await getGardenList()
  const places = buildTaikenPlaces(gardens)
  const rows = priceRows(places)
  const oneday = rows.filter(r => r.program.type === 'oneday')
  const prices = oneday.map(r => r.program.priceMin as number).sort((a, b) => a - b)
  const minutes = oneday.map(r => durationMinutes(r.program.duration)).filter((n): n is number => n !== null && n <= 300).sort((a, b) => a - b)
  const checkedPrograms = places.filter(p => !p.stale).flatMap(p => p.programs)
  const takeHome = checkedPrograms.filter(p => p.takeHome === true).length
  const english = places.filter(p => p.kinds.includes('english')).length
  const regions = TAIKEN_REGIONS.map(r => ({ label: r.label, count: places.filter(p => r.prefectures.includes(p.prefecture)).length })).filter(r => r.count > 0).sort((a, b) => b.count - a.count)
  const stats = prices.length
    ? { n: prices.length, median: quantile(prices, 0.5), low: quantile(prices, 0.25), high: quantile(prices, 0.75), min: prices[0], max: prices[prices.length - 1] }
    : null
  const time = minutes.length >= 5 ? { n: minutes.length, median: quantile(minutes, 0.5), min: minutes[0], max: minutes[minutes.length - 1] } : null
  return { places, rows, stats, time, takeHome, english, regions }
}

export async function generateMetadata(): Promise<Metadata> {
  const { stats, places } = await study()
  return {
    title: stats
      ? `盆栽体験の料金相場は${yen(stats.median)}【自社調べ・${places.length}園】所要時間・持ち帰り・地域別の調査 - 盆栽コレクション`
      : '盆栽体験・盆栽教室の料金相場【自社調べ】 - 盆栽コレクション',
    description: stats
      ? `全国の盆栽園の公式サイトで、盆栽体験・盆栽教室の料金を調べました（${formatResearchDate(TAIKEN_CHECKED_AT)}調査）。1回の体験の料金は中央値${yen(stats.median)}、半数が${yen(stats.low)}〜${yen(stats.high)}の間でした。所要時間、持ち帰り、英語対応、地域別の数もまとめています。`
      : '全国の盆栽園の公式サイトで、盆栽体験・盆栽教室の料金を調べました。',
    alternates: { canonical: PATH },
  }
}

export default async function TaikenRyokinStudy() {
  const { places, rows, stats, time, takeHome, english, regions } = await study()
  const info: ResearchInfo = {
    date: TAIKEN_CHECKED_AT,
    target: `体験・教室があると分かった全国の盆栽園${places.length}園のうち、公式サイトで内容を確かめられた${TAIKEN_DETAIL_PLACE_COUNT}園`,
    count: stats ? `料金が分かる1回の体験 ${stats.n}件（教室・個人講習を含む料金の記録は${rows.length}件）` : '—',
    method: '各園の公式サイトに書かれている料金・所要時間・日程・持ち帰りの有無を、人が読んで記録しました。料金は最も安いコースの金額（税込・税別は公式サイトの表記どおり）。情報が古いと判断した園は集計から除いています。',
    findings: [
      ...(stats ? [
        `盆栽体験（1回の体験）の料金は、中央値${yen(stats.median)}でした（${formatResearchDate(TAIKEN_CHECKED_AT)}時点・${stats.n}件）。`,
        `半数の体験が${yen(stats.low)}〜${yen(stats.high)}の間にあり、最も安いものは${yen(stats.min)}、最も高いものは${yen(stats.max)}でした。`,
      ] : []),
      ...(time ? [`所要時間は中央値で${minutesLabel(time.median)}ほどで、多くが${minutesLabel(time.min)}〜${minutesLabel(Math.min(time.max, 180))}に収まります。`] : []),
      `作った盆栽を持ち帰れると公式サイトに明記している体験は${takeHome}件ありました。`,
      `体験・教室がある盆栽園は全国で${places.length}園あり、${regions.slice(0, 2).map(r => `${r.label}（${r.count}園）`).join('と')}に多く集まっています。`,
      ...(english > 0 ? [`英語での案内に対応している園は${english}園でした。訪日客向けの体験も増えています。`] : []),
    ],
  }
  const faq = stats ? [
    { q: '盆栽体験の料金の相場はいくらですか？', a: `全国の盆栽園の公式サイトを調べたところ、1回の体験の料金は中央値${yen(stats.median)}で、半数が${yen(stats.low)}〜${yen(stats.high)}の間でした（${formatResearchDate(TAIKEN_CHECKED_AT)}・盆栽コレクション調べ）。鉢や材料代が含まれるかどうかで差が出ます。` },
    ...(time ? [{ q: '盆栽体験にはどれくらい時間がかかりますか？', a: `公式サイトに所要時間が書かれていた体験では、中央値で${minutesLabel(time.median)}ほどでした。苔玉づくりなど短いものは1時間以内、本格的な体験は2時間以上かかることもあります。` }] : []),
    { q: '体験で作った盆栽は持ち帰れますか？', a: `持ち帰れる体験が多く、公式サイトに持ち帰りを明記していた体験は${takeHome}件ありました。持ち帰ったあとの世話の仕方も教えてもらえることが多いです。` },
  ] : []

  return (
    <div className={`${CONTAINER} pb-16 lg:pb-24`}>
      <BreadcrumbStructuredData
        breadcrumbs={[
          { name: 'ホーム', url: SITE_URL, position: 1 },
          { name: '調査データ', url: `${SITE_URL}/chosa`, position: 2 },
          { name: '盆栽体験の料金相場', url: `${SITE_URL}${PATH}`, position: 3 },
        ]}
      />
      <ResearchDatasetJsonLd name="盆栽体験・盆栽教室の料金相場（自社調べ）" description={info.findings.join('')} path={PATH} info={info} keywords={['盆栽体験', '盆栽教室', '料金', '相場', '所要時間']} />
      {faq.length > 0 && (
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd({ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: faq.map(f => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })) }) }} />
      )}
      <PageHeading
        eyebrow="調査データ"
        photo={heroPhoto('/images/articles/photos/bonsai-experience-programs-complete-guide-1.jpg', '盆栽の体験教室')}
        title="盆栽体験の料金相場"
        lead={`全国の盆栽園の公式サイトで、盆栽体験・盆栽教室の料金と所要時間を調べました（${formatResearchDate(TAIKEN_CHECKED_AT)}調査）。`}
        crumbs={[{ label: 'ホーム', href: '/' }, { label: '調査データ', href: '/chosa' }, { label: '盆栽体験の料金相場' }]}
      />

      <ResearchSummary info={info} className="mt-8 lg:mt-10" />

      <section aria-labelledby="regions" className="mt-12 lg:mt-16">
        <SectionTitle><span id="regions">地域ごとの、体験・教室がある盆栽園の数</span></SectionTitle>
        <ul className="mt-4 grid grid-cols-2 border-l border-t border-line bg-white sm:grid-cols-3">
          {regions.map(r => (
            <li key={r.label} className="border-b border-r border-line px-4 py-3">
              <p className="text-[12.5px] text-ink-muted">{r.label}</p>
              <p className="font-mincho text-[22px] font-bold text-ink">{r.count}<span className="ml-1 text-[13px] font-normal">園</span></p>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="price-list" className="mt-12 lg:mt-16">
        <SectionTitle><span id="price-list">料金の一覧（安い順）</span></SectionTitle>
        <p className="mt-2 text-[13px] leading-[1.8] text-ink-soft">1回で参加できる体験と個人講習で、料金が公式サイトに書かれていたものです。料金は変わることがあるので、申し込む前に各園の公式サイトで確かめてください。</p>
        <div className="mt-4 overflow-x-auto border border-line bg-white">
          <table className="w-full min-w-[640px] text-left text-[13px]">
            <thead className="bg-paper-deep text-[12px] text-ink-soft">
              <tr>
                <th className="px-3 py-2.5 font-bold">盆栽園</th>
                <th className="px-3 py-2.5 font-bold">内容</th>
                <th className="px-3 py-2.5 font-bold">種類</th>
                <th className="px-3 py-2.5 font-bold">料金</th>
                <th className="px-3 py-2.5 font-bold">時間</th>
              </tr>
            </thead>
            <tbody>
              {rows.map(({ place, program }) => (
                <tr key={`${place.id}-${program.title}`} className="border-t border-line align-top">
                  <td className="px-3 py-2.5"><Link href={`/gardens/${place.id}`} className="font-bold text-ink hover:text-gold-dark">{place.name}</Link><span className="block text-[11.5px] text-ink-muted">{place.prefecture}{place.city}</span></td>
                  <td className="px-3 py-2.5 text-ink-soft">{program.title}</td>
                  <td className="whitespace-nowrap px-3 py-2.5 text-ink-soft">{PROGRAM_TYPE_LABEL[program.type]}</td>
                  <td className="whitespace-nowrap px-3 py-2.5 font-bold text-ink">{yen(program.priceMin as number)}〜</td>
                  <td className="px-3 py-2.5 text-ink-soft">{program.duration ?? '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {faq.length > 0 && (
        <section aria-labelledby="faq" className="mt-12 lg:mt-16">
          <SectionTitle><span id="faq">よくある質問</span></SectionTitle>
          <dl className="mt-4 border-t border-line">
            {faq.map(f => (
              <div key={f.q} className="border-b border-line py-4">
                <dt className="font-mincho text-[16px] font-bold text-ink">{f.q}</dt>
                <dd className="mt-1.5 text-[14.5px] leading-[1.9] text-ink-soft">{f.a}</dd>
              </div>
            ))}
          </dl>
        </section>
      )}

      <div className="mt-12 flex flex-wrap gap-3">
        <Link href="/taiken" className="inline-flex min-h-12 items-center bg-ink px-5 text-[14px] font-bold text-white hover:bg-ink/85">地域や内容から体験・教室を探す ›</Link>
        <Link href="/chosa" className="inline-flex min-h-12 items-center border border-ink bg-white px-5 text-[14px] text-ink hover:bg-paper-deep">ほかの調査データ ›</Link>
      </div>
    </div>
  )
}
