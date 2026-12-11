/* =========================================================
   profile.js – Faqja Profile (Issue #39)
   - Faqe e mbrojtur (vetëm për përdorues të kyçur)
   - Statistikat (reduce), numërimi mbrapsht për ecjen e radhës (setInterval)
   - Të preferuarat me Promise.all, planet, review-t e mia
   - Ndryshimi i të dhënave, dalja, fshirja e llogarisë me konfirmim në faqe
   Përdor jQuery.
   ========================================================= */

$(function () {
  const auth = window.PeakAuth;
  const api = window.PeakApi;
  const ui = window.PeakUI; // nga js/ui.js; nëse s'ka, përdorim kartat tona të thjeshta

  // Nëse js/api.js s'është ngarkuar ende, kthejmë null që faqja të mos rrëzohet
  function findTrail(id) {
    return api ? api.getTrailById(id) : Promise.resolve(null);
  }

  // Nëse s'je i kyçur, requireLogin të dërgon te login.html?next=profile.html
  if (!auth.requireLogin()) return;
  let user = auth.currentUser();

  const LEVELS = { beginner: 'Beginner', intermediate: 'Intermediate', advanced: 'Advanced' };
  const NAME_RE = /^[\p{L}' -]{2,60}$/u;

  /* ---------- Ndihmës ---------- */

  function escapeHtml(text) {
    return $('<div>').text(text == null ? '' : String(text)).html();
  }

  // "2026-12-20" -> Date në orën lokale (pa probleme me zonën kohore)
  function parseDate(value) {
    const parts = value.split('-').map(Number);
    return new Date(parts[0], parts[1] - 1, parts[2]);
  }

  function today() {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), now.getDate());
  }

  function daysUntil(isoDate) {
    return Math.round((parseDate(isoDate) - today()) / 86400000);
  }

  function formatDate(isoDate, options) {
    return parseDate(isoDate).toLocaleDateString('en-GB', options);
  }

  function emptyNote(text, tag) {
    const el = tag || 'div';
    return '<' + el + ' class="empty-note"><p>' + text + '</p></' + el + '>';
  }

  /* ---------- Koka e profilit ---------- */
  function renderHead() {
    $('#avatar').text(auth.initials(user.name));
    $('#profile-name').text(user.name);
    const since = new Date(user.createdAt).toLocaleDateString('en-GB', { month: 'long', year: 'numeric' });
    const level = LEVELS[user.level] ? LEVELS[user.level] + ' hiker' : '';
    // filter(Boolean) heq pjesët bosh, p.sh. qytetin nëse s'është plotësuar
    $('#profile-meta').text([user.email, user.hometown, level, 'Member since ' + since].filter(Boolean).join(' · '));
    document.title = user.name + ' | Peak and Path';
  }

  // Pas regjistrimit: profile.html?welcome=1
  if (new URLSearchParams(location.search).get('welcome')) {
    $('#welcome').html(
      '<div class="welcome"><p>Welcome, ' + escapeHtml(user.name.split(' ')[0]) +
      '! Save trails you like and plan your first hike.</p>' +
      '<a class="btn-pp btn-pp--primary btn-pp--small" href="planner.html">Plan a hike</a></div>'
    );
  }

  /* ---------- Të preferuarat (Promise.all) ---------- */

  // Kartë e thjeshtë nëse js/ui.js s'e ka renderTrailCard
  function simpleCard(trail, fav) {
    const name = trail ? trail.name : fav.name || fav.id;
    const info = trail ? trail.region + ' · ' + trail.distanceKm + ' km' : 'OpenStreetMap route';
    return '<article class="trail-card"><div class="trail-card__body">' +
      '<h3 class="trail-card__title"><a href="trail.html?id=' + encodeURIComponent(fav.id) + '">' + escapeHtml(name) + '</a></h3>' +
      '<p class="trail-card__region">' + escapeHtml(info) + '</p></div></article>';
  }

  function trailCard(trail, fav) {
    if (ui && typeof ui.renderTrailCard === 'function') {
      return ui.renderTrailCard(trail || { id: fav.id, name: fav.name, source: 'osm', difficulty: null, network: '', distanceKm: null });
    }
    return simpleCard(trail, fav);
  }

  function renderFavourites() {
    const favs = auth.getData('favourites', []);
    $('#stat-favs').text(favs.length);

    if (!favs.length) {
      $('#fav-list').html(emptyNote('No favourites yet. Open any trail and press "Save to favourites".'));
      return;
    }

    // Promise.all: kërkojmë të gjitha shtigjet njëherësh dhe presim sa të vijnë të gjitha
    Promise.all(favs.map(function (fav) {
      return fav.source === 'osm' ? Promise.resolve(null) : findTrail(fav.id);
    }))
      .then(function (trails) {
        const cards = favs.map(function (fav, i) {
          const removeBtn = '<button class="btn-pp btn-pp--ghost btn-pp--small fav-remove" type="button" data-remove="' +
            escapeHtml(fav.id) + '">Remove</button>';
          return trailCard(trails[i], fav).replace('</article>', removeBtn + '</article>');
        });
        $('#fav-list').html(cards.join(''));
      })
      .catch(function () {
        $('#fav-list').html(emptyNote('Your favourites could not be loaded. Please try again later.'));
      });
  }

  // Heqja nga të preferuarat (event delegation, sepse kartat krijohen me JS)
  $('#fav-list').on('click', '[data-remove]', function () {
    const id = String($(this).data('remove'));
    auth.setData('favourites', auth.getData('favourites', []).filter(function (f) { return f.id !== id; }));
    $(this).closest('.trail-card').fadeOut(250, renderFavourites);
  });

  /* ---------- Planet dhe numërimi mbrapsht ---------- */
  let countdownTimer = null;

  // Kthen tekstin e numërimit deri te data + ora e nisjes
  function countdownParts(plan) {
    const start = parseDate(plan.date);
    const time = (plan.start || '08:00').split(':').map(Number);
    start.setHours(time[0], time[1], 0, 0);

    const msLeft = start - new Date();
    if (msLeft <= 0) return null; // ora e nisjes ka kaluar

    const minutes = Math.floor(msLeft / 60000);
    return {
      days: Math.floor(minutes / 1440),
      hours: Math.floor((minutes % 1440) / 60),
      minutes: minutes % 60
    };
  }

  function renderCountdown(plan) {
    const parts = countdownParts(plan);
    const $card = $('#next-hike .next-hike__card');
    if (!parts) {
      $card.addClass('is-today');
      $('#countdown').html('Today<small>Have a great hike!</small>');
      clearInterval(countdownTimer);
      return;
    }
    $('#countdown').html(
      '<span class="countdown__units">' +
      '<span>' + parts.days + '<small>' + (parts.days === 1 ? 'day' : 'days') + '</small></span>' +
      '<span>' + parts.hours + '<small>hours</small></span>' +
      '<span>' + parts.minutes + '<small>min</small></span>' +
      '</span>'
    );
  }

  function renderPlans() {
    // sort: planet sipas datës, nga më i afërti
    const plans = auth.getData('plans', []).slice().sort(function (a, b) { return a.date.localeCompare(b.date); });
    const upcoming = plans.filter(function (p) { return daysUntil(p.date) >= 0; });
    $('#stat-plans').text(upcoming.length);

    // reduce: sa km janë planifikuar gjithsej (nëse plani e ka distancën)
    Promise.all(upcoming.map(function (p) { return findTrail(p.trailId); }))
      .then(function (trails) {
        const km = trails.reduce(function (sum, t) { return sum + (t ? t.distanceKm : 0); }, 0);
        $('#stat-km').text(Math.round(km));
      })
      .catch(function () { $('#stat-km').text('–'); });

    // Ecja e radhës
    clearInterval(countdownTimer);
    const next = upcoming[0];
    if (next) {
      const people = Number(next.people) || 1;
      $('#next-hike').html(
        '<div class="next-hike__card"><div><h3>' + escapeHtml(next.trailName) + '</h3><p>' +
        formatDate(next.date, { weekday: 'long', day: 'numeric', month: 'long' }) +
        ', ' + escapeHtml(next.start) + (next.finish ? '–' + escapeHtml(next.finish) : '') +
        ' · ' + people + (people === 1 ? ' person' : ' people') + '</p></div>' +
        '<p class="countdown" id="countdown" aria-live="off"></p></div>'
      );
      renderCountdown(next);
      // Përditësohet çdo 30 sekonda
      countdownTimer = setInterval(function () { renderCountdown(next); }, 30000);
    } else {
      $('#next-hike').html(emptyNote('No upcoming hikes. <a href="planner.html">Plan one now</a>.'));
    }

    // Lista e të gjitha planeve
    if (!plans.length) {
      $('#plan-list').html(emptyNote('No saved plans yet.', 'li'));
      return;
    }
    $('#plan-list').html(plans.map(function (p) {
      const d = daysUntil(p.date);
      const label = d < 0 ? 'Done' : d === 0 ? 'Today' : 'In ' + d + (d === 1 ? ' day' : ' days');
      return '<li class="plan-row' + (d < 0 ? ' plan-row--past' : '') + '"><p><strong>' + escapeHtml(p.trailName) + '</strong><br>' +
        formatDate(p.date, { day: 'numeric', month: 'short', year: 'numeric' }) + ' · ' + escapeHtml(p.start) +
        (p.finish ? '–' + escapeHtml(p.finish) : '') + '</p><span class="tag">' + label + '</span></li>';
    }).join(''));
  }

  /* ---------- Review-t e mia ---------- */
  // trail.js i ruan review-t në "pp-reviews" si { trailId: [review, ...] }
  function renderReviews() {
    let all = {};
    try { all = JSON.parse(localStorage.getItem('pp-reviews')) || {}; } catch (err) { all = {}; }

    // reduce + filter: mbledhim nga të gjitha shtigjet vetëm review-t e këtij përdoruesi
    const mine = Object.keys(all).reduce(function (list, trailId) {
      const own = (all[trailId] || [])
        .filter(function (r) { return r.userId === user.id; })
        .map(function (r) { return Object.assign({ trailId: trailId }, r); });
      return list.concat(own);
    }, []);

    $('#stat-reviews').text(mine.length);
    $('#my-reviews').html(mine.length
      ? mine.map(function (r) {
          return '<li class="my-review"><p><strong><a href="trail.html?id=' + encodeURIComponent(r.trailId) + '">' +
            escapeHtml(r.trailName || r.trailId) + '</a></strong> · <span aria-label="' + r.rating + ' out of 5">' +
            '★'.repeat(r.rating) + '☆'.repeat(5 - r.rating) + '</span><br>' + escapeHtml(r.text) + '</p></li>';
        }).join('')
      : emptyNote('You haven\'t reviewed any trails yet.', 'li'));
  }

  /* ---------- Ndryshimi i të dhënave ---------- */
  function fillForm() {
    $('#a-name').val(user.name);
    $('#a-email').val(user.email);
    $('#a-hometown').val(user.hometown);
    $('#a-level').val(user.level);
  }

  function showMessage(type, text) {
    $('#account-message')
      .removeClass('form-message--success form-message--error')
      .addClass('form-message--' + type)
      .text(text);
  }

  $('#account-form').on('submit', function (event) {
    event.preventDefault();
    const name = $('#a-name').val().trim();

    if (!NAME_RE.test(name)) {
      $('#a-name-error').text('Use letters only (at least 2).');
      $('#a-name').attr('aria-invalid', 'true').trigger('focus');
      showMessage('error', 'Please fix the name above.');
      return;
    }
    $('#a-name-error').text('');
    $('#a-name').attr('aria-invalid', 'false');

    user = auth.updateProfile({ name: name, hometown: $('#a-hometown').val(), level: $('#a-level').val() });
    renderHead();
    // Përditëso edhe emrin/avatarin në header (main.js)
    $('.user-chip span:last-child').text(user.name.split(' ')[0]);
    $('.user-chip__avatar').text(auth.initials(user.name));

    showMessage('success', 'Saved.');
    setTimeout(function () { $('#account-message').text(''); }, 3000);
  });

  /* ---------- Dalja dhe fshirja e llogarisë ---------- */
  $('#logout-btn').on('click', function () {
    auth.logOut();
    location.href = 'index.html';
  });

  // Butoni hap/mbyll kutinë e konfirmimit në faqe
  $('#delete-btn').on('click', function () {
    const open = $(this).attr('aria-expanded') === 'true';
    $(this).attr('aria-expanded', String(!open));
    $('#delete-confirm').prop('hidden', open);
    if (!open) $('#delete-no').trigger('focus');
  });

  $('#delete-no').on('click', function () {
    $('#delete-confirm').prop('hidden', true);
    $('#delete-btn').attr('aria-expanded', 'false').trigger('focus');
  });

  $('#delete-yes').on('click', function () {
    // Fshijmë edhe review-t e përdoruesit nga "pp-reviews"
    try {
      const all = JSON.parse(localStorage.getItem('pp-reviews')) || {};
      Object.keys(all).forEach(function (trailId) {
        all[trailId] = all[trailId].filter(function (r) { return r.userId !== user.id; });
      });
      localStorage.setItem('pp-reviews', JSON.stringify(all));
    } catch (err) { /* storage i bllokuar */ }

    auth.deleteAccount();
    location.href = 'index.html';
  });

  /* ---------- Fillimi ---------- */
  renderHead();
  fillForm();
  renderFavourites();
  renderPlans();
  renderReviews();
});
