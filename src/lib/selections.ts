import type { CatalogProduct } from '@/lib/catalog-model'
import type { ProductType } from '@/lib/product-classify'
import { EXTRA_SELECTIONS } from './selections-extra'

// 特集ページ（購入を検討している人向けの選び方＋比較ページ）の定義
// 本文は一般的な知識の範囲で書き、体験談や根拠のない効果はうたわない

export interface SelectionSection {
  heading: string
  paragraphs: string[]
  points?: string[]
  // 横に並べる紺の案内（表示用）
  aside?: { eyebrow: string; title: string; text: string }
}

export interface Selection {
  slug: string
  title: string
  description: string
  h1: string
  // 見出しの上の小さなラベル（表示用）
  eyebrow: string
  lead: string
  sections: SelectionSection[]
  listHeading: string
  // 一覧・カードに出す短い名前と一言
  shortTitle: string
  tagline: string
  // サムネイル（写真＋特集名、1200×630。scripts/thumbs/render-selections.mjs で作る）。文字なしの写真は selectionPhoto()
  thumbnail: string
  // 掲載する商品の条件
  filter: (product: CatalogProduct) => boolean
  sort?: (a: CatalogProduct, b: CatalogProduct) => number
  limit?: number
  // 鉢・土・道具も掲載する（通常は盆栽・苔玉のみ）
  includeParts?: boolean
  // 掲載する商品の種類（指定したときは includeParts より優先）
  productTypes?: ProductType[]
  // 苗・素材（「苗：…」「盆栽素材」「実生苗」など）も掲載する（通常は完成した盆栽を見せるため除く）
  allowSeedlings?: boolean
  // 並べ替えたあと、この値（例：商品の種類）ごとに1件ずつ交互に並べる（鉢ばかりにならないように）
  interleaveBy?: (product: CatalogProduct) => string
  // 「一覧で絞り込む」先の商品一覧の条件
  catalog?: { all: string; chips: { label: string; href: string }[] }
}

// 苗・素材（完成した盆栽ではないもの）。「3号（1ポット）」「7.5cmポット」などのポット苗、山苔のパックなどの資材も含める
// 「だるまポット」のような鉢の名前や、苔玉・苔付きの盆栽は除かない
const SEEDLING_NAME = /苗|素材|実生苗|[1１]ポット|cmポット|号ポット|ポット入/
const MOSS_MATERIAL_NAME = /^(?:山苔|ハイゴケ|スナゴケ)|苔\s*パック|パック各サイズ/
export const isSeedlingOrMaterial = (p: CatalogProduct) => SEEDLING_NAME.test(p.originalName) || MOSS_MATERIAL_NAME.test(p.originalName)
// 樹種ごとに1件ずつ交互に並べる（同じ樹種ばかりにならないように）
export const bySpecies = (p: CatalogProduct) => p.speciesKey ?? ''
const byReviews = (a: CatalogProduct, b: CatalogProduct) => b.reviewCount - a.reviewCount || a.price - b.price

