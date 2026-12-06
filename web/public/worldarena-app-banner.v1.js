/* World Arena Flags: dismissible iOS App Store invitation, no tracking. */
(() => {
  'use strict';
  const nav = navigator;
  const ios = /iPad|iPhone|iPod/i.test(nav.userAgent) || (nav.platform === 'MacIntel' && nav.maxTouchPoints > 1);
  if (!ios || nav.standalone || window.matchMedia('(display-mode: standalone)').matches) return;
  // Profile pages already have Apple's native Safari banner. Avoid doubling it.
  const safari = /Safari/i.test(nav.userAgent) && !/CriOS|FxiOS|EdgiOS|OPiOS|Instagram|FBAN|FBAV/i.test(nav.userAgent);
  if (safari && document.querySelector('meta[name="apple-itunes-app"]')) return;
  const key = 'wa.flags.app-banner.dismissed-until.v1';
  const now = Date.now();
  for (const storage of ['localStorage', 'sessionStorage']) {
    try { if (Number(window[storage].getItem(key)) > now) return; } catch (_) { /* Storage may be disabled. */ }
  }
  const copy = {
    en: ['Flags in your pocket', 'Duels & daily quests', 'Download', 'Close app suggestion'],
    ru: ['Флаги — в приложении', 'Дуэли и задания каждый день', 'Скачать', 'Закрыть предложение скачать приложение'],
    uk: ['Прапори — у застосунку', 'Дуелі та щоденні завдання', 'Завантажити', 'Закрити пропозицію завантажити застосунок'],
    es: ['Banderas en tu móvil', 'Duelos y retos diarios', 'Descargar', 'Cerrar sugerencia de la app']
  };
  function mount() {
    if (document.getElementById('worldarena-app-banner')) return;
    const host = document.createElement('aside');
    host.id = 'worldarena-app-banner';
    // Outside React's root so client-side navigation keeps one banner and its state.
    host.style.cssText = 'display:block;position:sticky;top:0;z-index:1000;isolation:isolate;';
    const root = host.attachShadow({mode:'open'});
    root.innerHTML = `<style>
      :host{font-family:Inter,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;color:#fff;color-scheme:dark}
      *{box-sizing:border-box}.surface{background:#101a39;border-bottom:1px solid #293657;padding-top:env(safe-area-inset-top,0px)}
      .bar{max-width:1100px;margin:auto;display:grid;grid-template-columns:44px 42px minmax(0,1fr) auto;align-items:center;gap:10px;padding:12px max(14px,env(safe-area-inset-right,0px)) 12px max(6px,env(safe-area-inset-left,0px))}
      .close{display:grid;place-items:center;width:44px;height:44px;border:0;border-radius:50%;color:#ccd6ee;background:none;font-size:27px;line-height:1;cursor:pointer}
      .icon{width:42px;height:42px;border-radius:12px;display:grid;place-items:center;background:#3155f5}.icon svg{width:30px;height:30px}
      .eyebrow{font-size:10px;line-height:1.3;letter-spacing:.06em;color:#c9d5f2;margin:0 0 3px}.title{font-size:14px;font-weight:750;line-height:1.25;margin:0}.detail{font-size:11px;line-height:1.35;color:#c9d5f2;margin:3px 0 0}
      .cta{display:flex;min-height:44px;align-items:center;justify-content:center;flex-direction:column;gap:2px;text-decoration:none;background:#dfff6b;color:#111a31;padding:9px 13px;border-radius:12px;text-align:center;line-height:1.15;font-size:13px;font-weight:750}.cta small{font-size:10px;font-weight:500}.close:focus-visible,.cta:focus-visible{outline:3px solid #fff;outline-offset:3px}
      @media(max-width:380px){.bar{grid-template-columns:44px minmax(0,1fr) auto;gap:6px;padding-right:10px}.icon{display:none}.cta{padding:9px;font-size:12px}.title{font-size:13px}.detail{font-size:10px}}
      @media(prefers-reduced-motion:no-preference){.close,.cta{transition:background-color .15s ease}}@media(hover:hover){.close:hover{background:#263452}.cta:hover{background:#e9ff9a}}
    </style><div class="surface"><div class="bar"><button class="close" type="button"><span aria-hidden="true">×</span></button><div class="icon" aria-hidden="true"><svg viewBox="0 0 64 64" fill="none" stroke="white" stroke-width="3"><circle cx="32" cy="32" r="23"/><ellipse cx="32" cy="32" rx="10" ry="23"/><path d="M9 32h46M13 20h38M13 44h38"/></svg></div><div><p class="eyebrow">WORLD ARENA FLAGS</p><p class="title"></p><p class="detail"></p></div><a class="cta" href="https://apps.apple.com/app/id6744296834" rel="noopener"><span></span><small>App Store ↗</small></a></div></div>`;
    const close = root.querySelector('.close');
    const link = root.querySelector('.cta');
    function localize() {
      const lang = (document.documentElement.lang || 'en').toLowerCase().split('-')[0];
      const text = copy[lang] || copy.en;
      host.lang = copy[lang] ? lang : 'en'; host.dir = 'ltr';
      host.setAttribute('aria-label', 'World Arena Flags — App Store');
      root.querySelector('.title').textContent = text[0];
      root.querySelector('.detail').textContent = text[1];
      link.querySelector('span').textContent = text[2];
      link.setAttribute('aria-label', text[2] + ' World Arena Flags — App Store');
      close.setAttribute('aria-label', text[3]);
    }
    const observer = new MutationObserver(localize);
    observer.observe(document.documentElement, {attributes:true,attributeFilter:['lang']});
    close.addEventListener('click', () => {
      for (const storage of ['localStorage','sessionStorage']) {
        try { window[storage].setItem(key, String(Date.now() + 7*24*60*60*1000)); } catch (_) {}
      }
      observer.disconnect(); host.remove();
    });
    localize(); document.body.prepend(host);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount, {once:true});
  else mount();
})();
