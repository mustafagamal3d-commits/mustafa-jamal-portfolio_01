/**
 * GLOBAL APPLICATION SCRIPTS
 */

document.addEventListener('DOMContentLoaded', () => {

  initMobileNav();
  highlightActiveNav();
  initDynamicYear();
  initFloatingContact();
  const initialLanguage = initLanguageSelector();
  const hero = document.getElementById('heroSection');
  if (hero) {
    const video = hero.querySelector('video');
    const playButton = document.getElementById('heroPlayButton');
    if (video && playButton) {
      const mobile = window.matchMedia('(max-width: 768px)').matches;
      if (mobile) {
        const portraitSource = video.querySelector('source[media]');
        const portraitPoster = hero.querySelector('.hero-poster source');
        if (portraitPoster) video.poster = portraitPoster.srcset;
        video.setAttribute('playsinline', '');
        video.setAttribute('muted', '');
        if (portraitSource && video.currentSrc && video.currentSrc !== portraitSource.src) {
          video.src = portraitSource.src;
        }
      }
      let fallbackTimer;
      const revealPoster = () => {
        hero.classList.remove('hero-video-playing');
        playButton.hidden = false;
      };
      const markMoving = () => {
        if (video.currentTime <= 0.08 || video.readyState < 2 || video.paused) return;
        window.clearTimeout(fallbackTimer);
        hero.classList.add('hero-video-playing');
        playButton.hidden = true;
      };
      const play = () => {
        video.defaultMuted = true;
        video.muted = true;
        clearTimeout(fallbackTimer);
        fallbackTimer = window.setTimeout(() => {
          if (!hero.classList.contains('hero-video-playing')) revealPoster();
        }, 2200);
        video.play().catch(revealPoster);
      };
      video.addEventListener('timeupdate', markMoving);
      if (mobile) {
        video.addEventListener('playing', () => {
          if (video.requestVideoFrameCallback) video.requestVideoFrameCallback(markMoving);
        });
        document.addEventListener('visibilitychange', () => {
          if (!document.hidden && video.paused && !video.error) play();
        });
      }
      video.addEventListener('error', revealPoster);
      playButton.addEventListener('click', play);
      window.addEventListener('pageshow', event => {
        if (event.persisted && video.paused) play();
      });
      play();
    }
    const header = document.querySelector('.site-header');
    const updateHeader = () => {
      document.body.classList.toggle('home-scrolled',
        hero.getBoundingClientRect().bottom <= (header?.offsetHeight || 0));
    };
    updateHeader();
    window.addEventListener('scroll', updateHeader, { passive: true });
  }
  if (!initialLanguage?.then) syncLanguageLinks();
  window.addEventListener('languageChanged', syncLanguageLinks);
  document.addEventListener('click', event => {
    const link = event.target.closest('a[href]');
    if (link) syncLinkLanguage(link, new URL(window.location.href), document.documentElement.lang);
  }, true);
});

/* Mobile Menu Navigation */
function initMobileNav() {
  const menuBtn = document.getElementById('mobileMenuBtn');
  const drawer = document.getElementById('mobileDrawer');
  
  if (!menuBtn || !drawer) return;

  menuBtn.addEventListener('click', () => {
    const isOpen = drawer.classList.toggle('open');
    menuBtn.setAttribute('aria-expanded', isOpen);
    menuBtn.innerHTML = isOpen 
      ? `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 6L6 18M6 6l12 12"/></svg>`
      : `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="3" y1="12" x2="21" y2="12"></line><line x1="3" y1="6" x2="21" y2="6"></line><line x1="3" y1="18" x2="21" y2="18"></line></svg>`;
  });

  // Close drawer when clicking outside or pressing ESC
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && drawer.classList.contains('open')) {
      drawer.classList.remove('open');
      menuBtn.innerHTML = `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="3" y1="12" x2="21" y2="12"></line><line x1="3" y1="6" x2="21" y2="6"></line><line x1="3" y1="18" x2="21" y2="18"></line></svg>`;
    }
  });
}

/* Highlight Active Nav Link */
function highlightActiveNav() {
  const currentPath = window.location.pathname.split('/').pop() || 'index.html';
  const navLinks = document.querySelectorAll('.nav-link, .mobile-nav-links a');
  
  navLinks.forEach(link => {
    const href = new URL(link.href).pathname.split('/').pop() || 'index.html';
    if (href === currentPath || (currentPath === '' && href === 'index.html')) {
      link.classList.add('active');
    } else {
      link.classList.remove('active');
    }
  });
}

/* Dynamic Footer Year */
function initDynamicYear() {
  const yearEl = document.getElementById('currentYear');
  if (yearEl) {
    yearEl.textContent = new Date().getFullYear();
  }
}

