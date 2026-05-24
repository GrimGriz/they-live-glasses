// ============================================================
// THEY LIVE — Popup Script
// ============================================================

document.addEventListener('DOMContentLoaded', async () => {
  const activateBtn = document.getElementById('activate-btn');
  const settingsBtn = document.getElementById('settings-btn');
  const statusDot = document.getElementById('status-dot');
  const statusText = document.getElementById('status-text');

  // Check if API key is set
  const { apiKey } = await chrome.storage.local.get(['apiKey']);
  if (!apiKey) {
    statusDot.classList.add('no-key');
    statusText.textContent = 'NO API KEY';
    activateBtn.classList.add('disabled');
    activateBtn.textContent = '⚙ ADD API KEY FIRST';
    activateBtn.addEventListener('click', () => {
      chrome.runtime.openOptionsPage();
      window.close();
    });
  } else {
    statusText.textContent = 'READY';
    activateBtn.addEventListener('click', async () => {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      if (!tab?.id) { window.close(); return; }

      // v0.2.1: the popup must inject the content script before sending the message.
      // In v0.1.0 there was a static <all_urls> content script, so a bare sendMessage worked.
      // v0.2.0 dropped that for activeTab + scripting; the popup forgot to follow suit.
      // sendMessage to an un-injected tab silently failed → button-flash-then-nothing.
      try {
        await chrome.scripting.insertCSS({ target: { tabId: tab.id }, files: ['overlay.css'] });
        await chrome.scripting.executeScript({ target: { tabId: tab.id }, files: ['content.js'] });
        await chrome.tabs.sendMessage(tab.id, { action: 'start-selection' });
        window.close();
      } catch (e) {
        // Restricted page (chrome://, web store, PDF viewer, etc.) — surface, don't silent-fail.
        statusDot.classList.add('no-key');
        statusText.textContent = "CAN'T RUN HERE";
        activateBtn.textContent = '⚠ TRY ON A NORMAL WEBPAGE';
        activateBtn.classList.add('disabled');
      }
    });
  }

  settingsBtn.addEventListener('click', () => {
    chrome.runtime.openOptionsPage();
    window.close();
  });
});
