// 別の記事にまとめて、公開をやめた記事（旧 slug → まとめ先の slug）
// データベースには残っているため、データベースの写しから読むときに外す。旧URLは public/_redirects でまとめ先へ転送する
export const RETIRED_ARTICLES: Record<string, string> = {
  // 真柏の記事が2本に分かれて検索で競っていたため、検索で強かった article-44 にまとめた（2026年12月）
  'article-20': 'article-44',
}
