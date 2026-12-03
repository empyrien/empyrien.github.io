"""Render the public codification as an HTML table and a Markdown table."""
from html import escape
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1] / "holding" / "codification"
guide = json.loads((ROOT / "guide.json").read_text())
entries = guide["entries"]
sources = guide["sources"]
themes = guide["themes"]
highlights = guide["highlights"]
entry_by_id = {entry["id"]: entry for entry in entries}
featured_ids = {item["entry"] for item in highlights}
columns = ("Domain", "Category", "Property", "Notes", "References")
domains = list(dict.fromkeys(row["domain"] for row in entries))
assert len(entry_by_id) == len(entries), "Row IDs must be unique"
assert all(row["sources"] and row["property"] and row["notes"].strip() for row in entries)
assert [key for theme in themes for key in theme["entries"]] == list(entry_by_id)
assert featured_ids <= entry_by_id.keys()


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
    workbook_row = entry["workbook_row"]
    row_label = f"Row {workbook_row}" if workbook_row is not None else ""
    if workbook_row == guide["provenance"]["outline_row"]:
        row_label += " · outline"
    origin = f'<small class="origin">{row_label}</small>' if row_label else ""
    compact_context = " · ".join(filter(None, (domain, category, row_label)))
    title_link = link("#" + entry["id"], entry["title"])
    featured = ' class="featured-entry"' if entry["id"] in featured_ids else ""
    return f'''<tr id="{escape(entry["id"])}" data-domain="{domain}"{featured}>
  <td class="domain-col">{domain}</td>
  <td class="category-col"><span class="small-screen domain-label">{domain}</span>{category}{origin}</td>
  <th scope="row" class="property-col">
    <small class="compact-context">{compact_context}</small>
    <span class="topic">{title_link}</span><span class="statement">{escape(entry["property"])}</span>
    <div class="small-screen expanded-notes">{notes_html}</div>
    <details class="small-screen mobile-details"><summary>References</summary><div>{sources_html}</div></details>
  </th>
  <td class="note-col">{notes_html}</td>
  <td class="ref-col">{sources_html}</td>
</tr>'''


def table_group(theme):
    slug = escape(theme["id"])
    heading = escape(theme["title"])
    description = escape(theme["description"])
    rows = "\n".join(table_row(entry_by_id[key]) for key in theme["entries"])
    return f'''<tbody data-theme="{slug}">
  <tr class="theme-row" id="theme-{slug}"><th colspan="5" scope="rowgroup">
    <h3>{heading}</h3><p>{description}</p>
  </th></tr>
{rows}
</tbody>'''


def topic_options(theme):
    options = "".join(f'<option value="{escape(key)}">{escape(entry_by_id[key]["title"])}</option>'
                      for key in theme["entries"])
    return f'<optgroup label="{escape(theme["title"])}">{options}</optgroup>'


base = guide["canonical_url"]
title = escape(guide["title"])
table_groups = "\n".join(table_group(theme) for theme in themes)
highlight_cards = "\n".join(
    f'<li><a href="#{escape(item["entry"])}"><strong>{escape(item["question"])}</strong>'
    f'<span>{escape(item["description"])}</span></a></li>' for item in highlights
)
theme_links = "".join(f'<li>{link("#theme-" + theme["id"], theme["title"])}</li>' for theme in themes)
domain_options = "".join(f'<option>{escape(name)}</option>' for name in domains)
graph_options = "".join(topic_options(theme) for theme in themes)
graph_data = json.dumps(guide["graph"], ensure_ascii=False).replace("<", r"\u003c")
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
  <link rel="stylesheet" href="graph.css">
  <script type="module" src="index.js"></script>
