# Klein's Blog

A personal blog hosted on GitHub Pages. The static site includes full-text search (Ctrl/Cmd + K), a monthly archive, reading estimates, adjacent posts and an image viewer. Use the arrow keys or swipe to change pictures, click to zoom and press Escape to close. The original layouts came from Hexo 7.3.0.

## Writing locally

The public site serves static files. The maintainer keeps the writing tools in a separate private checkout under `scripts/`. A public clone contains only the reader-facing site.

1. On the configured Windows computer, double-click `scripts/edit-blog.bat`. Studio opens in your browser on a free local port. Keep the terminal open while writing. If the browser stays closed, open the address printed in the terminal.
2. Choose **New post**, enter a title, date, category and summary, then write in Markdown. Leave **URL slug** blank to generate one. Drafts autosave locally. Open **Drafts** to resume one.
3. Use **Preview**, then **Create local post** to add the page to the local archive, search, RSS and sitemap. Review the result with **View and edit**.
4. To revise a post, choose **archives**, open the article and select **Edit post**. Press Ctrl/Cmd + S to save locally.
5. Open **Studio → Review changes** and inspect the diff. Only **Commit and push to main** publishes the reviewed article changes. Close the terminal when finished.

**Image uploads are public immediately.** Pasting an image into the editor uploads it to the configured image host, even while a draft is private.

## Read and subscribe

- Press Ctrl/Cmd + K to search titles, tags and post text.
- Browse [Archives](https://klein-cyclohexane.github.io/blog.klein.site/archives/) or subscribe to the [RSS feed](https://klein-cyclohexane.github.io/blog.klein.site/feed.xml).
- GitHub Pages serves the checked-in files under `/blog.klein.site/`. The [sitemap](https://klein-cyclohexane.github.io/blog.klein.site/sitemap.xml) lists the public pages.

## Origins

The original static pages were generated with [Hexo 7.3.0](https://github.com/hexojs/hexo/releases/tag/v7.3.0) by the Hexo project ([source](https://github.com/hexojs/hexo/tree/v7.3.0), [MIT license](https://github.com/hexojs/hexo/blob/v7.3.0/LICENSE)). The current blog adds its own static indexes, search, reading controls and local writing workflow.



