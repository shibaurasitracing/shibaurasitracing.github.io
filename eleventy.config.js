import fs from "node:fs/promises";
import path from "node:path";
import { load as loadYaml } from "js-yaml";
import markdownIt from "markdown-it";
import eleventyImage, { eleventyImageTransformPlugin } from "@11ty/eleventy-img";

// GitHub Pages のプロジェクトサイト（https://org.github.io/repo/）では PATH_PREFIX=/repo/ を渡す。
// 独自ドメインやローカルでは未指定（"/"）でよい。
const pathPrefix = process.env.PATH_PREFIX || "/";
// デザイン案（Plan A / B …）ごとに別フォルダへ出力する。scripts/build.mjs が案ごとに環境変数を変えて呼ぶ。
//   SITE_MODE=plan（既定）: src/ をビルド。PLAN=A|B でデザインを切り替え、OUT_DIR=_site/planA などへ出力
//     公開サイトの本体（直下 /）は PLAN=B・INCLUDE_ADMIN=1（管理画面 /admin/ も一緒に出す）
//   SITE_MODE=hub        : hub/（内輪用の比較ページ。/compare/）を出力
const mode = process.env.SITE_MODE || "plan";
const plan = process.env.PLAN || "B";
const outDir = (process.env.OUT_DIR || "_site").replace(/\\/g, "/");
const md = markdownIt({ html: false, breaks: true, linkify: true });

