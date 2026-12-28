#!/usr/bin/env python3
"""Import the MIT-licensed Changesets reference site's published SSR markup.

Source: https://github.com/changesets/changesets/tree/808bb6e477f7c5f0da7022d42d6b1a404d6f998a/docs
The upstream LICENSE is retained at the Astro project root. Only HTML fragments
are imported; the reference site's Vue/VitePress runtime scripts are excluded.
"""

from concurrent.futures import ThreadPoolExecutor
from dataclasses import dataclass
from hashlib import sha256
from html import unescape
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urlsplit
from urllib.request import Request, urlopen
import argparse
import json
import re


REFERENCE = "https://changesets.dev"
REFERENCE_COMMIT = "808bb6e477f7c5f0da7022d42d6b1a404d6f998a"
ROOT = Path(__file__).resolve().parents[1]
ROUTES = (
    "/",
    "/guide/getting-started",
    "/guide/why",
    "/guide/technical-decisions",
    "/guide/config",
    "/guide/cli",
    "/guide/writing-changesets",
    "/guide/versioning-and-publishing",
    "/guide/automating",
    "/guide/backporting-changes",
    "/guide/fixed-packages",
    "/guide/linked-packages",
    "/guide/customize-changelog-format",
    "/guide/customize-commit-format",
    "/guide/snapshot-releases",
    "/guide/prereleases",
    "/guide/beyond-npm",
    "/guide/migration",
    "/packages/changelog-github",
    "/packages/config",
    "/packages/parse",
    "/faq",
    "/acknowledgements",
    "/blog/",
    "/blog/announcing-changesets-v3",
)
VOID_TAGS = set("area base br col embed hr img input link meta param source track wbr".split())
FRAGMENT_CLASSES = {
    "VPNav": "header",
    "VPLocalNav": "localNav",
    "VPSidebar": "sidebar",
    "VPContent": "content",
    "VPFooter": "footer",
}
INITIAL_CACHE_NAMES = {
    "/": "home",
    "/guide/getting-started": "guide",
    "/faq": "faq",
    "/blog/": "blog",
}


def page_id(path):
    return path.strip("/").replace("/", "-") or "home"


@dataclass
class Element:
    tag: str
    start: int
    is_layout: bool = False
    fragment: str | None = None


class ReferenceHTML(HTMLParser):
    """Locate the original element boundaries without serializing its HTML."""

    def __init__(self, source):
        super().__init__(convert_charrefs=False)
        self.source = source
        self.line_offsets = [0]
        self.line_offsets.extend(match.end() for match in re.finditer("\n", source))
        self.stack = []
        self.fragments = {}
        self.title = ""
        self.description = ""
        self.site_title = ""
        self.canonical = ""
        self.assets = set()
        self.feed(source)
        self.close()

    def source_offset(self):
        line, column = self.getpos()
        return self.line_offsets[line - 1] + column

    def handle_starttag(self, tag, attrs):
        attributes = dict(attrs)
        classes = attributes.get("class", "").split()
        is_layout = tag == "div" and "Layout" in classes
        inside_layout = any(element.is_layout for element in self.stack)
        fragment = None
        if self.stack and self.stack[-1].is_layout:
            fragment = next((FRAGMENT_CLASSES[c] for c in classes if c in FRAGMENT_CLASSES), None)
        if tag == "script" and inside_layout:
            raise ValueError("Unexpected script in rendered page layout")
        if tag == "meta":
            value = attributes.get("content", "")
            if attributes.get("name") == "description":
                self.description = value
            if attributes.get("property") == "og:site_name":
                self.site_title = value
            if attributes.get("property") == "og:url":
                self.canonical = value
        if inside_layout:
            for attribute in ("src", "poster", "href"):
                url = attributes.get(attribute)
                if url and (url.startswith("/assets/") or (attribute != "href" and url.startswith("/"))):
                    self.assets.add(url)
            for candidate in (attributes.get("srcset") or "").split(","):
                parts = candidate.strip().split()
                if parts and parts[0].startswith("/"):
                    self.assets.add(parts[0])
        if tag not in VOID_TAGS:
            self.stack.append(Element(tag, self.source_offset(), is_layout, fragment))

    def handle_startendtag(self, tag, attrs):
        self.handle_starttag(tag, attrs)
        if tag not in VOID_TAGS:
            self.stack.pop()

    def handle_endtag(self, tag):
        for index in range(len(self.stack) - 1, -1, -1):
            if self.stack[index].tag != tag:
                continue
            element = self.stack[index]
            del self.stack[index:]
            if element.fragment:
                if element.fragment in self.fragments:
                    raise ValueError(f"Duplicate layout fragment: {element.fragment}")
                end = self.source.index(">", self.source_offset()) + 1
                html = self.source[element.start:end]
                # Vue hydration sentinels have no visual purpose in static markup.
                self.fragments[element.fragment] = re.sub(r"<!--(?:\[-->|\]-->|-->)", "", html)
            return

    def handle_data(self, text):
        if len(self.stack) >= 2 and self.stack[-1].tag == "title" and self.stack[-2].tag == "head":
            self.title += text

    def handle_entityref(self, name):
        self.handle_data(unescape(f"&{name};"))

    def handle_charref(self, name):
        self.handle_data(unescape(f"&#{name};"))


