/* =========================================================
   signup.js – Faqja Sign Up (Issue #37)
   - Fuqia e fjalëkalimit live (shiriti + lista e rregullave)
   - Validim i formës, butoni Show/Hide
   - Regjistrimi me PeakAuth.signUp (js/auth.js)
   Përdor jQuery.
   ========================================================= */

$(function () {
  const auth = window.PeakAuth;
  const NAME_RE = /^[\p{L}' -]{2,60}$/u;
  const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

  // Rregullat e fjalëkalimit. "id" përputhet me data-rule te <li> në signup.html
  const RULES = [
    { id: 'length', test: function (p) { return p.length >= 8; } },
    { id: 'upper', test: function (p) { return /[A-Z]/.test(p); } },
    { id: 'number', test: function (p) { return /\d/.test(p); } },
    { id: 'symbol', test: function (p) { return /[^A-Za-z0-9\s]/.test(p); } }
  ];

  // I njëjti ridrejtim i sigurt si te login.js
  function safeNext() {
    const next = new URLSearchParams(location.search).get('next') || '';
    return /^[\w-]+\.html(\?[\w=&%.-]*)?$/.test(next) ? next : 'profile.html';
  }

  function setError($field, errorId, message) {
    $('#' + errorId).text(message || '');
    $field.attr('aria-invalid', message ? 'true' : 'false');
    return !message;
  }

  function showResult(type, text) {
    $('#signup-result')
      .removeClass('form-result--success form-result--error')
      .addClass('form-result--' + type)
      .text(text);
  }

  /* ---------- Show / Hide fjalëkalimin ---------- */
  $('.password-toggle').on('click', function () {
    const $btn = $(this);
    const $input = $('#' + $btn.attr('aria-controls'));
    const show = $input.attr('type') === 'password';
    $input.attr('type', show ? 'text' : 'password');
    $btn.attr({ 'aria-pressed': String(show), 'aria-label': show ? 'Hide password' : 'Show password' })
      .text(show ? 'Hide' : 'Show');
  });

  /* ---------- Fuqia e fjalëkalimit (live) ---------- */
  const $password = $('#s-password');
  const $bar = $('#strength-bar');

  // Kthen listën e rregullave që i plotëson fjalëkalimi
  function metRules(password) {
    return RULES.filter(function (rule) { return rule.test(password); });
  }

  function updateStrength() {
    const password = $password.val();
    const met = metRules(password);

    // Shëno çdo rregull si të plotësuar ose jo
    RULES.forEach(function (rule) {
      const done = met.some(function (m) { return m.id === rule.id; });
      $('#s-password-rules [data-rule="' + rule.id + '"]').toggleClass('is-met', done);
    });

    // Shiriti: 25% për çdo rregull; ngjyra sipas numrit të rregullave
    const level = met.length <= 2 ? 'is-weak' : met.length === 3 ? 'is-ok' : 'is-strong';
    $bar
      .css('width', password ? (met.length / RULES.length) * 100 + '%' : '0')
      .removeClass('is-weak is-ok is-strong')
      .addClass(password ? level : '');
  }
  $password.on('input', updateStrength);

  /* ---------- Nëse je tashmë i kyçur ---------- */
  const current = auth.currentUser();
  if (current) {
    $('#already')
      .prop('hidden', false)
      .addClass('form-result form-result--success')
      .html('<p>You\'re already logged in as <strong></strong>. <a href="profile.html">Go to your profile</a></p>')
      .find('strong').text(current.name);
  }

  /* ---------- Dërgimi i formës ---------- */
  function validate() {
    const name = $('#s-name').val().trim();
    const email = $('#s-email').val().trim();
    const password = $password.val();
    const confirm = $('#s-confirm').val();
    const missing = RULES.length - metRules(password).length;

    const checks = [
      setError($('#s-name'), 's-name-error',
        !name ? 'Please enter your name.' :
        !NAME_RE.test(name) ? 'Use letters only (at least 2).' : ''),
      setError($('#s-email'), 's-email-error',
        !email ? 'Please enter your email.' :
        !EMAIL_RE.test(email) ? 'This email doesn\'t look right, e.g. name@example.com.' : ''),
      setError($password, 's-password-error',
        !password ? 'Please choose a password.' :
        missing > 0 ? 'Your password still misses ' + missing + (missing === 1 ? ' rule' : ' rules') + ' from the list.' : ''),
      setError($('#s-confirm'), 's-confirm-error',
        !confirm ? 'Please type your password again.' :
        confirm !== password ? 'The passwords don\'t match.' : ''),
      setError($('#s-terms'), 's-terms-error',
        !$('#s-terms').is(':checked') ? 'Please tick this box to continue.' : '')
    ];

    return checks.every(Boolean);
  }

  $('#signup-form').on('submit', function (event) {
    event.preventDefault();
    if (!validate()) {
      $(this).find('[aria-invalid="true"]').first().trigger('focus');
      return;
    }

    const $submit = $(this).find('[type="submit"]').prop('disabled', true).text('Creating account…');

    // signUp kthen Promise: then = llogaria u krijua, catch = gabim (p.sh. email-i ekziston)
    auth.signUp({
      name: $('#s-name').val(),
      email: $('#s-email').val(),
      password: $password.val(),
      level: $('#s-level').val()
    })
      .then(function (user) {
        showResult('success', 'Welcome, ' + user.name.split(' ')[0] + '! Your account is ready. Taking you to your profile…');
        setTimeout(function () {
          location.href = safeNext();
        }, 1200);
      })
      .catch(function (error) {
        showResult('error', error.message);
        $submit.prop('disabled', false).text('Create account');
        if (error.message.indexOf('email') !== -1) $('#s-email').trigger('focus');
      });
  });
});