export const SELECTIONS: Selection[] = [
  {
    slug: 'new-year-bonsai',
    title: '正月に飾る盆栽の選び方｜松・梅・南天など縁起物の盆栽を比較 - 盆栽コレクション',
    description: '正月飾りにする盆栽の選び方をまとめました。松竹梅や南天など縁起物とされる樹種、梅と長寿梅の違い、玄関に飾るときのサイズの目安、室内に置く期間と届いてからの管理、年末の注文時期の注意と、松・梅・南天の盆栽の比較表を掲載しています。',
    h1: '正月に飾る盆栽の選び方',
    eyebrow: '特集・迎春',
    lead: '松竹梅や南天は、昔から慶事の縁起物として親しまれてきた植物です。正月飾りとして盆栽を選ぶときのポイントと、通販で買える松・梅・南天などの盆栽をまとめました。',
    sections: [
      {
        heading: '正月飾りに選ばれる主な樹種',
        paragraphs: [
          '松・竹・梅の「松竹梅」は、冬の寒さの中でも緑を保つ松と竹、早春に花を咲かせる梅の組み合わせで、おめでたい席の飾りとして定番です。',
          '南天は「難を転ずる」に通じる語呂合わせから縁起物とされ、冬に赤い実をつける姿が正月飾りによく使われます。',
        ],
        points: [
          '松（五葉松・黒松）：一年中緑を保つ常緑樹。正月飾りの中心になる樹種',
          '梅（白梅・紅梅）：早春に咲く。名前の似た長寿梅はボケの仲間で、春と秋に花を楽しめる',
          '南天：赤い実が冬の彩りになる。縁起物として贈り物にも選ばれる',
          '松竹梅の寄せ植え：松・竹（または笹）・梅を一つの鉢に植えたもの。一鉢で正月らしさが出る',
        ],
      },
      {
        heading: '飾る場所と、飾りはじめる日',
        paragraphs: [
          '玄関の靴箱の上や床の間、リビングの棚など、来客の目に入る場所が定番です。小さな盆栽は、下に敷板や小さな台を置くと、それだけで改まった飾りになります。',
          '正月飾りは、12月28日ごろまでに飾りはじめるのが一般的です。29日は「苦」に通じるとして、31日は「一夜飾り」として避けられることがあります。片付けは松の内（地域により1月7日または15日）が目安です。',
        ],
      },
      {
        heading: '選ぶときのポイント',
        paragraphs: [
          '飾る場所の広さに合わせてサイズを選びます。玄関の棚やテーブルに置くなら、ミニ盆栽〜小品（高さ10〜20cm程度）が扱いやすい大きさです。',
        ],
        aside: {
          eyebrow: '注文の目安',
          title: '年末は配送が混み合います',
          text: '正月に間に合わせたい場合は、各ショップの年末年始の発送スケジュールを確認し、12月中旬までの注文を目安にしてください。年末の休業に入るショップもあります。',
        },
      },
      {
        heading: '届いてからの管理',
        paragraphs: [
          '松や梅などの多くの盆栽は、本来は屋外で育てる植物です。室内に飾るのは正月の数日間にとどめ、普段は日当たりと風通しのよい屋外で管理します。',
          '暖房の風が直接当たる場所は乾燥しやすいため避けます。水やりは土の表面が乾いたらたっぷり与えるのが基本です。',
        ],
      },
    ],
    listHeading: '正月飾りにおすすめの盆栽（松・梅・南天など）',
    shortTitle: '正月に飾る盆栽',
    tagline: '松竹梅・南天など縁起物の盆栽',
    thumbnail: '/images/selections/thumbs/new-year-bonsai.jpg',
    // 一覧の「正月飾り」（/products?use=new_year）と同じ条件：商品名の「正月」「迎春」など、または松・梅・南天・千両などの樹種
    filter: p => p.newYear,
    sort: byReviews,
    // 松・梅・南天などを交互に並べる
    interleaveBy: bySpecies,
    limit: 24,
    catalog: {
      all: '/products?type=tree&use=new_year',
      chips: [
        { label: '松', href: '/products?type=tree&use=new_year&species=cat-shohaku' },
        { label: '梅', href: '/products?type=tree&use=new_year&species=ume' },
        { label: '南天', href: '/products?type=tree&use=new_year&species=nanten' },
      ],
    },
  },
  {
    slug: 'beginner-mini-bonsai',
    title: '初心者向けミニ盆栽の選び方｜育てやすい樹種とサイズ・価格を比較 - 盆栽コレクション',
    description: 'はじめての盆栽に向くミニ盆栽・小品盆栽を、樹種・サイズ・参考価格で比較できます。真柏・もみじ・長寿梅など育てやすいとされる樹種から、ミニ・小品サイズで1万円以下の商品を選び、置き場所と水やりの基本、最初にそろえたい道具もまとめました。',
    h1: '初心者向けミニ盆栽の選び方',
    eyebrow: '特集・はじめての方へ',
    lead: 'はじめて盆栽を育てるなら、手のひらに乗るミニ盆栽や小品盆栽から始めると、置き場所に困らず手入れの基本も身につけやすくなります。一般的に育てやすいとされる樹種のうち、1万円以下で買えるものを比較できるようにまとめました。',
    sections: [
      {
        heading: 'はじめての1鉢を選ぶポイント',
        paragraphs: [
          '最初の1鉢は「丈夫で、季節の変化がわかりやすい樹種」を選ぶと、管理の手応えを感じやすくなります。',
        ],
        points: [
          '樹種：真柏などの松柏類は一年中緑を楽しめ、もみじなどの雑木類は新緑や紅葉で季節を感じられる',
          'サイズ：ミニ・小品は場所を取らない一方、鉢が小さく土が乾きやすいので水切れに注意する',
          '育てやすさ：下の表は、樹種の一般的な目安で「はじめてでも育てやすい」とされる樹種（もみじ・長寿梅・南天・真柏など）だけを載せています。個々の木の状態は商品ページで確認する',
        ],
      },
      {
        heading: '置き場所と水やりの基本',
        paragraphs: [
          '盆栽の多くは屋外で育てる植物です。日当たりと風通しのよい場所に置き、室内に飾るのは短時間にとどめると元気に育ちます。',
          '水やりは「土の表面が乾いたら、鉢底から流れ出るまでたっぷり」が基本です。小さな鉢ほど乾きやすいので、夏場は特にこまめに様子を見てください。',
        ],
      },
      {
        heading: '最初にそろえたい道具',
        paragraphs: [
          '始めるときに必要な道具は多くありません。まずは水やり用のジョウロ（ハス口の細かいもの）と、伸びた枝や葉を整える剪定ばさみがあれば十分です。',
        ],
      },
    ],
    listHeading: '初心者向けのミニ盆栽・小品盆栽',
    shortTitle: 'はじめての一鉢',
    tagline: '育てやすいミニ盆栽・小品盆栽',
    thumbnail: '/images/selections/thumbs/beginner-mini-bonsai.jpg',
    // 初心者向けの最初の一鉢として、育てやすいとされる樹種・ミニ〜小品・1万円以下
    filter: p => (p.sizeCategory === 'mini' || p.sizeCategory === 'small') && p.level === 'easy' && p.price > 0 && p.price <= 10000,
    sort: byReviews,
    // もみじ・長寿梅・真柏などを交互に並べる
    interleaveBy: bySpecies,
    limit: 18,
    catalog: {
      all: '/products?type=tree&level=easy&max=10000',
      chips: [
        { label: 'ミニ', href: '/products?type=tree&level=easy&size=mini&max=10000' },
        { label: '小品', href: '/products?type=tree&level=easy&size=small&max=10000' },
      ],
    },
  },
  {
    slug: 'bonsai-gift',
    title: '盆栽ギフトの選び方｜予算・相手別に贈りやすい盆栽を比較 - 盆栽コレクション',
    description: '母の日・敬老の日・誕生日・お祝いに贈る盆栽の選び方をまとめました。サイズ別の予算の目安、花もの・松柏類・雑木類から相手に合わせて選ぶ方法、育て方のメモやラッピングなど贈るときの注意点と、ギフト対応の盆栽の比較表を掲載しています。',
    h1: '盆栽ギフトの選び方',
    eyebrow: '特集・贈り物',
    lead: '盆栽は、季節の花や紅葉を長く楽しめる贈り物として、母の日や敬老の日、新築・開店祝いなどに選ばれています。贈る相手や予算に合わせた選び方と、贈りやすい盆栽をまとめました。',
    sections: [
      {
        heading: '予算の目安',
        paragraphs: [
          '盆栽の価格はサイズや樹種、鉢によって大きく変わります。手軽な贈り物ならミニ盆栽、特別なお祝いなら鉢や樹形にこだわった小品・中品と、予算に合わせて選べます。掲載中の盆栽のサイズ別の参考価格は、一覧の見出しの下に載せています。',
        ],
      },
      {
        heading: '相手に合わせた選び方',
        paragraphs: [
          '盆栽を育てた経験がない方への贈り物なら、丈夫で水切れに比較的強い樹種（真柏・長寿梅など）や、花・実が楽しめる樹種が喜ばれやすい選択です。',
        ],
        points: [
          '花を楽しんでほしい：桜・梅・藤などの花もの',
          '長く緑を楽しんでほしい：五葉松などの松柏類',
          '季節の移ろいを楽しんでほしい：もみじなどの雑木類',
        ],
      },
      {
        heading: '贈るときの注意点',
        paragraphs: [
          '盆栽は生き物なので、受け取った方がすぐに置き場所や水やりを確認できるよう、簡単な育て方のメモを添えると親切です。',
          '花の時期を合わせたい場合は、商品ページで開花時期や発送時期を確認しておきます。ラッピングやメッセージカードの対応は販売店によって異なります。',
        ],
      },
    ],
    listHeading: '贈り物に選ばれている盆栽',
    shortTitle: '贈り物に選ぶ',
    tagline: '母の日・敬老の日・お祝いに',
    thumbnail: '/images/selections/thumbs/bonsai-gift.jpg',
    // 一覧の「贈り物」（/products?use=gift）と同じ条件：販売店のギフト対応、またはラッピング・のし対応
    filter: p => p.gift || p.wrapping,
    sort: byReviews,
    limit: 18,
    catalog: {
      all: '/products?type=tree&use=gift',
      chips: [
        { label: '花もの', href: '/products?type=tree&use=gift&species=cat-hana' },
        { label: '松柏類', href: '/products?type=tree&use=gift&species=cat-shohaku' },
        { label: '雑木類', href: '/products?type=tree&use=gift&species=cat-zouki' },
      ],
    },
  },
  ...EXTRA_SELECTIONS,
]

