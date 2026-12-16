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
STUDIES = (
    (
        "four-ranks",
        "The four ranks",
        "Compare the order and spacing of five titles in the Báb’s Book of Names.",
        """
          <path class="study-gold" d="M48 31C78 31 83 67 104 67S139 49 160 49 185 31 216 31"/>
          <path class="study-jade" d="M48 49C77 49 80 31 104 31S135 67 160 67 187 67 216 67"/>
          <path class="study-jade" d="M48 67C77 67 82 49 104 49S137 31 160 31 191 49 216 49"/>
          <path class="study-muted" d="M48 85C78 85 82 103 104 103S138 103 160 103 190 85 216 85
                                       M48 103C77 103 80 85 104 85S139 85 160 85 183 103 216 103"/>
          <path class="study-pin" d="M48 31h.01M104 67h.01M160 49h.01M216 31h.01"/>
          <path class="study-pins" d="M48 49h.01M48 67h.01M48 85h.01M48 103h.01
                                    M216 49h.01M216 67h.01M216 85h.01M216 103h.01"/>
        """,
    ),
    (
        "letters-of-sorrow",
        "Letters of sorrow",
        "Count letters and compare abjad values in passages including the Sermon of Salutations.",
        """
          <path class="study-muted" d="M32 98h200M52 92v12M92 92v12M132 92v12M172 92v12M212 92v12"/>
          <circle class="study-jade" cx="132" cy="58" r="40"/>
          <text class="study-glyph" x="132" y="71" text-anchor="middle" lang="ar">ث</text>
          <path class="study-pin" d="M52 98h.01M132 98h.01M212 98h.01"/>
        """,
    ),
    (
        "six-words",
        "Six words in each clause",
        "Follow every seventh word through a passage of the Sermon of Salutations.",
        """
          <path class="study-grid" d="M57 25h150M57 42h150M57 59h150M57 76h150M57 93h150M57 110h150"/>
          <path class="study-gold" d="M202 25 174 42 146 59 118 76 90 93 62 110"/>
          <path class="study-pin" d="M202 25h.01M174 42h.01M146 59h.01M118 76h.01M90 93h.01M62 110h.01"/>
        """,
    ),
    (
        "nine-prayers",
        "One verse, two prayers",
        "See how two prayers by the Báb place new phrases inside Qurʾān 1.5.",
        """
          <path class="study-muted" d="M42 39h180M42 67h180M42 95h180"/>
          <path class="study-gold" d="M42 39h24m132 0h24M42 67h24m132 0h24M42 95h24m132 0h24"/>
          <path class="study-pins" d="M84 39h.01M96 39h.01M108 39h.01M120 39h.01M132 39h.01
                                     M144 39h.01M156 39h.01M168 39h.01M180 39h.01
                                     M120 67h.01M132 67h.01M144 67h.01"/>
        """,
    ),
    (
        "four-matches",
        "Where the numbers line up",
        "Compare abjad totals across four examples in Arabic and Persian.",
        """
          <path class="study-muted" d="M54 31h57m42 0h57M54 55h57m42 0h57
                                       M54 79h57m42 0h57M54 103h57m42 0h57"/>
          <path class="study-jade" d="M54 31h31m93 0h32M54 55h42m72 0h42
                                      M54 79h19m117 0h20M54 103h47m62 0h47"/>
          <path class="study-gold" d="M127 29h10m-10 4h10M127 53h10m-10 4h10
                                      M127 77h10m-10 4h10M127 101h10m-10 4h10"/>
          <path class="study-pins" d="M85 31h.01M178 31h.01M96 55h.01M168 55h.01
                                     M73 79h.01M190 79h.01M101 103h.01M163 103h.01"/>
        """,
    ),
)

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


def study_url(slug):
    return f"/gallery/studies/{slug}/"


def study_card(study):
    slug, title, description, preview = study
    return f"""      <li>
        <a class="study-card" href="{study_url(slug)}">
          <svg viewBox="0 0 264 134" aria-hidden="true">{preview.rstrip()}
          </svg>
          <div class="study-card-copy">
            <h3>{escape(title)}</h3>
            <p>{escape(description)}</p>
            <span class="study-arrow" aria-hidden="true">↗</span>
          </div>
        </a>
      </li>"""


def study_collection():
    cards = "\n".join(map(study_card, STUDIES))
    return f"""<section id="diagrams" class="studies" tabindex="-1" aria-labelledby="diagrams-title">
  <div class="frame">
    <header class="studies-header">
      <h2 id="diagrams-title">Study diagrams</h2>
      <p>Trace the order of words, count letters and compare manuscripts. These interactive studies come from the <a href="/wordofgod/">Word of God project</a>. More diagrams are coming.</p>
    </header>
    <ul class="study-grid-list">
{cards}
    </ul>
  </div>
</section>"""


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
        studiesurl="#diagrams" if reading is FIRST else "/gallery/#diagrams",
        studies=study_collection() + "\n" if reading is FIRST else "",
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
lines.extend(f"  <url><loc>https://www.empyrien.com{study_url(study[0])}</loc></url>" for study in STUDIES)
sitemap.write_text("\n".join([*lines, "</urlset>", ""]))
print(f"Built {len(ORDER)} sphere readings with {5*len(ORDER)} stops.")
