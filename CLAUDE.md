# CLAUDE.md — SIT-R ホームページ

芝浦工業大学体育会自動車部（SIT-R／SCUDERIA S.I.T.）の公式サイト。経緯・決定事項・TODOは HANDOFF.md を必ず先に読むこと。

## 前提
- デザイン: 2026-12-18 に全体UIを刷新（参考 jillion.co.jp。灰色背景 #E3E3E3、文字 #1C1C1C、見出し Bebas Neue、本文 Noto Sans JP、メニュー等 Montserrat、白い角丸カード）。ライトテーマのみ
  - 刷新後のCSSは `src/assets/css/theme.css`（style.css・extra.css の上に重ねる）。メニュー開閉は `src/assets/js/nav.js`
  - 旧デザイン（`site/index.html` の試作版そのまま：#F7F7F7、明朝 Shippori Mincho、EB Garamond）は Git タグ `design-v1` と `site/index.html` に残してある。戻すときは base.njk の theme.css 読み込みを外す（ヘッダー・フッターのマークアップも変わっているので、完全に戻すなら `git checkout design-v1 -- src`）
  - 左上・右下の装飾マーク（参考サイトの「J」）は入れない（ユーザー指定）
- 公開先は GitHub Pages。後輩が Git を使わず管理画面（Sveltia/Decap CMS）から更新できること
- 編集される情報（部について、大会実績、競技車両、部員紹介、協賛企業）はデータファイルに分け、HTMLに直書きしない
- 試作版の「要確認」タグ（.todo）は未確定情報。推測で埋めない
- 部員紹介は本人の同意がある人だけ。個人情報（学籍番号、住所、個人SNS、ナンバープレート）は載せない
- 写真は圧縮（WebP、長辺1600px程度）してからリポジトリに入れる。動画はYouTube埋め込み

## 外部サービス
- Instagram @sit_racing：Behold で写真欄表示、JSONフィードで大会実績を自動追加（`#SITR大会結果`、公開前に人が確認）
- X @SIT_R：リンクと投稿の埋め込みのみ（APIは使わない）
- フォーム：Googleフォーム
- アカウントはすべて部の共有メール名義、管理者2〜3人

## 構成とコマンド（2026-12-07 土台づくり済み）
- 静的サイトジェネレーター Eleventy 3（`eleventy.config.js`）＋ 管理画面 Sveltia CMS（`src/admin/config.yml`）。詳細は README.md
- 編集される内容は `src/_data/*.yml`。ページは `src/*.njk`。CSS は `src/assets/css/style.css`（試作版そのまま・直さない）・`extra.css`（追加分）・`theme.css`（2026-12 刷新の見た目。見た目の変更はここ）
- `npm run dev`（要確認タグ・下書きも表示）／ `npm run build`（公開用。タグ・下書き・同意のない部員は出ない）／ `npm run check`（公開前チェック）
- 未確定の項目は、データに `todo:`（開発画面だけにタグ表示）や `draft: true`（公開サイトに出さない）を付けて管理する。推測で埋めない
- 管理画面の項目を変えたら `src/admin/config.yml` も同じ形に直す（データと config.yml の項目名を一致させる）
- 公開サイトは `site.yml` の `noindex: true` の間は検索に載らない。公開準備ができたら false にして `url` を入れる
- リポジトリは公開（GitHub Pages 無料枠の条件）。同意のない個人情報・元データは入れない（元データは `_inbox/`、Git管理外）
