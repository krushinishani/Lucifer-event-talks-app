# BigQuery Release Notes Explorer 🚀

A premium, dark-themed Flask web application that fetches Google Cloud's BigQuery Release Notes feed, segments daily logs into structured updates, and enables sharing specific features or fixes on X (Twitter).

---

## ✨ Features

*   **Granular Update Cards**: Daily release aggregates are automatically split by their categories (`Feature`, `Issue`, `Announcement`, `Fixed`, `Changed`, `Deprecated`) into individual visual cards.
*   **Double-Layer Selection & Tweet Sharing**:
    *   **Single Card Share**: Tweet any card's structured text instantly.
    *   **Sub-Bullet Precision**: Click any individual bullet point inside a card to highlight it and draft a tweet for just that specific point.
    *   **Multi-Select Bulk Tweet**: Toggle multiple update cards and compile them into a single bulk tweet template via a floating action dock.
*   **Dynamic Visual Filters**: Perform instant text keyword searches and filter updates by category pills (e.g. show only Features or fixed Issues).
*   **Resilient Cache Routing**: Utilizes a local JSON file cache valid for 1 hour to prevent redundant requests to Google's feed servers, with a manual **Sync Feed** button to force-reload.

---

## 🛠️ Tech Stack

*   **Backend**: Python, Flask, `feedparser` (RSS XML handling), `BeautifulSoup4` (HTML parsing)
*   **Frontend**: Plain HTML5, Vanilla CSS3 (Custom properties, CSS Grid/Flexbox, Glassmorphism gradients), Vanilla JavaScript ES6

---

## 📂 Project Structure

```bash
bq-releases-notes/
│
├── app.py                # Flask server, RSS feed fetcher, HTML segment parser & API
├── templates/
│   └── index.html        # Main dashboard HTML structure
├── static/
│   ├── style.css         # Modern dark theme styles, animations and transitions
│   └── main.js           # Client-side filtering, multi-selections and Tweet compositor
├── .gitignore            # Ignores virtual envs, __pycaches__, and local cache files
└── README.md             # Project documentation
```

---

## 🚀 Setup & Installation

### 1. Clone the Repository
```bash
git clone https://github.com/krushinishani/Lucifer-event-talks-app.git
cd Lucifer-event-talks-app
```

### 2. Set Up Virtual Environment (Optional but Recommended)
```bash
python -m venv .venv
# On Windows (PowerShell)
.venv\Scripts\Activate.ps1
# On macOS/Linux
source .venv/bin/activate
```

### 3. Install Dependencies
```bash
pip install flask feedparser requests beautifulsoup4
```

### 4. Run the Application
```bash
python app.py
```

### 5. Open in Browser
Open your browser and visit:
[http://127.0.0.1:5000/](http://127.0.0.1:5000/)

---

## 📝 How it Works

1.  When you open the page or click **Sync Feed**, the client hits `/api/release-notes`.
2.  The Flask server check-validates the local `cache.json`. If expired or force-synced, it downloads the feed from `https://docs.cloud.google.com/feeds/bigquery-release-notes.xml`.
3.  The parser splits daily release blocks by `<h3>` tags, preparing unique objects for each update.
4.  The JSON list is returned, filtered, grouped by date, and displayed on the client.
5.  Interactive highlights and the custom Twitter intent redirect (`https://twitter.com/intent/tweet`) enable quick posting with a circular word-limit feedback ring.
