function portfolioProjectPath(id) {
  if (id === 'beyblade-ldrago-hard-surface') return '/case-studies/beyblade/';
  return '/projects/' + encodeURIComponent(id) + '/';
}

// Auto-purge stale or empty project cache
try {
  ['mustafa_portfolio_projects_v5', 'mustafa_portfolio_projects_v6', 'mustafa_portfolio_projects_v8'].forEach(k => {
    const item = localStorage.getItem(k);
    if (item) {
      const parsed = JSON.parse(item);
      if (!Array.isArray(parsed) || parsed.length < 15) {
        localStorage.removeItem(k);
      }
    }
  });
} catch(e) {}

function getEffectiveProjects() {
  if (typeof PORTFOLIO_PROJECTS !== 'undefined' && Array.isArray(PORTFOLIO_PROJECTS) && PORTFOLIO_PROJECTS.length > 0) {
    return PORTFOLIO_PROJECTS;
  }
  if (typeof window.PORTFOLIO_PROJECTS !== 'undefined' && Array.isArray(window.PORTFOLIO_PROJECTS) && window.PORTFOLIO_PROJECTS.length > 0) {
    return window.PORTFOLIO_PROJECTS;
  }
  if (typeof DEFAULT_PORTFOLIO_PROJECTS !== 'undefined' && Array.isArray(DEFAULT_PORTFOLIO_PROJECTS) && DEFAULT_PORTFOLIO_PROJECTS.length > 0) {
    return DEFAULT_PORTFOLIO_PROJECTS;
  }
  if (typeof window.DEFAULT_PORTFOLIO_PROJECTS !== 'undefined' && Array.isArray(window.DEFAULT_PORTFOLIO_PROJECTS) && window.DEFAULT_PORTFOLIO_PROJECTS.length > 0) {
    return window.DEFAULT_PORTFOLIO_PROJECTS;
  }
  return [];
}

/**
 * PORTFOLIO GALLERY CONTROLLER
 * Handles category filtering, live search, uncropped cards, and quick preview lightbox
 */

document.addEventListener('DOMContentLoaded', () => {
  initPortfolioGrid();
});

