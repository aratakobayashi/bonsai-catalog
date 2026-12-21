import { Metadata } from 'next'
import Link from 'next/link'
import { GardensPageClient } from './GardensPageClient'
import { getGardenList } from '@/lib/gardens-list'
import { GardenAreaLinks } from '@/components/gardens/GardenAreaLinks'
import { getCatalogProducts } from '@/lib/catalog-data'
import type { CatalogProduct } from '@/lib/catalog-model'
import { GardenShopBridge, pickBridgeProducts } from '@/components/gardens/GardenShopBridge'
import { filterProducts, parseFilters } from '@/lib/catalog'
import { priceStats } from '@/components/catalog/CategoryPriceGuide'
import { formatPrice } from '@/lib/utils'
import { jsonLd } from '@/lib/json-ld'

export async function generateMetadata(): Promise<Metadata> {
  const gardens = await getGardenList()
  const online = gardens.filter(g => g.online_sales).length
  return {
    title: `盆栽を買える・販売している盆栽園一覧（全国${gardens.length}件）｜都道府県・現在地から探す - 盆栽コレクション`,
    description: `盆栽はどこで買える？全国${gardens.length}件の盆栽園・盆栽販売店を都道府県や現在地から探せます。所在地・地図・電話番号、通販サイトから直接買える園（${online}件）、体験教室の有無もまとめています。盆栽園・専門店・通販・園芸店の違いと値段の目安も紹介します。`,
    alternates: { canonical: '/gardens' },
  }
}

export const revalidate = 21600

