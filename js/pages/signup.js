/* =========================================================
   signup.js – Faqja Sign Up
   - Fuqia e fjalëkalimit live (shiriti + lista e rregullave)
   - Validim i formës, butoni Show/Hide
   - Regjistrimi me PeakAuth.signUp (js/auth.js)
   Përdor jQuery.
   ========================================================= */

$(function () {
  const auth = window.PeakAuth;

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
  const RULES_COUNT = 4;

  // Kontrollon çdo shkronjë. Emrat e rregullave janë si data-rule te signup.html
  function checkPassword(password) {
    const rules = { length: password.length >= 8, upper: false, number: false, symbol: false };

    for (const char of password) {
      if (auth.hasNumber(char)) {
        rules.number = true;
      } else if (char.toUpperCase() !== char.toLowerCase()) {
        // Vetëm shkronjat kanë formë të madhe dhe të vogël
        if (char === char.toUpperCase()) rules.upper = true;
      } else if (char !== ' ') {
        rules.symbol = true;
      }
    }
    return rules;
  }

  // Sa rregulla janë plotësuar
  function countRules(rules) {
    let count = 0;
    for (const name in rules) {
      if (rules[name]) count++;
    }
    return count;
  }

  function updateStrength() {
    const password = $('#s-password').val();
    const rules = checkPassword(password);
    const count = countRules(rules);

    // Shëno çdo rregull si të plotësuar ose jo
    for (const name in rules) {
      $('#s-password-rules [data-rule="' + name + '"]').toggleClass('is-met', rules[name]);
    }

    // Shiriti: 25% për çdo rregull; ngjyra sipas numrit të rregullave
    let level = 'is-weak';
    if (count === 3) level = 'is-ok';
    if (count === RULES_COUNT) level = 'is-strong';

    $('#strength-bar').removeClass('is-weak is-ok is-strong').css('width', '0');
    if (password !== '') {
      $('#strength-bar').addClass(level).css('width', count * 25 + '%');
    }
  }
  $('#s-password').on('input', updateStrength);

  /* ---------- Nëse je tashmë i kyçur ---------- */
  const current = auth.currentUser();
  if (current) {
    $('#already')
      .prop('hidden', false)
      .addClass('form-result form-result--success')
      .html('<p>You\'re already logged in as <strong></strong>. <a href="profile.html">Go to your profile</a></p>')
      .find('strong').text(current.name);
  }

  /* ---------- Validimi: çdo funksion kthen mesazhin e gabimit, ose '' ---------- */

  function nameError(name) {
    if (name === '') return 'Please enter your name.';
    if (name.length < 2 || auth.hasNumber(name)) return 'Use letters only (at least 2).';
    return '';
  }

  function emailError(email) {
    if (email === '') return 'Please enter your email.';
    if (!auth.isValidEmail(email)) return 'This email doesn\'t look right, e.g. name@example.com.';
    return '';
  }

  function passwordError(password) {
    if (password === '') return 'Please choose a password.';
    const missing = RULES_COUNT - countRules(checkPassword(password));
    if (missing === 1) return 'Your password still misses 1 rule from the list.';
    if (missing > 1) return 'Your password still misses ' + missing + ' rules from the list.';
    return '';
  }

  function confirmError(confirm, password) {
    if (confirm === '') return 'Please type your password again.';
    if (confirm !== password) return 'The passwords don\'t match.';
    return '';
  }

  // Kthen true nëse të gjitha fushat janë në rregull
  function validate() {
    const password = $('#s-password').val();
    const termsError = $('#s-terms').is(':checked') ? '' : 'Please tick this box to continue.';

    const checks = [
      setError($('#s-name'), 's-name-error', nameError($('#s-name').val().trim())),
      setError($('#s-email'), 's-email-error', emailError($('#s-email').val().trim())),
      setError($('#s-password'), 's-password-error', passwordError(password)),
      setError($('#s-confirm'), 's-confirm-error', confirmError($('#s-confirm').val(), password)),
      setError($('#s-terms'), 's-terms-error', termsError)
    ];
    return !checks.includes(false);
  }

  /* ---------- Dërgimi i formës ---------- */
  $('#signup-form').on('submit', function (event) {
    event.preventDefault();
    if (!validate()) {
      $(this).find('[aria-invalid="true"]').first().focus();
      return;
    }

    // Fjalëkalimi nuk dërgohet te signUp, sepse nuk ruhet askund
    const result = auth.signUp({
      name: $('#s-name').val(),
      email: $('#s-email').val(),
      level: $('#s-level').val()
    });
    if (result.error) {
      showResult('error', result.error);
      $('#s-email').focus();
      return;
    }

    $(this).find('[type="submit"]').prop('disabled', true);
    showResult('success', 'Welcome, ' + result.user.name.split(' ')[0] + '! Your account is ready. Taking you there…');
    setTimeout(function () {
      location.href = auth.safeNext();
    }, 1200);
  });
});
