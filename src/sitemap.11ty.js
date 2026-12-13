// site.yml の url が入っていて、noindex が false のときだけ sitemap.xml と robots.txt を出す
export default class Sitemap {
  data() {
    return {
      permalink: (data) => (data.site.url && !data.site.noindex ? "/sitemap.xml" : false),
      eleventyExcludeFromCollections: true,
    };
  }
  render(data) {
    const urls = data.collections.all
      .filter((p) => p.url && !p.url.endsWith(".html") && p.url !== "/sitemap.xml")
      .map((p) => `  <url><loc>${data.site.url}${p.url}</loc></url>`)
      .join("\n");
    return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
  }
}
