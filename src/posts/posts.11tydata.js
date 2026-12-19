// 活動報告（src/posts/*.md）の共通設定。下書き(draft: true)は公開用ビルドではページを作らない。
export default {
  layout: "post.njk",
  tags: ["posts"],
  eleventyComputed: {
    permalink: (data) => (data.draft && process.env.ELEVENTY_RUN_MODE === "build" ? false : `report/${data.page.fileSlug}/`),
  },
};
