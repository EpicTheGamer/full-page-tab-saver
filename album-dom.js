/* Self-contained functions injected into normal, user-accessible tabs. */
function discoverAlbum(doc = document, href = location.href) {
  const clean = s => String(s || '').replace(/\s+/g,' ').trim();
  const url = new URL(href);
  if (url.hostname !== 'genius.com' || !url.pathname.startsWith('/albums/')) return {error:'The selected tab is not a Genius album page.'};
  if (doc.querySelector('#challenge-form, #cf-challenge-running, iframe[src*="challenges.cloudflare.com"]') || /just a moment|access denied|verify you are human/i.test(doc.title)) return {error:'The album page is blocked or requires verification. Open it normally and try again.'};
  const meta = doc.querySelector('meta[property="og:title"]')?.content || '';
  const parts = clean(meta.replace(/\s+(?:Lyrics and Tracklist|Tracklist|Lyrics)(?:\s*[|–-]\s*Genius.*)?$/i,'')).split(/\s+[–—-]\s+/);
  const album = clean(doc.querySelector('h1')?.textContent).replace(/\s+Lyrics and Tracklist$/i,'') || (parts.length>1 ? parts.slice(1).join(' - ') : '');
  const artist = clean(doc.querySelector('h2 a[href*="/artists/"]')?.textContent || doc.querySelector('[class*="header"] a[href*="/artists/"]')?.textContent || (parts.length>1 ? parts[0] : ''));
  const cleanTitle = el => {
    const clone=el.cloneNode(true);
    clone.querySelectorAll('[class*="featured"],[class*="Featured"],[class*="annotation"],[class*="Annotation"],[class*="views"],[class*="Views"],svg').forEach(n=>n.remove());
    return clean(clone.textContent).replace(/\s+Lyrics$/i,'');
  };
  const rows=[...doc.querySelectorAll('album-tracklist-row, .chart_row, [class*="AlbumTracklist__Track"], [class*="ChartSong__Container"]')];
  const links=[];
  const add=(a,row) => {
    let u; try {u=new URL(a.getAttribute('href'),href)} catch {return}
    if(u.protocol!=='https:'||u.hostname!=='genius.com'||!/^\/[^/]+-lyrics\/?$/i.test(u.pathname))return;
    u.search='';u.hash='';
    const titleEl=row?.querySelector('.chart_row-content-title, [class*="SongTitle"], [class*="TrackTitle"], h3') || a.querySelector('h3') || a;
    const title=cleanTitle(titleEl);
    if(!title||links.some(x=>x.url===u.href))return;
    links.push({title,url:u.href});
  };
  for (const row of rows) for (const a of row.querySelectorAll('a[href]')) add(a,row);
  let method='album tracklist';
  if(!links.length){method='unverified page links';for(const a of doc.querySelectorAll('a[href]'))add(a,null);}
  return {album,artist,album_url:url.origin+url.pathname,method,tracks:links};
}
function inspectSong(expected, doc = document, href = location.href) {
  const normalize = s => {try{const u=new URL(s,href);return u.hostname==='genius.com'&&u.protocol==='https:'?u.pathname.replace(/\/$/,'').toLowerCase():''}catch{return ''}};
  if(doc.querySelector('#challenge-form, #cf-challenge-running, iframe[src*="challenges.cloudflare.com"]') || /just a moment|access denied|verify you are human|attention required/i.test(doc.title)) return {state:'blocked',reason:'Site access challenge or denial'};
  const current=normalize(href), wanted=normalize(expected);
  const canonical=normalize(doc.querySelector('link[rel="canonical"]')?.getAttribute('href') || href);
  if(!wanted||current!==wanted||canonical!==wanted)return {state:'wrong',reason:'Unexpected navigation or canonical song URL'};
  const containers=[...doc.querySelectorAll('[data-lyrics-container="true"]')];
  const meaningful=containers.some(c=>{const clone=c.cloneNode(true);clone.querySelectorAll('[data-exclude-from-selection="true"],script,style,button,svg').forEach(n=>n.remove());return Boolean(clone.textContent.trim());});
  if(!meaningful)return {state:'waiting',reason:'No rendered lyrics container yet'};
  const clone=doc.documentElement.cloneNode(true), head=clone.querySelector('head');
  if(!head)return {state:'waiting',reason:'No page head'};
  head.querySelectorAll('base').forEach(n=>n.remove());const base=doc.createElement('base');base.href=href;head.prepend(base);
  return {state:'ready',html:'<!doctype html>\n'+clone.outerHTML};
}
