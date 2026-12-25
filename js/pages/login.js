/* =========================================================
   login.js – Faqja Log In
   - Validim i formës, butoni Show/Hide për fjalëkalimin
   - Hyrja me PeakAuth.logIn (js/auth.js)
   - Ridrejtim i sigurt pas hyrjes (?next=...)
   Përdor jQuery.
   ========================================================= */

$(function () {
  const auth = window.PeakAuth;

  // Lidhja "Create a free account" e mban faqen ku duhet kthyer
  if (new URLSearchParams(location.search).get('next')) {
    $('#to-signup').attr('href', 'signup.html?next=' + auth.safeNext());
  }

  function setError($field, errorId, message) {
    $('#' + errorId).text(message || '');
    $field.attr('aria-invalid', message ? 'true' : 'false');
    return !message;
  }

  function showResult(type, text) {
    $('#login-result')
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

  /* ---------- Nëse je tashmë i kyçur ---------- */
  const current = auth.currentUser();
  if (current) {
    $('#already')
      .prop('hidden', false)
      .addClass('form-result form-result--success')
      .html('<p>You\'re already logged in as <strong></strong>. ' +
            '<a id="continue-link">Continue</a></p>' +
            '<button type="button" class="btn-pp btn-pp--ghost btn-pp--small" id="logout-btn">Log out</button>')
      .find('strong').text(current.name);
    $('#continue-link').attr('href', auth.safeNext());

    $('#logout-btn').on('click', function () {
      auth.logOut();
      $('#already').prop('hidden', true).empty();
    });
  }

  /* ---------- Dërgimi i formës ---------- */
  $('#login-form').on('submit', function (event) {
    event.preventDefault();
    const email = $('#l-email').val().trim();
    const password = $('#l-password').val();

    let emailError = '';
    if (email === '') emailError = 'Please enter your email.';
    else if (!auth.isValidEmail(email)) emailError = 'This email doesn\'t look right, e.g. name@example.com.';

    let passwordError = '';
    if (password === '') passwordError = 'Please enter your password.';

    const emailOk = setError($('#l-email'), 'l-email-error', emailError);
    const passwordOk = setError($('#l-password'), 'l-password-error', passwordError);
    if (!emailOk || !passwordOk) {
      $(this).find('[aria-invalid="true"]').first().focus();
      return;
    }

    // Demo pa server: kontrollohet vetëm nëse email-i është i regjistruar
    const result = auth.logIn(email, $('#l-remember').is(':checked'));
    if (result.error) {
      showResult('error', result.error);
      $('#l-email').focus();
      return;
    }

    // Mesazhi shfaqet për pak, pastaj kalojmë te faqja tjetër
    $(this).find('[type="submit"]').prop('disabled', true);
    showResult('success', 'Welcome back, ' + result.user.name.split(' ')[0] + '! Taking you there…');
    setTimeout(function () {
      location.href = auth.safeNext();
    }, 1000);
  });
});
