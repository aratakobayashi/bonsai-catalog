import { jsonLd } from '@/lib/json-ld'
import { Metadata } from 'next'
import { AmazonInline, AmazonPicks } from '@/components/catalog/AmazonPicks'
import { EVENT_AMAZON_PICKS, EVENT_TOOL_PICKS, eventVisitPicks, seasonalInlinePicks } from '@/lib/amazon-picks'
import { CONTAINER } from '@/components/ui/design'
import { BridgeStrip, GardenShopBridge, seasonBridge } from '@/components/gardens/GardenShopBridge'
import { getCatalogProducts } from '@/lib/catalog-data'
import type { CatalogProduct } from '@/lib/catalog-model'
import { notFound } from 'next/navigation'
import { supabaseServer } from '@/lib/supabase-server'
import { AMAZON_ENABLED } from '@/lib/affiliate'
import { Event, EventArticle, Product, Article } from '@/types'
import EventDetailClient from './EventDetailClient'
import { EventGuide } from '@/components/events/EventGuide'
import { EventStayLink } from '@/components/events/EventStayLink'
import { EventEnthusiastPicks } from '@/components/events/EventEnthusiastPicks'
import { FurusatoPicks } from '@/components/furusato/FurusatoPicks'
import { getEventBySlug } from '@/lib/events'
import { EVENT_ARTICLE_TOPICS, getTopicArticles } from '@/app/gardens/related-articles'
import { SITE_URL } from '@/lib/site'
import { getEventMeta, isTentativeEvent } from '@/lib/event-display'
import { eventPeriodText } from '@/components/features/EventShared'
import { experiencesFor } from '@/lib/experience-booking'
import { ExperienceBookingLinks } from '@/components/taiken/ExperienceBookingLinks'
import { eventHref, eventUrlSlug } from '@/lib/event-url'

interface EventDetailPageProps {
  params: { slug: string }
}

// 人気商品を取得
async function getPopularProducts(limit = 6): Promise<Product[]> {
  let query = supabaseServer.from('products').select('id, name, price, image_url, slug, category, description, created_at')
  // Amazon の掲載を止めている間は楽天市場の商品だけ（src/lib/affiliate.ts）
  if (!AMAZON_ENABLED) query = query.eq('source', 'rakuten')
  const { data } = await query.order('created_at', { ascending: false }).limit(limit)

  return data || []
}

// おすすめ記事を取得（展示会・イベント関連の記事を優先し、足りない分は新着）
async function getRecommendedArticles(limit = 4): Promise<Article[]> {
  return getTopicArticles(EVENT_ARTICLE_TOPICS, limit)
}

// 自サイトのAPIを外部URL経由で呼ばず、DBから直接取得する
async function getEventDetail(slug: string) {
  try {
    return await getEventBySlug(slug)
  } catch (error) {
    console.error('Failed to fetch event detail:', error)
    return null
  }
}

// ビルド時に、すべてのイベントのページを作り置きする
export const dynamicParams = false

export async function generateStaticParams() {
  const { data, error } = await supabaseServer.from('events').select('slug').limit(5000)
  if (error) throw new Error(`イベントの一覧の取得エラー: ${error.message}`)
  // URL は年を外した slug（src/lib/event-url.ts）。同じURLになる回は1ページにまとめる
  const slugs = ((data || []) as { slug: string | null }[]).filter(row => row.slug).map(row => eventUrlSlug(row.slug as string))
  return Array.from(new Set(slugs)).map(slug => ({ slug }))
}

// 大きな展示会の略称（検索でよく使われる呼び方）
const EVENT_ALIASES: [string, string][] = [
  ['国風盆栽展', '国風展'],
  ['日本盆栽大観展', '大観展'],
  ['日本盆栽作風展', '作風展'],
  ['全日本小品盆栽協会', '小品展'],
  ['日本水石名品展', '水石展'],
]

