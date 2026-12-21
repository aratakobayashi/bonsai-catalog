import { jsonLd } from '@/lib/json-ld'
import type { Metadata } from 'next'
import { AmazonPicks } from '@/components/catalog/AmazonPicks'
import { PrDisclosure } from '@/components/ui/PrDisclosure'
import { FurusatoLocal } from '@/components/furusato/FurusatoLocal'
import { furusatoItemsForPrefecture, furusatoRanking } from '@/lib/furusato'
import { GARDEN_AMAZON_PICKS } from '@/lib/amazon-picks'
import Link from 'next/link'
import { regionOf } from '@/lib/taiken'
import { notFound } from 'next/navigation'
import { supabaseServer } from '@/lib/supabase-server'
import { getGardenList } from '@/lib/gardens-list'
import { getCatalogProducts } from '@/lib/catalog-data'
import { prefectureFromSlug, prefectureSlug, prefectureAreaHref } from '@/lib/prefectures'
import { getRegionFromPrefecture } from '@/lib/utils'
import { CONTAINER, PageHeading, SectionTitle } from '@/components/ui/design'
import { heroPhoto } from '@/lib/hero-photo'
import { FactChips, gardenFacts, hasCoords } from '@/components/gardens/GardenParts'
import { GardenAreaLinks } from '@/components/gardens/GardenAreaLinks'
import { GardenShopBridge, seasonBridge } from '@/components/gardens/GardenShopBridge'
import { BreadcrumbStructuredData } from '@/components/seo/StructuredData'
import { AreaMap } from './AreaMap'
import { experiencesFor } from '@/lib/experience-booking'
import { ExperienceBookingLinks } from '@/components/taiken/ExperienceBookingLinks'
import { eventHref } from '@/lib/event-url'
import { gardenShop, shopLabel } from '@/lib/garden-shops'
import { BONSAI_SHOPS } from '@/lib/bonsai-shops'
import { getOwnerProductMap, formatYen } from '@/lib/garden-owner-content'

const SITE = 'https://www.bonsai-collection.com'

interface PageProps {
  params: { pref: string }
}

// 盆栽園のある都道府県だけ、ビルド時に作り置きする（園のない県のページは作らない）
export const dynamicParams = false

export async function generateStaticParams() {
  const gardens = await getGardenList()
  const slugs = new Set(gardens.map(g => (g.prefecture ? prefectureSlug(g.prefecture) : undefined)).filter((s): s is string => Boolean(s)))
  return Array.from(slugs).map(pref => ({ pref }))
}

async function areaData(slug: string) {
  const prefecture = prefectureFromSlug(slug)
  if (!prefecture) return null
  const all = await getGardenList()
  const gardens = all.filter(g => g.prefecture === prefecture)
  if (gardens.length === 0) return null
  return { prefecture, gardens, all }
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const data = await areaData(params.pref)
  if (!data) return {}
  const { prefecture, gardens } = data
  const cities = Array.from(new Set(gardens.map(g => g.city).filter(Boolean))).slice(0, 4).join('・')
  return {
    title: `${prefecture}の盆栽園・盆栽販売店（${gardens.length}件）｜直販・通販・地図・体験教室 - 盆栽コレクション`,
    description: `${prefecture}で盆栽を販売している盆栽園・盆栽店${gardens.length}件の所在地・地図・公式サイト・電話番号をまとめました。${cities ? `${cities}など。` : ''}園の通販サイトから直接買える園、体験教室、近くの県の盆栽園も紹介します。`,
    alternates: { canonical: `/gardens/area/${params.pref}` },
  }
}

// これから開かれる、その都道府県の盆栽展・イベント（取れなかったときは出さない）
async function upcomingEvents(prefecture: string) {
  const today = new Date().toISOString().slice(0, 10)
  const { data, error } = await supabaseServer
    .from('events')
    .select('slug, title, start_date, end_date, venue_name')
    .eq('prefecture', prefecture)
    .gte('end_date', today)
    .order('start_date', { ascending: true })
    .limit(6)
  if (error) return []
  return ((data || []) as { slug: string | null; title: string; start_date: string; end_date: string; venue_name?: string | null }[]).filter(e => e.slug)
}

