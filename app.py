import os
import time
import xml.etree.ElementTree as ET
import requests
from bs4 import BeautifulSoup
from flask import Flask, jsonify, render_template, request

app = Flask(__name__)

# Simple in-memory cache
cache = {
    'data': None,
    'last_updated': 0
}
CACHE_DURATION = 300  # 5 minutes in seconds

def fetch_and_parse_feed():
    url = "https://docs.cloud.google.com/feeds/bigquery-release-notes.xml"
    headers = {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36'
    }
    response = requests.get(url, headers=headers, timeout=15)
    response.raise_for_status()
    
    root = ET.fromstring(response.content)
    ns = {'atom': 'http://www.w3.org/2005/Atom'}
    
    entries = []
    for entry_elem in root.findall('atom:entry', ns):
        title_elem = entry_elem.find('atom:title', ns)
        title = title_elem.text.strip() if title_elem is not None else 'Unknown Date'
        
        id_elem = entry_elem.find('atom:id', ns)
        entry_id = id_elem.text.strip() if id_elem is not None else ''
        
        updated_elem = entry_elem.find('atom:updated', ns)
        updated = updated_elem.text.strip() if updated_elem is not None else ''
        
        link_elem = entry_elem.find('atom:link[@rel="alternate"]', ns)
        if link_elem is None:
            link_elem = entry_elem.find('atom:link', ns)
        link = link_elem.attrib.get('href', '') if link_elem is not None else ''
        
        content_elem = entry_elem.find('atom:content', ns)
        content_html = content_elem.text if content_elem is not None else ''
        
        updates = []
        if content_html:
            soup = BeautifulSoup(content_html, 'html.parser')
            current_type = "General"
            current_paragraphs = []
            
            for child in soup.contents:
                if child.name == 'h3':
                    if current_paragraphs:
                        content_str = "".join(str(c) for c in current_paragraphs).strip()
                        text_content = BeautifulSoup(content_str, 'html.parser').get_text().strip()
                        updates.append({
                            'type': current_type,
                            'content': content_str,
                            'text_content': text_content
                        })
                        current_paragraphs = []
                    current_type = child.get_text().strip()
                elif child.name is not None:
                    current_paragraphs.append(child)
            
            if current_paragraphs:
                content_str = "".join(str(c) for c in current_paragraphs).strip()
                text_content = BeautifulSoup(content_str, 'html.parser').get_text().strip()
                updates.append({
                    'type': current_type,
                    'content': content_str,
                    'text_content': text_content
                })
        
        entries.append({
            'date': title,
            'id': entry_id,
            'updated': updated,
            'link': link,
            'updates': updates
        })
        
    return entries

@app.route('/')
def index():
    return render_template('index.html')

@app.route('/api/releases')
def get_releases():
    force_refresh = request.args.get('force', 'false').lower() == 'true'
    now = time.time()
    
    if force_refresh or cache['data'] is None or (now - cache['last_updated']) > CACHE_DURATION:
        try:
            data = fetch_and_parse_feed()
            cache['data'] = data
            cache['last_updated'] = now
            return jsonify({
                'success': True,
                'source': 'network',
                'last_updated': cache['last_updated'],
                'data': data
            })
        except Exception as e:
            # Fallback to cache if available
            if cache['data'] is not None:
                return jsonify({
                    'success': True,
                    'source': 'cache_fallback',
                    'error': str(e),
                    'last_updated': cache['last_updated'],
                    'data': cache['data']
                })
            return jsonify({
                'success': False,
                'error': f"Failed to fetch release notes: {str(e)}"
            }), 500
            
    return jsonify({
        'success': True,
        'source': 'cache',
        'last_updated': cache['last_updated'],
        'data': cache['data']
    })

if __name__ == '__main__':
    port = int(os.environ.get('PORT', 5000))
    app.run(host='0.0.0.0', port=port, debug=True)
