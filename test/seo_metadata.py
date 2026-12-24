#!/usr/bin/env python3
"""Checks the title, description and link-preview tags of every public page.

    python3 test/seo_metadata.py _site            # the built site
    python3 test/seo_metadata.py _site --live     # the same pages, as the web server sends them
    python3 test/seo_metadata.py _site --live --report result.json

The built folder says which pages exist. With --live the pages are read from the website, with a
browser's name and with those of link-preview crawlers. Only the HTML is read: no JavaScript runs.
Exits 1 if any check fails; warnings do not fail. Needs nothing outside the Python standard library.
"""

import argparse
import concurrent.futures
import datetime
import json
import re
import struct
import sys
import urllib.error
import urllib.request
from html.parser import HTMLParser
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent

# Section pages: what follows the name in the title, and the description.
EXPECTED = {
    "/": ("Speech AI Researcher", "Ph.D. Candidate at DAU, working on speech AI and low-resource languages."),
    "/research/": ("Research", "Research in speech synthesis, voice conversion, and speech signal processing."),
    "/publications/": ("Publications", "Research publications in international conferences and academic journals."),
    "/projects/": ("Projects", "Speech AI projects, models, datasets, and research demonstrations."),
    "/cv/": ("Curriculum Vitae", "Academic background, research experience, and professional achievements."),
    "/teaching/": ("Teaching", "Teaching experience, academic courses, and learning resources."),
    "/blog/": ("Blog", "Research insights, academic experiences, and memorable journeys."),
    "/contact/": ("Contact", "Connect for research collaborations and professional inquiries."),
    "/news/": ("News", "Research updates, academic milestones, and conference highlights."),
}

# Pages written in someone else's name.
OTHER_AUTHORS = {"/diwali-2026/index1.html": "Maheshkumar M. Purohit"}

# Words of the long biography that once stood in for every missing description.
BIOGRAPHY = ("Signal Processing at Dhirubhai", "Research in speech synthesis (TTS", "Candidate in Speech and Audio")

# Each of these appears exactly once on every page.
REQUIRED = (
    "description", "og:title", "og:description", "og:url", "og:type", "og:site_name", "og:image",
    "twitter:card", "twitter:title", "twitter:description", "twitter:image",
)  # fmt: skip
# Longer than this is a failure. Shorter than the aim only warns.
AIM, LONGEST = 50, 95

AGENTS = {
    "browser": "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/141.0 Safari/537.36",
    "WhatsApp": "WhatsApp/2.24.1 A",
    "Facebook": "facebookexternalhit/1.1 (+http://www.facebook.com/externalhit_uatext.php)",
    "X": "Twitterbot/1.0",
    "LinkedIn": "LinkedInBot/1.0 (compatible; Mozilla/5.0; +http://www.linkedin.com)",
    "Google": "Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)",
}


def setting(name):
    config = (ROOT / "_config.yml").read_text(encoding="utf-8")
    match = re.search(rf"^{name}:[ \t]*([^#\n]*)", config, re.M)
    return match.group(1).strip().strip("\"'") if match else ""


SITE = setting("url") + setting("baseurl")
OWNER = " ".join(filter(None, (setting(key) for key in ("first_name", "middle_name", "last_name"))))


def front_matter(path):
    text = path.read_text(encoding="utf-8")
    if not text.startswith("---"):
        return {}
    values = {}
    keys = r"^(seo_title|seo_description|permalink|redirect|published|date):[ \t]*(.*)$"
    for key, value in re.findall(keys, text.split("\n---", 1)[0], re.M):
        value = value.strip()
        if len(value) > 1 and value[0] == value[-1] and value[0] in "\"'":
            value = value[1:-1].replace('\\"', '"')
        values[key] = value
    return values


def sources():
    """Every page, post and project that has its own address, as its source file describes it."""
    for path in sorted(ROOT.glob("_pages/*.md")):
        data = front_matter(path)
        if "permalink" in data:
            yield path, data["permalink"], data
    for path in sorted(ROOT.glob("_posts/*.md")):
        data = front_matter(path)
        yield path, data.get("permalink") or f"/blog/{path.stem[:4]}/{path.stem[11:]}/", data
    for path in sorted(ROOT.glob("_projects/*.md")):
        data = front_matter(path)
        yield path, data.get("permalink") or f"/projects/{path.stem}/", data


def held_back(path, data):
    """A draft, or a post dated in the future: Jekyll leaves it out, so there is no page to check."""
    day = re.match(r"\d{4}-\d{2}-\d{2}", data.get("date") or path.name)
    return data.get("published") == "false" or bool(day and day.group() > datetime.date.today().isoformat())


