"""Render the sphere readings as standalone pages, each readable without JS."""
from html import escape
import json
from pathlib import Path
import re
from string import Template

ROOT = Path(__file__).resolve().parents[1]
SRC = ROOT / "tools" / "gallery"
OUT = ROOT / "holding"
TEMPLATE = Template((SRC / "page.html").read_text())
# Reading order also sets the two neighbouring links in the sphere viewer.
ORDER = ("elijah", "watchman", "choice", "sight", "justice", "stations", "light",
         "wealth", "goodness", "life", "reliance", "sovereignty", "deeds", "presence", "words")
COLOURS = ("jade", "amber", "blue", "plum", "jade", "blue", "amber", "plum",
           "jade", "amber", "blue", "plum", "jade", "blue", "amber")
FIRST = {
    "slug": "elijah", "title": "John and Elijah",
    "question": "Why did John the Baptist deny being Elijah when Christ said he was?",
    "steps": [{"slug": slug, "label": label} for slug, label in [
        ("john", "John’s reply"), ("rose", "The rose"), ("lamp", "The lamp"),
        ("return", "What returns?"), ("christ", "Christ’s words")]]
}
readings = {"elijah": FIRST}
for file in sorted(SRC.glob("*.json")):
    for reading in json.loads(file.read_text()):
        slug = reading["slug"]
        assert slug not in readings and re.fullmatch("[a-z-]+", slug), slug
        steps = reading["steps"]
        assert len(steps) == len({s["slug"] for s in steps}) == 5, slug
        for step in steps:
            assert re.fullmatch("[a-z-]+", step["slug"]), step
            assert step["slug"] not in {"sphere", "together", "top", "sources", "readings", "reading"}
        readings[slug] = reading
assert len(readings) == len(ORDER) == len(COLOURS) and set(ORDER) == readings.keys()


def url(slug):
    return "/gallery/" if slug == "elijah" else f"/gallery/sphere/{slug}/"


def links(record):
    languages = {"en": "English", "ar": "العربية", "fa": "فارسی"}
    assert "en" in record and ("ar" in record or "fa" in record)
    out = []
    for code, label in languages.items():
        if code not in record:
            continue
        ref = record[code]
        assert re.fullmatch(r"[0-9]{9}", ref), ref
        if code != "en":
            label = f'<span lang="{code}" dir="rtl">{label}</span>'
        out.append(f'<a href="https://www.bahai.org/r/{ref}" hreflang="{code}">{label} ↗</a>')
    return "".join(out)


def overview(r):
    return f"""      <section data-view="sphere">
        <div class="title"><p class="kicker">The Sphere <i></i> Diagram 01</p>
          <h1 class="subject">{escape(r["title"])}</h1></div>
        <div class="prose">
          <p class="prompt">{escape(r["question"])}</p>
          <p>{escape(r["note"])}</p>
          <a class="credit" href="#sources">About this reading and its sources ↓</a>
        </div>
      </section>"""


def stop(step, i):
    return f"""      <section data-view="{step['slug']}">
        <div class="title"><p class="kicker">{i:02d} <i></i> {escape(step["label"])}</p>
          <h2>{escape(step["heading"])}</h2></div>
        <div class="prose">
          <p>{escape(step["body"])}</p>
          <p class="ref">{escape(step['ref'])}</p>
          <p class="links">{links(step)}</p>
        </div>
      </section>"""


def ending(r):
    result = r["ending"]
    return f"""      <section data-view="together">
        <div class="title"><p class="kicker">The Sphere <i></i> Both poles</p>
          <h2>{escape(result["heading"])}</h2></div>
        <div class="prose">
          <dl class="pair">
            <dt>{escape(r["steps"][0]["label"])}</dt><dd>{escape(result["left"])}</dd>
            <dt>{escape(r["steps"][-1]["label"])}</dt><dd>{escape(result["right"])}</dd>
          </dl>
          <p>{escape(result["body"])}</p>
          <p class="links">{links(result)}</p>
        </div>
      </section>"""


