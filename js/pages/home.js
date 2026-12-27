$(function () {
  const api = window.PeakApi;
  const ui = window.PeakUI;
  const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

  if (!api || !ui) return;

  const $featured = $('#featured-list');

  function showFeatured(trails) {
    const cards = trails.slice(0, 4).map(function (trail) { return ui.renderTrailCard(trail); });
    $featured.html(cards.join('')).attr('aria-busy', 'false');
  }

  api.getTrails()
    .then(function (trails) {
      const featured = trails.filter(function (t) { return t.featured; });
      showFeatured(featured.length ? featured : trails);
    })
    .catch(function () {
      $featured
        .attr('aria-busy', 'false')
        .html('<p class="form-message">Trails could not be loaded. <a href="explore.html">Try the Explore page</a>.</p>');
    });

  const $osm = $('#stat-osm');

  api.getTrails().then(function (trails) { $('#stat-picks').text(trails.length); });

  api.getOsmRoutes()
    .then(function (routes) {
      countUp($osm, routes.length);
    })
    .catch(function () {
      $osm.text('Offline').attr('title', 'OpenStreetMap could not be reached right now.');
    });

  function countUp($el, target) {
    const steps = 20;
    let current = 0;
    function tick() {
      current += 1;
      $el.text(Math.round((target * current) / steps));
      if (current < steps) setTimeout(tick, 40);
    }
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      $el.text(target);
    } else {
      tick();
    }
  }

  api.getRegions()
    .then(function (regions) {
      const chips = regions.map(function (r) {
        const params = new URLSearchParams({ region: r.name });
        return '<li><a class="chip" href="explore.html?' + params.toString() + '">' +
          ui.escapeHtml(r.name) + ' <span aria-label="' + r.count + ' trails">(' + r.count + ')</span></a></li>';
      });
      $('#region-chips').html(chips.join(''));
    })
    .catch(function () {  });

  if (window.PeakMap) {
    const map = window.PeakMap.createKosovoMap('home-map');
    if (map) {
      api.getTrails().then(function (trails) { window.PeakMap.addTrailMarkers(map, trails); });
    }
  }

  const posts = Array.isArray(window.PP_POSTS) ? window.PP_POSTS : [];
  const latest = posts
    .slice()
    .sort(function (a, b) { return b.date.localeCompare(a.date); })
    .slice(0, 3);

  if (latest.length) {
    $('#home-posts').html(latest.map(ui.renderPostCard).join(''));
  } else {
    $('#home-posts').html('<p>No articles yet. <a href="blog.html">Visit the blog</a>.</p>');
  }

  $('#quick-search').on('submit', function (event) {
    event.preventDefault();
    const params = new URLSearchParams();
    const query = $('#qs-query').val().trim();
    const difficulty = $('#qs-difficulty').val();
    const maxKm = $('#qs-length').val();

    if (query) params.set('q', query);
    if (difficulty) params.set('difficulty', difficulty);
    if (maxKm) params.set('maxKm', maxKm);

    const search = params.toString();
    window.location.href = 'explore.html' + (search ? '?' + search : '');
  });

  const $newsForm = $('#newsletter-form');
  const $newsEmail = $('#newsletter-email');
  const $newsMessage = $('#newsletter-message');

  function newsMessage(type, text) {
    $newsMessage
      .removeClass('form-message--error form-message--success')
      .addClass(type ? 'form-message--' + type : '')
      .text(text);
  }

  $newsForm.on('submit', function (event) {
    event.preventDefault();
    const email = $newsEmail.val().trim();

    if (!email) {
      $newsEmail.attr('aria-invalid', 'true').trigger('focus');
      newsMessage('error', 'Please enter your email address.');
      return;
    }
    if (!EMAIL_RE.test(email)) {
      $newsEmail.attr('aria-invalid', 'true').trigger('focus');
      newsMessage('error', 'This email doesn\'t look right, e.g. name@example.com.');
      return;
    }

    $newsEmail.attr('aria-invalid', 'false');
    const $button = $newsForm.find('[type="submit"]').prop('disabled', true).text('Subscribing…');
    newsMessage('', 'Sending…');

    setTimeout(function () {
      newsMessage('success', 'Thanks! We\'ll send the next issue to ' + email + '.');
      $button.prop('disabled', false).text('Subscribe');
      $newsForm[0].reset();
    }, 900);
  });

  $newsEmail.on('input', function () {
    if ($newsEmail.attr('aria-invalid') === 'true') {
      $newsEmail.attr('aria-invalid', 'false');
      newsMessage('', '');
    }
  });
});