/* Toast Notifications */
function showToast(message, type = 'info') {
  let container = document.querySelector('.toast-container');
  if (!container) {
    container = document.createElement('div');
    container.className = 'toast-container';
    document.body.appendChild(container);
  }

  const toast = document.createElement('div');
  toast.className = `toast toast-${type}`;
  
  let iconSvg = '';
  if (type === 'success') {
    iconSvg = `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#37B6D6" stroke-width="2"><polyline points="20 6 9 17 4 12"></polyline></svg>`;
  } else if (type === 'error') {
    iconSvg = `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#f43f5e" stroke-width="2"><circle cx="12" cy="12" r="10"></circle><line x1="15" y1="9" x2="9" y2="15"></line><line x1="9" y1="9" x2="15" y2="15"></line></svg>`;
  } else {
    iconSvg = `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#37B6D6" stroke-width="2"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="16" x2="12" y2="12"></line><line x1="12" y1="8" x2="12.01" y2="8"></line></svg>`;
  }

  toast.innerHTML = `${iconSvg} <span>${message}</span>`;
  container.appendChild(toast);

  setTimeout(() => {
    toast.style.transition = 'opacity 0.3s ease, transform 0.3s ease';
    toast.style.opacity = '0';
    toast.style.transform = 'translateY(10px)';
    setTimeout(() => toast.remove(), 300);
  }, 4000);
}

// Global export
window.showToast = showToast;

/* Floating Quick Contact Speed Dial (Omnipresent Widget) */
function toggleFloatingContact(e) {
  if (e) {
    if (e.preventDefault) e.preventDefault();
    if (e.stopPropagation) e.stopPropagation();
  }
  const widget = document.getElementById('floatingContactWidget');
  const items = document.getElementById('floatingContactItems');
  const pill = document.getElementById('floatingContactPill');
  const iconChat = document.getElementById('floatingIconChat');
  const iconClose = document.getElementById('floatingIconClose');
  if (!widget || !items) return;

  const isOpen = widget.classList.contains('is-open');
  if (isOpen) {
    widget.classList.remove('is-open');
    items.style.display = 'none';
    if (pill) pill.style.display = 'block';
    if (iconChat) iconChat.style.display = 'flex';
    if (iconClose) iconClose.style.display = 'none';
  } else {
    widget.classList.add('is-open');
    items.style.display = 'flex';
    items.style.opacity = '1';
    items.style.visibility = 'visible';
    items.style.pointerEvents = 'auto';
    if (pill) pill.style.display = 'none';
    if (iconChat) iconChat.style.display = 'none';
    if (iconClose) iconClose.style.display = 'flex';
  }
}
window.toggleFloatingContact = toggleFloatingContact;

function initFloatingContact() {
  const toggleBtn = document.getElementById('floatingToggleBtn');
  const pill = document.getElementById('floatingContactPill');

  if (toggleBtn) {
    toggleBtn.onclick = toggleFloatingContact;
  }
  if (pill) {
    pill.onclick = toggleFloatingContact;
  }

  // Close when clicking outside
  document.addEventListener('click', (e) => {
    const w = document.getElementById('floatingContactWidget');
    if (w && w.classList.contains('is-open') && !w.contains(e.target)) {
      toggleFloatingContact(e);
    }
  });

  // Close on Escape key
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      const w = document.getElementById('floatingContactWidget');
      if (w && w.classList.contains('is-open')) {
        toggleFloatingContact(e);
      }
    }
  });
}

