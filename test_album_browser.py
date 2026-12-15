"""Offline Chromium fixture tests. Run: python -m pip install playwright; python test_album_browser.py."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import sys
root=Path(__file__).resolve().parent
script=(root/'album-dom.js').read_text()
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=sys.argv[1] if len(sys.argv)>1 else None,headless=True,args=['--no-sandbox'])
    page=browser.new_page()
    # Entire test is offline: no request is allowed to hit the real website.
    fixture='''<html><head><title>Album</title><meta property="og:title" content="Artist – Album Lyrics and Tracklist | Genius"></head><body><h1>Album</h1><h2><a href="/artists/Artist">Artist</a></h2><album-tracklist-row><div class="chart_row"><a href="/Artist-first-lyrics"><h3 class="chart_row-content-title">First <span class="featured">(Ft. Guest)</span></h3></a></div></album-tracklist-row><div class="chart_row"><a href="https://genius.com/Artist-second-lyrics?foo=bar"><h3>Second</h3></a></div><a href="/Unrelated-song-lyrics">Unrelated</a></body></html>'''
    song='''<html><head><title>First Lyrics</title><link rel="canonical" href="https://genius.com/Artist-first-lyrics"></head><body><div data-lyrics-container="true">[Verse]<br>Test line<br><em>Second line</em></div></body></html>'''
    fixtures={'https://genius.com/albums/Artist/Album':fixture,'https://genius.com/Artist-first-lyrics':song,'https://genius.com/Artist-empty-lyrics':'<html><head><title>Empty</title></head><body></body></html>','https://genius.com/Artist-blocked-lyrics':'<html><head><title>Just a moment...</title></head><body><form id="challenge-form"></form></body></html>','https://genius.com/albums/Artist/Fallback':'<html><head><title>Fallback</title></head><body><h1>Fallback</h1><a href="/Artist-first-lyrics">First</a></body></html>'}
    page.route('**/*',lambda r:r.abort())
    page.add_script_tag(content=script)
    def discover(url):
        return page.evaluate('([html,url])=>discoverAlbum(new DOMParser().parseFromString(html,"text/html"),url)',[fixtures[url],url])
    def inspect(url,expected=None):
        return page.evaluate('([html,url,expected])=>inspectSong(expected,new DOMParser().parseFromString(html,"text/html"),url)',[fixtures[url],url,expected or url])
    result=discover('https://genius.com/albums/Artist/Album'); assert result['album']=='Album' and result['artist']=='Artist'; assert [r['title'] for r in result['tracks']]==['First','Second'];assert result['tracks'][1]['url']=='https://genius.com/Artist-second-lyrics'
    assert discover('https://genius.com/albums/Artist/Fallback')['method']=='unverified page links'
    res=inspect('https://genius.com/Artist-first-lyrics');assert res['state']=='ready' and '<br>' in res['html'] and '<em>' in res['html'];assert inspect('https://genius.com/Artist-first-lyrics','https://genius.com/Artist-other-lyrics')['state']=='wrong'
    assert inspect('https://genius.com/Artist-empty-lyrics')['state']=='waiting'
    assert inspect('https://genius.com/Artist-blocked-lyrics')['state']=='blocked'
    browser.close();print('Chromium DOM fixture tests passed: ordered discovery, fallback, ready capture, URL mismatch, empty lyrics, challenge stop.')
