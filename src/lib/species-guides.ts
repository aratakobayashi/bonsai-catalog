// 樹種のページ（/products/category/<slug>）から読む記事。最初の1本がその樹種の中心になる記事（「〇〇の育て方を読む」の行き先）
// 以前は記事の検索結果（/guides?search=…）へのリンクだったが、検索結果のURLは検索エンジンに読ませていないため、
// 記事そのものへ直接リンクして、樹種の記事が「真柏 盆栽」などの検索で評価されやすくする
// 同じ樹種の記事が2本以上あるときは、中心の記事を先に置き、ほかの記事は内容がわかる短い名前で並べる
export interface SpeciesGuide {
  slug: string
  label: string
}

export const SPECIES_GUIDES: Record<string, SpeciesGuide[]> = {
  shimpaku: [
    { slug: 'article-20', label: '真柏の盆栽の育て方' },
    { slug: 'article-44', label: '糸魚川真柏とは（ほかの真柏との違い）' },
  ],
  goyomatsu: [
    { slug: 'article-6', label: '五葉松の盆栽の育て方' },
    { slug: 'article-42', label: '黒松と五葉松の違い' },
  ],
  kuromatsu: [
    { slug: 'article-10', label: '黒松の盆栽の育て方' },
    { slug: 'article-42', label: '黒松と五葉松の違い' },
    { slug: 'red-pine-guide', label: '赤松と黒松の違い' },
  ],
  akamatsu: [
    { slug: 'red-pine-guide', label: '赤松の盆栽の育て方（黒松との違い）' },
  ],
  ume: [
    { slug: 'article-43', label: '梅の盆栽の種類と育て方' },
    { slug: 'article-13', label: '梅の盆栽の花後の剪定と一年の管理' },
    { slug: 'article-3', label: '長寿梅の盆栽（梅ではなくボケの仲間）' },
  ],
  sakura: [
    { slug: 'article-39', label: '桜の盆栽の育て方' },
    { slug: 'issai-sakura-guide', label: '一才桜とは' },
    { slug: 'weeping-cherry-bonsai-guide', label: 'シダレザクラの盆栽' },
  ],
  satsuki: [
    { slug: 'article-49', label: '皐月（さつき）の盆栽の育て方' },
    { slug: 'azalea-guide', label: 'サツキ・ツツジの一年の管理' },
  ],
  himeringo: [
    { slug: 'article-2', label: '姫りんごの盆栽の育て方' },
  ],
  nanten: [
    { slug: 'article-41', label: '南天の盆栽の育て方' },
    { slug: 'nanten-guide', label: '南天の盆栽 はじめの一年' },
  ],
  mimono: [
    { slug: 'persimmon-bonsai-complete-guide', label: '柿の盆栽の育て方' },
    { slug: 'umemodoki-bonsai-guide', label: 'ウメモドキの盆栽' },
    { slug: 'yuzu-bonsai-complete-guide', label: '柚子の盆栽' },
  ],
  sansho: [
    { slug: 'japanese-pepper-bonsai-guide', label: '山椒の盆栽の育て方' },
  ],
  momiji: [
    { slug: 'article-1', label: 'もみじの盆栽の育て方' },
    { slug: 'maple-varieties-guide', label: '山もみじと野村もみじの違い' },
    { slug: 'autumn-maple-bonsai-guide', label: '紅葉をきれいに出す管理' },
  ],
  keyaki: [
    { slug: 'keyaki-guide', label: '欅の盆栽の育て方' },
    { slug: 'elm-guide', label: '欅とニレの見分け方' },
  ],
  olive: [
    { slug: 'olive-bonsai-mediterranean-charm', label: 'オリーブの盆栽の育て方' },
  ],
  gajumaru: [
    { slug: 'gajumaru-bonsai-guide', label: 'ガジュマルの盆栽の育て方' },
    { slug: 'article-25', label: '室内で育てられる盆栽' },
  ],
}
