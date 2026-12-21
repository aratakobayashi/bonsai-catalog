// GA4 のクリックのイベントに付けるパラメータ（提携先の盆栽園・販売店ごとに、月に何回送客したかを数えるため）
// サーバー・クライアントのどちらからでも使える（window を使わない）。
// 個人を特定できる情報は送らない：送るのは園・店・商品・ページの種類だけ（電話番号はリンクの URL からも外す）

// GA4 のイベントパラメータの値は100文字まで（超えた分は GA4 側で切られるため、送る前にそろえる）
export const GA_VALUE_MAX = 100

export function gaText(value: unknown): string | undefined {
  if (value == null) return undefined
  const text = String(value).replace(/\s+/g, ' ').trim()
  return text ? text.slice(0, GA_VALUE_MAX) : undefined
}

// クリックしたリンクの URL（電話・メールは番号・アドレスを送らない）
export function gaLinkUrl(href: string | null | undefined): string | undefined {
  if (!href) return undefined
  if (/^tel:/i.test(href)) return 'tel'
  if (/^mailto:/i.test(href)) return 'mailto'
  return gaText(href)
}

// リンク先のサービス（小文字の英字。aff_service の値）
export function affServiceOf(href: string): string {
  let host: string
  try {
    host = new URL(href).hostname.toLowerCase()
  } catch {
    return 'other'
  }
  if (/(^|\.)rakuten\.co\.jp$/.test(host) || host === 'a.r10.to') return 'rakuten'
  if (/(^|\.)(amazon\.co\.jp|amzn\.to|amzn\.asia)$/.test(host)) return 'amazon'
  if (/(^|\.)shopping\.yahoo\.co\.jp$/.test(host)) return 'yahoo'
  if (/(^|\.)a8\.net$/.test(host)) return 'a8'
  if (/(^|\.)valuecommerce\.com$/.test(host)) return 'valuecommerce'
  // 体験の予約サイトへの直接のリンク（バリューコマースのリンクが使えるまで）
  if (/(^|\.)asoview\.com$/.test(host)) return 'asoview'
  if (/(^|\.)jalan\.net$/.test(host)) return 'jalan'
  if (/(^|\.)moshimo\.com$/.test(host)) return 'moshimo'
  if (/(^|\.)accesstrade\.net$/.test(host)) return 'accesstrade'
  if (/(^|\.)afi-b\.com$/.test(host)) return 'afb'
  return 'other'
}

export interface AffTarget {
  service: string
  // 楽天の店舗コード（item.rakuten.co.jp/◯◯/ の部分）
  shopCode?: string
  // 楽天は「店舗コード/商品管理番号」（item.rakuten.co.jp/ の後ろ）、Amazon は ASIN
  itemId?: string
}

