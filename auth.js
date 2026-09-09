const AUTH_KEY = "afvoa_session";
let members = null;

const loginScreen = document.getElementById("loginScreen");
const appScreen = document.getElementById("appScreen");
const loginForm = document.getElementById("loginForm");
const loginError = document.getElementById("loginError");
const logoutBtn = document.getElementById("logoutBtn");

function normalizeEmail(value) {
  return (value || "").trim().toLowerCase().replace(/\s+/g, "");
}

function getSession() {
  try {
    return JSON.parse(sessionStorage.getItem(AUTH_KEY) || "null");
  } catch {
    return null;
  }
}

function setSession(email, memberId) {
  sessionStorage.setItem(
    AUTH_KEY,
    JSON.stringify({ email, memberId, at: Date.now() })
  );
}

function clearSession() {
  sessionStorage.removeItem(AUTH_KEY);
}

function showLogin() {
  loginScreen.hidden = false;
  appScreen.hidden = true;
  document.body.classList.remove("is-authenticated");
}

function showApp() {
  loginScreen.hidden = true;
  appScreen.hidden = false;
  document.body.classList.add("is-authenticated");
}

async function loadMembers() {
  if (members) return members;
  const res = await fetch("members.json");
  if (!res.ok) throw new Error("Could not load member credentials.");
  const data = await res.json();
  members = data.members || {};
  return members;
}

async function handleLogin(event) {
  event.preventDefault();
  loginError.textContent = "";

  const email = normalizeEmail(document.getElementById("loginEmail").value);
  const memberId = document.getElementById("loginMemberId").value.trim();

  if (!email || !memberId) {
    loginError.textContent = "Please enter your email and member number.";
    return;
  }

  try {
    const map = await loadMembers();
    const expected = map[email];
    if (!expected || String(expected) !== String(memberId)) {
      loginError.textContent = "Invalid email or member number. Please try again.";
      return;
    }
    setSession(email, memberId);
    showApp();
    window.dispatchEvent(new CustomEvent("afvoa:login"));
  } catch (err) {
    console.error(err);
    loginError.textContent = "Unable to sign in right now. Please refresh and try again.";
  }
}

function handleLogout() {
  clearSession();
  showLogin();
  document.getElementById("loginForm").reset();
  loginError.textContent = "";
}

async function initAuth() {
  loginForm.addEventListener("submit", handleLogin);
  logoutBtn.addEventListener("click", handleLogout);

  const session = getSession();
  if (session?.email && session?.memberId) {
    try {
      const map = await loadMembers();
      if (String(map[normalizeEmail(session.email)]) === String(session.memberId)) {
        showApp();
        window.dispatchEvent(new CustomEvent("afvoa:login"));
        return;
      }
      clearSession();
    } catch {
      clearSession();
    }
  }
  showLogin();
}

initAuth();
