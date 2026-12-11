/* =========================================================
   login.js – Faqja Log In (Issue #37)
   - Validim i formës, butoni Show/Hide për fjalëkalimin
   - Hyrja me Auth.logIn (js/auth.js)
   - Ridrejtim i sigurt pas hyrjes (?next=...)
   Përdor jQuery.
   ========================================================= */

$(function () {
  const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

  // Ridrejtim i sigurt: lejojmë vetëm faqe të këtij sajti, p.sh. "planner.html?id=3".
  // Kështu "?next=https://faqe-e-keqe.com" nuk e dërgon përdoruesin jashtë sajtit.
  function safeNext() {
    const next = new URLSearchParams(location.search).get('next') || '';
    return /^[\w-]+\.html([?#][^\s]*)?$/.test(next) ? next : 'index.html';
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
  const current = Auth.getCurrentUser();
  if (current) {
    $('#already')
      .prop('hidden', false)
      .addClass('form-result form-result--success')
      .html('<p>You\'re already logged in as <strong></strong>. ' +
            '<a href="' + safeNext() + '">Continue</a></p>' +
            '<button type="button" class="btn-pp btn-pp--ghost btn-pp--small" id="logout-btn">Log out</button>')
      .find('strong').text(current.name);

    $('#logout-btn').on('click', function () {
      Auth.logOut();
      $('#already').prop('hidden', true).empty();
    });
  }

  /* ---------- Dërgimi i formës ---------- */
  $('#login-form').on('submit', async function (event) {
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

    const $submit = $(this).find('[type="submit"]').prop('disabled', true);
    const result = await Auth.logIn(email, password, $('#l-remember').is(':checked'));

    if (!result.ok) {
      showResult('error', result.message);
      $submit.prop('disabled', false);
      $password.val('').trigger('focus');
      return;
    }

    // Mesazhi shfaqet për pak, pastaj kalojmë te faqja tjetër
    showResult('success', result.message + ' Taking you there…');
    setTimeout(function () {
      location.href = safeNext();
    }, 1200);
  });
});
