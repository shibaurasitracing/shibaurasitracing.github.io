// 車両の個別ページ（/cars/<id>/）を作るための一覧。下書き(draft)は個別ページを作らない。
import fs from "node:fs";
import path from "node:path";
import { load } from "js-yaml";

export default function () {
  const file = path.join(import.meta.dirname, "cars.yml");
  const items = (load(fs.readFileSync(file, "utf8")) || {}).items || [];
  return items.filter((c) => c.id && !c.draft);
}
