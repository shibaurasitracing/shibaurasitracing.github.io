// 旧サイトの「おもひで写真館」（scripts/import-omoide.py が作る omoide.json）。行事ごとのページは公開サイト本体だけに作る
import fs from "node:fs";
export default function () {
  const f = "src/omoide-data/omoide.json";
  const all = fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, "utf8")) : [];
  const isMain = (process.env.INCLUDE_ADMIN === "1" || process.env.ELEVENTY_RUN_MODE === "serve") && process.env.SITE_MODE !== "hub";
  const fys = [...new Set(all.map((e) => e.fy))].map((fy) => ({ fy, label: `${fy}年度`, events: all.filter((e) => e.fy === fy) }));
  return { main: isMain ? all : [], fys: isMain ? fys : [], count: all.reduce((a, e) => a + e.photos.length, 0) };
}
