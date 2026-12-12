// The Sip Society — Lightweight Progressive Enhancement Script
// Follows Modern Web Guidance for responsive popover navigation, accessible tabs, and searchable menu filtering.

(() => {
  'use strict';

  // Conditionally load Popover API polyfill only if browser lacks native support
  if (!Object.hasOwn(HTMLElement.prototype, 'popover')) {
    import('https://unpkg.com/@oddbird/popover-polyfill@latest/dist/popover.min.js').catch(() => {
      // Fallback handled gracefully if offline
    });
  }

  // ---------------------------------------------------------------------------
  // 1. Responsive Site Navigation (Navbar pattern with ResizeObserver)
  // ---------------------------------------------------------------------------
  const header = document.querySelector('.site-header');
  const inner = header?.querySelector('.header-inner');
  const menu = document.getElementById('site-menu');
  const menuBtn = header?.querySelector('.menu-button');

  if (header && inner && menu && menuBtn) {
    let lastHeaderWidth = 0;
    let navRaf = 0;

    const syncNavigationLayout = () => {
      navRaf = 0;
      const wasOpen = menu.matches(':popover-open');
      header.classList.add('is-measuring');
      header.classList.add('is-wide');
      menu.removeAttribute('popover');

      const fitsInline = inner.scrollWidth <= inner.clientWidth;

      if (fitsInline) {
        menuBtn.setAttribute('aria-expanded', 'false');
      } else {
        header.classList.remove('is-wide');
        menu.setAttribute('popover', 'auto');
        if (wasOpen && typeof menu.showPopover === 'function') {
          try {
            menu.showPopover();
          } catch {
            // Ignore if already open or polyfill initializing
          }
        }
      }

      requestAnimationFrame(() => {
        header.classList.remove('is-measuring');
      });
    };

    const scheduleNavSync = () => {
      if (navRaf) cancelAnimationFrame(navRaf);
      navRaf = requestAnimationFrame(syncNavigationLayout);
    };

    menu.addEventListener('toggle', (event) => {
      if (!header.classList.contains('is-wide')) {
        menuBtn.setAttribute('aria-expanded', String(event.newState === 'open'));
      }
    });

    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const width = entry.contentRect.width;
        const isCurrentlyWide = header.classList.contains('is-wide');
        if (isCurrentlyWide || width !== lastHeaderWidth) {
          lastHeaderWidth = width;
          scheduleNavSync();
        }
      }
    });

    resizeObserver.observe(header);

    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(scheduleNavSync);
    }

    syncNavigationLayout();
  }

  // Hero menu picker popover state and non-anchor fallback positioning
  const heroMenuTrigger = document.querySelector('.hero-menu-trigger');
  const heroMenuPopover = document.getElementById('hero-menu-options');
  if (heroMenuTrigger && heroMenuPopover) {
    heroMenuPopover.addEventListener('toggle', (event) => {
      const isOpen = event.newState === 'open';
      heroMenuTrigger.setAttribute('aria-expanded', String(isOpen));
      const isNarrow = window.innerWidth < 640;
      if (isOpen && (!isNarrow && !CSS.supports('inset-block-start', 'anchor(--hero-menu-btn bottom)'))) {
        const triggerRect = heroMenuTrigger.getBoundingClientRect();
        const popRect = heroMenuPopover.getBoundingClientRect();
        const top = Math.min(triggerRect.bottom + 8, window.innerHeight - popRect.height - 16);
        const left = Math.max(16, Math.min(triggerRect.left, window.innerWidth - popRect.width - 16));
        heroMenuPopover.style.insetBlockStart = `${top}px`;
        heroMenuPopover.style.insetInlineStart = `${left}px`;
        heroMenuPopover.style.margin = '0';
      } else if (isOpen && isNarrow) {
        const triggerRect = heroMenuTrigger.getBoundingClientRect();
        const popRect = heroMenuPopover.getBoundingClientRect();
        const top = Math.min(triggerRect.bottom + 8, window.innerHeight - popRect.height - 16);
        heroMenuPopover.style.insetBlockStart = `${top}px`;
      }
    });
  }

  // ---------------------------------------------------------------------------
  // 2. Hero Motion (Still Zoom/Pan or Video) & Marquee Pause Controls (WCAG 2.2.2)
  // ---------------------------------------------------------------------------
  const heroSection = document.querySelector('.hero-full');
  const heroVideo = document.getElementById('hero-bg-video');
  const heroVideoToggle = document.getElementById('hero-video-toggle');
  if (heroSection && heroVideoToggle) {
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      heroSection.classList.add('is-motion-paused');
      if (heroVideo) heroVideo.pause();
      heroVideoToggle.textContent = 'Play Motion';
    }
    heroVideoToggle.addEventListener('click', () => {
      const paused = heroSection.classList.toggle('is-motion-paused');
      if (heroVideo) {
        if (paused) heroVideo.pause();
        else heroVideo.play().catch(() => {});
      }
      heroVideoToggle.textContent = paused ? 'Play Motion' : 'Pause Motion';
    });
  }

  const marqueeBar = document.querySelector('.marquee-bar');
  const marqueeToggle = document.getElementById('marquee-toggle');
  if (marqueeBar && marqueeToggle) {
    marqueeToggle.addEventListener('click', () => {
      const paused = marqueeBar.classList.toggle('is-paused');
      marqueeToggle.textContent = paused ? 'Play Ticker' : 'Pause Ticker';
    });
  }

  // ---------------------------------------------------------------------------
  // 2B. Scroll-Triggered 3D Vessel & Brass Motif Fallback (no view() support)
  // ---------------------------------------------------------------------------
  const scrollTargets = Array.from(document.querySelectorAll('.scroll-vessel, .scroll-motif-svg'));
  if (
    scrollTargets.length > 0 &&
    !window.matchMedia('(prefers-reduced-motion: reduce)').matches &&
    !CSS.supports('animation-timeline', 'view()')
  ) {
    const visibleTargets = new Set();
    let scrollRaf = 0;

    const updateScrollTargets = () => {
      scrollRaf = 0;
      const vh = window.innerHeight || 800;
      for (const el of visibleTargets) {
        const rect = el.getBoundingClientRect();
        const progress = Math.max(0, Math.min(1, (vh - rect.top) / (vh + rect.height)));
        if (el.classList.contains('scroll-vessel')) {
          const rot = ((progress - 0.5) * 40).toFixed(2);
          const tilt = (12 - progress * 20).toFixed(2);
          el.style.setProperty('--scroll-rot', `${rot}deg`);
          el.style.setProperty('--scroll-tilt', `${tilt}deg`);
        } else {
          const y = (10 - progress * 20).toFixed(2);
          const rot = ((progress - 0.5) * 14).toFixed(2);
          el.style.setProperty('--motif-y', `${y}px`);
          el.style.setProperty('--motif-rot', `${rot}deg`);
        }
      }
    };

    const onScrollMotion = () => {
      if (visibleTargets.size > 0 && !scrollRaf) {
        scrollRaf = requestAnimationFrame(updateScrollTargets);
      }
    };

    const motionObserver = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) visibleTargets.add(entry.target);
        else visibleTargets.delete(entry.target);
      }
      if (visibleTargets.size > 0 && !scrollRaf) {
        scrollRaf = requestAnimationFrame(updateScrollTargets);
      }
    });

    scrollTargets.forEach((el) => motionObserver.observe(el));
    window.addEventListener('scroll', onScrollMotion, { passive: true });
    updateScrollTargets();
  }

  // ---------------------------------------------------------------------------
  // 3. Home "Society Picks" Daypart Tabs (Accessible Tabs + hidden="until-found")
  // ---------------------------------------------------------------------------
  const ritualTabsRoot = document.getElementById('ritual-tabs');
  if (ritualTabsRoot) {
    const tabs = Array.from(ritualTabsRoot.querySelectorAll('[role="tab"]'));
    const panels = Array.from(ritualTabsRoot.querySelectorAll('[role="tabpanel"]'));

    const selectTab = (targetTab, moveFocus = false) => {
      const panelId = targetTab.dataset.panel;
      tabs.forEach((tab) => {
        const active = tab === targetTab;
        tab.setAttribute('aria-selected', String(active));
        tab.setAttribute('tabindex', active ? '0' : '-1');
      });
      panels.forEach((panel) => {
        if (panel.id === panelId) {
          panel.removeAttribute('hidden');
        } else {
          panel.setAttribute('hidden', 'until-found');
        }
      });
      if (moveFocus) {
        targetTab.focus();
      }
    };

    tabs.forEach((tab, index) => {
      tab.addEventListener('click', () => selectTab(tab));
      tab.addEventListener('keydown', (event) => {
        let nextIndex = null;
        if (event.key === 'ArrowRight') nextIndex = (index + 1) % tabs.length;
        else if (event.key === 'ArrowLeft') nextIndex = (index - 1 + tabs.length) % tabs.length;
        else if (event.key === 'Home') nextIndex = 0;
        else if (event.key === 'End') nextIndex = tabs.length - 1;

        if (nextIndex !== null) {
          event.preventDefault();
          selectTab(tabs[nextIndex], true);
        }
      });
    });

    ritualTabsRoot.addEventListener('beforematch', (event) => {
      const matchedPanel = event.target.closest('[role="tabpanel"]');
      if (matchedPanel) {
        const ownerTab = tabs.find((t) => t.dataset.panel === matchedPanel.id);
        if (ownerTab) selectTab(ownerTab);
      }
    });
  }

  // ---------------------------------------------------------------------------
  // 4. Full Menu Page Search, Category Scope, and Dietary Filter
  // ---------------------------------------------------------------------------
  const menuRoot = document.getElementById('menu-catalogue');
  if (menuRoot) {
    const searchInput = document.getElementById('menu-search');
    const scopeButtons = Array.from(document.querySelectorAll('[data-scope-filter]'));
    const tagButtons = Array.from(document.querySelectorAll('[data-tag-filter]'));
    const statusEl = document.getElementById('menu-filter-status');
    const groups = Array.from(menuRoot.querySelectorAll('[data-menu-group]'));
    const categories = Array.from(menuRoot.querySelectorAll('[data-menu-category]'));
    const items = Array.from(menuRoot.querySelectorAll('[data-menu-item]'));

    let activeScope = 'all';
    let activeTag = 'all';

    const setHiddenState = (el, shouldHide) => {
      if (shouldHide) {
        el.setAttribute('hidden', 'until-found');
      } else {
        el.removeAttribute('hidden');
      }
    };

    const applyMenuFilters = () => {
      const query = (searchInput?.value || '').trim().toLowerCase();
      let visibleCount = 0;

      for (const item of items) {
        const scope = item.dataset.scope || '';
        const tags = (item.dataset.tags || '').split(',').filter(Boolean);
        const searchText = item.dataset.search || '';

        const matchesScope = activeScope === 'all' || scope === activeScope;
        const matchesTag = activeTag === 'all' || tags.includes(activeTag);
        const matchesQuery = !query || searchText.includes(query);

        const visible = matchesScope && matchesTag && matchesQuery;
        setHiddenState(item, !visible);
        if (visible) visibleCount += 1;
      }

      for (const category of categories) {
        const hasVisibleItem = Boolean(
          category.querySelector('[data-menu-item]:not([hidden])')
        );
        setHiddenState(category, !hasVisibleItem);
      }

      for (const group of groups) {
        const hasVisibleCategory = Boolean(
          group.querySelector('[data-menu-category]:not([hidden])')
        );
        setHiddenState(group, !hasVisibleCategory);
      }

      if (statusEl) {
        statusEl.textContent =
          visibleCount === items.length
            ? `Showing all ${items.length} menu items across food and beverages.`
            : `Showing ${visibleCount} of ${items.length} menu items.`;
      }
    };

    const resetFilters = () => {
      activeScope = 'all';
      activeTag = 'all';
      if (searchInput) searchInput.value = '';
      scopeButtons.forEach((btn) =>
        btn.setAttribute('aria-pressed', String(btn.dataset.scopeFilter === 'all'))
      );
      tagButtons.forEach((btn) =>
        btn.setAttribute('aria-pressed', String(btn.dataset.tagFilter === 'all'))
      );
      applyMenuFilters();
    };

    scopeButtons.forEach((btn) => {
      btn.addEventListener('click', () => {
        activeScope = btn.dataset.scopeFilter || 'all';
        scopeButtons.forEach((b) =>
          b.setAttribute('aria-pressed', String(b === btn))
        );
        applyMenuFilters();
      });
    });

    tagButtons.forEach((btn) => {
      btn.addEventListener('click', () => {
        activeTag = btn.dataset.tagFilter || 'all';
        tagButtons.forEach((b) =>
          b.setAttribute('aria-pressed', String(b === btn))
        );
        applyMenuFilters();
      });
    });

    if (searchInput) {
      searchInput.addEventListener('input', applyMenuFilters);
    }

    menuRoot.addEventListener('beforematch', () => {
      resetFilters();
    });
  }

  // ---------------------------------------------------------------------------
  // 5. Reserve / WhatsApp Message Builder (with clear TODO phone guard)
  // ---------------------------------------------------------------------------
  const whatsappForm = document.getElementById('whatsapp-inquiry-form');
  if (whatsappForm) {
    const outputEl = document.getElementById('whatsapp-preview-status');
    whatsappForm.addEventListener('submit', (event) => {
      event.preventDefault();
      const formData = new FormData(whatsappForm);
      const guestName = String(formData.get('guestName') || '').trim();
      const guests = String(formData.get('guests') || '2');
      const visitDate = String(formData.get('visitDate') || '').trim();
      const visitTime = String(formData.get('visitTime') || '').trim();
      const notes = String(formData.get('notes') || '').trim();

      const lines = [
        'Hello The Sip Society team,',
        guestName ? `Name: ${guestName}` : '',
        `Party size: ${guests} guests`,
        visitDate ? `Preferred date: ${visitDate}` : '',
        visitTime ? `Preferred time: ${visitTime}` : '',
        notes ? `Notes: ${notes}` : '',
        'Looking to reserve a table at Sector 10D, Chandigarh.'
      ].filter(Boolean);

      const encodedMessage = encodeURIComponent(lines.join('\n'));
      // TODO: Replace TODO_WHATSAPP_NUMBER (digits with 91 country code, no +) once Rahul confirms the phone number
      const whatsappNumber = whatsappForm.dataset.whatsappNumber || '';

      if (!whatsappNumber || whatsappNumber.includes('TODO')) {
        if (outputEl) {
          outputEl.textContent =
            'WhatsApp number is pending confirmation (TODO). Your inquiry message is ready, and you can reserve directly on Google Maps in the meantime.';
        }
        return;
      }

      window.open(`https://wa.me/${whatsappNumber}?text=${encodedMessage}`, '_blank', 'noopener');
    });
  }
})();