// 特集の文字なしの写真（詳細ページの上に大きく出す）。出典は src/data/photo-credits.json
export function selectionPhoto(selection: Pick<Selection, 'thumbnail'>): string {
  return selection.thumbnail.replace('/selections/thumbs/', '/selections/photos/')
}

export function getSelection(slug: string): Selection | undefined {
  return SELECTIONS.find(selection => selection.slug === slug)
}

const PART_TYPES: ProductType[] = ['pot', 'soil', 'tool', 'wire', 'fertilizer', 'stand', 'pesticide']

function selectionTypes(selection: Selection): ProductType[] {
  return selection.productTypes ?? (selection.includeParts ? PART_TYPES : ['tree', 'kokedama'])
}

// 同じ商品名の重複登録をまとめ、盆栽（樹）・苔玉（道具の特集では鉢・土・道具も）から条件に合うものを選ぶ
// 苗・素材は、allowSeedlings の特集以外では載せない
export function pickSelectionProducts(selection: Selection, products: CatalogProduct[]): CatalogProduct[] {
  const seen = new Set<string>()
  const types = selectionTypes(selection)
  let picked = products
    .filter(p => {
      if (seen.has(p.originalName)) return false
      seen.add(p.originalName)
      return types.includes(p.productType)
    })
    .filter(p => selection.allowSeedlings || !isSeedlingOrMaterial(p))
    .filter(selection.filter)
  if (selection.sort) picked.sort(selection.sort)
  if (selection.interleaveBy) {
    const key = selection.interleaveBy
    const buckets = new Map<string, CatalogProduct[]>()
    picked.forEach(p => {
      const k = key(p)
      buckets.set(k, [...(buckets.get(k) ?? []), p])
    })
    const lists = Array.from(buckets.values())
    const mixed: CatalogProduct[] = []
    for (let i = 0; mixed.length < picked.length; i++) lists.forEach(list => { if (list[i]) mixed.push(list[i]) })
    picked = mixed
  }
  return picked.slice(0, selection.limit ?? picked.length)
}

