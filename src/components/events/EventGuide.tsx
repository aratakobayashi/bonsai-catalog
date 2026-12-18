import Link from 'next/link'

// 大きな盆栽展だけに出す「見に行く前に」の案内（行き方・見どころ・あわせて寄れる場所）
// 書くのは、公式・会場のページで確かめたことと、当サイトに載せている情報だけ。前期・後期の日付など、確かめられていないことは書かず公式へ案内する
interface GuideItem {
  heading: string
  body: React.ReactNode
}
interface EventGuideData {
  title: string
  checkedAt: string
  sources: { label: string; url: string }[]
  items: GuideItem[]
}

const linkCls = 'text-ink underline decoration-line underline-offset-4 hover:text-gold-dark'

const GUIDES: Record<string, EventGuideData> = {
  'kokufu-bonsai-ten': {
    title: '国風盆栽展を見に行く前に',
    checkedAt: '2026年12月18日',
    sources: [
      { label: '東京都美術館 アクセス・利用案内', url: 'https://www.tobikan.jp/guide/index.html' },
    ],
    items: [
      {
        heading: '会場への行き方',
        body: (
          <>
            <p>東京都美術館（〒110-0007 東京都台東区上野公園8-36）。上野公園の中にあります。</p>
            <ul className="mt-2 list-disc space-y-1 pl-5">
              <li>JR上野駅「公園改札」から徒歩7分</li>
              <li>東京メトロ銀座線・日比谷線 上野駅「7番出口」から徒歩10分</li>
              <li>京成上野駅から徒歩10分</li>
            </ul>
            <p className="mt-2">美術館に駐車場はありません。電車で行くのがおすすめです。</p>
          </>
        ),
      },
      {
        heading: '前期と後期で、展示が入れ替わります',
        body: (
          <p>
            国風盆栽展は、会期の前半（前期）と後半（後期）で展示する盆栽が替わります。両方を見たい方には前後期共通券（1,500円）があります。前期・後期それぞれの日付と開場時間は、出かける前に
            <a href="https://bonsai-kyokai.or.jp/event.html" target="_blank" rel="noopener" className={linkCls}>日本盆栽協会の公式サイト</a>
            で確かめてください。
          </p>
        ),
      },
      {
        heading: '会場での見どころ',
        body: (
          <p>
            全国から選ばれた名品盆栽が並び、最高賞の「国風賞」も選ばれます。樹の正面の見方や名札の読み方、会場でのマナーは
            <Link href="/guides/bonsai-exhibition-viewing-guide" className={linkCls}>盆栽展の見方</Link>
            にまとめています。
          </p>
        ),
      },
      {
        heading: 'あわせて寄りたい場所',
        body: (
          <ul className="list-disc space-y-1 pl-5">
            <li>
              <Link href="/gardens/omiya-bonsai-village" className={linkCls}>大宮盆栽村（さいたま市）</Link>
              ：盆栽園が集まる地区で、
              <Link href="/gardens/9224395b-af6b-45e2-9d4d-f5400100a330" className={linkCls}>さいたま市大宮盆栽美術館</Link>
              もあります。名品を見たあとに、盆栽園で実際に買える樹を見比べられます。
            </li>
            <li>
              1月には同じ上野で
              <Link href="/events/zenkoku-shohin-bonsai-meihin-ten" className={linkCls}>全国小品盆栽名品展</Link>
              （上野グリーンクラブ）も開かれます。
            </li>
            <li>
              <Link href="/gardens/area/tokyo" className={linkCls}>東京都の盆栽園</Link>
              ・
              <Link href="/taiken" className={linkCls}>盆栽の体験・教室</Link>
            </li>
          </ul>
        ),
      },
    ],
  },
}

export function hasEventGuide(urlSlug: string): boolean {
  return urlSlug in GUIDES
}

export function EventGuide({ urlSlug, className = '' }: { urlSlug: string; className?: string }) {
  const g = GUIDES[urlSlug]
  if (!g) return null
  return (
    <section aria-labelledby="event-guide" className={`border border-line bg-white px-4 py-5 lg:px-6 lg:py-6 ${className}`}>
      <h2 id="event-guide" className="font-mincho text-lg font-bold tracking-[0.06em] text-ink lg:text-xl">{g.title}</h2>
      <div className="mt-4 space-y-5">
        {g.items.map(item => (
          <div key={item.heading}>
            <h3 className="text-[14.5px] font-bold text-ink">{item.heading}</h3>
            <div className="mt-1.5 text-[13.5px] leading-[1.9] text-ink-soft">{item.body}</div>
          </div>
        ))}
      </div>
      <p className="mt-5 text-[11px] leading-relaxed text-ink-muted">
        {g.checkedAt}時点で確かめた内容です。出典：
        {g.sources.map((s, i) => (
          <span key={s.url}>{i > 0 && '、'}<a href={s.url} target="_blank" rel="noopener" className="underline decoration-line underline-offset-2">{s.label}</a></span>
        ))}
      </p>
    </section>
  )
}