// Story Thread: Claude-authored scroll companion. Fills a vertical brass
// line (or, on narrow/touch viewports, a top progress bar) in step with
// how far the visitor has read down the page, with a drop marker that
// swings gently side to side as it travels, driven by actual scroll delta
// rather than a free-running timer, so it reads as responsive, not decorative.
(function () {
  const svgFill = document.querySelector('.story-thread-fill');
  const drop = document.querySelector('.story-thread-drop');
  const barFill = document.querySelector('.story-thread-bar-fill');
  if (!svgFill && !barFill) return;

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let lastScrollY = window.scrollY;
  let swing = 0;
  let ticking = false;

  function update() {
    ticking = false;
    const doc = document.documentElement;
    const maxScroll = Math.max(doc.scrollHeight - window.innerHeight, 1);
    const progress = Math.min(Math.max(window.scrollY / maxScroll, 0), 1);
    const delta = window.scrollY - lastScrollY;
    lastScrollY = window.scrollY;

    if (svgFill) {
      svgFill.setAttribute('y2', String(progress * 100));
    }
    if (drop) {
      drop.style.insetBlockStart = `${progress * 100}%`;
      if (!reduceMotion) {
        swing = Math.max(-14, Math.min(14, swing + delta * 0.6));
        swing *= 0.9;
        drop.style.transform = `translate(-50%, -8px) rotate(${swing.toFixed(1)}deg)`;
      }
    }
    if (barFill) {
      barFill.style.inlineSize = `${(progress * 100).toFixed(2)}%`;
    }
  }

  function onScroll() {
    if (!ticking) {
      ticking = true;
      window.requestAnimationFrame(update);
    }
  }

  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);
  update();
})();

