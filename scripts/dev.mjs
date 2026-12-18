// 開発サーバー。使い方: npm run dev（Plan B）／ npm run dev:A（Plan A）／ npm run dev:hub（比較ページ）
import { spawn } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const arg = (process.argv[2] || "B").trim();
const env = { ...process.env };
if (arg.toLowerCase() === "hub") env.SITE_MODE = "hub";
else env.PLAN = arg.toUpperCase();
const child = spawn(process.execPath, [path.join(root, "node_modules/@11ty/eleventy/cmd.cjs"), "--serve", ...process.argv.slice(3)], {
  cwd: root,
  stdio: "inherit",
  env,
});
child.on("exit", (c) => process.exit(c ?? 0));
