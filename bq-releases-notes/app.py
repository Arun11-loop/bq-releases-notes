import os
import xml.etree.ElementTree as ET
import requests
from flask import Flask, jsonify, render_template
from bs4 import BeautifulSoup

app = Flask(__name__)

FEED_URL = "https://cloud.google.com/feeds/bigquery-release-notes.xml"

ALLOWED_TAGS = {
    'a', 'code', 'ul', 'ol', 'li', 'strong', 'em', 'p', 'br',
    'table', 'thead', 'tbody', 'tr', 'th', 'td', 'pre', 'span'
}

def sanitize_html(html_content):
    if not html_content:
        return ""
    soup = BeautifulSoup(html_content, 'html.parser')
    
    for tag in soup.find_all(True):
        if tag.name not in ALLOWED_TAGS:
            tag.unwrap()
            
    for tag in soup.find_all(True):
        if tag.name == 'a':
            href = tag.get('href')
            tag.attrs = {'href': href, 'target': '_blank', 'rel': 'noopener noreferrer'}
        else:
            tag.attrs = {}
            
    return str(soup)

def parse_feed_to_json(xml_data):
    try:
        root = ET.fromstring(xml_data)
    except Exception as e:
        return []
        
    namespace = {'atom': 'http://www.w3.org/2005/Atom'}
    entries = []
    
    for entry in root.findall('atom:entry', namespace):
        title = entry.find('atom:title', namespace)
        title_text = title.text if title is not None else "No Title"
        
        updated = entry.find('atom:updated', namespace)
        updated_text = updated.text if updated is not None else "No Date"
        date_str = updated_text.split('T')[0] if 'T' in updated_text else updated_text
        
        summary = entry.find('atom:summary', namespace)
        summary_content = summary.text if summary is not None else ""
        if not summary_content:
            content = entry.find('atom:content', namespace)
            summary_content = content.text if content is not None else ""
            
        link = entry.find('atom:link', namespace)
        link_url = link.attrib.get('href', '') if link is not None else ""
        
        category = "Update"
        title_lower = title_text.lower()
        if "feature" in title_lower:
            category = "Feature"
        elif "announcement" in title_lower:
            category = "Announcement"
        elif "fix" in title_lower:
            category = "Fix"
        elif "deprecation" in title_lower or "deprecated" in title_lower:
            category = "Deprecation"
            
        clean_title = title_text
        for prefix in ["Feature:", "Announcement:", "Fix:", "Deprecation:", "Deprecated:"]:
            if title_text.strip().startswith(prefix):
                clean_title = title_text.replace(prefix, "", 1).strip()
                break
        
        entries.append({
            'title': clean_title,
            'category': category,
            'updated': date_str,
            'description': sanitize_html(summary_content),
            'raw_description_text': BeautifulSoup(summary_content, 'html.parser').get_text(),
            'link': link_url
        })
        
    return entries

@app.route('/')
def index():
    return render_template('index.html')

@app.route('/api/notes')
def get_notes():
    try:
        response = requests.get(FEED_URL, timeout=15)
        response.raise_for_status()
        notes = parse_feed_to_json(response.text)
        return jsonify({'status': 'success', 'data': notes})
    except Exception as e:
        return jsonify({'status': 'error', 'message': str(e)}), 500

if __name__ == '__main__':
    app.run(host='0.0.0.0', port=5000, debug=True)