class Head(HTMLParser):
    """The tags in <head> that search engines and link previews read."""

    def __init__(self, html):
        super().__init__(convert_charrefs=True)
        self.titles, self.metas, self.canonicals, self.scripts, self.misplaced = [], {}, [], [], []
        self.refresh = None
        self.text = ""
        self._in_head, self._collect = True, None
        self.feed(html)

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if tag == "body":
            self._in_head = False
        key = (a.get("property") or a.get("name")) if tag == "meta" else None
        preview = bool(key) and (key == "description" or key.startswith(("og:", "twitter:", "article:")))
        canonical = tag == "link" and a.get("rel") == "canonical"
        if not self._in_head:
            if preview or canonical:
                self.misplaced.append(key or "canonical")
            return
        if tag == "title":
            self._collect = ("title", [])
        elif tag == "script" and a.get("type") == "application/ld+json":
            self._collect = ("script", [])
        elif preview or key == "robots":
            self.metas.setdefault(key, []).append(a.get("content") or "")
        elif tag == "meta" and (a.get("http-equiv") or "").lower() == "refresh":
            match = re.search(r"url=\s*['\"]?([^'\"]+)", a.get("content") or "", re.I)
            self.refresh = match.group(1).strip() if match else None
        elif canonical:
            self.canonicals.append(a.get("href") or "")

    def handle_data(self, data):
        if self._collect:
            self._collect[1].append(data)

    def handle_endtag(self, tag):
        if self._collect and tag == self._collect[0]:
            (self.titles if tag == "title" else self.scripts).append("".join(self._collect[1]).strip())
            self._collect = None
        if tag == "head":
            self._in_head = False

    def one(self, key):
        values = self.metas.get(key, [])
        return values[0] if values else None

    def summary(self):
        """The tags as plain data, to compare one reading of a page with another."""
        return {"title": self.titles, "canonical": self.canonicals, **{k: v for k, v in sorted(self.metas.items())}}


def image_size(data):
    if data[:8] == b"\x89PNG\r\n\x1a\n":
        return struct.unpack(">II", data[16:24])
    if data[:2] != b"\xff\xd8":
        return None
    at = 2
    while at + 9 < len(data) and data[at] == 0xFF:
        marker, length = data[at + 1], struct.unpack(">H", data[at + 2 : at + 4])[0]
        if 0xC0 <= marker <= 0xCF and marker not in (0xC4, 0xC8, 0xCC):
            height, width = struct.unpack(">HH", data[at + 5 : at + 9])
            return width, height
        at += 2 + length
    return None


def inventory(build):
    """Address -> built file, for every public page."""
    pages, skipped = {}, []
    for file in sorted(build.rglob("*.html")):
        url = re.sub(r"index\.html$", "", "/" + file.relative_to(build).as_posix())
        if re.fullmatch(r"/google[0-9a-f]+\.html", url):
            skipped.append(url)  # Google's ownership file: one line of text, not a page
        else:
            pages[url] = file
    return pages, skipped


def fetch(url, agent):
    request = urllib.request.Request(url, headers={"User-Agent": AGENTS[agent]})
    try:
        with urllib.request.urlopen(request, timeout=40) as response:
            return response.status, response.geturl(), dict(response.headers), response.read()
    except urllib.error.HTTPError as error:
        return error.code, url, dict(error.headers), error.read()
    except (urllib.error.URLError, TimeoutError) as error:
        return 0, url, {}, str(error).encode()


def destination(url, head):
    """Where a page says it lives: itself, or the page on this site that it forwards to."""
    if head.refresh and url != "/404.html":  # the error page goes home later but is not the home page
        target = head.refresh.removeprefix(SITE)
        if target.startswith("/"):
            return target
    return url


