"""Render the public codification as an HTML table and a Markdown table."""
from html import escape
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1] / "holding" / "codification"
guide = json.loads((ROOT / "guide.json").read_text())
entries = guide["entries"]
sources = guide["sources"]
columns = ("Domain", "Category", "Property", "Notes", "References")
domains = list(dict.fromkeys(row["domain"] for row in entries))
assert len({row["id"] for row in entries}) == len(entries), "Row IDs must be unique"
assert all(row["sources"] and row["property"] and row["notes"].strip() for row in entries)
starting_points = (
    ("r16", "Merit and service"),
    ("r62", "Constructive disagreement"),
    ("r25", "Progressive revelation"),
    ("r32", "Science and religion"),
    ("economic-justice", "Economic justice"),
)


def link(url, title):
    return f'<a href="{escape(url, quote=True)}">{escape(title)}</a>'


def references(entry):
    links = [link(sources[key]["url"], sources[key]["title"]) for key in entry["sources"]]
    first, *rest = links
    if not rest:
        return first
    count = len(rest)
    label = f"{count} more " + ("source" if count == 1 else "sources")
    return (first + f'<details class="other-sources"><summary>{label}</summary><ul>'
            + "".join(f"<li>{item}</li>" for item in rest) + "</ul></details>")


def note_paragraphs(entry):
    return entry["notes"].split("\n\n")


def table_row(entry):
    domain = escape(entry["domain"])
    category = escape(entry["category"])
    notes_html = "".join(f"<p>{escape(paragraph)}</p>" for paragraph in note_paragraphs(entry))
    sources_html = references(entry)
    row_label = f'Row {entry["workbook_row"]}'
    if entry["workbook_row"] == guide["provenance"]["outline_row"]:
        row_label += " · outline"
    title_link = link("#" + entry["id"], entry["title"])
    return f'''<tr id="{escape(entry["id"])}" data-domain="{domain}">
  <td class="domain-col">{domain}</td>
  <td class="category-col"><span class="small-screen domain-label">{domain}</span>{category}<small class="origin">{row_label}</small></td>
  <th scope="row" class="property-col">
    <small class="compact-context">{domain} · {category} · {row_label}</small>
    <span class="topic">{title_link}</span><span class="statement">{escape(entry["property"])}</span>
    <div class="small-screen expanded-notes">{notes_html}</div>
    <details class="small-screen mobile-details"><summary>References</summary><div>{sources_html}</div></details>
  </th>
  <td class="note-col">{notes_html}</td>
  <td class="ref-col">{sources_html}</td>
</tr>'''


base = guide["canonical_url"]
title = escape(guide["title"])
table_rows = "\n".join(table_row(row) for row in entries)
start_links = "".join(f'<li>{link("#" + entry_id, label)}</li>'
                      for entry_id, label in starting_points)
domain_options = "".join(f'<option>{escape(name)}</option>' for name in domains)
classes = ("domain-col", "category-col", "property-col", "note-col", "ref-col")
table_head = "".join(f'<th scope="col" class="{css_class}">{title}</th>'
                     for css_class, title in zip(classes, columns))
html = f'''<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="theme-color" content="#f9f8f4">
  <title>{title} · Empyrien</title>
  <meta name="description" content="What distinguishes the Bahá’í Faith, which long-standing problems its teachings address, and how they apply today. A searchable table with sources.">
  <link rel="canonical" href="{base}">
  <link rel="icon" href="/favicon.svg" type="image/svg+xml">
  <link rel="alternate" type="text/markdown" href="brief.md" title="Markdown table">
  <link rel="alternate" type="application/json" href="guide.json" title="Structured table">
  <meta property="og:title" content="{title}">
  <meta property="og:url" content="{base}">
  <link rel="stylesheet" href="index.css">
  <script src="index.js" defer></script>
</head>
<body>
<a class="skip" href="#directory">Skip to table</a>
<header><a class="brand" href="/">Empyrien</a><nav aria-label="Explore Empyrien"><a href="/journey/">The Journey</a><a href="/wordofgod/">Research</a></nav></header>
<main id="main">
  <h1>{title}</h1>
  <p class="intro">What distinguishes the Bahá’í Faith? This workbook-based guide explores the teachings and institutions Bahá’u’lláh brought, the long-standing problems they address, and what they can look like in practice today.</p>
  <nav class="starting-points" aria-label="Suggested starting points"><ul>{start_links}</ul></nav>
  <div class="toolbar">
    <div id="filters" hidden>
      <div class="control"><label for="query">Search</label><input id="query" type="search" autocomplete="off" placeholder="Search the table"></div>
      <div class="control"><label for="domain">Domain</label><select id="domain"><option value="">All domains</option>{domain_options}</select></div>
    </div>
    <p class="formats">Download <a href="brief.md">Markdown</a> <span aria-hidden="true">/</span> <a href="guide.json">JSON</a></p>
  </div>
  <div class="table-heading"><p id="count" role="status">{len(entries)} entries</p><a href="#edition">Edition note</a></div>
  <table id="directory" tabindex="-1"><caption class="visually-hidden">{title}. Entries in workbook order.</caption>
    <colgroup>{''.join(f'<col class="{c}">' for c in classes)}</colgroup>
    <thead><tr>{table_head}</tr></thead>
    <tbody>
{table_rows}
    </tbody>
  </table>
  <p id="no-results" hidden>No entries match. <button type="button" id="clear">Clear filters</button></p>
  <div id="edition">
    <p><strong>Edition note.</strong> {escape(guide["provenance"]["scope"])}</p>
    <p>The Notes column contains Empyrien’s editorial analysis and illustrative applications. References link to the Bahá’í writings, institutional guidance, and other sources used for each entry.</p>
  </div>
</main>
<footer><a href="/">Empyrien</a><a href="#main">Back to top ↑</a></footer>
</body>
</html>
'''
(ROOT / "index.html").write_text(html)


def md_cell(value):
    return value.replace("|", r"\|").replace("\n", " ")


md = [f'# {guide["title"]}', '', guide["attribution"], '',
      f'[Web table]({base}) · [JSON]({base}guide.json)', '',
      '| Workbook row | ' + ' | '.join(columns) + ' |',
      '| --- | --- | --- | --- | --- | --- |']
for row in entries:
    citations = ' · '.join(f'[{md_cell(sources[key]["title"])}][{key}]' for key in row["sources"])
    prop = f'**{md_cell(row["title"])}.** {md_cell(row["property"])}'
    notes = "<br><br>".join(md_cell(paragraph) for paragraph in note_paragraphs(row))
    cells = [str(row["workbook_row"]), md_cell(row["domain"]), md_cell(row["category"]),
             prop, notes, citations]
    md.append('| ' + ' | '.join(cells) + ' |')
md += ['', guide["provenance"]["scope"], '']
for key, source in sources.items():
    md.append(f'[{key}]: {source["url"]}')
(ROOT / "brief.md").write_text('\n'.join(md) + '\n')
