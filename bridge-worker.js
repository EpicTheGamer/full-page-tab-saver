'use strict';
chrome.runtime.onMessage.addListener((msg,sender,reply)=>{
  if(msg?.type!=='als-bridge-open'||!sender.tab||sender.frameId!==0)return;
  (async()=>{
    try{
      // Derive the destination only from Chrome's trusted sender URL.
      const tab=await chrome.tabs.get(sender.tab.id), u=new URL(tab.url);
      if(u.protocol!=='http:'||u.hostname!=='127.0.0.1'||!u.port||u.pathname!=='/als-start'||u.search||!/^#[a-f0-9]{64}$/.test(u.hash))throw new Error('Not a Studio handoff.');
      // Only use a fixed internal extension page, never a message-provided destination.
      await chrome.tabs.create({url:chrome.runtime.getURL('album.html')+'?bridge='+u.port+'&token='+u.hash.slice(1),active:true});reply({ok:true});
    }catch(e){reply({error:String(e.message||e)});}
  })();return true;
});
