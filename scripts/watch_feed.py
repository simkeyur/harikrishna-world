"""Mirror the public Bal Ghanshyam Toons Atom feed for static Hosting."""
import json
import re
import os
import sys
import xml.etree.ElementTree as ET
from datetime import datetime
from pathlib import Path
from urllib.request import Request, urlopen

CHANNEL = 'UC1rtv3eJPzD_Y4wRGZCZF-w'
SOURCE = 'https://www.youtube.com/feeds/videos.xml?channel_id=' + CHANNEL
TARGET = Path(__file__).resolve().parents[1] / 'watch-feed.json'
NS = {'a': 'http://www.w3.org/2005/Atom', 'yt': 'http://www.youtube.com/xml/schemas/2015'}


def parse(xml):
    videos = {}
    for entry in ET.fromstring(xml).findall('a:entry', NS):
        channel = entry.findtext('yt:channelId', '', NS)
        video = entry.findtext('yt:videoId', '', NS)
        title = entry.findtext('a:title', '', NS).strip()
        published = entry.findtext('a:published', '', NS)
        if channel != CHANNEL or not re.fullmatch(r'[A-Za-z0-9_-]{11}', video) or not title:
            continue
        link = entry.find('a:link[@rel="alternate"]', NS)
        videos[video] = dict(id=video, title=title, published=published,
                             short=link is not None and '/shorts/' in link.get('href', ''))
    if not videos:
        raise ValueError('No channel uploads found')
    return sorted(videos.values(), key=lambda v: datetime.fromisoformat(v['published'].replace('Z','+00:00')), reverse=True)


def fetch(url):
    with urlopen(Request(url, headers={'User-Agent': 'HarikrishnaWorld/1.0'}), timeout=10) as response:
        return response.read(2_000_000)


def refresh():
    videos = parse(fetch(SOURCE))
    tmp = TARGET.with_suffix('.tmp')
    tmp.write_text(json.dumps(videos, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
    tmp.replace(TARGET)
    return videos


def sync():
    scheduled = os.getenv('GITHUB_EVENT_NAME') == 'schedule'
    try:
        items = refresh()
    except (OSError, ET.ParseError, ValueError):
        if scheduled or not os.getenv('GITHUB_ACTIONS'):
            raise
        print('Channel unavailable. Keeping the published list if available.')
        try:
            live = fetch('https://harikrishna-world.web.app/watch-feed.json')
            if isinstance(json.loads(live), list):
                TARGET.write_bytes(live)
        except (OSError, ValueError):
            print('Using the bundled snapshot.')
        return
    print('Latest uploads:', len(items))
    if scheduled:
        live = json.loads(fetch('https://harikrishna-world.web.app/watch-feed.json'))
        with open(os.environ['GITHUB_OUTPUT'], 'a') as output:
            print('changed=' + str(live != items).lower(), file=output)


def serve(port):
    from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
    from threading import Lock
    lock = Lock()

    class Handler(SimpleHTTPRequestHandler):
        def do_GET(self):
            if self.path.split('?')[0] == '/watch-feed.json':
                try:
                    with lock:
                        refresh()
                except (OSError, ET.ParseError, ValueError):
                    self.send_error(503, 'Channel unavailable')
                    return
            super().do_GET()

    ThreadingHTTPServer(('127.0.0.1', port), Handler).serve_forever()


if __name__ == '__main__':
    if len(sys.argv) == 3 and sys.argv[1] == '--serve':
        serve(int(sys.argv[2]))
    else:
        sync()
