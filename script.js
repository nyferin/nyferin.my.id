(() => {
  const PROFILE_URL = 'https://nyferin.my.id';
  const qrDialog = document.getElementById('qr-dialog');
  const pgpDialog = document.getElementById('pgp-dialog');
  const shareBtn = document.getElementById('share-btn');
  const copyUrlBtn = document.getElementById('copy-url-btn');
  const copyPgpBtn = document.getElementById('copy-pgp-btn');
  const pgpKeyBlock = document.getElementById('pgp-key-block');
  const copyButtons = document.querySelectorAll('[data-copy]');
  const toastEl = document.getElementById('toast');

  let toastTimer = null;

  function showToast(message) {
    if (!toastEl) return;
    toastEl.textContent = message;
    toastEl.hidden = false;
    if (toastTimer !== null) {
      window.clearTimeout(toastTimer);
    }
    toastTimer = window.setTimeout(() => {
      toastEl.hidden = true;
      toastTimer = null;
    }, 2400);
  }

  async function copyText(text, successMessage, fallbackMessage) {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
      } else {
        const tempInput = document.createElement('textarea');
        tempInput.value = text;
        tempInput.setAttribute('readonly', '');
        tempInput.style.position = 'fixed';
        tempInput.style.opacity = '0';
        document.body.appendChild(tempInput);
        tempInput.select();
        document.execCommand('copy');
        document.body.removeChild(tempInput);
      }
      showToast(successMessage);
    } catch {
      showToast(fallbackMessage || text);
    }
  }

  function copyProfileUrl() {
    return copyText(PROFILE_URL, 'Link copied', PROFILE_URL);
  }

  function wireDialog(dialog, openSelector, closeIds) {
    if (!dialog) return;

    document.querySelectorAll(openSelector).forEach((btn) => {
      btn.addEventListener('click', () => {
        if (!dialog.open) {
          dialog.showModal();
        }
      });
    });

    closeIds.forEach((id) => {
      const closeBtn = document.getElementById(id);
      if (closeBtn) {
        closeBtn.addEventListener('click', () => dialog.close());
      }
    });

    dialog.addEventListener('click', (event) => {
      if (event.target === dialog) {
        dialog.close();
      }
    });
  }

  wireDialog(qrDialog, '[data-open-qr]', ['close-qr-btn', 'close-qr-icon-btn']);
  wireDialog(pgpDialog, '[data-open-pgp]', ['close-pgp-btn', 'close-pgp-icon-btn']);

  copyButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const value = btn.dataset.copy;
      if (!value) return;
      copyText(value, btn.dataset.copyToast || 'Copied');
    });
  });

  if (copyPgpBtn && pgpKeyBlock) {
    copyPgpBtn.addEventListener('click', () => {
      const keyText = `${pgpKeyBlock.textContent.trim()}\n`;
      copyText(keyText, 'PGP key copied', 'Could not copy the PGP key. Select the text and copy it.');
    });
  }

  if (shareBtn) {
    shareBtn.addEventListener('click', async () => {
      if (navigator.share) {
        try {
          await navigator.share({
            title: 'Nyferin',
            text: 'Nyferin — Self-proclaimed Engineer',
            url: PROFILE_URL,
          });
          return;
        } catch (err) {
          if (err && err.name === 'AbortError') {
            return;
          }
        }
      }
      await copyProfileUrl();
    });
  }

  if (copyUrlBtn) {
    copyUrlBtn.addEventListener('click', copyProfileUrl);
  }

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const obviateEmblem = document.querySelector('.obviate-emblem');
  if (reducedMotion && obviateEmblem && typeof obviateEmblem.pauseAnimations === 'function') {
    obviateEmblem.pauseAnimations();
  }

  // Browsers without CSS scroll timelines (Firefox) get the hare scroll progress from script
  const hare = document.querySelector('.hare');
  if (hare && !CSS.supports('animation-timeline: scroll()')) {
    const mobile = window.matchMedia('(max-width: 1099.98px)');
    let queued = false;

    const update = () => {
      queued = false;
      const strip = parseFloat(getComputedStyle(hare).getPropertyValue('--hare-strip')) || 0;
      // Mobile: progress over the banner collapse. Desktop: progress over the full page scroll.
      const range = mobile.matches
        ? hare.offsetHeight - strip
        : document.documentElement.scrollHeight - window.innerHeight;
      const p = range > 0 ? Math.min(1, Math.max(0, window.scrollY / range)) : 0;
      hare.style.setProperty('--hare-p', String(p));
      // Same 2000px range as the hare-scroll animation in styles.css
      hare.style.setProperty('--hare-s', String(Math.min(1, Math.max(0, window.scrollY / 2000))));
    };

    const requestUpdate = () => {
      if (!queued) {
        queued = true;
        window.requestAnimationFrame(update);
      }
    };

    window.addEventListener('scroll', requestUpdate, { passive: true });
    window.addEventListener('resize', requestUpdate);
    update();
  }
})();
