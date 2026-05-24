// ============================================================
// THEY LIVE — Options Page Script
// ============================================================

let selectedModel = 'claude-haiku-4-5-20251001';

document.addEventListener('DOMContentLoaded', async () => {
  // Load saved settings
  const { apiKey, model } = await chrome.storage.local.get(['apiKey', 'model']);

  if (apiKey) {
    document.getElementById('api-key').value = apiKey;
  }

  if (model) {
    selectedModel = model;
    updateModelSelection(model);
  }

  // Model toggle
  document.querySelectorAll('.model-opt').forEach(btn => {
    btn.addEventListener('click', () => {
      selectedModel = btn.dataset.model;
      updateModelSelection(selectedModel);
    });
  });

  // Save
  document.getElementById('save-btn').addEventListener('click', saveSettings);

  // Allow Enter key in API key field to save
  document.getElementById('api-key').addEventListener('keydown', (e) => {
    if (e.key === 'Enter') saveSettings();
  });
});

function updateModelSelection(model) {
  document.querySelectorAll('.model-opt').forEach(btn => {
    btn.classList.toggle('selected', btn.dataset.model === model);
  });
}

async function saveSettings() {
  const apiKeyInput = document.getElementById('api-key').value.trim();
  const statusMsg = document.getElementById('status-msg');

  statusMsg.className = 'status-msg';
  statusMsg.style.display = 'none';

  if (!apiKeyInput) {
    statusMsg.textContent = 'API KEY REQUIRED';
    statusMsg.className = 'status-msg error';
    return;
  }

  if (!apiKeyInput.startsWith('sk-ant-')) {
    statusMsg.textContent = 'KEY SHOULD START WITH sk-ant-';
    statusMsg.className = 'status-msg error';
    return;
  }

  await chrome.storage.local.set({
    apiKey: apiKeyInput,
    model: selectedModel
  });

  statusMsg.textContent = 'SETTINGS SAVED';
  statusMsg.className = 'status-msg success';

  setTimeout(() => {
    statusMsg.style.display = 'none';
  }, 3000);
}
