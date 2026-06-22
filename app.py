from flask import Flask, render_template, jsonify, request
import feedparser
from bs4 import BeautifulSoup
import re
import os
import time
import json

app = Flask(__name__)

# Cache file in the same directory as app.py
CACHE_FILE = os.path.join(os.path.dirname(os.path.abspath(__file__)), "cache.json")

def fetch_and_parse_feed(force_refresh=False):
    # If not forced and cache exists and is less than 1 hour old, use cache
    if not force_refresh and os.path.exists(CACHE_FILE):
        mtime = os.path.getmtime(CACHE_FILE)
        if time.time() - mtime < 3600:
            try:
                with open(CACHE_FILE, 'r', encoding='utf-8') as f:
                    return json.load(f)
            except Exception:
                pass

    feed_url = "https://docs.cloud.google.com/feeds/bigquery-release-notes.xml"
    feed = feedparser.parse(feed_url)
    
    parsed_items = []
    item_id_counter = 0
    
    for entry in feed.entries:
        date_str = entry.get("title", "Unknown Date")
        updated_str = entry.get("updated", "")
        summary_html = entry.get("summary", "")
        
        if not summary_html:
            continue
            
        soup = BeautifulSoup(summary_html, 'html.parser')
        
        current_type = "Update"
        current_html_parts = []
        
        # Sibling iteration to split HTML content by h3 category tags
        for child in soup.contents:
            if child.name == 'h3':
                # Commit previous parsed block if it is valid
                if current_html_parts:
                    html_content = "".join(str(c) for c in current_html_parts).strip()
                    if html_content:
                        text_content = BeautifulSoup(html_content, 'html.parser').get_text().strip()
                        text_content = re.sub(r'\s+', ' ', text_content)
                        parsed_items.append({
                            "id": f"item_{item_id_counter}",
                            "date": date_str,
                            "updated": updated_str,
                            "type": current_type,
                            "html": html_content,
                            "text": text_content
                        })
                        item_id_counter += 1
                
                current_type = child.get_text().strip()
                current_html_parts = []
            else:
                current_html_parts.append(child)
                
        # Commit the trailing block
        if current_html_parts:
            html_content = "".join(str(c) for c in current_html_parts).strip()
            if html_content:
                text_content = BeautifulSoup(html_content, 'html.parser').get_text().strip()
                text_content = re.sub(r'\s+', ' ', text_content)
                parsed_items.append({
                    "id": f"item_{item_id_counter}",
                    "date": date_str,
                    "updated": updated_str,
                    "type": current_type,
                    "html": html_content,
                    "text": text_content
                })
                item_id_counter += 1

    # Write back to cache
    try:
        with open(CACHE_FILE, 'w', encoding='utf-8') as f:
            json.dump(parsed_items, f, indent=2, ensure_ascii=False)
    except Exception as e:
        print(f"Failed to cache feed data: {e}")
        
    return parsed_items

@app.route('/')
def index():
    return render_template('index.html')

@app.route('/api/release-notes')
def get_release_notes():
    force_refresh = request.args.get('refresh', 'false').lower() == 'true'
    try:
        notes = fetch_and_parse_feed(force_refresh)
        return jsonify({"success": True, "notes": notes})
    except Exception as e:
        return jsonify({"success": False, "error": str(e)}), 500

if __name__ == '__main__':
    # Bind to localhost 127.0.0.1 port 5000
    app.run(debug=True, host='127.0.0.1', port=5000)
