// Xのアーカイブ（_inbox/twitter-*）から、公式アカウント自身の投稿（RT・返信を除く）と写真を取り込む。
//   写真 → src/assets/uploads/x/<投稿ID>-<n>.webp（幅800px）
//   本文 → src/xlog-data/xlog.json（年度ごと・新しい順）。@名前とURLは消す
// DMや他人の投稿の写真は使わない。使い方: node scripts/import-x.mjs
import fs from "node:fs"; import path from "node:path"; import sharp from "sharp";
import { toSurname } from "./surname.mjs";
const inbox = "_inbox";
const dir = fs.readdirSync(inbox).find(d => d.startsWith("twitter-"));
const raw = fs.readFileSync(path.join(inbox, dir, "data", "tweets.js"), "utf8");
const arr = JSON.parse(raw.replace(/^window\.YTD\.tweets\.part0 = /, "")).map(a => a.tweet);
const mdir = path.join(inbox, dir, "data", "tweets_media");
const files = fs.readdirSync(mdir);
const outImg = "src/assets/uploads/x"; fs.mkdirSync(outImg, { recursive: true });
// 追加で苗字だけにする名前（[[フルネーム, 苗字], ...]）。名前は公開しないので Git 管理外に置く
const fullNames = fs.existsSync(path.join(inbox, "full-names.json")) ? JSON.parse(fs.readFileSync(path.join(inbox, "full-names.json"), "utf8")) : [];
const decode = s => s.replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"');
const own = arr.filter(t => !/^RT @/.test(t.full_text) && !t.in_reply_to_status_id_str);
const posts = [];
let imgN = 0, vid = 0;
for (const t of own) {
  const j = new Date(new Date(t.created_at).getTime() + 9 * 3600e3).toISOString(); // JST
  let text = decode(t.full_text).replace(/https?:\/\/t\.co\/\w+/g, "").replace(/(^|\s)@\w+/g, "$1").replace(/[ \u3000]+/g, " ").replace(/\n{3,}/g, "\n\n").trim();
  text = toSurname(text).replace(/聡悟朗/g, "部員");
  for (const [a, b] of fullNames) text = text.split(a).join(b);
  const media = t.extended_entities?.media || t.entities?.media || [];
  const img = [];
  let n = 0;
  for (const m of media) {
    if (m.type !== "photo") { vid++; continue; }
    const name = m.media_url_https.split("/").pop();
    const f = files.find(x => x === `${t.id_str}-${name}`);
    if (!f) continue;
    const dest = `${t.id_str}-${++n}.webp`;
    const p = path.join(outImg, dest);
    let info;
    if (fs.existsSync(p)) info = await sharp(p).metadata();
    else info = await sharp(path.join(mdir, f)).rotate().resize({ width: 800, withoutEnlargement: true }).webp({ quality: 66 }).toFile(p);
    img.push([dest, info.width, info.height]); imgN++;
  }
  if (!text && !img.length) continue;
  if (/部員紹介/.test(text)) continue; // 個人の学科・性格などを含むため載せない
  posts.push({ id: t.id_str, d: j.slice(0, 10), h: j.slice(11, 16), text, img });
}
posts.sort((a, b) => (b.d + b.h).localeCompare(a.d + a.h));
const fyOf = d => { const y = +d.slice(0, 4), m = +d.slice(5, 7); return m >= 4 ? y : y - 1; };
const groups = new Map();
for (const p of posts) { const fy = fyOf(p.d); if (!groups.has(fy)) groups.set(fy, []); groups.get(fy).push(p); }
const out = [...groups.entries()].sort((a, b) => b[0] - a[0]).map(([fy, ps]) => ({ fy, label: `${fy}年度`, posts: ps }));
fs.mkdirSync("src/xlog-data",{recursive:true});fs.writeFileSync("src/xlog-data/xlog.json", JSON.stringify(out));
console.log("posts", posts.length, "photos", imgN, "videos skipped", vid, "years", out.map(g => `${g.fy}:${g.posts.length}`).join(" "));
