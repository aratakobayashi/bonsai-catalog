import type { Metadata } from 'next'
import Link from 'next/link'
import { heroPhoto } from '@/lib/hero-photo'
import { CONTAINER, PageHeading } from '@/components/ui/design'
import { EnExternal, EnFacts, EnNextLinks, EnNote, EnSection } from '@/components/en/EnParts'

// 訪日客向け：東京と近郊で盆栽を見られる美術館・施設（「tokyo bonsai museum」などの検索の受け皿）。
// 2026年12月に各公式サイトで確認した情報だけを載せる
export const metadata: Metadata = {
  title: 'Bonsai Museums in and near Tokyo — Omiya, Shunkaen and Showa Kinen Park | Bonsai Collection',
  description: 'Where to see bonsai in and near Tokyo: the Omiya Bonsai Art Museum in Saitama, the Shunkaen Bonsai Museum in Edogawa, Tokyo, and the bonsai garden in Showa Kinen Park, Tachikawa. Hours, closed days, admission, access and how to choose.',
  alternates: { canonical: '/en/bonsai-museums-tokyo' },
  openGraph: { locale: 'en_US', type: 'article', title: 'Bonsai Museums in and near Tokyo', url: 'https://www.bonsai-collection.com/en/bonsai-museums-tokyo' },
}

const COMPARE = [
  { name: 'Omiya Bonsai Art Museum', where: 'Saitama City · about 36 min by train from Tokyo Station', fee: 'Adults ¥310', best: 'Masterpiece trees, pots and stones; walk on to the bonsai gardens of Omiya Bonsai Village', href: '#omiya' },
  { name: 'Shunkaen Bonsai Museum', where: 'Edogawa, eastern Tokyo · bus from Koiwa Station', fee: '¥2,000 (cash)', best: 'Remarkable old trees in a master’s garden; hands-on bonsai experiences in English', href: '#shunkaen' },
  { name: 'Showa Kinen Park Bonsai Garden', where: 'Tachikawa, western Tokyo', fee: 'Park admission ¥450 (adults)', best: 'Japan’s first national bonsai display, inside a large park with a Japanese garden', href: '#showa-kinen' },
]

