Project: Hello Veterans Directory

Summary
- Static PWA for retired veterans: pick Army/Navy/Air Force, then Voice (name) or Text (name + pincode). Cards show Name, Service/ARM, Phone, Address. Files: `index.html`, `app.js`, `style.css`, `veterans.json`, `manifest.json`, `sw.js`.

Big picture / architecture
- Single-page static site (no build system). Deployable on GoDaddy HTTPS.
- Data: Excel directories converted via `scripts/excel_to_json.py` → `veterans.json`.
- Flow: select branch → Voice or Text mode → filter within branch → render cards in `#list`.
- Voice: Web Speech API, name-only within selected branch.
- Text: separate Name and Pincode fields; empty ignored; both filled = AND.

Key files and patterns (examples)
- `app.js`: branch selection, mode toggle, `runTextSearch()`, `filterBySpokenName()`, `renderList()`.
- `veterans.json` record shape:
  `{ "branch": "Army"|"Navy"|"Air Force", "name", "serviceArm", "address", "phones": [], "pincode" }`
- Excel columns (all three files): NAME, SERVICE/ARM, ADDRESS, PHONE NO., PINCODE
- Source Excel path: `Input/Veterans Directory/Veterans Directory/Hello_Veterans_Full_Directory_{Army|Navy|AirForce}.xlsx`
- Refresh data: `python scripts/excel_to_json.py`
- DOM: `.branch-btn`, `#modeVoice`/`#modeText`, `#micBtn`, `#nameInput`, `#pincodeInput`, `#list`, `#heard`

Developer workflows / run instructions
- No build tools required — open `index.html` in a browser, but note that some browsers block `fetch` for local `file://` resources. Recommended ways to run locally:
  - Node (recommended): `npx http-server . -p 8080` then open `http://localhost:8080`.
  - Python: `python -m http.server 8080` (works in PowerShell)
  - VS Code Live Server extension also works.
- Voice testing: the code uses `webkitSpeechRecognition` (Chrome/Edge Chromium). If you test in Firefox, the voice button will throw because `webkitSpeechRecognition` is not present — add a runtime check for `window.webkitSpeechRecognition` before constructing it.

Project-specific conventions and notes for AI editing
- Minimal, explicit DOM usage: functions assume global IDs and a single `veterans` array. If adding modular code, keep the original functions `renderList(arr)`, `filterList(q = null)`, and `startVoice()` exported or preserved to avoid breaking inline `onclick` attributes in `index.html`.
- Keep `filterList(q = null)` signature unchanged unless you update the `onkeyup` attribute on `#search` (currently `onkeyup="filterList()"`). If you add debounce logic, do it internally and call the same function name.
- Avoid adding runtime bundlers or transpilers without updating `index.html` and documenting run steps — this repo is intentionally simple and expects raw browser JS.
- When changing `veterans.json`, keep the `id` string stable (used as identifier) and preserve arrays `phones` and `emails` even if empty.

Integration / external dependencies
- No npm or package.json present. The only external runtime dependency is the browser's speech recognition implementation (prefixed). Do not assume a service backend or remote API.

Common edits and safe modification patterns
- To add graceful voice fallback, check `if (!('webkitSpeechRecognition' in window)) { /* show message or disable mic */ }` before calling.
- To add advanced searching (full-text, fuzzy), modify `filterList` but preserve existing DOM hooks and return the same array-to-DOM flow via `renderList(filtered)`.
- If you expand the dataset beyond `veterans.json`, update the fetch path and document the new source in this file.

Testing and debugging tips
- Use DevTools console to inspect `veterans` after load: `console.log(veterans)`.
- If `fetch('veterans.json')` fails, run a local server (see run instructions) — this is the most common issue when opening `index.html` directly.

When to ask the human
- If changes require introducing a build step, ask whether it's acceptable before adding `package.json` or modifying `index.html` to load bundles.
- If you add server-side search or remote data, confirm data schema and auth requirements.

If anything here is unclear or you want a shorter/longer version, tell me which sections to expand or remove.