export async function generateMetadata({ params }: EventDetailPageProps): Promise<Metadata> {
  const data = await getEventDetail(params.slug)

  if (!data?.event) {
    return {
      title: 'イベントが見つかりません',
      description: '指定されたイベントは存在しません。'
    }
  }

  const event: Event = data.event
  const startDate = new Date(event.start_date).toLocaleDateString('ja-JP', {
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  })
  const endDate = event.start_date !== event.end_date
    ? new Date(event.end_date).toLocaleDateString('ja-JP', { month: 'long', day: 'numeric' })
    : null

  const dateRange = isTentativeEvent(event) ? eventPeriodText(event, true) : endDate ? `${startDate} - ${endDate}` : startDate
  // 検索では「国風展 2027」「雅風展 2027」のように、略称と年で探されることが多い（2026年12月の検索の記録）。
  // 名前に年がなければ開催の年を足し、大きな展示会は略称も添える。日付は年を省いて短くし、会場名が短ければ会場、長ければ都道府県を出す
  const year = event.start_date.slice(0, 4)
  const md = (iso: string) => `${Number(iso.slice(5, 7))}月${Number(iso.slice(8, 10))}日`
  const shortRange = isTentativeEvent(event) ? eventPeriodText(event, true) : event.start_date !== event.end_date ? `${md(event.start_date)}〜${md(event.end_date)}` : md(event.start_date)
  const alias = EVENT_ALIASES.find(([full, short]) => event.title.includes(full) && !event.title.includes(short))?.[1]
  const place = event.venue_name && event.venue_name.length <= 12 ? event.venue_name : event.prefecture
  // 名前の終わりに（会場名）などの括弧があれば、年はその前に入れる（例：小品さつき盆栽展 2027（堺市都市緑化センター））
  const named = /20\d\d/.test(event.title) ? event.title : /（[^（）]*）$/.test(event.title) ? event.title.replace(/（[^（）]*）$/, m => ` ${year}${m}`) : `${event.title} ${year}`
  const title = `${named}${alias ? `（${alias}）` : ''}｜${shortRange}・${place}`
  const description = `${event.title}が${dateRange}に${event.prefecture}${event.venue_name ? `の${event.venue_name}` : ''}で開催。${event.description || '詳細はこちらをご確認ください。'}`

  return {
    title,
    description: description.slice(0, 160),
    alternates: { canonical: eventHref(event.slug) },
    // 公式情報で確認したイベントだけを検索結果に出す
    ...(!getEventMeta(event.slug) && { robots: { index: false, follow: true } }),
    keywords: [
      event.title,
      event.prefecture,
      event.venue_name,
      ...event.types,
      '盆栽イベント',
      '展示会',
      '即売会',
      'ワークショップ',
      '講習会'
    ].filter((keyword): keyword is string => Boolean(keyword)),
    openGraph: {
      title,
      description,
      type: 'article',
      publishedTime: event.created_at,
      modifiedTime: event.updated_at,
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
    },
  }
}