def check_page(url, head, heads, build, fail, warn):
    owner = OTHER_AUTHORS.get(url, OWNER)
    missing_page = url == "/404.html"
    forwards_away = head.refresh is not None and destination(url, head) == url and not missing_page
    target = destination(url, head)

    if head.misplaced:
        fail(url, f"preview tags outside <head>: {head.misplaced}")
    if len(head.titles) != 1:
        fail(url, f"{len(head.titles)} <title> tags")
    for key in REQUIRED:
        if len(head.metas.get(key, [])) != 1:
            fail(url, f"{len(head.metas.get(key, []))} {key} tags, expected 1")
    for key, values in head.metas.items():
        if len(values) > 1 and key not in REQUIRED:
            fail(url, f"duplicate {key} tags")
        if not all(value.strip() for value in values):
            fail(url, f"empty {key} tag")

    title = head.titles[0] if head.titles else ""
    if not re.fullmatch(rf"{re.escape(owner)} \| (?![a-z\s]).+", title):
        fail(url, f'title is not "{owner} | Page Title": {title!r}')
    for key in ("og:title", "twitter:title"):
        if head.one(key) != title:
            fail(url, f"{key} differs from the title: {head.one(key)!r}")
    if head.one("og:site_name") != owner:
        fail(url, f"og:site_name is {head.one('og:site_name')!r}")

    description = head.one("description") or ""
    for key in ("og:description", "twitter:description"):
        if head.one(key) != description:
            fail(url, f"{key} differs from the description: {head.one(key)!r}")
    if len(description) > LONGEST:
        fail(url, f"description is {len(description)} characters, the limit is {LONGEST}")
    elif len(description) < AIM and not missing_page:
        warn(url, f"description is {len(description)} characters, aim for {AIM}-{LONGEST}")

    everything = " ".join([title, *(v for values in head.metas.values() for v in values), *head.scripts])
    for words in BIOGRAPHY:
        if words in everything:
            fail(url, f"the home biography is in the head: {words!r}")

    expected = SITE + target
    if missing_page:
        if head.canonicals:
            fail(url, "the 'page not found' page must not claim an address")
    elif head.canonicals != [expected]:
        fail(url, f"canonical is {head.canonicals}, expected {expected}")
    if head.one("og:url") != expected:
        fail(url, f"og:url is {head.one('og:url')!r}, expected {expected}")
    if target not in heads:
        fail(url, f"points to {target}, which was not built")
    elif target != url:
        other = heads[target]
        if (title, description) != ((other.titles or [""])[0], other.one("description")):
            fail(url, f"forwards to {target} but does not carry that page's title and description")

    if (missing_page or forwards_away) and "noindex" not in (head.one("robots") or ""):
        fail(url, "should be noindex")
    kind = "article" if re.fullmatch(r"/blog/\d{4}/[^/]+/", target) else "website"
    if head.one("og:type") != kind:
        fail(url, f"og:type is {head.one('og:type')!r}, expected {kind!r}")

    image = head.one("og:image") or ""
    if head.one("twitter:image") != head.one("og:image"):
        fail(url, "twitter:image differs from og:image")
    if head.one("twitter:card") != "summary_large_image":
        fail(url, f"twitter:card is {head.one('twitter:card')!r}")
    if not image.startswith(SITE + "/"):
        fail(url, f"og:image is not a full address on this site: {image!r}")
    else:
        file = build / image.removeprefix(SITE + "/").split("?")[0]
        data = file.read_bytes() if file.is_file() else b""
        size = image_size(data)
        if not size:
            fail(url, f"og:image is not a PNG or JPEG in the build: {image}")
        elif len(data) >= 600_000 or size[0] < 300 or size[0] / size[1] > 4:
            fail(url, f"og:image breaks WhatsApp's limits ({size[0]}x{size[1]}, {len(data)} bytes)")

    for script in head.scripts:
        try:
            json.loads(script)
        except ValueError:
            fail(url, "structured data is not valid JSON")


def check_site(heads, build, fail, warn):
    """Checks that need more than one page."""
    for url, (suffix, description) in EXPECTED.items():
        head = heads.get(url)
        if not head:
            fail(url, "section page is missing")
            continue
        if head.titles != [f"{OWNER} | {suffix}"]:
            fail(url, f"title should be '{OWNER} | {suffix}', is {head.titles}")
        if head.one("description") != description:
            fail(url, f"description should be {description!r}, is {head.one('description')!r}")

    general = {EXPECTED["/blog/"][1], EXPECTED["/projects/"][1], EXPECTED["/"][1]}
    for path, url, data in sources():
        name = path.relative_to(ROOT).as_posix()
        head = heads.get(url)
        if not head:
            if not held_back(path, data):
                fail(url, f"{name} has no built page")
            continue
        if destination(url, head) != url:
            continue  # it only forwards, and was checked against the page it forwards to
        if not data.get("seo_title") or not data.get("seo_description"):
            warn(url, f"{name} has no seo_title or seo_description; the text was made from the page")
        if data.get("seo_title") and head.titles != [f"{OWNER} | {data['seo_title']}"]:
            fail(url, f"title {head.titles} does not match {name}")
        if data.get("seo_description") and head.one("description") != data["seo_description"]:
            fail(url, f"description does not match {name}")
        if path.parent.name in ("_posts", "_projects") and head.one("description") in general:
            fail(url, f"{name} uses a general description")

    listed = [url for url, head in heads.items() if "noindex" not in (head.one("robots") or "") and destination(url, head) == url]
    for label, value in (("title", lambda h: h.titles[:1]), ("description", lambda h: h.metas.get("description", [])[:1])):
        seen = {}
        for url in listed:
            seen.setdefault(tuple(value(heads[url])), []).append(url)
        for urls in seen.values():
            if len(urls) > 1:
                fail(urls[1], f"same {label} as {urls[0]}")

    sitemap = build / "sitemap.xml"
    if not sitemap.is_file():
        fail("/sitemap.xml", "missing")
        return
    for address in re.findall(r"<loc>([^<]+)</loc>", sitemap.read_text(encoding="utf-8")):
        url = address.removeprefix(SITE)
        if address.endswith((".pdf", ".bib")):
            continue
        if url not in heads:
            fail(url, "in sitemap.xml but not checked")
        elif url not in listed:
            fail(url, "in sitemap.xml although it is noindex or only forwards")


