"""Assemble the site's pages from src/ plus the shared header and footer.

Usage: python3 tools/build.py   (run from the atc-site folder)

Each src/<page>.html starts with a comment block of `key: value` lines
(title, description, nav) followed by the page's <main> element.

Two versions are written:
  public/<page>.html the launch site (public/ is the only folder a host should publish;
                     assets/ is copied into it): content wrapped in <!--draft-->...<!--/draft-->
                     is dropped and <!--launch-->...<!--/launch--> is kept. The build
                     stops if any [[TODO]] placeholder would reach the launch site.
  draft/<page>.html  the internal review copy: launch-only content is dropped and the
                     yellow [[TODO]] boxes stay visible.

The Formspree form ID comes from tools/site-config.json. Output is plain static
HTML; no build step is needed to view or host the site.
"""
import json
import pathlib
import re
import shutil
import sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
NAV = [("services", "services.html", "Services"),
       ("projects", "projects.html", "Projects"),
       ("about", "about.html", "About")]


def header(active):
    links = "\n".join(
        f'          <li><a href="{href}"{" aria-current=\"page\"" if key == active else ""}>{label}</a></li>'
        for key, href, label in NAV)
    return f'''  <header class="site-header">
    <div class="container site-header__inner">
      <a class="brand" href="index.html" aria-label="American Turnkey Construction, home">
        <img class="brand__logo" src="assets/img/logo-mark.svg" alt="" width="75" height="40">
        <span class="brand__name">American Turnkey<small>Construction</small></span>
      </a>
      <button class="nav-toggle" type="button" aria-expanded="false" aria-controls="site-nav" aria-label="Open menu">
        <span class="nav-toggle__bars" aria-hidden="true"></span>
      </button>
      <nav class="site-nav" id="site-nav" aria-label="Primary">
        <ul class="site-nav__list">
{links}
        </ul>
        <div class="site-nav__actions">
          <a class="phone-link" href="tel:+16152909484">615-290-9484</a>
          <a class="btn btn--primary" href="contact.html"{" aria-current=\"page\"" if active == "contact" else ""}>Request a Bid</a>
        </div>
      </nav>
    </div>
  </header>'''


FOOTER = '''  <footer class="site-footer">
    <div class="container">
      <div class="footer-grid">
        <div class="footer-col">
          <a class="brand" href="index.html" aria-label="American Turnkey Construction, home">
            <img class="brand__logo" src="assets/img/logo-mark-white.svg" alt="" width="75" height="40">
            <span class="brand__name">American Turnkey<small>Construction</small></span>
          </a>
          <p>Build Smart. Build Strong. Build Turnkey.</p>
          <p>Licensed general contractor in TN, GA, SC &amp; AL.<br>Fully insured.</p>
        </div>
        <div class="footer-col">
          <h2>Services</h2>
          <ul>
            <li><a href="services.html#multifamily-capex">Multifamily &amp; Student Housing</a></li>
            <li><a href="services.html#sfr-renovation">SFR &amp; BTR Renovation</a></li>
            <li><a href="services.html#exterior-site">Exterior &amp; Site</a></li>
            <li><a href="services.html#mixed-use">Mixed-Use &amp; Commercial</a></li>
            <li><a href="services.html#btr-new-construction">BTR New Construction</a></li>
          </ul>
        </div>
        <div class="footer-col">
          <h2>Company</h2>
          <ul>
            <li><a href="about.html">About</a></li>
            <li><a href="projects.html">Projects</a></li>
            <li><a href="about.html#warranty">Warranty</a></li>
            <li><a href="contact.html?type=trade-partner">Trade Partners</a></li>
          </ul>
        </div>
        <div class="footer-col">
          <h2>Contact</h2>
          <ul>
            <li><a href="tel:+16152909484">615-290-9484</a></li>
            <li><a href="mailto:seth@americanturnkey.com">seth@americanturnkey.com</a></li>
            <li>Nashville, TN</li>
            <li>Serving Nashville, Atlanta &amp; Huntsville</li>
            <!--draft--><li><a href="#">LinkedIn <span class="todo">[[TODO: URL]]</span></a></li><!--/draft-->
          </ul>
        </div>
      </div>
      <div class="footer-bottom">
        <p style="margin:0">© <span data-year>2026</span> American Turnkey Construction, LLC</p>
        <p style="margin:0"><a href="privacy.html">Privacy</a></p>
      </div>
    </div>
  </footer>'''


def keep(text, mode):
    """Resolve <!--draft--> / <!--launch--> blocks for the given mode."""
    drop, kept = ("draft", "launch") if mode == "launch" else ("launch", "draft")
    text = re.sub(rf"<!--{drop}-->.*?<!--/{drop}-->", "", text, flags=re.S)
    return text.replace(f"<!--{kept}-->", "").replace(f"<!--/{kept}-->", "")


DRAFT_BANNER = ('  <div style="background:#FFF4C2;color:#5A4300;border-bottom:1px dashed #B08900;'
                'font:500 13px/1.4 Inter,system-ui,sans-serif;padding:8px 16px;text-align:center">'
                'Internal draft. Yellow boxes are facts still needed and do not appear on the live site.</div>\n')


def render(src, mode, form_id):
    text = src.read_text()
    meta_block = re.match(r"\s*<!--(.*?)-->", text, re.S)
    meta = dict(line.split(":", 1) for line in meta_block.group(1).strip().splitlines())
    meta = {k.strip(): v.strip() for k, v in meta.items()}
    main = text[meta_block.end():].strip("\n")
    page = f'''<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>{meta["title"]}</title>
  <meta name="description" content="{meta["description"]}">
  {'<meta name="robots" content="noindex">' if mode == "draft" else ''}
  <link rel="icon" href="assets/img/favicon.svg" type="image/svg+xml">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Barlow+Condensed:wght@600;700&family=Inter:wght@400;500;600&display=swap" rel="stylesheet">
  <link rel="stylesheet" href="assets/css/styles.css">
</head>
<body>
{DRAFT_BANNER if mode == "draft" else ""}  <a class="skip-link" href="#main">Skip to content</a>

{header(meta.get("nav", ""))}

{main}

{FOOTER}

  <script src="assets/js/main.js"></script>
</body>
</html>
'''
    page = keep(page, mode)
    if form_id:
        page = page.replace("YOUR_FORM_ID", form_id)
    if mode == "draft":
        page = re.sub(r'(src|href)="assets/', r'\1="../assets/', page)
    return page


def main():
    config = json.loads((ROOT / "tools" / "site-config.json").read_text())
    form_id = config.get("formspree_id", "").strip()
    public = ROOT / "public"
    shutil.rmtree(public, ignore_errors=True)
    shutil.copytree(ROOT / "assets", public / "assets")
    (ROOT / "draft").mkdir(exist_ok=True)
    problems = []
    for src in sorted((ROOT / "src").glob("*.html")):
        launch = render(src, "launch", form_id)
        left = re.findall(r"\[\[TODO[^\]]*\]\]", launch)
        if left:
            problems.append(f"{src.name}: {len(left)} placeholder(s) would reach the live site, e.g. {left[0]}")
        (public / src.name).write_text(launch)
        (ROOT / "draft" / src.name).write_text(render(src, "draft", form_id))
        print("wrote public/" + src.name, "and draft/" + src.name)
    if not form_id:
        print("WARNING: tools/site-config.json has no formspree_id; the bid form shows a call/email fallback.")
    if problems:
        print("\n".join(problems))
        sys.exit(1)


if __name__ == "__main__":
    main()