def story(r):
    if r is FIRST:
        return (SRC / "elijah.html").read_text().rstrip()
    return "\n".join([overview(r), *(stop(s, n) for n, s in enumerate(r["steps"], 1)), ending(r)])


def references(r):
    if r is FIRST:
        return (SRC / "elijah-sources.html").read_text().rstrip()
    refs = [f'      <li><h3>{escape(r["title"])}</h3><p>{escape(r["note"])}</p></li>']
    for step in r["steps"]:
        refs.append(f'      <li class="citation"><p>{escape(step["label"])} · {escape(step["ref"])}</p>'
                    f'<div>{links(step)}</div></li>')
    refs.append(f'      <li class="citation"><p>Both poles · Related passage</p><div>{links(r["ending"])}</div></li>')
    return "\n".join(refs)


ALIASES = {
    "elijah": "Elijah Elias Jesus Christ Baptist return prophet lamp",
    "stations": "unity servant distinction manifestation",
    "choice": "freedom free will destiny predestination fate astronomy",
    "presence": "unknowable essence know God",
    "life": "death resurrection Jesus gospel",
    "justice": "punishment revenge community protection",
    "wealth": "poverty generosity rich riches money",
    "light": "glass glassware light colors unity",
    "watchman": "knowledge garden love lover",
    "reliance": "employment reliance worship prayer",
    "deeds": "action intention service",
    "sight": "vision hear see eye attention",
    "sovereignty": "power king authority prophet",
    "words": "restraint speech silence",
    "goodness": "scorpion harm darkness",
}


def choice(k, index, current):
    r = readings[k]
    active = ' aria-current="page"' if k == current else ""
    topics = ("Kitáb-i-Íqán Some Answered Questions ‘Abdu’l‑Bahá Bahá’u’lláh" if r is FIRST else
              " ".join(dict.fromkeys(s["ref"] for s in r["steps"])))
    topics += " " + ALIASES.get(k, "") + " " + " ".join(s["label"] for s in r["steps"])
    return (f'      <a href="{url(k)}"{active} data-books="{escape(topics)}">'
            f'<span class="number">{index:02d}</span><span><strong>{escape(r["title"])}</strong>'
            f'<small>{escape(r["question"])}</small></span></a>')


for i, key in enumerate(ORDER):
    reading = readings[key]
    steps = reading["steps"]
    prev, nxt = ORDER[i - 1], ORDER[(i + 1) % len(ORDER)]
    labels = [escape(s["label"]) for s in steps]
    html = TEMPLATE.substitute(
        title="The Sphere" if reading is FIRST else escape(reading["title"]) + " · The Sphere",
        description=escape(reading["question"]), url=url(key), number=f"{i+1:02d}",
        count=len(ORDER), colour=COLOURS[i], arc=i % 7,
        prevurl=url(prev), prevtitle=escape(readings[prev]["title"]),
        nexturl=url(nxt), nexttitle=escape(readings[nxt]["title"]),
        poleA=labels[0], poleB=labels[4], story=story(reading), references=references(reading),
        choices="\n".join(choice(k, n, key) for n, k in enumerate(ORDER, 1)),
        lights="\n".join(f'          <button data-light="{n}" aria-label="{n}. {label}"><span>{label}</span></button>'
                         for n, label in enumerate(labels, 1)),
        steps="\n".join(f'      <a href="#{step["slug"]}"><span>{n:02d}</span> {labels[n-1]}</a>'
                        for n, step in enumerate(steps, 1)))
    page = OUT / url(key).strip("/") / "index.html"
    page.parent.mkdir(parents=True, exist_ok=True)
    page.write_text(html)

sitemap = OUT / "sitemap.xml"
lines = [line for line in sitemap.read_text().splitlines()
         if "www.empyrien.com/gallery/" not in line and "</urlset>" not in line]
lines.extend(f"  <url><loc>https://www.empyrien.com{url(k)}</loc></url>" for k in ORDER)
sitemap.write_text("\n".join([*lines, "</urlset>", ""]))
print(f"Built {len(ORDER)} sphere readings with {5*len(ORDER)} stops.")
