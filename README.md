# They Live — Put On The Glasses

> *"I have come here to chew bubble gum and look at media manipulation. And I'm all out of bubble gum."*

A browser extension that classifies the rhetorical mechanics in any region of any webpage. You draw a box around something — a tweet, an ad, a thumbnail, a headline. The glasses go on. A model reads the image and tells you which of the 24 archetypes is at work, what the billboard is really saying, and how the mechanic operates on a viewer.

This is a **media-literacy saving throw**, not a content filter. Nothing is blocked. Nothing is hidden. You choose to look; the model names what it sees; you decide what to do.

**BYOK** — you bring your own Anthropic API key. No developer-controlled server, no telemetry, no analytics. The only network call the extension ever makes goes to `api.anthropic.com` with your key.

---

## The card

Every classification produces a card with two faces.

**Front — the billboard.** A single one-word imperative in caps, the way the They-Live billboards read: `OBEY`, `CONSUME`, `DESPAIR`, `COMPARE`, `SCROLL`, `BELONG`, `BUY`. Underneath, the suit it belongs to: `[ EMOTION ]`, `[ CONTROL ]`, `[ ASPIRATION ]`, `[ EXTRACTION ]`, `[ SAVING THROW ]`, `[ UNCLASSIFIED ]`. The front *is* the reveal — the hidden word the content was telling you, named.

**Back — the verdict.** Flip the card. `[ EMOTION ] · DOOM`. The same content, named at the level of the archetype it deploys, with the specific mechanics the model spotted, a one-or-two-sentence subtext, and a confidence dot rail.

---

## The 24 archetypes, 4 suits

Each card describes a *mechanic* — how the content operates on a reader — not what it's "about." The same post can deploy several archetypes at once. Suits are color-coded.

- **CONTROL** (red) — `OBEY` · `TRIBE` · `VIRTUE` · `AUTHORITY` · `CONFORM` · `SILENCE`
- **EMOTION** (orange) — `RAGE` · `FEAR` · `ENVY` · `WEEP` · `DOOM` · `DISGUST`
- **ASPIRATION** (gold) — `GRIND` · `FLEX` · `FOMO` · `HOPIUM` · `OPTIMIZE` · `GLOW`
- **EXTRACTION** (purple) — `CONSUME` · `SLEEP` · `NUMB` · `COPE` · `PARASOCIAL` · `NOSTALGIA`

Plus two meta-classifications outside the deck:

- `SAVING THROW` — meta-commentary that names manipulation while operating inside the medium. The frame around the deck.
- `UNCLASSIFIED SIGNAL` — no identifiable manipulation mechanic. Useful: not everything is manipulation.

The full taxonomy lives in [`taxonomy.js`](./taxonomy.js) — single source of truth, fed into the system prompt at runtime.

---

## Install

The extension is distributed via direct sideload, not a web store. That is deliberate: the install friction filters for the audience the tool is actually for. If you have an Anthropic API key and you're willing to load an unpacked extension, you are the audience.

### Chrome / Brave / Edge / any Chromium

