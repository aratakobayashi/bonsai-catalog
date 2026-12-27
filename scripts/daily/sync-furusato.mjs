// 楽天ふるさと納税の「盆栽」の返礼品を、楽天の商品検索APIで取ってきて src/data/furusato-bonsai.json に書く（/furusato のページで使う）
// daily-sync（5日に1回）から呼ぶ。キーはログに出さない。取れた件数が少ないときは、前のデータを残して終わる
import { readFileSync, writeFileSync } from 'fs'

const API = 'https://openapi.rakuten.co.jp/ichibams/api/IchibaItem/Search/20260701'
const SITE = 'https://www.bonsai-collection.com'
const OUT = 'src/data/furusato-bonsai.json'
const MIN_ITEMS = 30
const { RAKUTEN_APP_ID: applicationId, RAKUTEN_ACCESS_KEY: accessKey, RAKUTEN_AFFILIATE_ID: affiliateId } = process.env
if (!applicationId || !accessKey) { console.log('楽天のキーが未登録のため、ふるさと納税の返礼品の更新を省きます'); process.exit(0) }
const secrets = [applicationId, accessKey, affiliateId].filter(Boolean)
const redact = s => secrets.reduce((t, k) => t.split(k).join('***'), String(s))
const sleep = ms => new Promise(r => setTimeout(r, ms))

// 楽天ふるさと納税の店（自治体）の店舗コードは「f」＋地方公共団体コード6桁で始まる（例：f372013-takamatsu）
const isFurusato = shop => /^f\d{6}/.test(shop)

// 盆栽と関係の薄いもの（雑貨・工芸品・観葉植物だけのもの・資材など）
const EXCLUDE = /ビール|ディフューザー|アロマ|プリザーブド|造花|フェイク|人工|ポスター|Tシャツ|手ぬぐい|ステッカー|キーホルダー|日本酒|焼酎|せんべい|タオル|アクセサリー|ピアス|置物|フィギュア|カレンダー|ハーバリウム|キャンドル|ランプ|塊根|コーデックス|パキプス|ウンベラータ|多肉|サボテン|胡蝶蘭|万年青|テラリウム|水草|流木|鹿沼土|クヌギ炭|天然苔|スナゴケ|雑貨|TABI CHA|花台|平卓|ドライ盆栽|ボトルガーデン|ガラス|純金|工芸品|NFT|洗面|芝生|雑草|とげ抜き|爪切|アラミド|生け花|池ノ坊|華道/
const TOOL = /鋏|はさみ|ハサミ|ニッパ|ヤットコ|針金|ピンセット|又枝切|根切|コブ切|根かき|根掻き|作業台|神舎利|神八床|皮むき|ベンリール/
const TREE = /松|梅|桜|さくら|サクラ|もみじ|紅葉|楓|真柏|さつき|皐月|藤|椿|柿|寄せ|姫りんご|リンゴ|りんご|樹齢|年生|ケヤキ|欅|ボケ|木瓜|ピラカンサ|南天|ガジュマル|オリーブ|桧|ヒノキ|杉|イチョウ|ツツジ|山椒|ニレ|楡|シノブ|ミニ盆栽|小品|盆景|BONSAI/

export function kindOf(name) {
  const n = name.replace(/【ふるさと納税】/g, '')
  if (EXCLUDE.test(n)) return null
  if (/チケット|ギフト券|商品券|クーポン|体験|ワークショップ|利用券/.test(n) && /盆栽|苔玉/.test(n)) return 'ticket'
  if (TOOL.test(n) && /盆栽|又枝切|根切|コブ切|芽切|さつき鋏|サツキ鋏|神八床|神舎利/.test(n)) return 'tool'
  if (/キット/.test(n) && /盆栽/.test(n)) return 'kit'
  if (/苔玉|こけ玉|コケダマ/.test(n)) return 'kokedama'
  if (/植木鉢|盆栽鉢|盆器|作家鉢/.test(n) && !/(松|梅|桜|もみじ|真柏|さつき)(の)?盆栽|盆栽\s*(松|梅|桜|もみじ|真柏)/.test(n)) return 'pot'
  if (/盆栽|ぼんさい|ボンサイ|盆景|BONSAI/.test(n) && TREE.test(n)) return 'tree'
  return null
}

const cleanName = name => name.replace(/【ふるさと納税】/g, '').replace(/\s+/g, ' ').trim().slice(0, 90)
const thumb = url => (url ? url.replace(/\?_ex=\d+x\d+$/, '') + '?_ex=300x300' : null)

const QUERIES = [['ふるさと納税 盆栽', 10], ['ふるさと納税 苔玉', 3], ['ふるさと納税 盆栽鉢', 2], ['ふるさと納税 盆栽 鋏', 3]]

async function main() {
  const found = new Map()
  for (const [keyword, pages] of QUERIES) {
    for (let page = 1; page <= pages; page++) {
      const q = new URLSearchParams({ applicationId, accessKey, format: 'json', formatVersion: '2', keyword, hits: '30', page: String(page), availability: '1', sort: '-reviewCount' })
      if (affiliateId) q.set('affiliateId', affiliateId)
      // 楽天の回数制限（429）は、少し待って3回まで取り直す
      let res, body
      for (let attempt = 0; attempt < 4; attempt++) {
        if (attempt > 0) await sleep(5000 * attempt)
        res = await fetch(`${API}?${q}`, { headers: { Referer: `${SITE}/`, Origin: SITE } })
        body = await res.json().catch(() => ({}))
        if (res.status !== 429) break
      }
      // 取り直しても取れなかったときは、一部だけのデータで上書きしないよう、前のデータを残して終わる
      if (!res.ok || body.errors || body.error) {
        console.log(redact(`${keyword} p${page}: ${res.status}。取得に失敗したため、前のデータを残します`))
        return
      }
      for (const it of body.Items || []) {
        const shop = it.itemCode.split(':')[0]
        const kind = isFurusato(shop) ? kindOf(it.itemName) : null
        if (!kind || found.has(it.itemCode)) continue
        found.set(it.itemCode, {
          code: it.itemCode,
          muni: it.shopName,
          name: cleanName(it.itemName),
          price: it.itemPrice,
          reviewCount: it.reviewCount ?? 0,
          reviewAverage: it.reviewAverage ?? 0,
          url: it.affiliateUrl || it.itemUrl,
          image: thumb(it.mediumImageUrls?.[0]),
          kind,
        })
      }
      if ((body.Items || []).length < 30 || page >= (body.pageCount ?? 1)) break
      await sleep(1100)
    }
    await sleep(1100)
  }
  const items = [...found.values()].sort((a, b) => b.reviewCount - a.reviewCount || a.price - b.price)
  if (items.length < MIN_ITEMS) {
    console.log(`返礼品が${items.length}件しか取れなかったため、前のデータを残します`)
    return
  }
  const prev = JSON.parse(readFileSync(OUT, 'utf8'))
  const out = { updatedAt: new Date().toISOString(), items }
  if (JSON.stringify(prev.items) === JSON.stringify(items)) { console.log('ふるさと納税の返礼品：変更なし'); return }
  writeFileSync(OUT, JSON.stringify(out, null, 1) + '\n')
  const kinds = items.reduce((m, i) => ({ ...m, [i.kind]: (m[i.kind] || 0) + 1 }), {})
  console.log(`ふるさと納税の返礼品：${items.length}件（${Object.entries(kinds).map(([k, v]) => `${k} ${v}`).join('、')}）`)
}

if (import.meta.url === `file://${process.argv[1]}`) await main()
