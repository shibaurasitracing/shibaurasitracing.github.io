# -*- coding: utf-8 -*-
"""旧ブログ「SITシャブログ！」(_inbox/old-site/blog/) を取り込む。

出力: src/xlog-data/blog.json と src/assets/uploads/blog/*.webp
公開リポジトリに入るので、部員のフルネームは苗字だけにし、電話番号・メール・学籍番号は載せない。
名前の一覧は旧名簿（Git管理外）から読む。写真の撮影データ（位置など）は保存しない。
ナンバープレートのぼかしは _inbox/old-site/blog-blur.json（{"ファイル名": [[x0,y0,x1,y1](0〜1の比率), ...]}）。
"""
import glob, html, json, pathlib, re, sys
from PIL import Image, ImageFilter, ImageOps

ROOT = pathlib.Path(__file__).resolve().parent.parent
OLD = ROOT / '_inbox' / 'old-site'
IMG_OUT = ROOT / 'src' / 'assets' / 'uploads' / 'blog'
# 空白なしで書かれた名前の苗字
JOINED = ['中山', '丸川', '佐々木', '佐藤', '前山', '勝山', '北林', '北野', '堤田', '安藤', '小池', '山田', '平泉', '座間', '清水']


def surnames():
    out = {}
    for f in glob.glob(str(OLD / 'text' / '**' / 'member*.txt'), recursive=True):
        s = pathlib.Path(f).read_text(encoding='utf-8')
        for m in re.finditer(r'名\s*前\s*[|｜:：]?\s*\n?\s*[|｜]?\s*([^\n|]+)', s):
            n = re.sub(r'[（(].*', '', m[1]).strip()
            parts = n.split()
            if len(parts) == 2:
                out[parts[0] + '\t' + parts[1]] = parts[0]
            else:
                for j in JOINED:
                    if n.startswith(j) and len(n) > len(j):
                        out[j + '\t' + n[len(j):]] = j
    return out


def clean(s, names):
    for k, sur in names.items():
        a, b = k.split('\t')
        s = re.sub(re.escape(a) + r'[ 　]*' + re.escape(b), sur, s)
    s = '\n'.join(l for l in s.split('\n') if not re.search(r'@|＠|0\d{1,3}-\d{2,4}-\d{3,4}|学籍番号', l))
    s = re.sub(r'https?://\S+', '', s)
    return re.sub(r'\n\s*\n+', '\n\n', s).strip()


def to_text(h):
    h = re.sub(r'<(script|style)[\s\S]*?</\1>', '', h)
    h = re.sub(r'\r?\n', '', h)
    h = re.sub(r'<br\s*/?>|</p>|</div>|</li>|</tr>', '\n', h, flags=re.I)
    return html.unescape(re.sub(r'<[^>]+>', '', h)).replace('\xa0', ' ')


def main():
    names = surnames()
    bf = OLD / 'blog-blur.json'
    blur = json.loads(bf.read_text(encoding='utf-8')) if bf.exists() else {}
    IMG_OUT.mkdir(parents=True, exist_ok=True)
    posts = []
    for f in sorted(glob.glob(str(OLD / 'blog' / 'raw' / 'entry-*.html'))):
        s = pathlib.Path(f).read_text(encoding='utf-8', errors='replace')
        n = int(f[-8:-5])
        s = s[s.find('id="e%d"' % n):]
        s = s[:s.find('<div class="entrystate"')]
        title = html.unescape(re.search(r'class="entrytitle"><a[^>]*>(.*?)</a>', s, re.S)[1]).strip()
        d = re.search(r'<p class="entrydate">(\d{4})<br />(\d\d)/(\d\d)', s)
        h = re.search(r'Posted on&nbsp;(\d\d:\d\d)', s)
        body = s[s.find('class="entrybody"'):]
        body = body[body.find('>') + 1:]
        body = re.sub(r'<div class="fc2_footer"[\s\S]*?(?=<div class="entrytext">|$)', '', body)
        imgs = []
        for u in re.findall(r'<img[^>]+src="([^"]*blog-imgs[^"]*/h/a/n/hankuracchi/[^"]+)"', body):
            name = u.rsplit('/', 1)[1]
            src = OLD / 'blog' / 'img' / name.replace('s.jpg', '.jpg') if not (OLD / 'blog' / 'img' / name).exists() else OLD / 'blog' / 'img' / name
            if not src.exists():
                continue
            out = 'b%03d-%d.webp' % (n, len(imgs) + 1)
            with Image.open(src) as im:
                im = ImageOps.exif_transpose(im).convert('RGB')
                im.thumbnail((1000, 1000))
                for x0, y0, x1, y1 in blur.get(out, []):
                    box = (int(x0 * im.width), int(y0 * im.height), int(x1 * im.width), int(y1 * im.height))
                    im.paste(im.crop(box).filter(ImageFilter.GaussianBlur(max(6, (box[2] - box[0]) // 8))), box)
                im.save(IMG_OUT / out, 'WEBP', quality=72)
                imgs.append([out, im.width, im.height])
        posts.append({'id': 'b%d' % n, 'd': '-'.join(d.groups()), 'h': h[1] if h else '00:00',
                      'title': clean(title, names), 'text': clean(to_text(body), names), 'img': imgs, 'blog': 1})
    posts = [p for p in posts if p['text'] or p['img']]
    (ROOT / 'src' / 'xlog-data' / 'blog.json').write_text(json.dumps(posts, ensure_ascii=False, separators=(',', ':')), encoding='utf-8')
    print('記事', len(posts), '写真', sum(len(p['img']) for p in posts), '名前の置き換え表', len(names))


if __name__ == '__main__':
    sys.stdout.reconfigure(encoding='utf-8')
    main()
