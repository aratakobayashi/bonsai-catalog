'use client'

import Link from 'next/link'
import { LangSwitch } from './LangSwitch'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { Suspense, useCallback, useEffect, useRef, useState } from 'react'
import { useFavorites } from '@/lib/favorites'
import { NAV_ITEMS, SHOP_NAV, isNavActive } from './SiteNav'
import { SearchOverlay } from './SearchOverlay'

function Logo() {
  return (
    <Link href="/" className="flex shrink-0 items-center gap-2.5 text-white hover:text-white" aria-label="盆栽コレクション トップへ">
      <span className="flex h-[22px] w-[22px] items-center justify-center bg-gold font-mincho text-xs font-bold text-sumi" aria-hidden="true">盆</span>
      <span className="font-mincho text-[14px] font-bold tracking-[0.04em] min-[390px]:text-base min-[390px]:tracking-[0.12em] lg:text-[17px]">盆栽コレクション</span>
    </Link>
  )
}

// ページを移動したら、PCの検索欄を今の URL の ?q= に合わせる
// useSearchParams は Suspense の中で使う（ほかのページの静的な表示を保つため）
function QuerySync({ onChange }: { onChange: (q: string) => void }) {
  const q = useSearchParams()?.get('q') ?? ''
  useEffect(() => {
    onChange(q)
  }, [q, onChange])
  return null
}

export function Header() {
  const pathname = usePathname() || '/'
  const router = useRouter()
  const { ids: favorites } = useFavorites()
  const [pcOpen, setPcOpen] = useState(false)
  const [spOpen, setSpOpen] = useState(false)
  const [query, setQuery] = useState('')
  const closePc = useCallback(() => setPcOpen(false), [])
  const closeSp = useCallback(() => setSpOpen(false), [])
  const spTriggerRef = useRef<HTMLButtonElement>(null)
  const pathnameRef = useRef(pathname)
  pathnameRef.current = pathname
  const syncQuery = useCallback((q: string) => setQuery(pathnameRef.current.startsWith('/products') ? q : ''), [])
  const shopActive = isNavActive(pathname, SHOP_NAV.match)
  const favActive = pathname === '/favorites'

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    const q = query.trim()
    if (!q) return
    setPcOpen(false)
    router.push(`/products?q=${encodeURIComponent(q)}`)
  }

  return (
    <header className="sticky top-0 z-50 border-b border-gold/25 bg-sumi text-white">
      {/* 幅320pxのスマホでも横にはみ出さないよう、狭い画面（390px未満）では間隔とロゴの字間を詰める */}
      <div className="mx-auto flex h-14 max-w-[1280px] items-center gap-3 px-4 min-[390px]:gap-8 lg:px-12">
        <Logo />

        <Link
          href={SHOP_NAV.href}
          aria-current={shopActive ? 'page' : undefined}
          className={`hidden h-9 items-center border px-[18px] text-[13.5px] tracking-[0.08em] lg:flex ${
            shopActive ? 'border-gold bg-gold font-bold text-sumi hover:text-sumi' : 'border-white/60 text-white hover:bg-white/10 hover:text-white'
          }`}
        >
          {SHOP_NAV.label}
        </Link>

        {/* PC：ヘッダーの検索欄（入力すると候補を表示） */}
        <form onSubmit={submit} className="relative hidden w-[260px] focus-within:w-[360px] lg:block" role="search">
          <input
            type="search"
            value={query}
            onChange={e => {
              setQuery(e.target.value)
              setPcOpen(true)
            }}
            onFocus={() => setPcOpen(true)}
            placeholder="樹種・商品名・記事を検索"
            aria-label="サイト内を検索"
            className="h-[34px] w-full border-b border-white/35 bg-transparent text-[13px] text-white outline-none placeholder:text-white/60 focus:border-white"
          />
          <SearchOverlay open={pcOpen} onClose={closePc} variant="dropdown" query={query} />
        </form>

        <nav className="ml-auto hidden items-center gap-[26px] text-[12.5px] lg:flex" aria-label="メインメニュー">
          {NAV_ITEMS.map(item => {
            const active = isNavActive(pathname, item.match)
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? 'page' : undefined}
                className={active ? 'font-bold text-white hover:text-white' : 'text-white/75 hover:text-white'}
              >
                {item.label}
              </Link>
            )
          })}
          <Link
            href="/favorites"
            aria-current={favActive ? 'page' : undefined}
            className={favActive ? 'font-bold text-white hover:text-white' : 'text-white/90 hover:text-white'}
          >
            気になる{favorites.length > 0 && <span className="ml-1">{favorites.length}</span>}
          </Link>
          <LangSwitch to="en" className="-ml-1 h-8 w-10" />
        </nav>

        {/* スマホ：気になる・検索（押しやすいよう 44px 四方以上） */}
        <div className="-mr-2 ml-auto flex items-center lg:hidden">
          <LangSwitch to="en" className="h-8 w-8 min-[390px]:mr-1 min-[390px]:w-10" />
          <Link
            href="/favorites"
            aria-current={favActive ? 'page' : undefined}
            className={`flex h-11 min-w-11 items-center justify-center gap-1 whitespace-nowrap px-1 text-[13px] min-[390px]:px-2 ${favActive ? 'font-bold text-white hover:text-white' : 'text-white/90 hover:text-white'}`}
          >
            気になる
            {favorites.length > 0 && (
              <span className="flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-white px-1 text-[10.5px] font-normal text-sumi">
                {favorites.length}<span className="sr-only">件</span>
              </span>
            )}
          </Link>
          <button
            ref={spTriggerRef}
            type="button"
            onClick={() => setSpOpen(true)}
            aria-haspopup="dialog"
            aria-expanded={spOpen}
            className="flex h-11 min-w-11 items-center justify-center whitespace-nowrap px-1 text-[13px] text-white min-[390px]:px-2"
          >
            検索
          </button>
        </div>
      </div>
      <Suspense fallback={null}>
        <QuerySync onChange={syncQuery} />
      </Suspense>
      <SearchOverlay open={spOpen} onClose={closeSp} variant="sheet" triggerRef={spTriggerRef} />
    </header>
  )
}
