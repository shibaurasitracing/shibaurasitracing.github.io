// 「要確認」(todo) タグを表示するか。開発画面、または site.yml が noindex: true（まだ一般公開していない）の間は表示する。
// 一般公開する（noindex: false にする）と、自動で消える。
import fs from "node:fs";
import path from "node:path";

export default function () {
  if (process.env.ELEVENTY_RUN_MODE !== "build") return true;
  const site = fs.readFileSync(path.join(import.meta.dirname, "site.yml"), "utf8");
  return /^noindex:\s*true\b/m.test(site);
}
