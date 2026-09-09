let veterans = [];
let dataLoaded = false;
let selectedBranch = null;
let searchMode = "voice";

const listEl = document.getElementById("list");
const resultsMeta = document.getElementById("resultsMeta");
const searchPanel = document.getElementById("searchPanel");
const branchHint = document.getElementById("branchHint");
const heardEl = document.getElementById("heard");
const micBtn = document.getElementById("micBtn");
const nameInput = document.getElementById("nameInput");
const pincodeInput = document.getElementById("pincodeInput");
const voicePanel = document.getElementById("voicePanel");
const textPanel = document.getElementById("textPanel");

function loadVeteransData() {
  if (dataLoaded) return Promise.resolve();
  return fetch("veterans.json")
    .then((r) => r.json())
    .then((data) => {
      veterans = data.veterans || [];
      dataLoaded = true;
      renderEmpty("Select Army, Navy, or Air Force to begin.");
    })
    .catch((err) => {
      console.error("Error loading veterans data:", err);
      renderEmpty("Error loading data. Please refresh the page.");
    });
}

window.addEventListener("afvoa:login", () => {
  loadVeteransData();
});

if (!document.getElementById("appScreen").hidden) {
  loadVeteransData();
}

document.querySelectorAll(".branch-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    selectedBranch = btn.dataset.branch;
    document.querySelectorAll(".branch-btn").forEach((b) => {
      const on = b === btn;
      b.classList.toggle("is-active", on);
      b.setAttribute("aria-pressed", on ? "true" : "false");
    });
    searchPanel.classList.remove("is-disabled");
    branchHint.textContent = `Searching in ${selectedBranch}`;
    clearInputs();
    showBranchPreview();
  });
});

document.querySelectorAll(".mode-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    searchMode = btn.dataset.mode;
    document.querySelectorAll(".mode-btn").forEach((b) => {
      const on = b === btn;
      b.classList.toggle("is-active", on);
      b.setAttribute("aria-selected", on ? "true" : "false");
    });
    const isVoice = searchMode === "voice";
    voicePanel.hidden = !isVoice;
    textPanel.hidden = isVoice;
    voicePanel.dataset.active = isVoice ? "true" : "false";
    textPanel.dataset.active = isVoice ? "false" : "true";
    heardEl.textContent = "";
    if (selectedBranch) showBranchPreview();
  });
});

micBtn.addEventListener("click", startVoice);
document.getElementById("textSearchBtn").addEventListener("click", runTextSearch);

nameInput.addEventListener("keydown", (e) => {
  if (e.key === "Enter") runTextSearch();
});
pincodeInput.addEventListener("keydown", (e) => {
  if (e.key === "Enter") runTextSearch();
});

function clearInputs() {
  nameInput.value = "";
  pincodeInput.value = "";
  heardEl.textContent = "";
}

function normalizeString(str) {
  return (str || "").toLowerCase().replace(/\s+/g, "");
}

function extractActualName(nameField) {
  if (!nameField) return "";

  const rankPrefixes = [
    "lt col", "lt.col", "lt. col", "lt (mrs.)", "lt (mrs)", "lt mrs",
    "wg cdr", "wg.cdr", "air cmde", "air cmde.", "flt lt", "flt. lt",
    "surg cdr", "surg. cdr", "squadron leader", "squadronleader",
    "lt.", "lt ", "col.", "col ", "capt.", "capt ", "maj.", "maj ",
    "brig.", "brig ", "gen.", "gen ", "cmde.", "cmde ", "cdr.", "cdr ",
    "captain", "commander", "admiral", "air marshal"
  ];

  let name = nameField.trim();
  const nameLower = name.toLowerCase();

  for (const prefix of rankPrefixes) {
    if (nameLower.startsWith(prefix)) {
      name = name.substring(prefix.length).trim();
      name = name.replace(/^[\s.,\-]+/, "").trim();
      break;
    }
  }

  name = name.replace(/^[A-Z]{1,4}\s+/, "").trim();
  return name || nameField;
}

function branchVeterans() {
  if (!selectedBranch) return [];
  return veterans.filter((v) => v.branch === selectedBranch);
}

function showBranchPreview() {
  if (!dataLoaded || !selectedBranch) return;
  const count = branchVeterans().length;
  resultsMeta.textContent = `${count} in ${selectedBranch}`;
  renderEmpty(`Ready. Use Voice or Text to find someone in ${selectedBranch}.`);
}

