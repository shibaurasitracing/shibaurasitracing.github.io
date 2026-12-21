// 公開前チェック。
//   npm run check          … 未確定の項目・未設定の項目を一覧する（情報表示のみ。失敗はしない）
//   npm run check:images   … 写真の大きさを検査する（大きすぎると失敗。CI で使う）
import fs from "node:fs";
import path from "node:path";
import { load } from "js-yaml";

const root = path.resolve(import.meta.dirname, "..");
const data = (name) => load(fs.readFileSync(path.join(root, "src/_data", name), "utf8")) ?? {};
const imagesOnly = process.argv.includes("--images-only");

const FAIL_MB = 10; // これを超えると失敗
const WARN_MB = 2; //  これを超えると警告

// ---- 写真の検査 ----
function checkImages() {
  const dir = path.join(root, "src/assets/uploads");
  let failed = false;
  const walk = (d) => {
    if (!fs.existsSync(d)) return;
    for (const e of fs.readdirSync(d, { withFileTypes: true })) {
      const p = path.join(d, e.name);
      if (e.isDirectory()) walk(p);
      else if (/\.(jpe?g|png|webp|gif|avif)$/i.test(e.name)) {
        const mb = fs.statSync(p).size / 1024 / 1024;
        const rel = path.relative(root, p);
        if (mb > FAIL_MB) {
          console.error(`NG  ${rel} は ${mb.toFixed(1)}MB です。${FAIL_MB}MB 以下に縮小してください（長辺1600px・WebP が目安）。`);
          failed = true;
        } else if (mb > WARN_MB) {
          console.warn(`注意 ${rel} は ${mb.toFixed(1)}MB です。縮小をおすすめします。`);
        }
      }
    }
  };
  walk(dir);
  return !failed;
}

if (imagesOnly) {
  const ok = checkImages();
  if (ok) console.log("写真のサイズ: OK");
  process.exit(ok ? 0 : 1);
}

// ---- 公開前の確認事項 ----
const site = data("site.yml");
const lines = [];
const add = (kind, msg) => lines.push(`${kind}  ${msg}`);

if (site.noindex) add("設定", "site.yml の noindex が true です（検索エンジンに載りません）。公開の準備ができたら false に。");
if (!site.url) add("設定", "site.yml の url が空です（sitemap.xml・OGP に必要）。");
if (!site.contact?.email) add("設定", "部の共有メールアドレス（contact.email）が空です。");
if (!site.forms?.join_url) add("設定", "入部希望フォームのURL（forms.join_url）が空です。");
// 協賛は部内で議論中のため非公開（2026-12-21）。再開するときはこの行の // を外す
// if (!site.forms?.sponsor_url) add("設定", "協賛お問い合わせフォームのURL（forms.sponsor_url）が空です。");
if (!site.embeds?.instagram_html) add("設定", "Behold の埋め込みコード（embeds.instagram_html）が空です。");
if (!site.embeds?.pv_youtube_id) add("設定", "紹介PVのYouTube動画ID（embeds.pv_youtube_id）が空です。PV欄は公開サイトに出ません。");
if (!site.sns?.youtube) add("設定", "YouTubeチャンネルURL（sns.youtube）が空です。");

const home = data("home.yml");
if (!home.hero?.image) add("写真", "トップ写真（home.yml の hero.image）が未設定です。");
(home.blocks ?? []).forEach((b) => !b.photo && add("写真", `ホームの「${b.title}」ブロックの写真が未設定です。`));

for (const f of data("about.yml").facts ?? []) f.todo && add("要確認", `部について／${f.label}: ${f.todo}`);
for (const r of data("results.yml").items ?? []) {
  if (r.draft) add("非公開", `大会実績 ${r.year} ${r.event} ${r.category ?? ""}（draft）${r.todo ? "：" + r.todo : ""}`);
  else if (r.todo) add("要確認", `大会実績 ${r.year} ${r.event}: ${r.todo}`);
}
for (const c of data("cars.yml").items ?? []) {
  if (c.draft) add("非公開", `車両 ${c.maker} ${c.name}（draft）${c.todo ? "：" + c.todo : ""}`);
  else if (!c.photo && c.status !== "retired") add("写真", `車両 ${c.maker} ${c.name} の写真が未設定です。`);
}
// 新入生・日程・OB/OGのひな形に残っている「todo」の数（公開前に埋める）
const countTodo = (o) => (o && typeof o === "object" ? Object.entries(o).reduce((n, [k, v]) => n + (k.endsWith("todo") && v ? 1 : 0) + countTodo(v), 0) : 0);
for (const [f, label] of [["fresh.yml", "新入生の方へ"], ["schedule.yml", "日程"], ["obog.yml", "OB・OGの方へ"]]) {
  const n = countTodo(data(f));
  if (n) add("要確認", `${label}: 未入力の項目（todo）が ${n} 件あります。`);
}
const sp = data("sponsors.yml");
for (const s of sp.stats ?? []) !s.value && add("要確認", `協賛／活動の規模「${s.label}」の数字が空です（公開サイトには出ません）。`);
for (const p of sp.plans ?? []) p.todo && add("要確認", `協賛プラン「${p.title}」: ${p.todo}`);
if (!sp.logos?.length) add("情報", "協賛企業ロゴが0件です（公開サイトには欄を出しません）。");

console.log("=== 公開前チェック（情報表示） ===");
console.log(lines.length ? lines.join("\n") : "未確定の項目はありません。");
console.log("");
const imgOk = checkImages();
if (imgOk) console.log("写真のサイズ: OK");
process.exit(imgOk ? 0 : 1);