export default async function EventDetailPage({ params }: EventDetailPageProps) {
  const [data, popularProducts, recommendedArticles] = await Promise.all([
    getEventDetail(params.slug),
    getPopularProducts(),
    getRecommendedArticles()
  ])

  if (!data?.event) {
    notFound()
  }

  const { event, event_articles, related_events } = data

  // JSON-LD for Event
  const eventJsonLd = {
    "@context": "https://schema.org",
    "@type": "Event",
    "name": event.title,
    "description": event.description,
    "startDate": event.start_date,
    "endDate": event.end_date,
    "eventStatus": "https://schema.org/EventScheduled",
    "eventAttendanceMode": "https://schema.org/OfflineEventAttendanceMode",
    "location": {
      "@type": "Place",
      "name": event.venue_name || event.prefecture,
      "address": {
        "@type": "PostalAddress",
        "addressLocality": event.prefecture,
        "addressRegion": event.prefecture,
        "addressCountry": "JP"
      }
    },
    "organizer": {
      "@type": "Organization",
      "name": event.organizer_name || "主催者"
    },
    "offers": getEventMeta(event.slug)?.priceKnown === false ? undefined : event.price_type === 'free' ? {
      "@type": "Offer",
      "price": "0",
      "priceCurrency": "JPY",
      "availability": "https://schema.org/InStock"
    } : {
      "@type": "Offer",
      "description": event.price_note || "有料",
      "priceCurrency": "JPY",
      "availability": "https://schema.org/InStock"
    },
    "url": `${SITE_URL}${eventHref(event.slug)}`
  }

  if (event.address) {
    (eventJsonLd.location as any).address = {
      "@type": "PostalAddress",
      "streetAddress": event.address,
      "addressLocality": event.prefecture,
      "addressRegion": event.prefecture,
      "addressCountry": "JP"
    }
  }

  // 開催情報の下に、写真付きの盆栽（楽天市場）を4つ。贈り物の時期は、その時期の特集（正月飾りなど）から
  const bridge = await eventBridge()

  return (
    <>
      {/* 日程が未発表のイベントは、日付が正確でないため構造化データを出さない */}
      {!isTentativeEvent(event) && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: jsonLd(eventJsonLd)
          }}
        />
      )}

      <EventDetailClient
        event={event}
        eventArticles={event_articles}
        relatedEvents={related_events}
        popularProducts={popularProducts}
        recommendedArticles={recommendedArticles}
        afterLead={bridge.products.length >= 8 ? (
          <BridgeStrip
            products={bridge.products.slice(0, 4)}
            title={bridge.season ? `${bridge.season.label}の盆栽も通販で` : '盆栽は通販でも選べます'}
            place="event_top_strip"
            more={bridge.more}
            className="mt-6 lg:mt-8"
          />
        ) : null}
        afterInfo={
          <>
            {(event.types ?? []).includes('exhibition') && (() => { const visit = eventVisitPicks(event.title); return <AmazonInline set={visit} title={visit.heading} place="event_visit_amazon" className="!mb-0 !mt-8" /> })()}
            <EventGuide urlSlug={eventUrlSlug(event.slug)} className="mt-10" />
            <AmazonInline set={EVENT_TOOL_PICKS} title="飾り台・鉢と、始める道具" place="event_tool_inline" className="!mb-0 !mt-10" />
            <EventStayLink urlSlug={eventUrlSlug(event.slug)} title={event.title} className="mt-10" />
            <EventEnthusiastPicks className="mt-10" />
            <FurusatoPicks pickKey="bonsai" place="event" className="mt-10" />
            <ExperienceBookingLinks items={experiencesFor({ prefecture: event.prefecture, limit: 3 })} place="event_booking" title={`${event.prefecture}で予約できる盆栽体験`} className="mt-10" />
            <GardenShopBridge
              products={bridge.products.length >= 8 ? bridge.products.slice(4, 8) : bridge.products.slice(0, 4)}
              title={bridge.title}
              lead={bridge.lead}
              place="event_bridge"
              more={bridge.more}
              className="mt-10"
            />
            <AmazonInline set={seasonalInlinePicks(EVENT_AMAZON_PICKS.picks)} title={seasonalInlinePicks(EVENT_AMAZON_PICKS.picks).heading} place="event_amazon_inline" />
          </>
        }
      />
      <div className={`${CONTAINER} pb-14 lg:pb-20`}>
        <AmazonPicks set={EVENT_AMAZON_PICKS} place="event_amazon" />
        <AmazonPicks set={EVENT_TOOL_PICKS} place="event_tool_amazon" className="mt-12 lg:mt-16" />
      </div>
    </>
  )
}

type Bridge = ReturnType<typeof seasonBridge>
let bridgeMemo: Promise<Bridge> | null = null
// ビルドした日の時期で決まる（時期が変わる日は switch-rebuild.yml で作り直す）。全部の盆栽展のページで同じものを使う
// 8件選び、前の4件は開催情報のすぐ下の小さな1段に、後ろの4件は写真付きの案内に出す
function eventBridge() {
  if (!bridgeMemo) {
    bridgeMemo = (async () => {
      const products = await getCatalogProducts().catch(() => [] as CatalogProduct[])
      return seasonBridge(products, {
        n: 8,
        seasonTitle: label => `盆栽展に行く前に、${label}の盆栽も通販で`,
        fallbackTitle: '会場で気になった盆栽は、通販でも選べます',
        note: '会場の出品・販売とは関係ありません。',
      })
    })()
  }
  return bridgeMemo
}
