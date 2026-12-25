import { jsonLd } from '@/lib/json-ld'
import { Metadata } from 'next'
import { AmazonPicks } from '@/components/catalog/AmazonPicks'
import { EVENT_AMAZON_PICKS, EVENT_TOOL_PICKS } from '@/lib/amazon-picks'
import { Suspense } from 'react'
import Link from 'next/link'
import EventsPageClient from './EventsPageClient'
import { getEvents } from '@/lib/events'
import { EventListView } from '@/components/features/EventListView'
import { EventFiltersPlaceholder } from '@/components/features/EventFilters'
import { currentEventsInOrder, pickFeaturedEvents, whenCounts, EVENTS_FIRST_PAGE } from '@/components/events/event-when'
import { EventFeatured } from '@/components/events/EventFeatured'
import type { Event } from '@/types'
import { EventViewTabsView } from './EventViewTabs'
import { CONTAINER, PageHeading } from '@/components/ui/design'
import { heroPhoto } from '@/lib/hero-photo'

export const metadata: Metadata = {
  alternates: { canonical: '/events' },
  title: '盆栽イベント情報 | 展示会・即売会・ワークショップ一覧',
  description: '全国の盆栽イベント情報をカレンダー形式で掲載。展示会、即売会、ワークショップ、講習会など様々なイベントを地域・開催日・種別で検索できます。',
  keywords: [
    '盆栽イベント', '盆栽展示会', '盆栽即売会', 'ワークショップ',
    '盆栽講習会', '国風盆栽展', '大宮盆栽まつり', 'イベント情報',
    '盆栽体験', '盆栽教室', '展示', '即売', '講習'
  ],
  openGraph: {
    title: '盆栽イベント情報 | 展示会・即売会・ワークショップ一覧',
    description: '全国の盆栽イベント情報をカレンダー形式で掲載。展示会、即売会、ワークショップ、講習会など様々なイベントを地域・開催日・種別で検索できます。',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: '盆栽イベント情報',
    description: '全国の盆栽イベント情報をお届け',
  },
}

// 一覧は1時間ごとに作り直す（イベントの反映時にも作り直される）
export const revalidate = 3600

// 盆栽園／イベントの切り替え（明朝の文字タブ）
const toggle = (
  <nav aria-label="出かける" className="flex gap-5 lg:justify-end lg:gap-7">
    <Link href="/gardens" className="pb-1.5 font-mincho text-[15px] font-bold text-ink-muted hover:text-ink lg:text-base">盆栽園</Link>
    <span className="pb-1.5 font-mincho text-[15px] font-bold text-ink shadow-[inset_0_-1.5px_0_#22201c] lg:text-base" aria-current="page">イベント</span>
  </nav>
)

