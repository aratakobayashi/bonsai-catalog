// アフィリエイト（広告）リンクの共通設定

// Amazon の掲載スイッチ（2026-10 時点で一時停止中）
// Amazon の商品（2025-09 に手入力した64件）は価格・レビューが更新されておらず、
// URL のアソシエイトタグ（oshikatsucoll-22）も別サイトのものだったため、公開サイトから一時的に外している。
// DB の行は削除していない。再開するときは、タグを当サイト用に差し替え（NEXT_PUBLIC_AMAZON_ASSOCIATE_ID）、
// 商品の価格・レビューを更新したうえで true に戻す。
// 一覧・商品ページ・サイトマップ・記事内リンク・ショップの絞り込み・ページの文言（「楽天市場・Amazon」、
// フッターとプライバシーポリシーの Amazon アソシエイトの表記など）は、すべてこの値で切り替わる。
export const AMAZON_ENABLED = false

// Amazon の検索結果へのリンク（価格・画像を出さない文字のリンク）。道具・土・鉢など、楽天の掲載だけでは選びにくいものに添える。
// 商品データ（上の AMAZON_ENABLED）とは別に切り替える。どちらかが true なら、フッターなどに Amazon アソシエイトの表記を出す
export const AMAZON_LINKS_ENABLED = true
export const AMAZON_ASSOCIATE_ACTIVE = AMAZON_ENABLED || AMAZON_LINKS_ENABLED

// ページの文言で使うショップ名（Amazon を止めている間は楽天市場だけ）
export const SHOP_NAMES = AMAZON_ENABLED ? '楽天市場・Amazon' : '楽天市場'
export const SHOP_NAMES_AND = AMAZON_ENABLED ? '楽天市場とAmazon' : '楽天市場'

// 広告リンクには rel="sponsored" を付ける（Google のリンク属性ガイドライン）
export const AFFILIATE_LINK_REL = 'sponsored noopener noreferrer'

// 販売ページへのボタンの文言。盆栽は一点ものが多く価格も変わるため、行き先の名前ではなく「確かめられること」を書く
// （ショップ名はボタンの下の注記や aria-label で示す）
export const BUY_LABEL = '在庫と価格を見る'
export const BUY_LABEL_DETAIL = '在庫・送料を確認する'

const AFFILIATE_HOST_PATTERN =
  /(^|\.)(amazon\.co\.jp|amzn\.to|amzn\.asia|a8\.net|rakuten\.co\.jp|valuecommerce\.com|moshimo\.com|accesstrade\.net|afi-b\.com)$/i

export function isAffiliateUrl(url: string | null | undefined): boolean {
  if (!url) return false
  try {
    return AFFILIATE_HOST_PATTERN.test(new URL(url).hostname)
  } catch {
    return false
  }
}

// 価格は掲載時点の手入力データのため、参考価格として表示する
export const PRICE_NOTE = '参考価格（掲載時点）。最新の価格・在庫はリンク先でご確認ください。'

// ステマ規制（景品表示法）対応の広告表記
export const PR_DISCLOSURE_TEXT =
  '本ページはプロモーション（広告）を含みます。商品リンクから購入された場合、当サイトに紹介料が支払われることがあります。'

// Amazon アソシエイトのトラッキングID（当サイト用。src/lib/amazon.ts と同じ値）
export const AMAZON_ASSOCIATE_TAG = process.env.NEXT_PUBLIC_AMAZON_ASSOCIATE_ID || 'bonsaicollect-22'
// 当サイト用ではないタグ（以前の記事に残っているもの）。リンクに付いていたら当サイト用に差し替える
const FOREIGN_AMAZON_TAGS = new Set(['oshikatsucoll-22', 'arata55507-22'])

const AMAZON_HOST_PATTERN = /(^|\.)amazon\.co\.jp$/i

// 記事本文などの Amazon リンクにアソシエイトタグを付ける。
// 既にタグがあるリンク・amzn.to の短縮リンク・Amazon 以外の URL はそのまま返す。
// トップページだけを指すリンク（商品の特定ができないもの）は null を返す（呼び出し側で検索URLに変えるか、リンクを外す）
export function toAmazonAffiliateUrl(url: string): string | null {
  let parsed: URL
  try {
    parsed = new URL(url)
  } catch {
    return url
  }
  if (!AMAZON_HOST_PATTERN.test(parsed.hostname)) return url
  if (parsed.pathname === '/' || parsed.pathname === '') {
    // 検索URL（/?k=...）以外のトップページは商品を特定できない
    if (!parsed.searchParams.get('k')) return null
  }
  parsed.protocol = 'https:'
  parsed.hostname = 'www.amazon.co.jp'
  const tag = parsed.searchParams.get('tag')
  if (!tag || FOREIGN_AMAZON_TAGS.has(tag)) parsed.searchParams.set('tag', AMAZON_ASSOCIATE_TAG)
  return parsed.toString()
}

// 商品名で Amazon を検索する URL（アソシエイトタグ付き）
export function amazonSearchUrl(keyword: string): string {
  const params = new URLSearchParams({ k: keyword, tag: AMAZON_ASSOCIATE_TAG })
  return `https://www.amazon.co.jp/s?${params.toString()}`
}

// 商品の種類・樹種から、Amazon で探すときの検索語を決める（樹種の表示名「もみじ・楓」は最初の語だけ使う）
const AMAZON_TYPE_KEYWORDS: Record<string, string> = {
  tree: '盆栽',
  bonsai: '盆栽',
  kokedama: '苔玉',
  kit: '盆栽 栽培キット',
  pot: '盆栽鉢',
  soil: '盆栽 用土',
  tool: '盆栽 道具',
  parts: '盆栽 道具',
  wire: '盆栽 針金',
  fertilizer: '盆栽 肥料',
  seed: '盆栽 種',
}
const PLANT_KEYWORD_TYPES = new Set(['tree', 'bonsai', 'kokedama', 'kit', 'seed'])
export function amazonKeyword({ type, species }: { type?: string | null; species?: string | null }): string {
  const name = species?.split('・')[0].trim()
  const t = type || 'tree'
  if (name && PLANT_KEYWORD_TYPES.has(t)) return t === 'kokedama' ? `${name} 苔玉` : `${name} 盆栽`
  return AMAZON_TYPE_KEYWORDS[t] ?? '盆栽'
}

// 公開サイトに出さない商品か（DB の source 列の値で判定。normalizeProduct と同じく楽天以外は Amazon 扱い）
export function isHiddenProductSource(source: unknown): boolean {
  return !AMAZON_ENABLED && source !== 'rakuten'
}

// 楽天アフィリエイトの計測ID（このサイト用：bonsai-collection）。楽天のレポートの「注文明細」で、このサイトの成果を分けて見るため
// リンクの「hgc/（ID）/」または「ichiba/（ID）/」の直後に「_RTLink（番号）」を入れる（楽天のリンク作成画面で計測IDを選んだときと同じ形）
export const RAKUTEN_TRACKING_LINK = '_RTLink164890'

export function withRakutenTracking(url: string | null | undefined): string | null {
  if (!url) return null
  const m = url.match(/^(https:\/\/hb\.afl\.rakuten\.co\.jp\/(?:hgc|ichiba)\/[^/?#]+)\/?(_RTLink\d+)?(\?.*)?$/)
  if (!m) return url
  if (m[2]) return url
  return `${m[1]}/${RAKUTEN_TRACKING_LINK}${m[3] ?? ''}`
}