// 広告リンクの URL から、サービス・店舗・商品を読み取る。
// 楽天の広告リンク（hb.afl.rakuten.co.jp）は、pc= に商品ページの URL が入っている
export function affTargetOf(href: string): AffTarget {
  const service = affServiceOf(href)
  let url: URL
  try {
    url = new URL(href)
  } catch {
    return { service }
  }
  if (service === 'rakuten') {
    try {
      const page = url.hostname === 'hb.afl.rakuten.co.jp' ? new URL(url.searchParams.get('pc') ?? '') : url
      const item = page.hostname === 'item.rakuten.co.jp' ? page.pathname.match(/^\/([^/]+)\/([^/?#]+)/) : null
      if (item) return { service, shopCode: item[1], itemId: `${item[1]}/${item[2]}` }
      const shop = page.hostname === 'www.rakuten.co.jp' ? page.pathname.match(/^\/([^/]+)\/?$/) : null
      if (shop) return { service, shopCode: shop[1] }
    } catch {
      // 読み取れないリンクはサービスだけ
    }
    return { service }
  }
  if (service === 'amazon') {
    const asin = url.pathname.match(/\/(?:dp|gp\/product|gp\/aw\/d)\/([A-Z0-9]{10})(?:[/?]|$)/i)
    return asin ? { service, itemId: asin[1].toUpperCase() } : { service }
  }
  if (service === 'valuecommerce' || service === 'asoview' || service === 'jalan') {
    // 体験の予約サイト（バリューコマース経由なら vc_url の先）。item_id は「asoview:pln3000018871」「jalan:l00002C9DF」の形（リンクの URL は100文字で切れて、プランが分からないため）
    try {
      const page = service === 'valuecommerce' ? new URL(url.searchParams.get('vc_url') ?? '') : url
      const asoview = page.hostname.endsWith('asoview.com') ? page.pathname.match(/\/(pln\d+)/) : null
      if (asoview) return { service, itemId: `asoview:${asoview[1]}` }
      const jalan = page.hostname.endsWith('jalan.net') ? page.pathname.match(/\/activity\/(l[0-9A-Z]+)/) : null
      if (jalan) return { service, itemId: `jalan:${jalan[1]}` }
    } catch {
      // 読み取れないリンクはサービスだけ
    }
    return { service }
  }
  return { service }
}

// 販売店の名前（shop_name の値）。DB の店舗名があればそれ、なければ楽天の店舗コード、Amazon は「Amazon」
const GENERIC_SHOP_NAMES = new Set(['楽天市場', 'Amazon'])
export function shopNameOf(target: AffTarget, shopName?: string | null): string | undefined {
  if (shopName && !GENERIC_SHOP_NAMES.has(shopName)) return gaText(shopName)
  if (target.shopCode) return gaText(target.shopCode)
  if (target.service === 'amazon') return 'Amazon'
  return gaText(shopName)
}

// 商品カード・購入ボタンに付ける属性（クリックの記録で、リンクの URL だけでは分からない店舗名を読む）
// data-aff：サービス／data-shop-name：販売店の名前／data-item-id：商品ID
export function productTrackAttrs(product: { source: string; buyUrl: string | null; shopName?: string | null }) {
  const target: AffTarget = product.buyUrl ? affTargetOf(product.buyUrl) : { service: product.source }
  return {
    'data-aff': target.service === 'other' ? product.source : target.service,
    'data-shop-name': shopNameOf(target, product.shopName),
    'data-item-id': target.itemId,
  }
}

// 盆栽園の情報を、園のページ・一覧の行などに付ける属性（garden_click の garden_name・pref に使う）
export function gardenTrackAttrs(garden: { id: string; name?: string | null; prefecture?: string | null }) {
  return {
    'data-garden-meta': garden.id,
    'data-garden-name': gaText(garden.name),
    'data-garden-pref': gaText(garden.prefecture),
  }
}

// 押された場所（link_place の値）。ページの種類で決める（ページの中の細かい位置は、これまでどおり click_place・list_name）
const UUID_PATH = /^[0-9a-f-]{36}$/
const TOOL_PAGES = new Set(['kumiawase', 'soroeru', 'teire', 'shojo', 'hajimete', 'zukan', 'note', 'nedan', 'shitsunai', 'taiken', 'calendar', 'favorites'])
export function linkPlaceOf(pathname: string): string {
  const path = pathname.replace(/\/+$/, '') || '/'
  const [first, second, third] = path.split('/').filter(Boolean)
  if (path === '/') return 'top'
  switch (first) {
    case 'products':
      if (!second || second === 'category') return 'product_list'
      return 'product_page'
    case 'selection':
      return 'selection'
    case 'osusume':
      return 'osusume'
    case 'okurimono':
      return 'gift_navi'
    case 'shindan':
      return 'shindan'
    case 'guides':
      return second ? 'article' : 'article_list'
    case 'gardens':
      if (!second) return 'garden_list'
      if (second === 'area') return third ? 'pref_page' : 'garden_list'
      if (UUID_PATH.test(second)) return 'garden_page'
      if (second === 'shops') return 'garden_shops'
      if (second === 'omiya-bonsai-village') return 'omiya'
      if (second === 'owners') return 'garden_owners'
      return 'garden_other'
    case 'events':
      if (!second || second === 'this-weekend' || second === 'autumn-winter-2026') return 'event_list'
      return 'event_page'
    case 'en':
      return 'english'
    case 'furusato':
      return 'furusato'
  }
  if (first && TOOL_PAGES.has(first)) return first
  return 'other'
}

// 値が空のパラメータを送らない
export function gaParams(params: Record<string, string | number | undefined | null>): Record<string, string | number> {
  const out: Record<string, string | number> = {}
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null || value === '') continue
    out[key] = typeof value === 'string' ? value.slice(0, GA_VALUE_MAX) : value
  }
  return out
}
