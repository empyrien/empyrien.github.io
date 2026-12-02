"""Build the static study guide and short AI reader from the public edition."""
from html import escape
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1] / "holding" / "codification"
guide = json.loads((ROOT / "guide.json").read_text())
entries = {entry["id"]: entry for entry in guide["entries"]}
sources = guide["sources"]
base = guide["canonical_url"]
groups = {"History and authority": "history", "Spiritual life": "spiritual-life",
          "Society and practice": "society", "Christian themes": "christian-themes"}


def link(url, title):
    return f'<a href="{escape(url, quote=True)}">{escape(title)}</a>'


def cited(keys):
    return '<ul class="sources">' + ''.join(
        '<li>' + link(sources[key]["url"], sources[key]["title"])
        + f' <small>({escape(sources[key]["kind"])})</small></li>' for key in keys) + '</ul>'


def related(ids):
    return ' · '.join(link('#'+key, entries[key]["title"]) for key in ids)


def quick_html(item):
    return (f'<article><h3>{escape(item["title"])}</h3><p>{escape(item["text"])}</p>'
            f'<p class="related">{related(item["entries"])}</p></article>')


def case_html(case):
    return (f'<article class="case" id="{case["id"]}"><p class="eyebrow">{escape(case["place"])} · {case["year"]}</p>'
            f'<h3>{escape(case["problem"])}</h3><p>{escape(case["case"])}</p>'
            f'<p><strong>What the report establishes</strong> {escape(case["evidence"])}</p>'
            f'<p><strong>A question for local use</strong> {escape(case["inquiry"])}</p>'
            f'<p class="related">{related(case["principles"])}</p>{cited(case["sources"])}</article>')


def entry_html(entry):
    ident = entry['id']
    return (f'<article class="item" id="{ident}"><h4>{link("#"+ident,entry["title"])}</h4>'
            f'<p>{escape(entry["summary"])}</p>'
            f'<details><summary>Sources and workbook row {entry["workbook_row"]}</summary>'
            f'<p class="byline">{escape(entry["editorial_status"])} · Empyrien’s summary</p>'
            f'{cited(entry["sources"])}</details></article>')


def section_html(domain, slug):
    group = [entry for entry in entries.values() if entry['domain'] == domain]
    return (f'<section class="domain" id="{slug}"><h3>{escape(domain)} <small>{len(group)}</small></h3>'
            + ''.join(map(entry_html, group)) + '</section>')


def md_sources(ids):
    keys = dict.fromkeys(s for i in ids for s in entries[i]["sources"])
    return ' · '.join(f'[{sources[k]["title"]}]({sources[k]["url"]})' for k in keys)


assert len(entries) == len(guide['entries']), "Entry IDs must be unique"
assert all(e['domain'] in groups and e['sources'] for e in entries.values())

