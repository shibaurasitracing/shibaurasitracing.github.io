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
  const camps = (fs.existsSync(cf) ? yaml.load(fs.readFileSync(cf, "utf8")) : []).map((e) => build(e, true)).filter((e) => e.photos).sort(byEnd); // 写真がない合宿は出さない
  // 話題の特集：年度ごとに、語が入っている投稿を集める（合宿の特集に出ている投稿は除く）
  const fyOf = (d) => +d.slice(0, 4) - (+d.slice(5, 7) >= 4 ? 0 : 1);
  const tf = "src/events-data/topics.yml";
  const topicList = fs.existsSync(tf) ? yaml.load(fs.readFileSync(tf, "utf8")) : [];
  const inCamp = new Set(camps.flatMap((c) => c.posts));
  const rest = [...blog, ...flat].filter((p) => !inCamp.has(p) && !/部員紹介|匿名質問/.test(p.text));
  const thumbOf = (p) => `${p.blog ? "blog" : "x"}/${p.img[0][0]}`;
  const used = new Set(camps.map((c) => c.thumb));
  const yearOf = (t, d) => (t.calendar ? +d.slice(0, 4) : fyOf(d));
  const topics = [...new Set(rest.flatMap((p) => topicList.map((t) => yearOf(t, p.d))))].sort((a, b) => b - a).flatMap((fy) => topicList.flatMap((t) => {
    const posts = rest.filter((p) => yearOf(t, p.d) === fy && t.words.some((w) => `${p.title || ""}\n${p.text}`.includes(w))).sort((a, b) => (a.d + a.h).localeCompare(b.d + b.h));
    // 記事が少ない話題、写真がない話題は出さない
    if (posts.length < (t.min ?? 5) || !posts.some((p) => p.img.length)) return [];
    // 同じ写真のボタンが並ばないように、まだ使っていない写真を選ぶ
    const withImg = posts.filter((p) => p.img.length);
    const first = withImg.find((p) => !used.has(thumbOf(p))) || withImg[0];
    const thumb = thumbOf(first);
    used.add(thumb);
    return [{ id: `${fy}-${t.id}`, name: t.name, camp: true, topic: true, matome: t.matome, fy, posts, thumb, path: `/report/topic/${fy}-${t.id}/`, photos: posts.reduce((a, p) => a + p.img.length, 0), date: `${fy}年度の「${t.words.join("・")}」が入った記事 ${posts.length}件`, start: `${fy}-04-01`, end: `${fy + 1}-03-31` }];
  }));
  const features = [...camps, ...topics].sort((a, b) => b.fy - a.fy);
  const group = (list) => [...new Set(list.map((e) => e.fy))].map((fy) => ({ fy, label: `${fy}年度`, events: list.filter((e) => e.fy === fy) }));
  return { items, fys: group(items), campFys: group(features), pages: [...items, ...features] };
}
