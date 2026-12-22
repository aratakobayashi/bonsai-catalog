import type { Metadata } from 'next'
import Link from 'next/link'
import { jsonLd } from '@/lib/json-ld'
import { SITE_URL } from '@/lib/site'
import { CONTAINER, PageHeading } from '@/components/ui/design'
import { PrDisclosure } from '@/components/ui/PrDisclosure'
import { BreadcrumbStructuredData } from '@/components/seo/StructuredData'
import { AFFILIATE_LINK_REL } from '@/lib/affiliate'
import { RAKUTEN_SALE_INFO, pastSales, saleDateLabel, saleUrl, upcomingSales, type RakutenSaleKind } from '@/lib/rakuten-sales'

// 楽天市場のセールの時期と、セールで生きた盆栽を買うときの注意
// 日程は楽天の告知で確かめたものだけを出す（src/data/rakuten-sales.json）。発表前は「例年の傾向」として分けて書く

const TITLE = '楽天のセールで盆栽を買うなら｜スーパーSALE・お買い物マラソンの時期と注意'
const DESCRIPTION = '楽天市場の楽天スーパーSALEとお買い物マラソンの時期（2026年の実績と次の予定）と、セールで生きた盆栽を買うときに気をつけたいこと（届く日・季節・値段の比べ方）をまとめました。'

export const metadata: Metadata = {
  title: `${TITLE} - 盆栽コレクション`,
  description: DESCRIPTION,
  alternates: { canonical: '/sale' },
}

const LINKS = [
  { href: '/products', label: '楽天の盆栽を一覧で比べる' },
  { href: '/nedan', label: '樹種ごとの値段の相場' },
  { href: '/selection/premium-bonsai', label: '本格的な盆栽' },
  { href: '/selection/bonsai-gift', label: '贈り物の盆栽' },
  { href: '/selection/beginner-mini-bonsai', label: '初心者向けのミニ盆栽' },
  { href: '/selection/starter-tools', label: 'はじめての道具' },
]

function SaleLink({ kind }: { kind: RakutenSaleKind }) {
  return (
    <span data-aff="rakuten" data-shop-name="楽天市場">
      <a href={saleUrl(kind)} target="_blank" rel={AFFILIATE_LINK_REL} className="inline-flex min-h-11 items-center border border-ink px-3 py-2 text-[13.5px] text-ink hover:bg-ink hover:text-white">
        {RAKUTEN_SALE_INFO[kind].name}の会場（楽天市場）↗
      </a>
    </span>
  )
}

