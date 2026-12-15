'use strict';
(async()=>{
  if(location.hostname!=='127.0.0.1'||location.protocol!=='http:'||location.pathname!=='/als-start'||!/^#[a-f0-9]{64}$/.test(location.hash))return;
  const status=document.getElementById('bridge-status'); if(!status)return;
  try{const r=await chrome.runtime.sendMessage({type:'als-bridge-open'});status.textContent=r?.ok?'Capture review opened in a new tab. Return to Studio after capture.':(r?.error||'Could not open capture review.');}catch(e){status.textContent='Extension handoff failed: '+e.message;}
})();
