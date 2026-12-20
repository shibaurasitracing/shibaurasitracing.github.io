// Xの投稿ログ（scripts/import-x.mjs が作る src/xlog-data/xlog.json）を、年度→月ごとにまとめる。
// 写真が多いので、年度別ページは公開サイト本体のビルド（と開発サーバー）だけに作る（main が空配列なら作られない）
import fs from "node:fs";
export default function () {
  const f = "src/xlog-data/xlog.json";
  if (!fs.existsSync(f)) return { all: [], main: [] };
  const raw = JSON.parse(fs.readFileSync(f, "utf8"));
  const isMain = (process.env.INCLUDE_ADMIN === "1" || process.env.ELEVENTY_RUN_MODE === "serve") && process.env.SITE_MODE !== "hub";
  const all = raw.map((g) => {
    const months = [];
    for (const p of g.posts) {
      const ym = p.d.slice(0, 7);
      let m = months.find((x) => x.ym === ym);
      if (!m) months.push((m = { ym, label: `${+ym.slice(0, 4)}年${+ym.slice(5)}月`, posts: [] }));
      m.posts.push(p);
    }
    return { fy: g.fy, label: g.label, count: g.posts.length, photos: g.posts.reduce((a, p) => a + p.img.length, 0), months };
  });
  const byId = {};
  for (const g of raw) for (const p of g.posts) byId[p.id] = p;
  return { all, main: isMain ? all : [], byId };
}
