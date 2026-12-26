// src/events-data/events.yml の大会に、日付が範囲に入るXの投稿を結びつける（時間順）
import fs from "node:fs";
import * as yaml from "js-yaml";
export default function () {
  const f = "src/events-data/events.yml", x = "src/xlog-data/xlog.json";
  if (!fs.existsSync(f) || !fs.existsSync(x)) return { items: [] };
  const list = yaml.load(fs.readFileSync(f, "utf8"));
  const flat = JSON.parse(fs.readFileSync(x, "utf8")).flatMap((g) => g.posts);
  const bf = "src/xlog-data/blog.json";
  const blog = fs.existsSync(bf) ? JSON.parse(fs.readFileSync(bf, "utf8")) : [];
  const items = list.map((e) => {
    // blog を指定した大会は旧ブログの記事だけ、それ以外は日付の範囲のXの投稿
    const posts = (e.blog ? blog.filter((p) => e.blog.includes(+p.id.slice(1))) : flat.filter((p) => p.d >= e.start && p.d <= e.end && !/部員紹介/.test(p.text))).sort((a, b) => (a.d + a.h).localeCompare(b.d + b.h));
    const first = posts.find((p) => p.img.length);
    const thumb = first ? `${first.blog ? "blog" : "x"}/${first.img[0][0]}` : "";
    const fy = (() => { const y = +e.start.slice(0, 4), m = +e.start.slice(5, 7); return m >= 4 ? y : y - 1; })();
    return { ...e, fy, posts, thumb, photos: posts.reduce((a, p) => a + p.img.length, 0), date: e.blog ? e.day || `${fy}年度` : (() => { const a = posts[0]?.d || e.start, b = posts.at(-1)?.d || e.end; return (a === b ? a : `${a} – ${b.slice(5)}`).replace(/-/g, "."); })(), dateEnd: e.end };
  }).sort((a, b) => b.end.localeCompare(a.end));
  const fys = [...new Set(items.map((e) => e.fy))].map((fy) => ({ fy, label: `${fy}年度`, events: items.filter((e) => e.fy === fy) }));
  return { items, fys };
}
