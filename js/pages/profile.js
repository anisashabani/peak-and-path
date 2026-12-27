/* Faqja Profile: vetëm për përdorues të kyçur */
$(function () {
  const auth = window.PeakAuth;
  const api = window.PeakApi;
  const ui = window.PeakUI;
  const forms = window.PeakForms;

  if (!auth.requireLogin()) return;
  let user = auth.currentUser();

  const LEVELS = { beginner: 'Beginner', intermediate: 'Intermediate', advanced: 'Advanced' };

  function daysUntil(isoDate) {
    return Math.round((ui.parseDate(isoDate) - ui.today()) / 86400000);
  }

  function formatDate(isoDate, options) {
    return ui.parseDate(isoDate).toLocaleDateString('en-GB', options);
  }

  function emptyNote(text, tag) {
    return `<${tag} class="empty-note"><p>${text}</p></${tag}>`;
  }

  /* Koka e profilit */
  function renderHead() {
    $('#avatar').text(auth.initials(user.name));
    $('#profile-name').text(user.name);
    const since = new Date(user.createdAt).toLocaleDateString('en-GB', { month: 'long', year: 'numeric' });

    const details = [user.email];
    if (user.hometown) details.push(user.hometown);
    if (LEVELS[user.level]) details.push(`${LEVELS[user.level]} hiker`);
    details.push(`Member since ${since}`);
    $('#profile-meta').text(details.join(' · '));
    document.title = `${user.name} | Peak and Path`;
  }

  if (new URLSearchParams(location.search).get('welcome')) {
    const firstName = user.name.split(' ')[0];
    $('#welcome').html(`
      <div class="welcome">
        <p>Welcome, ${ui.escapeHtml(firstName)}! Save trails you like and plan your first hike.</p>
        <a class="btn-pp btn-pp--primary btn-pp--small" href="planner.html">Plan a hike</a>
      </div>
    `);
  }

  let trails = [];

  // Një thirrje e vetme: të preferuarat dhe planet kërkojnë pastaj me find te kjo listë
  function loadTrails() {
    api.getTrails()
      .then(function (list) {
        trails = list;
        renderFavourites();
        renderPlannedKm();
      })
      .catch(function () {
        $('#fav-list').html(emptyNote('Your favourites could not be loaded. Please try again later.', 'div'));
        $('#stat-km').text('–');
      });
  }

  function findTrail(id) {
    return trails.find(function (t) { return t.id === id; });
  }

  /* Të preferuarat */

  function favouriteCard(fav) {
    // Rrugët OSM s'janë te lista jonë, prandaj kartela bëhet me emrin e ruajtur
    const trail = findTrail(fav.id) || { id: fav.id, name: fav.name, source: 'osm' };
    // aria-label tregon cilin shteg heq butoni, sepse "Remove" përsëritet te çdo kartelë
    const button = `<button class="btn-pp btn-pp--ghost btn-pp--small fav-remove" type="button" data-remove="${ui.escapeHtml(fav.id)}" aria-label="Remove ${ui.escapeHtml(trail.name)} from favourites">Remove</button>`;
    return ui.renderTrailCard(trail).replace('</article>', `${button}</article>`);
  }

  function renderFavourites() {
    const favs = auth.getData('favourites', []);
    $('#stat-favs').text(favs.length);

    if (favs.length === 0) {
      $('#fav-list').html(emptyNote('No favourites yet. Open any trail and press "Save to favourites".', 'div'));
      return;
    }
    $('#fav-list').html(favs.map(favouriteCard).join(''));
  }

  // Heqja nga të preferuarat (event delegation, sepse kartat krijohen me JS)
  $('#fav-list').on('click', '[data-remove]', function () {
    const id = String($(this).data('remove'));
    auth.setData('favourites', auth.getData('favourites', []).filter(function (f) { return f.id !== id; }));
    $(this).closest('.trail-card').fadeOut(250, function () {
      renderFavourites();
      // Butoni u fshi, prandaj fokusi kalon te titulli i listës
      $('#favs-title').trigger('focus');
    });
  });

  /* Planet dhe numërimi mbrapsht */
  let countdownTimer = null;

  function countdownParts(plan) {
    const start = ui.parseDate(plan.date);
    const time = (plan.start || '08:00').split(':').map(Number);
    start.setHours(time[0], time[1], 0, 0);

    const msLeft = start - new Date();
    if (msLeft <= 0) return null;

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
    $('#countdown').html(`
      <span class="countdown__units">
        <span>${parts.days}<small>${parts.days === 1 ? 'day' : 'days'}</small></span>
        <span>${parts.hours}<small>hours</small></span>
        <span>${parts.minutes}<small>min</small></span>
      </span>
    `);
  }

  function getPlans() {
    return auth.getData('plans', []).sort(function (a, b) { return a.date.localeCompare(b.date); });
  }

  function isUpcoming(plan) {
    return daysUntil(plan.date) >= 0;
  }

  function planTime(plan) {
    if (!plan.finish) return ui.escapeHtml(plan.start);
    return `${ui.escapeHtml(plan.start)}–${ui.escapeHtml(plan.finish)}`;
  }

  function renderPlannedKm() {
    const km = getPlans().filter(isUpcoming).reduce(function (sum, plan) {
      const trail = findTrail(plan.trailId);
      return trail ? sum + trail.distanceKm : sum;
    }, 0);
    $('#stat-km').text(Math.round(km));
  }

  function renderNextHike(plan) {
    clearInterval(countdownTimer);
    if (!plan) {
      $('#next-hike').html(emptyNote('No upcoming hikes. <a href="planner.html">Plan one now</a>.', 'div'));
      return;
    }

    const date = formatDate(plan.date, { weekday: 'long', day: 'numeric', month: 'long' });
    const people = Number(plan.people) || 1;
    $('#next-hike').html(`
      <div class="next-hike__card">
        <div>
          <h3>${ui.escapeHtml(plan.trailName)}</h3>
          <p>${date}, ${planTime(plan)} · ${people} ${people === 1 ? 'person' : 'people'}</p>
        </div>
        <p class="countdown" id="countdown" aria-live="off"></p>
      </div>
    `);
    // Përditësohet çdo 30 sekonda
    countdownTimer = setInterval(function () { renderCountdown(plan); }, 30000);
    renderCountdown(plan);
  }

  function planLabel(days) {
    if (days < 0) return 'Done';
    if (days === 0) return 'Today';
    if (days === 1) return 'In 1 day';
    return `In ${days} days`;
  }

  function planRow(plan) {
    const days = daysUntil(plan.date);
    const pastClass = days < 0 ? 'plan-row--past' : '';
    const date = formatDate(plan.date, { day: 'numeric', month: 'short', year: 'numeric' });
    return `
      <li class="plan-row ${pastClass}">
        <p><strong>${ui.escapeHtml(plan.trailName)}</strong><br>${date} · ${planTime(plan)}</p>
        <span class="tag">${planLabel(days)}</span>
      </li>
    `;
  }

  function renderPlans() {
    const plans = getPlans();
    const upcoming = plans.filter(isUpcoming);
    $('#stat-plans').text(upcoming.length);
    renderNextHike(upcoming[0]);

    if (plans.length > 0) {
      $('#plan-list').html(plans.map(planRow).join(''));
    } else {
      $('#plan-list').html(emptyNote('No saved plans yet.', 'li'));
    }
  }

  /* Review-t e mia */

  function getMyReviews() {
    const all = ui.getReviews();
    const mine = [];
    Object.keys(all).forEach(function (trailId) {
      all[trailId].forEach(function (r) {
        if (r.userId === user.id) {
          mine.push({ trailId: trailId, trailName: r.trailName || trailId, rating: r.rating, text: r.text });
        }
      });
    });
    return mine;
  }

  function reviewRow(r) {
    return `
      <li class="my-review">
        <p><strong><a href="trail.html?id=${encodeURIComponent(r.trailId)}">${ui.escapeHtml(r.trailName)}</a></strong> ·
          <span role="img" aria-label="${r.rating} out of 5 stars">${ui.stars(r.rating)}</span><br>
          ${ui.escapeHtml(r.text)}</p>
      </li>
    `;
  }

  function renderReviews() {
    const mine = getMyReviews();
    $('#stat-reviews').text(mine.length);
    if (mine.length > 0) {
      $('#my-reviews').html(mine.map(reviewRow).join(''));
    } else {
      $('#my-reviews').html(emptyNote("You haven't reviewed any trails yet.", 'li'));
    }
  }

  /* Ndryshimi i të dhënave */
  function fillForm() {
    $('#a-name').val(user.name);
    $('#a-email').val(user.email);
    $('#a-hometown').val(user.hometown);
    $('#a-level').val(user.level);
  }

  function showMessage(type, text) {
    $('#account-message')
      .removeClass('form-message--success form-message--error')
      .addClass(`form-message--${type}`)
      .text(text);
  }

  $('#account-form').on('submit', function (event) {
    event.preventDefault();
    const name = $('#a-name').val().trim();

    // I njëjti rregull si te Sign Up dhe Contact (js/forms.js)
    if (!forms.setError($('#a-name'), 'a-name-error', forms.nameError(name))) {
      $('#a-name').trigger('focus');
      showMessage('error', 'Please fix the name above.');
      return;
    }

    user = auth.updateProfile({ name: name, hometown: $('#a-hometown').val(), level: $('#a-level').val() });
    renderHead();
    // Përditëso edhe emrin/avatarin në header (main.js)
    $('.user-chip span:last-child').text(user.name.split(' ')[0]);
    $('.user-chip__avatar').text(auth.initials(user.name));

    showMessage('success', 'Saved.');
    setTimeout(function () { $('#account-message').text(''); }, 3000);
  });

  /* Dalja dhe fshirja e llogarisë */
  $('#logout-btn').on('click', function () {
    auth.logOut();
    location.href = 'index.html';
  });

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
    // Fshijmë edhe review-t e përdoruesit
    const all = ui.getReviews();
    Object.keys(all).forEach(function (trailId) {
      all[trailId] = all[trailId].filter(function (r) { return r.userId !== user.id; });
    });
    ui.saveReviews(all);

    auth.deleteAccount();
    location.href = 'index.html';
  });

  renderHead();
  fillForm();
  loadTrails();
  renderPlans();
  renderReviews();
});
