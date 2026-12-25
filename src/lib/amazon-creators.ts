// Amazon の Creators API（アソシエイトの商品情報の API）を呼ぶ
// 認証情報は環境変数（GitHub の Secrets）から受け取り、ログには出さない。scripts/daily/amazon-check.mjs と同じ手順
// 使える条件：アソシエイトの過去30日の売上が10件以上（足りないと 403 AssociateNotEligible）

export const AMAZON_PARTNER_TAG = 'bonsaicollect-22'
export const AMAZON_MARKETPLACE = 'www.amazon.co.jp'

// 認証情報の Version ごとのトークンの発行先（公式ドキュメントの表。日本は 3.3＝api.amazon.co.jp）
const TOKEN_HOSTS: Record<string, string> = { '3.1': 'api.amazon.com', '3.2': 'api.amazon.co.uk', '3.3': 'api.amazon.co.jp' }

// エラーの本文から、キーやトークンらしき長い文字列を伏せて短くする
export const safeText = (text: unknown) => String(text).replace(/[A-Za-z0-9._~+/=-]{24,}/g, '***').slice(0, 400)

export interface AmazonItem {
  asin: string
  url: string // 商品ページ（アソシエイトタグ付きで返ってくる）
  title: string
  features: string[]
  imageUrl: string | null
  price: number | null
  availability: string | null // IN_STOCK など
  merchant: string | null
}

export type AmazonSort = 'Featured' | 'Relevance' | 'NewestArrivals' | 'AvgCustomerReviews' | 'Price:LowToHigh' | 'Price:HighToLow'

export class AmazonNotEligibleError extends Error {}

let cachedToken: { value: string; expiresAt: number } | null = null

function credentials() {
  const id = process.env.AMAZON_CREATORS_CREDENTIAL_ID
  const secret = process.env.AMAZON_CREATORS_CREDENTIAL_SECRET
  const version = (process.env.AMAZON_CREATORS_CREDENTIAL_VERSION || '').trim()
  return id && secret && version ? { id, secret, version } : null
}

export const amazonCredentialsReady = () => Boolean(credentials())

async function getToken(): Promise<string> {
  if (cachedToken && cachedToken.expiresAt > Date.now() + 60_000) return cachedToken.value
  const cred = credentials()
  if (!cred) throw new Error('AMAZON_CREATORS_CREDENTIAL_ID / _SECRET / _VERSION のどれかが未登録です')
  const hosts = [TOKEN_HOSTS[cred.version], 'api.amazon.co.jp', 'api.amazon.com'].filter((h, i, a) => h && a.indexOf(h) === i)
  const errors: string[] = []
  for (const host of hosts) {
    const res = await fetch(`https://${host}/auth/o2/token`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ grant_type: 'client_credentials', client_id: cred.id, client_secret: cred.secret, scope: 'creatorsapi::default' }),
    })
    const body = await res.text()
    if (res.ok) {
      const json = JSON.parse(body) as { access_token: string; expires_in?: number }
      cachedToken = { value: json.access_token, expiresAt: Date.now() + (json.expires_in ?? 3600) * 1000 }
      return cachedToken.value
    }
    errors.push(`${host}・${res.status}：${safeText(body)}`)
  }
  throw new Error(`トークンを取得できませんでした（${errors.join(' / ')}）`)
}

// レスポンスの1商品を、サイトで使う形にする（価格は代表の出品＝おすすめ出品の価格）
function toItem(raw: any): AmazonItem | null {
  if (!raw?.asin || !raw?.detailPageURL) return null
  const listings: any[] = raw.offersV2?.listings ?? []
  const listing = listings.find(l => l?.isBuyBoxWinner) ?? listings[0]
  const amount = listing?.price?.money?.amount
  return {
    asin: String(raw.asin),
    url: String(raw.detailPageURL),
    title: String(raw.itemInfo?.title?.displayValue ?? '').trim(),
    features: Array.isArray(raw.itemInfo?.features?.displayValues) ? raw.itemInfo.features.displayValues.map(String) : [],
    imageUrl: raw.images?.primary?.large?.url ?? raw.images?.primary?.medium?.url ?? null,
    price: typeof amount === 'number' ? Math.round(amount) : typeof amount === 'string' && amount ? Math.round(Number(amount)) : null,
    availability: listing?.availability?.type ?? null,
    merchant: listing?.merchantInfo?.name ?? null,
  }
}

export async function searchAmazonItems(params: { keywords: string; page?: number; sort?: AmazonSort; minPrice?: number }): Promise<{ items: AmazonItem[]; total: number | null }> {
  const token = await getToken()
  const res = await fetch('https://creatorsapi.amazon/catalog/v1/searchItems', {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json', 'x-marketplace': AMAZON_MARKETPLACE },
    body: JSON.stringify({
      keywords: params.keywords,
      marketplace: AMAZON_MARKETPLACE,
      partnerTag: AMAZON_PARTNER_TAG,
      itemCount: 10,
      itemPage: params.page ?? 1,
      ...(params.sort ? { sortBy: params.sort } : {}),
      ...(params.minPrice ? { minPrice: params.minPrice } : {}),
      condition: 'New',
      languagesOfPreference: ['ja_JP'],
      resources: [
        'itemInfo.title',
        'itemInfo.features',
        'images.primary.large',
        'offersV2.listings.price',
        'offersV2.listings.availability',
        'offersV2.listings.merchantInfo',
        'offersV2.listings.isBuyBoxWinner',
      ],
    }),
  })
  const body = await res.text()
  if (res.status === 403 && /AssociateNotEligible/.test(body)) throw new AmazonNotEligibleError('Amazon アソシエイトが Creators API の対象外です（過去30日の売上が10件未満か、資格の確認中）')
  if (!res.ok) throw new Error(`searchItems ${res.status}：${safeText(body)}`)
  const data = JSON.parse(body)
  const rawItems: any[] = data.searchResult?.items ?? []
  return { items: rawItems.map(toItem).filter((x): x is AmazonItem => x !== null), total: data.searchResult?.totalResultCount ?? null }
}
