import type { Metadata } from 'next'
import './globals.css'
import '@/styles/editor.css'
import { Header } from '@/components/layout/Header'
import { Footer } from '@/components/layout/Footer'
import { ForLocale, HtmlLang, NoThirdPartyOnOwner, SiteChrome } from '@/components/layout/ForLocale'
import { EnglishFooter, EnglishHeader } from '@/components/layout/EnglishChrome'
import { BottomNavigation } from '@/components/layout/BottomNavigation'
import { FavoritesDock } from '@/components/catalog/CompareBar'
import { WebSiteStructuredData, OrganizationStructuredData } from '@/components/seo/StructuredData'
import { Toaster } from 'react-hot-toast'
import { GoogleAnalytics } from '@/components/analytics/GoogleAnalytics'
import { RakutenSaleBar } from '@/components/sale/RakutenSaleBar'
import { saleStatus } from '@/lib/rakuten-sales'

// 本文は端末の標準の日本語フォント。見出しのしっぽり明朝（太字）は、表示を止めないよう描画のあとで読み込む
// （読み込むまでは端末の明朝体で表示）。next/font だと 95KB の @font-face の CSS が描画を止めるため使わない
const CLEAR_OWNER_SESSION = "try{if(!/^\\/owner(\\/|$)/.test(location.pathname)){sessionStorage.removeItem('bc-owner-auth');localStorage.removeItem('bc-owner-auth')}}catch(e){}"
const MINCHO_CSS = 'https://fonts.googleapis.com/css2?family=Shippori+Mincho:wght@700&display=swap'
const loadMincho = `(function(){var l=document.createElement('link');l.rel='stylesheet';l.href='${MINCHO_CSS}';l.media='print';l.onload=function(){l.media='all'};document.head.appendChild(l)})()`

export const metadata: Metadata = {
  metadataBase: new URL('https://www.bonsai-collection.com'), // OGP画像・canonical の基準URL
  title: '盆栽コレクション｜初心者向け盆栽の選び方・育て方と通販ガイド',
  description: '真柏・もみじ・桜など、通販で買える盆栽を樹種・価格・育てやすさから比較できる情報サイトです。初心者向けのミニ盆栽の選び方や、水やり・剪定など季節ごとの手入れ方法も解説します。',
  keywords: [
    // メインキーワード（高検索ボリューム）
    '盆栽', '盆栽 初心者', '盆栽 育て方', 'ミニ盆栽',
    // 購入意向キーワード（商業価値高）
    '盆栽 セット', '盆栽 通販', '盆栽 おすすめ',
    // 樹種別キーワード（専門性）
    '真柏', 'ケヤキ', 'モミジ', '桜 盆栽',
    // ロングテールキーワード（競合少・コンバージョン高）
    '室内 盆栽', '盆栽 手入れ', '盆栽 水やり', '盆栽 管理',
    // 基本キーワード
    'bonsai', '和風', '園芸'
  ],
  authors: [{ name: '盆栽コレクション' }],
  category: 'gardening',
  referrer: 'origin-when-cross-origin',
  openGraph: {
    title: '盆栽コレクション｜初心者向け盆栽の選び方・育て方と通販ガイド',
    description: '通販で買える盆栽を樹種・価格・育てやすさから比較。初心者向けミニ盆栽の選び方や季節ごとの手入れ方法も解説します。',
    siteName: '盆栽コレクション',
    type: 'website',
    locale: 'ja_JP',
  },
  twitter: {
    card: 'summary_large_image',
    title: '盆栽コレクション - 美しい盆栽を見つける',
    description: '通販で買える盆栽の比較と、選び方・育て方のガイドサイトです。',
  },
  robots: 'index, follow',
  verification: {
    google: 'zkHWVAFAw_7BRYulA99Qz4JquEu0fWINAsurXfLTdng',
  },
  viewport: {
    width: 'device-width',
    initialScale: 1,
  },
  // スマホのブラウザの上部の色（ヘッダーと同じ墨色）
  themeColor: '#22201c',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="ja">
      <head>
        {/* 商品画像（楽天）への接続を先に始めておく */}
        <link rel="preconnect" href="https://thumbnail.image.rakuten.co.jp" />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        {/* 管理画面のログインの情報は、管理画面の中でだけ持つ。ほかのページを開いたら、外部のスクリプトより先に消す */}
        <script dangerouslySetInnerHTML={{ __html: CLEAR_OWNER_SESSION }} />
        <script dangerouslySetInnerHTML={{ __html: loadMincho }} />
        <noscript>
          <link rel="stylesheet" href={MINCHO_CSS} />
        </noscript>
      </head>
      <body>
        {/* 管理画面（/owner）では、アクセス解析のスクリプトを読み込まない */}
        <NoThirdPartyOnOwner>
          <GoogleAnalytics />
        </NoThirdPartyOnOwner>
        <WebSiteStructuredData baseUrl="https://www.bonsai-collection.com" />
        <OrganizationStructuredData baseUrl="https://www.bonsai-collection.com" />
        <div className="min-h-screen flex flex-col">
          <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-[70] focus:bg-sumi focus:px-4 focus:py-3 focus:text-sm focus:text-white">
            <ForLocale ja="本文へスキップ" en="Skip to content" />
          </a>
          <HtmlLang />
          {/* 英語のページ（/en）では、英語のヘッダー・フッターに切り替える */}
          <ForLocale ja={<SiteChrome><Header /><RakutenSaleBar initial={saleStatus()} /></SiteChrome>} en={<EnglishHeader />} />
          {/* 下部タブは画面に固定して表示する。読み込みの途中で表示がずれないよう、本文より先に置く */}
          <ForLocale ja={<SiteChrome><BottomNavigation /></SiteChrome>} />
          <main id="main" className="flex-1 overflow-x-clip pb-16 lg:pb-0">
            {children}
          </main>
          <ForLocale ja={<SiteChrome><Footer /></SiteChrome>} en={<EnglishFooter />} />
          <ForLocale ja={<SiteChrome><FavoritesDock /></SiteChrome>} />
          <Toaster 
            position="bottom-right"
            toastOptions={{
              duration: 3000,
              style: {
                background: '#363636',
                color: '#fff',
              },
            }}
          />
        </div>
      </body>
    </html>
  )
}