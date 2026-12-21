import { getGardenList } from '@/lib/gardens-list'
import { withRakutenTracking } from '@/lib/affiliate'
import data from '@/data/furusato-bonsai.json'

// 盆栽のふるさと納税（楽天ふるさと納税の返礼品）の共通部分。/furusato と /furusato/[kind] で使う
// 返礼品は scripts/daily/sync-furusato.mjs が5日に1回取り直す

export type FurusatoKind = 'tree' | 'kokedama' | 'tool' | 'kit' | 'pot' | 'ticket'
export interface FurusatoItem { code: string; muni: string; name: string; price: number; reviewCount: number; reviewAverage: number; url: string; image: string | null; kind: FurusatoKind }

// リンクには、このサイトの楽天の計測ID（_RTLink…）を付ける。楽天のレポートで、このサイト経由の寄付を分けて見るため
export const FURUSATO_ITEMS = (data.items as FurusatoItem[])
  .filter(i => i.price > 0 && /^https:\/\/(hb\.afl|item)\.rakuten\.co\.jp\//.test(i.url))
  .map(i => ({ ...i, url: withRakutenTracking(i.url) ?? i.url }))

const UPDATED = data.updatedAt ? new Date(new Date(data.updatedAt).getTime() + 9 * 3600e3).toISOString().slice(0, 10) : null
export const furusatoUpdatedLabel = UPDATED ? `${Number(UPDATED.slice(5, 7))}月${Number(UPDATED.slice(8, 10))}日` : '取得時点'
export const furusatoYearMonth = UPDATED ? `${UPDATED.slice(0, 4)}年${Number(UPDATED.slice(5, 7))}月` : ''
// 構造化データの dateModified と、画面の「◯年◯月◯日時点」
export const furusatoUpdatedISO: string | null = data.updatedAt || null
export const furusatoUpdatedFull = UPDATED ? `${UPDATED.slice(0, 4)}年${furusatoUpdatedLabel}` : '取得時点'

// 寄付額の区切り（「ふるさと納税 盆栽 1万円」などの探し方に合わせる）
export const FURUSATO_BANDS = [
  { id: 'kifu-1man', label: '1万円まで', test: (p: number) => p <= 10000 },
  { id: 'kifu-2man', label: '1万円台', test: (p: number) => p > 10000 && p < 20000 },
  { id: 'kifu-3man', label: '2万円台', test: (p: number) => p >= 20000 && p < 30000 },
  { id: 'kifu-over', label: '3万円以上', test: (p: number) => p >= 30000 },
] as const

// アフィリエイトリンク（hb.afl.rakuten.co.jp/…?pc=<返礼品のURL>）から、返礼品のページそのものの URL を取り出す（構造化データ用）
export function furusatoItemPageUrl(item: FurusatoItem): string {
  try {
    const u = new URL(item.url)
    if (u.hostname === 'item.rakuten.co.jp') return `${u.origin}${u.pathname}`
    const pc = u.searchParams.get('pc')
    if (pc && /^https:\/\/item\.rakuten\.co\.jp\//.test(pc)) return pc.split('?')[0]
  } catch { /* そのまま */ }
  return item.url
}

// 返礼品の一覧の構造化データ（ItemList）。リンク先は返礼品のページ（アフィリエイトの付かない URL）
export function furusatoItemListJsonLd(items: FurusatoItem[], name: string) {
  return {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name,
    numberOfItems: items.length,
    itemListElement: items.map((i, n) => ({ '@type': 'ListItem', position: n + 1, name: `${i.name.slice(0, 80)}（${i.muni}）`, url: furusatoItemPageUrl(i) })),
  }
}

export const median = (nums: number[]) => {
  const s = [...nums].sort((a, b) => a - b)
  return s.length ? s[s.length >> 1] : 0
}

export function countByMuni(items: FurusatoItem[]) {
  const m = new Map<string, FurusatoItem[]>()
  for (const i of items) m.set(i.muni, [...(m.get(i.muni) ?? []), i])
  return [...m.entries()].map(([muni, list]) => ({ muni, count: list.length, min: Math.min(...list.map(i => i.price)), max: Math.max(...list.map(i => i.price)) }))
    .sort((a, b) => b.count - a.count || a.min - b.min)
}

export type GardenRef = { id: string; name: string }

// 返礼品の名前に、当サイトに載せている盆栽園の名前があるもの（「株式会社」などを除いた3文字以上の名前）
export async function furusatoGardenMatcher(): Promise<(item: FurusatoItem) => GardenRef | null> {
  const gardens = await getGardenList().catch(() => [])
  const names = gardens
    .map(g => ({ id: g.id, name: g.name, key: g.name.replace(/株式会社|有限会社|\s/g, '') }))
    .filter(g => g.key.length >= 3 && !/^(盆栽園|盆栽店)$/.test(g.key))
  return item => {
    const n = item.name.replace(/\s/g, '')
    const g = names.find(x => n.includes(x.key))
    return g ? { id: g.id, name: g.name } : null
  }
}

// 種類別ページ（/furusato/[kind]）。groups は返礼品の名前で小分けする（上から順に当てはめ、どれにも当たらないものは最後の rest へ）
export interface FurusatoKindPage {
  slug: string
  kinds: FurusatoKind[]
  label: string
  title: string
  photo: { src: string; alt: string }
  lead: (n: number, munis: number) => string
  groups: { id: string; label: string; re: RegExp; note: string }[]
  rest: { id: string; label: string; note: string }
  tips: { h: string; p: string }[]
  links: { href: string; label: string }[]
  // 産地の解説（自治体ごとの一言。件数・多い種類・作り手は返礼品のデータから数える）
  origins?: Record<string, string>
}

// 返礼品を、種類別ページの小分け（groups → rest）に当てはめる
export function furusatoGroupOf(page: FurusatoKindPage, item: FurusatoItem) {
  const g = page.groups.find(x => x.re.test(item.name))
  return g ? { id: g.id, label: g.label } : { id: page.rest.id, label: page.rest.label }
}

export const FURUSATO_KIND_PAGES: FurusatoKindPage[] = [
  {
    slug: 'hasami',
    kinds: ['tool'],
    label: '盆栽ばさみ・道具',
    title: '盆栽ばさみ・盆栽道具のふるさと納税',
    photo: { src: '/images/selections/photos/oseibo-bonsai.jpg', alt: '鉢に植えられた盆栽' },
    lead: (n, m) => `楽天ふるさと納税の返礼品から、盆栽ばさみ・又枝切・根切・針金切などの盆栽道具${n}件（${m}自治体）をまとめました。刃物の産地の返礼品が中心です。`,
    groups: [
      { id: 'matagi', label: '又枝切・コブ切・根切・針金切など', re: /又枝|コブ切|根切|針金切|八床|幹割|神作刀/, note: '太い枝を付け根から切る又枝切やコブ切、根を切る根切、針金を切る針金切など、用途の決まった道具です。' },
      { id: 'bonsai-basami', label: '盆栽鋏', re: /盆栽鋏|足長/, note: '枝や葉を切る基本のはさみです。足長は刃の先が細長く、込み入った枝の奥まで届きます。' },
      { id: 'satsuki', label: 'さつき鋏', re: /さつき鋏|サツキ鋏/, note: 'さつきなどの細い枝や花がらを切るのに向いた、刃の小さなはさみです。' },
      { id: 'mekiri', label: '芽切鋏・葉刈鋏', re: /芽切り?|葉刈/, note: '新芽や葉を切る、刃先の細いはさみです。松の芽切りや葉刈りに使います。' },
      { id: 'koeda', label: '小枝切・枝すき鋏', re: /小枝切|枝すき/, note: '細い枝を切ったり、込み入った枝をすいたりするはさみです。' },
      { id: 'sentei', label: '剪定鋏・植木鋏・刈込鋏', re: /剪定|植木|刈込|花鋏|大久保/, note: '庭木や盆栽の枝を切る、汎用のはさみです。盆栽だけでなく庭仕事にも使えます。' },
    ],
    rest: { id: 'dougu', label: 'そのほかの盆栽道具', note: '根かき棒、作業台、針金を巻き取るリールなど、はさみ以外の道具です。' },
    tips: [
      { h: 'はじめの1本は盆栽鋏', p: '1本目は、枝も葉も切れる盆栽鋏がおすすめです。又枝切や根切は、植え替えや樹形づくりを始めてから足すと無駄がありません。' },
      { h: 'ステンレスか、鋼か', p: 'ステンレスはさびにくく手入れが楽です。鋼（青紙など）は切れ味がよい一方、使ったあとに汚れをふき取り、油を引いてさびを防ぎます。' },
      { h: '大きさを選べる返礼品', p: '又枝切・根切・針金切などは、刃の長さ（小 180mm／大 205mm など）を選べる返礼品があります。小さい盆栽が中心なら小が扱いやすいです。' },
    ],
    origins: {
      '新潟県三条市': '鍛冶の町として知られ、隣の燕市とあわせて「燕三条」と呼ばれる金物の産地です。盆栽専用の鋏をつくる作り手の返礼品がそろっています。',
      '兵庫県小野市': 'はさみ・鎌などの「播州刃物」の産地として知られる町です。植木鋏や、桐箱入りの鍛造の鋏が返礼品になっています。',
      '岐阜県関市': '日本刀の時代から続く「刃物のまち」として知られる町です。',
    },
    links: [
      { href: '/soroeru', label: '盆栽の鉢・土・道具をそろえる' },
      { href: '/teire', label: '盆栽の手入れ' },
    ],
  },
  {
    slug: 'kokedama',
    kinds: ['kokedama'],
    label: '苔玉',
    title: '苔玉のふるさと納税',
    photo: { src: '/images/selections/photos/housewarming-bonsai.jpg', alt: '室内に飾られた小さな植物' },
    lead: (n, m) => `楽天ふるさと納税の返礼品から、苔玉${n}件（${m}自治体）をまとめました。ガジュマル・ビカクシダ・もみじなど、植物の種類で比べられます。`,
    groups: [
      { id: 'gajumaru', label: 'ガジュマルの苔玉', re: /ガジュマル/, note: '丈夫で室内でも育てやすい、人気の観葉植物の苔玉です。' },
      { id: 'shida', label: 'ビカクシダ・シノブなどシダの苔玉', re: /ビカクシダ|コウモリラン|シノブ|プテリス|アスプレニウム/, note: '葉の形が特徴的なビカクシダ（コウモリラン）や、細かい葉のシノブなど、シダの仲間の苔玉です。吊るして飾れるものもあります。' },
      { id: 'momiji', label: 'もみじ・松など和の木の苔玉', re: /もみじ|黒松|松|天台烏薬|ソフォラ/, note: '季節で姿が変わる木や、松など和の趣のある木の苔玉です。' },
      { id: 'set', label: 'おまかせ・セット・定期便', re: /おまかせ|セット|定期便|季節の苔玉/, note: '植物を選べないおまかせの苔玉や、皿とのセット、定期便です。' },
    ],
    rest: { id: 'kanyo', label: 'そのほかの観葉植物の苔玉', note: 'ポトス・テーブルヤシなど、室内で育てやすい観葉植物の苔玉です。' },
    tips: [
      { h: '置き場所で選ぶ', p: '日の当たりにくい室内なら、ガジュマルやポトスなど暗さに比較的強い観葉植物が向いています。もみじや松は屋外で日に当てて育てる木です。' },
      { h: '水やりは「重さ」で確かめる', p: '苔玉は土が少なく乾きやすいので、持ち上げて軽くなっていたら、水を張った器に沈めて水を吸わせます。' },
      { h: '受け皿や吊るし方も確かめる', p: '皿付きや、チェーンで吊るせるものがあります。届いてすぐ飾りたいときは、受け皿が付くかを返礼品のページで確かめてください。' },
    ],
    links: [
      { href: '/products/category/kokedama', label: '通販の苔玉を値段で比べる' },
      { href: '/guides/kokedama-guide', label: '苔玉の育て方' },
    ],
  },
  {
    slug: 'bonsai',
    kinds: ['tree'],
    label: '盆栽（樹）',
    title: '盆栽（樹）のふるさと納税',
    photo: { src: '/images/selections/photos/celebration-bonsai.jpg', alt: '鉢に植えられた松の盆栽' },
    lead: (n, m) => `楽天ふるさと納税の返礼品から、盆栽そのものが届く返礼品${n}件（${m}自治体）をまとめました。桜・藤・松・オリーブなど、樹の種類で比べられます。`,
    groups: [
      { id: 'hana', label: '桜・藤など花の盆栽', re: /桜|さくら|藤/, note: '旭山桜・御殿場桜・一才桜や藤など、鉢で花を楽しめる盆栽です。花の時期に合わせて届く季節限定の返礼品が多くあります。' },
      { id: 'olive', label: 'オリーブの盆栽', re: /オリーブ/, note: '小豆島などのオリーブを、盆栽風に仕立てたものです。' },
      { id: 'matsu', label: '松の盆栽', re: /松/, note: '五葉松・黒松など、一年中緑を楽しめる松の盆栽です。' },
      { id: 'koke', label: '苔盆栽・苔盆景', re: /苔/, note: '苔や小さな植物を石の鉢などに寄せ植えした、室内で飾りやすい盆栽です。' },
    ],
    rest: { id: 'other', label: 'そのほかの樹の盆栽', note: '椿・桧・シノブなど、そのほかの樹の盆栽です。' },
    tips: [
      { h: '届く時期を確かめる', p: '桜や藤など花の盆栽は、花の時期に合わせて発送が決まっていることが多く、寄付してすぐには届かないことがあります。返礼品のページで発送時期を確かめてください。' },
      { h: '置き場所に合う樹を選ぶ', p: '松・桜・藤などは屋外で日に当てて育てる樹です。室内に飾りたいときは、苔盆栽やガジュマルなど室内向けのものが向いています。' },
      { h: '盆栽園の返礼品は手入れも聞きやすい', p: '盆栽園が出している返礼品は、届いたあとの手入れを園に相談しやすいのが利点です。当サイトに載っている園は、園のページから所在地や通販を確かめられます。' },
    ],
    links: [
      { href: '/products', label: '通販の盆栽を値段で比べる' },
      { href: '/hajimete', label: 'はじめての盆栽' },
    ],
  },
]

export const furusatoKindPageOf = (kind: FurusatoKind) => FURUSATO_KIND_PAGES.find(p => p.kinds.includes(kind)) ?? null

const nameKey = (name: string) => name.replace(/株式会社|有限会社|\s/g, '')

// 盆栽園のページに出す返礼品：その園の名前が入った返礼品（own）と、同じ市区町村の盆栽の返礼品（local）
export function furusatoItemsForGarden(garden: { name: string; prefecture?: string | null; city?: string | null }) {
  const key = nameKey(garden.name)
  const own = key.length >= 3 && !/^(盆栽園|盆栽店)$/.test(key) ? FURUSATO_ITEMS.filter(i => nameKey(i.name).includes(key)) : []
  const muni = garden.prefecture && garden.city ? `${garden.prefecture}${garden.city}` : null
  const local = muni ? FURUSATO_ITEMS.filter(i => i.muni === muni && !own.includes(i)) : []
  return { own, local, muni }
}

// 都道府県のページに出す返礼品（その都道府県・県内の市町村の返礼品）
export const furusatoItemsForPrefecture = (prefecture: string) => FURUSATO_ITEMS.filter(i => i.muni.startsWith(prefecture))

// レビューの多い順（ランキング）。レビューのないものは入れない
export const furusatoRanking = (items: FurusatoItem[], n: number) =>
  items.filter(i => i.reviewCount > 0).sort((a, b) => b.reviewCount - a.reviewCount || b.reviewAverage - a.reviewAverage || a.price - b.price).slice(0, n)

// 返礼品の種類の呼び方（見出しを、実際にある種類に合わせる）
const KIND_LABEL: Record<FurusatoKind, string> = { tree: '盆栽', kokedama: '苔玉', tool: '盆栽道具', kit: '盆栽キット', pot: '盆栽鉢', ticket: '盆栽園の商品券・体験' }
export const furusatoKindsLabel = (items: FurusatoItem[]) =>
  (Object.keys(KIND_LABEL) as FurusatoKind[]).filter(k => items.some(i => i.kind === k)).map(k => KIND_LABEL[k]).join('・')
