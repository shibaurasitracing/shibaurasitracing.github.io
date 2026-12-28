# Googleフォトのアルバムから取り込んだ写真（_inbox/gphoto/<フォルダ>/*.jpg）を src/assets/uploads/events/ にする。
# 確認結果: _inbox/gphoto/review.json
#   {"blur": {"17sum/005.jpg": [[x0,y0,x1,y1](0〜1の割合)]}, "skip": [...], "rotate": {"17spr/065.jpg": 90（時計回り）}}
import json, pathlib, shutil
from PIL import Image, ImageFilter

SRC = pathlib.Path("_inbox/gphoto")
OUT = pathlib.Path("src/assets/uploads/events")
review = json.loads((SRC / "review.json").read_text(encoding="utf-8"))
blur, skip = review.get("blur", {}), set(review.get("skip", []))
for folder in ("17spr", "17sum", "17edc", "17kart"):
    shutil.rmtree(OUT / folder, ignore_errors=True)
    (OUT / folder).mkdir(parents=True)
    n = 0
    for f in sorted((SRC / folder).glob("*.jpg")):
        key = f"{folder}/{f.name}"
        if key in skip:
            continue
        im = Image.open(f).convert("RGB")
        for x0, y0, x1, y1 in blur.get(key, []):
            box = (int(x0 * im.width), int(y0 * im.height), int(x1 * im.width), int(y1 * im.height))
            part = im.crop(box)
            im.paste(part.filter(ImageFilter.GaussianBlur(max(6, (box[2] - box[0]) // 6))), box)
        if key in review.get("rotate", {}):
            im = im.rotate(-review["rotate"][key], expand=True)
        im.thumbnail((1200, 1200))
        n += 1
        im.save(OUT / folder / f"{n:03d}.webp", quality=72)
    print(folder, n)
