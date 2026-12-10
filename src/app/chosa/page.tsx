import type { Metadata } from 'next'
import Link from 'next/link'
import { SITE_URL } from '@/lib/site'
import { heroPhoto } from '@/lib/hero-photo'
import { BreadcrumbStructuredData } from '@/components/seo/StructuredData'
import { CONTAINER, PageHeading } from '@/components/ui/design'

// 自社調べ（調査データ）の一覧。当サイトが集めた商品・盆栽園・盆栽展のデータを集計したページをまとめる
const STUDIES = [
  { href: '/nedan', label: '盆栽の値段・相場', note: '掲載中の盆栽の価格を、樹種・大きさ・予算ごとに集計しました。中央値とよくある価格帯が分かります。' },
  { href: '/chosa/taiken-ryokin', label: '盆栽体験の料金相場', note: '全国の盆栽園の体験・教室の料金と所要時間、持ち帰りや英語対応の有無を集計しました。' },
  { href: '/chosa/bonsai-ten', label: '盆栽展の開催状況', note: '全国の盆栽展・即売会・ワークショップが、いつ・どこで・どれくらい開かれているかを集計しました。' },
]

export const metadata: Metadata = {
  title: '盆栽の調査データ（自社調べ）｜値段の相場・体験料金・盆栽展の開催状況 - 盆栽コレクション',
  description: '盆栽コレクションが集めた商品・盆栽園・盆栽展のデータを集計した調査ページの一覧です。盆栽の値段の相場、盆栽体験の料金相場、盆栽展の開催時期と地域を、調査日・件数・方法とあわせて公開しています。引用の際は出典として「盆栽コレクション調べ」とページのURLを記載してください。',
  alternates: { canonical: '/chosa' },
}

export default function ChosaIndex() {
  return (
    <div className={`${CONTAINER} pb-16 lg:pb-24`}>
      <BreadcrumbStructuredData breadcrumbs={[{ name: 'ホーム', url: SITE_URL, position: 1 }, { name: '調査データ', url: `${SITE_URL}/chosa`, position: 2 }]} />
      <PageHeading
        eyebrow="自社調べ"
        photo={heroPhoto('/images/selections/photos/bonsai-under-3000.jpg', '小さな鉢に植えられた盆栽')}
        title="盆栽の調査データ"
        lead="当サイトが集めた商品・盆栽園・盆栽展のデータを集計しました。数字はサイトを更新するたびに新しくなります。"
        crumbs={[{ label: 'ホーム', href: '/' }, { label: '調査データ' }]}
      />
      <ul className="mt-8 border-t border-line lg:mt-10">
        {STUDIES.map(s => (
          <li key={s.href} className="border-b border-line">
            <Link href={s.href} className="group flex min-h-[72px] items-center gap-3 py-4">
              <span className="min-w-0 flex-1">
                <span className="block font-mincho text-[17px] font-bold text-ink group-hover:text-gold-dark">{s.label}</span>
                <span className="mt-1 block text-[13px] leading-[1.8] text-ink-muted">{s.note}</span>
              </span>
              <span aria-hidden="true" className="text-ink-muted">›</span>
            </Link>
          </li>
        ))}
      </ul>
      <section aria-labelledby="cite" className="mt-10 border border-line bg-white px-4 py-5 lg:px-6">
        <h2 id="cite" className="font-mincho text-[16px] font-bold text-ink">データの引用について</h2>
        <p className="mt-2 text-[13.5px] leading-[1.9] text-ink-soft">各ページの数字は、記事や資料に自由に引用していただけます。その際は「盆栽コレクション調べ」と、そのページのURLを出典として記載してください。調査日・対象・件数・方法は、各ページの「調査で分かったこと」の下に載せています。</p>
      </section>
    </div>
  )
}
