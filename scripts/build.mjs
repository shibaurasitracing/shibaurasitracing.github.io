// 公開用ビルド。
//   _site/            … 公開サイトの本体（デザイン案 B）＋ 管理画面（/admin/）。これが https://…github.io/ に出る
//   _site/planA/ …    … 内輪用：デザイン案ごとのサイト（/planA/ 旧デザイン、/planB/ 新デザイン …。どこからもリンクしない）
//   _site/compare/    … 内輪用：案を並べて比べるページ
// 案の一覧は hub/_data/plans.json。PATH_PREFIX（GitHub Pages の base_path。独自ドメインなら "/"）が前につく。
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const base = (process.env.PATH_PREFIX || "/").replace(/\/?$/, "/");
const plans = JSON.parse(fs.readFileSync(path.join(root, "hub/_data/plans.json"), "utf8"));
const MAIN_PLAN = "B"; // 公開サイト本体に使う案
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
run(`公開サイト本体（Plan ${MAIN_PLAN}）＋ 管理画面 → _site/`, {
  SITE_MODE: "plan",
  PLAN: MAIN_PLAN,
  OUT_DIR: "_site",
  PATH_PREFIX: base,
  INCLUDE_ADMIN: "1",
  ROOT_URL: base,
  HUB_URL: `${base}compare/`,
});
for (const p of plans) {
  const dir = `plan${p.id}`;
  run(`Plan ${p.id}（内輪用） → _site/${dir}/`, {
    SITE_MODE: "plan",
    PLAN: p.id,
    OUT_DIR: `_site/${dir}`,
    PATH_PREFIX: `${base}${dir}/`,
    ROOT_URL: base,
    HUB_URL: `${base}compare/`,
    PLAN_BADGE: "1",
  });
}
run("比較ページ（内輪用） → _site/compare/", {
  SITE_MODE: "hub",
  OUT_DIR: "_site/compare",
  PATH_PREFIX: `${base}compare/`,
  ROOT_URL: base,
});
