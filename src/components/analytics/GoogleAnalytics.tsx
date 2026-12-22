'use client'

import Script from 'next/script'
import { usePathname } from 'next/navigation'
import { Suspense, useEffect } from 'react'
import { sourceOfPath, sourceOfReferrer, trackGarden } from '@/lib/garden-track'
import { affTargetOf, gaLinkUrl, gaParams, gaText, linkPlaceOf, shopNameOf } from '@/lib/ga-params'

// 測定IDはページに埋め込まれる公開情報。環境変数があればそちらを優先する
const GA_ID = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID || 'G-J9QM571RMN'

type Gtag = (...args: unknown[]) => void
const gtag: Gtag = (...args) => {
  const w = window as unknown as { gtag?: Gtag }
  w.gtag?.(...args)
}

// ページの種類（GA4 の「コンテンツグループ」として記録し、種類別の流入を集計する）
export function pageTypeOf(pathname: string): string {
  if (pathname === '/') return 'top'
  if (pathname === '/products') return 'product_list'
  if (pathname.startsWith('/products/category/')) return 'category'
  if (pathname.startsWith('/products/')) return 'product_detail'
  if (pathname.startsWith('/selection/')) return 'selection'
  if (pathname === '/guides') return 'article_list'
  if (pathname.startsWith('/guides/')) return 'article'
  if (pathname.startsWith('/gardens')) return 'garden'
  if (pathname.startsWith('/events')) return 'event'
  if (pathname.startsWith('/furusato')) return 'furusato'
  // 選ぶ・育てるの機能（site-tools.ts）
  const tool = pathname.match(/^\/(shindan|okurimono|kumiawase|soroeru|teire|shojo|hajimete|zukan|note|favorites)(\/|$)/)
  if (tool) return `tool_${tool[1]}`
  return 'other'
}

