# CLAUDE.md — SIT-R ホームページ

芝浦工業大学体育会自動車部（SIT-R／SCUDERIA S.I.T.）の公式サイト。経緯・決定事項・TODOは HANDOFF.md を必ず先に読むこと。

## 前提
- デザインは **Plan B を公開サイト本体（直下 `/`）に採用**（2026-12-19 確定。投票は廃止）。内輪用に `/planA/`（旧デザイン）・`/planB/`（Bの単体）・`/compare/`（2案を並べて比べるページ。`hub/`）も出力する（どこからもリンクしない・noindex）。中身（文章・写真・データ）は全案で共通
  - Plan A = 旧デザイン（`site/index.html` の試作版そのまま：#F7F7F7、明朝 Shippori Mincho、EB Garamond）= `style.css` ＋ `extra.css` のみ。Plan B = それに `theme-b.css`（灰色 #E3E3E3、丸いピルのメニュー、白い角丸カード。日本語は Plan A と同じ明朝 Shippori Mincho、英字は Bebas Neue / Montserrat、文字は style.css より一回り大きい）と `nav.js` を重ねたもの。ライトテーマのみ
  - テンプレートは `plan` 変数（"A"/"B"）で分岐（`base.njk` のヘッダー・フッター・フォント、`index.njk` の冒頭、`page-title.njk`）。右下の「Plan X」札は `badge`（`PLAN_BADGE=1` の内輪用ビルドだけ）。見た目の変更は `theme-b.css`（B）／ `style.css` は直さない
  - ビルド（`scripts/build.mjs`）: `_site/` = Plan B ＋ 管理画面（`INCLUDE_ADMIN=1`）、`_site/planA/`・`_site/planB/` = 内輪用、`_site/compare/` = 比較ページ。本体の案は build.mjs の `MAIN_PLAN`
  - 案を足す（Plan C）: `hub/_data/plans.json` に1件追加 → `theme-c.css` を作り `base.njk` で `plan == "C"` のとき読み込む → 必要ならテンプレートに C の分岐。`/planC/` が自動で出る
  - 内輪用ページが要らなくなったら: `scripts/build.mjs` の `for (const p of plans)` と比較ページのビルドを消す。旧デザイン単体は Git タグ `design-v1`
  - 過去に投票機能を付けた（API `SIT-R-Vote`、別リポジトリ niida920214/sit-r-vote・非公開、Vercel team yahagi-lab-dicks、共用 Upstash の `sitrvote:` キー）が、2026-12-19 に廃止。Vercel の sit-r-vote プロジェクトは削除してよい（API の呼び出し元はもう無い）
  - 左上・右下の装飾マーク（参考サイトの「J」）は入れない（ユーザー指定）
- 公開先は GitHub Pages。後輩が Git を使わず管理画面（Sveltia/Decap CMS）から更新できること
- 編集される情報（部について、大会実績、競技車両、部員紹介、協賛企業）はデータファイルに分け、HTMLに直書きしない
- 試作版の「要確認」タグ（.todo）は未確定情報。推測で埋めない
- 部員紹介は**名前を出さず、愛車の写真だけ**（入学年度別・新しい年度が上。2026-12-19 決定）。個人情報（学籍番号、住所、個人SNS、ナンバープレート）は載せない
- 写真は圧縮（WebP、長辺1600px程度）してからリポジトリに入れる。動画はYouTube埋め込み

## 外部サービス
- Instagram @sit_racing：Behold で写真欄表示、JSONフィードで大会実績を自動追加（`#SITR大会結果`、公開前に人が確認）
- X @SIT_R：リンクと投稿の埋め込みのみ（APIは使わない）
- フォーム：Googleフォーム
- アカウントはすべて部の共有メール名義、管理者2〜3人

