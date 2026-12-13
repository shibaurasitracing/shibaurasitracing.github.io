export default class Robots {
  data() {
    return {
      permalink: (data) => (data.site.url && !data.site.noindex ? "/robots.txt" : false),
      eleventyExcludeFromCollections: true,
    };
  }
  render(data) {
    return `User-agent: *\nAllow: /\n\nSitemap: ${data.site.url}/sitemap.xml\n`;
  }
}
