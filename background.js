// ============================================================
// THEY LIVE — Background Service Worker (MV3 module)
// Handles: keyboard commands, tab capture, Claude vision API,
// programmatic content-script injection (activeTab only).
// ============================================================

import { ARCHETYPES, META, SUITS } from './taxonomy.js';

// ============================================================
// SYSTEM PROMPT — composed from taxonomy.js
// ============================================================

const SUIT_HEADERS = {
  CONTROL:    'CONTROL SUIT (Red — Authority & Conformity):',
  EMOTION:    'EMOTION SUIT (Orange — Reactive Hijack):',
  ASPIRATION: 'ASPIRATION SUIT (Gold — False Ladders):',
  EXTRACTION: 'EXTRACTION SUIT (Purple — Attention Drain):'
};

function buildSystemPrompt() {
  const suitOrder = ['CONTROL', 'EMOTION', 'ASPIRATION', 'EXTRACTION'];
  const lines = [];

  for (const suit of suitOrder) {
    lines.push('');
    lines.push(SUIT_HEADERS[suit]);
    const items = ARCHETYPES.filter(a => a.suit === suit);
    for (const a of items) {
      lines.push(`${a.id}. ${a.name} — ${a.title}. ${a.short}`);
    }
  }

  const metaLines = META.map(m =>
    `- ${m.name} — ${m.short} Tag with suit "${m.suit}".`
  ).join('\n');

  const suitEnum = Object.keys(SUITS).map(s => `"${s}"`).join(' | ');

  return `You are the classification engine for "They Live — Put On The Glasses," a media literacy browser extension. You are being shown a screenshot of web content selected by the user. Analyze what is visible and classify the rhetorical mechanics at work according to the 24-archetype taxonomy below.

THE 24 ARCHETYPES:
${lines.join('\n')}

ADDITIONAL CLASSIFICATIONS:
${metaLines}

INSTRUCTIONS:
Analyze the content visible in the screenshot. If the image contains text, read and analyze it. If it contains visual content (images, videos, thumbnails), analyze those too. Return a single JSON object.

{
  "primary": "ARCHETYPE_NAME",
  "suit": ${suitEnum},
  "secondary": ["ARCHETYPE_NAME"] or [],
  "subliminal": "ONE-WORD IMPERATIVE — the billboard command the content delivers (OBEY, CONSUME, DESPAIR, COMPARE, SCROLL, BELONG, BUY, etc.). Always a single imperative verb in ALL CAPS. Never a feeling-word like SAD or AFRAID — name the command, not the state.",
  "subtext": "1-2 sentences explaining what this SPECIFIC content is doing to the viewer, second-person, stark, ALL CAPS.",
  "mechanics": ["specific mechanic from this content", "specific mechanic", "specific mechanic"],
  "confidence": "high" | "medium" | "low",
  "note": "optional additional context"
}

Important:
- Classify the MECHANIC, not the politics. Content you agree with can still be RAGE.
- "subliminal" is the They Live billboard command — always a one-word imperative in caps. If the mechanic is FEAR, the command might be DESPAIR or PANIC; if ENVY, COMPARE; if CONFORM, AGREE; if RAGE, ATTACK. The form is grammatically uniform.
- UNCLASSIFIED SIGNAL is a valid and useful classification. Not everything is manipulation.
- The subtext explains WHY this specific content is a manipulation vector and HOW its mechanics work on the viewer. That's the inoculation. Be specific to what's in the image.
- Never moralize. Name the mechanic. The viewer decides what to do.
- If you cannot read the content clearly, classify what you CAN see and note low confidence.

Respond with ONLY valid JSON. No markdown, no backticks, no preamble.`;
}

const SYSTEM_PROMPT = buildSystemPrompt();

// ============================================================
// PROGRAMMATIC INJECTION — activeTab + scripting, no static
// content_scripts entry in the manifest. The injection only
// fires on a user gesture (command, contextMenu, action click).
// ============================================================

async function ensureContentScript(tabId) {
  // Inject CSS first so the overlay is styled before content.js renders anything.
  try {
    await chrome.scripting.insertCSS({
      target: { tabId },
      files: ['overlay.css']
    });
  } catch (e) {
    // Already inserted (idempotent) or restricted page — let executeScript surface the real error.
  }

  try {
    await chrome.scripting.executeScript({
      target: { tabId },
      files: ['content.js']
    });
  } catch (e) {
    throw new Error(`Cannot inject on this page: ${e.message}`);
  }
}

// ============================================================
// KEYBOARD COMMAND
// ============================================================

chrome.commands.onCommand.addListener(async (command) => {
  if (command !== 'activate-glasses') return;
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab?.id) return;

  try {
    await ensureContentScript(tab.id);
    await chrome.tabs.sendMessage(tab.id, { action: 'start-selection' });
  } catch (e) {
    console.warn('They Live: activation failed —', e.message);
  }
});

// ============================================================
// MESSAGE HANDLER — region screenshot path
// ============================================================

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.action === 'analyze-region') {
    handleAnalysis(message, sender.tab.id)
      .then(result => sendResponse({ success: true, data: result }))
      .catch(err => sendResponse({ success: false, error: err.message }));
    return true;
  }
  if (message.action === 'analyze-text') {
    handleTextAnalysis(message.text)
      .then(result => sendResponse({ success: true, data: result }))
      .catch(err => sendResponse({ success: false, error: err.message }));
    return true;
  }
});

