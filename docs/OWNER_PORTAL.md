# 掲載園の管理画面（/owner）の準備と運用

盆栽園の方が、自分の園の情報・写真・商品を載せ、掲載の効果（表示回数・送客の数）を見るための画面です。
購入は園の通販サイト・電話・店頭へ案内します。当サイトは代金を預かりません。

- 管理画面：https://www.bonsai-collection.com/owner/login
- 掲載のご案内（園向けのLP）：https://www.bonsai-collection.com/gardens/owners

## 管理画面を使わずに商品を載せる（データベースの設定の前でも使える）

園の方の了承を得て、運営者が代わりに商品を載せるときは `src/data/garden-products.json` の `items` に足します（Claude に頼めます）。

- 写真は、園の方に使ってよいと確かめてから、`public/images/garden-products/<園のID>/` に置く（よそのサイトの写真を直接表示しない）
- `consentAt` に、園の方に了承していただいた日を入れる。空の商品は載らない
- 売り切れたら `in_stock` を `false` に、取り下げるときは行を消す
- 園のページの「◯◯の商品」に、管理画面で載せた商品と一緒に並ぶ。購入ボタンのクリックは、紹介レポートの数字に入る

## 最初に1回だけ行うこと（運営者）

### 1. データベースに接続する情報を GitHub に登録する（運営者・1回だけ）

1. Supabase のダッシュボードでこのサイトのプロジェクトを開き、上の「Connect」を押す
2. 「Session pooler」の接続文字列（`postgresql://postgres.xxxx:[YOUR-PASSWORD]@aws-0-ap-northeast-1.pooler.supabase.com:5432/postgres`）をコピーし、`[YOUR-PASSWORD]` をデータベースのパスワードに置き換える
   - パスワードが分からないときは「Project Settings」→「Database」→「Reset database password」で作り直せます（このサイトの表示には影響しません）
3. GitHub のリポジトリの「Settings」→「Secrets and variables」→「Actions」→「New repository secret」
   - Name：`SUPABASE_DB_URL`
   - Secret：2 の接続文字列

### 1-2. 表を作る（Claude が実行）

GitHub の Actions の「db-admin」を、作業の種類「migrate」で、次の2つのファイルを順に実行します。何度実行しても壊れません。

1. `supabase/migrations/20261125000000_owner_portal.sql`（管理画面の表）
2. `supabase/migrations/20261126000000_security_hardening.sql`（セキュリティの強化）

実行のあとは「audit」で、権限の設定を読み取って確かめます（何も変えません）。
これで、サイトでの数字の記録（園のページの表示・公式サイトへの移動など）が始まります。

### 2. だれでも登録できる状態を止める

園の方のアカウントは運営者が作るので、外からの新規登録は止めておきます。

- 「Authentication」→「Sign In / Providers」（または「Settings」）→「Allow new users to sign up」をオフ
- 「Email」のログインはオンのまま
- 「Authentication」→「Multi-Factor」（または「MFA」）で「TOTP（認証アプリ）」が有効になっていることを確かめる（標準で有効。無料）

## 園の方を管理画面に招待する

1. **アカウントを作る**：「Authentication」→「Users」→「Add user」→「Create new user」
   - メールアドレス：園のご担当者のもの
   - パスワード：仮のパスワード（8文字以上）
   - 「Auto Confirm User」にチェックを入れる
2. **園と結びつける**：GitHub の Actions の「db-admin」を、作業の種類「add-member」で、メールアドレスと園のID（その園のページのURLの `/gardens/` のあとの文字列）を入れて実行します（Claude に頼んでも構いません）。1人で複数の園を管理する場合は、園ごとに実行します。

3. **園の方に伝える**（メールなどで）
   - ログインのページ：https://www.bonsai-collection.com/owner/login
   - メールアドレスと仮のパスワード
   - 最初のログインで、スマートフォンの認証アプリ（Google Authenticator など）の登録を求められること
   - 最初のログインのあと、「アカウント」でパスワードを変えてもらう

> 最初は、あなた自身のメールアドレスでアカウントを作り、どこかの園と結びつけて、画面を一通り試すのがおすすめです。試したあとは「db-admin」の「remove-member」で結びつきを外せます。

