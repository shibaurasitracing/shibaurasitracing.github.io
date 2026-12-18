import fs from "node:fs/promises";
import path from "node:path";
import { load as loadYaml } from "js-yaml";
import markdownIt from "markdown-it";
import eleventyImage, { eleventyImageTransformPlugin } from "@11ty/eleventy-img";

// GitHub Pages のプロジェクトサイト（https://org.github.io/repo/）では PATH_PREFIX=/repo/ を渡す。
// 独自ドメインやローカルでは未指定（"/"）でよい。
const pathPrefix = process.env.PATH_PREFIX || "/";
// デザイン案（Plan A / B …）ごとに別フォルダへ出力する。scripts/build.mjs が案ごとに環境変数を変えて呼ぶ。
//   SITE_MODE=plan（既定）: src/ をビルド。PLAN=A|B でデザインを切り替え、OUT_DIR=_site/planB などへ出力
//   SITE_MODE=hub        : hub/（比較・投票ページ）と管理画面を _site/ 直下へ出力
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
  // どのデザイン案か（A/B/…）と、比較・投票ページ（hub）の場所
  eleventyConfig.addGlobalData("plan", () => plan);
  eleventyConfig.addGlobalData("hubUrl", () => process.env.HUB_URL || "/");

  // 本番では下書き(draft)と掲載同意のない(consent: false)項目を除く
  eleventyConfig.addFilter("pub", (items, dev) =>
    (items || []).filter((it) => dev || (!it.draft && it.consent !== false))
  );
  eleventyConfig.addFilter("notPub", (it) => Boolean(it && (it.draft || it.consent === false)));
  // 年度ごとの部員のうち、公開できるものがある年度だけ返す
  eleventyConfig.addFilter("pubYears", (years, dev) =>
    (years || [])
      .map((y) => ({ year: y.year, members: (y.members || []).filter((m) => dev || (!m.draft && m.consent === true)) }))
      .filter((y) => y.members.length)
  );
  // 配列から「項目 key が val のもの」「val でないもの」だけを取り出す
  eleventyConfig.addFilter("where", (items, key, val) => (items || []).filter((it) => it[key] === val));
  eleventyConfig.addFilter("whereNot", (items, key, val) => (items || []).filter((it) => it[key] !== val));
  // 写真の区分（photos.yml の sections）から、id が合うものの写真リストを返す
  eleventyConfig.addFilter("sec", (secs, id) => ((secs || []).find((s) => s.id === id) || { items: [] }).items);
  eleventyConfig.addFilter("markdown", (s) => md.render(String(s || "")));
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

  if (mode === "hub") {
    // 比較・投票ページ ＋ 管理画面（/admin/ はこれまで通り直下に置く）
    eleventyConfig.addPassthroughCopy({ "hub/assets": "assets" });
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
  } else {
    eleventyConfig.addPassthroughCopy({ "src/assets/css": "assets/css" });
    eleventyConfig.addPassthroughCopy({ "src/assets/js": "assets/js" });
    eleventyConfig.addPassthroughCopy({ "src/assets/icons": "assets/icons" });
    eleventyConfig.addPassthroughCopy({ "src/assets/icons/favicon.ico": "favicon.ico" });
    // 開発サーバー（npm run dev）のときだけ、管理画面も同じ場所で開けるようにする
    if (process.env.ELEVENTY_RUN_MODE === "serve") {
      eleventyConfig.addPassthroughCopy({ "src/admin": "admin" });
      eleventyConfig.addPassthroughCopy({ "node_modules/@sveltia/cms/dist": "admin/cms" });
    }
  }

  return {
    dir: { input: mode === "hub" ? "hub" : "src", includes: "_includes", data: "_data", output: outDir },
    pathPrefix,
    markdownTemplateEngine: "njk",
    htmlTemplateEngine: "njk",
  };
}