function initPortfolioGrid() {
  const gridContainer = document.getElementById('portfolioGrid');
  const filterBtns = document.querySelectorAll('.filter-tab-btn');
  const searchInput = document.getElementById('portfolioSearchInput');

  const allProjects = getEffectiveProjects(); if (!gridContainer || allProjects.length === 0) return;

  let activeCategory = 'all';
  let searchQuery = '';

  // 1. Render initial items
  const revealedProjects = new Set();
  const projectReveal = 'IntersectionObserver' in window && new IntersectionObserver(entries => {
    for (const { target, isIntersecting } of entries) {
      if (!isIntersecting) continue;
      target.classList.add('project-stream-enter');
      revealedProjects.add(target.dataset.id);
      projectReveal.unobserve(target);
    }
  }, { threshold: 0.12 });

  renderCards(filterProjects());

  // 3. Search Input & Clear Listener
  const clearBtn = document.getElementById('clearSearchBtn');
  if (searchInput) {
    searchInput.addEventListener('input', (e) => {
      searchQuery = e.target.value.toLowerCase().trim();
      if (clearBtn) clearBtn.style.display = searchQuery ? 'flex' : 'none';
      renderCards(filterProjects());
    });
    searchInput.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        searchInput.value = '';
        searchQuery = '';
        if (clearBtn) clearBtn.style.display = 'none';
        renderCards(filterProjects());
      }
    });
  }
  if (clearBtn) {
    clearBtn.addEventListener('click', () => {
      searchInput.value = '';
      searchQuery = '';
      clearBtn.style.display = 'none';
      renderCards(filterProjects());
      searchInput.focus();
    });
  }

  // 4. Filter Button Clicks
  filterBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      filterBtns.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      activeCategory = btn.getAttribute('data-filter') || 'all';
      renderCards(filterProjects());
    });
  });

  function filterProjects() {
    return getEffectiveProjects().filter(p => {
      const matchesCategory = activeCategory === 'all' || p.category === activeCategory;
      if (!matchesCategory) return false;

      if (!searchQuery) return true;

      const titleMatch = p.title.toLowerCase().includes(searchQuery);
      const descMatch = (p.shortDesc || '').toLowerCase().includes(searchQuery);
      const catMatch = (p.categoryLabel || '').toLowerCase().includes(searchQuery);
      const clientMatch = (p.client || '').toLowerCase().includes(searchQuery);
      const softwareMatch = (p.software || []).some(s => s.toLowerCase().includes(searchQuery));
      const matMatch = (p.materials || '').toLowerCase().includes(searchQuery);

      return titleMatch || descMatch || catMatch || clientMatch || softwareMatch || matMatch;
    });
  }



  // Security string sanitizer against XSS
    // Translation helper utilizing global i18n dictionary
  function t(text) {
    if (!text) return '';
    if (typeof window.getTranslation === 'function') {
      return window.getTranslation(text);
    }
    const lang = (document.documentElement.lang || 'en').toLowerCase();
    if (lang === 'en' || !window.SITE_TRANSLATIONS || !window.SITE_TRANSLATIONS[lang]) return text;
    const dict = window.SITE_TRANSLATIONS[lang];
    const trimmed = String(text).trim();
    if (dict[trimmed]) return dict[trimmed];
    const clean = trimmed.replace(/\s+/g, ' ');
    if (dict[clean]) return dict[clean];
    const lowerDict = window.LOWER_CASE_DICTS && window.LOWER_CASE_DICTS[lang];
    if (lowerDict && lowerDict[clean.toLowerCase()]) return lowerDict[clean.toLowerCase()];
    return text;
  }

  function escapeHtml(str) {
    if (str === null || str === undefined) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }

  function renderCards(projects) {
    if (projectReveal) projectReveal.disconnect();
    gridContainer.innerHTML = '';

    if (projects.length === 0) {
      gridContainer.innerHTML = `
        <div style="width: 100%; text-align: center; padding: 5rem 1.5rem; color: var(--text-muted);">
          <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" style="margin-bottom: 1rem; opacity: 0.5;">
            <circle cx="11" cy="11" r="8"></circle>
            <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
          </svg>
          <div style="font-size: 1.2rem; color: #fff; font-weight: 600; margin-bottom: 0.35rem;">No matching 3D projects found</div>
          <p style="font-size: 0.88rem; max-width: 400px; margin: 0 auto;">Try adjusting your keyword search or switching categories.</p>
        </div>
      `;
      return;
    }

    const fullCoverByProject = {
      "monster-energy-can-visualization": "assets/project-gallery/monster-energy-can-visualization/monster-frame-18s-tilted.jpg",
      "canon-5d-mark-iv-camera": "assets/projects/canon-5d-mark-iv-camera/2_thumb.webp",
      "industrial-ceiling-mount-system": "assets/projects/industrial-ceiling-mount-system/R7_thumb.webp",
      "anything-speaker-product-animation": "assets/project-gallery/anything-speaker-product-animation/speaker-cover-confirmed-24s.jpg"
    };
    const coverSizes = {
      "assets/project-gallery/anything-speaker-product-animation/anything-speaker-product-animation-cover.webp": [
        2048,
        2048
      ],
      "assets/project-gallery/ar-ready-furniture-assets/ar-ready-furniture-assets-cover.webp": [
        720,
        450
      ],
      "assets/projects/beyblade-ldrago-hard-surface/L-Drago-Beyblade.webp": [
        2048,
        2048
      ],
      "assets/projects/canon-5d-mark-iv-camera/2_thumb.webp": [
        720,
        576
      ],
      "assets/projects/canon-5d-mark-iv-camera/R_thumb.webp": [
        720,
        576
      ],
      "assets/projects/capotoni-curve-armchair/Capotoni-curve-chair_Lifestyle.webp": [
        2560,
        1350
      ],
      "assets/projects/cinematic-katana-sword/1_thumb.webp": [
        720,
        720
      ],
      "assets/projects/coastal-village-fortress-environment/1_thumb.webp": [
        720,
        720
      ],
      "assets/projects/dcs-low-poly-building-assets/01_thumb.webp": [
        719,
        719
      ],
      "assets/projects/dior-sauvage-luxury-fragrance/R_1_thumb.webp": [
        720,
        720
      ],
      "assets/projects/ecommerce-white-background-renders/SHEA-BUTTER_thumb.webp": [
        720,
        720
      ],
      "assets/projects/handcrafted-coffee-table-living/Vintage-Coffee-Table_Lifestyle_thumb.webp": [
        720,
        720
      ],
      "assets/projects/industrial-ceiling-mount-system/R0_thumb.webp": [
        391,
        720
      ],
      "assets/projects/industrial-ceiling-mount-system/R7_thumb.webp": [
        391,
        720
      ],
      "assets/projects/luxury-modern-sofas-collection/uploaded_cover.png": [
        1254,
        1254
      ],
      "assets/projects/luxury-rolex-daytona-watch/Rolex-Daytona_Hero_thumb.webp": [
        527,
        720
      ],
      "assets/project-gallery/monster-energy-can-visualization/monster-energy-can-animation-poster.webp": [
        405,
        720
      ],
      "assets/projects/production-ready-3d-printing-designs/Trophy_1_thumb.webp": [
        720,
        720
      ],
      "assets/projects/royal-master-bed-collection/Royal_Bed_lifestyle_thumb.webp": [
        720,
        527
      ],
      "assets/projects/scifi-crate-pbr-game-asset/1_thumb.webp": [
        720,
        720
      ],
      "assets/projects/vintage-lantern-3d-model/1_thumb.webp": [
        480,
        720
      ],
      "assets/video/speaker-hero-full-mobile.jpg": [
        960,
        540
      ]
    };

    projects.forEach(p => {
      const row = document.createElement('article');
      row.className = 'project-stream-item';
      row.dataset.id = p.id;
      const title = escapeHtml(t(p.title || ''));
      const category = escapeHtml(t(p.category === 'ar' ? 'AR / 3D' : p.categoryLabel || p.category || ''));
      const recoveredCover = p.thumbnail?.startsWith('assets/portfolio-recovered/');
      const cover = p.id === "ecommerce-white-background-renders"
        ? "assets/project-gallery/ecommerce-white-background-renders/muna-two-jars-cover.png"
        : recoveredCover ? p.thumbnail : fullCoverByProject[p.id] || p.thumbnail;
      const size = coverSizes[cover];
      const dimensions = size ? ' width="' + size[0] + '" height="' + size[1] + '"' : '';
      const href = portfolioProjectPath(p.id);
      const coverImage = `<img src="${escapeHtml(cover)}"${dimensions} alt="${title}" loading="${p.id === 'dior-sauvage-luxury-fragrance' ? 'eager' : 'lazy'}" decoding="async">`;
      const useProjectCoverOnMobile = p.renderImage &&
        (p.id === 'canon-5d-mark-iv-camera' || p.id === 'industrial-ceiling-mount-system');
      row.innerHTML = `
        <a class="project-stream-image" href="${href}" aria-label="${title}">
          ${useProjectCoverOnMobile
            ? `<picture><source media="(max-width: 768px)" srcset="${escapeHtml(p.renderImage)}">${coverImage}</picture>`
            : coverImage}
          <h2 class="project-stream-caption" style="margin:0">
            <span class="project-stream-title">${title}</span>
            <span class="project-stream-category">${category}</span>
          </h2>
        </a>
      `;
      gridContainer.appendChild(row);
      if (projectReveal && !revealedProjects.has(p.id)) projectReveal.observe(row);
    });

    // Re-apply site language to dynamic cards
    if (typeof window.reapplyLanguage === 'function') {
      window.reapplyLanguage();
    }
  }

  // 5. Lightbox / Quick Preview Implementation
  initQuickPreviewModal();

  // Listen for language change to update cards and filters dynamically
  window.addEventListener('languageChanged', () => {
    if (typeof filterProjects === 'function') {
      renderCards(filterProjects());
    }
  });
}

