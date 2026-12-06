(() => {
  const url = 'https://www.instagram.com/worldarena.games/';
  const addLinks = () => {
    document.querySelectorAll('footer').forEach(footer => {
      if (footer.querySelector('a[href="' + url + '"]')) return;
      const link = document.createElement('a');
      link.href = url; link.target = '_blank'; link.rel = 'noopener noreferrer';
      link.setAttribute('aria-label', 'World Arena Games on Instagram');
      link.dataset.worldarenaSocial = 'instagram';
      link.style.cssText = 'display:inline-flex;align-items:center;gap:7px;white-space:nowrap;color:inherit;text-decoration:none;font:inherit;';
      link.innerHTML = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none"/></svg><span>Instagram</span>';
      const links = footer.querySelector('.arena-footer-bottom')?.previousElementSibling;
      if (links && links.tagName === 'DIV') links.append(link);
      else footer.append(link);
    });
  };
  let queued = false;
  const observer = new MutationObserver(() => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => {queued = false; addLinks();});
  });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', addLinks, {once:true});
  else addLinks();
  observer.observe(document.documentElement, {childList:true,subtree:true});
})();
