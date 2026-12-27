(function () {
  'use strict';

  const USERS_KEY = 'pp-users';
  const SESSION_KEY = 'pp-session';

  const PAGES = [
    'index.html', 'explore.html', 'trail.html', 'planner.html', 'profile.html',
    'blog.html', 'post.html', 'about.html', 'contact.html'
  ];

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

  function getUsers() {
    return read(localStorage, USERS_KEY, []).filter(function (user) { return user.password; });
  }

  function saveUsers(users) {
    return write(localStorage, USERS_KEY, users);
  }

  function sessionUserId() {
    return read(sessionStorage, SESSION_KEY, null) || read(localStorage, SESSION_KEY, null);
  }

  function logOut() {
    localStorage.removeItem(SESSION_KEY);
    sessionStorage.removeItem(SESSION_KEY);
  }

  function startSession(userId, remember) {
    logOut();
    if (remember) {
      write(localStorage, SESSION_KEY, userId);
    } else {
      write(sessionStorage, SESSION_KEY, userId);
    }
  }

  function currentUser() {
    const id = sessionUserId();
    return getUsers().find(function (user) { return user.id === id; }) || null;
  }

  function findByEmail(users, email) {
    return users.find(function (user) { return user.email === email; });
  }

  function signUp(data) {
    const email = data.email.trim().toLowerCase();
    const users = getUsers();

    if (findByEmail(users, email)) {
      return { error: 'An account with this email already exists. Try logging in.' };
    }

    const user = {
      id: email,
      name: data.name.trim(),
      email: email,
      password: data.password,
      level: data.level,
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

  function logIn(email, password, remember) {
    const user = findByEmail(getUsers(), email.trim().toLowerCase());

    if (user && user.password === password) {
      startSession(user.id, remember);
      return { user: user };
    }
    return { error: 'Email or password is incorrect.' };
  }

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

  function deleteAccount() {
    const id = sessionUserId();
    saveUsers(getUsers().filter(function (user) { return user.id !== id; }));
    localStorage.removeItem('pp-favourites-' + id);
    localStorage.removeItem('pp-plans-' + id);
    logOut();
  }

  function requireLogin() {
    if (currentUser()) return true;
    const page = window.location.pathname.split('/').pop();
    window.location.href = 'login.html?next=' + page;
    return false;
  }

  function safeNext() {
    const next = new URLSearchParams(window.location.search).get('next') || '';
    const page = next.split('?')[0];
    return PAGES.includes(page) ? next : 'profile.html';
  }

  function getData(name, fallback) {
    const id = sessionUserId();
    return id ? read(localStorage, 'pp-' + name + '-' + id, fallback) : fallback;
  }

  function setData(name, value) {
    const id = sessionUserId();
    return id ? write(localStorage, 'pp-' + name + '-' + id, value) : false;
  }

  function initials(name) {
    const words = name.split(' ');
    let letters = words[0].charAt(0);
    if (words.length > 1) letters += words[1].charAt(0);
    return letters.toUpperCase();
  }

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