## 構成とコマンド（2026-12-07 土台づくり済み）
- 静的サイトジェネレーター Eleventy 3（`eleventy.config.js`）＋ 管理画面 Sveltia CMS（`src/admin/config.yml`）。詳細は README.md
- 編集される内容は `src/_data/*.yml`。ページは `src/*.njk`。CSS は `src/assets/css/style.css`（試作版そのまま・直さない）・`extra.css`（追加分・全案共通）・`theme-b.css`（Plan B の見た目）
- `npm run dev`（Plan B。`/admin/` も開ける）／ `npm run dev:A`（Plan A）／ `npm run dev:hub`（比較ページ）：要確認タグ・下書きも表示。`npm run build`（公開用。本体（B）＋ 内輪用の各案 ＋ 比較ページを `_site/` に出力。タグ・下書き・同意のない部員は出ない）／ `npm run build:one`（1案だけ素早く。環境変数 PLAN）／ `npm run check`（公開前チェック）
- 未確定の項目は、データに `todo:` や `draft: true`（公開サイトに出さない）を付けて管理する。推測で埋めない。`todo` のオレンジのタグは、開発画面と、`site.yml` が `noindex: true` の間（まだ一般公開していない間）は公開サイトにも出る（`src/_data/showTodo.js`）。`noindex: false` にすると自動で消えるので、その前に `npm run check` で残りを確認する
- ページ追加（2026-12-19）: 新入生の方へ `/fresh/`・日程 `/schedule/`・活動報告 `/report/`（`src/posts/*.md`）・OB・OGの方へ `/obog/`。いずれも早稲田・慶應の自動車部サイトを参考にしたひな形。メニューは `src/_data/nav.json`（よくある質問は /faq/ にまとめる（2026-12-23）、OB・OGは協賛ページと部員紹介ページのOB・OG欄から）
- 日程 /schedule/ は月ごとの年表（`src/schedule.njk`）。色分けは行事名の言葉で決まる：「選手権」=大会、「合宿」=合宿、「走行会・練習」=走行、ほかは行事
- ページ下の「ほかのページ」への案内は文字リンクではなく写真ボタン（`src/_includes/gocards.njk`、行き先ごとの写真と説明は `src/_data/gocards.yml`）
- 管理画面の項目を変えたら `src/admin/config.yml` も同じ形に直す（データと config.yml の項目名を一致させる）
- 公開サイトは `site.yml` の `noindex: true` の間は検索に載らない。公開準備ができたら false にして `url` を入れる
- リポジトリは公開（GitHub Pages 無料枠の条件）。同意のない個人情報・元データは入れない（元データは `_inbox/`、Git管理外）

## Drive からの写真更新（2026-12-23）
- ユーザーに「Drive の写真を反映して」と言われたら: `python scripts/drive-pull.py`（表示のみ）→ 内容をユーザーに見せる → `--apply` → 画像を1枚ずつ見てナンバープレート・顔を確認 → `npm run build` で確認 → 公開は指示があってから
- 「サイトの写真（ページ別）」内の番号付き写真は自動で差し替え（対応表 `scripts/drive-map.json`）。追加の写真・部員紹介・その他は `_inbox/drive/` に保存されるので、置き場所を決めて手で組み込む（部員紹介は名前を出さない・入学年度別）
- 同じ画像ファイルを複数ページで使っている場合は、全ページが変わる
- フォルダIDは `_inbox/drive/folder-id.txt`（Git管理外）。編集可の共有リンクなので公開リポジトリに書かない

## SITシャブログ！（2026-12-26）
- /report/ の名前は「SITシャブログ！」。Xの投稿（`src/xlog-data/xlog.json`）に、旧ブログの記事（`src/xlog-data/blog.json`、写真 `src/assets/uploads/blog/`）を年度ごとに混ぜて表示する
- `blog.json` は `python scripts/import-blog.py` が `_inbox/old-site/blog/raw` から作る（手で直さない）。ナンバーのぼかし位置は `_inbox/old-site/blog-blur.json`、氏名は名字だけにする
- 「大会ごとの報告」は `src/events-data/events.yml`。`blog: [記事番号]` の大会は旧ブログの記事、ほかは日付の範囲のXの投稿。開催日が本文にない大会は `day` を書かない（年度だけ表示）
- OB・OG名簿「元老院」は個人情報のため公開サイト・公開リポジトリ・確認用サイトに載せない（内部サイト用。`Claude team/OB・OG名簿（元老院）内部サイト用/`）