export default async function GardensPage() {
  const [gardens, products] = await Promise.all([getGardenList(), getCatalogProducts().catch(() => [] as CatalogProduct[])])
  // 商品が取れなかったときはビルドを止める（空のページを公開しない。前の公開がそのまま残る）
  if (products.length === 0) throw new Error('商品データを取得できませんでした')
  // 一覧の途中に出す、通販への案内（盆栽園を探しに来た人に、近くにない・すぐ欲しいときの選択肢として）
  const bridge = <GardenShopBridge products={pickBridgeProducts(products)} className="my-6 lg:my-8" />
  // 「盆栽はどこで買える？」の答え（数字は掲載中の園と商品から）
  const online = gardens.filter(g => g.online_sales).length
  const stats = priceStats(filterProducts(products, parseFilters({ type: 'tree' })))
  const places = [
    { title: '盆栽園', href: null, body: `盆栽を育てている園で、実物を見て選べます。手入れの相談もでき、はじめての1鉢から本格的な樹まであります。このサイトでは全国${gardens.length}件を、地図と都道府県から探せます。` },
    { title: '盆栽園・専門店の通販', href: '/gardens/shops', body: `近くに園がないときは、通販サイトを持つ盆栽園（${online}件）や、楽天市場の盆栽専門店から直接買えます。育てた園から届くので、樹の状態や育て方を問い合わせやすいのが良いところです。` },
    { title: '通販サイト（楽天市場・Amazonなど）', href: '/products', body: `種類と値段の幅がいちばん広く、比べて選べます。${stats ? `このサイトに載せている盆栽${stats.count.toLocaleString()}件の値段の中央値は${formatPrice(stats.median)}、半分が${formatPrice(stats.low)}〜${formatPrice(stats.high)}の間です。` : ''}送料込みかどうかで支払い額が変わります。` },
    { title: '園芸店・ホームセンター', href: '/products/category/mini', body: '小さな苗や手ごろなミニ盆栽が中心で、気軽に1鉢目を買えます。品ぞろえは時期と店で大きく変わるため、決まった樹種を探すときは盆栽園や通販のほうが見つけやすいです。' },
  ]
  const faq = [
    { q: '盆栽はどこで買えますか？', a: `盆栽園、盆栽専門店、通販サイト（楽天市場・Amazonなど）、園芸店・ホームセンターで買えます。実物を見て相談しながら選ぶなら盆栽園、種類と値段を比べるなら通販が向いています。` },
    { q: '近くに盆栽園がないときは、どうすればよいですか？', a: `通販サイトを持つ盆栽園（全国${online}件）や盆栽専門店から、通販で直接買えます。このサイトの都道府県ごとのページで、園の通販サイトを確かめられます。` },
    ...(stats ? [{ q: '通販の盆栽はいくらくらいですか？', a: `このサイトに載せている盆栽${stats.count.toLocaleString()}件では、値段の中央値が${formatPrice(stats.median)}、半分が${formatPrice(stats.low)}〜${formatPrice(stats.high)}の間に入ります（自社調べ）。` }] : []),
  ]

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd({ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: faq.map(f => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })) }) }} />
      <GardensPageClient gardens={gardens} shopBridge={bridge} />
      {/* 盆栽はどこで買える？（「盆栽 販売」「盆栽 どこで買える」で探す人への答え） */}
      <section aria-labelledby="where-to-buy" className="mx-auto max-w-[1280px] px-4 pb-10 lg:px-12 lg:pb-14">
        <h2 id="where-to-buy" className="font-mincho text-xl font-bold tracking-[0.06em] text-ink lg:text-[26px]">盆栽はどこで買える？</h2>
        <p className="mt-2 max-w-[760px] text-[13.5px] leading-[1.9] text-ink-soft">盆栽は、盆栽園・専門店の通販・通販サイト・園芸店の4つで買えます。実物を見て相談したいなら盆栽園、種類と値段を比べたいなら通販が向いています。</p>
        <ul className="mt-5 grid grid-cols-[minmax(0,1fr)] gap-3 lg:grid-cols-2">
          {places.map(p => (
            <li key={p.title} className="border border-line bg-white px-4 py-4 lg:px-5">
              {p.href ? (
                <Link href={p.href} className="font-mincho text-[16px] font-bold text-ink hover:text-gold-dark">{p.title}<span aria-hidden="true"> ›</span></Link>
              ) : (
                <span className="font-mincho text-[16px] font-bold text-ink">{p.title}</span>
              )}
              <p className="mt-1.5 text-[13px] leading-[1.85] text-ink-soft">{p.body}</p>
            </li>
          ))}
        </ul>
        <dl className="mt-6 max-w-[860px] border-t border-line">
          {faq.map(f => (
            <div key={f.q} className="border-b border-line py-3.5">
              <dt className="text-[14px] font-bold text-ink">{f.q}</dt>
              <dd className="mt-1 text-[13px] leading-[1.85] text-ink-soft">{f.a}</dd>
            </div>
          ))}
        </dl>
      </section>
      {/* 体験・教室と、大宮盆栽村のガイドへ */}
      <div className="mx-auto grid max-w-[1280px] grid-cols-[minmax(0,1fr)] gap-3 px-4 pb-8 sm:grid-cols-2 lg:grid-cols-3 lg:px-12">
        {[
          { href: '/taiken', title: '盆栽体験・盆栽教室を探す', note: 'ミニ盆栽づくり・苔玉・続けて通う教室を地域から' },
          { href: '/gardens/omiya-bonsai-village', title: '大宮盆栽村の楽しみ方', note: '行き方・盆栽美術館・6つの盆栽園と大盆栽まつり' },
          { href: '/gardens/shops', title: '盆栽園・専門店から直接買う', note: '楽天市場の盆栽園・専門店と、自社通販のある園' },
        ].map(l => (
          <Link key={l.href} href={l.href} className="flex min-h-[64px] items-center gap-3 border border-ink bg-white px-4 py-3 text-ink hover:border-gold-dark hover:text-gold-dark">
            <span className="min-w-0 flex-1">
              <span className="block font-mincho text-[16px] font-bold">{l.title}</span>
              <span className="block text-[12.5px] text-ink-muted">{l.note}</span>
            </span>
            <span aria-hidden="true">›</span>
          </Link>
        ))}
      </div>
      {/* 都道府県ごとのまとめページへ（検索から地域名で探す人の入口） */}
      <GardenAreaLinks gardens={gardens} className="mx-auto max-w-[1280px] px-4 pb-8 lg:px-12" />
      {/* 盆栽園の方への案内（掲載情報の追加・修正） */}
      <p className="mx-auto max-w-[1280px] px-4 pb-16 text-[13px] text-ink-muted lg:px-12">
        盆栽園・盆栽店の方へ：
        <Link href="/gardens/owners" className="border-b border-ink-muted text-ink hover:text-gold-dark">無料の掲載パートナー・情報の追加と修正</Link>
      </p>
    </>
  )
}