1. Download or clone this repo.
2. Open `chrome://extensions` (or `brave://extensions`, `edge://extensions`).
3. Toggle **Developer mode** on (top right).
4. Click **Load unpacked**.
5. Select this folder.
6. Click the extension icon in the toolbar → **Settings** → paste your Anthropic API key. Get one at [console.anthropic.com](https://console.anthropic.com) (API access is separate from a claude.ai subscription).

### Firefox (122+)

1. Download or clone this repo.
2. Open `about:debugging#/runtime/this-firefox`.
3. Click **Load Temporary Add-on…**.
4. Select `manifest.json` inside this folder.
5. Open the extension's options page → paste your Anthropic API key.

Temporary add-ons unload when Firefox restarts. For a permanent install on Firefox, the extension would need to be signed via AMO; that's not done yet.

### Use it

- Click the extension icon in the toolbar → **▶ ACTIVATE GLASSES**, or press **Ctrl+Shift+L** (`Command+Shift+L` on macOS).
- Draw a box around any region of the page.
- Wait for the card.
- Or: select text → right-click → **Put On The Glasses** for a text-only analysis.

---

## Permissions, Privacy & Data Flow

This section exists because the extension's capability surface — runs on any page, captures screen regions, makes network calls — is the same shape spyware has. The extension is **not** spyware; this section is how the repo proves that instead of asserting it. Every claim below is verifiable in source.

### Data flow, start to finish

- Nothing happens until you explicitly invoke the extension — a keyboard command, a context-menu click, or the toolbar icon. There is no automatic, background, scheduled, or continuous capture. (Verifiable in `background.js`: capture is reachable only from `chrome.commands.onCommand`, the `chrome.contextMenus.onClicked` handler, and a message dispatched after the user explicitly drew a region.)
- On invocation, the extension captures the visible tab and crops to the region you drew. The crop is held in memory for the duration of one API call.
- The crop is sent to exactly one destination: `https://api.anthropic.com/v1/messages`, authenticated with your own Anthropic API key.
- Your API key is entered by you, stored in `chrome.storage.local`, and sent only as the `x-api-key` header to Anthropic. It is never transmitted anywhere else. It is never sent to any developer-controlled server, because there is none.
- No analytics, no telemetry, no developer-controlled server. Nothing is logged off-device.
- v0.2.0 stores no classification history. If a future version adds local history, it will stay in `chrome.storage.local` and will never be transmitted.
- API-level safety refusals are surfaced honestly. The extension does not attempt to bypass or suppress them — when the model declines, you see a card that says so.

### Permissions, explained

The manifest requests the minimum needed:

| Permission | Why |
| --- | --- |
| `activeTab` | Lets the extension touch the current tab *only when you invoke it* via the toolbar, the keyboard shortcut, or the context menu. Expires automatically when the tab changes or closes. |
| `scripting` | Lets the extension inject the content script and overlay CSS into the page you invoked it on. The script is not statically present on every page. |
| `storage` | Stores your API key and model preference locally in `chrome.storage.local`. |
| `contextMenus` | Adds the right-click "Put On The Glasses" item to selected text. |
| `host_permissions: https://api.anthropic.com/*` | The single remote endpoint the extension talks to. Explicit, not a wildcard. |

There is no `<all_urls>` host permission and no static content script on every page. The extension cannot read or modify pages you have not invoked it on.

---

## Architecture (one paragraph)

MV3 service worker (`background.js`, ES module) owns the system prompt, the Anthropic API call, the OffscreenCanvas-based screenshot crop, and the safety-refusal fallback card. On user gesture, it programmatically injects `content.js` and `overlay.css` into the active tab via `chrome.scripting`. The content script handles region-selection UI, the loading overlay, the two-face flip card, and error display. The taxonomy is a single data module (`taxonomy.js`) imported by the service worker; the system prompt is composed from it at boot. Suit colors are duplicated locally in `content.js` to avoid the complications of importing into a programmatically-injected script.

---

## Not yet — known limits and what's deliberately out

- **No deployer context.** The extension classifies content in isolation; it has no memory of who is posting. A FEAR card from a prediction market and a FEAR card from a random user look identical to the glasses.
- **No cross-specimen pattern detection.** "You've flagged 8 FEAR cards from this account this month" is not a thing the extension says.
- **No thread-as-play-sequence mode.** Single frames only.
- **No audio/motion analysis for video posts.** The frame is what gets read. Video manipulation mechanics — pacing, hook timing, scroll-optimization — are out of scope by architecture.
- **No user-editable taxonomy yet.** The 24 cards are fixed in `taxonomy.js`. Edit and reload to customize.
- **No local classification history.** Every card evaporates on dismiss. A specimens-archive option is a candidate for a future release.

---

## License

MIT — see [LICENSE](./LICENSE). Fork it, ship it, modify it, run it on yourself.

---

## What this is, one more time

A saving throw, not a panopticon. The glasses go on when you choose; the glasses come off when you choose. The tool names mechanics. You decide what to do with them.
