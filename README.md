# Klein's Blog

A personal blog hosted on GitHub Pages. This repository contains the static pages and a local editor for the existing articles. The original layouts came from Hexo 7.3.0. The checked-in HTML can be served directly.

## Preview and edit

With Python 3.11 or newer installed, double-click [edit-blog.bat](scripts/edit-blog.bat) on Windows. Alternatively, run this command from the repository root.

```sh
python scripts/dev-server.py 8767
```

Open the [local archive](http://127.0.0.1:8767/blog.klein.site/archives/) and choose a post. The server preserves the site's `/blog.klein.site/` URL prefix.

1. Click **编辑文章**. Edit the title, summary and body. Inline Markdown posts open in a source editor with a preview.
2. Select text to apply bold, italic, strikethrough or underline. On smaller screens, the format controls sit above the save controls.
3. Click **预览** to review the page, then **保存到本地** or Ctrl/Cmd + S to save. Previous versions are kept in `scripts/backups/`.

The server listens on `127.0.0.1`. The public blog has no editor backend. Downloading this code lets a reader edit their own copy. Saving a post locally does not push anything to GitHub.

## Paste images

Image hosting is optional. On Windows, install Node.js 24 and run `python -m pip install -r scripts/requirements.txt`. Then open [setup-images.bat](scripts/setup-images.bat) to connect a Retinbox account. The setup window stores the API key under the current Windows user with DPAPI.

Paste an image into the body or select it with the picture button. **Pictures become public immediately**, even before the article is saved. The editor inserts the hosted URL at the cursor in HTML or Markdown.

Use the new image site exclusively with this editor. The CLI mirrors a local collection, so a later upload may remove files added manually to the same site. Keep the images and manifest backed up together. See the [editor guide](scripts/README.md) for supported formats, recovery instructions and offline tests.

## Project layout

| Path | Purpose |
| --- | --- |
| `index.html` | Homepage, post summaries and links |
| `YYYY/MM/DD/slug/index.html` | Dated articles |
| `archives/` and `tags/` | Archive and Blog, Note, Gallery and Lyrics indexes |
| `about/` and `404.html` | About page and missing-page fallback |
| `css/` | Light and dark themes, responsive navigation, article and gallery layouts |
| `js/` | Theme and reading controls, table of contents, syntax highlighting, Markdown and gallery interactions |
| `scripts/` | Local preview, editor, image hosting and tests |

## Publish

Review the changed articles and their index entries with `git status` and `git diff`. Stage only the files intended for publication, inspect `git diff --cached`, commit and push to the site's publishing branch. The site uses static HTML, CSS and JavaScript. The Python server and image-host credentials stay on the editor's machine.



