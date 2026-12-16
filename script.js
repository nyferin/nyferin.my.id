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
    return copyText(PROFILE_URL, 'LINK COPIED TO CLIPBOARD', PROFILE_URL);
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
      copyText(value, btn.dataset.copyToast || 'COPIED TO CLIPBOARD');
    });
  });

  if (copyPgpBtn && pgpKeyBlock) {
    copyPgpBtn.addEventListener('click', () => {
      const keyText = `${pgpKeyBlock.textContent.trim()}\n`;
      copyText(keyText, 'PGP KEY COPIED TO CLIPBOARD', 'UNABLE TO COPY PGP KEY');
    });
  }

  if (shareBtn) {
    shareBtn.addEventListener('click', async () => {
      if (navigator.share) {
        try {
          await navigator.share({
            title: 'Nyferin',
            text: 'Nyferin — Self-proclaim Engineer',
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

  // 4x4 Bayer Ordered-Dither Atmospheric Sky (inspired by obviate.my.id)
  const canvas = document.getElementById('dither-bg');
  if (canvas) {
    const ctx = canvas.getContext('2d', { alpha: false });
    if (ctx) {
      const BAYER_4X4 = [
        0, 8, 2, 10,
        12, 4, 14, 6,
        3, 11, 1, 9,
        15, 7, 13, 5,
      ];

      // Restrained obsidian + warm taupe palette
      const PALETTE = [
        [10, 11, 12],
        [26, 23, 20],
        [51, 43, 36],
        [74, 61, 51],
      ];

      let width = 0;
      let height = 0;
      let imageData = null;
      let data = null;
      let time = 0;
      let rafId = null;
      let lastFrame = 0;

      function resizeCanvas() {
        const scale = 4;
        width = Math.max(64, Math.min(480, Math.ceil(window.innerWidth / scale)));
        height = Math.max(64, Math.min(360, Math.ceil(window.innerHeight / scale)));
        canvas.width = width;
        canvas.height = height;
        imageData = ctx.createImageData(width, height);
        data = imageData.data;
        renderFrame(time);
      }

      function renderFrame(t) {
        if (!imageData || !data) return;
        const maxLevel = PALETTE.length - 1;
        let ptr = 0;

        for (let y = 0; y < height; y++) {
          const ny = y * 0.032;
          const by = (y & 3) << 2;
          for (let x = 0; x < width; x++) {
            const nx = x * 0.028;

            // Multi-octave trigonometric cloud field
            const v1 = Math.sin(nx * 1.1 + t * 0.22 + Math.cos(ny * 0.9 - t * 0.14));
            const v2 = Math.cos(ny * 1.4 - t * 0.18 + Math.sin(nx * 0.7 + ny * 0.5));
            const v3 = Math.sin((nx + ny) * 0.75 + t * 0.11);
            const field = (v1 * 0.45 + v2 * 0.35 + v3 * 0.2 + 1) * 0.5;

            // Bias toward dark obsidian with subtle taupe cloud bands
            const clamped = Math.max(0, Math.min(1, (field - 0.22) * 1.15));
            const threshold = (BAYER_4X4[by + (x & 3)] + 0.5) / 16;
            const scaled = clamped * maxLevel;
            const baseIdx = Math.floor(scaled);
            const frac = scaled - baseIdx;
            const level = Math.min(maxLevel, baseIdx + (frac > threshold ? 1 : 0));

            const rgb = PALETTE[level];
            data[ptr] = rgb[0];
            data[ptr + 1] = rgb[1];
            data[ptr + 2] = rgb[2];
            data[ptr + 3] = 255;
            ptr += 4;
          }
        }

        ctx.putImageData(imageData, 0, 0);
      }

      function tick(now) {
        if (!document.hidden && now - lastFrame >= 75) {
          lastFrame = now;
          time += 0.06;
          renderFrame(time);
        }
        rafId = window.requestAnimationFrame(tick);
      }

      resizeCanvas();
      window.addEventListener('resize', resizeCanvas);

      if (!reducedMotion) {
        rafId = window.requestAnimationFrame(tick);
        document.addEventListener('visibilitychange', () => {
          if (!document.hidden && rafId === null) {
            lastFrame = performance.now();
            rafId = window.requestAnimationFrame(tick);
          } else if (document.hidden && rafId !== null) {
            window.cancelAnimationFrame(rafId);
            rafId = null;
          }
        });
      }
    }
  }
})();
