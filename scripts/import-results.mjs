// Instagram(@sit_racing) の投稿から「#SITR大会結果」の投稿だけを読み取り、
// 大会実績(src/_data/results.yml)に「下書き」として追加する。
//
//   node scripts/import-results.mjs            Beholdのフィードを取得して追加
//   node scripts/import-results.mjs --file x.json   手元のJSONで試す（動作確認用）
//   node scripts/import-results.mjs --dry      書き込まずに結果だけ表示
//
// 投稿の型:
//   #SITR大会結果
//   大会：全日本学生ジムカーナ選手権大会
//   男子団体：優勝
//   男子個人：1位 神永、4位 保坂、6位 高橋
//
// 選手名は公開リポジトリに残さない（同意が必要なため）。順位だけを取り込む。
// 追加した行は draft: true（公開サイトに出ない）。管理画面で確認して下書きを外すと公開される。
import fs from "node:fs";
import path from "node:path";
import { load } from "js-yaml";

const ROOT = path.resolve(import.meta.dirname, "..");
const RESULTS = path.join(ROOT, "src/_data/results.yml");
const TAG = /[#＃]SITR大会結果/;

const args = process.argv.slice(2);
const dry = args.includes("--dry");
const fileArg = args.includes("--file") ? args[args.indexOf("--file") + 1] : null;

function feedUrl() {
  if (process.env.BEHOLD_FEED_URL) return process.env.BEHOLD_FEED_URL;
  const site = load(fs.readFileSync(path.join(ROOT, "src/_data/site.yml"), "utf8"));
  return site?.embeds?.behold_feed_url || "";
}

// 年度: 4月始まり（1〜3月は前の年の年度）
function fiscalYear(iso) {
  const d = new Date(iso);
  const y = d.getUTCFullYear();
  const m = d.getUTCMonth() + 1;
  return String(m >= 4 ? y : y - 1);
}

// 「1位 神永、4位 保坂」→「1位・4位」。名前は落として順位だけ残す
function stripNames(v) {
  const parts = v.split(/[、，,／/・]/).map((s) => s.trim()).filter(Boolean);
  const kept = parts.map((p) => p.split(/\s+/)[0]);
  const hadNames = parts.some((p) => /\s/.test(p));
  return { text: kept.join("・"), hadNames };
}

export function parseCaption(caption) {
  const lines = caption.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  let event = "";
  const rows = [];
  let hadNames = false;
  for (const line of lines) {
    if (TAG.test(line) && line.replace(TAG, "").trim() === "") continue;
    const m = /^([^：:]+)[：:]\s*(.+)$/.exec(line);
    if (!m) continue;
    const key = m[1].trim();
    const val = m[2].trim();
    if (key === "大会") event = val;
    else if (/^[^#＃]/.test(key)) {
      const s = stripNames(val);
      hadNames ||= s.hadNames;
      rows.push({ category: key, result: s.text });
    }
  }
  return { event, rows, hadNames };
}

async function loadPosts() {
  if (fileArg) return JSON.parse(fs.readFileSync(fileArg, "utf8")).posts;
  const url = feedUrl();
  if (!url) throw new Error("Beholdのフィードのアドレスがありません（site.yml の embeds.behold_feed_url か環境変数 BEHOLD_FEED_URL）");
  const res = await fetch(url);
  if (!res.ok) throw new Error("フィードを取得できません: " + res.status);
  return (await res.json()).posts;
}

async function main() {
  const text = fs.readFileSync(RESULTS, "utf8");
  const existing = load(text)?.items || [];
  const known = new Set(existing.map((i) => i.post).filter(Boolean));

  const posts = await loadPosts();
  const added = [];
  for (const p of posts) {
    if (!TAG.test(p.caption || "")) continue;
    if (known.has(p.permalink)) continue;
    const { event, rows, hadNames } = parseCaption(p.caption);
    if (!event || !rows.length) {
      console.log("読み取れない投稿（型と違う）: " + p.permalink);
      continue;
    }
    const year = fiscalYear(p.timestamp);
    for (const r of rows) {
      added.push({
        year, event, category: r.category, result: r.result, source: "instagram", post: p.permalink, draft: true,
        todo: "Instagramから自動追加。内容と年度を確認して、下書きを外す。" + (hadNames ? "選手名は載せていません（同意を得てから追加）。" : ""),
      });
    }
  }

  if (!added.length) {
    console.log("追加する投稿はありません。");
    return;
  }

  const q = (s) => JSON.stringify(s);
  const block = added
    .map((i) => `  - year: ${q(i.year)}\n    event: ${i.event}\n    category: ${i.category}\n    result: ${i.result}\n    source: instagram\n    post: ${i.post}\n    draft: true\n    todo: ${i.todo}\n`)
    .join("");
  console.log(block);
  if (dry) return;
  fs.writeFileSync(RESULTS, text.replace(/^items:\r?\n/m, "items:\n" + block));
  console.log(`${added.length}行を下書きとして追加しました。`);
}

main().catch((e) => {
  console.error(e.message);
  process.exitCode = 1;
});
