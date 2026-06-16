# BigQuery Release Notes Dashboard & X (Twitter) Publisher

A modern, highly aesthetic web application built with **Python Flask** and **Vanilla HTML/CSS/JS** that fetches, caches, categorizes, and filters Google Cloud BigQuery Release Notes. It allows you to select release notes and draft tweets to publish on X (Twitter).

## Features

- **Automated RSS Feed Processing**: Fetches and parses the official Google BigQuery XML release notes feed.
- **Granular Update Extraction**: Breaks down release entries into individual updates (Features, Issues, Deprecations, etc.).
- **Live Search & Filter**: Real-time filtering by update categories (Features, Issues, Deprecations, General) and text search.
- **Smart Refresh**: Includes an on-demand refresh button with a live loading spinner (with a 5-minute server-side in-memory cache to prevent overloading).
- **Tweet Composer Interface**:
  - Open a quick tweet modal for a single update.
  - Multi-select multiple updates to compile a summarized digest tweet.
  - Interactive Tweet preview that tracks character counts using Twitter's custom URL-wrapping rules (auto-wrapping URLs to 23 characters).
  - Character limit threshold warning (highlighted at 280+ characters).
  - Copy-to-clipboard functionality.
  - Direct integration with X (Twitter) Compose Web Intent.

## Getting Started

### Prerequisites

- Python 3.8 or higher

### Installation & Run

1. Clone or navigate to the directory:
   ```bash
   cd /home/youla1u/agy-cli-projects/bq-releases-notes
   ```

2. Create a virtual environment and activate it:
   ```bash
   python3 -m venv .venv
   source .venv/bin/activate
   ```

3. Install the required dependencies:
   ```bash
   pip install -r requirements.txt
   ```

4. Start the Flask application:
   ```bash
   python app.py
   ```

5. Open your web browser and navigate to:
   ```
   http://localhost:5000
   ```

## Project Structure

- `app.py`: The Flask server which fetches, parses (using `BeautifulSoup`), and serves the release notes JSON feed.
- `requirements.txt`: The required dependencies (`Flask`, `requests`, and `beautifulsoup4`).
- `templates/index.html`: The dashboard structure containing the sidebar filters, feed, and Tweet composer modal.
- `static/css/style.css`: The stylesheet providing the glassmorphic dark theme, grid-layouts, skeleton loaders, and responsive controls.
- `static/js/app.js`: The frontend script responsible for state handling, real-time search, category filtering, checkbox selections, and tweet string formatting.
