// 公開用ビルド：デザイン案（hub/_data/plans.json）ごとに別フォルダへ出力し、最後に比較・投票ページ（hub）を直下へ出力する。
//   _site/            … 比較・投票ページ ＋ 管理画面（/admin/）
//   _site/planA/ …    … 案ごとのサイト（URL は /planA/ , /planB/ …）
// PATH_PREFIX（GitHub Pages の base_path。独自ドメインなら "/"）が前につく。
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const base = (process.env.PATH_PREFIX || "/").replace(/\/?$/, "/");
const plans = JSON.parse(fs.readFileSync(path.join(root, "hub/_data/plans.json"), "utf8"));
const eleventy = path.join(root, "node_modules/@11ty/eleventy/cmd.cjs");

function run(label, env) {
  console.log(`\n=== ${label} ===`);
  const r = spawnSync(process.execPath, [eleventy], {
    cwd: root,
    stdio: "inherit",
    env: { ...process.env, ...env },
  });
  if (r.status !== 0) {
    console.error(`${label} のビルドに失敗しました`);
    process.exit(r.status || 1);
  }
}

fs.rmSync(path.join(root, "_site"), { recursive: true, force: true });
for (const p of plans) {
  const dir = `plan${p.id}`;
  run(`Plan ${p.id} → _site/${dir}/`, {
    SITE_MODE: "plan",
    PLAN: p.id,
    OUT_DIR: `_site/${dir}`,
    PATH_PREFIX: `${base}${dir}/`,
    HUB_URL: base,
  });
}
run("比較・投票ページ ＋ 管理画面 → _site/", { SITE_MODE: "hub", OUT_DIR: "_site", PATH_PREFIX: base });