export default function SalePage() {
  const now = new Date()
  const upcoming = upcomingSales(now)
  const past2026 = pastSales(2026)
  const pageUrl = `${SITE_URL}/sale`
  const h2 = 'font-mincho text-[20px] font-bold tracking-[0.04em] text-ink lg:text-[22px]'
  const p = 'mt-3 text-[15px] leading-[1.95] text-ink-soft'

  return (
    <div className={`${CONTAINER} pb-16 lg:pb-24`}>
      <BreadcrumbStructuredData breadcrumbs={[{ name: 'ホーム', url: SITE_URL, position: 1 }, { name: '楽天のセールで盆栽を買うなら', url: pageUrl, position: 2 }]} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd({ '@context': 'https://schema.org', '@type': 'WebPage', name: TITLE, url: pageUrl, description: DESCRIPTION }) }} />
      <PageHeading
        title="楽天のセールで盆栽を買うなら"
        lead="楽天市場の大きなセールの時期と、セール中に生きた盆栽を買うときに気をつけたいことをまとめました。"
        crumbs={[{ label: 'ホーム', href: '/' }, { label: '楽天のセールで盆栽を買うなら' }]}
      />
      <PrDisclosure className="mt-4" />

      <section className="mt-10" data-place="sale_page">
        <h2 className={h2}>次のセール</h2>
        {upcoming.length > 0 ? (
          <ul className="mt-4 divide-y divide-line border-y border-line">
            {upcoming.map(s => (
              <li key={s.start} className="flex flex-wrap items-center justify-between gap-3 py-3">
                <span className="text-[15px] text-ink"><strong>{RAKUTEN_SALE_INFO[s.kind].name}</strong>：{saleDateLabel(s.start)}〜{saleDateLabel(s.end)}</span>
                <SaleLink kind={s.kind} />
              </li>
            ))}
          </ul>
        ) : (
          <>
            <p className={p}>次の日程は、楽天市場の発表待ちです。楽天は、セールの日程を始まる数日前に告知します。発表されたら、このページとサイトの上の帯でお知らせします。</p>
            <div className="mt-4 flex flex-wrap gap-3">
              <SaleLink kind="supersale" />
              <SaleLink kind="marathon" />
            </div>
          </>
        )}
      </section>

      <section className="mt-12">
        <h2 className={h2}>例年の時期</h2>
        <p className={p}>楽天スーパーSALEは、年に4回（3月・6月・9月・12月）開かれています。2026年は、どれも4日の20時から11日の1時59分まででした。</p>
        <ul className="mt-4 divide-y divide-line border-y border-line text-[14.5px] text-ink">
          {past2026.map(s => (
            <li key={s.start} className="py-2.5">{RAKUTEN_SALE_INFO[s.kind].name}：2026年{saleDateLabel(s.start)}〜{saleDateLabel(s.end)}</li>
          ))}
        </ul>
        <p className={p}>お買い物マラソンは、楽天スーパーSALEのない月に、月1〜2回開かれることが多いです。どちらも、次の回の日程は楽天の告知で確かめてください。</p>
      </section>

      <section className="mt-12">
        <h2 className={h2}>セールで変わること・変わらないこと</h2>
        <ul className="mt-3 list-disc space-y-2 pl-5 text-[15px] leading-[1.9] text-ink-soft">
          <li>値引きやクーポンは、ショップごとに決まります。セール中でも値段が変わらない盆栽はたくさんあります。</li>
          <li>いくつかのショップで買うと、ポイントの倍率が上がる仕組み（買いまわり）があります。条件と上限は回ごとに違うので、楽天の会場のページで確かめてください。</li>
          <li>セールの値段が本当に安いかは、樹種ごとの値段の相場（<Link href="/nedan" className="underline underline-offset-2 hover:text-gold-dark">盆栽の値段の相場</Link>）と比べると分かりやすくなります。</li>
        </ul>
      </section>

      <section className="mt-12">
        <h2 className={h2}>生きた盆栽をセールで買うときの注意</h2>
        <ul className="mt-3 list-disc space-y-2 pl-5 text-[15px] leading-[1.9] text-ink-soft">
          <li><strong className="text-ink">届く日</strong>：セール中は注文が集まり、発送まで日数がかかることがあります。贈り物にするときは、届け日を指定できるかを商品ページで確かめてください。</li>
          <li><strong className="text-ink">季節</strong>：暑さや寒さが厳しい時期は、ショップが発送の時期を調整することがあります。花ものや実ものは、花・実の時期に合わせて届くかも見ておくと安心です。</li>
          <li><strong className="text-ink">置き場所</strong>：届いたらすぐ置けるよう、日当たりと風通しのよい場所を先に決めておきます。室内に置きたいときは、室内向きの樹種かどうかを確かめてください。</li>
          <li><strong className="text-ink">まとめ買い</strong>：買いまわりのために、育てきれない数を買わないようにしましょう。鉢・用土・肥料などの消耗品と組み合わせると、無理なくショップの数を増やせます。</li>
        </ul>
      </section>

      <section className="mt-12">
        <h2 className={h2}>盆栽を選ぶ</h2>
        <div className="mt-4 flex flex-wrap gap-2">
          {LINKS.map(l => (
            <Link key={l.href} href={l.href} className="inline-flex min-h-11 items-center border border-line bg-white px-3 py-2 text-[13.5px] text-ink hover:border-ink">{l.label}</Link>
          ))}
        </div>
      </section>
    </div>
  )
}
