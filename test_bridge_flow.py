"""Offline extension-page orchestration test with mocked Chrome APIs and fetch."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import re,sys
root=Path(__file__).resolve().parent
markup=re.sub(r'<script\b[^>]*>.*?</script>','',(root/'album.html').read_text(),flags=re.S)
source=(root/'album.js').read_text().replace('new URLSearchParams(location.search)',"new URLSearchParams('bridge=12345&token="+'a'*64+"')",1)
mock=r'''
window.events=[];window.blocked=false;
const album='https://genius.com/albums/Artist/Record',song='https://genius.com/Artist-song-lyrics';
window.chrome={tabs:{create:async({url})=>({id:url===album?1:2}),get:async()=>({status:'complete'}),remove:async()=>{}},scripting:{executeScript:async({target})=>[{result:target.tabId===1?{album:'Record',artist:'Artist',album_url:album,method:'album tracklist',tracks:[{title:'Song',url:song}]}:window.blocked?{state:'blocked',reason:'Fixture challenge'}:{state:'ready',html:'<!doctype html><html><body>Fixture</body></html>'}}]}};
window.fetch=async(url,opts)=>{const path=new URL(url).pathname;window.events.push({path,body:opts.body,token:opts.headers['X-ALS-Token']});return {ok:true,json:async()=>path==='/claim'?{album_url:album}:path==='/status'?{active:true}:path==='/page/1'?{file:'001.html'}:{ok:true}}};
'''
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=sys.argv[1] if len(sys.argv)>1 else None,headless=True,args=['--no-sandbox'])
    for blocked in (False,True):
        page=b.new_page();page.route('**/*',lambda r:r.abort());page.set_content(markup);page.add_script_tag(content=mock);page.evaluate('(b)=>window.blocked=b',blocked);page.add_script_tag(content=(root/'album-dom.js').read_text());page.add_script_tag(content=source)
        page.locator('#tracks li').first.wait_for(timeout=3000);page.locator('#confirmed').check();page.locator('#save').click();page.wait_for_function("document.querySelector('#status').textContent.includes('Returned to Studio')",timeout=6000)
        events=page.evaluate('window.events');paths=[e['path'] for e in events];assert paths[0]=='/claim' and paths[-1]=='/finish';assert all(e['token']=='a'*64 for e in events)
        import json
        final=json.loads(events[-1]['body']);assert final['tracks'][0]['status']==('blocked' if blocked else 'saved');assert ('/page/1' in paths)==(not blocked)
        page.close()
    b.close()
print('Offline browser orchestration passed: claim, confirmation, capture, checkpoint, finish; blocked page stops without upload.')
