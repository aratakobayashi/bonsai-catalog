import type { Metadata } from 'next'
import { Suspense } from 'react'
import { SHOP_NAMES_AND } from '@/lib/affiliate'
import { getCatalogProducts } from '@/lib/catalog-data'
import { ProductsView } from '@/components/catalog/ProductsView'
import { ProductsClient } from './ProductsClient'
import { CatalogDataSection } from '@/components/catalog/CatalogDataSection'

const TITLE = `盆栽の通販・値段比較｜${SHOP_NAMES_AND}の盆栽・苔玉を価格・樹種・サイズで選ぶ - 盆栽コレクション`
const DESCRIPTION = `通販で買える盆栽を値段で比べられる一覧です。${SHOP_NAMES_AND}の盆栽・苔玉・盆栽鉢・土・道具を、予算（3,000円以下など）・樹種・サイズ・送料込・レビュー件数で絞り込めます。樹種ごとの値段の相場も見られます。`

// 絞り込み・ページ送りのURLは、一覧トップを正規のURLにする（条件付きのURLは robots.txt で巡回させない）
export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: '/products' },
}

// ビルド時に条件なしの一覧を作り置きし、条件付きのURL（?max=3000 など）はブラウザで描き直す
export default async function ProductsPage() {
  const all = await getCatalogProducts()
  const view = <ProductsView all={all} params={{}} />
  return (
    <>
      <Suspense fallback={view}>
        <ProductsClient>{view}</ProductsClient>
      </Suspense>
      {/* 相場データ（条件付きのURLでも同じ。ビルド時の全件から計算） */}
      <CatalogDataSection all={all} />
    </>
  )
}
