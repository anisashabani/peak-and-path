$(function () {
  const api = window.PeakApi;
  const ui = window.PeakUI;
  const auth = window.PeakAuth;

  const $form = $('#planner-form');
  const $trail = $('#pl-trail');
  const $date = $('#pl-date');
  const $start = $('#pl-start');
  const $people = $('#pl-people');
  const $breaks = $('#pl-breaks');
  const $notes = $('#pl-notes');
  const $result = $('#planner-result');

  const DRAFT_KEY = 'pp-planner-draft';
  const MAX_MONTHS = 6;
  const SUNSET_BY_MONTH = ['16:30', '17:10', '17:50', '19:30', '20:05', '20:25',
    '20:20', '19:45', '18:55', '18:00', '16:20', '16:05'];

  let trails = [];
  let forecast = null;
  let forecastFor = '';
  let map = null;
  let marker = null;

  if (!api || !ui) {
    $trail.prop('disabled', true).find('option').first().text('Trails are not available right now');
    return;
  }

  function toMinutes(time) {
    const parts = String(time || '').split(':').map(Number);
    return parts.length === 2 && !isNaN(parts[0]) && !isNaN(parts[1]) ? parts[0] * 60 + parts[1] : null;
  }

  function toClock(minutes) {
    const m = ((Math.round(minutes) % 1440) + 1440) % 1440;
    return String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');
  }

  const parseDate = ui.parseDate;
  const today = ui.today;
  const isoDate = ui.toIsoDate;

  function lastAllowedDate() {
    const d = today();
    d.setMonth(d.getMonth() + MAX_MONTHS);
    return d;
  }

  $date.attr({ min: isoDate(today()), max: isoDate(lastAllowedDate()) });

  function addOption(t) {
    $('<option>').val(t.id)
      .text(t.name + ' · ' + ui.difficultyLabel(t.difficulty) + ' · ' + t.distanceKm + ' km')
      .appendTo($trail);
  }

  function toPlannerTrail(route) {
    const points = (route.segments || []).reduce(function (all, seg) { return all.concat(seg); }, []);
    return api.getElevationProfile(points)
      .catch(function () { return null; })
      .then(function (profile) {
        return {
          id: route.id,
          name: route.name,
          difficulty: route.difficulty,
          distanceKm: route.distanceKm,
          elevationGainM: profile ? profile.gainM : null,
          maxAltitudeM: profile ? profile.maxM : 0,
          durationMin: api.estimateMinutes(route.distanceKm, profile ? profile.gainM : 0),
          type: route.roundtrip ? 'loop' : 'point-to-point',
          municipality: '',
          gear: [],
          start: route.start
        };
      });
  }

  function selectedPace() {
    return Number($form.find('input[name="pace"]:checked').val()) || 1;
  }

  function buildPlan(trail) {
    const pace = selectedPace();
    const people = Math.min(20, Math.max(1, parseInt($people.val(), 10) || 1));
    const moving = Math.round(trail.durationMin * pace);
    const breakMin = $breaks.is(':checked') ? Math.floor(moving / 60) * 10 : 0;
    const startMin = toMinutes($start.val());
    const finishMin = startMin === null ? null : startMin + moving + breakMin;
    const hours = (moving + breakMin) / 60;
    const water = Math.ceil(hours * 0.5 * people * 2) / 2;

    return {
      trail: trail,
      date: $date.val(),
      start: $start.val(),
      startMin: startMin,
      finishMin: finishMin,
      moving: moving,
      breakMin: breakMin,
      pace: pace,
      people: people,
      water: water
    };
  }

  function timelineSteps(plan) {
    const t = plan.trail;
    const total = plan.finishMin - plan.startMin;
    const steps = [{ at: plan.startMin, text: 'Start at the trailhead' + (t.municipality ? ' (' + t.municipality + ')' : '') }];

    if (t.type === 'out-and-back') {
      steps.push({ at: plan.startMin + total * 0.5, text: 'Highest point, ' + ui.formatMeters(t.maxAltitudeM) + '. Turn back here.' });
    } else {
      steps.push({ at: plan.startMin + total * 0.5, text: 'Halfway: good place for lunch' });
    }
    if (plan.breakMin) {
      steps.push({ at: plan.startMin + 60, text: 'First break (10 min)' });
    }
    steps.push({ at: plan.finishMin, text: t.type === 'point-to-point' ? 'End of the trail' : 'Back at the trailhead' });
    return steps.sort(function (a, b) { return a.at - b.at; });
  }

  function dayForecast(plan) {
    if (!forecast || forecastFor !== plan.trail.id) return null;
    return forecast.days.find(function (d) { return d.date === plan.date; }) || null;
  }

  function sunsetFor(plan) {
    const day = dayForecast(plan);
    if (day && day.sunset) return { time: day.sunset, exact: true };
    const date = parseDate(plan.date) || today();
    return { time: SUNSET_BY_MONTH[date.getMonth()], exact: false };
  }

  function packingList(plan) {
    const items = new Set(['Hiking boots', 'Water (' + plan.water + ' L for the group)', 'Snacks', 'First aid kit', 'Charged phone']);
    (plan.trail.gear || [])
      .filter(function (g) { return !/water/i.test(g); })
      .forEach(function (g) { items.add(g); });

    const day = dayForecast(plan);
    if (day) {
      if (day.rainChance >= 40) items.add('Rain jacket');
      if (day.minC <= 8) items.add('Warm layer');
      if (day.maxC >= 25) { items.add('Sun hat'); items.add('Sunscreen'); }
    }
    if (plan.trail.maxAltitudeM >= 2000) items.add('Windproof jacket');

    const sunset = toMinutes(sunsetFor(plan).time);
    if (plan.finishMin !== null && plan.finishMin > sunset - 60) items.add('Head torch');
    return Array.from(items);
  }

  function renderPlan() {
    const trail = trails.find(function (t) { return t.id === $trail.val(); });
    if (!trail) {
      $('#plan-output').prop('hidden', true);
      $('#plan-empty').prop('hidden', false);
      return;
    }

    const plan = buildPlan(trail);
    $('#plan-empty').prop('hidden', true);
    $('#plan-output').prop('hidden', false);

    const date = parseDate(plan.date);
    $('#plan-date-text').text(date ? ui.formatLongDate(plan.date) : 'Pick a date');
    $('#plan-trail-name').text(trail.name);
    $('#plan-badge').html(ui.difficultyBadge(trail.difficulty));

    $('#fact-moving').text(ui.formatDuration(plan.moving) + (plan.breakMin ? ' + ' + ui.formatDuration(plan.breakMin) + ' breaks' : ''));
    $('#fact-finish').text(plan.finishMin === null ? '–' : toClock(plan.finishMin));
    $('#fact-water').text(plan.water + ' L');
    $('#fact-distance').text(trail.distanceKm + ' km' + (trail.elevationGainM === null ? '' : ' · ' + ui.formatMeters(trail.elevationGainM) + ' up'));

    renderTimeline(plan);
    renderWeather(plan);
    renderChecklist(plan);
    showOnMap(trail);
    loadWeather(trail);
  }

  function daylightText(plan) {
    const sunset = sunsetFor(plan);
    const margin = toMinutes(sunset.time) - plan.finishMin;
    const about = sunset.exact ? '' : 'about ';

    if (margin < 0) {
      return 'Warning: you would finish after sunset (' + about + sunset.time + '). Start earlier or pick a shorter trail.';
    }
    if (margin < 30) {
      return 'Tight: sunset is at ' + about + sunset.time + ', only ' + margin + ' min after you finish. Take a head torch.';
    }
    if (plan.startMin < 6 * 60) {
      return 'Early start: it may still be dark. Take a head torch.';
    }
    return 'Daylight is fine: sunset is at ' + about + sunset.time + '.';
  }

  function renderTimeline(plan) {
    const $list = $('#plan-timeline').empty();
    let $note = $('#plan-daylight');
    if (!$note.length) $note = $('<p id="plan-daylight" role="note"></p>').insertAfter($list);
    if (plan.startMin === null) {
      $list.append('<li>Choose a start time to see your day.</li>');
      $note.text('');
      return;
    }
    timelineSteps(plan).forEach(function (step) {
      $('<li>').append($('<strong>').text(toClock(step.at)), ' ', document.createTextNode(step.text)).appendTo($list);
    });

    $note.text(daylightText(plan));
  }

  function renderWeather(plan) {
    const $box = $('#plan-weather');
    if (!forecast || forecastFor !== plan.trail.id) {
      $box.html('<p>Loading the forecast…</p>');
      return;
    }
    const cards = forecast.days.map(function (d) {
      return '<div class="weather-day' + (d.date === plan.date ? ' is-selected' : '') + '">' +
        '<strong>' + ui.escapeHtml(ui.formatDay(d.date)) + '</strong>' +
        '<span aria-hidden="true">' + d.weather.icon + '</span> ' + ui.escapeHtml(d.weather.text) +
        '<br>' + d.minC + '° / ' + d.maxC + '° · ' + d.rainChance + '% rain</div>';
    });
    const note = dayForecast(plan) || !plan.date
      ? ''
      : '<p>Your date is more than 7 days away. The forecast appears a week before the hike.</p>';
    $box.html(note + '<div class="weather-days">' + cards.join('') + '</div>');
  }

  function renderChecklist(plan) {
    const $list = $('#plan-checklist').empty();
    packingList(plan).forEach(function (item, i) {
      const id = 'pack-' + i;
      $('<li>').append(
        $('<label>').attr('for', id).append(
          $('<input type="checkbox">').attr('id', id),
          $('<span>').text(item)
        )
      ).appendTo($list);
    });
  }

  function showOnMap(trail) {
    if (!window.PeakMap || !trail.start) return;
    const point = [trail.start.lat, trail.start.lng];
    if (!map) {
      map = window.PeakMap.createKosovoMap('plan-map', { center: point, zoom: 12 });
      if (!map) return;
      marker = L.marker(point, { title: trail.name }).addTo(map);
    } else {
      map.setView(point, 12);
      marker.setLatLng(point);
      map.invalidateSize();
    }
    marker.bindPopup('Trailhead: ' + ui.escapeHtml(trail.name));
  }

  function loadWeather(trail) {
    if (forecastFor === trail.id || !trail.start) return;
    forecastFor = trail.id;
    forecast = null;
    api.getWeather(trail.start.lat, trail.start.lng)
      .then(function (data) {
        if (forecastFor !== trail.id) return;
        forecast = data;
        renderPlan();
      })
      .catch(function (error) {
        if (forecastFor !== trail.id) return;
        $('#plan-weather').html('<p>' + ui.escapeHtml(error.message) + '</p>');
        forecastFor = '';
      });
  }

  function setError($field, message) {
    $('#' + $field.attr('id') + '-error').text(message || '');
    $field.attr('aria-invalid', message ? 'true' : 'false');
    return !message;
  }

  function validate() {
    const date = parseDate($date.val());
    const people = Number($people.val());
    const start = toMinutes($start.val());
    const now = new Date();
    const nowMinutes = now.getHours() * 60 + now.getMinutes();
    const isPast = $date.val() === isoDate(now) && start < nowMinutes;
    const checks = [
      setError($trail, $trail.val() ? '' : 'Please choose a trail.'),
      setError($date,
        !date ? 'Please choose a date.' :
          date < today() ? 'This date is in the past.' :
            date > lastAllowedDate() ? 'Please choose a date within the next 6 months.' : ''),
      setError($start,
        start === null ? 'Please choose a start time.' :
          isPast ? 'This time has already passed today.' : ''),
      setError($people,
        !Number.isInteger(people) || people < 1 || people > 20 ? 'Enter a number from 1 to 20.' : '')
    ];
    return checks.every(Boolean);
  }

  function showResult(type, html) {
    $result.removeClass('form-result--success form-result--error').addClass(type ? 'form-result--' + type : '').html(html);
  }

  function chooseTrail(trail, message) {
    $trail.val(trail.id);
    setError($trail, '');
    renderPlan();
    showResult(message ? 'success' : '', message || '');
  }

  function selectTrail(id, message) {
    const before = $trail.val();
    const known = trails.find(function (t) { return t.id === id; });

    if (known) {
      chooseTrail(known, message);
      return;
    }
    if (!id.startsWith('osm-')) {
      showResult('error', "We couldn't find that trail. Please choose one from the list.");
      return;
    }

    showResult('', 'Loading the route…');
    api.getAnyTrail(id)
      .then(function (route) {
        if (!route) throw new Error("We couldn't find that route on OpenStreetMap. Please choose a trail from the list.");
        return toPlannerTrail(route);
      })
      .then(function (trail) {
        const added = trails.find(function (t) { return t.id === trail.id; });
        if (!added) {
          trails.push(trail);
          addOption(trail);
        }
        if ($trail.val() !== before) {
          showResult('', '');
          return;
        }
        chooseTrail(trail, message);
      })
      .catch(function (error) {
        showResult('error', ui.escapeHtml(error.message));
      });
  }

  function savedPlans() {
    return auth ? auth.getData('plans', []) : [];
  }

  function renderSaved() {
    const $box = $('#saved-plans');
    if (!auth || !auth.currentUser()) {
      $box.html('<p><a href="login.html?next=planner.html">Log in</a> to save plans and see them here.</p>');
      return;
    }
    const plans = savedPlans().slice().sort(function (a, b) { return (a.date + a.start).localeCompare(b.date + b.start); });
    if (!plans.length) {
      $box.html('<p>No saved plans yet. Fill in the form and press "Save plan".</p>');
      return;
    }
    const items = plans.map(function (p) {
      const past = parseDate(p.date) < today();
      return '<li class="saved-plan">' +
        '<h3>' + ui.escapeHtml(p.trailName) + '</h3>' +
        '<p>' + ui.formatLongDate(p.date) + ', ' + ui.escapeHtml(p.start) + '–' + ui.escapeHtml(p.finish) +
        ' · ' + p.people + (p.people === 1 ? ' person' : ' people') + (past ? ' · past' : '') + '</p>' +
        (p.notes ? '<p>' + ui.escapeHtml(p.notes) + '</p>' : '') +
        '<div class="planner__actions">' +
        '<button class="btn-pp btn-pp--ghost btn-pp--small" type="button" data-open="' + ui.escapeHtml(p.id) + '">Open</button>' +
        '<button class="btn-pp btn-pp--ghost btn-pp--small" type="button" data-delete="' + ui.escapeHtml(p.id) + '">Delete</button>' +
        '</div></li>';
    });
    $box.html('<ul class="plan-list">' + items.join('') + '</ul>');
  }

  function fillForm(plan) {
    $date.val(plan.date);
    $start.val(plan.start);
    $people.val(plan.people);
    $breaks.prop('checked', plan.breaks !== false);
    $notes.val(plan.notes || '');
    $form.find('input[name="pace"][value="' + plan.pace + '"]').prop('checked', true);
  }

  $('#saved-plans').on('click', '[data-open]', function () {
    const id = String($(this).data('open'));
    const plan = savedPlans().find(function (p) { return p.id === id; });
    if (!plan) return;
    fillForm(plan);
    selectTrail(plan.trailId, 'Plan opened. Change anything and save it again as a new plan.');
    $form[0].scrollIntoView({ behavior: 'smooth', block: 'start' });
    $trail.trigger('focus');
  });

  $('#saved-plans').on('click', '[data-delete]', function () {
    const $btn = $(this);
    if ($btn.attr('data-confirm') !== 'yes') {
      $btn.attr('data-confirm', 'yes').text('Sure? Delete');
      setTimeout(function () { $btn.removeAttr('data-confirm').text('Delete'); }, 4000);
      return;
    }
    const id = String($btn.data('delete'));
    auth.setData('plans', savedPlans().filter(function (p) { return p.id !== id; }));
    $btn.closest('.saved-plan').fadeOut(250, renderSaved);
  });

  $form.on('input change', 'select, input', function () {
    if ($(this).attr('aria-invalid') === 'true') setError($(this), '');
    renderPlan();
  });

  function createSavedPlan(trail) {
    const plan = buildPlan(trail);

    return {
      id: 'plan-' + Date.now().toString(36),
      trailId: trail.id,
      trailName: trail.name,
      date: plan.date,
      start: plan.start,
      finish: toClock(plan.finishMin),
      pace: String(plan.pace),
      people: plan.people,
      breaks: $breaks.is(':checked'),
      notes: $notes.val().trim(),
      createdAt: new Date().toISOString()
    };
  }

  $form.on('submit', function (event) {
    event.preventDefault();
    if (!validate()) {
      $form.find('[aria-invalid="true"]').first().trigger('focus');
      showResult('error', 'Please fix the highlighted fields.');
      return;
    }
    if (!auth || !auth.currentUser()) {
      showResult('error', 'Your plan is ready, but you need to <a href="login.html?next=planner.html">log in</a> to save it.');
      return;
    }

    const trail = trails.find(function (t) { return t.id === $trail.val(); });
    const saved = createSavedPlan(trail);

    if (!auth.setData('plans', savedPlans().concat(saved))) {
      showResult('error', 'Your browser is blocking storage, so the plan could not be saved.');
      return;
    }
    showResult('success', 'Saved! ' + ui.escapeHtml(trail.name) + ' on ' + ui.formatLongDate(saved.date) +
      '. You\'ll also find it on <a href="profile.html">your profile</a>.');
    renderSaved();

    const $button = $form.find('[type="submit"]');
    $button.prop('disabled', true);
    setTimeout(function () { $button.prop('disabled', false); }, 1000);
  });

  function saveDraft() {
    const draft = {
      trailId: $trail.val(),
      date: $date.val(),
      start: $start.val(),
      people: $people.val(),
      breaks: $breaks.is(':checked'),
      notes: $notes.val(),
      pace: $form.find('input[name="pace"]:checked').val()
    };
    sessionStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
  }

  function openDraft() {
    try {
      const draft = JSON.parse(sessionStorage.getItem(DRAFT_KEY));
      sessionStorage.removeItem(DRAFT_KEY);
      if (!draft) return '';
      fillForm(draft);
      return draft.trailId;
    } catch (error) {
      return '';
    }
  }

  $(document).on('click', 'a[href^="login.html"]', saveDraft);

  $form.on('reset', function () {
    setTimeout(function () {
      $form.find('[aria-invalid]').each(function () { setError($(this), ''); });
      $result.removeClass('form-result--success form-result--error').empty();
      renderPlan();
    }, 0);
  });

  api.getTrails({ sort: 'name' })
    .then(function (list) {
      trails = list;
      list.forEach(addOption);

      const params = new URLSearchParams(window.location.search);
      const draftTrail = openDraft();
      const wanted = params.get('trail') || params.get('id') || draftTrail;
      if (wanted) selectTrail(wanted);
    })
    .catch(function () {
      $trail.prop('disabled', true).find('option').first().text('Trails could not be loaded');
    });

  renderSaved();
});
