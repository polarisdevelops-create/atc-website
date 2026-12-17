# American Turnkey Construction website

Static marketing site for American Turnkey Construction, LLC (Nashville, TN).
Plain HTML, one CSS file and one small JavaScript file. No framework, no build step to view it.

## Folders
- `public/`: **the live site.** The only folder a host publishes (`netlify.toml` points Netlify at it;
  on GoDaddy, upload the contents of `public/`). Open `public/index.html` to view it locally.
- `src/`: page content, one file per page.
- `tools/build.py`: the shared header and footer, and the build.
- `assets/`: CSS, JavaScript and images (copied into `public/` on build).
- `content/`: logo concepts and the project record template.

## Editing a page
1. Edit `src/<page>.html`. Wrap anything not yet confirmed in `<!--draft-->...<!--/draft-->`; if the live
   site needs a stand-in, put it in `<!--launch-->...<!--/launch-->`.
2. Run `python3 tools/build.py`. It writes `public/` plus an internal `draft/` copy (not committed),
   and stops if a `[[TODO]]` placeholder would reach the live site.
3. Commit `src/`, `assets/` and `public/`.

The Formspree form ID for the bid form goes in `tools/site-config.json`.

## Pages
Home · Services · Projects · Lake City project · About · Request a Bid · Privacy
