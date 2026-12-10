import Link from 'next/link'
import { AMAZON_ASSOCIATE_ACTIVE } from '@/lib/affiliate'
import { SITE_TOOLS } from './site-tools'

const LINKS = [
  { href: '/selection', label: '特集一覧' },
  { href: '/chosa', label: '調査データ（自社調べ）' },
  { href: '/about', label: 'このサイトについて' },
  { href: '/faq', label: 'よくある質問' },
  { href: '/contact', label: 'お問い合わせ' },
  { href: '/privacy', label: 'プライバシーポリシー' },
  { href: '/terms', label: '利用規約' },
  { href: '/en', label: 'English（訪日客向けガイド）' },
]

export function Footer() {
  return (
    <footer className="border-t border-gold/25 bg-sumi text-white/75">
      <div className="mx-auto flex max-w-[1184px] flex-col gap-5 px-4 py-8 lg:flex-row lg:items-start lg:gap-16 lg:px-12 lg:py-10">
        <Link href="/" className="flex shrink-0 items-center gap-2.5 font-mincho text-sm font-bold tracking-[0.12em] text-white hover:text-white">
          <span className="flex h-[22px] w-[22px] items-center justify-center bg-gold text-xs text-sumi" aria-hidden="true">盆</span>盆栽コレクション
        </Link>
        <p className="max-w-[420px] text-xs leading-[1.9] text-white/60">
          当サイトはプロモーション（広告）を含みます。{AMAZON_ASSOCIATE_ACTIVE && 'Amazonのアソシエイトとして、盆栽コレクションは適格販売により収入を得ています。'}
          価格は取得時点の情報です。楽天市場の商品情報は Supported by Rakuten Developers。
        </p>
        {/* 選ぶ・育てる道具 */}
        <nav className="grid grid-cols-2 gap-x-6 gap-y-2 text-xs text-white/80 lg:ml-auto lg:grid-cols-[auto_auto]" aria-label="盆栽を選ぶ・育てる">
          {(['choose', 'grow'] as const).map(group => (
            <div key={group} className="flex flex-col gap-2">
              <span className="text-[11px] tracking-[0.16em] text-gold">{group === 'choose' ? '選ぶ' : '育てる'}</span>
              {SITE_TOOLS.filter(t => t.group === group).map(t => (
                <Link key={t.href} href={t.href} className="hover:text-gold">{t.label}</Link>
              ))}
            </div>
          ))}
        </nav>
        <nav className="flex flex-wrap gap-x-4 gap-y-2 text-xs text-white/80 lg:max-w-[220px] lg:flex-col" aria-label="フッターメニュー">
          {LINKS.map(link => (
            <Link key={link.href} href={link.href} className="hover:text-gold">{link.label}</Link>
          ))}
        </nav>
      </div>
    </footer>
  )
}