function shopOf(href: string): string {
  if (/rakuten\.co\.jp/.test(href)) return 'rakuten'
  if (/amazon\.co\.jp|amzn\.to|amzn\.asia/.test(href)) return 'amazon'
  if (/a8\.net/.test(href)) return 'a8'
  if (/^https?:\/\/(www\.)?viator\.com\//.test(href)) return 'viator'
  // バリューコマース経由の体験予約（行き先は vc_url に入っている）
  if (/^https?:\/\/(www\.)?asoview\.com\//.test(href)) return 'asoview'
  if (/^https?:\/\/(www\.)?jalan\.net\//.test(href)) return 'jalan'
  if (/valuecommerce\.com/.test(href)) {
    if (/asoview\.com/.test(decodeURIComponent(href))) return 'asoview'
    if (/jalan\.net/.test(decodeURIComponent(href))) return 'jalan'
    return 'valuecommerce'
  }
  return 'other'
}

// 盆栽園の名前・都道府県（園のページ・一覧の行などに付けた data-garden-meta から読む。ID が一致するものだけ）
function gardenMetaOf(anchor: Element, gardenId: string) {
  const near = anchor.closest<HTMLElement>('[data-garden-meta]')
  const el = near?.dataset.gardenMeta === gardenId
    ? near
    : Array.from(document.querySelectorAll<HTMLElement>('[data-garden-meta]')).find(e => e.dataset.gardenMeta === gardenId)
  return { garden_name: gaText(el?.dataset.gardenName), pref: gaText(el?.dataset.gardenPref) }
}

// 盆栽園へのクリック（園のサイト・通販・電話・地図など）。どの園へ、どのページから送客したかを数える
// ページが移動しても落ちないよう、beacon で送る
function sendGardenClick(anchor: HTMLAnchorElement, gardenId: string, linkType: string, contentGroup: string) {
  gtag('event', 'garden_click', gaParams({
    link_type: linkType,
    garden_id: gardenId,
    link_url: gaLinkUrl(anchor.getAttribute('href')),
    content_group: contentGroup,
    ...gardenMetaOf(anchor, gardenId),
    link_place: linkPlaceOf(window.location.pathname),
    transport_type: 'beacon',
  }))
}

// ページ表示を送る（ページが変わったときに、ページの種類つきで1回だけ送る）
// 同じページの中で条件だけ変わったとき（「組み合わせで選ぶ」の段階、一覧の絞り込みなど）は数えない。
// 1人が条件を選ぶたびに表示回数が増え、実際より多く見えてしまうため
function PageViewTracker() {
  const pathname = usePathname()

  useEffect(() => {
    gtag('event', 'page_view', {
      page_location: window.location.href,
      page_title: document.title,
      content_group: pageTypeOf(pathname),
    })
    // 盆栽園のページの表示を、園ごとの数字に足す（どこから来たかも）。サイトの中の移動は前のページで判断する
    const w = window as unknown as { __bcPrevPath?: string }
    const garden = pathname.match(/^\/gardens\/([0-9a-f-]{36})\/?$/)
    if (garden) trackGarden(garden[1], 'view', w.__bcPrevPath ? sourceOfPath(w.__bcPrevPath) : sourceOfReferrer(document.referrer))
    w.__bcPrevPath = pathname
  }, [pathname])

  // 広告リンク（rel="sponsored"）のクリックをまとめて記録する
  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      const anchor = (event.target as HTMLElement | null)?.closest('a')
      if (!anchor || !/\bsponsored\b/.test(anchor.rel)) return
      const productMatch = window.location.pathname.match(/^\/products\/([0-9a-f-]{36})$/)
      // どの販売店のどの商品か。URL から読めない店舗名は、カード・ボタンの data-shop-name から（サービスと商品が一致するときだけ）
      const target = affTargetOf(anchor.href)
      const holder = anchor.closest<HTMLElement>('[data-aff]')
      const own = holder && holder.dataset.aff === target.service && (!holder.dataset.itemId || !target.itemId || holder.dataset.itemId === target.itemId) ? holder : null
      gtag('event', 'affiliate_click', gaParams({
        shop: shopOf(anchor.href),
        content_group: pageTypeOf(window.location.pathname),
        link_url: gaLinkUrl(anchor.href),
        // どこのボタンか（一覧の「さっと見る」・商品ページ・スマホの購入バー）
        click_place: anchor.closest<HTMLElement>('[data-place]')?.dataset.place ?? 'other',
        product_id: productMatch?.[1] ?? anchor.closest<HTMLElement>('[data-product]')?.dataset.product,
        aff_service: target.service,
        shop_name: shopNameOf(target, own?.dataset.shopName),
        item_id: gaText(target.itemId ?? own?.dataset.itemId),
        link_place: linkPlaceOf(window.location.pathname),
        transport_type: 'beacon',
      }))
    }
    // 商品カードのクリック（どの一覧の何番目か。一覧は「もっと見る」で前のページの分も並ぶので、並び順がそのまま通しの順位）
    const onCardClick = (event: MouseEvent) => {
      const anchor = (event.target as HTMLElement | null)?.closest('a')
      const card = anchor?.closest<HTMLElement>('[data-card]')
      if (!anchor || !card || /\bsponsored\b/.test(anchor.rel)) return
      const listEl = card.closest<HTMLElement>('[data-list]')
      const cards = Array.from((listEl ?? card.parentElement ?? document).querySelectorAll<HTMLElement>('[data-card]'))
      const index = cards.indexOf(card) + 1
      gtag('event', 'product_card_click', gaParams({
        list_name: listEl?.dataset.list ?? pageTypeOf(window.location.pathname),
        position: index,
        product_id: card.dataset.card,
        content_group: pageTypeOf(window.location.pathname),
        // カードの商品を売っている販売店（CatalogProductCard などの data-aff・data-shop-name・data-item-id）
        aff_service: card.dataset.aff,
        shop_name: gaText(card.dataset.shopName),
        item_id: gaText(card.dataset.itemId),
        link_place: linkPlaceOf(window.location.pathname),
        transport_type: 'beacon',
      }))
    }
    // 盆栽園のページの、園への問い合わせ・来園につながるボタン（公式サイト・通販・電話・地図）。広告リンクは onClick で数える
    // 園ごとの送客数を集計し、掲載の価値を園に示す材料にする
    const onGardenClick = (event: MouseEvent) => {
      // 手入れカレンダーの登録（どのグループを、どの方法で）
      const calendar = (event.target as HTMLElement | null)?.closest<HTMLElement>('a[data-calendar]')?.dataset.calendar
      if (calendar) {
        gtag('event', 'calendar_subscribe', { target: calendar, content_group: pageTypeOf(window.location.pathname) })
        return
      }
      const anchor = (event.target as HTMLElement | null)?.closest('a')
      if (!anchor || /\bsponsored\b/.test(anchor.rel)) return
      // 園のページ以外（体験・教室、直接買うのページ）から園のサイトへ進んだときは、リンクに付けた園のIDで数える
      const outId = anchor.dataset.gardenOut ?? anchor.dataset.gardenShop
      if (outId && !/^\/gardens\/[0-9a-f-]{36}\/?$/.test(window.location.pathname)) {
        const outType = anchor.dataset.gardenShop ? 'shop' : (anchor.dataset.gardenOutType ?? 'website')
        sendGardenClick(anchor, outId, outType, pageTypeOf(window.location.pathname))
        trackGarden(outId, outType, sourceOfPath(window.location.pathname))
        return
      }
      const gardenMatch = window.location.pathname.match(/^\/gardens\/([0-9a-f-]{36})\/?$/)
      if (!gardenMatch) return
      const href = anchor.getAttribute('href') ?? ''
      let linkType: string | null = null
      if (href.startsWith('tel:')) linkType = 'phone'
      else if (anchor.dataset.gardenShop) linkType = 'shop'
      else if (/^https?:/.test(href)) {
        const host = new URL(href).hostname
        if (host === window.location.hostname) return
        linkType = /(^|\.)(google\.[a-z.]+|apple\.com)$/.test(host) && /map/i.test(href) ? 'map' : 'website'
      }
      // 園の方が載せた商品の購入ボタン（購入ページ・電話）
      const productId = anchor.dataset.gardenProduct
      if (productId) {
        sendGardenClick(anchor, gardenMatch[1], 'product', 'garden')
        trackGarden(gardenMatch[1], 'product', 'garden')
        trackGarden(gardenMatch[1], `product:${productId}`, 'garden')
        return
      }
      if (linkType === 'website' && /instagram\.com/.test(href)) linkType = 'instagram'
      if (!linkType) return
      sendGardenClick(anchor, gardenMatch[1], linkType, 'garden')
      trackGarden(gardenMatch[1], linkType, 'garden')
    }
    document.addEventListener('click', onClick, { capture: true })
    document.addEventListener('click', onCardClick, { capture: true })
    document.addEventListener('click', onGardenClick, { capture: true })
    return () => {
      document.removeEventListener('click', onClick, { capture: true })
      document.removeEventListener('click', onCardClick, { capture: true })
      document.removeEventListener('click', onGardenClick, { capture: true })
    }
  }, [])

  return null
}

export function GoogleAnalytics() {
  if (!GA_ID) return null
  return (
    <>
      <Script src={`https://www.googletagmanager.com/gtag/js?id=${GA_ID}`} strategy="lazyOnload" />
      <Script id="ga4-init" strategy="afterInteractive">
        {`// 自動操作のブラウザ（navigator.webdriver）や、名乗っているボット・計測ツールは数えない（GA 公式の無効化フラグ）
if (navigator.webdriver || /HeadlessChrome|bot|crawler|spider|Lighthouse|PageSpeed/i.test(navigator.userAgent)) { window['ga-disable-${GA_ID}'] = true; }
window.dataLayer = window.dataLayer || [];
function gtag(){dataLayer.push(arguments);}
window.gtag = gtag;
gtag('js', new Date());
gtag('config', '${GA_ID}', { send_page_view: false });`}
      </Script>
      <Suspense fallback={null}>
        <PageViewTracker />
      </Suspense>
    </>
  )
}
