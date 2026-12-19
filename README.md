# SIT-R ホームページ（芝浦工業大学体育会自動車部 / SCUDERIA S.I.T.）

GitHub Pages で公開する公式サイトです。経緯と決定事項は [HANDOFF.md](HANDOFF.md)、制作ルールは [CLAUDE.md](CLAUDE.md) にあります。
`site/index.html` はデザイン試作版（原本）で、本番サイトのソースではありません。触らずに残してください。

> この README は土台づくり（フェーズ1）時点のものです。公開後の運用手順は、実際に公開してから確定して書き足します（★の項目）。

## 1. 内容を更新する人へ（Gitは使いません）

1. `サイトURL/admin/` を開く
2. ログインする（★ログイン方法は下の「初回セットアップ」で決めたもの）
3. 左のメニューから編集したいところを選ぶ

| 変えたいこと | 管理画面の場所 |
|---|---|
| 部名・SNS・メール・フォームのURL・Instagram埋め込み・PV | ページの内容 → サイト設定 |
| ホームの文章・トップ写真 | ページの内容 → ホーム |
| 「部について」の文章・概要表 | ページの内容 → 部について |
| 大会実績を足す・直す | 大会実績 |
| 部の競技車両 | 競技車両 |
| 新入生の方へ／日程／OB・OGの方へ | ひな形です。「要確認メモ」の欄が残っている項目を埋める |
| 活動報告 | 記事を1本ずつ追加（日付・種類・写真・本文） |
| 協賛のあいさつ・プラン・企業ロゴ | ページの内容 → 協賛のお願い |
| 入部希望の案内文 | ページの内容 → 入部希望 |

**守ること**

- **部員紹介は、名前を出さずに「愛車の写真」だけで紹介します**（2026-12-19 決定）。入学年度別で、新しい年度が上に並びます。個人名・顔写真・学籍番号・住所・個人のSNS・ナンバープレートは載せません。写真のナンバーは隠してください。
- **このサイトの中身は誰でも読めます**（GitHub Pages の無料枠はリポジトリが公開のため）。同意のない個人情報や、元データ（Xのアーカイブなど）はアップロードしないでください。
- 確認が取れていない内容は書かない。「下書き」にチェックを入れておくと公開されません。
- 写真は管理画面からアップロードすると、自動で WebP・長辺1600px以内に縮小されます。

## 2. 公開前に必ず確認する（`npm run check`）

```powershell
npm run check
```

未設定・未確認の項目の一覧が出ます（メールアドレス、フォームURL、写真、確認待ちの実績など）。
公開してよい状態になったら、管理画面「サイト設定」で次の2つを設定します。

- **公開URL**を入れる（`sitemap.xml` と SNS共有時の表示に使います）
- **「検索エンジンに載せない」のチェックを外す**（外すまでは検索結果に出ません）

## 3. 手元でサイトを動かす（Claude Code や開発者向け）

Node.js 20 以上が必要です。

```powershell
npm install
npm run dev      # http://localhost:8080 で確認。「要確認」タグや下書きも表示される
npm run build    # 公開用の出力（_site/）。タグも下書きも出ない
npm run check    # 公開前チェック
```

- **開発用の画面（`npm run dev`）だけ**、オレンジの「要確認」タグ、青の「管理画面で編集可」タグ、下書き、掲載同意のない部員が表示されます。**公開用（`npm run build` / GitHub Actions）では一切出ません。**
- Git Bash で `PATH_PREFIX=/xxx/ npm run build` のように `/` で始まる値を渡すと、Windows のパスに書き換えられます。ローカルでは `PATH_PREFIX` を指定しないでください（GitHub Actions が自動で設定します）。

### 構成

