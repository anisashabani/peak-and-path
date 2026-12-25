/* =========================================================
   auth.js – Llogaritë: regjistrimi, hyrja dhe sesioni
   Peak and Path

   - Përdoruesit ruhen në localStorage ("pp-users").
   - Fjalëkalimi nuk ruhet kurrë si tekst: ruhet vetëm
     hash SHA-256 i (salt + ":" + fjalëkalimi), me Web Crypto.
   - Sesioni ruhet në localStorage nëse "Keep me logged in"
     është zgjedhur, përndryshe në sessionStorage.
   - Faqet e përdorin si window.PeakAuth, p.sh. PeakAuth.currentUser().
   Ky është demo pa server: llogaritë ekzistojnë vetëm në këtë browser.
   ========================================================= */

(function () {
  'use strict';

  const USERS_KEY = 'pp-users';
  const SESSION_KEY = 'pp-session';

  /* ---------- Ndihmës për storage ---------- */
  // localStorage mund të jetë i bllokuar (p.sh. në modalitet privat), prandaj try/catch

  function read(storage, key, fallback) {
    try {
      const raw = storage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (err) {
      return fallback;
    }
  }

  function write(storage, key, value) {
    try {
      storage.setItem(key, JSON.stringify(value));
      return true;
    } catch (err) {
      return false;
    }
  }

  function remove(key) {
    try {
      localStorage.removeItem(key);
      sessionStorage.removeItem(key);
    } catch (err) { /* s'kemi çka të bëjmë */ }
  }

  function getUsers() { return read(localStorage, USERS_KEY, []); }
  function saveUsers(users) { return write(localStorage, USERS_KEY, users); }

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
    window.crypto.getRandomValues(bytes);
    return toHex(bytes.buffer);
  }

  // SHA-256 i (salt + ":" + fjalëkalimi). Kthen Promise me hash-in si tekst.
  function hashPassword(password, salt) {
    const data = new TextEncoder().encode(salt + ':' + password);
    return window.crypto.subtle.digest('SHA-256', data).then(toHex);
  }

  // Pjesa publike e përdoruesit: faqet nuk e shohin kurrë salt-in dhe hash-in
  function publicUser(user) {
    if (!user) return null;
    return {
      id: user.id,
      name: user.name,
      email: user.email,
      hometown: user.hometown || '',
      level: user.level || '',
      createdAt: user.createdAt
    };
  }

  /* ---------- Sesioni ---------- */

  // Sesioni ruan vetëm ID-në e përdoruesit
  function sessionUserId() {
    return read(sessionStorage, SESSION_KEY, null) || read(localStorage, SESSION_KEY, null);
  }

  function startSession(userId, remember) {
    remove(SESSION_KEY);
    // "Më mbaj të kyçur": localStorage mbetet edhe pasi mbyllet browser-i
    write(remember ? localStorage : sessionStorage, SESSION_KEY, userId);
  }

  function findById(id) {
    return getUsers().find(function (u) { return u.id === id; }) || null;
  }

  /* ---------- Regjistrimi dhe hyrja ---------- */

  // Kthen Promise me përdoruesin e ri, ose refuzon me Error që mund t'i shfaqet përdoruesit
  function signUp(data) {
    const email = normalizeEmail(data.email);
    const users = getUsers();
    if (users.some(function (u) { return u.email === email; })) {
      return Promise.reject(new Error('An account with this email already exists. Try logging in.'));
    }

    const salt = makeSalt();
    return hashPassword(data.password, salt).then(function (hash) {
      const user = {
        id: 'u-' + Date.now().toString(36),
        name: String(data.name || '').trim().replace(/\s+/g, ' '),
        email: email,
        level: data.level || '',   // '' = "Prefer not to say"
        hometown: '',
        salt: salt,
        passwordHash: hash,
        createdAt: new Date().toISOString()
      };
      users.push(user);
      if (!saveUsers(users)) {
        throw new Error('Your browser is blocking storage, so we can\'t create the account.');
      }
      startSession(user.id, true);
      return publicUser(user);
    });
  }

  // Kthen Promise me përdoruesin, ose refuzon me Error
  function logIn(email, password, remember) {
    const user = getUsers().find(function (u) { return u.email === normalizeEmail(email); });

    // I njëjti mesazh për email ose fjalëkalim të gabuar,
    // që askush të mos mësojë cilat email-a janë të regjistruar
    const failure = new Error('Email or password is incorrect.');
    if (!user) return Promise.reject(failure);

    return hashPassword(password, user.salt).then(function (hash) {
      if (hash !== user.passwordHash) throw failure;
      startSession(user.id, remember);
      return publicUser(user);
    });
  }

  function logOut() {
    remove(SESSION_KEY);
  }

  // Përdoruesi i kyçur tani, ose null
  function currentUser() {
    const id = sessionUserId();
    return id ? publicUser(findById(id)) : null;
  }

  /* ---------- Profili ---------- */

  // Ndryshon emrin, qytetin ose nivelin e përdoruesit të kyçur
  function updateProfile(changes) {
    const id = sessionUserId();
    const users = getUsers();
    const user = users.find(function (u) { return u.id === id; });
    if (!user) return null;
    ['name', 'hometown', 'level'].forEach(function (key) {
      if (typeof changes[key] === 'string') user[key] = changes[key].trim();
    });
    saveUsers(users);
    return publicUser(user);
  }

  // Fshin llogarinë dhe të dhënat e saj, pastaj e nxjerr përdoruesin
  function deleteAccount() {
    const id = sessionUserId();
    saveUsers(getUsers().filter(function (u) { return u.id !== id; }));
    ['favourites', 'plans', 'reviews'].forEach(function (name) { remove('pp-' + name + '-' + id); });
    logOut();
  }

  // Për faqet e mbrojtura: nëse s'je i kyçur, të dërgon te login.html
  // dhe e mban mend faqen ku ishe (?next=...) që të kthehesh pas hyrjes
  function requireLogin() {
    if (currentUser()) return true;
    const here = window.location.pathname.split('/').pop() + window.location.search;
    window.location.href = 'login.html?next=' + encodeURIComponent(here);
    return false;
  }

  // Faqja ku kthehet përdoruesi pas hyrjes (?next=...).
  // Lejohen vetëm faqet e këtij sajti, p.sh. "trail.html?id=hajla".
  function safeNext() {
    const next = new URLSearchParams(window.location.search).get('next') || '';
    return /^[\w-]+\.html(\?[\w=&%.-]*)?$/.test(next) ? next : 'profile.html';
  }

  /* ---------- Të dhënat e përdoruesit (të preferuarat, planet) ---------- */
  // Çdo përdorues ka çelësin e vet, p.sh. "pp-plans-u-lq3x9"

  function userKey(name) {
    const id = sessionUserId();
    return id ? 'pp-' + name + '-' + id : null;
  }

  // getData('plans', []) -> planet e përdoruesit të kyçur
  function getData(name, fallback) {
    const key = userKey(name);
    return key ? read(localStorage, key, fallback) : fallback;
  }

  // setData('plans', [...]) -> ruan vetëm për përdoruesin e kyçur
  function setData(name, value) {
    const key = userKey(name);
    return key ? write(localStorage, key, value) : false;
  }

  // Inicialet për avatarin: "Arta Krasniqi" -> "AK"
  function initials(name) {
    return String(name || '?')
      .split(' ')
      .filter(Boolean)
      .slice(0, 2)
      .map(function (word) { return word.charAt(0).toUpperCase(); })
      .join('');
  }

  // Vetëm këto funksione janë të dukshme për faqet e tjera
  window.PeakAuth = {
    signUp: signUp,
    logIn: logIn,
    logOut: logOut,
    currentUser: currentUser,
    updateProfile: updateProfile,
    deleteAccount: deleteAccount,
    requireLogin: requireLogin,
    safeNext: safeNext,
    getData: getData,
    setData: setData,
    initials: initials
  };
})();
