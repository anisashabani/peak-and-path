/* =========================================================
   contact.js – Faqja Contact (Issue #37)
   - Skedat: kalimi mes dy formave, me klikim dhe me shigjeta
   - Forma "Send a message": validim me regex + numëruesi i shkronjave
   - Forma "Report a trail issue": shtigjet nga js/api.js,
     validim i datës, skedarit dhe telefonit, përmbledhja e raportit
   Përdor jQuery.
   ========================================================= */

$(function () {
  const api = window.PeakApi;
  const user = window.PeakAuth ? window.PeakAuth.currentUser() : null;

  /* ---------- Skedat ---------- */
  const $tabs = $('#contact-tabs [role="tab"]');

  function openTab($tab) {
    $tabs.each(function () {
      const selected = this === $tab[0];
      $(this).attr({ 'aria-selected': String(selected), tabindex: selected ? null : '-1' });
      $('#' + $(this).attr('aria-controls')).prop('hidden', !selected).toggleClass('is-entering', selected);
    });
  }

  $tabs.on('click', function () {
    openTab($(this));
  });

  // Shigjetat majtas/djathtas kalojnë te skeda tjetër (si te radio butonat)
  $tabs.on('keydown', function (event) {
    const index = $tabs.index(this);
    let next = null;
    if (event.key === 'ArrowRight') next = (index + 1) % $tabs.length;
    if (event.key === 'ArrowLeft') next = (index - 1 + $tabs.length) % $tabs.length;
    if (event.key === 'Home') next = 0;
    if (event.key === 'End') next = $tabs.length - 1;
    if (next === null) return;
    event.preventDefault();
    openTab($tabs.eq(next));
    $tabs.eq(next).trigger('focus');
  });

  // contact.html#report hap direkt formën e raportit
  if (window.location.hash === '#report') openTab($('#tab-report'));

  /* ---------- Rregullat (regex) ---------- */
  const NAME_RE = /^[\p{L}' -]{2,60}$/u;          // shkronja (edhe ë, ç), apostrof, hapësirë, vizë
  const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/; // diçka@diçka.domain
  const PHONE_RE = /^(\+383|0)4\d{7}$/;            // +383 44 123 456 ose 044 123 456 (pa hapësira)

  const MAX_PHOTO_MB = 5;
  const MAX_DAYS_AGO = 60;

  /* ---------- Ndihmës për gabimet ---------- */

  // Shfaq ose fshin gabimin e një fushe. Kthen true nëse fusha është në rregull.
  function setError($field, errorId, message) {
    $('#' + errorId).text(message || '');
    $field.attr('aria-invalid', message ? 'true' : 'false');
    return !message;
  }

  // Shfaq kutinë e rezultatit poshtë formës
  function showResult($box, type, html) {
    $box
      .removeClass('form-result--success form-result--error')
      .addClass('form-result--' + type)
      .html(html);
  }

  // Kthen tekstin si HTML të sigurt (që emri i përdoruesit të mos ekzekutohet si HTML)
  function escapeHtml(text) {
    return $('<div>').text(text).html();
  }

  /* =========================================================
     1. Forma "Send a message"
     ========================================================= */
  const $contactForm = $('#contact-form');
  const $message = $('#c-message');
  const $count = $('#c-message-count');
  const maxChars = Number($message.attr('maxlength')) || 500;

  // Numëruesi i shkronjave: përditësohet me çdo shkronjë
  function updateCount() {
    $count.text($message.val().length + ' / ' + maxChars);
  }
  $message.on('input', updateCount);

  // Nëse përdoruesi është i kyçur, emri dhe email-i plotësohen vetë
  function fillUser() {
    if (!user) return;
    $('#c-name').val(user.name);
    $('#c-email').val(user.email);
  }
  fillUser();

  function validateContact() {
    const name = $('#c-name').val().trim();
    const email = $('#c-email').val().trim();
    const subject = $('#c-subject').val();
    const text = $message.val().trim();

    const checks = [
      setError($('#c-name'), 'c-name-error',
        !name ? 'Please enter your name.' :
        !NAME_RE.test(name) ? 'Use letters only (at least 2).' : ''),
      setError($('#c-email'), 'c-email-error',
        !email ? 'Please enter your email.' :
        !EMAIL_RE.test(email) ? 'This email doesn\'t look right, e.g. name@example.com.' : ''),
      setError($('#c-subject'), 'c-subject-error',
        !subject ? 'Please choose a subject.' : ''),
      setError($message, 'c-message-error',
        text.length < 10 ? 'Your message needs at least 10 characters.' : '')
    ];

    // reduce: numëron sa kontrolle dështuan
    return checks.reduce(function (errors, ok) { return ok ? errors : errors + 1; }, 0);
  }

  $contactForm.on('submit', function (event) {
    event.preventDefault();
    const errors = validateContact();
    const $result = $('#contact-result');

    if (errors > 0) {
      showResult($result, 'error', '<p>Please fix ' + errors + (errors === 1 ? ' field' : ' fields') + ' above.</p>');
      $contactForm.find('[aria-invalid="true"]').first().trigger('focus');
      return;
    }

    const firstName = $('#c-name').val().trim().split(' ')[0];
    const copy = $('#c-copy').is(':checked') ? ' A copy is on its way to your inbox.' : '';
    showResult($result, 'success',
      '<h3>Thank you, ' + escapeHtml(firstName) + '!</h3>' +
      '<p>We got your message and will reply within 2 working days.' + copy + '</p>');

    this.reset();
    updateCount();
    fillUser();
  });

  /* =========================================================
     2. Forma "Report a trail issue"
     ========================================================= */
  const $reportForm = $('#report-form');
  const $trail = $('#r-trail');
  const $date = $('#r-date');
  let trails = [];

  // Shtigjet merren vetëm nga js/api.js (PeakApi.getTrails kthen Promise)
  function loadTrails() {
    if (!api) {
      $trail.prop('disabled', true).find('option').first().text('Trails are not available right now');
      return;
    }
    api.getTrails({ sort: 'name' })
      .then(function (list) {
        trails = list;
        // map: çdo shteg bëhet një <option>
        const options = list.map(function (t) { return $('<option>').val(t.id).text(t.name + ' (' + t.region + ')'); });
        $trail.append(options);
      })
      .catch(function () {
        $trail.prop('disabled', true).find('option').first().text('Trails could not be loaded');
      });
  }
  loadTrails();

  // Data në formatin YYYY-MM-DD që kërkon <input type="date">
  function toInputDate(date) {
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return date.getFullYear() + '-' + month + '-' + day;
  }

  // Sa ditë para sot është data e zgjedhur
  function daysAgo(value) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const picked = new Date(value + 'T00:00:00');
    return Math.round((today - picked) / 86400000);
  }

  // Kalendari nuk lejon data në të ardhmen apo më të vjetra se 60 ditë
  const minDate = new Date();
  minDate.setDate(minDate.getDate() - MAX_DAYS_AGO);
  $date.attr({ max: toInputDate(new Date()), min: toInputDate(minDate) });

  function validateReport() {
    const dateValue = $date.val();
    const file = $('#r-photo')[0].files[0];
    const details = $('#r-details').val().trim();
    const phone = $('#r-phone').val().replace(/\s+/g, ''); // heq hapësirat

    let dateError = '';
    if (!dateValue) dateError = 'Please choose a date.';
    else if (daysAgo(dateValue) < 0) dateError = 'The date can\'t be in the future.';
    else if (daysAgo(dateValue) > MAX_DAYS_AGO) dateError = 'Please report problems from the last ' + MAX_DAYS_AGO + ' days.';

    let fileError = '';
    if (file && !file.type.startsWith('image/')) fileError = 'The file must be an image (JPG, PNG…).';
    else if (file && file.size > MAX_PHOTO_MB * 1024 * 1024) fileError = 'The image must be smaller than ' + MAX_PHOTO_MB + ' MB.';

    const checks = [
      setError($trail, 'r-trail-error', !$trail.val() ? 'Please choose a trail.' : ''),
      setError($('input[name="issue"]'), 'r-issue-error',
        !$('input[name="issue"]:checked').length ? 'Please choose what the problem is.' : ''),
      setError($date, 'r-date-error', dateError),
      setError($('#r-photo'), 'r-photo-error', fileError),
      setError($('#r-details'), 'r-details-error',
        details.length < 10 ? 'Please describe the problem in at least 10 characters.' : ''),
      setError($('#r-phone'), 'r-phone-error',
        phone && !PHONE_RE.test(phone) ? 'Use a Kosovo number, e.g. +383 44 123 456.' : '')
    ];

    // filter: mbajmë vetëm kontrollet që dështuan
    return checks.filter(function (ok) { return !ok; }).length;
  }

  $reportForm.on('submit', function (event) {
    event.preventDefault();
    const errors = validateReport();
    const $result = $('#report-result');

    if (errors > 0) {
      showResult($result, 'error', '<p>Please fix ' + errors + (errors === 1 ? ' field' : ' fields') + ' above.</p>');
      $reportForm.find('[aria-invalid="true"]').first().trigger('focus');
      return;
    }

    // Përmbledhja e raportit
    const trail = trails.find(function (t) { return t.id === $trail.val(); });
    const issue = $('input[name="issue"]:checked').parent().text().trim();
    const dateValue = $date.val();
    const when = new Date(dateValue + 'T00:00:00').toLocaleDateString('en-GB', {
      day: 'numeric', month: 'long', year: 'numeric'
    });
    const ago = daysAgo(dateValue);
    const agoText = ago === 0 ? 'today' : ago === 1 ? 'yesterday' : ago + ' days ago';
    const file = $('#r-photo')[0].files[0];
    const photo = file ? escapeHtml(file.name) + ' (' + Math.round(file.size / 1024) + ' KB)' : 'No photo';

    showResult($result, 'success',
      '<h3>Report received, thank you!</h3>' +
      '<p><strong>Trail:</strong> ' + escapeHtml(trail ? trail.name : $trail.val()) + '<br>' +
      '<strong>Problem:</strong> ' + escapeHtml(issue) + '<br>' +
      '<strong>Seen on:</strong> ' + when + ' (' + agoText + ')<br>' +
      '<strong>Photo:</strong> ' + photo + '</p>');

    this.reset();
  });
});
