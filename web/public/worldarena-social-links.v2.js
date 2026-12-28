(() => {
 const socials=[['Instagram','https://www.instagram.com/worldarena.games/'],['TikTok','https://www.tiktok.com/@worldarena.games'],['YouTube','https://www.youtube.com/channel/UC73vz9oSUwvYRJhVLmru7IA'],['Facebook','https://www.facebook.com/1385454061316219']];
 function addLinks(){document.querySelectorAll('footer').forEach(footer=>{const missing=socials.filter(([,url])=>!Array.from(footer.querySelectorAll('a')).some(a=>a.href.replace(/\/$/,'')===url.replace(/\/$/,'')));if(!missing.length)return;footer.style.flexWrap='wrap';footer.style.gap='16px 24px';const group=document.createElement('div');group.dataset.waSocial='1';group.style.cssText='display:flex;flex-wrap:wrap;align-items:center;gap:12px 20px;';missing.forEach(([name,url])=>{const a=document.createElement('a');a.href=url;a.target='_blank';a.rel='noopener noreferrer';a.setAttribute('aria-label','World Arena Games on '+name);a.style.cssText='display:inline-flex;align-items:center;min-height:44px;gap:6px;white-space:nowrap;color:inherit;text-decoration:none;font:inherit;';a.textContent=name;const arrow=document.createElement('span');arrow.setAttribute('aria-hidden','true');arrow.textContent='↗';a.append(arrow);group.append(a)});footer.append(group)})}
 let queued=false;const observer=new MutationObserver(()=>{if(queued)return;queued=true;requestAnimationFrame(()=>{queued=false;addLinks()})});
 function start() {
   // Older exports lack React's SocialLinks. Wait for the Pages Router's
   // post-mount portal before touching server-rendered footers. DOMContentLoaded
   // can fire while React is still hydrating the page.
   if (document.getElementById('__NEXT_DATA__') && !document.querySelector('next-route-announcer')) {
     const ready = new MutationObserver(() => {
       if (!document.querySelector('next-route-announcer')) return;
       ready.disconnect();
       start();
     });
     ready.observe(document.body, {childList:true});
     return;
   }
   addLinks();
   observer.observe(document.body, {childList:true, subtree:true});
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});else start();
})();