export default function BonsaiMuseumsTokyo() {
  return (
    <div lang="en" className={`${CONTAINER} pb-16 lg:pb-24`}>
      <PageHeading
        creditLabel="Photo: "
        eyebrow="Tokyo · Saitama"
        photo={heroPhoto('/images/articles/photos/bonsai-exhibition-complete-guide-1.jpg', 'Bonsai on display')}
        title="Bonsai museums in and near Tokyo"
        lead="Three places where you can see fine bonsai any time of year, all within reach of central Tokyo — and how to choose between them."
      />

      <EnSection id="compare" title="At a glance" lead="If you can visit only one, choose the Omiya Bonsai Art Museum and the gardens around it for variety, or Shunkaen for a hands-on experience. Note that the Omiya museum closes on Thursdays and Shunkaen on Mondays.">
        <div className="mt-5 overflow-x-auto">
          <table className="w-full min-w-[640px] border-collapse text-left text-[13.5px] leading-[1.7]">
            <thead>
              <tr className="border-b border-ink text-[12.5px] text-ink-muted">
                <th className="py-2 pr-4 font-normal">Place</th>
                <th className="py-2 pr-4 font-normal">Where</th>
                <th className="py-2 pr-4 font-normal">Admission</th>
                <th className="py-2 font-normal">Best for</th>
              </tr>
            </thead>
            <tbody>
              {COMPARE.map(c => (
                <tr key={c.name} className="border-b border-line align-top">
                  <td className="py-3 pr-4"><a href={c.href} className="font-bold text-ink hover:text-gold-dark">{c.name}</a></td>
                  <td className="py-3 pr-4 text-ink-soft">{c.where}</td>
                  <td className="py-3 pr-4 text-ink-soft">{c.fee}</td>
                  <td className="py-3 text-ink-soft">{c.best}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </EnSection>

      <section id="omiya" className="scroll-mt-24">
        <EnSection id="omiya-title" title="Omiya Bonsai Art Museum (Saitama)" lead="The world’s first public bonsai museum, run by Saitama City, in the middle of Omiya Bonsai Village. After the museum, walk to the village’s bonsai gardens — entry to the gardens is free.">
          <EnFacts
            rows={[
              { k: 'Hours', v: 'March–October 9:00–16:30, November–February 9:00–16:00 (last admission 30 minutes before closing)' },
              { k: 'Closed', v: 'Thursdays (open on national holidays), December 29 – January 3, and some days for exhibition changes' },
              { k: 'Admission', v: 'Adults ¥310 · high school/university students and 65+ ¥150 · elementary/junior high students ¥100' },
              { k: 'Access', v: 'About 5 minutes’ walk from Toro Station (JR Utsunomiya Line / Ueno-Tokyo Line), about 36 minutes from Tokyo Station' },
              { k: 'Official site', v: <EnExternal href="https://omiyabonsai.jp/museum">omiyabonsai.jp/museum</EnExternal> },
            ]}
          />
          <p className="mt-4 text-[13.5px] text-ink-soft">Getting there, the six gardens and the May festival: <Link href="/en/omiya-bonsai-village" className="border-b border-ink text-ink">Omiya Bonsai Village guide</Link></p>
        </EnSection>
      </section>

      <section id="shunkaen" className="scroll-mt-24">
        <EnSection id="shunkaen-title" title="Shunkaen Bonsai Museum (Edogawa, Tokyo)" lead="The garden and museum of bonsai master Kunio Kobayashi in eastern Tokyo, with remarkable old trees. Photography is allowed, and you can book a bonsai experience.">
          <EnFacts
            rows={[
              { k: 'Hours', v: '10:00–17:00' },
              { k: 'Closed', v: 'Mondays (open when Monday is a national holiday) and the year-end holidays (December 29 – January 2; dates may change)' },
              { k: 'Admission', v: '¥2,000 per person, tax included, cash only. Free for children up to junior high school age with a parent or guardian.' },
              { k: 'Bonsai experience', v: 'Shared experience: 60 minutes, ¥13,200 per person (tax included), Tuesdays, Thursdays and Saturdays from 10:00 and 14:00. Private experiences are also available by advance booking.' },
              { k: 'Access', v: 'From Koiwa Station (JR Sobu Line), South Exit bus stop No. 5, Keisei Bus “Ko 76” to Keiyō-guchi, then about 3 minutes’ walk. Use the Front Gate.' },
              { k: 'Address', v: '1-29-16 Niihori, Edogawa-ku, Tokyo' },
              { k: 'Official site', v: <><EnExternal href="https://shunkaen-bonsai.com/visit/">shunkaen-bonsai.com</EnExternal> (experiences: <EnExternal href="https://shunkaen-bonsai.com/experiences/">booking information</EnExternal>)</> },
            ]}
          />
          <EnNote>Wheelchairs and pushchairs cannot be used in the garden.</EnNote>
        </EnSection>
      </section>

      <section id="showa-kinen" className="scroll-mt-24">
        <EnSection id="showa-kinen-title" title="Bonsai Garden, Showa Kinen Park (Tachikawa, Tokyo)" lead="Opened in 2004 in the park’s Japanese garden as Japan’s first national bonsai display. About 50 of its roughly 80 trees are on show at a time, changed with the seasons, and cared for by bonsai specialists on site.">
          <EnFacts
            rows={[
              { k: 'Hours', v: 'From 9:30 until 30 minutes before the park closes (the park is generally open 9:30–16:30)' },
              { k: 'Closed', v: 'Park closing days: December 31 and January 1, and Monday to Friday of the third week of January. From February 1, 2027, the park also closes on Tuesdays in June–September and December–February (check the official schedule for holiday exceptions).' },
              { k: 'Admission', v: 'Park admission: adults (high school and over) ¥450. No separate fee for the bonsai garden.' },
              { k: 'Access', v: 'Inside a large park: about 17 minutes’ walk from the Sunagawa Gate, 22 minutes from the Nishi-Tachikawa Gate, or 27 minutes from the Tachikawa Gate' },
              { k: 'Official site', v: <><EnExternal href="https://www.showakinen-koen.jp/facility/facility-382/">showakinen-koen.jp</EnExternal> (Japanese)</> },
            ]}
          />
        </EnSection>
      </section>

      <EnSection id="exhibition" title="Visiting in February? See the Kokufu-ten" lead="The Kokufu Bonsai Exhibition, held in February at the Tokyo Metropolitan Art Museum in Ueno Park, shows the finest bonsai in Japan. It is the best time of year to see top trees in central Tokyo.">
        <p className="mt-3 text-[13.5px] text-ink-soft">Dates and other exhibitions: <Link href="/en/exhibitions" className="border-b border-ink text-ink">Bonsai exhibitions 2026–2027</Link></p>
      </EnSection>

      <EnSection id="tips" title="Tips for your visit">
        <ul className="mt-3 list-disc space-y-1.5 pl-5 text-[14px] leading-[1.8] text-ink-soft">
          <li>Check closed days before you travel: Omiya closes on Thursdays, Shunkaen on Mondays, and all three close over the New Year.</li>
          <li>Do not touch the trees, pots or display stands.</li>
          <li>Photo rules differ: photography is allowed at Shunkaen, but not of the main exhibits at the Omiya museum.</li>
          <li>Thinking of buying a tree? Most countries strictly limit bringing living plants home — see <Link href="/en#before-you-go" className="border-b border-ink text-ink">Can I take a bonsai home?</Link></li>
        </ul>
      </EnSection>

      <EnSection id="more" title="Plan your visit">
        <EnNextLinks
          links={[
            { href: '/en/omiya-bonsai-village', label: 'Omiya Bonsai Village guide', note: 'Getting there, the museum, the six gardens' },
            { href: '/en/exhibitions', label: 'Bonsai exhibitions 2026–2027', note: 'Taikan-ten, Gafu-ten, Kokufu-ten and more' },
            { href: '/en', label: 'Where to see bonsai in Japan', note: 'Etiquette and taking bonsai home' },
          ]}
        />
        <p className="mt-6 text-[12px] leading-[1.8] text-ink-muted">Information checked in December 2026 on each official website. Hours, fees and dates can change — please check before you go. Sources: Saitama City (omiyabonsai.jp), Shunkaen Bonsai Museum (shunkaen-bonsai.com), Showa Kinen Park (showakinen-koen.jp).</p>
      </EnSection>
    </div>
  )
}