const formatDate = (iso: string) => {
  const [, m, d] = iso.split('-')
  return `${Number(m)}月${Number(d)}日`
}

export default async function GardenAreaPage({ params }: PageProps) {
  const data = await areaData(params.pref)
  if (!data) notFound()
  const { prefecture, gardens, all } = data
  const [events, products, ownerProducts] = await Promise.all([upcomingEvents(prefecture), getCatalogProducts(), getOwnerProductMap()])
  // この県で盆栽を買える先：園の通販サイト・園の方が載せた商品・県内の楽天の盆栽専門店
  // 園の通販サイト（確かめた一覧 → 楽天市場の園の店）。通販ありの印だけで店のURLを確かめていない園は、園のページへ案内する
  const shopGardens = gardens.flatMap(g => {
    const rakuten = BONSAI_SHOPS.find(s => s.gardenId === g.id)
    const shop = gardenShop(g.id) ?? (rakuten ? { url: `https://www.rakuten.co.jp/${rakuten.code}/`, type: '楽天市場' } : null)
    return shop ? [{ garden: g, shop }] : []
  })
  const unverifiedOnline = gardens.filter(g => g.online_sales && !shopGardens.some(x => x.garden.id === g.id))
  const areaProducts = gardens.flatMap(g => (ownerProducts.get(g.id) ?? []).filter(p => p.in_stock).map(p => ({ ...p, gardenName: g.name }))).slice(0, 8)
  const gardenIds = new Set(gardens.map(g => g.id))
  const rakutenShops = BONSAI_SHOPS.filter(s => s.area.startsWith(prefecture) && !(s.gardenId && gardenIds.has(s.gardenId)))
  const bridge = seasonBridge(products, { seasonTitle: label => label, fallbackTitle: '', note: '盆栽園の商品ではありません。' })
  const region = getRegionFromPrefecture(prefecture)
  const cities = Array.from(new Set(gardens.map(g => g.city).filter(Boolean)))
  const experience = gardens.filter(g => g.experience_programs).length
  const online = gardens.filter(g => g.online_sales).length
  // 同じ地方のほかの都道府県（園のあるところだけ）
  const neighbors = Array.from(new Set(all.filter(g => g.prefecture && g.prefecture !== prefecture && getRegionFromPrefecture(g.prefecture) === region).map(g => g.prefecture as string)))
  const points = gardens.filter(hasCoords).map(g => ({ id: g.id, name: g.name, lat: g.latitude as number, lng: g.longitude as number, area: `${g.prefecture}${g.city ?? ''}`, href: `/gardens/${g.id}` }))
  const pageUrl = `${SITE}/gardens/area/${params.pref}`

  const itemList = {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: `${prefecture}の盆栽園`,
    itemListElement: gardens.map((g, i) => ({ '@type': 'ListItem', position: i + 1, url: `${SITE}/gardens/${g.id}`, name: g.name })),
  }

  return (
    <>
      <BreadcrumbStructuredData
        breadcrumbs={[
          { name: 'ホーム', url: `${SITE}/`, position: 1 },
          { name: '盆栽園一覧', url: `${SITE}/gardens`, position: 2 },
          { name: `${prefecture}の盆栽園`, url: pageUrl, position: 3 },
        ]}
      />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(itemList) }} />
      <div className={`${CONTAINER} pb-16`}>
        <PageHeading
          eyebrow="出かける"
          photo={heroPhoto('/images/articles/photos/article-15-1.jpg', '棚に盆栽が並ぶ盆栽園')}
          crumbs={[{ label: 'ホーム', href: '/' }, { label: '盆栽園', href: '/gardens' }, { label: prefecture }]}
          title={`${prefecture}の盆栽園・盆栽販売店`}
          lead={`${prefecture}で盆栽を販売している盆栽園・盆栽店を${gardens.length}件まとめました。${online > 0 ? `園の通販サイトから直接買える園が${online}件、` : ''}${experience > 0 ? `体験・教室のある園が${experience}件あります。` : ''}`.replace(/、$/, 'あります。')}
        />
        {/* 体験の予約（じゃらん・アソビュー）や通販への紹介リンクを含むため、ページの冒頭に PR を表示する */}
        <PrDisclosure compact className="mt-5" />

        {/* 体験・教室のある園がある県：全国の体験・教室のページ（その地方）へ */}
        {experience > 0 && (
          <Link href={`/taiken#${regionOf(prefecture)?.key ?? ''}`} className="mt-6 inline-flex min-h-11 items-center gap-1.5 border-b border-ink text-[13.5px] text-ink hover:text-gold-dark lg:mt-8">
            {prefecture}と近くの県の盆栽体験・教室を探す<span aria-hidden="true">›</span>
          </Link>
        )}

        {/* 埼玉県：大宮盆栽村のガイドへ */}
        {prefecture === '埼玉県' && (
          <Link href="/gardens/omiya-bonsai-village" className="mt-8 flex min-h-[64px] items-center gap-3 border border-ink bg-white px-4 py-3 text-ink hover:border-gold-dark hover:text-gold-dark lg:mt-10">
            <span className="min-w-0 flex-1">
              <span className="block font-mincho text-[16px] font-bold">大宮盆栽村の楽しみ方</span>
              <span className="block text-[12.5px] text-ink-muted">行き方・盆栽美術館・6つの盆栽園と大盆栽まつり</span>
            </span>
            <span aria-hidden="true">›</span>
          </Link>
        )}

        <div className="mt-8 grid gap-8 lg:mt-12 lg:grid-cols-[minmax(0,1fr)_420px] lg:gap-12">
          {/* 園の一覧 */}
          <section aria-labelledby="area-list">
            <h2 id="area-list" className="font-mincho text-lg font-bold tracking-[0.06em] text-ink lg:text-[22px]">
              {prefecture}の盆栽園（{gardens.length}件）
            </h2>
            {cities.length > 0 && <p className="mt-1.5 text-[12.5px] text-ink-muted">{cities.join('・')}</p>}
            <ul className="mt-4 border-t border-line">
              {gardens.map(g => (
                <li key={g.id} className="border-b border-line py-4">
                  <Link href={`/gardens/${g.id}`} className="group block">
                    <span className="block font-mincho text-[16.5px] font-bold leading-snug tracking-[0.03em] text-ink group-hover:text-gold-dark">{g.name}</span>
                    <span className="mt-0.5 block text-[12.5px] text-ink-muted">{g.prefecture}{g.city}{g.address && !g.address.startsWith(g.prefecture || '') ? ` ${g.address}` : ''}</span>
                    {g.summary && <span className="mt-1.5 block text-[13px] leading-[1.8] text-ink-soft">{g.summary}</span>}
                  </Link>
                  <FactChips items={gardenFacts(g)} className="mt-2" />
                </li>
              ))}
            </ul>
            <p className="mt-4 text-xs leading-relaxed text-ink-muted">
              掲載情報は公式サイトなどの公開情報をもとに確認しています。営業時間や定休日は変わることがあるため、お出かけ前に各園へご確認ください。
            </p>
          </section>

          {/* 地図 */}
          {points.length > 0 && (
            <div className="lg:order-2">
              <div className="lg:sticky lg:top-[72px]">
                <div className="isolate h-[320px] overflow-hidden border border-line lg:h-[480px]">
                  <AreaMap points={points} />
                </div>
              </div>
            </div>
          )}
        </div>


        {/* この県で盆栽を買う：園の直販（通販サイト）・園の方が載せた商品・県内の楽天の盆栽専門店 */}
        <section aria-labelledby="area-buy" className="mt-12 lg:mt-16">
          <h2 id="area-buy" className="font-mincho text-xl font-bold tracking-[0.06em] text-ink lg:text-[26px]">{prefecture}で盆栽を買う</h2>
          <p className="mt-2 text-[13.5px] leading-[1.9] text-ink-soft">
            {prefecture}の盆栽園は、どこも園で盆栽を販売しています（品ぞろえや営業日は園によって違います）。
            {shopGardens.length + unverifiedOnline.length > 0 ? `遠くて行けないときは、通販で買える${shopGardens.length + unverifiedOnline.length}件の園から直接買えます。` : '通販サイトを持つ園は、いまのところ確認できていません。'}
          </p>

          {areaProducts.length > 0 && (
            <ul className="mt-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
              {areaProducts.map(p => (
                <li key={p.id} className="border border-line bg-white">
                  {p.image_url && <img src={p.image_url} alt={p.name} loading="lazy" className="aspect-square w-full object-cover" />}
                  <div className="p-3">
                    <span className="block text-[11.5px] text-ink-muted">{p.gardenName}</span>
                    <span className="mt-0.5 block text-[13.5px] font-bold leading-snug text-ink">{p.name}</span>
                    {p.price != null && <span className="mt-1 block text-[13px] text-ink">{formatYen(p.price)}{p.price_note ? `（${p.price_note}）` : ''}</span>}
                    {p.buy_method === 'url' && p.buy_url ? (
                      <a href={p.buy_url} target="_blank" rel="noopener" data-garden-out={p.garden_id} data-garden-out-type="product" className="mt-2 inline-flex min-h-11 items-center text-[13px] text-ink underline hover:text-gold-dark">園の購入ページへ</a>
                    ) : (
                      <Link href={`/gardens/${p.garden_id}`} className="mt-2 inline-flex min-h-11 items-center text-[13px] text-ink underline hover:text-gold-dark">買い方を見る</Link>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          )}

          {shopGardens.length > 0 && (
            <ul className="mt-5 border-t border-line">
              {shopGardens.map(({ garden: g, shop }) => (
                <li key={g.id} className="flex flex-col gap-1 border-b border-line py-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
                  <span className="min-w-0">
                    <Link href={`/gardens/${g.id}`} className="font-mincho text-[15.5px] font-bold text-ink hover:text-gold-dark">{g.name}</Link>
                    <span className="ml-2 text-[12px] text-ink-muted">{g.city ?? ''}・{shop.type}</span>
                  </span>
                  <a href={shop.url} target="_blank" rel="noopener" data-garden-shop={g.id} className="inline-flex min-h-11 shrink-0 items-center gap-1 text-[13px] text-ink underline hover:text-gold-dark">
                    {shopLabel(shop)}<span aria-hidden="true">›</span>
                  </a>
                </li>
              ))}
            </ul>
          )}

          {unverifiedOnline.length > 0 && (
            <ul className={shopGardens.length > 0 ? 'border-b border-line' : 'mt-5 border-y border-line'}>
              {unverifiedOnline.map(g => (
                <li key={g.id} className="flex flex-col gap-1 border-t border-line py-3 first:border-t-0 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
                  <span className="min-w-0">
                    <Link href={`/gardens/${g.id}`} className="font-mincho text-[15.5px] font-bold text-ink hover:text-gold-dark">{g.name}</Link>
                    <span className="ml-2 text-[12px] text-ink-muted">{g.city ?? ''}・通販あり</span>
                  </span>
                  <Link href={`/gardens/${g.id}`} className="inline-flex min-h-11 shrink-0 items-center gap-1 text-[13px] text-ink underline hover:text-gold-dark">園のページで買い方を見る<span aria-hidden="true">›</span></Link>
                </li>
              ))}
            </ul>
          )}

          {rakutenShops.length > 0 && (
            <p className="mt-4 text-[13px] leading-[1.9] text-ink-soft">
              {prefecture}にある楽天市場の盆栽専門店：{rakutenShops.map(s => (s.note ? `${s.name}（${s.note}）` : s.name)).join('、')}
            </p>
          )}
          <p className="mt-3 text-xs leading-relaxed text-ink-muted">通販サイトの有無は2026年12月に確かめたものです。在庫や送料は各園のサイトでご確認ください。</p>
        </section>

        {/* 通販への案内（盆栽園のページで押されている写真付きの形）。園の一覧と地図のすぐ下に置く */}
        <GardenShopBridge
          products={bridge.products}
          title={bridge.season ? `${prefecture}の園に行けないときは、${bridge.season.label}の盆栽も通販で` : `${prefecture}の園に行けないとき・すぐ欲しいときは、通販でも選べます`}
          lead={bridge.lead}
          more={bridge.more}
          place="area_bridge"
          className="mt-12 lg:mt-16"
        />

        <FurusatoLocal
          id="area-furusato"
          items={furusatoRanking(furusatoItemsForPrefecture(prefecture), 99).concat(furusatoItemsForPrefecture(prefecture).filter(i => i.reviewCount === 0))}
          place="area"
          title={`${prefecture}の盆栽のふるさと納税`}
          lead={`${prefecture}内の自治体の返礼品から、盆栽・苔玉・盆栽道具などをレビューの多い順に挙げました。`}
          className="mt-12 lg:mt-16"
        />

        {/* 予約サイト（アソビュー・じゃらん）で申し込める、この都道府県の体験（広告） */}
        <ExperienceBookingLinks items={experiencesFor({ prefecture, limit: 4 })} place="area_booking" title={`${prefecture}で予約できる盆栽体験`} className="mt-10 lg:mt-14" />

        {events.length > 0 && (
          <section className="mt-12 lg:mt-16">
            <SectionTitle action={<Link href="/events" className="border-b border-ink pb-0.5 text-[13px] text-ink">イベント一覧</Link>}>{prefecture}の盆栽展・イベント</SectionTitle>
            <ul className="mt-4 grid gap-2 sm:grid-cols-2">
              {events.map(e => (
                <li key={e.slug}>
                  <Link href={eventHref(e.slug ?? "")} className="flex min-h-[56px] flex-col justify-center border border-line bg-white px-4 py-2.5 hover:border-ink">
                    <span className="text-[12px] text-gold-dark">{formatDate(e.start_date)}{e.end_date !== e.start_date ? `〜${formatDate(e.end_date)}` : ''}</span>
                    <span className="font-bold leading-snug text-ink">{e.title}</span>
                    {e.venue_name && <span className="text-[12px] text-ink-muted">{e.venue_name}</span>}
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}

        {neighbors.length > 0 && (
          <section className="mt-12 lg:mt-16">
            <SectionTitle>{region}のほかの盆栽園</SectionTitle>
            <div className="mt-4 flex flex-wrap gap-2">
              {neighbors.map(p => (
                <Link key={p} href={prefectureAreaHref(p)} className="inline-flex min-h-11 items-center border border-line bg-white px-3.5 text-[13.5px] text-ink hover:border-ink">
                  {p}の盆栽園<span className="ml-1 text-[11.5px] text-ink-muted">（{all.filter(g => g.prefecture === p).length}）</span>
                </Link>
              ))}
            </div>
          </section>
        )}


        <section className="mt-12 lg:mt-16">
          <SectionTitle>盆栽園に出かける前に</SectionTitle>
          <ul className="mt-4 grid gap-2 sm:grid-cols-2">
            {[
              { href: '/guides/bonsai-garden-tour-guide', label: '盆栽園の訪ね方', note: '出かける前の確認、園でのマナーと季節ごとの見どころ' },
              { href: '/hajimete', label: 'はじめての1か月', note: '盆栽を買って帰った日から、1か月の世話をチェックしながら' },
            ].map(link => (
              <li key={link.href}>
                <Link href={link.href} className="flex min-h-[56px] flex-col justify-center border border-line bg-white px-4 py-2.5 hover:border-ink">
                  <span className="font-bold text-ink">{link.label}</span>
                  <span className="text-[12px] text-ink-muted">{link.note}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>

        <AmazonPicks set={GARDEN_AMAZON_PICKS} place="garden_area_amazon" className="mt-14 lg:mt-20" />
        <GardenAreaLinks gardens={all} current={prefecture} title="ほかの都道府県の盆栽園" className="mt-14 lg:mt-20" />
      </div>
    </>
  )
}
