/* =========================================================
   contact.js – Faqja Contact
   - Skedat: kalimi mes dy formave, me klikim dhe me tastierë
   - Forma "Send a message": validimi dhe numëruesi i shkronjave
   - Forma "Report a trail issue": shtigjet nga js/api.js,
     validimi dhe përmbledhja e raportit
   Përdor jQuery.
   ========================================================= */

$(function () {
  const ui = window.PeakUI;
  const forms = window.PeakForms;
  const user = window.PeakAuth.currentUser();

  const MAX_PHOTO_MB = 5;
  const MAX_DAYS_AGO = 60;
  const MS_PER_DAY = 24 * 60 * 60 * 1000;

  /* ---------- Skedat ---------- */
  const $tabs = $('#contact-tabs [role="tab"]');

  function openTab($tab) {
    // Së pari mbyllen të dyja, pastaj hapet e zgjedhura
    $tabs.attr({ 'aria-selected': 'false', tabindex: '-1' });
    $('#panel-message, #report').prop('hidden', true).removeClass('is-entering');

    $tab.attr({ 'aria-selected': 'true', tabindex: '0' });
    $('#' + $tab.attr('aria-controls')).prop('hidden', false).addClass('is-entering');
  }

  $tabs.on('click', function () {
    openTab($(this));
  });

  // Me tastierë: shigjetat kalojnë te skeda tjetër, Home te e para, End te e fundit
  $tabs.on('keydown', function (event) {
    let $next = null;
    if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') $next = $(this).siblings();
    if (event.key === 'Home') $next = $tabs.eq(0);
    if (event.key === 'End') $next = $tabs.eq(1);
    if ($next === null) return;

    event.preventDefault();
    openTab($next);
    $next.focus();
  });

  // contact.html#report hap direkt formën e raportit
  if (window.location.hash === '#report') openTab($('#tab-report'));

  /* ---------- Të përbashkëta për të dy format ---------- */

  // checks është varg me true/false: numërojmë sa kontrolle dështuan
  function countErrors(checks) {
    return checks.filter(function (ok) { return !ok; }).length;
  }

  // Përmbledhja e gabimeve poshtë formës, dhe fokusi te gabimi i parë
  function showErrorSummary($form, $result, errors) {
    const word = errors === 1 ? ' field' : ' fields';
    forms.showResult($result, 'error', 'Please fix ' + errors + word + ' above.');
    $form.find('[aria-invalid="true"]').first().focus();
  }

  /* =========================================================
     1. Forma "Send a message"
     ========================================================= */
  const $contactForm = $('#contact-form');
  const $message = $('#c-message');

  // Numëruesi i shkronjave: përditësohet me çdo shkronjë
  function updateCount() {
    $('#c-message-count').text($message.val().length + ' / ' + $message.attr('maxlength'));
  }
  $message.on('input', updateCount);

  // Nëse përdoruesi është i kyçur, emri dhe email-i plotësohen vetë
  function fillUser() {
    if (!user) return;
    $('#c-name').val(user.name);
    $('#c-email').val(user.email);
  }
  fillUser();

  // Kthen numrin e gabimeve
  function validateContact() {
    let subjectError = '';
    if ($('#c-subject').val() === '') subjectError = 'Please choose a subject.';

    let messageError = '';
    if ($message.val().trim().length < 10) messageError = 'Your message needs at least 10 characters.';

    return countErrors([
      forms.setError($('#c-name'), 'c-name-error', forms.nameError($('#c-name').val().trim())),
      forms.setError($('#c-email'), 'c-email-error', forms.emailError($('#c-email').val().trim())),
      forms.setError($('#c-subject'), 'c-subject-error', subjectError),
      forms.setError($message, 'c-message-error', messageError)
    ]);
  }

  $contactForm.on('submit', function (event) {
    event.preventDefault();
    const $result = $('#contact-result');
    const errors = validateContact();
    if (errors > 0) {
      showErrorSummary($contactForm, $result, errors);
      return;
    }

    const firstName = $('#c-name').val().trim().split(' ')[0];
    let copyText = '';
    if ($('#c-copy').is(':checked')) copyText = ' A copy is on its way to your inbox.';

    // Këtu duhet HTML, prandaj emri kalon nëpër escapeHtml
    forms.showResult($result, 'success', '');
    $result.html(
      '<h3>Thank you, ' + ui.escapeHtml(firstName) + '!</h3>' +
      '<p>We got your message and will reply within 2 working days.' + copyText + '</p>');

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

  // Çdo shteg bëhet një <option> te lista
  window.PeakApi.getTrails({ sort: 'name' })
    .then(function (trails) {
      trails.forEach(function (trail) {
        $trail.append($('<option>', { value: trail.id, text: trail.name + ' (' + trail.region + ')' }));
      });
    })
    .catch(function () {
      $trail.prop('disabled', true).find('option').first().text('Trails could not be loaded');
    });

  // Problemi i zgjedhur merr klasën is-selected (stili te contact.css)
  $('input[name="issue"]').on('change', function () {
    $('.choice').removeClass('is-selected');
    $(this).parent().addClass('is-selected');
  });

  // Kalendari lejon vetëm datat nga 60 ditë më parë deri sot
  const today = ui.today();
  const oldest = new Date(today.getFullYear(), today.getMonth(), today.getDate() - MAX_DAYS_AGO);
  $date.attr({ min: ui.toIsoDate(oldest), max: ui.toIsoDate(today) });

  // Sa ditë para sot është data e zgjedhur
  function daysAgo(isoDate) {
    return Math.round((ui.today() - ui.parseDate(isoDate)) / MS_PER_DAY);
  }

  function dateError(isoDate) {
    if (isoDate === '') return 'Please choose a date.';
    if (daysAgo(isoDate) < 0) return 'The date can\'t be in the future.';
    if (daysAgo(isoDate) > MAX_DAYS_AGO) return 'Please report problems from the last ' + MAX_DAYS_AGO + ' days.';
    return '';
  }

  // Fotoja s'është e detyrueshme: file është undefined kur s'është zgjedhur
  function photoError(file) {
    if (!file) return '';
    if (!file.type.includes('image/')) return 'The file must be an image (JPG, PNG…).';
    if (file.size > MAX_PHOTO_MB * 1024 * 1024) return 'The image must be smaller than ' + MAX_PHOTO_MB + ' MB.';
    return '';
  }

  // Numër i Kosovës: +383 ose 0, pastaj 8 shifra që nisin me 4
  function isKosovoPhone(phone) {
    let digits = '';
    if (phone.slice(0, 4) === '+383') digits = phone.slice(4);
    else if (phone.charAt(0) === '0') digits = phone.slice(1);

    if (digits.length !== 8 || digits.charAt(0) !== '4') return false;
    for (const char of digits) {
      if (!forms.hasNumber(char)) return false;
    }
    return true;
  }

  // Kthen numrin e gabimeve
  function validateReport() {
    const phone = $('#r-phone').val().split(' ').join(''); // pa hapësira

    let trailError = '';
    if (!$trail.val()) trailError = 'Please choose a trail.';

    let issueError = '';
    if ($('input[name="issue"]:checked').length === 0) issueError = 'Please choose what the problem is.';

    let detailsError = '';
    if ($('#r-details').val().trim().length < 10) detailsError = 'Please describe the problem in at least 10 characters.';

    let phoneError = '';
    if (phone !== '' && !isKosovoPhone(phone)) phoneError = 'Use a Kosovo number, e.g. +383 44 123 456.';

    return countErrors([
      forms.setError($trail, 'r-trail-error', trailError),
      forms.setError($('input[name="issue"]'), 'r-issue-error', issueError),
      forms.setError($date, 'r-date-error', dateError($date.val())),
      forms.setError($('#r-photo'), 'r-photo-error', photoError($('#r-photo')[0].files[0])),
      forms.setError($('#r-details'), 'r-details-error', detailsError),
      forms.setError($('#r-phone'), 'r-phone-error', phoneError)
    ]);
  }

  // "today", "yesterday" ose "5 days ago"
  function agoText(days) {
    if (days === 0) return 'today';
    if (days === 1) return 'yesterday';
    return days + ' days ago';
  }

  $reportForm.on('submit', function (event) {
    event.preventDefault();
    const $result = $('#report-result');
    const errors = validateReport();
    if (errors > 0) {
      showErrorSummary($reportForm, $result, errors);
      return;
    }

    // Përmbledhja e raportit
    const trailName = $trail.find('option:selected').text();
    const issue = $('input[name="issue"]:checked').parent().text().trim();
    const date = $date.val();
    const file = $('#r-photo')[0].files[0];
    let photo = 'No photo';
    if (file) photo = file.name + ' (' + Math.round(file.size / 1024) + ' KB)';

    forms.showResult($result, 'success', '');
    $result.html(
      '<h3>Report received, thank you!</h3>' +
      '<p><strong>Trail:</strong> ' + ui.escapeHtml(trailName) + '<br>' +
      '<strong>Problem:</strong> ' + ui.escapeHtml(issue) + '<br>' +
      '<strong>Seen on:</strong> ' + ui.formatLongDate(date) + ' (' + agoText(daysAgo(date)) + ')<br>' +
      '<strong>Photo:</strong> ' + ui.escapeHtml(photo) + '</p>');

    this.reset();
    $('.choice').removeClass('is-selected');
  });
});
