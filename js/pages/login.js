/* =========================================================
   login.js – Faqja Log In (Issue #37)
   - Validim i formës, butoni Show/Hide për fjalëkalimin
   - Hyrja me PeakAuth.logIn (js/auth.js)
   - Ridrejtim i sigurt pas hyrjes (?next=...)
   Përdor jQuery.
   ========================================================= */

$(function () {
  const auth = window.PeakAuth;
  const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

  // Ridrejtim i sigurt: lejojmë vetëm faqe të këtij sajti, p.sh. "trail.html?id=hajla".
  // Kështu "?next=https://faqe-e-keqe.com" nuk e dërgon përdoruesin jashtë sajtit.
  function safeNext() {
    const next = new URLSearchParams(location.search).get('next') || '';
    return /^[\w-]+\.html(\?[\w=&%.-]*)?$/.test(next) ? next : 'profile.html';
  }

  // Lidhja "Create a free account" e mban faqen ku duhet kthyer
  if (new URLSearchParams(location.search).get('next')) {
    $('#to-signup').attr('href', 'signup.html?next=' + encodeURIComponent(safeNext()));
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
            '<a href="' + safeNext() + '">Continue</a></p>' +
            '<button type="button" class="btn-pp btn-pp--ghost btn-pp--small" id="logout-btn">Log out</button>')
      .find('strong').text(current.name);

    $('#logout-btn').on('click', function () {
      auth.logOut();
      $('#already').prop('hidden', true).empty();
    });
  }

  /* ---------- Dërgimi i formës ---------- */
  $('#login-form').on('submit', function (event) {
    event.preventDefault();
    const $email = $('#l-email');
    const $password = $('#l-password');
    const email = $email.val().trim();
    const password = $password.val();

    const okEmail = setError($email, 'l-email-error',
      !email ? 'Please enter your email.' :
      !EMAIL_RE.test(email) ? 'This email doesn\'t look right, e.g. name@example.com.' : '');
    const okPassword = setError($password, 'l-password-error',
      !password ? 'Please enter your password.' : '');

    if (!okEmail || !okPassword) {
      $(this).find('[aria-invalid="true"]').first().trigger('focus');
      return;
    }

    const $submit = $(this).find('[type="submit"]').prop('disabled', true).text('Logging in…');

    // logIn kthen Promise: then = sukses, catch = gabim
    auth.logIn(email, password, $('#l-remember').is(':checked'))
      .then(function (user) {
        // Mesazhi shfaqet për pak, pastaj kalojmë te faqja tjetër
        showResult('success', 'Welcome back, ' + user.name.split(' ')[0] + '! Taking you there…');
        setTimeout(function () {
          location.href = safeNext();
        }, 1000);
      })
      .catch(function (error) {
        showResult('error', error.message);
        $submit.prop('disabled', false).text('Log in');
        $password.val('').trigger('focus');
      });
  });
});