// Self-hosted reel video player: mute/unmute toggle only (video itself
// autoplays muted + loops via HTML attributes, no play/pause UI by design
// per brand request). If a video source fails to load (file not dropped
// into assets/reels/ yet), falls back to showing the pending placeholder
// instead of a broken black box.
(function () {
  document.querySelectorAll('.reel-mute-btn').forEach((btn) => {
    const wrap = btn.closest('.reel-video-wrap');
    const video = wrap ? wrap.querySelector('.reel-video') : null;
    if (!video) return;

    btn.addEventListener('click', () => {
      video.muted = !video.muted;
      btn.setAttribute('aria-pressed', video.muted ? 'true' : 'false');
      btn.setAttribute('aria-label', video.muted ? 'Unmute video' : 'Mute video');
    });

    video.addEventListener('error', () => {
      wrap.classList.add('reel-video-wrap--pending');
    }, true);
  });
})();

// ---------------------------------------------------------------------------
// Hero line illustration: gentle scroll interaction.
// The whole drawing drifts a little as you scroll, and the steam sways in
// the direction of the scroll, settling back upright when scrolling stops.
// ---------------------------------------------------------------------------
(function () {
  const illu = document.querySelector('.hero-illu');
  if (!illu) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const steam = illu.querySelectorAll('.steam');
  let lastY = window.scrollY;
  let ticking = false;
  let settleTimer = null;

  function onScroll() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
      const y = window.scrollY;
      const velocity = y - lastY;
      lastY = y;

      const drift = Math.min(y * 0.06, 42);
      illu.style.setProperty('--illu-drift', drift.toFixed(1) + 'px');

      const sway = Math.max(-5, Math.min(5, velocity * 0.22));
      steam.forEach((p, i) => {
        p.style.setProperty('--steam-sway', (sway * (1 - i * 0.2)).toFixed(2) + 'deg');
      });

      clearTimeout(settleTimer);
      settleTimer = setTimeout(() => {
        steam.forEach((p) => p.style.setProperty('--steam-sway', '0deg'));
      }, 220);

      ticking = false;
    });
  }

  window.addEventListener('scroll', onScroll, { passive: true });
})();

