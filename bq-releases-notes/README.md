# BigQuery Release Notes Viewer

A simple CLI utility in Python to fetch, search, filter, and export the latest Google Cloud BigQuery release notes.

## Features
- Fetches real-time release notes from the official Google Cloud Atom feed.
- Filters output by keyword or search phrase.
- Limits the number of entries displayed.
- Supports plain text or Markdown format output.

## Prerequisites
- Python 3
- Dependencies: `requests`, `beautifulsoup4`, `lxml`

## Installation
Install dependencies via pip:
```bash
pip install -r requirements.txt
```

## Usage
Run the script:
```bash
python bq_notes.py
```

### Options
- `--limit N`: Limit to the N most recent entries (default: 5).
- `--search "keyword"`: Filter by keyword in title or description.
- `--export markdown`: Format output in Markdown.

Example:
```bash
python bq_notes.py --limit 3 --search "JSON"
```
