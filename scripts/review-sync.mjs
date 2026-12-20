/* 確認用ページ（SIT-R-Review）に、いまのサイトの静的コピーを作る。
   使い方: npm run review:sync   （サイトをビルドしてから ../SIT-R-Review/public に写す）
           npm run review:sync -- --no-build   （ビルド済みの _site をそのまま写す）
   コメントを入れる画面部品（overlay/review.js）を、各ページの末尾に差し込む。
   管理画面・内輪用の別案（admin, planA, planB, compare）は写さない。 */
import fs from "node:fs";
import path from "node:path";
import { execSync } from "node:child_process";

const root = process.cwd();
const dest = path.resolve(root, "..", "SIT-R-Review");
const pub = path.join(dest, "public");
if (!fs.existsSync(dest)) { console.error("SIT-R-Review フォルダがありません: " + dest); process.exit(1); }
if (!process.argv.includes("--no-build")) execSync("npm run build", { stdio: "inherit" });

const skip = new Set(["admin", "planA", "planB", "compare"]);
fs.rmSync(pub, { recursive: true, force: true });
fs.mkdirSync(pub, { recursive: true });
fs.cpSync(path.join(root, "_site"), pub, {
  recursive: true,
  filter: (src) => {
    const rel = path.relative(path.join(root, "_site"), src).split(path.sep);
    return !(rel.length >= 1 && skip.has(rel[0]));
  }
});
fs.copyFileSync(path.join(dest, "overlay", "review.js"), path.join(pub, "review.js"));

let n = 0;
(function walk(d) {
  for (const f of fs.readdirSync(d, { withFileTypes: true })) {
    const p = path.join(d, f.name);
    if (f.isDirectory()) walk(p);
    else if (f.name.endsWith(".html")) {
      let t = fs.readFileSync(p, "utf8");
      if (!t.includes("/review.js")) { t = t.replace("</body>", '<script src="/review.js" defer></script></body>'); fs.writeFileSync(p, t); n++; }
    }
  }
})(pub);
console.log(`確認用ページに ${n} ページ写しました → ${pub}`);
