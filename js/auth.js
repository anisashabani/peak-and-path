/* =========================================================
   auth.js – Llogaritë: regjistrimi, hyrja dhe sesioni
   Peak and Path

   Ky është demo pa server:
   - Llogaritë ruhen në localStorage ("pp-users"), vetëm në këtë browser.
   - Edhe fjalëkalimi ruhet aty, prandaj përdorni vetëm një të shpikur.
     Në një faqe reale fjalëkalimi do të hash-ohej në server.
   - Faqet e përdorin si window.PeakAuth, p.sh. PeakAuth.currentUser().
   ========================================================= */

(function () {
  'use strict';

  const USERS_KEY = 'pp-users';
  const SESSION_KEY = 'pp-session';

  // Faqet ku mund të kthehet përdoruesi pas hyrjes
  const PAGES = [
    'index.html', 'explore.html', 'trail.html', 'planner.html', 'profile.html',
    'blog.html', 'post.html', 'about.html', 'contact.html'
  ];

  /* ---------- Ruajtja në browser ---------- */
  // storage është localStorage ose sessionStorage.
  // try/catch: browser-i mund ta ketë të bllokuar ruajtjen

  function read(storage, key, fallback) {
    try {
      return JSON.parse(storage.getItem(key)) || fallback;
    } catch (error) {
      return fallback;
    }
  }

  function write(storage, key, value) {
    try {
      storage.setItem(key, JSON.stringify(value));
      return true;
    } catch (error) {
      return false;
    }
  }

  // Llogaritë nga versioni i vjetër s'kanë fjalëkalim: i lëmë jashtë,
  // që i njëjti email të mund të regjistrohet prapë
  function getUsers() {
    return read(localStorage, USERS_KEY, []).filter(function (user) { return user.password; });
  }

  function saveUsers(users) {
    return write(localStorage, USERS_KEY, users);
  }

  /* ---------- Kontrolle për format ---------- */

  // Email i thjeshtë: diçka@diçka.domain, pa hapësira
  function isValidEmail(email) {
    const parts = email.split('@');
    if (parts.length !== 2 || parts[0] === '' || email.includes(' ')) return false;

    const domain = parts[1];
    const dot = domain.indexOf('.');
    return dot > 0 && dot < domain.length - 2;
  }

  function hasNumber(text) {
    for (const char of text) {
      if ('0123456789'.includes(char)) return true;
    }
    return false;
  }

  /* ---------- Sesioni ---------- */

  // Sesioni ruan vetëm ID-në e përdoruesit të kyçur
  function sessionUserId() {
    return read(sessionStorage, SESSION_KEY, null) || read(localStorage, SESSION_KEY, null);
  }

  function logOut() {
    localStorage.removeItem(SESSION_KEY);
    sessionStorage.removeItem(SESSION_KEY);
  }

  // localStorage mbetet pasi mbyllet browser-i, sessionStorage jo
  function startSession(userId, remember) {
    logOut();
    if (remember) {
      write(localStorage, SESSION_KEY, userId);
    } else {
      write(sessionStorage, SESSION_KEY, userId);
    }
  }

  // Përdoruesi i kyçur tani, ose null
  function currentUser() {
    const id = sessionUserId();
    return getUsers().find(function (user) { return user.id === id; }) || null;
  }

  /* ---------- Regjistrimi dhe hyrja ---------- */

  function findByEmail(users, email) {
    return users.find(function (user) { return user.email === email; });
  }

  // Kthen { user: ... } nëse llogaria u krijua, ose { error: 'mesazhi' }
  function signUp(data) {
    const email = data.email.trim().toLowerCase();
    const users = getUsers();

    if (findByEmail(users, email)) {
      return { error: 'An account with this email already exists. Try logging in.' };
    }

    const user = {
      id: email, // email-i është unik, prandaj shërben edhe si ID
      name: data.name.trim(),
      email: email,
      password: data.password,
      level: data.level, // '' = "Prefer not to say"
      hometown: '',
      createdAt: new Date()
    };
    users.push(user);

    if (!saveUsers(users)) {
      return { error: 'Your browser is blocking storage, so we can\'t create the account.' };
    }
    startSession(user.id, true);
    return { user: user };
  }

  // Kthen { user: ... } nëse email-i dhe fjalëkalimi janë të saktë, ose { error: 'mesazhi' }
  function logIn(email, password, remember) {
    const user = findByEmail(getUsers(), email.trim().toLowerCase());

    // I njëjti mesazh për të dyja, që të mos tregohet cilat email-a janë të regjistruar
    if (user && user.password === password) {
      startSession(user.id, remember);
      return { user: user };
    }
    return { error: 'Email or password is incorrect.' };
  }

  /* ---------- Profili ---------- */

  // Ndryshon emrin, qytetin dhe nivelin e përdoruesit të kyçur
  function updateProfile(changes) {
    const id = sessionUserId();
    const users = getUsers();
    const user = users.find(function (u) { return u.id === id; });
    if (!user) return null;

    user.name = changes.name.trim();
    user.hometown = changes.hometown.trim();
    user.level = changes.level;
    saveUsers(users);
    return user;
  }

  // Fshin llogarinë dhe të dhënat e saj, pastaj e nxjerr përdoruesin
  function deleteAccount() {
    const id = sessionUserId();
    saveUsers(getUsers().filter(function (user) { return user.id !== id; }));
    localStorage.removeItem('pp-favourites-' + id);
    localStorage.removeItem('pp-plans-' + id);
    logOut();
  }

  /* ---------- Kalimi te Log In dhe kthimi ---------- */

  // Nëse s'je i kyçur, të dërgon te login.html dhe e mban mend faqen (?next=...)
  function requireLogin() {
    if (currentUser()) return true;
    const page = window.location.pathname.split('/').pop();
    window.location.href = 'login.html?next=' + page;
    return false;
  }

  // Faqja ku kthehet përdoruesi pas hyrjes, p.sh. "trail.html?id=hajla".
  // Lejohen vetëm faqet e listës PAGES, që askush të mos dërgohet jashtë sajtit.
  function safeNext() {
    const next = new URLSearchParams(window.location.search).get('next') || '';
    const page = next.split('?')[0];
    return PAGES.includes(page) ? next : 'profile.html';
  }

  /* ---------- Të dhënat e përdoruesit (të preferuarat, planet) ---------- */
  // Çdo përdorues ka çelësin e vet, p.sh. "pp-plans-arta@example.com"

  // getData('plans', []) -> planet e përdoruesit të kyçur
  function getData(name, fallback) {
    const id = sessionUserId();
    return id ? read(localStorage, 'pp-' + name + '-' + id, fallback) : fallback;
  }

  // setData('plans', [...]) -> ruan vetëm për përdoruesin e kyçur
  function setData(name, value) {
    const id = sessionUserId();
    return id ? write(localStorage, 'pp-' + name + '-' + id, value) : false;
  }

  // Inicialet për avatarin: "Arta Krasniqi" -> "AK"
  function initials(name) {
    const words = name.split(' ');
    let letters = words[0].charAt(0);
    if (words.length > 1) letters += words[1].charAt(0);
    return letters.toUpperCase();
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
    isValidEmail: isValidEmail,
    hasNumber: hasNumber,
    getData: getData,
    setData: setData,
    initials: initials
  };
})();