export default async function EventsPage() {
  const initial = await getEvents({ page: 1, limit: 1000 }).catch(() => null)
  // 一覧を組み立てるまでの表示も、組み立て後と同じ並び・同じ部品で出す（レイアウトのずれを防ぐ）
  const all = (initial?.events ?? []) as Event[]
  const upcoming = currentEventsInOrder(all)
  const featured = pickFeaturedEvents(all)
  const counts = whenCounts(all)
  return (
    <>
      {/* JSON-LD for Events */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: jsonLd({
            "@context": "https://schema.org",
            "@type": "WebPage",
            "name": "盆栽イベント情報",
            "description": "全国の盆栽イベント情報をカレンダー形式で掲載",
            "url": "https://www.bonsai-collection.com/events",
            "mainEntity": {
              "@type": "ItemList",
              "name": "盆栽イベント一覧",
              "description": "展示会、即売会、ワークショップ、講習会などの盆栽関連イベント"
            }
          })
        }}
      />

      <div className={`${CONTAINER} pb-14`}>
        <PageHeading
        eyebrow="出かける"
        photo={heroPhoto('/images/articles/photos/bonsai-club-beginner-guide-2.jpg', '盆栽展の会場で作品を見る人')}
          crumbs={[{ label: 'ホーム', href: '/' }, { label: '出かける', href: '/gardens' }, { label: 'イベント' }]}
          title="盆栽イベント"
          lead={
            <>
              <span className="lg:hidden">全国の展示会・即売会を開催日順に</span>
              <span className="hidden lg:inline">全国の展示会・即売会・ワークショップ・講習会を、開催日の順に。開催中・今週末・今月などですぐに絞り込めます。</span>
            </>
          }
          aside={toggle}
        />

        <Link href="/events/this-weekend" className="mt-5 flex min-h-[52px] items-center gap-3 border border-ink bg-sumi px-4 py-3 text-white hover:bg-sumi-light hover:text-white lg:mt-7">
          <span className="text-[11px] tracking-[0.12em] text-[#d6ba84]">今週末</span>
          <span className="min-w-0 flex-1 font-mincho text-[15px] font-bold">今週末・近くで開かれる盆栽展を探す（現在地から近い順）</span>
          <span aria-hidden="true">›</span>
        </Link>
        <Link href="/events/autumn-winter-2026" className="mt-2 flex min-h-[52px] items-center gap-3 border border-ink bg-white px-4 py-3 text-ink hover:border-gold-dark hover:text-gold-dark">
          <span className="text-[11px] tracking-[0.12em] text-gold-dark">特集</span>
          <span className="min-w-0 flex-1 font-mincho text-[15px] font-bold">2026年 秋冬の盆栽展カレンダー（11月〜2月・大観展／雅風展／国風展）</span>
          <span aria-hidden="true">›</span>
        </Link>
        <Link href="/taiken" className="mt-2 flex min-h-[52px] items-center gap-3 border border-ink bg-white px-4 py-3 text-ink hover:border-gold-dark hover:text-gold-dark">
          <span className="text-[11px] tracking-[0.12em] text-gold-dark">体験</span>
          <span className="min-w-0 flex-1 font-mincho text-[15px] font-bold">盆栽体験・盆栽教室を探す（ミニ盆栽・苔玉づくり、予約サイトで申し込めるプランも）</span>
          <span aria-hidden="true">›</span>
        </Link>

        <Link href="/chosa/bonsai-ten" className="mt-2 flex min-h-[52px] items-center gap-3 border border-line bg-white px-4 py-3 text-ink hover:border-gold-dark hover:text-gold-dark">
          <span className="text-[11px] tracking-[0.12em] text-gold-dark">調査</span>
          <span className="min-w-0 flex-1 font-mincho text-[15px] font-bold">盆栽展はいつ・どこで多い？開催状況のまとめ（自社調べ）</span>
          <span aria-hidden="true">›</span>
        </Link>

        {/* 一覧を組み立てるまでの間も、サーバーで作ったこれからのイベントを表示する（表示を速くするため） */}
        <Suspense fallback={
          <div className="min-h-[100vh]">
            <EventFiltersPlaceholder className="mt-5 lg:mt-9" trailing={<EventViewTabsView active="list" />} whenCounts={counts} count={upcoming.length} />
            {featured.length > 0 && <EventFeatured events={featured} className="mt-7 lg:mt-10" />}
            <div className="mt-6 grid grid-cols-[minmax(0,1fr)] gap-6 lg:mt-8 lg:grid-cols-[minmax(0,1fr)_400px] lg:gap-14">
              <EventListView events={upcoming} pageSize={EVENTS_FIRST_PAGE} />
            </div>
          </div>
        }>
          <EventsPageClient initialEvents={initial?.events} />
        </Suspense>

        <AmazonPicks set={EVENT_AMAZON_PICKS} place="events_index_amazon" className="mt-12 lg:mt-16" />
        <AmazonPicks set={EVENT_TOOL_PICKS} place="events_index_tool_amazon" className="mt-12 lg:mt-16" />

        <p className="mt-12 text-xs leading-relaxed text-ink-muted">
          盆栽イベントの掲載をご希望の主催者の方は、<Link href="/contact" className="border-b border-ink-muted hover:text-gold-dark">お問い合わせ</Link>からご連絡ください。
        </p>
      </div>
    </>
  )
}
