import { jsonLd } from '@/lib/json-ld'
import { SITE_URL } from '@/lib/site'

// 自社調べのページの共通部品：「調査の概要」（調べた日・対象・件数・方法）と「主な結果」（数字と日付の入った短い文）
// 主な結果は、検索結果やAIの回答でそのまま引用されやすいように、1文で完結させ、数字と時点を入れる
export interface ResearchInfo {
  // 調べた日（YYYY-MM-DD）
  date: string
  target: string
  count: string
  method: string
  findings: string[]
}

export const formatResearchDate = (d: string) => {
  const [y, m, day] = d.split('-').map(Number)
  return `${y}年${m}月${day}日`
}

export function ResearchSummary({ info, className = '' }: { info: ResearchInfo; className?: string }) {
  return (
    <section aria-labelledby="research-summary" className={`border border-ink bg-white ${className}`}>
      <div className="border-b border-line bg-paper-deep px-4 py-3 lg:px-6">
        <h2 id="research-summary" className="font-mincho text-[17px] font-bold tracking-[0.05em] text-ink lg:text-[19px]">調査で分かったこと</h2>
      </div>
      <ul className="space-y-2.5 px-4 py-4 lg:px-6 lg:py-5">
        {info.findings.map(f => (
          <li key={f} className="flex gap-2.5 text-[14.5px] leading-[1.85] text-ink lg:text-[15.5px]">
            <span aria-hidden="true" className="mt-[0.75em] h-1.5 w-1.5 flex-none bg-gold-dark" />
            <span>{f}</span>
          </li>
        ))}
      </ul>
      <dl className="grid border-t border-line text-[12.5px] sm:grid-cols-[auto_1fr]">
        {[
          ['調査日', formatResearchDate(info.date)],
          ['対象', info.target],
          ['件数', info.count],
          ['方法', info.method],
          ['調査', '盆栽コレクション（自社調べ）'],
        ].map(([k, v]) => (
          <div key={k} className="contents">
            <dt className="border-b border-line bg-paper px-4 py-2 font-bold text-ink-soft lg:px-6">{k}</dt>
            <dd className="border-b border-line px-4 py-2 leading-[1.8] text-ink-soft lg:px-6">{v}</dd>
          </div>
        ))}
      </dl>
      <p className="px-4 py-3 text-[11.5px] leading-[1.8] text-ink-muted lg:px-6">この調査の数字は、出典（盆栽コレクション・調査日）を添えて引用・転載していただけます。</p>
    </section>
  )
}

// 検索エンジン向けのデータ（Dataset）。調査の名前・説明・調べた日・作った組織を示す
export function ResearchDatasetJsonLd({ name, description, path, info, keywords }: { name: string; description: string; path: string; info: ResearchInfo; keywords: string[] }) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{
        __html: jsonLd({
          '@context': 'https://schema.org',
          '@type': 'Dataset',
          name,
          description,
          url: `${SITE_URL}${path}`,
          keywords,
          dateModified: info.date,
          isAccessibleForFree: true,
          inLanguage: 'ja',
          creator: { '@type': 'Organization', name: '盆栽コレクション', url: SITE_URL },
          measurementTechnique: info.method,
        }),
      }}
    />
  )
}
