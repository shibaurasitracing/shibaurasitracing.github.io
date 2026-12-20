// src/events-data/events.yml の大会に、日付が範囲に入るXの投稿を結びつける（時間順）
import fs from "node:fs";
import * as yaml from "js-yaml";
export default function () {
  const f = "src/events-data/events.yml", x = "src/xlog-data/xlog.json";
  if (!fs.existsSync(f) || !fs.existsSync(x)) return { items: [] };
  const list = yaml.load(fs.readFileSync(f, "utf8"));
  const flat = JSON.parse(fs.readFileSync(x, "utf8")).flatMap((g) => g.posts);
  const items = list.map((e) => {
    const posts = flat.filter((p) => p.d >= e.start && p.d <= e.end && !/部員紹介/.test(p.text)).sort((a, b) => (a.d + a.h).localeCompare(b.d + b.h));
    const fy = (() => { const y = +e.start.slice(0, 4), m = +e.start.slice(5, 7); return m >= 4 ? y : y - 1; })();
    return { ...e, fy, posts, photos: posts.reduce((a, p) => a + p.img.length, 0), date: (() => { const a = posts[0]?.d || e.start, b = posts.at(-1)?.d || e.end; return (a === b ? a : `${a} – ${b.slice(5)}`).replace(/-/g, "."); })(), dateEnd: e.end };
  }).sort((a, b) => b.end.localeCompare(a.end));
  const fys = [...new Set(items.map((e) => e.fy))].map((fy) => ({ fy, label: `${fy}年度`, events: items.filter((e) => e.fy === fy) }));
  return { items, fys };
}