function runTextSearch() {
  if (!ensureReady()) return;

  const nameQ = nameInput.value.trim();
  const pinQ = pincodeInput.value.trim().replace(/\s+/g, "");

  if (!nameQ && !pinQ) {
    resultsMeta.textContent = "";
    renderEmpty("Enter a Name and/or Pincode, then tap Search.");
    return;
  }

  const nameNorm = normalizeString(extractActualName(nameQ) || nameQ);
  const pinNorm = pinQ.replace(/\D/g, "");

  const filtered = branchVeterans().filter((v) => {
    let ok = true;
    if (nameQ) {
      const actual = extractActualName(v.name);
      const hay = normalizeString(actual) + normalizeString(v.name);
      ok = ok && hay.includes(nameNorm);
    }
    if (pinQ) {
      const vp = String(v.pincode || "").replace(/\D/g, "");
      ok = ok && vp.includes(pinNorm);
    }
    return ok;
  });

  resultsMeta.textContent = `${filtered.length} result${filtered.length === 1 ? "" : "s"}`;
  renderList(filtered);
}

function filterBySpokenName(spoken) {
  if (!ensureReady()) return;

  const query = spoken.trim();
  if (!query) {
    showBranchPreview();
    return;
  }

  const nameNorm = normalizeString(extractActualName(query) || query);
  const filtered = branchVeterans().filter((v) => {
    const actual = extractActualName(v.name);
    const hay = normalizeString(actual) + normalizeString(v.name);
    return hay.includes(nameNorm);
  });

  resultsMeta.textContent = `${filtered.length} result${filtered.length === 1 ? "" : "s"}`;
  renderList(filtered);
}

function ensureReady() {
  if (!dataLoaded) {
    renderEmpty("Loading data…");
    return false;
  }
  if (!selectedBranch) {
    renderEmpty("Select Army, Navy, or Air Force to begin.");
    return false;
  }
  return true;
}

function escapeHtml(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function dialHref(phone) {
  const digits = String(phone).replace(/[^\d+]/g, "");
  return digits ? `tel:${digits}` : null;
}

function renderEmpty(message) {
  resultsMeta.textContent = "";
  listEl.innerHTML = `<p class="empty-state">${escapeHtml(message)}</p>`;
}

function renderList(arr) {
  listEl.innerHTML = "";

  if (!arr.length) {
    renderEmpty("No results found.");
    return;
  }

  arr.forEach((v) => {
    const card = document.createElement("article");
    card.className = "veteran-card";
    card.setAttribute("role", "listitem");

    const phones = v.phones && v.phones.length ? v.phones : [];

    const phoneHtml = phones.length
      ? phones
          .map((p) => {
            const href = dialHref(p);
            return href
              ? `<a class="phone-link" href="${href}">${escapeHtml(p)}</a>`
              : `<span>${escapeHtml(p)}</span>`;
          })
          .join('<span class="phone-sep"> · </span>')
      : `<span class="muted">No phone listed</span>`;

    card.innerHTML = `
      <h3 class="card-name">${escapeHtml(v.name)}</h3>
      <p class="card-service">${escapeHtml(v.serviceArm || "—")}</p>
      <p class="card-phones">${phoneHtml}</p>
      <p class="card-address">${escapeHtml(v.address || "No address listed")}</p>
      ${v.pincode ? `<p class="card-pin">PIN ${escapeHtml(v.pincode)}</p>` : ""}
    `;
    listEl.appendChild(card);
  });
}

function startVoice() {
  if (!ensureReady()) {
    alert("Please select Army, Navy, or Air Force first.");
    return;
  }

  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SpeechRecognition) {
    alert("Speech recognition is not supported in this browser. Please use Text search, or open in Chrome/Edge.");
    return;
  }

  if (micBtn.classList.contains("listening")) return;

  const rec = new SpeechRecognition();
  rec.continuous = false;
  rec.interimResults = false;
  rec.lang = "en-IN";

  rec.onstart = () => {
    micBtn.classList.add("listening");
    micBtn.textContent = "Listening…";
    heardEl.textContent = "Listening… Speak the name now";
    heardEl.className = "heard is-listening";
  };

  rec.onresult = (event) => {
    const spoken = event.results[0][0].transcript;
    heardEl.textContent = "Heard: " + spoken;
    heardEl.className = "heard is-success";
    filterBySpokenName(spoken);
  };

  rec.onerror = (event) => {
    console.error("Speech recognition error:", event.error);
    micBtn.classList.remove("listening");
    micBtn.textContent = "Tap to Speak";
    heardEl.textContent = "Could not hear clearly. Try again.";
    heardEl.className = "heard is-error";
  };

  rec.onend = () => {
    micBtn.classList.remove("listening");
    micBtn.textContent = "Tap to Speak";
    if (heardEl.textContent === "Listening… Speak the name now") {
      heardEl.textContent = "";
      heardEl.className = "heard";
    }
  };

  rec.start();
}

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("sw.js").catch(() => {});
  });
}
