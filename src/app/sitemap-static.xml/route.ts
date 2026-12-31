import eventData from '@/data/event-updates.json'
import { SELECTIONS } from '@/lib/selections'
import { SHOP_CATEGORIES } from '@/lib/shop-categories'
import { indexableBandPages } from '@/lib/price-bands'
import { giftPages } from '@/lib/species-gift'
import { OSUSUME_THEMES } from '@/lib/osusume'
import { getCatalogProducts } from '@/lib/catalog-data'
import { ZUKAN_ENTRIES } from '@/lib/zukan'
import { SHOJO } from '@/lib/shojo'
import { getGardenList } from '@/lib/gardens-list'
import { prefectureSlug } from '@/lib/prefectures'
import { baseUrl, SITEMAP_CONFIG, createSitemapResponse, generateXmlHeader, generateXmlFooter, generateUrlElement } from '@/lib/sitemap-utils'
import { eventHref } from '@/lib/event-url'

export const revalidate = 3600

export async function GET() {
  try {
    const config = SITEMAP_CONFIG.static
    // 盆栽園のある都道府県のまとめページ（/gardens/area/〇〇）
    const areaSlugs = Array.from(new Set((await getGardenList()).map(g => (g.prefecture ? prefectureSlug(g.prefecture) : undefined)).filter((s): s is string => Boolean(s))))

    const staticPages = [
      {
        url: `${baseUrl}/`,
        lastMod: new Date().toISOString().split('T')[0],
        changeFreq: 'weekly',
        priority: 1.0
      },
      {
        url: `${baseUrl}/products`,
        lastMod: new Date().toISOString().split('T')[0],
        changeFreq: 'daily',
        priority: 0.9
      },
      {
        url: `${baseUrl}/guides`,
        lastMod: new Date().toISOString().split('T')[0],
        changeFreq: 'daily',
        priority: 0.9
      },
      ...SHOP_CATEGORIES.map(category => ({
        url: `${baseUrl}/products/category/${category.slug}`,
        lastMod: new Date().toISOString().split('T')[0],
        changeFreq: 'daily',
        priority: 0.8
      })),
      ...giftPages(await getCatalogProducts()).map(slug => ({
        url: `${baseUrl}/products/category/${slug}/gift`,
        lastMod: new Date().toISOString().split('T')[0],
        changeFreq: 'weekly',
        priority: 0.7
      })),
      ...indexableBandPages(await getCatalogProducts()).map(page => ({
        url: `${baseUrl}/products/category/${page.slug}/${page.band}`,
        lastMod: new Date().toISOString().split('T')[0],
        changeFreq: 'weekly',
        priority: 0.7
      })),
      {
        url: `${baseUrl}/events`,
        lastMod: new Date().toISOString().split('T')[0],
        changeFreq: 'weekly',
        priority: 0.7
      },
      {
        url: `${baseUrl}/events/this-weekend`,
        lastMod: new Date().toISOString().split('T')[0],
        changeFreq: 'daily',
        priority: 0.8
      },
      {
        url: `${baseUrl}/events/autumn-winter-2026`,
        lastMod: new Date().toISOString().split('T')[0],
        changeFreq: 'weekly',
        priority: 0.8
      },
      ...(eventData.inserts as { slug: string }[]).map(event => ({
        url: `${baseUrl}${eventHref(event.slug)}`,
        lastMod: eventData.verifiedAt || new Date().toISOString().split('T')[0],
        changeFreq: 'weekly',
        priority: 0.6
      })),
      // 選ぶ・育てる道具
      ...['/okurimono', '/kumiawase', '/nedan', '/furusato', '/furusato/hasami', '/furusato/kokedama', '/furusato/bonsai', '/sale', '/chosa', '/chosa/taiken-ryokin', '/chosa/bonsai-ten', '/shitsunai', '/gardens/omiya-bonsai-village', '/gardens/shops', '/taiken', '/en', '/en/omiya-bonsai-village', '/en/bonsai-museums-tokyo', '/en/exhibitions', '/osusume', ...OSUSUME_THEMES.map(t => `/osusume/${t.slug}`), '/soroeru', '/teire', '/shojo', '/hajimete', '/zukan', '/note'].map(path => ({
        url: `${baseUrl}${path}`,
        lastMod: new Date().toISOString().split('T')[0],
        changeFreq: 'weekly',
        priority: 0.8
      })),
      ...Array.from({ length: 12 }, (_, i) => ({
        url: `${baseUrl}/teire/${i + 1}`,
        lastMod: new Date().toISOString().split('T')[0],
        changeFreq: 'monthly',
        priority: 0.7
      })),
      ...SHOJO.map(entry => ({
        url: `${baseUrl}/shojo/${entry.slug}`,
        lastMod: new Date().toISOString().split('T')[0],
        changeFreq: 'monthly',
        priority: 0.7
      })),
      ...ZUKAN_ENTRIES.map(entry => ({
        url: `${baseUrl}/zukan/${entry.slug}`,
        lastMod: new Date().toISOString().split('T')[0],
        changeFreq: 'monthly',
        priority: 0.6
      })),
      {
        url: `${baseUrl}/shindan`,
        lastMod: new Date().toISOString().split('T')[0],
        changeFreq: 'weekly',
        priority: 0.8
      },
      {
        url: `${baseUrl}/selection`,
        lastMod: new Date().toISOString().split('T')[0],
        changeFreq: 'weekly',
        priority: 0.8
      },
      ...SELECTIONS.map(selection => ({
        url: `${baseUrl}/selection/${selection.slug}`,
        lastMod: new Date().toISOString().split('T')[0],
        changeFreq: 'weekly',
        priority: 0.9
      })),
      {
        url: `${baseUrl}/gardens`,
        lastMod: new Date().toISOString().split('T')[0],
        changeFreq: 'weekly',
        priority: 0.8
      },
      ...areaSlugs.map(slug => ({
        url: `${baseUrl}/gardens/area/${slug}`,
        lastMod: new Date().toISOString().split('T')[0],
        changeFreq: 'weekly',
        priority: 0.7
      })),
      {
        url: `${baseUrl}/gardens/owners`,
        lastMod: '2026-10-18',
        changeFreq: 'monthly',
        priority: 0.4
      },
      {
        url: `${baseUrl}/about`,
        lastMod: new Date('2026-06-15').toISOString().split('T')[0],
        changeFreq: 'monthly',
        priority: 0.5
      },
      {
        url: `${baseUrl}/contact`,
        lastMod: new Date().toISOString().split('T')[0],
        changeFreq: 'monthly',
        priority: 0.5
      },
      {
        url: `${baseUrl}/faq`,
        lastMod: new Date().toISOString().split('T')[0],
        changeFreq: 'monthly',
        priority: 0.5
      },
      {
        url: `${baseUrl}/privacy`,
        lastMod: new Date('2024-01-01').toISOString().split('T')[0],
        changeFreq: 'monthly',
        priority: 0.3
      },
      {
        url: `${baseUrl}/terms`,
        lastMod: new Date('2024-01-01').toISOString().split('T')[0],
        changeFreq: 'monthly',
        priority: 0.3
      }
    ]

    const xmlContent = `${generateXmlHeader()}${staticPages.map(page =>
      generateUrlElement(page.url, page.lastMod, page.changeFreq, page.priority)
    ).join('')}
${generateXmlFooter()}`

    return createSitemapResponse(xmlContent, 'static')

  } catch (error) {
    console.error('Static sitemap generation error:', error)

    // 最小限の静的サイトマップを返す
    const fallbackXml = `${generateXmlHeader()}${generateUrlElement(`${baseUrl}/`, new Date().toISOString().split('T')[0], 'weekly', 1.0)}
${generateXmlFooter()}`

    return createSitemapResponse(fallbackXml, 'static')
  }
}