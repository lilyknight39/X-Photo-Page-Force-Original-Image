// ==UserScript==
// @name         X Photo Page Force Original Image (name=orig)
// @namespace    https://example.com/
// @version      0.4
// @description  Force pbs.twimg.com media URLs to use name=orig on X/Twitter single-photo pages only; auto-redirect pbs media direct links
// @match        https://x.com/*/status/*/photo/*
// @match        https://twitter.com/*/status/*/photo/*
// @match        https://pbs.twimg.com/media/*
// @run-at       document-start
// @grant        none
// ==/UserScript==

(function () {
  'use strict';

  // ---------------------------------------------------------------------------
  // Constants
  // ---------------------------------------------------------------------------
  const PBS_HOST = 'pbs.twimg.com';
  const MEDIA_PREFIX = '/media/';

  // ---------------------------------------------------------------------------
  // Utilities
  // ---------------------------------------------------------------------------

  /**
   * Check whether a URL points to a pbs.twimg.com media resource.
   * @param {URL} u
   * @returns {boolean}
   */
  function isPbsMediaUrl(u) {
    return u &&
      u.hostname === PBS_HOST &&
      u.pathname.startsWith(MEDIA_PREFIX);
  }

  /**
   * Normalize a pbs media URL to its original quality variant (name=orig).
   * The existing format parameter is preserved if present.
   *
   * @param {string} urlString
   * @returns {string|null} Normalized URL or null if not applicable
   */
  function toOrig(urlString) {
    try {
      const u = new URL(urlString, location.href);
      if (!isPbsMediaUrl(u)) return null;
      u.searchParams.set('name', 'orig');
      return u.toString();
    } catch {
      return null;
    }
  }

  // ---------------------------------------------------------------------------
  // 1. Auto-redirect when visiting pbs.twimg.com/media/* directly
  // ---------------------------------------------------------------------------
  (function redirectIfOnPbsMediaPage() {
    try {
      const u = new URL(location.href);
      if (!isPbsMediaUrl(u)) return;

      const name = (u.searchParams.get('name') || '').toLowerCase();
      if (name === 'orig') return;

      u.searchParams.set('name', 'orig');
      // Use replace() to avoid polluting browser history
      location.replace(u.toString());
    } catch {
      /* no-op */
    }
  })();

  // ---------------------------------------------------------------------------
  // 2. Guard: run DOM rewriting logic only on single-photo pages
  //    /status/<id>/photo/<index>
  // ---------------------------------------------------------------------------
  const isPhotoPage = /\/status\/\d+\/photo\/\d+/.test(location.pathname);
  if (!isPhotoPage) return;

  // ---------------------------------------------------------------------------
  // 3. DOM rewriting helpers (scoped, lightweight)
  // ---------------------------------------------------------------------------

  /**
   * Rewrite anchor hrefs pointing to pbs media URLs.
   * @param {ParentNode} root
   */
  function rewriteAnchors(root) {
    const links = root.querySelectorAll?.(
      `a[href*="${PBS_HOST}/media/"]`
    ) || [];

    for (const a of links) {
      const href = a.getAttribute('href');
      const newUrl = href ? toOrig(href) : null;
      if (newUrl && newUrl !== href) {
        a.setAttribute('href', newUrl);
      }
    }
  }

  /**
   * Rewrite image src and srcset attributes pointing to pbs media URLs.
   * @param {ParentNode} root
   */
  function rewriteImages(root) {
    const imgs = root.querySelectorAll?.(
      `img[src*="${PBS_HOST}/media/"], img[srcset*="${PBS_HOST}/media/"]`
    ) || [];

    for (const img of imgs) {
      // src
      const src = img.getAttribute('src');
      const newSrc = src ? toOrig(src) : null;
      if (newSrc && newSrc !== src) {
        img.setAttribute('src', newSrc);
      }

      // srcset (may contain multiple candidates)
      const srcset = img.getAttribute('srcset');
      if (!srcset) continue;

      const parts = srcset.split(',').map(s => s.trim()).filter(Boolean);
      let changed = false;

      const newParts = parts.map(part => {
        const segs = part.split(/\s+/);
        const url = segs[0];
        const newUrl = toOrig(url);
        if (newUrl && newUrl !== url) {
          changed = true;
          segs[0] = newUrl;
        }
        return segs.join(' ');
      });

      if (changed) {
        img.setAttribute('srcset', newParts.join(', '));
      }
    }
  }

  /**
   * Rewrite all relevant nodes under a given root.
   * @param {ParentNode} root
   */
  function rewriteAll(root) {
    rewriteImages(root);
    rewriteAnchors(root);
  }

  // ---------------------------------------------------------------------------
  // 4. Click interception fallback (open original image in new tab)
  // ---------------------------------------------------------------------------
  document.addEventListener('click', (ev) => {
    const a = ev.target?.closest?.('a[href]');
    if (!a) return;

    const href = a.getAttribute('href');
    if (!href || !href.includes(`${PBS_HOST}/media/`)) return;

    const newUrl = toOrig(href);
    if (!newUrl) return;

    ev.preventDefault();
    ev.stopPropagation();
    window.open(newUrl, '_blank', 'noopener,noreferrer');
  }, true);

  // ---------------------------------------------------------------------------
  // 5. Execution strategy (performance-aware)
  // ---------------------------------------------------------------------------

  // Initial rewrite for already-rendered content
  rewriteAll(document);

  // Observe incremental DOM changes only on the photo page
  const observer = new MutationObserver((mutations) => {
    for (const m of mutations) {
      for (const node of m.addedNodes) {
        if (node instanceof HTMLElement) {
          rewriteAll(node);
        }
      }
    }
  });

  observer.observe(document.documentElement, {
    childList: true,
    subtree: true
  });

  // One extra pass after DOMContentLoaded for late injections
  document.addEventListener(
    'DOMContentLoaded',
    () => rewriteAll(document),
    { once: true }
  );

})();