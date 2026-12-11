/* =========================================================
   auth.js – Llogaritë: regjistrimi, hyrja dhe sesioni
   Peak and Path (Issue #29)

   - Përdoruesit ruhen në localStorage ("pp_users").
   - Fjalëkalimi nuk ruhet kurrë si tekst: ruhet vetëm
     hash SHA-256 i (salt + fjalëkalimi), me Web Crypto.
   - Sesioni ruhet në localStorage nëse "Keep me logged in"
     është zgjedhur, përndryshe në sessionStorage.
   ========================================================= */

const Auth = (function () {
  const USERS_KEY = 'pp_users';
  const SESSION_KEY = 'pp_session';
  const DATA_PREFIX = 'pp_data_';

  /* ---------- Ndihmës për localStorage ---------- */

  // Lexon listën e përdoruesve (ose listë bosh nëse s'ka asgjë)
  function getUsers() {
    try {
      return JSON.parse(localStorage.getItem(USERS_KEY)) || [];
    } catch (err) {
      return [];
    }
  }

  function saveUsers(users) {
    localStorage.setItem(USERS_KEY, JSON.stringify(users));
  }

  // Email-i krahasohet gjithmonë pa hapësira dhe me shkronja të vogla
  function normalizeEmail(email) {
    return String(email || '').trim().toLowerCase();
  }

  /* ---------- Hash dhe salt (Web Crypto) ---------- */

  // Kthen bajtet në tekst heksadecimal, p.sh. [255, 1] -> "ff01"
  function toHex(buffer) {
    return Array.from(new Uint8Array(buffer))
      .map(function (b) { return b.toString(16).padStart(2, '0'); })
      .join('');
  }

  // Salt = 16 bajte të rastësishme, ndryshe për çdo përdorues
  function makeSalt() {
    const bytes = new Uint8Array(16);
    crypto.getRandomValues(bytes);
    return toHex(bytes);
  }

  // SHA-256 i (salt + fjalëkalimi). Kthen Promise me hash-in si tekst.
  async function hashPassword(password, salt) {
    const data = new TextEncoder().encode(salt + password);
    const hashBuffer = await crypto.subtle.digest('SHA-256', data);
    return toHex(hashBuffer);
  }

  /* ---------- Sesioni ---------- */

  function readSession() {
    const raw = localStorage.getItem(SESSION_KEY) || sessionStorage.getItem(SESSION_KEY);
    try {
      return raw ? JSON.parse(raw) : null;
    } catch (err) {
      return null;
    }
  }

  function startSession(userId, remember) {
    const session = { userId: userId, startedAt: new Date().toISOString() };
    // "Më mbaj të kyçur": localStorage mbetet edhe pasi mbyllet browser-i
    const storage = remember ? localStorage : sessionStorage;
    storage.setItem(SESSION_KEY, JSON.stringify(session));
  }

  // Kthen përdoruesin pa salt dhe hash, që faqet të mos i shohin kurrë
  function publicUser(user) {
    return {
      id: user.id,
      name: user.name,
      email: user.email,
      level: user.level,
      createdAt: user.createdAt
    };
  }

  /* ---------- Funksionet publike ---------- */

  // Regjistrimi. Kthen Promise me { ok, message, user }
  async function signUp(details) {
    const name = String(details.name || '').trim();
    const email = normalizeEmail(details.email);
    const password = String(details.password || '');

    if (!name || !email || !password) {
      return { ok: false, message: 'Please fill in your name, email and password.' };
    }
    if (password.length < 8) {
      return { ok: false, message: 'Your password needs at least 8 characters.' };
    }

    const users = getUsers();
    const exists = users.find(function (u) { return u.email === email; });
    if (exists) {
      return { ok: false, message: 'An account with this email already exists. Try logging in.' };
    }

    const salt = makeSalt();
    const user = {
      id: 'u' + Date.now(),
      name: name,
      email: email,
      level: details.level || '', // '' = "Prefer not to say"
      salt: salt,
      hash: await hashPassword(password, salt),
      createdAt: new Date().toISOString()
    };

    users.push(user);
    saveUsers(users);
    startSession(user.id, true);

    return { ok: true, message: 'Welcome, ' + name + '! Your account is ready.', user: publicUser(user) };
  }

  // Hyrja. Kthen Promise me { ok, message, user }
  async function logIn(email, password, remember) {
    const user = getUsers().find(function (u) { return u.email === normalizeEmail(email); });

    // I njëjti mesazh për email ose fjalëkalim të gabuar,
    // që askush të mos mësojë cilat email-a janë të regjistruar
    const wrong = { ok: false, message: 'Email or password is incorrect.' };
    if (!user) return wrong;

    const hash = await hashPassword(String(password || ''), user.salt);
    if (hash !== user.hash) return wrong;

    startSession(user.id, Boolean(remember));
    return { ok: true, message: 'Welcome back, ' + user.name + '!', user: publicUser(user) };
  }

  function logOut() {
    localStorage.removeItem(SESSION_KEY);
    sessionStorage.removeItem(SESSION_KEY);
  }

  // Përdoruesi i kyçur tani, ose null
  function getCurrentUser() {
    const session = readSession();
    if (!session) return null;
    const user = getUsers().find(function (u) { return u.id === session.userId; });
    return user ? publicUser(user) : null;
  }

  function isLoggedIn() {
    return getCurrentUser() !== null;
  }

  // Për faqet e mbrojtura: nëse s'je i kyçur, të dërgon te login.html
  // dhe e mban mend faqen ku ishe (?next=...) që të kthehesh pas hyrjes
  function requireLogin() {
    if (isLoggedIn()) return true;
    const here = location.pathname.split('/').pop() || 'index.html';
    location.href = 'login.html?next=' + encodeURIComponent(here + location.search);
    return false;
  }

  /* ---------- Të dhënat e përdoruesit (preferencat, planet) ---------- */

  function dataKey() {
    const user = getCurrentUser();
    return user ? DATA_PREFIX + user.id : null;
  }

  // getData('plans', []) -> planet e përdoruesit të kyçur
  function getData(key, fallback) {
    const storeKey = dataKey();
    if (!storeKey) return fallback;
    try {
      const all = JSON.parse(localStorage.getItem(storeKey)) || {};
      return key in all ? all[key] : fallback;
    } catch (err) {
      return fallback;
    }
  }

  // setData('plans', [...]) -> ruan vetëm për përdoruesin e kyçur
  function setData(key, value) {
    const storeKey = dataKey();
    if (!storeKey) return false;
    let all = {};
    try {
      all = JSON.parse(localStorage.getItem(storeKey)) || {};
    } catch (err) {
      all = {};
    }
    all[key] = value;
    localStorage.setItem(storeKey, JSON.stringify(all));
    return true;
  }

  // Vetëm këto funksione janë të dukshme për faqet e tjera
  return {
    signUp: signUp,
    logIn: logIn,
    logOut: logOut,
    getCurrentUser: getCurrentUser,
    isLoggedIn: isLoggedIn,
    requireLogin: requireLogin,
    getData: getData,
    setData: setData
  };
})();