async function handleAnalysis(message, tabId) {
  const { rect, devicePixelRatio } = message;
  const { apiKey, model } = await chrome.storage.local.get(['apiKey', 'model']);
  if (!apiKey) throw new Error('NO_API_KEY');

  // Capture BEFORE injecting the loading overlay so the screenshot is clean.
  const screenshotDataUrl = await chrome.tabs.captureVisibleTab(null, { format: 'png' });
  chrome.tabs.sendMessage(tabId, { action: 'show-loading' });

  const croppedBase64 = await cropScreenshot(screenshotDataUrl, rect, devicePixelRatio || 1);
  return await callClaudeVision(croppedBase64, apiKey, model || 'claude-haiku-4-5-20251001');
}

// ============================================================
// SCREENSHOT CROPPING — OffscreenCanvas
// ============================================================

async function cropScreenshot(dataUrl, rect, dpr) {
  const response = await fetch(dataUrl);
  const blob = await response.blob();
  const imageBitmap = await createImageBitmap(blob);

  const sx = Math.round(rect.x * dpr);
  const sy = Math.round(rect.y * dpr);
  const sw = Math.round(rect.width * dpr);
  const sh = Math.round(rect.height * dpr);

  const clampedSw = Math.min(sw, imageBitmap.width - sx);
  const clampedSh = Math.min(sh, imageBitmap.height - sy);
  if (clampedSw <= 0 || clampedSh <= 0) {
    throw new Error('Selected region is outside the visible area');
  }

  const canvas = new OffscreenCanvas(clampedSw, clampedSh);
  const ctx = canvas.getContext('2d');
  ctx.drawImage(imageBitmap, sx, sy, clampedSw, clampedSh, 0, 0, clampedSw, clampedSh);

  const croppedBlob = await canvas.convertToBlob({ type: 'image/png' });
  const buffer = await croppedBlob.arrayBuffer();
  const bytes = new Uint8Array(buffer);
  let binary = '';
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

// ============================================================
// CLAUDE VISION API
// ============================================================

async function callClaudeVision(imageBase64, apiKey, model) {
  const response = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': apiKey,
      'anthropic-version': '2023-06-01',
      'anthropic-dangerous-direct-browser-access': 'true'
    },
    body: JSON.stringify({
      model: model,
      max_tokens: 1024,
      system: SYSTEM_PROMPT,
      messages: [{
        role: 'user',
        content: [
          {
            type: 'image',
            source: { type: 'base64', media_type: 'image/png', data: imageBase64 }
          },
          {
            type: 'text',
            text: 'Analyze the content visible in this screenshot. Classify the rhetorical mechanics at work.'
          }
        ]
      }]
    })
  });

  if (!response.ok) {
    const errBody = await response.json().catch(() => ({}));
    if (response.status === 400 && errBody?.error?.type === 'invalid_request_error') {
      return safetyRefusalCard();
    }
    throw new Error(`API error ${response.status}: ${errBody?.error?.message || 'Unknown error'}`);
  }

  return parseClassificationResponse(await response.json());
}

// ============================================================
// CONTEXT MENU — right-click on selection → text analysis
// ============================================================

chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.create({
    id: 'put-on-glasses',
    title: 'Put On The Glasses',
    contexts: ['selection']
  });
});

chrome.contextMenus.onClicked.addListener(async (info, tab) => {
  if (info.menuItemId !== 'put-on-glasses' || !tab?.id) return;
  try {
    await ensureContentScript(tab.id);
    await chrome.tabs.sendMessage(tab.id, {
      action: 'analyze-text-selection',
      text: info.selectionText
    });
  } catch (e) {
    console.warn('They Live: context-menu activation failed —', e.message);
  }
});

async function handleTextAnalysis(text) {
  const { apiKey, model } = await chrome.storage.local.get(['apiKey', 'model']);
  if (!apiKey) throw new Error('NO_API_KEY');

  const response = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': apiKey,
      'anthropic-version': '2023-06-01',
      'anthropic-dangerous-direct-browser-access': 'true'
    },
    body: JSON.stringify({
      model: model || 'claude-haiku-4-5-20251001',
      max_tokens: 1024,
      system: SYSTEM_PROMPT,
      messages: [{
        role: 'user',
        content: `Analyze the following content:\n\n---\n${text.slice(0, 4000)}\n---`
      }]
    })
  });

  if (!response.ok) {
    const errBody = await response.json().catch(() => ({}));
    if (response.status === 400 && errBody?.error?.type === 'invalid_request_error') {
      return safetyRefusalCard();
    }
    throw new Error(`API error ${response.status}: ${errBody?.error?.message || 'Unknown error'}`);
  }

  return parseClassificationResponse(await response.json());
}

// ============================================================
// SHARED HELPERS
// ============================================================

function parseClassificationResponse(data) {
  const rawText = data.content?.[0]?.text;
  if (!rawText) throw new Error('Empty response from API');
  try {
    return JSON.parse(rawText);
  } catch {
    const jsonMatch = rawText.match(/\{[\s\S]*\}/);
    if (jsonMatch) return JSON.parse(jsonMatch[0]);
    throw new Error('Could not parse classification response');
  }
}

function safetyRefusalCard() {
  return {
    primary: 'UNCLASSIFIED SIGNAL',
    suit: 'NONE',
    secondary: [],
    subliminal: 'FLAGGED',
    subtext: 'THIS CONTENT TRIGGERED SAFETY FILTERS DURING ANALYSIS. THAT IS ITSELF INFORMATION. CONTENT THAT CAUSES AI SAFETY SYSTEMS TO REFUSE IS WORTH EXAMINING CAREFULLY WITH YOUR OWN JUDGMENT.',
    mechanics: ['Safety classifier activation', 'High manipulation-signal density', 'Review with human judgment'],
    confidence: 'low',
    note: 'API safety filter triggered. The glasses see something worth looking at.'
  };
}