// ---------------------------------------------------------------------------
// Reel videos: only play while on screen, to save battery on phones.
// ---------------------------------------------------------------------------
(function () {
  const videos = document.querySelectorAll('.reel-video');
  if (!videos.length || !('IntersectionObserver' in window)) return;

  const io = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      const v = entry.target;
      if (entry.isIntersecting) {
        v.play().catch(() => {});
      } else {
        v.pause();
      }
    });
  }, { threshold: 0.2 });

  videos.forEach((v) => io.observe(v));
})();

// Start the illustration's draw-on animation when it scrolls into view.
(function () {
  const illu = document.querySelector('.hero-illu');
  if (!illu || !('IntersectionObserver' in window)) return;
  const io = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        illu.classList.add('is-inview');
        io.disconnect();
      }
    });
  }, { threshold: 0.25 });
  io.observe(illu);
})();

/* Sip Rewards: claim form sends the guest's number to the cafe's WhatsApp */
(function () {
  const form = document.querySelector('.claim-form');
  if (!form) return;
  const input = form.querySelector('#claim-number');
  const note = form.querySelector('.claim-note');
  const number = form.dataset.whatsappNumber;

  input.addEventListener('input', function () {
    this.value = this.value.replace(/\D/g, '').slice(0, 10);
    note.textContent = '';
  });

  form.addEventListener('submit', function (event) {
    event.preventDefault();
    const digits = input.value.replace(/\D/g, '');
    if (digits.length !== 10) {
      note.textContent = 'Please enter the full 10 digit mobile number you order with.';
      input.focus();
      return;
    }
    const message = 'Hi The Sip Society, my mobile number is +91 ' + digits + '. I would like to check my Sip Tokens and claim a reward.';
    const url = 'https://wa.me/' + number + '?text=' + encodeURIComponent(message);
    window.open(url, '_blank', 'noopener');
  });
})();