```
src/
  _data/         編集される内容はすべてここ（YAML）。HTMLに直書きしない
  _includes/     共通レイアウト（base.njk）・写真ボックス
  assets/css/    style.css = 試作版そのまま ／ extra.css = 本番化で足した最小限の指定 ／ theme-b.css = Plan B（2026-12 のUI刷新）の見た目
  assets/js/     nav.js = スマホの全画面メニュー
  assets/uploads/ 管理画面からアップロードした写真
  admin/         管理画面（Sveltia CMS）。config.yml が編集項目の定義
  *.njk          各ページ（index / about / results / members / fresh / schedule / report / obog / support / join / contact）。活動報告の記事は `posts/*.md`
scripts/check.mjs   公開前チェック・写真サイズ検査
.github/workflows/deploy.yml   main に push → ビルド → GitHub Pages
_inbox/          Xアーカイブや元写真の置き場。Git管理外（.gitignore）
```

**公開サイト（`https://shibaurasitracing.github.io/`）は Plan B のデザイン**です（2026-12-19 に確定。灰色の背景・丸いメニュー・白い角丸カード。日本語は明朝 Shippori Mincho、英字は Bebas Neue / Montserrat、文字は一回り大きめ）。内輪用に、旧デザインの Plan A（`…/planA/`）、Plan B 単体（`…/planB/`）、2案を並べて見る比較ページ（`…/compare/`）も一緒に出力しますが、どこからもリンクせず、検索にも出ません（右下に「Plan A」の札が出るのはこの内輪用ページだけ）。投票機能は 2026-12-19 に廃止しました（投票API `SIT-R-Vote` は不要になったので Vercel のプロジェクト `sit-r-vote` は削除してよい）。文章・写真・データは全案で共通で、管理画面で直すと全案に反映されます。見た目を変えるときは `theme-b.css` に書いてください（`style.css` は試作版のまま直しません）。ローカルでは `npm run dev`（B）／`npm run dev:A`／`npm run dev:hub`。案を足す（Plan C）には `hub/_data/plans.json` に1件足して `theme-c.css` を作ります（詳細は CLAUDE.md）。

## 4. 初回セットアップ

**2026-12-13 時点の状態**：部の GitHub アカウント `shibaurasitracing` のリポジトリ `shibaurasitracing/shibaurasitracing.github.io`（公開）に push 済みで、GitHub Pages で `https://shibaurasitracing.github.io/` に公開されています（`noindex` のため検索には載りません）。未了は下の 4〜6 です。1〜3 は完了。Organization に移す場合は、移したあと `src/admin/config.yml` の `repo:` を書き換えてください。

1. **GitHub**：部の共有メールでアカウントを作り、Organization を作る（管理者は2〜3人）。Organization 内に**公開**リポジトリを作る。
2. このフォルダの中身をそのリポジトリに push する（`node_modules/`、`_site/`、`_inbox/` は `.gitignore` で除外済み）。
3. リポジトリの **Settings → Pages → Source** を **GitHub Actions** にする。以後、`main` への push で自動公開されます。
4. `src/admin/config.yml` の `repo: YOUR-ORG/リポジトリ名` を、実際の「組織名/リポジトリ名」に書き換える。
5. **管理画面のログイン方法を決める**（GitHub Pages には裏側のサーバーがないため）。
   - **A. アクセストークン方式（簡単・中継サーバー不要）**：ログイン画面で「アクセストークンを使用してログイン」を選び、GitHub の Fine-grained personal access token（対象はこのリポジトリのみ、Contents: Read and write）を貼る。編集者は GitHub アカウントとリポジトリへの書き込み権限が必要。
   - **B. 「GitHubでログイン」方式（後輩に優しい）**：GitHub OAuth App を作り、認証の中継（Sveltia CMS Authenticator を Cloudflare Workers に置く）を立てて、そのURLを `config.yml` の `backend.base_url` に入れる。
6. 独自ドメインを使う場合は、Pages の設定でドメインを登録する。使わない場合は何もしなくてよい（`https://組織名.github.io/リポジトリ名/` で動きます）。

## 5. 外部サービス

| 何 | どこを設定するか |
|---|---|
| Instagram写真欄（Behold） | Behold の管理画面でコピーした埋め込みコードを、サイト設定「Behold の埋め込みコード」に貼る（★未設定） |
| 紹介PV | YouTube の動画ID を、サイト設定「紹介PVのYouTube動画ID」に入れる（★未設定） |
| 入部希望・協賛フォーム | Google フォームのURLを、サイト設定に入れる。未設定の間は「準備中」と表示される（★未設定） |
| X | リンクのみ（APIは使わない） |

Behold の再連携の手順、アカウント管理のルールは [HANDOFF.md](HANDOFF.md) の 1-3 と 3 を参照してください。

## 6. アカウント管理（旧サイトの二の舞を防ぐ）

GitHub・Instagram・Facebookページ・Behold・Google フォームはすべて部の共有メールで登録し、管理者は2〜3人にします。ログイン情報と2段階認証のバックアップコードは、担当全員が見られる場所に保管します。担当交代のときは HANDOFF.md とこの README を渡してください。


## 旧ホームページ(Wix)からの移行（2026-12-13）

旧サイト sit-syabu.wixsite.com/home の内容と写真を、同じ構造（ホーム／Q&A／車両／部について／部員／大会／写真／リンク／お問い合わせ）で移しました。

- ページ：`/cars/`（現役・引退・さらに昔の車両と、各車の個別ページ）、`/photos/`、`/faq/`、`/license/`、`/competitions/`、`/links/`。部員は `/members/`。
- 写真は `src/assets/uploads/`（WebP）。元データはローカルの `_inbox/wix-site/images/`（Git 管理外）。
- 引退車両は新飯田さんが sit-r-inside にまとめた「歴代活躍車両」から移したもの。
- 旧サイトの部員名簿（2016〜2019年度入学）は、本人の同意が取れるまで載せていません（`_inbox/wix-site/html/` にだけ保存）。
- 旧サイトの Staff Only（パスワード付き）は、内部ページとして別途LINEで周知済みのため、新サイトには載せません（リンクも置いていません）。