/* Navbar Language Selector */
function initLanguageSelector() {
  const wrapper = document.getElementById('langDropdownWrapper');
  const toggleBtn = document.getElementById('langToggleBtn');
  const currentCodeEl = document.getElementById('langCurrentCode');
  const langOptions = document.querySelectorAll('.lang-option-item');

  if (!wrapper || !toggleBtn) return;

  const supportedLangs = {
    'en': { code: 'EN', name: 'English' },
    'ar': { code: 'AR', name: 'العربية', dir: 'rtl' },
    'de': { code: 'DE', name: 'Deutsch' },
    'it': { code: 'IT', name: 'Italiano' },
    'fr': { code: 'FR', name: 'Français' },
    'tr': { code: 'TR', name: 'Türkçe' },
    'zh': { code: 'ZH', name: '中文' },
    'es': { code: 'ES', name: 'Español' }
  };

  const urlParams = new URLSearchParams(window.location.search);
  const langFromUrl = urlParams.get('lang');
  let savedLang = langFromUrl;
  if (!Object.hasOwn(supportedLangs, savedLang)) {
    try { savedLang = localStorage.getItem('site_preferred_lang'); } catch {}
  }

  function applyLanguage(langKey, save = false) {
    if (!supportedLangs[langKey]) langKey = 'en';

    if (typeof window.applySiteLanguage === 'function') {
      return window.applySiteLanguage(langKey, save);
    } else {
      if (save) {
        try {
          localStorage.setItem('site_preferred_lang', langKey);
        } catch (e) {}
      }
      if (currentCodeEl) {
        currentCodeEl.textContent = supportedLangs[langKey].code;
      }
      langOptions.forEach(opt => {
        const isSelected = opt.getAttribute('data-lang') === langKey;
        opt.classList.toggle('active', isSelected);
        opt.setAttribute('aria-selected', isSelected ? 'true' : 'false');
      });
    }
  }

  const initialLanguage = applyLanguage(savedLang, Boolean(langFromUrl));

  toggleBtn.addEventListener('click', (e) => {
    e.preventDefault();
    e.stopPropagation();
    const isOpen = wrapper.classList.toggle('open');
    toggleBtn.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
  });

  langOptions.forEach(opt => {
    opt.addEventListener('click', (e) => {
      e.preventDefault();
      const chosenLang = opt.getAttribute('data-lang');
      applyLanguage(chosenLang, true);
      const url = new URL(window.location.href);
      url.searchParams.set('lang', chosenLang);
      window.history.replaceState(null, '', url.toString());
      wrapper.classList.remove('open');
      toggleBtn.setAttribute('aria-expanded', 'false');
      if (document.activeElement) document.activeElement.blur();

      const toastMessages = {
        'ar': 'تم تفعيل اللغة العربية بنجاح',
        'de': 'Sprache auf Deutsch umgestellt',
        'fr': 'Langue changée en Français',
        'it': 'Lingua cambiata in Italiano',
        'es': 'Idioma cambiado a Español',
        'tr': 'Dil Türkçe olarak güncellendi',
        'zh': '已成功切换至中文',
        'en': 'Language switched to English'
      };
      if (window.showToast && toastMessages[chosenLang]) {
        window.showToast(toastMessages[chosenLang], 'success');
      }
    });
  });

  document.addEventListener('click', (e) => {
    if (wrapper.classList.contains('open') && !wrapper.contains(e.target)) {
      wrapper.classList.remove('open');
      toggleBtn.setAttribute('aria-expanded', 'false');
      if (document.activeElement) document.activeElement.blur();
    }
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && wrapper.classList.contains('open')) {
      wrapper.classList.remove('open');
      toggleBtn.setAttribute('aria-expanded', 'false');
      if (document.activeElement) document.activeElement.blur();
    }
  });
  return initialLanguage;
}

function syncLanguageLinks() {
  const language = document.documentElement.lang;
  const current = new URL(window.location.href);
  if (current.searchParams.has('lang') || language !== 'en') {
    current.searchParams.set('lang', language);
    window.history.replaceState(null, '', current);
  }
  document.querySelectorAll('a[href]').forEach(link => syncLinkLanguage(link, current, language));
}

function syncLinkLanguage(link, current, language) {
  const href = link.getAttribute('href');
  if (!href || href.startsWith('#') || link.classList.contains('lang-option-item')) return;
  const target = new URL(href, current);
  if (target.origin !== current.origin || !/\.html$|\/$/.test(target.pathname)) return;
  if (language === 'en' && !current.searchParams.has('lang') && !target.searchParams.has('lang')) return;
  target.searchParams.set('lang', language);
  link.setAttribute('href', target.pathname + target.search + target.hash);
}

window.attachVideoClock = function attachVideoClock(video) {
  if (video.dataset.elapsedClock) return;
  video.dataset.elapsedClock = 'true';
  const clock = document.createElement('span');
  clock.className = 'video-elapsed';
  clock.dir = 'ltr';
  clock.setAttribute('aria-label', 'Elapsed playback time');
  video.after(clock);
  const update = () => {
    const time = seconds => Math.floor(seconds / 60) + ':' + String(Math.floor(seconds % 60)).padStart(2, '0');
    const elapsed = time(Math.max(0, video.currentTime || 0));
    const duration = Number.isFinite(video.duration) ? ' / ' + time(video.duration) : '';
    clock.textContent = elapsed + duration;
  };
  for (const event of ['timeupdate', 'seeking', 'loadedmetadata', 'durationchange', 'emptied']) {
    video.addEventListener(event, update);
  }
  update();
};

document.addEventListener('play', event => {
  if (event.target instanceof HTMLVideoElement && event.target.matches('.editorial-card-video')) {
    window.attachVideoClock(event.target);
  }
}, true);