// 商品が掲載されている特集（商品詳細ページの導線用）
export function selectionsForProduct(product: CatalogProduct, limit = 3): Selection[] {
  return SELECTIONS.filter(s => selectionTypes(s).includes(product.productType) && (s.allowSeedlings || !isSeedlingOrMaterial(product)) && s.filter(product)).slice(0, limit)
}

// カテゴリに関係する特集（カテゴリページの導線用）
const CATEGORY_SELECTIONS: Record<string, string[]> = {
  goyomatsu: ['evergreen-bonsai', 'new-year-bonsai', 'premium-bonsai'],
  kuromatsu: ['evergreen-bonsai', 'new-year-bonsai', 'premium-bonsai'],
  akamatsu: ['evergreen-bonsai'],
  shimpaku: ['evergreen-bonsai', 'christmas-bonsai', 'beginner-mini-bonsai'],
  momiji: ['autumn-leaves-bonsai', 'beginner-mini-bonsai'],
  keyaki: ['autumn-leaves-bonsai'],
  sakura: ['sakura-bonsai', 'flowering-bonsai', 'bonsai-gift'],
  ume: ['ume-bonsai', 'winter-bonsai', 'flowering-bonsai', 'new-year-bonsai'],
  satsuki: ['flowering-bonsai', 'mothers-day-bonsai'],
  nanten: ['new-year-bonsai', 'oseibo-bonsai', 'winter-bonsai'],
  himeringo: ['fruit-bonsai', 'flowering-bonsai'],
  mimono: ['fruit-bonsai', 'christmas-bonsai'],
  tsubaki: ['winter-bonsai', 'flowering-bonsai'],
  gajumaru: ['indoor-bonsai', 'housewarming-bonsai'],
  olive: [],
  mini: ['beginner-mini-bonsai', 'bonsai-under-3000'],
  kokedama: ['bonsai-under-3000', 'indoor-bonsai', 'housewarming-bonsai'],
  hachi: ['starter-tools'], tsuchi: ['starter-tools'], dougu: ['starter-tools'], harigane: ['starter-tools'], hiryo: ['starter-tools'], tana: [], yakuzai: [],
}

export function selectionsForCategory(slug: string): Selection[] {
  return (CATEGORY_SELECTIONS[slug] ?? []).map(s => getSelection(s)).filter((s): s is Selection => Boolean(s))
}
