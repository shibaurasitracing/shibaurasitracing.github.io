# 旧ホームページ(FC2)の「おもひで写真館」(2004〜2010年度)を src/omoide-data/omoide.json と src/assets/uploads/omoide/ にする。
# ぼかし位置: _inbox/old-site/omoide-blur.json {"folder/file.jpg": [[x0,y0,x1,y1](0〜1の割合)]}
# 載せない写真: _inbox/old-site/omoide-skip.json ["folder/file.jpg", ...]
import json, hashlib, pathlib, shutil
from PIL import Image, ImageFilter, ImageOps

SRC = pathlib.Path("_inbox/old-site/raw/old/photo")
OUT = pathlib.Path("src/assets/uploads/omoide")
# (フォルダ, 年度, 行事名, 日付) 新しい順。名前と日付は旧サイトの一覧(old/photo.html)のとおり
EVENTS = [
    ("10minamichiba", 2010, "南千葉サーキット走行会", "2010年12月27日"),
    ("10kei6", 2010, "関東学生対抗軽自動車6時間耐久レース", "2010年10月18日"),
    ("10sum", 2010, "ジムカーナ夏合宿", "2010年8月23日〜30日"),
    ("10oke_sum", 2010, "桶川走行会 夏", "2010年8月7日"),
    ("10jim", 2010, "全関ジムカーナ大会", "2010年5月23日"),
    ("10jimpra", 2010, "全関ジムカーナ講習会", "2010年5月8日"),
    ("10tsukuba", 2010, "踏みッパジムカーナ練習会", "2010年5月1日"),
    ("10kart", 2010, "新歓カート大会", "2010年4月29日"),
    ("09spr", 2009, "ジムカーナ春合宿", "2010年3月1日〜6日"),
    ("09okegawa", 2009, "桶川走行会", "2009年12月27日"),
    ("09prime", 2009, "プライム走行会", "2009年12月6日"),
    ("09kei6", 2009, "関東学生対抗軽自動車6時間耐久レース", "2009年10月12日"),
    ("09sum", 2009, "ジムカーナ夏合宿", "2009年9月1日〜6日"),
    ("09jim", 2009, "全関ジムカーナ大会", "2009年5月24日"),
    ("09jimpra", 2009, "全関ジムカーナ講習会", "2009年5月10日"),
    ("09kart", 2009, "新歓カート大会", "2009年5月6日"),
    ("09obe", 2009, "オベリスク走行会", "2009年5月2日"),
    ("08spr", 2008, "ジムカーナ春合宿", "2009年3月2日〜6日"),
    ("08sum", 2008, "ジムカーナ夏合宿", "2008年9月1日〜8日"),
    ("08jim", 2008, "全関東ジムカーナ大会", "2008年6月29日"),
    ("07spr", 2007, "ジムカーナ春合宿", "2008年3月3日〜7日"),
    ("07kei6", 2007, "関東学生対抗軽自動車6時間耐久レース", "2007年10月7日〜8日"),
    ("07sum", 2007, "ジムカーナ夏合宿", "2007年9月1日〜8日"),
    ("07honjyo", 2007, "本庄サーキット走行会", "2007年8月11日"),
    ("06sum", 2006, "ジムカーナ夏合宿", "2006年9月1日〜8日"),
    ("06dart", 2006, "全関東ダートトライアル大会", "2006年6月25日"),
    ("06jim", 2006, "全関東ジムカーナ大会", "2006年5月28日"),
    ("05spr", 2005, "ジムカーナ春合宿", "2006年3月"),
    ("05sum", 2005, "ジムカーナ夏合宿", "2005年9月4日〜11日"),
    ("05nikko", 2005, "日光サーキット走行会", "2005年8月12日"),
    ("04spr", 2004, "ジムカーナ春合宿", "2005年3月1日〜8日"),
]

def load(name, default):
    p = pathlib.Path("_inbox/old-site") / name
    return json.loads(p.read_text(encoding="utf-8")) if p.exists() else default

blur, skip = load("omoide-blur.json", {}), set(load("omoide-skip.json", []))
shutil.rmtree(OUT, ignore_errors=True)
data, seen = [], set()
for folder, fy, name, date in EVENTS:
    photos = []
    (OUT / folder).mkdir(parents=True)
    for f in sorted((SRC / folder).iterdir()):
        if f.suffix.lower() not in (".jpg", ".jpeg", ".png"):
            continue
        key = f"{folder}/{f.name}"
        digest = hashlib.sha1(f.read_bytes()).hexdigest()
        if key in skip or digest in seen:
            continue
        seen.add(digest)
        im = ImageOps.exif_transpose(Image.open(f)).convert("RGB")
        im.thumbnail((1000, 1000))
        for x0, y0, x1, y1 in blur.get(key, []):
            box = (int(x0 * im.width), int(y0 * im.height), int(x1 * im.width), int(y1 * im.height))
            part = im.crop(box)
            im.paste(part.filter(ImageFilter.GaussianBlur(max(4, (box[2] - box[0]) // 8))), box)
        out = f"{folder}/{len(photos) + 1:03d}.webp"
        im.save(OUT / out, quality=72)
        photos.append([out, im.width, im.height])
    if photos:
        data.append({"id": folder, "fy": fy, "name": name, "date": date, "photos": photos})
pathlib.Path("src/omoide-data").mkdir(exist_ok=True)
pathlib.Path("src/omoide-data/omoide.json").write_text(json.dumps(data, ensure_ascii=False), encoding="utf-8")
print("行事", len(data), "写真", sum(len(e["photos"]) for e in data))