def read_live(pages, agents, fail):
    """Reads each page from the website with each agent; returns the first agent's tags."""
    jobs = [(url, agent) for url in pages for agent in agents]
    with concurrent.futures.ThreadPoolExecutor(8) as pool:
        replies = dict(zip(jobs, pool.map(lambda job: fetch(SITE + job[0], job[1]), jobs)))

    heads, served = {}, {}
    for url in pages:
        for agent in agents:
            status, final, headers, body = replies[url, agent]
            if status != 200 or final != SITE + url:
                fail(url, f"{agent}: status {status}, address {final}")
                continue
            head = Head(body.decode("utf-8", "replace"))
            if url not in heads:
                heads[url] = head
                served[url] = {"status": status, **{k.lower(): v for k, v in headers.items()}}
            elif head.summary() != heads[url].summary():
                fail(url, f"{agent} is sent different tags from {agents[0]}")

    # An address typed without its closing slash must lead to the same page.
    folders = [url for url in pages if url.endswith("/") and url != "/"]
    with concurrent.futures.ThreadPoolExecutor(8) as pool:
        for url, reply in zip(folders, pool.map(lambda u: fetch(SITE + u.rstrip("/"), "WhatsApp"), folders)):
            if reply[0] != 200 or reply[1] != SITE + url:
                fail(url, f"without the slash: status {reply[0]}, address {reply[1]}")

    images = sorted({h.one("og:image") for h in heads.values() if h.one("og:image")})
    for image in images:
        status, _, headers, body = fetch(image, "WhatsApp")
        if status != 200 or not headers.get("Content-Type", "").startswith("image/") or not image_size(body):
            fail(image.removeprefix(SITE), f"preview picture: status {status}, type {headers.get('Content-Type')}")
    return heads, served


def main():
    parser = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    parser.add_argument("build", type=Path, help="the built site, normally _site")
    parser.add_argument("--live", action="store_true", help=f"read the pages from {SITE}")
    parser.add_argument("--report", type=Path, help="write every page's tags and the failures as JSON")
    args = parser.parse_args()

    failures, warnings = [], []

    def fail(url, problem):
        failures.append((url, problem))

    def warn(url, problem):
        warnings.append((url, problem))

    pages, skipped = inventory(args.build)
    if not pages:
        sys.exit(f"no pages found in {args.build}")
    served = {}
    if args.live:
        heads, served = read_live(pages, list(AGENTS), fail)
    else:
        heads = {url: Head(file.read_text(encoding="utf-8")) for url, file in pages.items()}

    for url, head in heads.items():
        check_page(url, head, heads, args.build, fail, warn)
    check_site(heads, args.build, fail, warn)

    where = f"{SITE} as {', '.join(AGENTS)}" if args.live else str(args.build)
    print(f"Checked {len(heads)} of {len(pages)} pages from {where}")
    print(f"Not pages, skipped: {', '.join(skipped) or 'none'}")
    for url, problem in warnings:
        print(f"warn {url}: {problem}")
    for url, problem in failures:
        print(f"FAIL {url}: {problem}")
    print(f"{len(failures)} failure(s), {len(warnings)} warning(s)")

    if args.report:
        report = {
            "pages": {url: {**head.summary(), "response": served.get(url, {})} for url, head in heads.items()},
            "failures": failures,
            "warnings": warnings,
        }
        args.report.write_text(json.dumps(report, indent=1, ensure_ascii=False), encoding="utf-8")
    return 1 if failures else 0


if __name__ == "__main__":
    sys.exit(main())
