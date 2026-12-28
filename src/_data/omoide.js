// おもひで写真館の「行事ごとの写真」。旧サイトの写真館（omoide.json、scripts/import-omoide.py が作る）と
// photoEvents.yml（2011年以降。これから足していくのもここ）を合わせる。行事ごとのページは公開サイト本体だけに作る
import fs from "node:fs";
import * as yaml from "js-yaml";
export default function () {
  const f = "src/omoide-data/omoide.json", y = "src/_data/photoEvents.yml", dir = "src/assets/uploads/events";
  const old = (fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, "utf8")) : [])
    .map((e) => ({ ...e, photos: e.photos.map((p) => ({ src: `/assets/omoide/${p[0]}`, plain: true })) }));
  const list = (fs.existsSync(y) ? yaml.load(fs.readFileSync(y, "utf8")).events || [] : []).map((e) => {
    const d = e.folder && `${dir}/${e.folder}`;
    const inFolder = d && fs.existsSync(d) ? fs.readdirSync(d).filter((n) => /\.(webp|jpe?g|png)$/i.test(n)).sort().map((n) => ({ src: `/assets/events/${e.folder}/${n}`, plain: true })) : [];
    // photos に並べたもの（管理画面から追加）は、公開時に自動で縮小される
    const listed = (e.photos || []).map((p) => ({ src: p.file, alt: p.alt, plain: false }));
    return { ...e, photos: [...listed, ...inFolder] };
  }).filter((e) => e.photos.length);
  // 新しい順（日付の最初の「年月日」で並べる）
  const key = (e) => { const m = String(e.date || "").match(/(\d{4})年(\d{1,2})?月?(\d{1,2})?/); return m ? +m[1] * 10000 + +(m[2] || 0) * 100 + +(m[3] || 0) : 0; };
  const all = [...old, ...list].sort((a, b) => (b.fy || 0) - (a.fy || 0) || key(b) - key(a));
  const fys = [...new Set(all.map((e) => e.fy || 0))].map((fy) => ({ fy, label: fy ? `${fy}年度` : "そのほか", events: all.filter((e) => (e.fy || 0) === fy) }));
  const isMain = (process.env.INCLUDE_ADMIN === "1" || process.env.ELEVENTY_RUN_MODE === "serve") && process.env.SITE_MODE !== "hub";
  // 「厳選shot!」（photos.yml の home）は、写真館のいちばん上のボタンから開くページにする
  const pf = "src/_data/photos.yml";
  const home = fs.existsSync(pf) ? (yaml.load(fs.readFileSync(pf, "utf8")).sections || []).find((s) => s.id === "home") : null;
  const best = home && home.items && home.items.length ? { id: "best", name: home.title, photos: home.items.map((p) => ({ src: p.file, alt: p.alt, plain: false })) } : null;
  return { main: isMain ? (best ? [best, ...all] : all) : [], best: isMain ? best : null, fys: isMain ? fys : [], count: all.reduce((a, e) => a + e.photos.length, 0) };
}
