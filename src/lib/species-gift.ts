// 樹種×贈り物の一覧ページ（/products/category/[slug]/gift）。「黒松 盆栽 ギフト」「桜 盆栽 プレゼント」で探す人向け
// 贈り物の条件は一覧の絞り込み「贈り物」と同じ（商品名に贈り物・ギフトの表記がある、またはラッピング・のしに対応）
// 中身の薄いページを作らないよう、贈り物向けの商品が GIFT_MIN_ITEMS 件以上ある樹種だけ作る
import type { CatalogProduct } from '@/lib/catalog-model'
import { categoryFilters, filterProducts, parseFilters } from '@/lib/catalog'
import { SHOP_CATEGORIES } from '@/lib/shop-categories'

export const GIFT_MIN_ITEMS = 12

export const giftProducts = (all: CatalogProduct[], slug: string) => filterProducts(all, categoryFilters(slug, parseFilters({ use: 'gift' })))

export function giftPages(all: CatalogProduct[]): string[] {
  return SHOP_CATEGORIES.filter(c => c.group === 'tree' && giftProducts(all, c.slug).length >= GIFT_MIN_ITEMS).map(c => c.slug)
}

// 樹種ごとの、贈り物としての意味と向く場面（一般的に言われていること）
export const GIFT_NOTES: Record<string, { meaning: string; scenes: string[] }> = {
  goyomatsu: { meaning: '一年中緑を保つ松は、長寿や繁栄の縁起物とされます。五葉松は葉が短く上品で、目上の方への贈り物によく選ばれます。', scenes: ['長寿のお祝い（還暦・古希・米寿など）', '新築・開店祝い', '父の日・敬老の日'] },
  kuromatsu: { meaning: '力強い幹と濃い緑の黒松は「男松」とも呼ばれ、長寿や不老の縁起物です。丈夫で長く育てられるのも贈り物向きです。', scenes: ['長寿のお祝い', '昇進・就任祝い', '正月飾り'] },
  shimpaku: { meaning: '白い幹（ジン・シャリ）と緑の葉の対比が美しい樹で、長く生きる強さの象徴とされます。盆栽好きの方への贈り物にも喜ばれます。', scenes: ['盆栽が好きな方への贈り物', '長寿のお祝い', '開店・開業祝い'] },
  momiji: { meaning: '春の芽吹き、夏の青葉、秋の紅葉、冬の枝ぶりと、四季の移ろいを楽しめます。季節を感じる贈り物として人気です。', scenes: ['敬老の日・誕生日', '新築祝い', '秋の贈り物'] },
  sakura: { meaning: '門出や新しい始まりを祝う花です。部屋で花見ができる贈り物として、春のお祝いによく選ばれます。', scenes: ['入学・就職・退職のお祝い', '母の日・誕生日', '新築・開店祝い'] },
  ume: { meaning: '寒い時期に咲く梅は、忍耐や高潔の象徴で、新春を祝う縁起物です。長寿梅は一年に何度か花を咲かせます。', scenes: ['お正月・お年賀', '長寿のお祝い', '受験・合格祝い'] },
  mini: { meaning: '手のひらにのる大きさで、置き場所を選ばず、手入れの負担も小さいのが魅力です。気軽な贈り物に向きます。', scenes: ['誕生日・ちょっとしたお礼', '一人暮らしの方・在宅勤務の方へ', 'はじめて盆栽に触れる方へ'] },
  kokedama: { meaning: '苔の緑が涼しげで、和室にも洋室にも合います。鉢がいらず、受け皿にのせて飾れる手軽さが人気です。', scenes: ['誕生日・ちょっとしたお礼', '母の日', '新生活のお祝い'] },
  nanten: { meaning: '「難を転ずる」に通じる縁起木です。冬の赤い実が美しく、お正月の飾りとしても喜ばれます。', scenes: ['お正月・お年賀', '新築祝い', 'お見舞い以外の冬の贈り物'] },
  himeringo: { meaning: '小さなりんごの実が鈴なりになり、かわいらしさが人気です。春の花と秋の実を楽しめます。', scenes: ['誕生日・母の日', '秋の贈り物', '実ものが好きな方へ'] },
  mimono: { meaning: '実がなる盆栽は「実りある」「実を結ぶ」に通じる縁起物とされます。花と実の二度楽しめるものもあります。', scenes: ['合格・就職のお祝い', '新築・開店祝い', '秋冬の贈り物'] },
}
