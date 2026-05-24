// ============================================================
// THEY LIVE — Content Script
// Programmatically injected on user gesture by background.js.
// Idempotent: re-injection is a no-op.
// ============================================================

(function () {
  if (window.__theyLiveContentLoaded) return;
  window.__theyLiveContentLoaded = true;

  const SUIT_COLORS = {
    CONTROL:    { hex: '#ff2222', glow: 'rgba(255,34,34,0.4)',   label: 'CONTROL' },
    EMOTION:    { hex: '#ff8800', glow: 'rgba(255,136,0,0.4)',   label: 'EMOTION' },
    ASPIRATION: { hex: '#ffcc00', glow: 'rgba(255,204,0,0.4)',   label: 'ASPIRATION' },
    EXTRACTION: { hex: '#aa44ff', glow: 'rgba(170,68,255,0.4)',  label: 'EXTRACTION' },
    META:       { hex: '#ffffff', glow: 'rgba(255,255,255,0.4)', label: 'SAVING THROW' },
    NONE:       { hex: '#666666', glow: 'rgba(102,102,102,0.2)', label: 'UNCLASSIFIED' }
  };

  let selectionActive = false;
  let selectionOverlay = null;
  let selectionBox = null;
  let startX = 0, startY = 0;
  let pendingRect = null;

  // ============================================================
  // MESSAGE LISTENER
  // ============================================================

  chrome.runtime.onMessage.addListener((message) => {
    if (message.action === 'start-selection') {
      if (selectionActive) cancelSelection();
      startSelectionMode();
    }

    if (message.action === 'show-loading') {
      if (pendingRect) showLoadingOverlay(pendingRect);
      else showLoadingOverlayCenter();
    }

    if (message.action === 'analyze-text-selection') {
      showLoadingOverlayCenter();
      chrome.runtime.sendMessage(
        { action: 'analyze-text', text: message.text },
        (response) => {
          removeAllOverlays();
          if (response?.success) showResultCenter(response.data);
          else showError(response?.error || 'Analysis failed');
        }
      );
    }
  });

  // ============================================================
  // REGION SELECTION MODE
  // ============================================================

  function startSelectionMode() {
    selectionActive = true;
    document.body.style.cursor = 'crosshair';

    selectionOverlay = document.createElement('div');
    selectionOverlay.id = 'tl-selection-overlay';
    selectionOverlay.innerHTML = `<div class="tl-selection-hint">DRAW A REGION TO ANALYZE — ESC TO CANCEL</div>`;
    document.body.appendChild(selectionOverlay);

    selectionBox = document.createElement('div');
    selectionBox.id = 'tl-selection-box';
    document.body.appendChild(selectionBox);

    document.addEventListener('mousedown', onMouseDown, true);
    document.addEventListener('mousemove', onMouseMove, true);
    document.addEventListener('mouseup', onMouseUp, true);
    document.addEventListener('keydown', onKeyDown, true);
  }

  function cancelSelection() {
    selectionActive = false;
    document.body.style.cursor = '';
    selectionOverlay?.remove();
    selectionBox?.remove();
    selectionOverlay = null;
    selectionBox = null;
    document.removeEventListener('mousedown', onMouseDown, true);
    document.removeEventListener('mousemove', onMouseMove, true);
    document.removeEventListener('mouseup', onMouseUp, true);
    document.removeEventListener('keydown', onKeyDown, true);
  }

  function onKeyDown(e) { if (e.key === 'Escape') cancelSelection(); }

  function onMouseDown(e) {
    e.preventDefault();
    e.stopPropagation();
    startX = e.clientX;
    startY = e.clientY;
    updateSelectionBox(startX, startY, 0, 0);
  }

  function onMouseMove(e) {
    if (e.buttons !== 1) return;
    e.preventDefault();
    const x = Math.min(e.clientX, startX);
    const y = Math.min(e.clientY, startY);
    const w = Math.abs(e.clientX - startX);
    const h = Math.abs(e.clientY - startY);
    updateSelectionBox(x, y, w, h);
  }

  function onMouseUp(e) {
    e.preventDefault();
    e.stopPropagation();

    const x = Math.min(e.clientX, startX);
    const y = Math.min(e.clientY, startY);
    const w = Math.abs(e.clientX - startX);
    const h = Math.abs(e.clientY - startY);

    if (w < 20 || h < 20) {
      cancelSelection();
      return;
    }

    const rect = { x, y, width: w, height: h };
    const dpr = window.devicePixelRatio || 1;
    const capturedRect = { ...rect };
    pendingRect = capturedRect;

    cancelSelection();

    chrome.runtime.sendMessage(
      { action: 'analyze-region', rect, devicePixelRatio: dpr },
      (response) => {
        removeAllOverlays();
        pendingRect = null;
        if (response?.success) {
          showResultOverlay(response.data, capturedRect);
        } else {
          const errMsg = response?.error || 'Analysis failed';
          if (errMsg === 'NO_API_KEY') {
            showError('No API key set. Click the extension icon → Settings to add your Anthropic API key.');
          } else {
            showError(errMsg, capturedRect);
          }
        }
      }
    );
  }

  function updateSelectionBox(x, y, w, h) {
    if (!selectionBox) return;
    selectionBox.style.left = x + 'px';
    selectionBox.style.top = y + 'px';
    selectionBox.style.width = w + 'px';
    selectionBox.style.height = h + 'px';
  }

  // ============================================================
  // LOADING OVERLAY
  // ============================================================

  function showLoadingOverlay(rect) {
    const el = document.createElement('div');
    el.className = 'tl-loading-wrapper';
    el.id = 'tl-loading';
    positionWrapper(el, rect);
    el.innerHTML = `
      <div class="tl-scanlines"></div>
      <div class="tl-loading-inner">
        <div class="tl-loading-text">ANALYZING</div>
        <div class="tl-loading-sub">PUTTING ON THE GLASSES</div>
      </div>
    `;
    document.body.appendChild(el);
  }

  function showLoadingOverlayCenter() {
    const el = document.createElement('div');
    el.className = 'tl-loading-wrapper tl-center-fixed';
    el.id = 'tl-loading';
    el.innerHTML = `
      <div class="tl-scanlines"></div>
      <div class="tl-loading-inner">
        <div class="tl-loading-text">ANALYZING</div>
      </div>
    `;
    document.body.appendChild(el);
  }

  // ============================================================
  // TWO-FACE FLIP CARD RESULT
  // ------------------------------------------------------------
  // FRONT = the billboard: subliminal large, suit small underneath.
  // BACK  = the verdict: SUIT · ARCHETYPE, plus mechanics/subtext.
  // No bridge line on the back — the front IS the reveal.
  // ============================================================

  function showResultOverlay(data, rect) {
    const suit = data.suit || 'NONE';
    const color = SUIT_COLORS[suit] || SUIT_COLORS.NONE;
    const word = (data.subliminal || data.primary || 'SIGNAL').toUpperCase();
    const archetype = (data.primary || 'UNCLASSIFIED').toUpperCase();

    const secondaryHtml = (data.secondary || []).map(s =>
      `<span class="tl-secondary-tag tl-reveal-item">${s}</span>`
    ).join('');

    const mechanicsHtml = (data.mechanics || []).map(m =>
      `<li class="tl-reveal-item">${m}</li>`
    ).join('');

    const confidenceDots = {
      high: '●●●', medium: '●●○', low: '●○○'
    }[data.confidence || 'medium'] || '●●○';

    const wrapper = document.createElement('div');
    wrapper.className = 'tl-card-wrapper';
    wrapper.id = 'tl-result';
    wrapper.style.setProperty('--suit-color', color.hex);
    wrapper.style.setProperty('--suit-glow', color.glow);
    positionWrapper(wrapper, rect);

    wrapper.innerHTML = `
      <div class="tl-card" id="tl-card-inner">

        <!-- FRONT: the billboard. Subliminal large, suit subtext underneath. -->
        <div class="tl-card-face tl-card-front">
          <div class="tl-scanlines"></div>
          <div class="tl-front-stack">
            <div class="tl-big-word" id="tl-big-word">${word}</div>
            <div class="tl-front-suit-sub">[ ${color.label} ]</div>
          </div>
          <div class="tl-front-hint">▼ TAP TO SEE WHY</div>
        </div>

        <!-- BACK: the verdict. SUIT · ARCHETYPE, then the analysis. -->
        <div class="tl-card-face tl-card-back">
          <div class="tl-scanlines"></div>
          <button class="tl-close" aria-label="Close">✕</button>

          <div class="tl-back-verdict tl-reveal-item">
            <span class="tl-back-suit-label">[ ${color.label} ]</span>
            <span class="tl-back-sep">·</span>
            <span class="tl-back-archetype">${archetype}</span>
          </div>

          ${secondaryHtml ? `<div class="tl-secondary-tags">${secondaryHtml}</div>` : ''}

          <div class="tl-subtext tl-reveal-item">${data.subtext || ''}</div>

          <div class="tl-mechanics-label tl-reveal-item">MECHANICS DETECTED:</div>
          <ul class="tl-mechanics">${mechanicsHtml}</ul>

          ${data.note ? `<div class="tl-note tl-reveal-item">${data.note}</div>` : ''}

          <div class="tl-confidence tl-reveal-item">
            <span class="tl-conf-label">CONFIDENCE</span>
            <span class="tl-conf-dots">${confidenceDots}</span>
          </div>
        </div>

      </div>
    `;

    document.body.appendChild(wrapper);

    requestAnimationFrame(() => {
      const wordEl = wrapper.querySelector('#tl-big-word');
      const frontEl = wrapper.querySelector('.tl-card-front');
      if (wordEl && frontEl) fitWordToContainer(wordEl, frontEl);
    });

    const card = wrapper.querySelector('#tl-card-inner');
    const frontFace = wrapper.querySelector('.tl-card-front');
    frontFace.addEventListener('click', () => {
      card.classList.add('flipped');
      setTimeout(() => revealLines(wrapper), 680);
    });

    wrapper.querySelector('.tl-close').addEventListener('click', (e) => {
      e.stopPropagation();
      wrapper.remove();
    });
  }

  function fitWordToContainer(wordEl, containerEl) {
    const PAD = 32;
    const maxW = containerEl.clientWidth - PAD;
    // Leave room for the suit subtext + tap hint
    const maxH = containerEl.clientHeight * 0.62;

    wordEl.style.whiteSpace = 'nowrap';
    let size = 120;
    wordEl.style.fontSize = size + 'px';

    while (size > 16 && wordEl.scrollWidth > maxW) {
      size -= 2;
      wordEl.style.fontSize = size + 'px';
    }
    while (size > 16 && wordEl.clientHeight > maxH) {
      size -= 2;
      wordEl.style.fontSize = size + 'px';
    }
  }

  function revealLines(wrapper) {
    const items = wrapper.querySelectorAll('.tl-reveal-item');
    items.forEach((el, i) => {
      setTimeout(() => el.classList.add('visible'), i * 110);
    });
  }

  function showResultCenter(data) {
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    showResultOverlay(data, {
      x: Math.max(0, (vw - 420) / 2),
      y: Math.max(0, (vh - 300) / 2),
      width: 420,
      height: 300
    });
  }

  // ============================================================
  // WRAPPER POSITIONING
  // ============================================================

  function positionWrapper(el, rect) {
    const MIN_W = 280;
    const MIN_H = 160;
    const MARGIN = 10;
    const vw = window.innerWidth;
    const vh = window.innerHeight;

    let left = rect.x;
    let top = rect.y;
    let width = Math.max(rect.width, MIN_W);
    let height = Math.max(rect.height, MIN_H);

    if (left + width > vw - MARGIN) left = vw - width - MARGIN;
    if (top + height > vh - MARGIN) top = vh - height - MARGIN;
    left = Math.max(MARGIN, left);
    top = Math.max(MARGIN, top);

    el.style.left = left + 'px';
    el.style.top = top + 'px';
    el.style.width = width + 'px';
    el.style.height = height + 'px';
  }

  // ============================================================
  // ERROR DISPLAY
  // ============================================================

  function showError(message, rect) {
    const el = document.createElement('div');
    el.className = 'tl-error-wrapper';
    el.id = 'tl-error';

    if (rect) positionWrapper(el, rect);
    else el.style.cssText = 'position:fixed;bottom:24px;right:24px;width:320px;';

    el.innerHTML = `
      <div class="tl-scanlines"></div>
      <button class="tl-close" aria-label="Close">✕</button>
      <div class="tl-error-label">TRANSMISSION FAILURE</div>
      <div class="tl-error-msg">${message}</div>
    `;
    document.body.appendChild(el);
    el.querySelector('.tl-close').addEventListener('click', () => el.remove());
    setTimeout(() => el.remove(), 8000);
  }

  // ============================================================
  // CLEANUP
  // ============================================================

  function removeAllOverlays() {
    document.getElementById('tl-loading')?.remove();
    document.getElementById('tl-result')?.remove();
    document.getElementById('tl-error')?.remove();
  }
})();
