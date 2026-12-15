"""Check local HTML links, fragments, and CSS assets. No network or dependencies."""
import re
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import unquote, urlsplit

ROOT = Path(__file__).resolve().parents[1]
URLS = re.compile(r"""url\(\s*(['"]?)([^)'"]+)\1\s*\)""", re.I)

class Page(HTMLParser):
    def __init__(self, source):
        super().__init__()
        self.ids = set()
        self.refs = []
        self.feed(source)

    def handle_starttag(self, tag, attrs):
        self.ids.update(v for k, v in attrs if k == "id" and v)
        self.refs.extend(v for k, v in attrs if k in {"href", "src", "poster"} and v)
        for key, value in attrs:
            if key == "srcset" and value:
                self.refs.extend(candidate.strip().split()[0] for candidate in value.split(",") if candidate.strip())

def verify(root=ROOT):
    pages = [root / "index.html", *sorted((root / "projects").glob("*.html")),
             root / "archive/cyberdeck/index.html"]
    parsed = {p: Page(p.read_text(encoding="utf-8-sig")) for p in pages}
    references = [(p, v) for p, page in parsed.items() for v in page.refs]
    css = [*(root / "assets/css").glob("*.css"), *(root / "archive/cyberdeck/css").glob("*.css")]
    references.extend((p, m.group(2).strip()) for p in css
                      for m in URLS.finditer(p.read_text(encoding="utf-8-sig")))
    cyber = root / "archive/cyberdeck"
    legacy = (cyber / "js/cyberdeck.js").read_text(encoding="utf-8-sig")
    for media in re.findall(r"""['"](memes/[^'"]+\.mp4)['"]""", legacy):
        references.append((cyber / "index.html", media))
    errors = []
    checked = 0
    for page, raw in references:
        url = urlsplit(raw)
        if url.scheme or url.netloc or raw.startswith("//"):
            continue
        if url.path.startswith("/"):
            errors.append((page, raw, "use a relative URL for GitHub Pages subpaths"))
            continue
        resolved = (page.parent / unquote(url.path)).resolve() if url.path else page
        if resolved.is_dir():
            resolved /= "index.html"
        checked += 1
        if not resolved.is_relative_to(root) or not resolved.is_file():
            errors.append((page, raw, "missing local target"))
        elif url.fragment and resolved.suffix.lower() == ".html":
            doc = parsed.get(resolved) or Page(resolved.read_text(encoding="utf-8-sig"))
            if unquote(url.fragment) not in doc.ids:
                errors.append((page, raw, "missing page fragment"))
    if errors:
        raise SystemExit("\n".join(f"{page.relative_to(root)}: {raw} ({problem})"
                                   for page, raw, problem in errors))
    print(f"Passed: {checked} local references, {len(pages)} pages, {len(css)} stylesheets.")

if __name__ == "__main__":
    verify()