## 2段階認証

- ログインには、パスワードに加えて、認証アプリの6桁のコードが要ります。最初のログインで認証アプリを登録し、2回目からはログインのたびにコードを入れます。
- 画面だけでなく、データベースの側でも「コードで確かめたログイン」でなければ園のデータを読めない・書けないようにしています（パスワードが漏れても、コードがなければ何もできません）。
- 機種変更などで認証アプリが使えなくなった園の方がいたら、「db-admin」の「reset-mfa」でメールアドレスを入れて実行します。次のログインで登録し直してもらいます。

## パスワードを忘れた園の方がいたとき

Supabase の標準のメール送信は、運営チームの外のアドレスにはほとんど届きません。そのため、パスワードの再発行は運営者が行います。

- 「Authentication」→「Users」→ その人の行の「…」→ パスワードを変える（または「Send password recovery」は使わない）
- 新しい仮のパスワードを園の方に伝え、ログイン後に変えてもらう

## 反映のしくみ

- 園の方が保存した内容は、データベースにすぐ保存されます。
- サイトへの反映は、毎日 0:05（日本時間）の確認で、前回の公開のあとに変更があれば作り直します（`.github/workflows/switch-rebuild.yml`）。
- 急いで反映したいときは、GitHub の Actions で `daily-sync` を `rebuild` で実行します。

## 数字について

- 園のページの表示、公式サイト・通販・体験の案内・Instagram・商品の購入先へ進んだ回数、電話・地図のボタンを、園ごと・日ごとの合計だけ記録します（個人は記録しません）。
- 「盆栽体験・盆栽教室を探す」「盆栽園・専門店から直接買う」のページから園のサイトへ進んだ回数も、その園の数字に入ります。
- 数字は Supabase の `garden_stats_daily` に入ります。運営者は SQL Editor で全園の数字を見られます。

  ```sql
  select g.name, s.metric, sum(s.count) as total
  from public.garden_stats_daily s join public.gardens g on g.id = s.garden_id
  where s.day >= current_date - 30
  group by g.name, s.metric order by total desc limit 50;
  ```

## 費用

Supabase の無料の範囲で動きます（データベース500MB、写真の置き場1GB）。写真は保存のときに長い辺1600pxに縮めるので、1枚およそ200〜400KBです。商品は1園100件まで、園の写真は6枚までに制限しています。

## セキュリティのしくみ（2026-11-26）

- **2段階認証**：データベースの側でも、認証アプリのコードで確かめたログインでなければ園のデータを読めない・書けない。
- **ログインの保管**：ログインの情報はブラウザのタブの中（sessionStorage）だけに持つ。タブを閉じる、管理画面の外へ移る、30分操作しない、のいずれかでログアウト。管理画面の外のページを開くと、広告などのスクリプトより先にログインの情報を消す。
- **外部のスクリプト**：管理画面では広告・アクセス解析を読み込まない。読み込める先を、このサイト・Supabase・フォントだけに制限（`public/_headers` の Content-Security-Policy）。ほかのサイトへの埋め込みも禁止。
- **入力の制限**：写真のURLは、このサイトの写真置き場のその園のフォルダだけ。URLは https:// か http:// から始まるものだけ。文字数の上限あり。
- **検索エンジン向けのデータ**：園の方が書いた文が入っても、`</script>` などでスクリプトが動かないように置き換えて出力（`src/lib/json-ld.ts`）。
- **記事**：記事の書き込みは運営のサービスキーだけ（ログインした人が書き換えられる設定を削除）。
- **数字の水増し対策**：同じ送り元からは、1つの園につき1日30回まで数える。
- **変更の通知**：園の方の変更はすべて記録し、毎晩0:05の確認で、直近24時間の変更を GitHub の Issue にまとめる（GitHub から通知が届く）。
- **運営者の設定（Supabase のダッシュボード）**
  - 「Authentication」→「Sign In / Providers」→「Allow new users to sign up」をオフ
  - 「Authentication」→「Policies」（または「Settings」→「Password」）→ 最低文字数を12、文字の種類（英字・数字）を必須に
