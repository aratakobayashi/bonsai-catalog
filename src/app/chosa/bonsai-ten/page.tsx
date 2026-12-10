import type { Metadata } from 'next'
import Link from 'next/link'
import { jsonLd } from '@/lib/json-ld'
import { SITE_URL } from '@/lib/site'
import { heroPhoto } from '@/lib/hero-photo'
import { supabaseServer } from '@/lib/supabase-server'
import { eventHref } from '@/lib/event-url'
import { TAIKEN_REGIONS } from '@/lib/taiken'
import { BreadcrumbStructuredData } from '@/components/seo/StructuredData'
import { CONTAINER, PageHeading, SectionTitle } from '@/components/ui/design'
import { ResearchDatasetJsonLd, ResearchSummary, formatResearchDate, type ResearchInfo } from '@/components/research/ResearchSummary'

// 自社調べ：盆栽展の開催状況（当サイトに登録している盆栽展・即売会・ワークショップを集計する）
const PATH = '/chosa/bonsai-ten'
// 登録を始めた月。これより前は数が少なく、比べられないため集計に入れない
const FROM = '2026-10-01'

interface Row { slug: string; title: string; start_date: string; end_date: string; prefecture: string; types: string[] | null; price_type: string | null; venue_name: string | null; organizer_name: string | null }

const TYPE_LABEL: Record<string, string> = { exhibition: '展示', sale: '即売', workshop: 'ワークショップ', lecture: '講演・実演' }
// 全国規模の主な展覧会（会の名前で見分ける）
const MAJOR = /国風盆栽展|日本盆栽作風展|日本盆栽大観展|大雅展|日本盆栽青樹展|雅風展|全国小品盆栽名品展|秋雅展|春雅展|さつきフェスティバル|日本水石名品展/

const today = () => new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10)
const monthLabel = (ym: string) => { const [y, m] = ym.split('-').map(Number); return `${y}年${m}月` }
const dateLabel = (d: string) => { const [, m, day] = d.slice(0, 10).split('-').map(Number); return `${m}月${day}日` }

let memo: ReturnType<typeof load> | null = null
function study() { if (!memo) memo = load(); return memo }

async function load() {
  const { data, error } = await supabaseServer
    .from('events')
    .select('slug, title, start_date, end_date, prefecture, types, price_type, venue_name, organizer_name')
    .gte('start_date', FROM)
    .order('start_date')
    .limit(2000)
  const rows = (error || !data ? [] : (data as unknown as Row[]))
  const total = rows.length
  const last = rows.length ? rows[rows.length - 1].start_date.slice(0, 7) : FROM.slice(0, 7)
  // 月ごとの数（開始日の月）
  const months: { ym: string; count: number }[] = []
  for (let d = new Date(`${FROM}T00:00:00Z`); d.toISOString().slice(0, 7) <= last; d = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 1))) {
    const ym = d.toISOString().slice(0, 7)
    months.push({ ym, count: rows.filter(r => r.start_date.startsWith(ym)).length })
  }
  const maxMonth = Math.max(1, ...months.map(m => m.count))
  const autumn = rows.filter(r => /-(10|11)-/.test(r.start_date.slice(4, 8))).length
  const free = rows.filter(r => r.price_type === 'free').length
  const types = Object.entries(TYPE_LABEL).map(([k, label]) => ({ label, count: rows.filter(r => (r.types ?? []).includes(k)).length })).filter(t => t.count > 0)
  const regions = TAIKEN_REGIONS.map(r => ({ label: r.label, count: rows.filter(x => r.prefectures.includes(x.prefecture)).length })).filter(r => r.count > 0).sort((a, b) => b.count - a.count)
  const prefCount = new Map<string, number>()
  rows.forEach(r => prefCount.set(r.prefecture, (prefCount.get(r.prefecture) ?? 0) + 1))
  const prefs = [...prefCount.entries()].sort((a, b) => b[1] - a[1]).slice(0, 8)
  const major = rows.filter(r => MAJOR.test(r.title))
  return { rows, total, months, maxMonth, autumn, free, types, regions, prefs, major, last }
}

export async function generateMetadata(): Promise<Metadata> {
  const { total, months } = await study()
  const peak = [...months].sort((a, b) => b.count - a.count)[0]
  return {
    title: `盆栽展はいつ多い？開催時期・地域・入場料の調査【自社調べ・${total}件】 - 盆栽コレクション`,
    description: `当サイトに登録している全国の盆栽展・即売会・ワークショップ${total}件（2026年10月以降の開催）を集計しました。${peak ? `最も多いのは${monthLabel(peak.ym)}の${peak.count}件。` : ''}開催の多い時期と地域、入場無料の割合、主な全国規模の展覧会の日程をまとめています。`,
    alternates: { canonical: PATH },
  }
}