## おもひで写真館（2026-12-26）
- 写真ページ /photos/ の名前は「おもひで写真館」。旧写真館（2004〜2010年度）は `python scripts/import-omoide.py` で作る（`src/omoide-data/omoide.json`、`src/assets/uploads/omoide/`）
- 載せない写真は `_inbox/old-site/omoide-skip.json`、ナンバーのぼかしは `omoide-blur.json`。行事ごとのページは /photos/<フォルダ名>/
- 2026-12-28 に構成変更：写真館は上から「厳選shot!」（photos.yml の home。ボタンから /photos/best/ を開く）「スローガン・告知の画像」「行事ごとの写真」の3つだけ。他ページに出ている写真は写真館に重ねて貼らない。「旧ホームページ」の表記は付けない
- 2011年以降の行事は `src/_data/photoEvents.yml`（管理画面「行事ごとの写真」）。写真をまとめて足すときは `src/assets/uploads/events/<folder>/` に入れて `folder:` を書く（顔の大写し・飲み会は載せない、ナンバーはぼかす）。文字入りの画像は `photos.yml` の `slogan` にまとめる
- Googleフォトのリンクは廃止し、写真を取り込んだ（`scripts/import-gphoto.py`、元は `_inbox/gphoto/`、確認結果 `review.json`）

## 合宿の特集（2026-12-26）
- SITシャブログ！の「特集」は合宿（`src/events-data/camps.yml`、ページは /report/camp/<id>/）。大会ごとの報告は大会実績ページだけに置く。合宿があったら camps.yml の上に1行足す
- 合宿のほかに「大会・ジムカーナ・整備」の語が入った投稿を年度ごとに集めた特集も出す（`src/events-data/topics.yml`、/report/topic/<年度>-<id>/。話題はここに1行足すと増える）。記事が5件未満・写真なしの話題と、写真なしの合宿は出さない（新歓フェスだけは1件から、1〜12月で区切る）。/report/ の「そのほかの報告」一覧は廃止（2026-12-28）。管理画面の投稿は、大会・合宿・新歓の特集/大会ページから「まとめ」としてリンクされるものだけ辿れる
- 部の概要（/about/）は、本文の見出し（`###`）ごとに段を分けて写真を1枚ずつ置く。写真は `src/_data/about.yml` の `photos`（上から順）と `schedule_photo`。エンブレムは冒頭。
- 入部希望は「新入生の方へ」（/fresh/#join）に統合した（2026-12-29）。/join/ は転送だけ。メニューに「Join」は置かない（2026-12-30。入口は右上の緑のボタン）。右上の緑のボタンは4つの言葉が順に出る（`base.njk` の `.rot`、増減したら theme-b.css の `fresh-swap` の秒数と遅れも直す）
- 入部は「入部面談」（/fresh/ の流れ STEP 3、#join）。予約は部のアカウント（shibaurasitracing@gmail.com）の Google フォーム「入部希望面談 予約フォーム」で、URL は `site.yml` の `join_url`。質問の変更はフォーム側で行う。回答はフォームの「回答」タブ（個人情報なのでリポジトリに持ち込まない）
- ガレージの場所の図は `src/_includes/garage-map.njk`（大学公式の大宮キャンパスマップで位置を確認して描いた自前の略図。大学の地図画像は転載しない）
- 新入生の方へ（/fresh/）だけ、見出しの周りに緑の帯が漂う（ほかのページと区別するため）。front matter の `deco: sash` → `src/_includes/sash.njk`、見た目は theme-b.css の `.sash`
