// src/events-data/events.yml の大会に、日付が範囲に入るXの投稿を結びつける（時間順）
import fs from "node:fs";
import * as yaml from "js-yaml";
export default function () {
  const f = "src/events-data/events.yml", x = "src/xlog-data/xlog.json";
  if (!fs.existsSync(f) || !fs.existsSync(x)) return { items: [], fys: [], campFys: [], pages: [] };
  const list = yaml.load(fs.readFileSync(f, "utf8"));
  const flat = JSON.parse(fs.readFileSync(x, "utf8")).flatMap((g) => g.posts);
  const bf = "src/xlog-data/blog.json";
  const blog = fs.existsSync(bf) ? JSON.parse(fs.readFileSync(bf, "utf8")) : [];
  const build = (e, camp) => {
    const inRange = flat.filter((p) => p.d >= e.start && p.d <= e.end && !/部員紹介|匿名質問/.test(p.text));
    const old = e.blog ? blog.filter((p) => e.blog.includes(+p.id.slice(1))) : [];
    // 大会は blog を指定したら旧ブログの記事だけ。合宿は旧ブログとXの両方を並べる
    const posts = (camp ? [...old, ...inRange] : e.blog ? old : inRange).sort((a, b) => (a.d + a.h).localeCompare(b.d + b.h));
    const first = posts.find((p) => p.img.length);
    const thumb = first ? `${first.blog ? "blog" : "x"}/${first.img[0][0]}` : "";
    const fy = (() => { const y = +e.start.slice(0, 4), m = +e.start.slice(5, 7); return m >= 4 ? y : y - 1; })();
    const range = () => { const a = posts[0]?.d || e.start, b = posts.at(-1)?.d || e.end; return (a === b ? a : `${a} – ${b.slice(5)}`).replace(/-/g, "."); };
    // 旧ブログは投稿日が開催日とずれるので、開催日が分からなければ年度だけ出す
    const date = e.day || (e.blog ? `${fy}年度` : range());
    return { ...e, camp, path: camp ? `/report/camp/${e.id}/` : `/results/${e.id}/`, fy, posts, thumb, photos: posts.reduce((a, p) => a + p.img.length, 0), date, dateEnd: e.end };
  };
  const byEnd = (a, b) => b.end.localeCompare(a.end);
  const items = list.map((e) => build(e, false)).sort(byEnd);
  const cf = "src/events-data/camps.yml";
  const camps = (fs.existsSync(cf) ? yaml.load(fs.readFileSync(cf, "utf8")) : []).map((e) => build(e, true)).filter((e) => e.posts.length).sort(byEnd);
  const group = (list) => [...new Set(list.map((e) => e.fy))].map((fy) => ({ fy, label: `${fy}年度`, events: list.filter((e) => e.fy === fy) }));
  return { items, fys: group(items), campFys: group(camps), pages: [...items, ...camps] };
}