def download(path, cache_dir):
    cache_names = [page_id(path)]
    if path in INITIAL_CACHE_NAMES:
        cache_names.append(INITIAL_CACHE_NAMES[path])
    if cache_dir:
        for name in cache_names:
            cached = cache_dir / f"{name}.html"
            if cached.exists():
                return cached.read_text(encoding="utf-8")
    request = Request(REFERENCE + path, headers={"User-Agent": "Astro reference documentation import"})
    with urlopen(request, timeout=30) as response:
        if response.status != 200 or urlsplit(response.geturl()).path != path:
            raise ValueError(f"Unexpected HTTP response for {path}: {response.status} {response.geturl()}")
        source = response.read().decode("utf-8")
    if cache_dir:
        (cache_dir / f"{page_id(path)}.html").write_text(source, encoding="utf-8")
    return source


def parse_page(path, cache_dir):
    page = ReferenceHTML(download(path, cache_dir))
    if page.canonical != REFERENCE + path or not page.title or not page.site_title:
        raise ValueError(f"Incomplete page metadata or unexpected canonical URL: {path}")
    for key in ("header", "content", "footer"):
        if key not in page.fragments:
            raise ValueError(f"Missing {key} on {path}")
    if REFERENCE_COMMIT not in page.fragments["footer"]:
        raise ValueError(f"Reference changed since commit {REFERENCE_COMMIT}: {path}")
    return page


def import_pages(cache_dir):
    if cache_dir:
        cache_dir.mkdir(parents=True, exist_ok=True)
    with ThreadPoolExecutor(max_workers=5) as executor:
        parsed = list(executor.map(lambda path: parse_page(path, cache_dir), ROUTES))
    shared = {}
    contents = {}
    records = []
    assets = set()
    for path, page in zip(ROUTES, parsed):
        record = {"path": path, "title": page.title, "description": page.description}
        for kind in ("header", "localNav", "sidebar", "content", "footer"):
            html = page.fragments.get(kind)
            if html is None:
                record[kind] = None
            elif kind == "content":
                identifier = page_id(path)
                # Repair the upstream CLI link to the existing configuration heading.
                if path == "/guide/cli":
                    html = html.replace("./config#snapshotprereleasetemplate", "./config#snapshot-prereleasetemplate")
                contents[identifier] = html
                record[kind] = identifier
            else:
                identifier = f"{kind}-{sha256(html.encode()).hexdigest()[:12]}"
                shared[identifier] = html
                record[kind] = identifier
        records.append(record)
        assets.update(page.assets)
    for directory, entries in ((ROOT / "src/markup/fragments", shared), (ROOT / "src/markup/pages", contents)):
        directory.mkdir(parents=True, exist_ok=True)
        for identifier, html in entries.items():
            (directory / f"{identifier}.html").write_text(html + "\n", encoding="utf-8")
        for previous in directory.glob("*.html"):
            if previous.stem not in entries:
                previous.unlink()
    data = {"referenceCommit": REFERENCE_COMMIT, "siteTitle": parsed[0].site_title, "pages": records}
    (ROOT / "src/data/site.json").write_text(json.dumps(data, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    print(f"Imported {len(records)} pages and {len(shared)} unique navigation/footer fragments.")
    print("Local assets referenced by markup:")
    for asset in sorted(assets):
        print(f"  {asset}")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--cache-dir", type=Path, help="Optional directory for captured reference HTML")
    import_pages(parser.parse_args().cache_dir)