function initQuickPreviewModal() {
  const modal = document.getElementById('quickPreviewModal');
  const closeBtn = document.getElementById('closeQuickPreviewModal');
  const mainImg = document.getElementById('modalPreviewMainImg');
  const mainVideo = document.getElementById('modalPreviewVideo');
  const titleEl = document.getElementById('modalPreviewTitle');
  const catEl = document.getElementById('modalPreviewCat');
  const descEl = document.getElementById('modalPreviewDesc');
  const thumbsStrip = document.getElementById('modalPreviewThumbsStrip');
  const caseStudyBtn = document.getElementById('modalPreviewCaseStudyBtn');

  if (!modal || !closeBtn) return;

  closeBtn.addEventListener('click', () => {
    modal.classList.remove('active');
    if (mainVideo) mainVideo.pause();
  });

  modal.addEventListener('click', (e) => {
    if (e.target === modal) {
      modal.classList.remove('active');
      if (mainVideo) mainVideo.pause();
    }
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && modal.classList.contains('active')) {
      modal.classList.remove('active');
      if (mainVideo) mainVideo.pause();
    }
  });

  window.openQuickPreview = function(id) {
    const p = getEffectiveProjects().find(item => item.id === id);
    if (!p) return;

    if (titleEl) titleEl.textContent = p.title;
    if (catEl) catEl.textContent = p.category === 'ar' ? 'AR / 3D' : p.categoryLabel;
    if (descEl) descEl.textContent = p.fullDesc || p.shortDesc;
    if (caseStudyBtn) caseStudyBtn.href = `${portfolioProjectPath(p.id)}`;

    // Collect all media items for carousel
    const mediaItems = [];
    if (p.thumbnail) mediaItems.push({ type: 'image', src: p.thumbnail, label: 'Hero Render' });
    if (p.videos && Array.isArray(p.videos)) {
      p.videos.forEach(v => {
        if (!mediaItems.some(m => m.src === v.url)) {
          mediaItems.push({ type: 'video', src: v.url, label: v.title || '360° Turntable Reel' });
        }
      });
    } else if (p.videoUrl) {
      mediaItems.push({ type: 'video', src: p.videoUrl, label: '3D Reel (Video)' });
    }
    if (p.clayImage && p.clayImage !== p.thumbnail) mediaItems.push({ type: 'image', src: p.clayImage, label: 'Wireframe / Clay' });
    if (p.gallery) {
      p.gallery.forEach((g, idx) => {
        if (!mediaItems.some(m => m.src === g)) {
          mediaItems.push({ type: 'image', src: g, label: `Render Pass ${idx + 1}` });
        }
      });
    }

    function setMainMedia(item) {
      if (item.type === 'video') {
        if (mainImg) mainImg.style.display = 'none';
        if (mainVideo) {
          mainVideo.style.display = 'block';
          mainVideo.src = item.src;
          mainVideo.load();
          mainVideo.play().catch(() => {});
        }
      } else {
        if (mainVideo) {
          mainVideo.pause();
          mainVideo.style.display = 'none';
        }
        if (mainImg) {
          mainImg.style.display = 'block';
          mainImg.src = item.src;
        }
      }
    }

    // Set first media as active
    setMainMedia(mediaItems[0]);

    // Build thumbnail strip
    if (thumbsStrip) {
      thumbsStrip.innerHTML = mediaItems.map((item, idx) => {
        const thumbSrc = item.type === 'video' ? p.thumbnail : item.src;
        return `
          <button type="button" class="preview-thumb-btn ${idx === 0 ? 'active' : ''}" data-idx="${idx}" style="flex-shrink: 0; width: 68px; height: 50px; border-radius: 4px; overflow: hidden; border: 2px solid ${idx === 0 ? 'var(--accent-gold)' : 'rgba(255,255,255,0.15)'}; background: #000; padding: 0; cursor: pointer; position: relative;">
            <img src="${thumbSrc}" style="width: 100%; height: 100%; object-fit: contain;" />
            ${item.type === 'video' ? '<span style="position:absolute; inset:0; background:rgba(0,0,0,0.4); display:flex; align-items:center; justify-content:center; color:#c084fc; font-size:14px;">▶</span>' : ''}
          </button>
        `;
      }).join('');

      thumbsStrip.querySelectorAll('.preview-thumb-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          thumbsStrip.querySelectorAll('.preview-thumb-btn').forEach(b => {
            b.classList.remove('active');
            b.style.borderColor = 'rgba(255,255,255,0.15)';
          });
          btn.classList.add('active');
          btn.style.borderColor = 'var(--accent-gold)';
          const idx = parseInt(btn.getAttribute('data-idx'), 10);
          setMainMedia(mediaItems[idx]);
        });
      });
    }

    modal.classList.add('active');
  };
}
