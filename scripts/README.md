# Local blog editor

## Start editing

Use Python 3.11 or later. The editor was tested on Windows with Python 3.14. From the repository root, install the image dependencies with `python -m pip install -r scripts/requirements.txt`. Text editing only uses the standard library.

Double-click `scripts/edit-blog.bat` or run `python scripts/dev-server.py 8767` and open [the local archive](http://127.0.0.1:8767/blog.klein.site/archives/). Open a dated post and click **编辑文章**. The title and homepage summary are plain text. Edit the article directly or use the Markdown field for inline Markdown posts. Externally hosted Markdown is read-only.

- Select text and press Ctrl or Cmd with B, I, U, or Shift+S to toggle bold, italic, underline or strikethrough.
- Use **预览** to check the layout. Save with Ctrl or Cmd + S. Saving updates files on this computer. Publishing requires a separate Git push.
- Before each save, the editor copies affected files to `scripts/backups/<timestamp>/`. To restore a version, stop the editor and copy the files back to the same relative paths. If another tab has saved a newer version, copy your changes before refreshing.
- Restarting the server creates a new session. Save open work first and reload the page afterwards.

## Optional image hosting

Install Node.js 24 and Python with Tk support. Create an API key using the [Retinbox hosting guide](https://docs.retiehe.com/host/auto-deploy.html). Run `scripts/setup-images.bat` on Windows. The first successful setup creates a **new, dedicated image site**. Subsequent runs use the same site. Setup uses the [official CLI](https://host.retiehe.com/cli) and checks the downloaded file against the pinned 6.2.2 digest before execution. If upstream changes the release, review the new CLI and its behavior before updating the pinned version and digest.

The setup dialog stores the key with Windows DPAPI under the current user's home directory. An existing `RTH_API_KEY` environment variable takes precedence. Keep credentials outside this repository. Never paste keys into posts. On a shared computer, close the editor after use. Only run trusted site content locally.

Paste an image into the body or click the picture button. Upload starts immediately and makes the file publicly readable, including metadata. Canceling the draft does not remove uploaded images. Paste one image at a time. PNG, JPEG, GIF and WebP are supported up to 10 MiB and 40 megapixels. Plain text still pastes as text.

**Reserve this site exclusively for this editor on one machine.** Each upload deploys the local image collection. Files added separately through the hosting dashboard can be removed by a subsequent deployment. Keep backups of `~/.klein-blog-images/images/` and `~/.klein-blog-images/mirror.json` together. Restore both before configuring another computer. Do not edit the site identifier or share the credential file. If an image listed in the manifest is missing or changed, the editor stops deployment.

## Implementation

- `dev-server.py` binds to 127.0.0.1. It injects the toolbar only into local article responses and validates the Host, Origin and session token for writes.
- `post_editor.py` matches the dated article templates, backs up edits, checks versions and updates linked indexes.
- `editor.js` and `editor.css` provide formatting, preview, upload and save controls.
- `retiehe.py` handles Windows setup, image validation and isolated CLI deployments. The browser never receives the hosting key.
- Run `python scripts/test_editor.py -v` for offline tests. No network or real credentials are needed.