sections = ''.join(section_html(domain, slug) for domain,slug in groups.items())
nav = ''.join('<li>'+link('#'+slug,domain)+'</li>' for domain,slug in groups.items())
html = f'''<!doctype html>
<html lang="en"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Codification of the Bahá’í Faith · Empyrien</title>
<meta name="theme-color" content="#f8f5ed">
<meta name="description" content="An independent, source-linked guide to Bahá’í teachings and their application to social questions. Read a short introduction, browse {len(entries)} topics, or download the structured guide.">
<link rel="canonical" href="{base}"><link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="alternate" type="text/markdown" href="brief.md" title="Short reading guide">
<link rel="alternate" type="application/json" href="guide.json" title="Complete structured guide">
<meta property="og:title" content="Codification of the Bahá’í Faith"><meta property="og:url" content="{base}">
<meta property="og:description" content="A guide to the teachings, their sources, and their use in community life.">
<link rel="stylesheet" href="index.css"><script src="index.js" defer></script></head>
<body><a class="skip" href="#main">Skip to guide</a>
<header class="mast"><a class="brand" href="/">Empyrien</a><nav aria-label="Empyrien"><a href="/journey/">The Journey</a><a href="/wordofgod/">Research</a></nav></header>
<main id="main">
<div class="hero"><div><p class="eyebrow">An independent study guide</p><h1>Codification <i>of the Bahá’í Faith</i></h1>
<p class="lede">What do Bahá’ís believe, and how might those beliefs change the way a community responds to a shared problem?</p></div>
<aside class="formats" aria-labelledby="reader"><h2 id="reader">For readers and AI</h2><p>Start with the short guide. The full index gives each topic a stable ID, a source, and its place in the original workbook.</p>
<a href="brief.md">Read the brief <small>Markdown</small></a><a href="guide.json">Open the full index <small>JSON</small></a></aside></div>
<div class="layout"><nav class="contents" aria-label="Guide sections"><p class="eyebrow">Contents</p><ol><li><a href="#orientation">Start here</a></li><li><a href="#in-practice">Society in practice</a></li><li><a href="#directory">Topic index</a><ul>{nav}</ul></li><li><a href="#edition">About this edition</a></li></ol></nav>
<div class="reading">
<section id="orientation"><h2>Start here</h2><div class="quick">{''.join(map(quick_html,guide["quick_start"]))}</div></section>
<section id="in-practice"><h2>Society in practice</h2><p class="deck">How would you know whether a principle was helping? These community reports describe what people did. The questions after each case suggest evidence a local community could gather.</p>
{''.join(map(case_html,guide["applications"]))}</section>
<section id="directory"><h2>Topic index</h2><p class="deck">Browse {len(entries)} topics adapted from the workbook. Each entry links to the reading behind its summary.</p>
<div id="filter" hidden><label for="q">Find a topic</label><input id="q" type="search" placeholder="Try education, prayer, or consultation" autocomplete="off"><div role="status" aria-live="polite" id="count"></div></div>
{sections}</section>
<section id="edition"><h2>About this edition</h2>
<p>This independent guide grew from the workbook <cite>Codification of the Bahá’í Faith</cite>. It covers all 76 rows with individual subjects. Four additional entries develop themes from the 25-topic, AI-assisted outline in row 22. The original row numbers follow each topic. Empty templates and drafting reminders have been left out.</p>
<p>The summaries are Empyrien’s editorial wording. Source notes distinguish sacred Writings, authoritative interpretation, institutional guidance, compilations, introductory commentary, and community reporting. The Universal House of Justice explains the scope of personal and authoritative interpretation in its <a href="{sources["auth"]["url"]}">letter of 27 August 1998</a>.</p>
<p><a href="https://www.bahai.org/library/">Read the Bahá’í Reference Library</a> · <a href="/journey/">Explore the Journey</a></p></section></div></div>
</main><footer><a href="/">Empyrien</a><a href="#main">Back to top ↑</a></footer></body></html>
'''
(ROOT/'index.html').write_text(html)
md = ['# Codification of the Bahá’í Faith', guide['attribution'],
      f'[Human-readable edition]({base}) · [Full index with {len(entries)} entries, workbook rows, sources, and editorial status]({base}guide.json)',
      '## A first reading']
for item in guide['quick_start']:
    md += ['### '+item['title'], item['text'], md_sources(item['entries'])]
md += ['## Applying teachings to societal problems']
for case in guide['applications']:
    md += ['### '+case['problem'], f'{case["place"]} · {case["year"]}', case['case'], case['evidence'],
           'Local inquiry. '+case['inquiry'], md_sources(case['principles']),
           'Field report. '+ ' · '.join(f'[{sources[k]["title"]}]({sources[k]["url"]})' for k in case['sources'])]
md += ['## Reading and attribution',
       'For a doctrinal claim, follow the entry’s source and cite its author or institution. Identify an application or personal inference as such. For an outcome claim, retain the report’s place, date and evidential limits.',
       '[Bahá’í Reference Library](https://www.bahai.org/library/)']
(ROOT/'brief.md').write_text('\n\n'.join(md)+'\n')
