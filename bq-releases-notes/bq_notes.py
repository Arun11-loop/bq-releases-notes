import argparse
import sys
import xml.etree.ElementTree as ET
import requests
from bs4 import BeautifulSoup

FEED_URL = "https://cloud.google.com/feeds/bigquery-release-notes.xml"

def fetch_feed(url):
    try:
        response = requests.get(url, timeout=15)
        response.raise_for_status()
        return response.text
    except Exception as e:
        print(f"Error fetching feed: {e}", file=sys.stderr)
        sys.exit(1)

def parse_feed(xml_data):
    # Google Cloud feed is an Atom feed: namespace is http://www.w3.org/2005/Atom
    try:
        root = ET.fromstring(xml_data)
    except Exception as e:
        print(f"Error parsing XML: {e}", file=sys.stderr)
        sys.exit(1)
        
    namespace = {'atom': 'http://www.w3.org/2005/Atom'}
    entries = []
    
    for entry in root.findall('atom:entry', namespace):
        title = entry.find('atom:title', namespace)
        title_text = title.text if title is not None else "No Title"
        
        updated = entry.find('atom:updated', namespace)
        updated_text = updated.text if updated is not None else "No Date"
        
        summary = entry.find('atom:summary', namespace)
        summary_text = summary.text if summary is not None else ""
        if not summary_text:
            content = entry.find('atom:content', namespace)
            summary_text = content.text if content is not None else ""
            
        link = entry.find('atom:link', namespace)
        link_url = link.attrib.get('href', '') if link is not None else ""
        
        entries.append({
            'title': title_text,
            'updated': updated_text,
            'description': summary_text,
            'link': link_url
        })
        
    return entries

def clean_html(html_content):
    if not html_content:
        return ""
    soup = BeautifulSoup(html_content, 'html.parser')
    text = soup.get_text(separator='\n')
    lines = [line.strip() for line in text.splitlines() if line.strip()]
    return '\n'.join(lines)

def main():
    parser = argparse.ArgumentParser(description="BigQuery Release Notes Viewer")
    parser.add_argument('--limit', type=int, default=5, help="Number of release notes to show")
    parser.add_argument('--search', type=str, help="Search keyword in release notes")
    parser.add_argument('--export', type=str, choices=['markdown', 'text'], default='text', help="Output format")
    args = parser.parse_args()

    print("Fetching BigQuery release notes...")
    xml_data = fetch_feed(FEED_URL)
    entries = parse_feed(xml_data)
    
    if args.search:
        keyword = args.search.lower()
        entries = [e for e in entries if keyword in e['title'].lower() or keyword in e['description'].lower()]
        
    entries = entries[:args.limit]
    
    if not entries:
        print("No release notes found matching criteria.")
        return
        
    for idx, entry in enumerate(entries, 1):
        clean_desc = clean_html(entry['description'])
        date_str = entry['updated'].split('T')[0] if 'T' in entry['updated'] else entry['updated']
        
        if args.export == 'markdown':
            print(f"## [{entry['title']}]({entry['link']})")
            print(f"*Date: {date_str}*\n")
            print(clean_desc)
            print("\n---\n")
        else:
            print(f"\n================================================================================")
            print(f"[{idx}] {entry['title']} ({date_str})")
            print(f"Link: {entry['link']}")
            print(f"--------------------------------------------------------------------------------")
            print(clean_desc)
            print(f"================================================================================")

if __name__ == "__main__":
    main()
