// 検索でよく調べられている条件（室内・予算・季節・樹種・用途）ごとの特集
// 本文は一般的な知識の範囲で書き、体験談や根拠のない効果はうたわない
import type { Selection } from './selections'
import type { CatalogProduct } from '@/lib/catalog-model'
import { findSpeciesTrait } from '@/lib/species-traits'
import { peakMonths } from '@/lib/seasons'

const byReviews = (a: CatalogProduct, b: CatalogProduct) => b.reviewCount - a.reviewCount || a.price - b.price
// 樹種ごとに1件ずつ交互に並べる（selections.ts の bySpecies と同じ。循環 import を避けるためここにも置く）
const bySpecies = (p: CatalogProduct) => p.speciesKey ?? ''

// 松柏類の樹種（species-traits の key）。比較表の「分類」にも使う
export const CONIFER_SPECIES = ['goyomatsu', 'kuromatsu', 'akamatsu', 'shimpaku', 'toshou', 'hinoki']

// 取り込み時の種類が「肥料」「針金」などでも、商品名からみて盆栽（樹）の商品
// 例：「旭山桜 小品盆栽 最高級肥料1年分」「山野草の苗/クロマツ」。「ミニ盆栽鉢」「さつき用の肥料」などは道具のまま
const TREE_NAME = /(?:小品|ミニ|中品|大品)盆栽(?!鉢)|樹齢|\d+年生|苗[：:/／]/
const isTreeProduct = (p: CatalogProduct) => Boolean(p.speciesKey) || (findSpeciesTrait(p.originalName) !== null && TREE_NAME.test(p.originalName))