export default function (eleventyConfig) {
  // 編集用データは YAML（管理画面もこの形式で保存する）
  eleventyConfig.addDataExtension("yml,yaml", (contents) => loadYaml(contents));

  // 開発モード（npm run dev）だけ「要確認」「管理画面で編集可」タグや下書きを表示する。
  // npm run build（公開用）では出さない。
  eleventyConfig.addGlobalData("dev", () => process.env.ELEVENTY_RUN_MODE !== "build");
  // どのデザイン案か（A/B/…）、比較ページ（hub）の場所、サイト本体（直下）の場所。badge=案フォルダの札を出すか
  eleventyConfig.addGlobalData("plan", () => plan);
  eleventyConfig.addGlobalData("hubUrl", () => process.env.HUB_URL || "/compare/");
  eleventyConfig.addGlobalData("rootUrl", () => process.env.ROOT_URL || "/");
  // CSS/JS のURLにビルドごとの版番号をつけ、スマホなどが古いファイルを使い続けないようにする
  eleventyConfig.addGlobalData("ver", () => Date.now().toString(36));
  eleventyConfig.addGlobalData("badge", () => process.env.PLAN_BADGE === "1");

  // 本番では下書き(draft)と掲載同意のない(consent: false)項目を除く
  eleventyConfig.addFilter("pub", (items, dev) =>
    (items || []).filter((it) => dev || (!it.draft && it.consent !== false))
  );
  // 成績の行を年度ごとにまとめる（新しい年度が先）
  eleventyConfig.addFilter("byYear", (items) => {
    const m = new Map();
    for (const r of items || []) { if (!m.has(r.year)) m.set(r.year, []); m.get(r.year).push(r); }
    return [...m].sort((a, b) => String(b[0]).localeCompare(String(a[0]))).map(([year, rows]) => ({ year, rows }));
  });
  eleventyConfig.addFilter("notPub", (it) => Boolean(it && (it.draft || it.consent === false)));
  // 日付（Date または YYYY-MM-DD）を「2026年12月19日」の形にする
  eleventyConfig.addFilter("isoDate", (d) => { const x = new Date(d); return isNaN(x) ? "" : x.toISOString().slice(0, 10); });
  eleventyConfig.addFilter("postDate", (d) => {
    const x = new Date(d);
    return isNaN(x) ? "" : `${x.getUTCFullYear()}年${x.getUTCMonth() + 1}月${x.getUTCDate()}日`;
  });
  // いまのページが属するメニューのグループ（nav の項目）を返す。小ページ（/cars/xxx/ など）は先頭一致で判定
  eleventyConfig.addFilter("navGroup", (nav, url) => {
    const u = String(url || "");
    const hit = (x) => x.url === "/" ? u === "/" : u === x.url || u.startsWith(x.url);
    return (nav || []).find((g) => g.children && g.children.some(hit)) || null;
  });
  eleventyConfig.addFilter("navHit", (x, url) => {
    const u = String(url || "");
    return x.url === "/" ? u === "/" : u === x.url || u.startsWith(x.url);
  });
  // 配列から「項目 key が val のもの」「val でないもの」だけを取り出す
  // 投稿の本文を「見出し（最初の一文）」と「続き」に分ける（大会ページで見出しを大きく出す）
  eleventyConfig.addFilter("xhead", (text) => {
    const t = String(text || "").replace(/^ちは[！!]*\s*/, "").trim();
    const m = t.match(/^(.{1,42}?[！!。？?]+)(?:\s|$)/);
    if (m) return { head: m[1].trim(), rest: t.slice(m[0].length).trim() };
    return { head: t.length <= 30 ? t : "", rest: t.length <= 30 ? "" : t };
  });
  eleventyConfig.addFilter("where", (items, key, val) => (items || []).filter((it) => it[key] === val));
  eleventyConfig.addFilter("whereNot", (items, key, val) => (items || []).filter((it) => it[key] !== val));
  // 写真の区分（photos.yml の sections）から、id が合うものの写真リストを返す
  eleventyConfig.addFilter("sec", (secs, id) => ((secs || []).find((s) => s.id === id) || { items: [] }).items);
  eleventyConfig.addFilter("markdown", (s) => md.render(String(s || "")));
  // 本文を見出し（### ）ごとに分ける。段ごとに写真を置くために使う
  eleventyConfig.addFilter("h3split", (s) =>
    String(s || "").split(/^###[ \t]+/m).map((part, i) => {
      if (i === 0) return { title: "", body: part.trim() };
      const nl = part.indexOf("\n");
      return { title: (nl < 0 ? part : part.slice(0, nl)).trim(), body: nl < 0 ? "" : part.slice(nl + 1).trim() };
    })
  );
  // 改行だけを <br> にする（HTMLはエスケープ）。{{ x | br | safe }} で使う
  eleventyConfig.addFilter("br", (s) =>
    String(s || "").trim().replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/\n/g, "<br>")
  );

  // 画像：<img src="/assets/uploads/xxx.jpg"> と書くだけで、公開時に WebP・長辺1600px以下に変換される
  eleventyConfig.addPlugin(eleventyImageTransformPlugin, {
    formats: ["webp"],
    widths: [800, 1600],
    urlPath: pathPrefix.replace(/\/?$/, "/") + "assets/img/",
    outputDir: outDir + "/assets/img/",
    failOnError: true,
    htmlOptions: {
      imgAttributes: { loading: "lazy", decoding: "async", sizes: "(max-width: 860px) 100vw, 1080px" },
    },
  });

  const withAdmin = process.env.INCLUDE_ADMIN === "1" || process.env.ELEVENTY_RUN_MODE === "serve";
  if (mode === "hub") {
    // 内輪用の比較ページ
    eleventyConfig.addPassthroughCopy({ "hub/assets": "assets" });
  } else {
    eleventyConfig.addPassthroughCopy({ "src/assets/css": "assets/css" });
    eleventyConfig.addPassthroughCopy({ "src/assets/js": "assets/js" });
    eleventyConfig.addPassthroughCopy({ "src/assets/icons": "assets/icons" });
    // 133→エンブレムの変形用（ロゴ用は 40px に縮められるので、大きい元画像をそのまま置く）
    eleventyConfig.addPassthroughCopy({ "src/assets/uploads/photos/emblem.webp": "assets/emblem.webp" });
    // Xから取り込んだ写真（加工済み）。重いので公開サイト本体のビルドだけに入れる
    if (withAdmin) eleventyConfig.addPassthroughCopy({ "src/assets/uploads/x": "assets/x" });
    if (withAdmin) eleventyConfig.addPassthroughCopy({ "src/assets/uploads/blog": "assets/blog" });
    if (withAdmin) eleventyConfig.addPassthroughCopy({ "src/assets/uploads/omoide": "assets/omoide" });
    if (withAdmin) eleventyConfig.addPassthroughCopy({ "src/assets/uploads/events": "assets/events" });
    eleventyConfig.addPassthroughCopy({ "src/assets/icons/favicon.ico": "favicon.ico" });
  }
  // 管理画面の index.html はテンプレートとして処理させない（各案のフォルダに /planA/admin/ ができるのを防ぐ）
  eleventyConfig.ignores.add("src/admin/**");
  if (withAdmin && mode !== "hub") {
    // 管理画面（/admin/）。公開サイト本体のビルド（と開発サーバー）だけに入れる
    eleventyConfig.addPassthroughCopy({ "src/admin": "admin" });
    eleventyConfig.addPassthroughCopy({ "node_modules/@sveltia/cms/dist": "admin/cms" });
    // 管理画面(Sveltia CMS)の配信物から、使わない sourcemap と ES module 版を取り除く（約34MB→約5MB）
    eleventyConfig.on("eleventy.after", async ({ dir }) => {
      const root = path.join(dir.output, "admin", "cms");
      const walk = async (d) => {
        for (const e of await fs.readdir(d, { withFileTypes: true })) {
          const p = path.join(d, e.name);
          if (e.isDirectory()) await walk(p);
          else if (e.name.endsWith(".map") || e.name.endsWith(".mjs")) await fs.rm(p);
        }
      };
      await walk(root).catch(() => {});
    });
  }

  return {
    dir: { input: mode === "hub" ? "hub" : "src", includes: "_includes", data: "_data", output: outDir },
    pathPrefix,
    markdownTemplateEngine: "njk",
    htmlTemplateEngine: "njk",
  };
}