export default async function BonsaiTenStudy() {
  const { total, months, maxMonth, autumn, free, types, regions, prefs, major, last } = await study()
  const peak = [...months].sort((a, b) => b.count - a.count)[0]
  const freeShare = total ? Math.round((free / total) * 100) : 0
  const autumnShare = total ? Math.round((autumn / total) * 100) : 0
  const info: ResearchInfo = {
    date: today(),
    target: `当サイトに登録している盆栽展・即売会・ワークショップのうち、2026年10月〜${monthLabel(last)}に始まるもの`,
    count: `${total}件`,
    method: '各主催者の公式サイトや案内をもとに当サイトが登録した開催情報を、開始日・都道府県・種類・入場料で集計しました。2027年の春以降の開催は、発表され次第追加しているため、これから増えます。',
    findings: [
      `2026年10月以降に始まる盆栽展・即売会・ワークショップは、当サイトの登録で${total}件ありました（${formatResearchDate(today())}時点）。`,
      ...(peak ? [`開催が最も多いのは${monthLabel(peak.ym)}（${peak.count}件）で、10〜11月の秋だけで全体の約${autumnShare}%を占めます。`] : []),
      `入場無料の催しは${free}件で、全体の約${freeShare}%でした。`,
      ...(regions.length ? [`地域別では${regions.slice(0, 3).map(r => `${r.label}（${r.count}件）`).join('、')}の順に多く開かれています。`] : []),
      ...(types.length ? [`種類別では、展示が${types.find(t => t.label === '展示')?.count ?? 0}件、即売が${types.find(t => t.label === '即売')?.count ?? 0}件、ワークショップが${types.find(t => t.label === 'ワークショップ')?.count ?? 0}件ありました（重なりあり）。`] : []),
    ],
  }
  const faq = [
    { q: '盆栽展はいつの時期に多く開かれますか？', a: `当サイトの登録では、10〜11月の秋に全体の約${autumnShare}%が集まっていました${peak ? `（最も多いのは${monthLabel(peak.ym)}の${peak.count}件）` : ''}。冬は1〜2月の新春の展覧会、春は5月のさつきの展示会が多く開かれます。` },
    { q: '盆栽展の入場料はかかりますか？', a: `当サイトに登録している催しの約${freeShare}%は入場無料でした。全国規模の大きな展覧会では、500〜1,500円ほどの入場料がかかるものもあります。` },
  ]

  return (
    <div className={`${CONTAINER} pb-16 lg:pb-24`}>
      <BreadcrumbStructuredData
        breadcrumbs={[
          { name: 'ホーム', url: SITE_URL, position: 1 },
          { name: '調査データ', url: `${SITE_URL}/chosa`, position: 2 },
          { name: '盆栽展の開催状況', url: `${SITE_URL}${PATH}`, position: 3 },
        ]}
      />
      <ResearchDatasetJsonLd name="盆栽展の開催状況（自社調べ）" description={info.findings.join('')} path={PATH} info={info} keywords={['盆栽展', '開催時期', '入場料', '展覧会', '即売会']} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd({ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: faq.map(f => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })) }) }} />
      <PageHeading
        eyebrow="調査データ"
        photo={heroPhoto('/images/articles/photos/bonsai-club-beginner-guide-2.jpg', '盆栽展の会場で作品を見る人')}
        title="盆栽展の開催状況"
        lead="全国の盆栽展・即売会・ワークショップが、いつ・どこで・どれくらい開かれているかを集計しました。"
        crumbs={[{ label: 'ホーム', href: '/' }, { label: '調査データ', href: '/chosa' }, { label: '盆栽展の開催状況' }]}
      />

      <ResearchSummary info={info} className="mt-8 lg:mt-10" />

      <section aria-labelledby="by-month" className="mt-12 lg:mt-16">
        <SectionTitle><span id="by-month">月ごとの開催数（開始日）</span></SectionTitle>
        <ul className="mt-4 space-y-2">
          {months.map(m => (
            <li key={m.ym} className="grid grid-cols-[88px_1fr_44px] items-center gap-3 text-[13px]">
              <span className="text-ink-soft">{monthLabel(m.ym)}</span>
              <span className="h-3 bg-paper-deep"><span className="block h-3 bg-gold-dark" style={{ width: `${(m.count / maxMonth) * 100}%` }} /></span>
              <span className="text-right font-bold text-ink">{m.count}</span>
            </li>
          ))}
        </ul>
        <p className="mt-2 text-[11.5px] text-ink-muted">2027年の春以降は、発表され次第追加しているため、これから増えます。</p>
      </section>

      <section aria-labelledby="by-area" className="mt-12 lg:mt-16">
        <SectionTitle><span id="by-area">地域・都道府県ごとの開催数</span></SectionTitle>
        <div className="mt-4 grid gap-6 md:grid-cols-2">
          <ul className="border-t border-line">
            {regions.map(r => <li key={r.label} className="flex justify-between border-b border-line py-2.5 text-[14px]"><span>{r.label}</span><span className="font-bold">{r.count}件</span></li>)}
          </ul>
          <ul className="border-t border-line">
            {prefs.map(([pref, n]) => <li key={pref} className="flex justify-between border-b border-line py-2.5 text-[14px]"><span>{pref}</span><span className="font-bold">{n}件</span></li>)}
          </ul>
        </div>
      </section>

      {major.length > 0 && (
        <section aria-labelledby="major" className="mt-12 lg:mt-16">
          <SectionTitle><span id="major">全国規模の主な展覧会</span></SectionTitle>
          <ul className="mt-4 border-t border-line">
            {major.map(r => (
              <li key={r.slug} className="flex flex-wrap items-baseline gap-x-4 border-b border-line py-3">
                <Link href={eventHref(r.slug)} className="font-mincho text-[15.5px] font-bold text-ink hover:text-gold-dark">{r.title}</Link>
                <span className="text-[12.5px] text-ink-muted">{dateLabel(r.start_date)}〜{dateLabel(r.end_date)}・{r.prefecture}{r.venue_name ? `・${r.venue_name}` : ''}{r.price_type === 'free' ? '・入場無料' : ''}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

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

      <div className="mt-12 flex flex-wrap gap-3">
        <Link href="/events" className="inline-flex min-h-12 items-center bg-ink px-5 text-[14px] font-bold text-white hover:bg-ink/85">盆栽展・イベントを探す ›</Link>
        <Link href="/chosa" className="inline-flex min-h-12 items-center border border-ink bg-white px-5 text-[14px] text-ink hover:bg-paper-deep">ほかの調査データ ›</Link>
      </div>
    </div>
  )
}