export const EXTRA_SELECTIONS: Selection[] = [
  {
    slug: 'indoor-bonsai',
    title: '室内に置きやすい盆栽の選び方｜ガジュマルなど室内向きの樹種と置き場所 - 盆栽コレクション',
    description: '室内で育てやすい盆栽の選び方をまとめました。ガジュマル・フィカスなど室内向きの樹種、松やもみじなど屋外向きの盆栽を室内に飾るときの日数の目安、窓辺やエアコンの風など置き場所のポイントと、室内に置きやすい盆栽・苔玉の比較表を掲載しています。',
    h1: '室内に置きやすい盆栽の選び方',
    eyebrow: '特集・室内で楽しむ',
    shortTitle: '室内で楽しむ盆栽',
    tagline: 'ガジュマルなど室内向きの樹種',
    thumbnail: '/images/selections/thumbs/indoor-bonsai.jpg',
    lead: '「部屋に飾りたい」という方は多いものの、盆栽の多くは本来屋外で育てる植物です。室内でも育てやすい樹種と、屋外向きの盆栽を室内で楽しむときのコツをまとめました。',
    sections: [
      {
        heading: '室内でも育てやすい樹種',
        paragraphs: [
          'ガジュマルやフィカスの仲間は寒さに弱く、冬は室内の明るい場所で管理する植物です。そのため、一年を通して室内に置きやすい樹種として選ばれています。',
        ],
        points: [
          'ガジュマル：太くふくらんだ根や幹が特徴。明るい窓辺に置き、冬は寒さに当てないようにする',
          'フィカス（ベンジャミンなど）：葉が小さく樹形を整えやすい。急な環境の変化で葉を落とすことがある',
          '販売店が「室内向け」と書いている盆栽：商品ごとの説明で、置き場所の条件を確認する',
        ],
      },
      {
        heading: '屋外向きの盆栽を室内で楽しむには',
        paragraphs: [
          '松やもみじ、桜などの多くの盆栽は、日光と風に当たることで元気に育ちます。室内に飾るのは2〜3日にとどめ、普段は屋外のベランダや庭で管理するのが基本です。',
        ],
        aside: {
          eyebrow: '飾るときの目安',
          title: '室内は2〜3日、普段は屋外へ',
          text: '来客のときや季節の飾りとして室内に置き、また屋外に戻す楽しみ方なら、屋外向きの樹種でも無理なく楽しめます。',
        },
      },
      {
        heading: '室内の置き場所のポイント',
        paragraphs: [
          'レースのカーテン越しに光が入る明るい窓辺が向いています。エアコンの風が直接当たる場所は乾燥しやすいため避けます。',
          '室内は土が乾きにくいこともあります。水やりは土の表面が乾いたのを確かめてから与えます。',
        ],
      },
    ],
    listHeading: '室内に置きやすい盆栽（樹種の目安・販売店の表記より）',
    // 置き場所（place）は樹種が分かるときは樹種の性質、分からないときだけ販売店の表記。
    // 一覧の「室内に置きやすい」（/products?place=indoor）と同じ条件・同じ種類で選ぶ
    filter: p => p.place === 'indoor',
    productTypes: ['tree', 'kokedama', 'kit'],
    sort: byReviews,
    limit: 18,
    catalog: {
      all: '/products?place=indoor',
      chips: [
        { label: 'ガジュマル', href: '/products?place=indoor&species=gajumaru' },
        { label: '〜3,000円', href: '/products?place=indoor&max=3000' },
        { label: '苔玉', href: '/products?place=indoor&type=kokedama' },
      ],
    },
  },
  {
    slug: 'bonsai-under-3000',
    title: '3,000円以下で始める盆栽｜手頃なミニ盆栽・苔玉の選び方 - 盆栽コレクション',
    description: '3,000円以下で買える盆栽・苔玉をまとめました。ミニ盆栽・苔玉・素材など手頃な価格で選べるものの違い、送料や鉢・受け皿の有無、現品写真かどうかなど購入前に確認したいことと、苗・素材を除いた盆栽・苔玉の比較表を掲載しています。',
    h1: '3,000円以下で始める盆栽',
    eyebrow: '特集・予算から',
    shortTitle: '3,000円以下の盆栽',
    tagline: '手頃に始められるミニ盆栽・苔玉',
    thumbnail: '/images/selections/thumbs/bonsai-under-3000.jpg',
    lead: 'まずは手頃な価格で試してみたい、という方に向けて、3,000円以下で買える盆栽と苔玉を集めました。安さだけで選ばないためのポイントもあわせて紹介します。',
    sections: [
      {
        heading: 'この価格帯で選べるもの',
        paragraphs: [
          '3,000円以下では、手のひらサイズのミニ盆栽や苔玉、育てながら形を作っていく若い木（素材・苗）が中心になります。下の一覧には、苗・素材を除いた盆栽と苔玉を載せています。',
        ],
        points: [
          'ミニ盆栽：場所を取らず、はじめての一鉢に向く。小さな鉢は乾きやすいので水やりはこまめに',
          '苔玉：器にのせて飾る楽しみ方。軽くなったら水を張った容器に浸けて吸わせる。受け皿の水はためたままにしない',
          '素材・苗：自分で樹形を作っていく楽しみがある。完成した盆栽とは見た目が異なる',
        ],
      },
      {
        heading: '購入前に確認したいこと',
        paragraphs: [
          '価格が手頃でも、送料を含めると予算を超えることがあります。送料込かどうか、鉢や受け皿が付いているかを商品ページで確認してください。',
          '写真が「現品」か「見本（イメージ）」かも確認しておくと、届いたときの印象の違いを防げます。',
        ],
      },
    ],
    listHeading: '3,000円以下で買える盆栽・苔玉',
    filter: p => p.price > 0 && p.price <= 3000,
    sort: byReviews,
    limit: 24,
    catalog: {
      all: '/products?type=tree&max=3000&sort=reviews',
      chips: [
        { label: '送料込', href: '/products?type=tree&max=3000&flag=free_shipping' },
        { label: 'ミニ盆栽', href: '/products?type=tree&max=3000&species=mini' },
        { label: '苔玉', href: '/products?type=kokedama&max=3000' },
      ],
    },
  },
  {
    slug: 'autumn-leaves-bonsai',
    title: '紅葉を楽しむ盆栽の選び方｜もみじ・欅など紅葉する樹種と育て方 - 盆栽コレクション',
    description: '紅葉を楽しめる盆栽の選び方をまとめました。もみじ・楓・欅や冬に葉が赤くなる南天など色づく樹種と色の違い、日当たりや寒暖差、夏の西日対策などきれいに色づかせるための管理のポイントと、紅葉する盆栽・苔玉の比較表を掲載しています。',
    h1: '紅葉を楽しむ盆栽の選び方',
    eyebrow: '特集・秋',
    shortTitle: '紅葉を楽しむ盆栽',
    tagline: 'もみじ・欅など季節の移ろいを',
    thumbnail: '/images/selections/thumbs/autumn-leaves-bonsai.jpg',
    lead: '春の芽吹き、夏の青葉、秋の紅葉、冬の枝ぶりと、季節ごとに姿を変える雑木の盆栽。秋に紅葉を楽しめる樹種と、色づきをよくするための管理のポイントをまとめました。',
    sections: [
      {
        heading: '紅葉を楽しめる主な樹種',
        paragraphs: [
          '紅葉する盆栽は、落葉する「雑木類」に多く見られます。常緑の南天のように、冬に葉が色づく樹種もあります。',
        ],
        points: [
          'もみじ・楓：紅葉の代表。品種によって赤や黄色に色づく',
          '欅（けやき）：枝がほうきのように広がる樹形。秋には黄色〜赤褐色に色づく',
          '南天：冬に葉が赤く色づく常緑の低木。赤い実もあわせて楽しめる',
        ],
      },
      {
        heading: 'きれいに色づかせるには',
        paragraphs: [
          '日当たりのよい屋外で育て、昼と夜の寒暖差を感じられる環境に置くことが、色づきをよくするポイントとされています。',
          '一方で、真夏の強い西日は葉焼けの原因になります。夏は半日陰に移すなど、葉を傷めないように管理すると秋まで葉を楽しめます。',
        ],
      },
    ],
    listHeading: '紅葉・新緑を楽しめる盆栽（樹種の目安より）',
    filter: p => p.enjoy.includes('leaf_color'),
    sort: byReviews,
    limit: 18,
    catalog: {
      all: '/products?type=tree&enjoy=leaf_color',
      chips: [
        { label: 'もみじ', href: '/products/category/momiji' },
        { label: '欅', href: '/products/category/keyaki' },
        { label: 'ミニ', href: '/products?type=tree&enjoy=leaf_color&size=mini' },
      ],
    },
  },
  {
    slug: 'flowering-bonsai',
    title: '花を楽しむ盆栽の選び方｜梅・桜・さつきなど季節の花もの盆栽 - 盆栽コレクション',
    description: '花を楽しめる盆栽（花もの盆栽）の選び方をまとめました。冬の梅から初夏のさつきまで、梅・桜・さつき・長寿梅など樹種ごとの開花の目安、日当たりや花がら摘み・肥料など毎年花を咲かせるための管理のポイントと、花もの盆栽の比較表を掲載しています。',
    h1: '花を楽しむ盆栽の選び方',
    eyebrow: '特集・花もの',
    shortTitle: '花を楽しむ盆栽',
    tagline: '梅・桜・さつきなど季節の花',
    thumbnail: '/images/selections/thumbs/flowering-bonsai.jpg',
    lead: '小さな樹に咲く花は、花もの盆栽ならではの楽しみです。季節ごとに花を楽しめる樹種と、毎年花を咲かせるための管理のポイントをまとめました。',
    sections: [
      {
        heading: '季節ごとの花の目安',
        paragraphs: [
          '開花の時期は品種や地域、その年の気候によって変わります。購入前に商品ページで開花時期や発送時期を確認してください。',
        ],
        points: [
          '梅：冬の終わりから早春にかけて咲く',
          '桜：春に咲く。一才桜や旭山桜など小さな樹でも咲きやすい品種が選ばれる',
          'さつき：5〜6月ごろに咲く。品種がとても多い',
          '長寿梅：春のほか、秋にも花を咲かせることがある',
        ],
      },
      {
        heading: '毎年花を咲かせるには',
        paragraphs: [
          '花芽をつけるには日光が欠かせません。日当たりのよい屋外で育てるのが基本です。',
          '花が終わったら花がらを摘み、肥料を与えて翌年の花芽づくりに備えます。開花中は水切れに特に注意します。',
        ],
      },
    ],
    listHeading: '花を楽しめる盆栽（樹種の目安より）',
    filter: p => p.enjoy.includes('flower'),
    sort: byReviews,
    // 梅・桜・さつき・長寿梅などを交互に並べる
    interleaveBy: bySpecies,
    limit: 18,
    catalog: {
      all: '/products?type=tree&enjoy=flower',
      chips: [
        { label: '桜', href: '/products/category/sakura' },
        { label: '梅・長寿梅', href: '/products/category/ume' },
        { label: 'さつき', href: '/products/category/satsuki' },
      ],
    },
  },
  {
    slug: 'fruit-bonsai',
    title: '実ものの盆栽の選び方｜姫りんご・南天など実を楽しむ盆栽 - 盆栽コレクション',
    description: '実を楽しめる盆栽（実もの盆栽）の選び方をまとめました。姫りんご・南天・ピラカンサ・梅もどきなどの樹種と実の見ごろ、受粉に別の品種や雄木が必要な樹種、花から実までの水やりなどの管理のポイントと、実もの盆栽の比較表を掲載しています。',
    h1: '実ものの盆栽の選び方',
    eyebrow: '特集・実もの',
    shortTitle: '実ものの盆栽',
    tagline: '姫りんご・南天など秋冬の彩り',
    thumbnail: '/images/selections/thumbs/fruit-bonsai.jpg',
    lead: '秋から冬にかけて、小さな実がなる姿を楽しめるのが実もの盆栽です。主な樹種と、実をつけるためのポイントをまとめました。',
    sections: [
      {
        heading: '実を楽しめる主な樹種',
        paragraphs: [
          '実の色や形、見ごろの時期は樹種によって異なります。',
        ],
        points: [
          '姫りんご：春に花、秋に小さな実をつける実もの盆栽の定番',
          '南天：冬に赤い実をつける常緑の低木。縁起物として正月飾りにも使われる',
          'ピラカンサ・梅もどき：秋から冬に赤や橙色の実をたくさんつける',
        ],
      },
      {
        heading: '実をつけるためのポイント',
        paragraphs: [
          '樹種によっては、実をつけるためにほかの株の花粉が必要です。姫りんごは別の品種の花粉、梅もどきは雌木の近くに雄木が必要です。詳しくは各樹種の育て方ガイドで説明しています。',
          '花から実がなるまでの時期は水切れに注意し、日当たりのよい場所で育てます。',
        ],
      },
    ],
    listHeading: '実を楽しめる盆栽（樹種の目安より）',
    filter: p => p.enjoy.includes('fruit'),
    sort: byReviews,
    limit: 18,
    catalog: {
      all: '/products?type=tree&enjoy=fruit',
      chips: [
        { label: '姫りんご', href: '/products/category/himeringo' },
        { label: '南天', href: '/products/category/nanten' },
        { label: '実もの盆栽', href: '/products/category/mimono' },
      ],
    },
  },
  {
    slug: 'evergreen-bonsai',
    title: '松・真柏など一年中緑を楽しむ盆栽｜松柏類の選び方 - 盆栽コレクション',
    description: '五葉松・黒松・真柏など、一年中緑を楽しめる松柏類の盆栽の選び方をまとめました。葉の形や幹の見どころなど樹種ごとの特徴、置き場所と水やり、みどり摘み・芽切り・芽摘みなど季節の手入れと、松柏類の盆栽の比較表を掲載しています。',
    h1: '松・真柏など一年中緑を楽しむ盆栽',
    eyebrow: '特集・松柏類',
    shortTitle: '一年中緑の松柏類',
    tagline: '五葉松・黒松・真柏など',
    thumbnail: '/images/selections/thumbs/evergreen-bonsai.jpg',
    lead: '松や真柏などの松柏類は、冬でも緑を保つ常緑樹で、盆栽らしい力強い姿が見どころです。代表的な樹種の特徴と、管理のポイントをまとめました。',
    sections: [
      {
        heading: '代表的な樹種',
        paragraphs: [
          '同じ松柏類でも、葉の形や幹の見どころが異なります。',
        ],
        points: [
          '五葉松：5本ずつ束になった短い葉。樹形が整いやすく、贈り物にも選ばれる',
          '黒松：太い幹と硬い葉。日光を好み丈夫。初夏の芽切りで葉を短くそろえる',
          '真柏：幹の一部が白く枯れた「ジン」「シャリ」の造形が見どころ',
        ],
      },
      {
        heading: '管理のポイント',
        paragraphs: [
          '日当たりと風通しのよい屋外が基本です。土の表面が乾いたら、鉢底から流れ出るまでたっぷり水を与えます。五葉松はやや乾かし気味に管理します。',
          '松は春のみどり摘み（黒松は初夏の芽切りも）、真柏は春〜秋に指で芽摘みをして姿を整えます。',
        ],
      },
    ],
    listHeading: '一年中緑を楽しめる松柏類の盆栽',
    // 樹種が松柏類のもの（分類だけで選ぶと、桜と五葉松の寄せ植えなどが入り、真柏が入りにくいため）
    filter: p => p.speciesKey !== null && CONIFER_SPECIES.includes(p.speciesKey),
    sort: byReviews,
    // 五葉松・黒松・真柏などを交互に並べる
    interleaveBy: bySpecies,
    limit: 18,
    catalog: {
      all: '/products?type=tree&species=cat-shohaku',
      chips: [
        { label: '五葉松', href: '/products/category/goyomatsu' },
        { label: '黒松', href: '/products/category/kuromatsu' },
        { label: '真柏', href: '/products/category/shimpaku' },
      ],
    },
  },
  {
    slug: 'celebration-bonsai',
    title: '長寿・お祝いに贈る盆栽｜敬老の日・還暦・開店祝いの選び方 - 盆栽コレクション',
    description: '敬老の日や還暦などの長寿祝い、開店・新築祝いに贈る盆栽の選び方をまとめました。松・長寿梅・花もの・実ものなどお祝いに選ばれる樹種、のしやお届け日の指定など贈るときに確認したいことと、お祝い向けの盆栽の比較表を掲載しています。',
    h1: '長寿・お祝いに贈る盆栽',
    eyebrow: '特集・お祝い',
    shortTitle: '長寿・お祝いの盆栽',
    tagline: '敬老の日・還暦・開店祝いに',
    thumbnail: '/images/selections/thumbs/celebration-bonsai.jpg',
    lead: '長く育てられる盆栽は、長寿祝いや新しい門出を祝う贈り物として選ばれています。お祝いの場面に合わせた選び方と、贈るときに確認したいことをまとめました。',
    sections: [
      {
        heading: 'お祝いに選ばれる樹種',
        paragraphs: [
          '一年中緑を保つ松は、古くから長寿の象徴とされてきました。名前に「長寿」が入る長寿梅も、長寿祝いの贈り物に選ばれています。',
        ],
        points: [
          '松（五葉松・黒松）：常緑で格調があり、改まったお祝いに',
          '長寿梅：花を咲かせる時期が長く、名前も縁起がよい',
          '花もの・実もの：にぎやかな印象で、開店・新築祝いにも',
        ],
      },
      {
        heading: '贈るときに確認したいこと',
        paragraphs: [
          'のし・ラッピング・メッセージカードの対応や、お届け日の指定ができるかは販売店によって異なります。商品ページで確認しておきます。',
          '受け取る方が育てやすいよう、置き場所と水やりの簡単なメモを添えると親切です。',
        ],
      },
    ],
    listHeading: '長寿・お祝いの贈り物に選ばれている盆栽',
    filter: p => p.celebration || /長寿梅/.test(p.originalName) || (p.gift && p.category === '松柏類'),
    sort: byReviews,
    limit: 18,
    catalog: {
      all: '/products?type=tree&use=celebration',
      chips: [
        { label: '長寿祝い', href: '/selection/choju-bonsai' },
        { label: '開店・開業祝い', href: '/selection/kaiten-bonsai' },
        { label: 'ラッピング・のし対応', href: '/products?type=tree&flag=wrapping' },
        { label: '長寿梅', href: '/products?type=tree&q=長寿梅' },
        { label: '松', href: '/products?type=tree&use=gift&species=cat-shohaku' },
      ],
    },
  },
  {
    slug: 'starter-tools',
    title: 'はじめての盆栽鉢・土・道具の選び方｜最初にそろえたいもの - 盆栽コレクション',
    description: '盆栽を始めるときにそろえたい鉢・土・道具の選び方をまとめました。剪定ばさみ・ハス口の細かいジョウロなど最初に必要なもの、水抜き穴や色鉢・泥物の違いなど鉢と用土を選ぶときのポイントと、掲載中の鉢・土・道具の比較表を掲載しています。',
    h1: 'はじめての鉢・土・道具の選び方',
    eyebrow: '特集・道具',
    shortTitle: 'はじめての鉢・土・道具',
    tagline: '最初にそろえたいものを比較',
    thumbnail: '/images/selections/thumbs/starter-tools.jpg',
    lead: '盆栽を始めるときに必要な道具は、多くはありません。最初にそろえたいものと、鉢・土・道具を選ぶときのポイントをまとめました。下の一覧は、このサイトに掲載中の鉢・土・道具です。',
    sections: [
      {
        heading: '最初にそろえたいもの',
        paragraphs: [
          'まずは次のものがあれば、日々の手入れを始められます。',
        ],
        points: [
          '剪定ばさみ：伸びた枝や葉を整える。最初の1本に',
          '水やりの道具：ハス口の細かいジョウロが、土を流さずに水やりしやすい（園芸用のもので十分です）',
          '盆栽鉢と用土：植え替えのときに。樹の大きさに合わせて選ぶ',
        ],
      },
      {
        heading: '鉢と土の選び方',
        paragraphs: [
          '鉢は、底に水抜き穴があるものを選びます。釉薬（ゆうやく）をかけた色鉢は花もの・実ものに、素焼きに近い泥物は松柏類に合わせることが多いです。',
          '土は水はけと水もちのバランスが大切です。赤玉土を中心に、樹種に合わせて配合した盆栽用の用土も販売されています。',
        ],
      },
    ],
    listHeading: '掲載中の盆栽鉢・用土・道具',
    includeParts: true,
    // 取り込み時の種類が「肥料」などになっている盆栽（樹）の商品は除く
    filter: p => !isTreeProduct(p),
    sort: byReviews,
    // 鉢・土・道具（はさみ・針金・肥料など）を交互に並べ、掲載がある種類はすべて表に出す
    interleaveBy: p => p.productType,
    limit: 24,
    catalog: {
      all: '/products?type=parts',
      chips: [
        { label: '盆栽鉢', href: '/products/category/hachi' },
        { label: '用土', href: '/products/category/tsuchi' },
        { label: '道具', href: '/products/category/dougu' },
      ],
    },
  },
{
    slug: 'winter-bonsai',
    title: '冬に楽しむ盆栽の選び方｜寒椿・南天・梅など冬が見頃の樹種と冬越しの管理 - 盆栽コレクション',
    description: '冬に見頃を迎える盆栽の選び方をまとめました。冬に花を咲かせる寒椿、赤い実と紅葉の南天、つぼみがふくらむ梅、冬も緑の松柏類など冬が見どころの樹種と、凍結・寒風・水切れを防ぐ冬越しの管理、冬に見頃の盆栽・苔玉の比較表を掲載しています。',
    h1: '冬に楽しむ盆栽の選び方',
    eyebrow: '特集・冬',
    shortTitle: '冬に楽しむ盆栽',
    tagline: '寒椿・南天・梅など冬が見頃の樹',
    thumbnail: '/images/selections/thumbs/winter-bonsai.jpg',
    lead: '花の少ない冬にも、盆栽には見どころがあります。冬に咲く花、赤い実や色づいた葉、葉を落とした枝ぶり、変わらない松の緑。冬が見頃の樹種と、寒い時期の管理をまとめました。',
    sections: [
      {
        heading: '冬に見頃を迎える樹種',
        paragraphs: [
          '冬の盆栽は、花・実・葉の色・枝ぶりのどれを楽しむかで選ぶ樹種が変わります。',
        ],
        points: [
          '寒椿：11月下旬から2月ごろに紅色の花を咲かせる常緑の樹。花の少ない時期に咲く',
          '南天：11月ごろから赤い実が色づき、寒さに当たると葉も赤くなる。縁起のよい樹として正月にも飾られる',
          '梅：寒さの中でつぼみがふくらみ、1〜3月に花が咲く。寒さに当てることで花芽が育つ',
          '松柏類（黒松・五葉松・真柏など）：冬も葉が緑のまま。正月の飾りにも向く',
          '落葉樹（もみじ・欅など）：葉を落としたあとの細かな枝ぶりを楽しむ。「寒樹」と呼ばれる冬の見方',
        ],
      },
      {
        heading: '冬越しの管理',
        paragraphs: [
          '冬に傷む原因は、寒さそのものより、小さな鉢の土が凍ること、乾いた北風、水やりの忘れ、暖かい室内への取り込みすぎがほとんどです。',
          '寒さに強い松柏類は屋外の棚のままで構いません。小さな鉢や花芽のついた花ものは、軒下などで霜と寒風を避けます。水やりは土が乾いたら、晴れた日の午前中に与えます。',
        ],
        aside: {
          eyebrow: '室内に飾るとき',
          title: '飾るのは数日、普段は屋外へ',
          text: '屋外で育てる樹を暖かい室内に長く置くと、休眠が浅くなって弱ることがあります。来客や正月に飾るときは2〜3日にとどめ、また屋外に戻します。',
        },
      },
    ],
    listHeading: '冬に見頃の盆栽・苔玉（樹種の目安より）',
    // 樹種の見頃に12〜2月が入るもの。寒椿・南天・千両は冬の花と実で選ぶ
    filter: p => ['tsubaki', 'nanten', 'senryo'].includes(p.speciesKey ?? '') || peakMonths(p).some(m => m === 12 || m === 1 || m === 2),
    productTypes: ['tree', 'kokedama'],
    sort: byReviews,
    interleaveBy: bySpecies,
    limit: 24,
    catalog: {
      all: '/products?type=tree&season=winter',
      chips: [
        { label: '南天', href: '/products/category/nanten' },
        { label: '梅', href: '/products/category/ume' },
        { label: '松柏類', href: '/products?type=tree&species=cat-shohaku' },
      ],
    },
  },
  {
    slug: 'christmas-bonsai',
    title: 'クリスマスに飾る盆栽の選び方｜赤い実の南天・ツリーのような真柏・苔玉 - 盆栽コレクション',
    description: 'クリスマスに飾る・贈る盆栽の選び方をまとめました。赤い実の南天や実もの、ツリーのような形の真柏・杜松、器ごと飾れる苔玉など冬に映える樹種と、室内に飾るときの日数の目安、贈るときに確かめたいことと、掲載中の盆栽・苔玉の比較表を掲載しています。',
    h1: 'クリスマスに飾る盆栽の選び方',
    eyebrow: '特集・クリスマス',
    shortTitle: 'クリスマスに飾る盆栽',
    tagline: '赤い実と緑で冬を飾る',
    thumbnail: '/images/selections/thumbs/christmas-bonsai.jpg',
    lead: '赤い実と常緑の葉は、クリスマスの飾りにもよく合います。小さなツリーの代わりに飾る盆栽や、贈り物にしやすい苔玉など、12月に映える一鉢の選び方をまとめました。',
    sections: [
      {
        heading: 'クリスマスに映える樹種',
        paragraphs: [
          '赤い実と緑の組み合わせ、またはツリーのように先のとがった形の樹が、クリスマスの飾りに向いています。',
        ],
        points: [
          '南天：11月ごろから赤い実が房になって色づく。縁起のよい樹なので、そのまま正月の飾りにもなる',
          '姫りんご・ウメモドキなどの実もの：小さな赤い実が冬まで残る。鳥に食べられないよう軒下に置く',
          '真柏・杜松：細かな葉が重なり、先のとがった形がツリーのように見える。冬も緑のまま',
          '苔玉：器ごと飾れて、小さなオーナメントを添えやすい。受け皿の水はためたままにしない',
        ],
      },
      {
        heading: '室内に飾るときの目安',
        paragraphs: [
          '紹介している樹の多くは、本来は屋外で育てる植物です。室内に飾るのは2〜3日にとどめ、普段は屋外の明るい場所で管理します。暖房の風が直接当たる場所は乾きやすいので避けます。',
        ],
        aside: {
          eyebrow: '贈るとき',
          title: '届く日と置き場所を確かめる',
          text: '12月は配送が混み合います。届けたい日に間に合うか、ラッピングやメッセージカードに対応しているか、贈る相手がベランダなど屋外に置けるかを確かめておくと安心です。',
        },
      },
    ],
    listHeading: 'クリスマスに飾りやすい盆栽・苔玉',
    // 商品名にクリスマスとあるもの、赤い実の南天・千両・実もの、ツリーのような形の真柏・杜松・ヒノキ
    filter: p =>
      /クリスマス/.test(p.originalName) ||
      ['nanten', 'senryo', 'shimpaku', 'toshou', 'hinoki'].includes(p.speciesKey ?? '') ||
      (['himeringo', 'mimono'].includes(p.speciesKey ?? '') && /赤|実/.test(p.originalName)),
    productTypes: ['tree', 'kokedama'],
    sort: byReviews,
    interleaveBy: bySpecies,
    limit: 24,
    catalog: {
      all: '/products?type=tree&species=nanten',
      chips: [
        { label: '南天', href: '/products/category/nanten' },
        { label: '真柏', href: '/products/category/shimpaku' },
        { label: '苔玉', href: '/products?type=kokedama' },
      ],
    },
  },
  {
    slug: 'oseibo-bonsai',
    title: 'お歳暮に盆栽を贈る｜冬も緑の松・赤い実の南天・苔玉から、届く日と予算で選ぶ - 盆栽コレクション',
    description: 'お歳暮や年末のご挨拶に盆栽を贈るときの選び方をまとめました。冬も緑の松柏類、赤い実の南天、置き場所を選びにくい苔玉など年末に向く樹種、3,000円〜15,000円の予算の目安、のし・ラッピングと届く日の確かめ方、相手の住まいに合わせた選び方と、掲載中の盆栽の比較表を掲載しています。',
    h1: 'お歳暮に贈る盆栽の選び方',
    eyebrow: '特集・お歳暮',
    shortTitle: 'お歳暮に贈る盆栽',
    tagline: '年末のご挨拶に、長く残る一鉢',
    thumbnail: '/images/selections/thumbs/oseibo-bonsai.jpg',
    lead: '食べ物や飲み物が多いお歳暮の中で、盆栽は年が明けても手元に残る贈り物です。冬も緑の樹や赤い実の樹は、そのまま正月の飾りにもなります。年末に贈りやすい樹種と予算、のしや届く日の確かめ方をまとめました。',
    sections: [
      {
        heading: '年末の贈り物に向く樹種',
        paragraphs: [
          '12月に届いてすぐに見どころがあり、そのまま正月まで飾れる樹が向いています。',
        ],
        points: [
          '松（五葉松・黒松）：冬も緑を保つ常緑樹。正月飾りの中心になり、目上の方への贈り物にも選ばれる',
          '南天：冬に赤い実が房になる。「難を転ずる」に通じる縁起物として知られる',
          '真柏：細かな葉が重なる常緑樹。丈夫で、はじめて育てる方にも贈りやすい',
          '苔玉：鉢を使わず、器ごと棚や玄関に飾れる。置き場所の広さを選びにくい',
        ],
      },
      {
        heading: '予算の目安',
        paragraphs: [
          'お歳暮は、日ごろお世話になっている方への年末のご挨拶です。一般に3,000円〜5,000円ほどが多く、特にお世話になった方には10,000円前後を選ぶこともあります。',
          '盆栽は同じ樹種でも、樹の大きさや樹齢、鉢で価格が変わります。予算が決まっているときは、先に価格で絞ってから樹種を選ぶと迷いにくくなります。',
        ],
        aside: {
          eyebrow: '贈るとき',
          title: 'のしと届く日を確かめる',
          text: 'のし（表書きは「御歳暮」）やラッピング、メッセージカードに対応しているかは、ショップの商品ページで確かめます。お歳暮は12月20日ごろまでに届けるのが一般的で、年末は配送が混み合うため、早めの注文が安心です。時期を過ぎたときは、表書きを「御年賀」（松の内まで）や「寒中御見舞」にする方法もあります。',
        },
      },
      {
        heading: '相手の住まいに合わせる',
        paragraphs: [
          '松や南天など多くの盆栽は、本来は屋外で育てる植物です。庭やベランダがある方には松柏類や南天を、マンション住まいで屋外に置き場所が少ない方には、小さな苔玉やミニ盆栽を選ぶと負担になりにくくなります。',
          '盆栽を育てたことがない方に贈るときは、育て方の説明書が付く商品を選ぶと安心です。',
        ],
      },
    ],
    listHeading: 'お歳暮に贈りやすい盆栽・苔玉',
    // ギフト向け・ラッピング対応・商品名にお歳暮とある、3,000円〜20,000円の樹と苔玉
    filter: p =>
      (p.gift || p.wrapping || /歳暮|冬ギフト|年末/.test(p.originalName)) &&
      p.price >= 3000 && p.price <= 20000 &&
      (p.productType === 'kokedama' || isTreeProduct(p)),
    productTypes: ['tree', 'kokedama'],
    sort: byReviews,
    interleaveBy: bySpecies,
    limit: 24,
    catalog: {
      all: '/products?use=gift&min=3000&max=20000',
      chips: [
        { label: '5,000円まで', href: '/products?use=gift&min=3000&max=5000' },
        { label: '松柏類', href: '/products?use=gift&species=cat-shohaku' },
        { label: '南天', href: '/products?use=gift&species=nanten' },
      ],
    },
  },
  {
    slug: 'mothers-day-bonsai',
    title: '母の日の盆栽ギフト｜5月に楽しめるさつき・長寿梅など、通販で選べる花もの盆栽を比較 - 盆栽コレクション',
    description: '母の日（5月の第2日曜）に盆栽を贈るときの選び方をまとめました。さつき・藤・長寿梅・姫りんごなど母の日のころに楽しめる花ものの花の時期、つぼみで届くか花の終わりかの違い、大きさと置き場所の選び方、ラッピングと届く日の確かめ方と、掲載中の盆栽の比較表を掲載しています。',
    h1: '母の日に贈る盆栽を比べて選ぶ',
    eyebrow: '特集・母の日',
    shortTitle: '母の日に贈る盆栽',
    tagline: '5月に花を楽しめる一鉢',
    thumbnail: '/images/selections/thumbs/mothers-day-bonsai.jpg',
    lead: '母の日は5月の第2日曜日です。カーネーションのように飾って終わる花ではなく、毎年花を咲かせて長く楽しめるのが盆栽の贈り物です。母の日のころに楽しめる樹種と、届く時期・大きさ・置き場所の選び方をまとめました。',
    sections: [
      {
        heading: '母の日のころに楽しめる花もの',
        paragraphs: [
          '花の時期は品種や地域、その年の気候で前後します。届いたときに咲いているのか、つぼみなのかは、商品ページの説明や発送時期で確かめてください。',
        ],
        points: [
          'さつき：5月下旬〜6月に咲く。母の日のころはつぼみが多く、届いてから咲くのを楽しめる',
          '藤：4月中旬〜5月上旬に咲く。母の日には花の終わりごろで、年によっては終わっている',
          '長寿梅：早春〜春が中心。丈夫で、比較的手がかからない',
          '姫りんご：4月ごろに咲く。母の日のころは花が終わり、小さな実がつき始める',
        ],
      },
      {
        heading: '大きさと置き場所で選ぶ',
        paragraphs: [
          'はじめて盆栽を育てる方には、片手で持ち上げられる程度の大きさが扱いやすく、置き場所にも困りません。手のひらに乗るような小さな鉢は、夏に1日2回以上の水やりが必要になることがあります。',
          'さつきや藤などの花ものは、屋外の日当たりのよい場所で育てる樹です。部屋に飾るのは2〜3日までにして、屋外で育てる樹であることを添えて贈ると安心です。',
        ],
        aside: {
          eyebrow: '贈るとき',
          title: 'ラッピングと届く日を確かめる',
          text: 'ラッピングやメッセージカード、母の日の日付指定に対応しているかは、ショップの商品ページで確かめます。母の日の前は配送が混み合うため、早めの注文が安心です。',
        },
      },
      {
        heading: '花が終わったあと',
        paragraphs: [
          'さつきは花後にしぼんだ花を摘み、伸びた枝を整えます。翌年の花芽は夏につくられるので、秋以降は強く切らないようにします。藤は夏の水切れに特に注意します。',
          '育て方の説明書が付く商品を選ぶと、受け取った方も迷わずに世話を始められます。',
        ],
      },
    ],
    listHeading: '母の日に贈りやすい花もの盆栽',
    // 花ものの樹（樹種の目安より）で、ギフト向け・ラッピング対応・母の日とある、2,000円〜20,000円の樹と苔玉
    // 商品名の「母の日」だけでは選ばない（松や真柏などにも検索用に付いていることが多いため）
    filter: p =>
      p.enjoy.includes('flower') &&
      (p.gift || p.wrapping || /母の日|ギフト|プレゼント/.test(p.originalName)) &&
      p.price >= 2000 && p.price <= 20000 &&
      (p.productType === 'kokedama' || isTreeProduct(p)),
    productTypes: ['tree', 'kokedama'],
    sort: byReviews,
    interleaveBy: bySpecies,
    limit: 24,
    catalog: {
      all: '/products?type=tree&enjoy=flower&use=gift',
      chips: [
        { label: 'さつき', href: '/products/category/satsuki' },
        { label: '長寿梅・梅', href: '/products/category/ume' },
        { label: '姫りんご', href: '/products/category/himeringo' },
      ],
    },
  },
  {
    slug: 'bonsai-kit',
    title: '盆栽キット・栽培セットのおすすめ｜種から・苗から育てるセットを価格とレビューで比較 - 盆栽コレクション',
    description: '盆栽キット・栽培セットの選び方をまとめました。種から育てるキットと苗から仕立てるキットの違い、黒松・もみじ・桜など樹の種類ごとの特徴、セットに入っている物と別に用意したい物、始めるのに向く春の時期と、掲載中のキットの比較表を掲載しています。',
    h1: '盆栽キット・栽培セットを比べて選ぶ',
    eyebrow: '特集・盆栽キット',
    shortTitle: '盆栽キット',
    tagline: '種や苗から、自分で育てる',
    thumbnail: '/images/selections/thumbs/bonsai-kit.jpg',
    lead: '盆栽キットは、鉢・土・種や苗などがひとまとめになったセットです。完成した盆栽を買うのとは違い、芽が出て育っていく過程や、形を作っていく過程を楽しめます。種から育てるか苗から仕立てるかの違いと、始めるのに向く時期をまとめました。',
    sections: [
      {
        heading: '種から育てるか、苗から仕立てるか',
        paragraphs: [
          '種から育てるキットは比較的手ごろで、芽が出て育っていく過程を楽しめますが、盆栽らしい姿になるまでには数年かかります。苗から仕立てるキットは苗の分だけ高めになりますが、届いたときから樹の形があり、剪定や針金で形を作る練習を始められます。',
        ],
        points: [
          '黒松：種から育てるキットの定番。比較的芽が出やすく、一年中緑の葉を楽しめる',
          'もみじ：秋の紅葉が楽しめる。種は寒さに当てる準備が必要なことが多い',
          '桜：花を楽しめるが、花が咲くまでには年数がかかる',
          '真柏・五葉松など：苗から仕立てるキットに多い。針金で形を作る練習に向く',
        ],
      },
      {
        heading: '始めるのに向く時期',
        paragraphs: [
          '種まきは春が中心です。春にまくと、夏までに苗を育て、秋に丈夫にしてから冬越しさせる流れになります。キットによってまき時が違うので、説明書の時期に合わせて注文すると、届いてすぐに始められます。',
          '発芽までの早さは種類によって大きく違い、数週間で出るものも、数か月かかるものもあります。芽が出ないと感じても、説明書の期間までは土を乾かさずに待ちます。',
        ],
        aside: {
          eyebrow: '選ぶとき',
          title: '入っている物を確かめる',
          text: '鉢・土・種（または苗）・説明書が基本です。受け皿やじょうろ、はさみは入っていないことが多いので、商品ページで中身を確かめ、足りない物は別に用意します。',
        },
      },
    ],
    listHeading: '掲載中の盆栽キット・栽培セット',
    filter: p => p.productType === 'kit',
    productTypes: ['kit'],
    allowSeedlings: true,
    sort: byReviews,
    interleaveBy: bySpecies,
    limit: 24,
    catalog: {
      all: '/products?type=kit',
      chips: [
        { label: '盆栽の始め方', href: '/hajimete' },
        { label: '最初にそろえる道具', href: '/selection/starter-tools' },
      ],
    },
  },
  {
    slug: 'sakura-bonsai',
    title: '桜の盆栽を通販で選ぶ｜旭山桜・一才桜・富士桜の違いと、この春に咲かせる買い方 - 盆栽コレクション',
    description: '桜の盆栽を通販で選ぶときのポイントをまとめました。旭山桜・一才桜・富士桜（豆桜）の仲間・枝垂れ桜・八重桜の違い、この春に花を見たいときに買う時期と花芽の見分け方、届いてからの置き場所と部屋に飾れる日数、掲載中の桜の盆栽の比較表を掲載しています。',
    h1: '桜の盆栽を比べて選ぶ',
    eyebrow: '特集・桜',
    shortTitle: '桜の盆栽',
    tagline: '小さな鉢で、春の花見を',
    thumbnail: '/images/selections/thumbs/sakura-bonsai.jpg',
    lead: '桜の盆栽は、手のひらほどの鉢でも毎年花を咲かせ、家で花見を楽しめます。盆栽で出回る桜の種類の違いと、この春に花を見たいときの買い方、届いてからの置き方をまとめました。',
    sections: [
      {
        heading: '盆栽で出回る桜の種類',
        paragraphs: [
          '「一才桜」は、若い木でも花をつけやすい桜をまとめて呼ぶ流通名で、旭山桜や富士桜の仲間がこの名前で売られていることがあります。商品名が一才桜のときは、説明に品種名があるかも見てみてください。',
        ],
        points: [
          '旭山桜：淡い紅色の八重咲き。樹が小さいうちから花がつきやすく、小さな鉢に向く。はじめての桜に選ばれやすい',
          '富士桜（豆桜）の仲間：一重の小さな花がうつむき加減に咲く。枝が細かく、小品盆栽に仕立てやすい',
          '枝垂れ桜：枝が垂れ下がる。枝の流れを作るのに年数と慣れがいる',
          '八重桜（関山など）：花が大きく豪華。樹勢が強く、小さな鉢では持て余しやすい',
        ],
      },
      {
        heading: 'この春に花を見たいときの買い方',
        paragraphs: [
          '桜の翌年の花芽は夏（7〜8月ごろ）に作られ、秋から冬にかけてふくらみます。この春に花を見たいときは、花芽がついた秋〜早春に買うのが確実です。商品の写真では、枝先に丸くふっくらした芽（花芽）がたくさん付いているかを見ます。細くとがった芽は葉芽です。',
          '関東の平地での花の時期は3月下旬〜4月上旬ごろが目安で、つぼみがふくらんでから散るまでは1〜2週間ほどです。開花の時期は品種や地域、その年の気候で前後します。つぼみの状態で届くのか、花の時期を過ぎて届くのかは、商品ページの発送時期で確かめてください。',
        ],
        aside: {
          eyebrow: '届いてから',
          title: '部屋に飾るのは2〜3日まで',
          text: '桜は屋外で育てる樹で、冬の寒さに当たることで花芽が育ちます。届いたら日当たりのよい屋外に置き、花が咲いたら2〜3日だけ部屋に飾って、また外に戻します。開花中は雨と強風を避けると花が長もちします。',
        },
      },
      {
        heading: '花が終わったら',
        paragraphs: [
          '剪定は花が終わってすぐ（4月中旬〜5月上旬）に行います。夏以降に枝を短く切ると、作られた花芽ごと落としてしまいます。夏（7〜8月）の水切れは翌年の花に響くので、朝と夕方に鉢の乾き具合を確かめます。',
        ],
      },
    ],
    listHeading: '掲載中の桜の盆栽',
    filter: p => p.speciesKey === 'sakura' && isTreeProduct(p),
    productTypes: ['tree'],
    sort: byReviews,
    limit: 24,
    catalog: {
      all: '/products/category/sakura',
      chips: [
        { label: '3,000円まで', href: '/products/category/sakura/under-3000' },
        { label: '3,000〜5,000円', href: '/products/category/sakura/3000-5000' },
        { label: '贈り物の桜', href: '/products/category/sakura/gift' },
      ],
    },
  },
  {
    slug: 'premium-bonsai',
    title: '1万円からの本格盆栽の選び方｜樹齢・樹形・鉢で選ぶ、贈り物にもなる一鉢 - 盆栽コレクション',
    description: '1万円以上の本格的な盆栽の選び方をまとめました。樹齢や幹の太さ、樹形、鉢の産地など価格に表れる違い、現品かどうかやサイズ・送料など購入前に確かめたいこと、贈り物にするときの注意と、掲載中の1万円以上の盆栽の比較表を掲載しています。',
    h1: '1万円からの本格盆栽の選び方',
    eyebrow: '特集・本格',
    shortTitle: '1万円からの本格盆栽',
    tagline: '樹齢と樹形で選ぶ一鉢',
    thumbnail: '/images/selections/thumbs/premium-bonsai.jpg',
    lead: '贈り物や、長く付き合う一鉢を選ぶなら、樹齢を重ねて樹形の整った盆栽も選択肢になります。1万円以上の盆栽で、価格の違いがどこに表れるのか、購入前に何を確かめるとよいかをまとめました。',
    sections: [
      {
        heading: '価格に表れる違い',
        paragraphs: [
          '同じ樹種でも、価格は主に樹の育った年月と、手入れで作られた形で変わります。',
        ],
        points: [
          '樹齢と幹：年月をかけて育った樹は幹が太く、根元の張りや幹の肌に味わいが出る',
          '樹形：枝の配りや幹の流れが整っているほど、手入れにかかった年月が長い',
          '鉢：常滑焼・信楽焼など産地のある鉢や、樹に合わせて選ばれた鉢が使われていることが多い',
          '現品：写真の樹がそのまま届く「現品」の商品が多い。届く姿を確かめてから選べる',
        ],
      },
      {
        heading: '購入前に確かめたいこと',
        paragraphs: [
          '写真が現品か見本か、樹高と鉢を含めたサイズ、送料や配送の方法を商品ページで確かめます。大きな鉢は重くなるため、置き場所まで運べるかも考えておきます。',
          '樹形の整った盆栽は、形を保つための手入れ（芽摘みや剪定）が欠かせません。樹種ごとの育て方の記事もあわせてご覧ください。',
        ],
        aside: {
          eyebrow: '贈るとき',
          title: '育て方の説明が付くものを',
          text: '贈る相手が盆栽を育てたことがない場合は、育て方の説明書が付く商品や、相談に応じる販売店のものを選ぶと安心です。',
        },
      },
    ],
    listHeading: '1万円以上の盆栽',
    filter: p => p.price >= 10000 && isTreeProduct(p),
    productTypes: ['tree'],
    sort: byReviews,
    interleaveBy: bySpecies,
    limit: 24,
    catalog: {
      all: '/products?type=tree&min=10000',
      chips: [
        { label: '五葉松', href: '/products?type=tree&min=10000&species=goyomatsu' },
        { label: '黒松', href: '/products?type=tree&min=10000&species=kuromatsu' },
        { label: '真柏', href: '/products?type=tree&min=10000&species=shimpaku' },
      ],
    },
  },
  {
    slug: 'ume-bonsai',
    title: '梅の盆栽を通販で選ぶ｜咲く時期・花芽の見分け方と、届いてからの置き方 - 盆栽コレクション',
    description: '梅の盆栽を通販で選ぶときのポイントをまとめました。花の咲く時期の目安、つぼみが付いた樹の見分け方と買う時期、届いてから部屋に飾れる日数と置き場所、花が終わったあとの剪定、長寿梅との違い、掲載中の梅の盆栽の比較表を掲載しています。',
    h1: '梅の盆栽を比べて選ぶ',
    eyebrow: '特集・梅',
    shortTitle: '梅の盆栽',
    tagline: '冬の終わりに、春を告げる花',
    thumbnail: '/images/selections/thumbs/ume-bonsai.jpg',
    lead: '梅は、ほかの花より早く、寒さの残るころに咲く花もの盆栽の定番です。お正月やお祝いの飾りにも選ばれます。つぼみの付いた樹の選び方と、届いてからの置き方をまとめました。',
    sections: [
      {
        heading: '梅の花の時期と、買う時期',
        paragraphs: [
          '梅の花の時期は、品種や地域で違いますが、早いものは1月ごろから、多くは2〜3月に咲きます。翌年の花芽は夏に作られ、冬にかけてふくらみます。この冬〜春に花を見たいときは、つぼみが付いた秋〜早春に買うのが確実です。',
          '商品の写真では、枝に丸くふくらんだ芽（花芽）がたくさん付いているかを見ます。つぼみの状態で届くのか、花が終わってから届くのかは、商品ページの発送時期で確かめてください。',
        ],
      },
      {
        heading: '届いてからの置き方',
        paragraphs: [
          '梅は屋外で育てる樹で、冬の寒さに当たることで花が咲く準備が進みます。ふだんは日当たりのよい屋外に置き、花が咲いたら数日だけ部屋に飾って、また外に戻します。暖かい部屋に長く置くと、花が早く終わり、樹も弱ります。',
        ],
        aside: {
          eyebrow: '花が終わったら',
          title: '剪定は花のすぐあとに',
          text: '花が終わったら、伸びた枝を2〜3芽残して切ります。夏以降に枝を短く切ると、翌年の花芽を落としてしまいます。',
        },
      },
      {
        heading: '梅と長寿梅の違い',
        paragraphs: [
          '長寿梅は名前に「梅」と付きますが、ボケの仲間の別の植物です。春のほか秋にも花を咲かせることがあり、花の時期が長いのが特徴です。冬の終わりに咲く梅らしい花と香りを楽しみたいときは梅を、長く花を見たいときは長寿梅を選びます。',
        ],
      },
    ],
    listHeading: '掲載中の梅の盆栽',
    filter: p => p.speciesKey === 'ume' && isTreeProduct(p) && !/長寿梅/.test(p.originalName),
    productTypes: ['tree'],
    sort: byReviews,
    limit: 24,
    catalog: {
      all: '/products/category/ume',
      chips: [
        { label: '3,000〜5,000円', href: '/products/category/ume/3000-5000' },
        { label: '5,000〜10,000円', href: '/products/category/ume/5000-10000' },
        { label: '花もの盆栽', href: '/selection/flowering-bonsai' },
        { label: '桜の盆栽', href: '/selection/sakura-bonsai' },
      ],
    },
  },
  {
    slug: 'housewarming-bonsai',
    title: '引っ越し祝い・新築祝いに贈る盆栽｜選び方と、贈るときに確かめたいこと - 盆栽コレクション',
    description: '引っ越し祝い・新築祝いに贈る盆栽の選び方をまとめました。新しい住まいに合う大きさと置き場所の考え方、室内に飾りやすい種類と屋外で育てる種類の違い、予算の目安、ラッピングやお届け日の確かめ方と、贈り物向けの盆栽の比較表を掲載しています。',
    h1: '引っ越し祝い・新築祝いに贈る盆栽',
    eyebrow: '特集・お祝い',
    shortTitle: '引っ越し・新築祝いの盆栽',
    tagline: '新しい住まいに、小さな緑を',
    thumbnail: '/images/selections/thumbs/housewarming-bonsai.jpg',
    lead: '盆栽は、場所を取らずに長く育てられるので、新しい住まいへの贈り物にも選ばれています。住まいに合う大きさと種類の選び方、贈るときに確かめたいことをまとめました。',
    sections: [
      {
        heading: '住まいに合わせて選ぶ',
        paragraphs: [
          '引っ越したばかりの家は、まだ家具の配置が決まっていないことが多いものです。棚や窓辺に置ける、手のひら〜20cmほどの小さな盆栽が置き場所に困りにくく選びやすい大きさです。',
        ],
        points: [
          'マンション・室内に飾りたい：ガジュマルなど室内に向く種類や、苔玉',
          '庭やベランダがある：松・もみじ・花ものなど、屋外で季節の変化を楽しめる種類',
          '盆栽がはじめての方へ：育てやすさの表記があるものや、育て方の説明書が付いたもの',
        ],
      },
      {
        heading: '予算の目安と、贈るときに確かめたいこと',
        paragraphs: [
          '友人や同僚へは3,000〜5,000円、身内や改まったお祝いには5,000〜10,000円ほどがよく選ばれる価格帯です。',
          'ラッピング・のし・メッセージカードの対応や、お届け日の指定ができるかは販売店によって違います。新居に届けるときは、受け取れる日を先に確かめておくと安心です。',
        ],
      },
    ],
    listHeading: '引っ越し・新築祝いの贈り物に選ばれている盆栽',
    filter: p => (p.gift || p.wrapping || p.celebration) && (isTreeProduct(p) || /苔玉/.test(p.originalName)) && p.price >= 2500 && p.price <= 15000,
    sort: byReviews,
    interleaveBy: bySpecies,
    limit: 24,
    catalog: {
      all: '/products?type=bonsai&use=gift',
      chips: [
        { label: '室内に置ける盆栽', href: '/selection/indoor-bonsai' },
        { label: '贈り物の盆栽', href: '/selection/bonsai-gift' },
        { label: '苔玉', href: '/products/category/kokedama' },
      ],
    },
  },
  {
    slug: 'choju-bonsai',
    title: '長寿祝いに贈る盆栽｜還暦・古希・喜寿・米寿の選び方と予算の目安 - 盆栽コレクション',
    description: '還暦・古希・喜寿・傘寿・米寿など長寿祝いに贈る盆栽の選び方をまとめました。長寿梅や松など縁起のよい樹種、お祝いの年齢と色、予算の目安、のし・お届け日の確かめ方と、長寿祝い向けの盆栽の比較表を掲載しています。',
    h1: '長寿祝いに贈る盆栽',
    eyebrow: '特集・お祝い',
    shortTitle: '長寿祝いの盆栽',
    tagline: '還暦・古希・喜寿・米寿のお祝いに',
    thumbnail: '/images/selections/thumbs/choju-bonsai.jpg',
    lead: '何年も手をかけて育てる盆栽は、「これからも元気で長く」という願いを込めやすい贈り物です。長寿祝いに選ばれている樹種と、お祝いの年齢・色、贈るときに確かめたいことをまとめました。',
    sections: [
      {
        heading: '長寿祝いに選ばれている樹種',
        paragraphs: [
          '名前に「長寿」が入る長寿梅（ボケの仲間）や、一年中緑を保つ松は、長寿祝いの定番として選ばれています。春に花が咲く桜・梅や、実がなる姫りんごなども、季節の楽しみがある贈り物として人気です。',
        ],
        points: [
          '長寿梅：名前が縁起よく、小さな花を何度か咲かせる。比較的育てやすい',
          '五葉松・黒松：常緑で「不老長寿」の象徴とされる。屋外で育てる',
          '桜・梅・実もの：花や実で季節を感じられる。花の時期に合わせて贈るのも一案',
        ],
      },
      {
        heading: 'お祝いの年齢と、よく使われる色',
        paragraphs: [
          'お祝いの年齢と色は、一般によく言われているものです。地域や家庭で違うこともあるので、迷ったら色にこだわりすぎず、鉢やラッピングで取り入れる程度でも十分です。',
        ],
        points: [
          '還暦（60歳）：赤',
          '古希（70歳）・喜寿（77歳）：紫',
          '傘寿（80歳）・米寿（88歳）：金・黄',
          '卒寿（90歳）：紫　／　白寿（99歳）：白',
        ],
      },
      {
        heading: '予算の目安と、贈るときに確かめたいこと',
        paragraphs: [
          '子や孫から親・祖父母へは5,000〜15,000円ほど、兄弟や親族で出し合うときは2万円前後の立派なものが選ばれることもあります。当サイトの掲載品では、長寿祝い向けの盆栽の多くが5,000〜15,000円台です。',
          'のし（表書き「祝還暦」「寿」など）・名入れ札・メッセージカードの対応や、お届け日の指定ができるかは販売店によって違います。お祝いの席に間に合うよう、日付の指定ができるかを先に確かめておくと安心です。屋外向きの樹種は、置き場所（庭やベランダ）があるかも考えて選びましょう。',
        ],
      },
    ],
    listHeading: '長寿祝いの贈り物に選ばれている盆栽',
    filter: p =>
      isTreeProduct(p) && p.price >= 3000 &&
      (/還暦|古希|古稀|喜寿|傘寿|米寿|卒寿|白寿|長寿祝|長寿のお祝|敬老|長寿梅/.test(p.originalName) ||
        ((p.gift || p.wrapping || p.celebration) && /matsu/.test(p.speciesKey ?? '') && p.price >= 5000)),
    sort: byReviews,
    interleaveBy: bySpecies,
    limit: 24,
    catalog: {
      all: '/products?type=bonsai&use=gift',
      chips: [
        { label: 'お祝いの盆栽', href: '/selection/celebration-bonsai' },
        { label: '花の盆栽', href: '/selection/flowering-bonsai' },
        { label: '五葉松', href: '/products/category/goyomatsu' },
        { label: '贈り物ナビ', href: '/okurimono' },
      ],
    },
  },
  {
    slug: 'kaiten-bonsai',
    title: '開店祝い・開業祝いに贈る盆栽｜店先・店内に合う選び方と予算の目安 - 盆栽コレクション',
    description: '開店祝い・開業祝い・移転祝いに贈る盆栽の選び方をまとめました。店先に置くか店内に飾るかで変わる樹種と大きさ、避けたいこと、予算の目安、立札・お届け日の確かめ方と、開店祝い向けの盆栽の比較表を掲載しています。',
    h1: '開店祝い・開業祝いに贈る盆栽',
    eyebrow: '特集・お祝い',
    shortTitle: '開店・開業祝いの盆栽',
    tagline: 'お店の門出に、長く飾れる緑を',
    thumbnail: '/images/selections/thumbs/kaiten-bonsai.jpg',
    lead: '胡蝶蘭や花束にくらべて、盆栽は長く飾れて手入れも少なめなので、開店・開業祝いに選ぶ人が増えています。置き場所に合わせた選び方と、贈るときに確かめたいことをまとめました。',
    sections: [
      {
        heading: '店先に置くか、店内に飾るか',
        paragraphs: [
          '盆栽の多くは屋外で育てる植物です。松・桜・梅などは店先や入口に置いて、日光と風に当てるほうが元気に育ちます。店内に飾りたいときは、ガジュマルなどの室内向きの種類や苔玉を選ぶか、屋外の盆栽を数日ずつ飾る（ふだんは外に置く）前提で選びましょう。',
        ],
        points: [
          '店先・入口：五葉松・黒松など常緑の松は一年中見映えがよく、縁起物としても選ばれる',
          '受付・カウンター：手のひら〜20cmほどの小品盆栽や苔玉なら邪魔になりにくい',
          '飲食店：香りの強い花や、花びら・葉がよく落ちる樹種は置き場所を相談してから',
        ],
      },
      {
        heading: '避けたいことと、相手への確かめ方',
        paragraphs: [
          '開店祝いでは、火事を連想させる赤い色を避ける考え方があります（鉢やラッピングで赤を使わないなど）。気にしない人も多いですが、迷ったら避けておくと無難です。',
          '開店直後は花やお祝いの品が集中するので、置き場所が足りなくなることがあります。親しい間柄なら、届ける日や置き場所を先に聞いておくと喜ばれます。',
        ],
      },
      {
        heading: '予算の目安と、立札・お届け日',
        paragraphs: [
          '取引先や知人へは1〜3万円ほどがよく選ばれる価格帯です。当サイトの掲載品では、開店祝い向けとして販売されている盆栽の多くが5,000〜15,000円台で、大きめの松は2万円を超えるものもあります。',
          '立札（木札）・名入れ・お届け日時の指定に対応しているかは販売店によって違います。開店日の前日〜当日に届くよう、日付指定ができるかを先に確かめておきましょう。',
        ],
      },
    ],
    listHeading: '開店・開業祝いの贈り物に選ばれている盆栽',
    filter: p => (isTreeProduct(p) || /苔玉/.test(p.originalName)) && p.price >= 5000 && /開店|開業|開院|移転祝/.test(p.originalName),
    sort: byReviews,
    interleaveBy: bySpecies,
    limit: 24,
    catalog: {
      all: '/products?type=bonsai&use=gift',
      chips: [
        { label: 'お祝いの盆栽', href: '/selection/celebration-bonsai' },
        { label: '室内に置ける盆栽', href: '/selection/indoor-bonsai' },
        { label: '五葉松', href: '/products/category/goyomatsu' },
        { label: '苔玉', href: '/products/category/kokedama' },
      ],
    },
  },
]
