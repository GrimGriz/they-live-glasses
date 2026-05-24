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
      if (tab?.id) {
        chrome.tabs.sendMessage(tab.id, { action: 'start-selection' });
        window.close();
      }
    });
  }

  settingsBtn.addEventListener('click', () => {
    chrome.runtime.openOptionsPage();
    window.close();
  });
});