</head>
<body>
<a class="skip" href="#directory">Skip to entries</a>
<header><a class="brand" href="/">Empyrien</a><nav aria-label="Explore Empyrien"><a href="/journey/">The Journey</a><a href="/wordofgod/">Research</a></nav></header>
<main id="main">
  <h1>{title}</h1>
  <p class="intro">What does the Bahá’í Faith offer a world struggling to live and act together? Explore its teachings, the problems they address, and how they connect.</p>
  <div id="view-toggle" class="view-toggle" role="group" aria-label="View mode" hidden>
    <button type="button" data-view="table" aria-controls="table-view" aria-pressed="true">Reading guide</button>
    <button type="button" data-view="graph" aria-controls="graph-view" aria-pressed="false">Relationship graph</button>
  </div>
  <div id="table-view">
  <section class="highlights" aria-labelledby="highlights-title">
    <h2 id="highlights-title">Questions that matter now</h2>
    <ul>{highlight_cards}</ul>
  </section>
  <section class="reading" aria-labelledby="reading-title">
    <h2 id="reading-title">Read by theme</h2>
    <nav class="theme-links" aria-label="Reading themes"><ul>{theme_links}</ul></nav>
  <div class="toolbar">
    <div id="filters" hidden>
      <div class="control"><label for="query">Search</label><input id="query" type="search" autocomplete="off" placeholder="Search the table"></div>
      <div class="control"><label for="domain">Domain</label><select id="domain"><option value="">All domains</option>{domain_options}</select></div>
    </div>
    <p class="formats">Download <a href="brief.md">Markdown</a> <span aria-hidden="true">/</span> <a href="guide.json">JSON</a></p>
  </div>
  <div class="table-heading"><p id="count" role="status">{len(entries)} entries</p><a href="#edition">Edition note</a></div>
  <table id="directory" tabindex="-1"><caption class="visually-hidden">{title}. Entries grouped by theme.</caption>
    <colgroup>{''.join(f'<col class="{c}">' for c in classes)}</colgroup>
    <thead><tr>{table_head}</tr></thead>
{table_groups}
  </table>
  <p id="no-results" hidden>No entries match. <button type="button" id="clear">Clear filters</button></p>
  </section>
  </div>
  <section id="graph-view" aria-labelledby="graph-title" tabindex="-1" hidden>
    <div class="graph-bar">
      <a id="graph-exit" href="./" aria-label="Return to reading guide"><span aria-hidden="true">←</span> <span>Reading guide</span></a>
      <div class="graph-heading"><h2 id="graph-title">Relationship graph</h2>
        <p>{len(entries)} topics <span aria-hidden="true">·</span> {len(guide["graph"]["relationships"])} connections</p></div>
      <div class="graph-picker"><label for="graph-topic"><span class="picker-long">Choose a topic</span><span class="picker-short">Topics</span><span aria-hidden="true">⌄</span></label>
        <select id="graph-topic" aria-label="Choose a topic"><option value="">All topics</option>{graph_options}</select></div>
    </div>
    <div class="graph-workspace">
      <div class="graph-map" id="graph-map" role="group" aria-label="Topic network">
        <canvas id="graph-lines" aria-hidden="true"></canvas>
        <div id="graph-themes" role="group" aria-label="Zoom to a theme"></div>
        <div id="graph-nodes" role="group" aria-label="Topics. Use the arrow keys to explore, then Enter to select."></div>
        <div id="graph-tooltip" aria-hidden="true" hidden><small></small><strong></strong></div>
      </div>
      <article class="graph-focus" id="graph-focus" aria-labelledby="graph-focus-title" hidden>
        <div class="graph-focus-body">
          <div aria-live="polite" aria-atomic="true">
            <p id="graph-theme"></p><h3 id="graph-focus-title" tabindex="-1"></h3><p id="graph-summary"></p>
          </div>
          <a id="graph-read" href="#directory">Read the full entry <span aria-hidden="true">↗</span></a>
          <details class="graph-connections">
            <summary id="graph-connection-count">Direct connections</summary>
            <ul id="graph-connections"></ul>
          </details>
        </div>
      </article>
    </div>
    <div class="graph-controls">
      <p class="graph-hint"><span class="pointer-hint">Hover to see a title · Click to explore · Scroll to zoom</span><span class="touch-hint">Tap to explore · Pinch to zoom</span></p>
      <div class="graph-zoom" role="group" aria-label="Map controls">
        <button type="button" id="graph-fit" title="Fit all topics">Overview</button>
        <button type="button" id="graph-zoom-out" aria-label="Zoom out">−</button>
        <output id="graph-scale" aria-label="Map zoom">100%</output>
        <button type="button" id="graph-zoom-in" aria-label="Zoom in">+</button>
      </div>
    </div>
    <script id="graph-data" type="application/json">{graph_data}</script>
  </section>
  <div id="edition">
    <p><strong>Edition note.</strong> {escape(guide["provenance"]["scope"])}</p>
    <p>The notes and graph reflect Empyrien’s reading of the sources. References link to the Bahá’í writings, institutional guidance, and other sources used for each entry.</p>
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
      f'[Reading guide]({base}) · [Relationship graph]({base}?view=graph) · [JSON]({base}guide.json)', '',
      '## Questions that matter now', '']
for item in highlights:
    md.append(f'- [{item["question"]}]({base}#{item["entry"]}) {item["description"]}')
for theme in themes:
    md += ['', f'## {theme["title"]}', '', theme["description"], '',
           '| Workbook row | ' + ' | '.join(columns) + ' |',
           '| --- | --- | --- | --- | --- | --- |']
    for key in theme["entries"]:
        row = entry_by_id[key]
        citations = ' · '.join(f'[{md_cell(sources[source]["title"])}][{source}]' for source in row["sources"])
        prop = f'**{md_cell(row["title"])}.** {md_cell(row["property"])}'
        notes = "<br><br>".join(md_cell(paragraph) for paragraph in note_paragraphs(row))
        workbook_row = "" if row["workbook_row"] is None else str(row["workbook_row"])
        cells = [workbook_row, md_cell(row["domain"]), md_cell(row["category"]),
                 prop, notes, citations]
        md.append('| ' + ' | '.join(cells) + ' |')
md += ['', guide["provenance"]["scope"], '']
for key, source in sources.items():
    md.append(f'[{key}]: {source["url"]}')
(ROOT / "brief.md").write_text('\n'.join(md) + '\n')
